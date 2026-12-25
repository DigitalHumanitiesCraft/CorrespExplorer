"""Build the data of the entry page from the CMIF files listed by correspSearch.

Reads the folder that fetch_cmif_directory.py filled (manifest.json and the files) and counts it with
count_cmif_directory.py, so the rules for persons and years stay in one place. Writes three files:

editions.json  one record per edition with letters, years, main persons and licence, and the listed
               files that gave no letters
persons.json   every person with the editions they occur in, loaded only for a search
stage.json     the people of the picture, each with the editions that belong to them, and the letters
               between them

An edition is identified by the address of its file, a person by the address of the authority record
without its scheme. persons.json is large, so it lists the addresses once and counts within that list.
A person known only by name stays apart per edition and has no key, because equal names are no proof.

The files keep the licences of their editions, which editions.json names. What is written here are
counts, names and titles taken from them.

Usage: python -X utf8 -I preprocessing/build_entry.py <folder of fetched files> docs/app/data/entry --retrieved 2026-12-24
           docs/app/data/entry --retrieved 2026-12-24
"""

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # python -I leaves the script's own folder out
from count_cmif_directory import count

# Up to this share of the main person an edition counts as the letters of many people
MANY_SHARE = 0.5
# From this share on a letter with somebody is a letter with the main person
SOLE_SHARE = 0.95
MAIN_PERSONS = 4
# Addresses that name no record: unknown persons of different editions are not one person
NO_RECORD = {"correspSearch.net/unknown", "d-nb.info/gnd", "viaf.org/viaf"}
RULER = re.compile(r"Herzog|König|Kaiser|Kronprinz|Bischof|Kurfürst|Graf\b|Fürst")

# Names on the picture where the surname alone is missing, wrong or shared with somebody larger
SHORT_NAMES: dict[str, str] = {
    "d-nb.info/gnd/118629662": "C. M. v. Weber",
    "d-nb.info/gnd/116765968": "Constance de Salm",
    "d-nb.info/gnd/118584138": "Moritz von Sachsen",
    "d-nb.info/gnd/118557211": "Jean Paul",
    "d-nb.info/gnd/118554700": "A. v. Humboldt",
    "d-nb.info/gnd/118545426": "Hammer-Purgstall",
    "d-nb.info/gnd/11853579X": "Friedrich der Weise",
    "d-nb.info/gnd/118529935": "Elisabeth Charlotte d’Orléans",
    "d-nb.info/gnd/118584588": "Leopold Mozart",
    "d-nb.info/gnd/118607987": "Friedrich Schlegel",
    "d-nb.info/gnd/118688634": "Elisabeth von Preußen",
    "viaf.org/viaf/49493819": "Catherine II",
    "d-nb.info/gnd/118554727": "W. v. Humboldt",
    "d-nb.info/gnd/118504185": "Bettina Brentano",
    "ssrq-sds-fds.ch/persons-db-edit/?query=org002601": "Rat zu St. Gallen",
    "d-nb.info/gnd/118574884": "Ludwig von Bayern",
    "d-nb.info/gnd/131601598": "Karl Anton von Hohenzollern",
    "d-nb.info/gnd/118731017": "Mariette",
    "d-nb.info/gnd/118607049": "Schlegel’s Gattin",
    "d-nb.info/gnd/118540246": "K. E. Goethe",
    "d-nb.info/gnd/119263297": "Nees von Esenbeck",
    "d-nb.info/gnd/118535749": "Friedrich II.",
    "d-nb.info/gnd/118577905": "Marie Antoinette",
    "name:Pernod Fils": "Pernod Fils",
    "d-nb.info/gnd/118577867": "Maria Theresia",
    "d-nb.info/gnd/118545906": "K. A. v. Hardenberg",
    "d-nb.info/gnd/118535986": "Friedrich Wilhelm III.",
    "d-nb.info/gnd/118626175": "Rahel Varnhagen",
    "d-nb.info/gnd/118554719": "K. v. Humboldt",
    "d-nb.info/gnd/118610058": "Friedrich Karl",
    "d-nb.info/gnd/118515055": "Klemens Brentano",
    "kniffler.ub.rub.de/exist/apps/Kniffler/register/org/K01004.xml": "Kniffler & Co.",
    "d-nb.info/gnd/117044237": "Millin",
    "d-nb.info/gnd/118587668": "Friedrich Nicolai",
    "d-nb.info/gnd/118626167": "K. A. Varnhagen",
    "d-nb.info/gnd/11873721X": "Constanze Mozart",
    "d-nb.info/gnd/118570951": "le Fort",
    "d-nb.info/gnd/11856014X": "Karl August",
    "d-nb.info/gnd/119472449": "Sokollu Mehmed Pasha",
    "d-nb.info/gnd/118605941": "Eugen von Savoyen",
    "d-nb.info/gnd/11851508X": "Sophie Brentano",
    "d-nb.info/gnd/118505076": "Herzog August II.",
    "d-nb.info/gnd/118532529": "Ferdinand III.",
    "d-nb.info/gnd/118775782": "J. G. Jacobi",
    "d-nb.info/gnd/118534432": "J. R. Forster",
    "d-nb.info/gnd/11880510X": "Adele Schopenhauer",
    "viaf.org/viaf/15798950": "d’Estournelles",
}

# Editions of many people carry the name of the edition, where needed in German and English
COLLECTIONS: dict[str, str | dict[str, str]] = {
    "https://thbw.hadw-bw.de/cmif.xml": "Theologenbriefwechsel",
    "https://ub.fau.de/pub/briefsammlung_trew.cmif.xml": "Briefsammlung Trew",
    "https://www.jeanpaul-edition.de/correspSearch/jeanpaul-umfeld_CMIF.xml": {
        "de": "Kontextbriefe zu Jean Paul",
        "en": "Context letters to Jean Paul",
    },
    "https://exileletters.de/api/document/context/correspSearch.xml": "Exile Letters",
    "https://lebenswelten-digital.bbaw.de/api/cmif.xql": "Ostpreußische Gutsarchive",
    "https://textgridlab.org/1.0/tgcrud-public/rest/textgrid:40q4r/data": "Goethes Farbenlehre",
    "https://francke-halle.de/beacon/hallesche_pastoren_in_pennsylvania_7.xml": "Pastoren in Pennsylvania",
    "https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0067": "Angelika Kauffmann",
    "https://raw.githubusercontent.com/FloChiff/DAHNProject/master/Correspondence/Berlin_Intellectuals/cmif_bi.xml": "Berlin Intellectuals",
    "https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0132": "Göschen",
    "https://raw.githubusercontent.com/deutschestextarchiv/soldatenbriefe/main/scripts/CMIF.xml": "Soldatenbriefe",
    "https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0133": "Gneisenau",
    "http://diglib.hab.de/edoc/ed000213/download/cmi.xml": "Fruchtbringende Gesellschaft",
    "http://www.bokselskap.no/NorKorr/NLI_Norgesbrev_CMIF.xml": "Norgesbrev",
    "https://labcontent.sbb.berlin/datenset-frauen-im-fokus/CMIF-FrauenImFokus.xml": "Frauen* im Fokus",
    "https://zenodo.org/record/4664447/files/briefe-mainzer-republik.xml": "Mainzer Republik",
    "https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0038": "Dolomieu",
}


def known(key: str) -> bool:
    """Whether the key is an authority record, so that the same key in two editions means one person."""
    return not key.startswith("name:") and key not in NO_RECORD


def natural(name: str) -> str:
    """'Goethe, Johann Wolfgang von' as 'Johann Wolfgang von Goethe'."""
    name = re.sub(r"\s*\([^)]*\)|\s*\[[^\]]*\]", "", name).strip()
    parts = [part.strip() for part in name.split(",") if part.strip()]
    if len(parts) == 2 and not RULER.search(parts[1]):
        return f"{parts[1]} {parts[0]}"
    return ", ".join(parts)


def surname(name: str) -> str:
    name = re.sub(r"\s*\([^)]*\)", "", name)
    return name.split(",")[0].strip() if "," in name else name.split()[-1]


def edition_of(record: dict, editions_with: Counter) -> dict:
    years = record["years"]
    first = min(years, default=None)
    return {
        "title": record["title"],
        "provider": record["provider"],
        "source": record["source"],
        "licence": record["licence"],
        "letters": record["letters"],
        "persons": record["persons"],
        "first": first,
        "years": [years.get(year, 0) for year in range(first, max(years) + 1)] if years else [],
        "noYear": record["letters_without_year"],
        "farYears": record["letters_in_far_years"],
        "central": record["central_share"],
        "main": [
            [name, letters, written, key if known(key) else 0, editions_with[key] if known(key) else 1]
            for key, name, letters, written in record["all_persons"][:MAIN_PERSONS]
        ],
        "direct": record["readable_in_browser"],
    }


def persons_of(records: list[dict]) -> list[list]:
    """[key or 0, name, [number of the edition, letters, letters written], ...], most letters first."""
    persons: dict[tuple, list] = {}
    for number, record in enumerate(records):
        for key, name, letters, written in record["all_persons"]:
            own = (key, None) if known(key) else (key, number)
            row = persons.setdefault(own, [key if known(key) else 0, name])
            row.append([number, letters, written])
    return sorted(persons.values(), key=lambda p: (-letters_of(p), p[1], p[2]))


def letters_of(person: list) -> int:
    return sum(entry[1] for entry in person[2:])


def stage_of(editions: list[dict], persons: list[list]) -> dict:
    """Give every edition to its main person, or to nobody but itself where many people write."""
    inside: dict[int, list[tuple[int, int, int, int]]] = defaultdict(list)
    for position, person in enumerate(persons):
        for number, letters, written in person[2:]:
            inside[number].append((letters, letters_of(person), written, position))
    groups: dict[tuple, dict] = {}
    for number, edition in enumerate(editions):
        # In an exchange of two both have all letters: the one with more letters overall leads, then the
        # one who wrote more of these
        who = max(inside[number])[3]
        many = edition["central"] <= MANY_SHARE
        group = groups.setdefault((many, number if many else who), {"who": who, "many": many, "own": []})
        group["own"].append(number)
    people = sorted(groups.values(), key=lambda g: -sum(editions[n]["letters"] for n in g["own"]))

    place = {group["who"]: number for number, group in enumerate(people) if not group["many"]}
    links: Counter = Counter()
    for number, group in enumerate(people):
        if group["many"]:
            continue
        for own in group["own"]:
            if editions[own]["central"] < SOLE_SHARE:
                continue
            for letters, _, _, position in inside[own]:
                other = place.get(position)
                if other is not None and other != number:
                    pair = (min(number, other), max(number, other))
                    links[pair] = max(links[pair], letters)

    out = []
    for group in people:
        key, name, *entries = persons[group["who"]]
        sources = [editions[number]["source"] for number in group["own"]]
        if group["many"]:
            if sources[0] not in COLLECTIONS:
                raise SystemExit(
                    f"COLLECTIONS needs a name for {editions[group['own'][0]]['title']}, {sources[0]}"
                )
            short = COLLECTIONS[sources[0]]
        else:
            short = SHORT_NAMES.get(key or f"name:{name}") or surname(name)
        out.append(
            {
                "name": natural(name),
                "short": short,
                "key": key,
                "many": group["many"],
                "all": letters_of(persons[group["who"]]),
                "in": len(entries),
                "editions": sources,
            }
        )
    return {"people": out, "links": [[a, b, n] for (a, b), n in links.most_common()]}


def write(path: Path, content: dict) -> None:
    path.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--retrieved", required=True, help="day the files were fetched, YYYY-MM-DD")
    arguments = parser.parse_args()
    manifest = json.loads((arguments.folder / "manifest.json").read_text(encoding="utf-8"))
    work = [item for item in manifest.items() if item[1]["status"] == 200]
    with ProcessPoolExecutor(6) as pool:
        # The entry shows no places, so no coordinates are looked up
        counted = list(pool.map(partial(count, arguments.folder, set()), work, chunksize=4))
    records = [record for record in counted if record["letters"]]
    empty = [record for record in counted if not record["letters"]]
    missing = [
        {"title": entry["title"], "provider": entry["provider"], "source": source}
        for source, entry in manifest.items()
        if entry["status"] != 200
    ]
    missing += [{key: record[key] for key in ("title", "provider", "source")} for record in empty]

    editions_with = Counter(key for record in records for key, *_ in record["all_persons"])
    editions = [edition_of(record, editions_with) for record in records]
    persons = persons_of(records)
    arguments.output.mkdir(parents=True, exist_ok=True)
    write(
        arguments.output / "editions.json",
        {"retrieved": arguments.retrieved, "editions": editions, "unavailable": missing},
    )
    write(
        arguments.output / "persons.json",
        {"sources": [edition["source"] for edition in editions], "persons": persons},
    )
    stage = stage_of(editions, persons)
    write(arguments.output / "stage.json", stage)
    letters = sum(edition["letters"] for edition in editions)
    print(f"{len(editions)} editions, {letters} letters, {len(missing)} files without letters")
    print(f"{len(persons)} persons, {len(stage['people'])} on the picture, {len(stage['links'])} links")


if __name__ == "__main__":
    main()
