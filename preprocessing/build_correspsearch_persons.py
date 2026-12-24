"""Build the person index of the search for published letters from correspSearch and lobid.

The correspSearch API has no name search; it filters by authority URI. Its BEACON list names every
GND identifier with letters in correspSearch. This script reads that list, looks the identifiers up
in batches at lobid-gnd and writes name, life dates and occupations per person to
docs/data/atlas/correspsearch-persons.json. The browser then searches persons locally and asks
correspSearch only for counts, so typed names do not leave the browser.

Data flow: BEACON (correspsearch.net) -> batches of BATCH identifiers -> lobid-gnd search with
format=json:suggest -> [name, detail, gnd] rows, sorted by name.

Usage, from the repository root:

    python preprocessing/build_correspsearch_persons.py
    python preprocessing/build_correspsearch_persons.py --beacon saved-beacon.txt

Regime: single-file script, standard library only, like build_atlas_catalog.py. Requests are paced
(PAUSE seconds) because both services are public. A failed batch is logged, collected and retried
once; the exit code is 0 only when every identifier was resolved or explicitly reported missing.
GND data are CC0 (https://lobid.org/gnd/api), the BEACON list is published by correspSearch.
"""

import argparse
import json
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

BEACON = "https://correspsearch.net/api/v2.0/beacon.xql"
LOBID = "https://lobid.org/gnd/search"
OUTPUT = (
    Path(__file__).resolve().parents[1] / "docs/data/atlas/correspsearch-persons.json"
)
AGENT = "CorrespExplorer (https://github.com/DigitalHumanitiesCraft/CorrespExplorer)"
BATCH = 100
PAUSE = 1.0


def _get(url: str) -> bytes:
    request = Request(
        url, headers={"User-Agent": AGENT, "Accept": "application/json, text/plain"}
    )
    with urlopen(request, timeout=60) as response:
        return response.read()


def _beacon_ids(source: str | None) -> list[str]:
    """GND identifiers of the BEACON list; a saved file reproduces a snapshot offline."""
    text = (
        Path(source).read_text(encoding="utf-8")
        if source
        else _get(BEACON).decode("utf-8")
    )
    ids = [
        line.split("|")[0].strip() for line in text.splitlines() if line[:1].isdigit()
    ]
    if not ids:
        sys.exit(
            "BEACON list contains no GND identifiers; check the source before building."
        )
    return sorted(set(ids))


def _detail(parts: list[str]) -> str:
    """Life dates and occupations; lobid repeats occupations ("Schauspieler; Schauspieler")."""
    return ", ".join("; ".join(dict.fromkeys(part.split("; "))) for part in parts)


def _lookup(batch: list[str]) -> dict[str, list[str]]:
    query = "gndIdentifier:(" + " OR ".join(batch) + ")"
    url = (
        LOBID
        + "?"
        + urlencode({"q": query, "format": "json:suggest", "size": str(len(batch))})
    )
    rows = json.loads(_get(url))
    found: dict[str, list[str]] = {}
    for row in rows:
        gnd = str(row.get("id", "")).rsplit("/", 1)[-1]
        name, *rest = str(row.get("label", "")).split(" | ")
        if gnd and name:
            found[gnd] = [name, _detail(rest), gnd]
    return found


def build(source: str | None) -> int:
    ids = _beacon_ids(source)
    batches = [ids[i : i + BATCH] for i in range(0, len(ids), BATCH)]
    persons: dict[str, list[str]] = {}
    errors: list[dict[str, str]] = []
    for index, batch in enumerate(batches, 1):
        for attempt in (1, 2):
            try:
                persons.update(_lookup(batch))
                break
            except (URLError, TimeoutError, json.JSONDecodeError) as error:
                if attempt == 2:
                    errors.append(
                        {"batch": str(index), "first": batch[0], "error": str(error)}
                    )
                    print(f"batch {index} failed: {error}", file=sys.stderr)
                time.sleep(PAUSE * 5)
        if index % 20 == 0:
            print(
                f"{index} of {len(batches)} batches, {len(persons)} persons",
                file=sys.stderr,
            )
        time.sleep(PAUSE)
    missing = [gnd for gnd in ids if gnd not in persons]
    payload = {
        "source": {"beacon": BEACON, "names": LOBID, "licence": "GND data CC0"},
        "retrieved": datetime.now(UTC).date().isoformat(),
        "persons": sorted(persons.values(), key=lambda row: row[0].casefold()),
    }
    OUTPUT.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print(
        f"{len(persons)} of {len(ids)} identifiers resolved, written to {OUTPUT}",
        file=sys.stderr,
    )
    if missing:
        print(
            f"{len(missing)} identifiers without a lobid record, e.g. {missing[:5]}",
            file=sys.stderr,
        )
    if errors:
        print(f"{len(errors)} batches failed: {errors}", file=sys.stderr)
    return 0 if not errors else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--beacon", help="saved BEACON file instead of the live list")
    sys.exit(build(parser.parse_args().beacon))
