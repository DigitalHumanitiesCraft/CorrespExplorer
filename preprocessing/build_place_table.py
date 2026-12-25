"""Build the table of coordinates for all places named in the CMIF files listed by correspSearch.

Collects the GeoNames numbers of places of dispatch and receipt from the fetched files and looks
them up in the GeoNames export. Countries, regions and other areas carry their feature code, because
a point in their middle is no place where a letter was written. Where the file writes the name of a
town and the number means the canton or city state around it, the town is taken.

A place is also found by its other names. Those are kept that a file uses for the number and GeoNames
knows for it, with the main name of GeoNames, because its list of names alone is not reliable ("Genua"
stands there for Geneva).

Many files name a place without a GeoNames number. Such a place is found by its name where nearly all
letters that carry this name together with a number mean one and the same town.

The report beside the output lists what a person has to judge: numbers without coordinates, areas,
and numbers that contradict the name in the file.

Usage: python -I preprocessing/build_place_table.py <cmif folder> <allCountries.zip> <output.json>
           <report.json> --retrieved YYYY-MM-DD [--more <cmif file> ...]
"""

import argparse
import io
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

GEONAMES = re.compile(r"geonames\.org/(\d+)")
# Continents, countries, first-level divisions, regions, seas
# GeoNames joined these numbers with others. Its redirects at sws.geonames.org/<number>/about.rdf,
# read on 24 December 2026.
JOINED = {
    "2839349": "2948917",
    "2940189": "2940187",
    "2950958": "2953552",
    "3074039": "3074020",
    "3196301": "3215724",
    "6559492": "3058374",
    "7290254": "2836788",
    "8629315": "2919502",
    "8692920": "7303020",
}
SEAT = re.compile(rb"\tP\tPPL(C|A|A2)\t")
# The first-level divisions of Slovenia are its municipalities
MUNICIPALITIES = {"SI"}
# A name stands for a town when at least so many letters give it a number, and this share the same town
SURE_LETTERS = 20
SURE_SHARE = 0.99
AREA = re.compile(r"^(CONT|PCL.*|ADM1H?|RGNH?|RGNE|TERR|ZN|OCN|SEA|ISLS)$")


def local(node: ET.Element) -> str:
    return node.tag.rsplit("}", 1)[-1] if isinstance(node.tag, str) else ""


def places_of(file: Path) -> Counter:
    """Letters by GeoNames number, name in the file and side."""
    found: Counter = Counter()
    try:
        for _, node in ET.iterparse(file):
            if local(node) != "correspDesc":
                continue
            for action in node:
                side = action.get("type")
                if local(action) != "correspAction" or side not in ("sent", "received"):
                    continue
                for child in action:
                    number = GEONAMES.search(child.get("ref") or "") if local(child) == "placeName" else None
                    if number:
                        found[number[1], " ".join("".join(child.itertext()).split()), side] += 1
            node.clear()
    except ET.ParseError:
        pass  # the letters before the fault count, as in count_cmif_directory.py
    return found


def plain(name: str) -> str:
    decomposed = unicodedata.normalize("NFD", name.casefold().replace("ß", "ss"))
    return re.sub(r"[^\w]", "", "".join(c for c in decomposed if not unicodedata.combining(c)))


def parts_of(written: str) -> list[str]:
    """The name as written, and its parts beside a comma, bracket or bar."""
    return [written, *re.split(r"[,(/\[\];|?)]", written)]


def unbracketed(name: str) -> str:
    """The name without the brackets by which an editor supplies it, as the import reads it."""
    return name[1:-1].strip() if re.fullmatch(r"\[[^\[\]]*\]", name) else name


def same_name(written: str, known: set[str]) -> bool:
    """Whether the written name, or a part of it, is a known name."""
    return any(plain(part) in known for part in parts_of(written) if plain(part))


def far(a: list, b: list, degrees: float = 1) -> bool:
    return abs(a[0] - b[0]) > degrees or abs(a[1] - b[1]) > degrees


def read_export(export: Path, wanted: set[bytes]) -> tuple[dict[str, list[str]], list[bytes]]:
    """The first nine columns of the wanted numbers, and the lines of all seats of administration."""
    rows: dict[str, list[str]] = {}
    seats = []
    with zipfile.ZipFile(export) as archive, archive.open("allCountries.txt") as raw:
        for line in io.BufferedReader(raw, 1 << 20):
            if line[: line.index(b"\t")] in wanted:
                row = line.decode().split("\t")[:9]
                rows[row[0]] = row
            if SEAT.search(line):
                seats.append(line)
    return rows, seats


def names_of(row: list[str]) -> set[str]:
    return {plain(name) for name in (row[1], row[2], *row[3].split(",")) if name}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("folder", type=Path)
    parser.add_argument("export", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument(
        "--more", type=Path, nargs="*", default=[], help="CMIF files correspSearch does not list"
    )
    parser.add_argument("--retrieved", required=True, help="day of the GeoNames export, YYYY-MM-DD")
    arguments = parser.parse_args()

    manifest = json.loads((arguments.folder / "manifest.json").read_text(encoding="utf-8"))
    work = [arguments.folder / record["file"] for record in manifest.values() if record["status"] == 200]
    work += arguments.more
    used: dict[str, Counter] = {}
    with ProcessPoolExecutor(6) as pool:
        for found in pool.map(places_of, work, chunksize=4):
            for (number, name, side), letters in found.items():
                used.setdefault(number, Counter())[name, side] += letters

    wanted = {JOINED.get(number, number).encode() for number in used}
    rows, seat_lines = read_export(arguments.export, wanted)
    seats = [line.decode().split("\t")[:9] for line in seat_lines]

    def point(row: list[str]) -> list:
        return [round(float(row[4]), 4), round(float(row[5]), 4)]

    def written(number: str) -> Counter:
        names: Counter = Counter()
        for (name, _), letters in used[number].items():
            names[name] += letters
        return names

    places: dict[str, list] = {}
    towns = []
    for number in sorted(used, key=int):
        row = rows.get(JOINED.get(number, number))
        if not row:
            continue
        places[number] = point(row)
        area = AREA.match(row[7]) and row[8] not in MUNICIPALITIES
        if not AREA.match(row[7]) and not row[7].startswith("ADM2"):
            continue
        name = written(number).most_common(1)[0][0]
        # A state is mistaken for its capital only where both lie together, as with Luxembourg
        reach = 1 if row[7].startswith("ADM") else 0.3
        near = [s for s in seats if s[8] == row[8] and not far(point(s), point(row), reach)]
        town = next((s for s in near if plain(name) in names_of(s)), None)
        if town:
            places[number] = point(town)
            towns.append(number)
        elif area:  # second-level divisions are mostly towns with their surroundings
            places[number].append(row[7])

    other_names: dict[str, list[str]] = {}
    for number in places:
        row = rows[JOINED.get(number, number)]
        known, names = names_of(row), {plain(row[1]): row[1]}
        for name, _ in written(number).most_common():
            for part in (part.strip() for part in parts_of(name)):
                if plain(part) in known:
                    names.setdefault(plain(part), part)
        if len(names) > 1:
            other_names[number] = sorted(names.values())

    # Several numbers of one town count together, the most used one stands for them
    of_name: dict[str, Counter] = {}
    for number in places:
        for name, letters in written(number).items():
            if "?" not in name:  # a doubted place is not made certain
                of_name.setdefault(unbracketed(name), Counter())[number] += letters
    sure: dict[str, str] = {}
    for name, numbers in sorted(of_name.items()):
        main, _ = min(numbers.items(), key=lambda item: (-item[1], int(item[0])))
        same = sum(n for number, n in numbers.items() if not far(places[number], places[main], 0.3))
        known = plain(name) in names_of(rows[JOINED.get(main, main)])
        if known and len(places[main]) == 2 and same >= SURE_LETTERS and same >= SURE_SHARE * numbers.total():
            sure[name] = main

    # A number contradicts its name when the name fits another used number far away and not this one
    by_name: dict[str, list[str]] = {}
    for number in places:
        for name in names_of(rows[JOINED.get(number, number)]):
            by_name.setdefault(name, []).append(number)
    contradicted: dict[str, list] = {}
    for number, own in places.items():
        known = names_of(rows[JOINED.get(number, number)])
        for name, letters in written(number).items():
            others = [] if same_name(name, known) else by_name.get(plain(name), [])
            if others and all(far(own, places[other]) for other in others):
                contradicted.setdefault(number, []).append([name, letters])

    meta = {
        "source": "GeoNames export allCountries.zip",
        "license": "CC BY 4.0",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "retrieved": arguments.retrieved,
        "format": "GeoNames number: [lat, lon] or, for an area, [lat, lon, feature code]. "
        "names: the names files and GeoNames use for a number, where there are several. "
        "byName: the number for a name that files give without one",
    }
    arguments.output.parent.mkdir(parents=True, exist_ok=True)
    arguments.output.write_text(
        json.dumps(
            {"meta": meta, "places": places, "names": other_names, "byName": sure},
            ensure_ascii=False,
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )

    def entry(number: str) -> dict:
        names = written(number)
        row = rows.get(JOINED.get(number, number))
        found = {"geonames": row[1], "country": row[8], "code": row[7]} if row else {}
        return {"id": number, "letters": names.total(), "names": names.most_common(4)} | found

    def listed(numbers: list[str]) -> list[dict]:
        return sorted(map(entry, numbers), key=lambda e: (-e["letters"], int(e["id"])))

    sides = {side: Counter() for side in ("sent", "received")}
    for number, names in used.items():
        for (_, side), letters in names.items():
            sides[side]["with number"] += letters
            sides[side]["with coordinates"] += letters * (number in places)
            sides[side]["area"] += letters * (len(places.get(number, [])) == 3)
    report = {
        "places": len(used),
        "with_coordinates": len(places),
        "mentions": sides,
        "missing": listed([n for n in used if n not in places]),
        "areas": listed([n for n in places if len(places[n]) == 3]),
        "towns_for_areas": listed(towns),
        "contradicted": [entry(n) | {"contradicted": c} for n, c in contradicted.items()],
    }
    report["contradicted"].sort(key=lambda e: -sum(n for _, n in e["contradicted"]))
    arguments.report.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v) if isinstance(v, list) else v for k, v in report.items()})


if __name__ == "__main__":
    main()
