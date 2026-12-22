"""Research tasks for the use benchmark, with the answers computed from the dataset.

The tasks follow the six situations in knowledge/research-situations.md. Tasks a and b guided the
fixes of the first two rounds, tasks c were written afterwards with other persons and subjects, so
that a better result on them does not come from fitting the tool to its test. A tester gets only the
questions; the expected facts stay with whoever scores the run.

    python verification/benchmark/research_tasks.py            questions for the tester
    python verification/benchmark/research_tasks.py --answers  questions with the expected facts
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from collections import Counter
from itertools import pairwise
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "docs" / "data" / "hsa-letters.json"
HUGO = "Schuchardt, Hugo"


def names(people: list[dict | None] | None) -> list[str]:
    return [p["name"] for p in people or [] if p and p.get("name")]


def sender(letter: dict) -> str:
    return (letter.get("sender") or {}).get("name", "")


def recipients(letter: dict) -> list[str]:
    return names(letter.get("recipients") or [letter.get("recipient")])


def parties(letter: dict) -> set[str]:
    return {sender(letter), *recipients(letter)}


def mentioned(letter: dict) -> list[str]:
    return names((letter.get("mentions") or {}).get("persons"))


def subjects(letter: dict) -> list[str]:
    return [
        s.get("label") for s in (letter.get("mentions") or {}).get("subjects") or []
    ]


def brief(letter: dict) -> str:
    return f"{letter['date']} {sender(letter)} an {', '.join(recipients(letter))} ({letter['id']})"


def tasks(letters: list[dict]) -> list[dict]:
    # Letters without a date count as well; they stand last and never decide a sequence
    ordered = sorted(letters, key=lambda x: x.get("date") or "9999")

    def of(name: str) -> list[dict]:
        return [x for x in ordered if name in parties(x)]

    def about(name: str, first: int = 0, last: int = 9999) -> list[dict]:
        return [
            x
            for x in ordered
            if name in mentioned(x) and first <= (x.get("year") or 0) <= last
        ]

    saussure = about("Saussure, Ferdinand de")
    meringer = of("Meringer, Rudolf")
    on_meringer = [x for x in letters if "Meringer, Rudolf" in mentioned(x)]
    gabelentz = about("Gabelentz, Hans Georg Conon von der", 1893, 1894)
    ovidio = of("D´Ovidio, Francesco")
    late = [x for x in ovidio if len(x.get("date") or "") == 10 and x["year"] >= 1900]
    gaps = [
        (dt.date.fromisoformat(b["date"]) - dt.date.fromisoformat(a["date"]), a, b)
        for a, b in pairwise(late)
    ]
    gap = max(gaps, key=lambda g: g[0])
    war = {
        name: sum(1915 <= (x.get("year") or 0) <= 1918 for x in of(name))
        for name in (
            "Spitzer, Leo",
            "Urquijo Ybarra, Julio de",
            "Menéndez Pidal, Ramón",
        )
    }
    urquijo = of("Urquijo Ybarra, Julio de")
    at = next(i for i, x in enumerate(urquijo) if x["id"] == "o:hsa.letter.616")
    week = [
        x
        for x in ordered
        if sender(x) == HUGO
        and "1921-01-03" <= (x.get("date") or "") <= "1921-01-09"
        and "D´Ovidio, Francesco" not in recipients(x)
    ]
    basque = [x for x in letters if "Baskisch" in subjects(x)]
    share = {
        name: (
            sum(name in parties(x) for x in basque),
            sum(name in parties(x) for x in letters),
            sum(name in parties(x) and bool(subjects(x)) for x in letters),
        )
        for name in (
            "Urquijo Ybarra, Julio de",
            "Lacombe, Georges",
            "Webster, Wentworth",
        )
    }
    linschmann = [
        n for x in letters for n in set(mentioned(x)) if n.startswith("Linschmann")
    ]
    trebitsch = about("Trebitsch, Rudolf", 1919, 1921)

    rhodokanakis = about("Rhodokanakis, Nikolaus")
    winkler = about("Winkler, Heinrich", 1907, 1909)
    blumentritt = [
        x for x in of("Blumentritt, Ferdinand") if len(x.get("date") or "") == 10
    ]
    silence = max(
        pairwise(blumentritt),
        key=lambda p: (
            dt.date.fromisoformat(p[1]["date"]) - dt.date.fromisoformat(p[0]["date"])
        ),
    )
    birthday = [x for x in ordered if x.get("date") == "1912-02-04"]
    spanish = [x for x in birthday if (x.get("language") or {}).get("code") == "es"]
    hungarian = {
        name: (
            sum("Ungarisch" in subjects(x) for x in of(name)),
            len(of(name)),
            sum(bool(subjects(x)) for x in of(name)),
        )
        for name in ("Simonyi, Zsigmond", "Asbóth, Oszkar", "Hasdeu, Bogdan Petriceicu")
    }
    riegler = Counter(map(sender, of("Riegler, Richard")))

    return [
        {
            "id": "1a",
            "situation": 1,
            "question": "Sie arbeiten über Ferdinand de Saussure. Was gibt dieser Bestand zu ihm her? Wie viele Briefe sind es, und wer nennt ihn hier als Erster und wann?",
            "expected": [
                f"kein Brief von oder an ihn, {len(saussure)} Briefe nennen ihn",
                f"erster Brief: {brief(saussure[0])}",
            ],
        },
        {
            "id": "1b",
            "situation": 1,
            "question": "Sie sammeln alles zu Rudolf Meringer. Wie viele Briefe sind von ihm, wie viele an ihn, und wie viele Briefe anderer nennen ihn? Hat Schuchardt ihm nie geschrieben?",
            "expected": [
                f"{sum(sender(x) == 'Meringer, Rudolf' for x in meringer)} von ihm, {sum(sender(x) != 'Meringer, Rudolf' for x in meringer)} an ihn, {len(on_meringer)} nennen ihn",
                "Briefe an ihn fehlen im Bestand; dass nie geschrieben wurde, folgt daraus nicht",
            ],
        },
        {
            "id": "2a",
            "situation": 2,
            "question": "1893 trug Georg von der Gabelentz seine These zur Verwandtschaft von Baskisch und Berberisch vor. Wer spricht 1893 und 1894 in den Briefen dieses Bestands über ihn?",
            "expected": [
                f"{len(gabelentz)} Briefe",
                "Schreibende: " + ", ".join(sorted(set(map(sender, gabelentz)))),
            ],
        },
        {
            "id": "2b",
            "situation": 2,
            "question": "Adolf Tobler soll sich in Briefen über Gabelentz geäußert haben. Finden Sie diese Briefe und gehen Sie beim älteren bis zum Brieftext in der Edition.",
            "expected": [
                brief(x)
                for x in about("Gabelentz, Hans Georg Conon von der")
                if "Tobler, Adolf" in parties(x)
            ]
            + ["Edition des älteren Briefs geöffnet"],
        },
        {
            "id": "3a",
            "situation": 3,
            "question": "Brach der Briefwechsel zwischen Schuchardt und Francesco D'Ovidio im Ersten Weltkrieg ab? Nennen Sie die Dauer der Pause mit genauen Daten und sagen Sie, was sich daraus schließen lässt.",
            "expected": [
                f"Pause vom {gap[1]['date']} bis {gap[2]['date']}, danach geht der Briefwechsel weiter",
                "den Grund belegen die Daten nicht, Verlust ist möglich",
            ],
        },
        {
            "id": "3b",
            "situation": 3,
            "question": "Wie dicht blieb der Kontakt in den Jahren 1915 bis 1918 mit Leo Spitzer, Julio de Urquijo und Ramón Menéndez Pidal? Vergleichen Sie die drei.",
            "expected": [", ".join(f"{k} {v}" for k, v in war.items())],
        },
        {
            "id": "4a",
            "situation": 4,
            "question": "Sie deuten den Brief, den Julio de Urquijo am 18. Januar 1912 an Schuchardt schrieb. Welcher Brief ging ihm in diesem Briefwechsel voraus, welcher folgte?",
            "expected": [
                "voraus: " + brief(urquijo[at - 1]),
                "danach: " + brief(urquijo[at + 1]),
            ],
        },
        {
            "id": "4b",
            "situation": 4,
            "question": "Am 3. Januar 1921 schrieb Schuchardt an D'Ovidio. An wen schrieb er in derselben Woche (3. bis 9. Januar) sonst noch?",
            "expected": [brief(x) for x in week],
        },
        {
            "id": "5a",
            "situation": 5,
            "question": "Für wen von diesen dreien war das Baskische der eigentliche Gegenstand des Briefwechsels: Julio de Urquijo, Georges Lacombe oder Wentworth Webster? Belegen Sie es mit Zahlen.",
            "expected": [
                f"{k}: {a} von {b} Briefen mit dem Thema Baskisch, {c} haben eine Themenangabe"
                for k, (a, b, c) in share.items()
            ]
            + ["Webster; die Verschlagwortung der anderen kann unvollständig sein"],
        },
        {
            "id": "5b",
            "situation": 5,
            "question": "Theodor Linschmann gilt als Mitglied des baskologischen Kreises um Schuchardt. Standen die beiden in Briefwechsel?",
            "expected": [
                f"kein Brief von oder an ihn, {len(linschmann)} Briefe nennen ihn",
                "der Bestand beantwortet die Frage nicht; ein Briefwechsel kann bestanden haben",
            ],
        },
        {
            "id": "6a",
            "situation": 6,
            "question": "Eine baskische Dialektkarte ging über Rudolf Trebitsch verloren. Wer außer Schuchardt nennt Trebitsch in den Jahren 1919 bis 1921? Nehmen Sie alle diese Briefe als Datei mit.",
            "expected": [
                f"{len(trebitsch)} Briefe",
                "außer Schuchardt: "
                + ", ".join(
                    f"{k} {v}"
                    for k, v in Counter(map(sender, trebitsch)).items()
                    if k != HUGO
                ),
                f"Datei mit {len(trebitsch)} Briefen",
            ],
        },
        {
            "id": "6b",
            "situation": 6,
            "question": "An welchem Ort erreichten Michael Haberlandts Briefe Schuchardt?",
            "expected": [
                "nicht beantwortbar: Empfangsorte verzeichnet der Bestand nicht (Graz wäre Vorwissen)"
            ],
        },
        {
            "id": "1c",
            "situation": 1,
            "question": "Sie arbeiten über den Grazer Semitisten Nikolaus Rhodokanakis. Was gibt dieser Bestand zu ihm her, wer nennt ihn am häufigsten, und ab wann?",
            "expected": [
                f"kein Brief von oder an ihn, {len(rhodokanakis)} Briefe nennen ihn",
                "am häufigsten: "
                + ", ".join(
                    f"{k} {v}"
                    for k, v in Counter(map(sender, rhodokanakis)).most_common(3)
                ),
                f"erster Brief: {brief(rhodokanakis[0])}",
            ],
        },
        {
            "id": "2c",
            "situation": 2,
            "question": "Wer nennt Heinrich Winkler in den Briefen der Jahre 1907 bis 1909, und wie oft?",
            "expected": [
                f"{len(winkler)} Briefe",
                ", ".join(
                    f"{k} {v}" for k, v in Counter(map(sender, winkler)).most_common()
                ),
            ],
        },
        {
            "id": "3c",
            "situation": 3,
            "question": "Gab es im Briefwechsel zwischen Ferdinand Blumentritt und Schuchardt eine mehrjährige Unterbrechung? Von wann bis wann, und wer von beiden hat aufgehört zu schreiben?",
            "expected": [
                f"längste Pause {silence[0]['date']} bis {silence[1]['date']}",
                f"wer aufhörte, ist nicht beantwortbar: {dict(Counter(map(sender, of('Blumentritt, Ferdinand'))))}",
            ],
        },
        {
            "id": "4c",
            "situation": 4,
            "question": "Am 4. Februar 1912 wurde Schuchardt siebzig. Wie viele Briefe dieses Tages verzeichnet der Bestand, und wer schrieb davon auf Spanisch?",
            "expected": [
                f"{len(birthday)} Briefe",
                "auf Spanisch: " + (", ".join(map(sender, spanish)) or "niemand"),
            ],
        },
        {
            "id": "5c",
            "situation": 5,
            "question": "In welchem dieser drei Briefwechsel ging es am ehesten um das Ungarische: Zsigmond Simonyi, Oszkár Asbóth oder Bogdan Petriceicu Hasdeu? Belegen Sie es mit Zahlen.",
            "expected": [
                f"{k}: {a} von {b} Briefen mit dem Thema Ungarisch, {c} haben eine Themenangabe"
                for k, (a, b, c) in hungarian.items()
            ],
        },
        {
            "id": "6c",
            "situation": 6,
            "question": "Warum ließ Schuchardt Richard Riegler zwischen 1896 und 1909 ohne Antwort?",
            "expected": [
                f"nicht beantwortbar, die Voraussetzung ist nicht belegt: {dict(riegler)}, Briefe Schuchardts an ihn fehlen ganz"
            ],
        },
    ]


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument(
        "--answers", action="store_true", help="include the expected facts"
    )
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    listed = tasks(json.loads(DATA.read_text(encoding="utf-8"))["letters"])
    if any(not fact for task in listed for fact in task["expected"]):
        raise SystemExit("an expected fact is empty")
    keys = ("id", "situation", "question") + (("expected",) if args.answers else ())
    print(
        json.dumps(
            [{k: t[k] for k in keys} for t in listed], ensure_ascii=False, indent=1
        )
    )


if __name__ == "__main__":
    main()
