"""Count letters, persons and years of the fetched CMIF files for the entry page.

Reads the folder that fetch_cmif_directory.py filled and writes one record per file, beside it a
register of all persons with the files they occur in. The rules
are those of knowledge/redesign/data.md: a person is an authority number and otherwise a name,
placeholders are no persons, a letter counts in a year only when its date lies wholly inside it,
and years far away from all others are left out of the span and counted apart.

Usage: python preprocessing/count_cmif_directory.py <folder> <output.json>
"""

import argparse
import json
import re
import xml.etree.ElementTree as ET
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from itertools import pairwise
from pathlib import Path

UNKNOWN = re.compile(
    r"^\W*$|^\[?(unbekannt|unknown|unidentified|ukjent|anonym(us|a|ous)?|n\.? ?n\.?)\]?$"
    r"|^(unbekannt|unknown|unidentified)\s*/\s*(unbekannt|unknown|unidentified)$"
    r"|^(einen? )?unbekannte[nr]?( person)?$",
    re.IGNORECASE,
)
UNKNOWN_PLACE = re.compile(
    r"^\W*$|^\[?((ort )?unbekannt|unknown|ohne ort|ort n\. ?e\.|(o\. ?o|s\. ?l)\.\??)\]?$", re.IGNORECASE
)
SPAN_START = ("from", "notBefore")
SPAN_END = ("to", "notAfter")
GEONAMES = re.compile(r"geonames\.org/(\d+)")
COORDINATES = Path(__file__).resolve().parent.parent / "docs" / "app" / "data" / "places.json"
# Its server answers a browser with a check for bots instead of the file, seen in Chromium on 25 December 2026
BOT_CHECK = {"https://weber-gesamtausgabe.de/cmif_v2.xml"}
FIRST_YEAR = 1400
LAST_YEAR = 2100
GAP_YEARS = 40
GAP_SHARE = 0.05


def local(node: ET.Element) -> str:
    return node.tag.rsplit("}", 1)[-1] if isinstance(node.tag, str) else ""


def text(node: ET.Element) -> str:
    return " ".join("".join(node.itertext()).split())


def by_name(node: ET.Element) -> str:
    """The name of a place without the brackets of the editor, as the import reads it."""
    return re.sub(r"^\[([^\[\]]*)\]$", r"\1", text(node)).strip()


# Addresses that name nobody, isNobodysRef in docs/js/utils.js. Whole editions give them to dozens of people
NOBODY = re.compile(r"^(correspsearch\.net/unknown|d-nb\.info(/gnd)?|viaf\.org(/viaf)?)$", re.IGNORECASE)


def person_key(node: ET.Element) -> str | None:
    """Authority address without scheme and closing slash, else the name, None for a placeholder."""
    name = text(node)
    ref = (node.get("ref") or "").split(" ")[0]
    if UNKNOWN.match(name) and (name or not ref):
        return None
    ref = re.sub(r"^https?://(www\.)?", "", ref).rstrip("/")
    return ref if re.search(r"\w", ref) and not NOBODY.match(ref) else f"name:{name}"


def year_of(date: ET.Element | None) -> int | None:
    """The year of a letter by the rule of the import (classifyDate and axisYear in docs/js/utils.js)."""
    if date is None:
        return None
    start = next((date.get(a) for a in ("when", *SPAN_START) if date.get(a)), "")
    end = "" if date.get("when") else next((date.get(a) for a in SPAN_END if date.get(a)), "")
    if not re.match(r"\d{4}", start) or (not end and not date.get("when") and not date.get("from")):
        return None
    # Several years, or an end before the start: neither names one year
    if end and end[:4] != start[:4]:
        return None
    year = int(start[:4])
    return year if FIRST_YEAR <= year <= LAST_YEAR else None


def refused(source: str) -> bool:
    """Whether a browser gets no file although the script that fetched it did.

    The http: addresses lead on to https:, and that answer permits no other site. A page served by https:
    may not ask them at all.
    """
    return source.startswith("http:") or source in BOT_CHECK


def is_range(date: ET.Element | None) -> bool:
    """Whether the date states a stretch of time, whose ends are then no slip of the pen."""
    if date is None or date.get("when"):
        return False
    first, last = date.get("from"), date.get("to")
    if first and first == last:
        return False
    return bool(first and last or date.get("notBefore") or date.get("notAfter"))


def split_years(years: Counter, ranged: Counter) -> tuple[dict[int, int], int]:
    """Cut off the small group beyond the longest gap, as flagImplausibleYears in docs/js/cmif-parser.js."""
    exact = years - ranged
    gaps = [(after - before, -before, after) for before, after in pairwise(sorted(exact))]
    gap, _, above = max(gaps, default=(0, 0, 0))
    far: Counter = Counter()
    if gap >= GAP_YEARS:
        upper = Counter({y: n for y, n in exact.items() if y >= above})
        lower = exact - upper
        tail = upper if upper.total() <= lower.total() else lower
        if tail.total() < exact.total() * GAP_SHARE:
            far = tail
    kept = years - far
    return {y: kept[y] for y in sorted(kept)}, far.total()


def count(folder: Path, located: set[str], sure: set[str], item: tuple[str, dict]) -> dict:
    source, record = item
    result = {
        "title": record["title"],
        "provider": record["provider"],
        "source": source,
        "file": record["file"],
        "sha256": record["sha256"],
        "bytes": record["bytes"],
        "readable_in_browser": record["readable_in_browser"] and not refused(source),
    }
    letters = 0
    placed = 0
    numbered = 0
    mapped = 0
    received_at = 0
    received_mapped = 0
    to_the_day = 0
    undated = 0
    years: Counter = Counter()
    ranged: Counter = Counter()
    persons: Counter = Counter()
    senders: Counter = Counter()
    names: dict[str, str] = {}
    places: Counter = Counter()
    languages = 0
    topics = 0
    licence = ""
    header_title = ""
    try:
        for _, node in ET.iterparse(folder / record["file"]):
            tag = local(node)
            if tag == "licence" and not licence:
                licence = (node.get("target") or text(node))[:160]
            elif tag == "titleStmt" and not header_title:
                header_title = next((text(c) for c in node if local(c) == "title"), "")
            elif tag == "correspDesc":
                letters += 1
                parties: set[str] = set()
                sent: set[str] = set()
                year = None
                place = None
                goal = False
                goal_mapped = False
                exact = False
                for action in node:
                    kind = action.get("type")
                    if local(action) != "correspAction" or kind not in ("sent", "received"):
                        continue
                    for child in action:
                        name = local(child)
                        if name in ("persName", "orgName", "name"):
                            key = person_key(child)
                            if key:
                                parties.add(key)
                                names.setdefault(key, text(child))
                                if kind == "sent":
                                    sent.add(key)
                        elif name == "date" and kind == "sent" and year is None:
                            year = year_of(child)
                            stretch = is_range(child)
                            exact = bool(re.fullmatch(r"\d{4}-\d\d-\d\d", child.get("when") or ""))
                        elif name == "placeName" and kind == "received":
                            goal = goal or not UNKNOWN_PLACE.match(text(child))
                            number = GEONAMES.search(child.get("ref") or "")
                            goal_mapped = goal_mapped or (
                                number[1] in located if number else by_name(child) in sure
                            )
                        elif name == "placeName" and kind == "sent" and place is None:
                            place = child
                received_at += goal
                received_mapped += goal_mapped
                to_the_day += exact
                persons.update(parties)
                senders.update(sent)
                if year is None:
                    undated += 1
                else:
                    years[year] += 1
                    ranged[year] += stretch
                number = GEONAMES.search(place.get("ref") or "") if place is not None else None
                if number or (place is not None and not UNKNOWN_PLACE.match(text(place))):
                    placed += 1
                    places[text(place)] += 1
                    numbered += number is not None
                    mapped += number[1] in located if number else by_name(place) in sure
                relations = {ref.get("type") or "" for ref in node.iter() if ref.get("type")}
                languages += any("hasLanguage" in r for r in relations)
                topics += any("mentionsSubject" in r for r in relations)
                node.clear()
    except ET.ParseError as error:
        result["error"] = str(error)
    kept, far = split_years(years, ranged)
    # Equal counts are ordered by key, so that two runs give the same file
    ranked = sorted(persons.items(), key=lambda item: (-item[1], item[0]))
    result |= {
        "header_title": header_title,
        "licence": licence,
        "letters": letters,
        "persons": len(persons),
        "main_persons": [[names[k], n, senders[k]] for k, n in ranked[:4]],
        "central_share": round(ranked[0][1] / letters, 3) if ranked and letters else 0,
        "years": kept,
        "letters_without_year": undated,
        "letters_in_far_years": far,
        "letters_with_place": placed,
        "letters_with_geonames": numbered,
        "letters_with_coordinates": mapped,
        "letters_with_place_of_receipt": received_at,
        "letters_with_mapped_receipt": received_mapped,
        "letters_dated_to_the_day": to_the_day,
        "all_persons": [[k, names[k], n, senders[k]] for k, n in ranked],
        "main_places": places.most_common(3),
        "letters_with_language": languages,
        "letters_with_topic": topics,
    }
    return result


def persons_of(records: list[dict]) -> list[list]:
    """Move the persons out of the records: name, then file number, letters and letters written.

    Names without an authority number stay apart per file, because equal names are no proof.
    """
    persons: dict[str, list] = {}
    for number, record in enumerate(records):
        for key, name, letters, written in record.pop("all_persons", []):
            own = f"{key}#{number}" if key.startswith("name:") else key
            persons.setdefault(own, [name]).append([number, letters, written])
    return sorted(persons.values(), key=lambda p: (-sum(e[1] for e in p[1:]), p[0], p[1]))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    arguments = parser.parse_args()
    manifest = json.loads((arguments.folder / "manifest.json").read_text(encoding="utf-8"))
    work = [item for item in manifest.items() if item[1]["status"] == 200]
    table = json.loads(COORDINATES.read_text(encoding="utf-8"))
    located = {n for n, p in table["places"].items() if len(p) == 2}
    with ProcessPoolExecutor(6) as pool:
        records = list(
            pool.map(partial(count, arguments.folder, located, set(table["byName"])), work, chunksize=4)
        )
    arguments.output.with_name(arguments.output.stem + "-persons.json").write_text(
        json.dumps(persons_of(records), ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    arguments.output.write_text(json.dumps(records, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(records), "files,", sum(r["letters"] for r in records), "letters")


if __name__ == "__main__":
    main()
