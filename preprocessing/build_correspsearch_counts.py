"""Add the correspSearch letter count to every person of the collection-search register.

The search for published letters ranks persons before it can ask correspSearch for counts. Without a
count per person it guessed by name match and GND description, so a given name such as "Hugo"
missed well documented persons. This script asks correspSearch once per person for the number of
letters (sent and received) and stores it as fourth column of
docs/data/atlas/correspsearch-persons.json. The browser still counts live before showing a number;
the stored count only orders the candidates.

Data flow: register rows [name, detail, gnd] -> tei-json.xql?s=<GND URI> -> "1-10 of N hits" in
notesStmt/note -> rows [name, detail, gnd, N]. No note means no letters (N = 0).

Usage, from the repository root:

    python preprocessing/build_correspsearch_counts.py --cache counts-cache.json

Regime: single-file script, standard library only, like build_correspsearch_persons.py.
correspSearch rate-limits bursts, so requests are paced (PAUSE seconds) and a 429 waits and
retries. The cache file keeps every answered count, so an interrupted run resumes where it
stopped. A person whose count fails after the retries is logged, collected and written as null;
the exit code is 0 only when every person was counted.
"""

import argparse
import json
import re
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API = "https://correspsearch.net/api/v2.0/tei-json.xql"
REGISTER = (
    Path(__file__).resolve().parents[1] / "docs/data/atlas/correspsearch-persons.json"
)
AGENT = "CorrespExplorer (https://github.com/DigitalHumanitiesCraft/CorrespExplorer)"
PAUSE = 0.8
RETRIES = 4
HITS = re.compile(r"of\s+(\d+)\s+hits", re.I)


def _count(gnd: str) -> int:
    url = API + "?" + urlencode({"s": "http://d-nb.info/gnd/" + gnd})
    for attempt in range(RETRIES):
        try:
            with urlopen(
                Request(url, headers={"User-Agent": AGENT}), timeout=60
            ) as response:
                data = json.loads(response.read())
            note = (
                data.get("teiHeader", {})
                .get("fileDesc", {})
                .get("notesStmt", {})
                .get("note")
            )
            match = HITS.search(note) if isinstance(note, str) else None
            return int(match.group(1)) if match else 0
        except HTTPError as error:
            if error.code != 429 and error.code < 500:
                raise
        except (URLError, TimeoutError, json.JSONDecodeError):
            pass
        time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"no answer after {RETRIES} attempts")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument(
        "--cache", required=True, help="JSON file of counts already answered"
    )
    args = parser.parse_args()
    cache_path = Path(args.cache)
    cache: dict[str, int] = (
        json.loads(cache_path.read_text(encoding="utf-8"))
        if cache_path.exists()
        else {}
    )
    data = json.loads(REGISTER.read_text(encoding="utf-8"))
    persons = data["persons"]
    errors: list[dict[str, str]] = []
    todo = [row[2] for row in persons if row[2] not in cache]
    print(
        f"{len(persons)} persons, {len(cache)} cached, {len(todo)} to count", flush=True
    )
    for index, gnd in enumerate(todo, 1):
        try:
            cache[gnd] = _count(gnd)
        except Exception as error:  # one person must not stop the run; reported below
            errors.append({"gnd": gnd, "error": str(error)})
        if index % 100 == 0 or index == len(todo):
            cache_path.write_text(json.dumps(cache), encoding="utf-8")
            print(f"{index}/{len(todo)} counted, {len(errors)} failed", flush=True)
        time.sleep(PAUSE)
    data["persons"] = [row[:3] + [cache.get(row[2])] for row in persons]
    data["counted"] = datetime.now(UTC).strftime("%Y-%m-%d")
    REGISTER.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    for error in errors:
        print("failed", error["gnd"], error["error"], file=sys.stderr)
    print(
        f"written {REGISTER.name}: {len(persons) - len(errors)} counted, {len(errors)} failed"
    )
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
