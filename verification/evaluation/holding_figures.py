"""Print the figures of the bundled archive that knowledge/redesign/data.md states.

Counts from the CMIF source with source.py, without any code of the application, and compares the
prepared letter file with it, so that a fault of the preparation shows here.

Usage: python verification/evaluation/holding_figures.py
"""

import json
import statistics
from collections import Counter
from pathlib import Path

from source import Thing, read

DATA = Path(__file__).resolve().parents[2] / "docs" / "data"
UNNAMED_PLACE = {"", "Unbekannt"}


def key(person: Thing) -> str:
    """The key of source.py, or the name where the source gives an authority without a number."""
    return f"name:{person.name}" if person.key.endswith("/") else person.key


def main() -> None:
    letters = read(DATA / "hsa.xml")
    people = [{key(p) for p in letter.senders + letter.recipients} for letter in letters]
    parties = Counter(k for keys in people for k in keys)
    centre = parties.most_common(1)[0][0]
    by_centre = [centre in {key(p) for p in letter.senders} for letter in letters]
    sides: dict[str, set[bool]] = {}
    sizes: Counter = Counter()
    for keys, sent in zip(people, by_centre, strict=True):
        for other in keys - {centre}:
            sides.setdefault(other, set()).add(sent)
            sizes[other] += 1
    days = Counter(letter.day for letter in letters if letter.day)
    years = Counter(letter.year for letter in letters if letter.year)
    places = [next((p for p in letter.places if p.name not in UNNAMED_PLACE), None) for letter in letters]
    languages = Counter(language.name for letter in letters for language in letter.languages)
    topics = [len({topic.key for topic in letter.topics}) for letter in letters]
    prepared = json.loads((DATA / "hsa-letters.json").read_text(encoding="utf-8"))["letters"]
    figures = {
        "letters": len(letters),
        "years": (min(years), max(years)),
        "by the central person, to them": (sum(by_centre), len(letters) - sum(by_centre)),
        "without the central person": sum(centre not in keys for keys in people),
        "correspondents": len(sides),
        "only to, only by, both": tuple(
            sum(value == wanted for value in sides.values()) for wanted in ({False}, {True}, {True, False})
        ),
        "letters of the two-sided exchanges": sum(sizes[k] for k, v in sides.items() if len(v) == 2),
        "median size, with one letter": (
            statistics.median(sizes.values()),
            sum(n == 1 for n in sizes.values()),
        ),
        "share of the thirty largest": round(sum(n for _, n in sizes.most_common(30)) / len(letters), 3),
        "to the day": sum(days.values()),
        "to the month, to the year": tuple(sum(len(letter.when) == n for letter in letters) for n in (7, 4)),
        "without a date": sum(letter.year is None for letter in letters),
        "places of dispatch": len({p.key for p in places if p}),
        "letters without a known place": sum(p is None for p in places),
        "topics, letters with, assignments, with several": (
            len({topic.key for letter in letters for topic in letter.topics}),
            sum(n > 0 for n in topics),
            sum(topics),
            sum(n > 1 for n in topics),
        ),
        "persons mentioned, letters with": (
            len({p.key for letter in letters for p in letter.persons}),
            sum(bool(letter.persons) for letter in letters),
        ),
        "languages, the first": (len(languages), languages.most_common(1)),
        "busiest year, busiest day": (years.most_common(1), days.most_common(1)),
        "prepared file, dates that differ": (
            len(prepared),
            sum((a.when or "") != (b.get("date") or "") for a, b in zip(letters, prepared, strict=False)),
        ),
    }
    for name, value in figures.items():
        print(f"{name}: {value}")


if __name__ == "__main__":
    main()
