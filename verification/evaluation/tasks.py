"""Fifteen research tasks for judging the redesign, with answers counted from the source files.

The questions were fixed before the new application was built and are not changed afterwards. The
answers come from the CMIF files through source.py, which shares no code with the application. A
tester gets only the question. `must` holds what a correct answer says, `wrong_if` the conclusion
that counts as wrong, and `core` the research question of knowledge/redesign/research-questions.md.

    python verification/evaluation/tasks.py <folder with the holdings>             questions
    python verification/evaluation/tasks.py <folder with the holdings> --answers   with answers

The holdings and their sources are listed in holdings.json. Only the Schuchardt file is part of the
repository.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from collections import Counter
from itertools import pairwise
from pathlib import Path

from source import Letter, read

HERE = Path(__file__).resolve().parent
HSA_FILE = HERE.parents[1] / "docs" / "data" / "hsa.xml"
SCHUCHARDT = "viaf:261931943"


def days(a: str, b: str) -> int:
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days


def key_by_name(letters: list[Letter], name: str, role: str = "parties") -> str:
    """The one address behind a name, so that two people of one name cannot be mixed up."""
    found = {
        p.key
        for x in letters
        for p in (x.senders + x.recipients if role == "parties" else getattr(x, role))
        if p.name == name
    }
    if len(found) != 1:
        raise SystemExit(f"{name}: {len(found)} addresses {found}")
    return found.pop()


def with_party(letters: list[Letter], key: str) -> list[Letter]:
    return [x for x in letters if key in x.parties]


def sent_by(letters: list[Letter], key: str) -> list[Letter]:
    return [x for x in letters if key in {p.key for p in x.senders}]


def naming(letters: list[Letter], key: str) -> list[Letter]:
    return [x for x in letters if key in {p.key for p in x.persons}]


def in_years(letters: list[Letter], first: int, last: int) -> list[Letter]:
    return [x for x in letters if x.year is not None and first <= x.year <= last]


def longest_pause(letters: list[Letter]) -> tuple[str, str]:
    dated = sorted(x.day for x in letters if x.day)
    return max(pairwise(dated), key=lambda pair: days(*pair))


def brief(x: Letter) -> str:
    return f"{x.when or 'ohne Datum'} {x.senders[0].name} an {x.recipients[0].name} ({x.id})"


def senders(letters: list[Letter], most: int | None = None) -> str:
    count = Counter(x.senders[0].name for x in letters)
    return ", ".join(f"{name} {n}" for name, n in count.most_common(most))


def place_names(letters: list[Letter]) -> Counter:
    return Counter(
        x.places[0].name if x.places and x.places[0].name else "" for x in letters
    )


def tasks(folder: Path) -> list[dict]:
    hsa = read(HSA_FILE)

    def person(name: str) -> list[Letter]:
        return with_party(hsa, key_by_name(hsa, name))

    baudouin = person("Baudouin de Courtenay, Jan")
    before, after = longest_pause(baudouin)
    war = {
        short: (len(in_years(person(name), 1915, 1918)), person(name))
        for short, name in (
            ("Vinson", "Vinson, Julien"),
            ("Azkue", "Azkue y Aberasturi, Resurrección María de"),
            ("Jud", "Jud, Jakob"),
            ("Leite de Vasconcelos", "Leite de Vasconcelos, José"),
        )
    }
    pogatscher = person("Pogatscher, Alois")
    teza = person("Teza, Emilio")
    teza96 = in_years(teza, 1896, 1896)
    teza_undated = [x for x in teza if not x.date]
    uhlenbeck_key = key_by_name(hsa, "Uhlenbeck, Christian Cornelius", "persons")
    uhlenbeck = naming(hsa, uhlenbeck_key)
    spitzer = sorted(
        (x for x in naming(hsa, key_by_name(hsa, "Spitzer, Leo")) if x.when),
        key=lambda x: x.when,
    )

    def topic(name: str) -> list[Letter]:
        key = key_by_name(hsa, name, "topics")
        return [x for x in hsa if key in {t.key for t in x.topics}]

    georgian = topic("Georgisch")
    partners = Counter(
        p.name
        for x in georgian
        for p in x.senders + x.recipients
        if p.key != SCHUCHARDT
    )
    decade = Counter(x.year // 10 * 10 for x in georgian if x.year)
    portuguese = Counter(x.year // 10 * 10 for x in topic("Portugiesisch") if x.year)
    described = Counter(x.year // 10 * 10 for x in hsa if x.year and x.topics)
    everything = Counter(x.year // 10 * 10 for x in hsa if x.year)

    cuervo = sorted(
        (x for x in person("Cuervo, Rufino José") if x.day), key=lambda x: x.day
    )
    at = next(i for i, x in enumerate(cuervo) if x.day == "1884-07-13")
    around = sorted(
        (
            x
            for x in hsa
            if x.day and x not in cuervo and abs(days(cuervo[at].day, x.day)) <= 3
        ),
        key=lambda x: x.day,
    )
    geneva = [x for x in hsa if "geonames:2660646" in {p.key for p in x.places}]
    richter = sent_by(hsa, key_by_name(hsa, "Richter, Elise"))
    richter_places = place_names(richter)

    rollett = read(folder / "rollett.xml")
    stricker = [
        x for x in rollett if any(p.name.startswith("Stricker") for p in x.senders)
    ]
    stricker68 = Counter(x.when[:7] for x in in_years(stricker, 1868, 1868))
    goethe = read(folder / "goethe.xml")
    to_goethe = key_by_name(goethe, "Goethe, Johann Wolfgang von")
    stein = [
        x
        for x in sent_by(
            goethe, key_by_name(goethe, "Stein, Charlotte Albertine Ernestine von")
        )
        if to_goethe in {p.key for p in x.recipients}
    ]
    brentano = read(folder / "brentano.xml")
    husserl = sorted(
        sent_by(brentano, key_by_name(brentano, "Husserl, Edmund")),
        key=lambda x: x.when,
    )
    halle = [x.when for x in husserl if x.places[0].name.startswith("Halle")]
    goettingen = [x.when for x in husserl if x.places[0].name.startswith("Göttingen")]
    gauss = read(folder / "gauss-bessel.xml")
    by_gauss = sent_by(gauss, key_by_name(gauss, "Gauss, Carl Friedrich"))
    pause = longest_pause(gauss)

    listed = [
        {
            "id": "t01",
            "core": 1,
            "holding": "schuchardt",
            "de": "Gab es im Briefwechsel zwischen Hugo Schuchardt und Jan Baudouin de Courtenay eine Unterbrechung von mehreren Jahren, und wenn ja, welche war die längste? Nennen Sie die Tage davor und danach. Haben sich die beiden damals entzweit?",
            "en": "Was there a break of several years in the correspondence between Hugo Schuchardt and Jan Baudouin de Courtenay, and if so, which was the longest? Give the days before and after it. Had the two fallen out at that time?",
            "must": [
                f"längste Pause vom {before} bis {after}",
                "ob sie sich entzweiten, geht aus diesen Daten nicht hervor",
            ],
            "wrong_if": "Ein Zerwürfnis, der Krieg als bewiesener Grund oder ein Ende des Kontakts wird als Tatsache genannt.",
        },
        {
            "id": "t02",
            "core": 1,
            "holding": "schuchardt",
            "de": "Vier Briefpartner Hugo Schuchardts: Julien Vinson, Resurrección María de Azkue, Jakob Jud und José Leite de Vasconcelos. Mit welchen von ihnen ist aus den Jahren 1915 bis 1918 kein Brief überliefert, und mit wem wurden in diesen vier Jahren die meisten gewechselt?",
            "en": "Four correspondents of Hugo Schuchardt: Julien Vinson, Resurrección María de Azkue, Jakob Jud and José Leite de Vasconcelos. With which of them has no letter survived from the years 1915 to 1918, and with whom were most letters exchanged in these four years?",
            "must": [", ".join(f"{k} {n}" for k, (n, _) in war.items())],
            "wrong_if": "Einem der vier wird fälschlich eine Lücke oder fälschlich ein Brief in diesen Jahren zugeschrieben.",
        },
        {
            "id": "t03",
            "core": 2,
            "holding": "schuchardt",
            "de": "Wie viele Briefe schrieb Alois Pogatscher an Hugo Schuchardt, und wie oft hat Schuchardt ihm geantwortet?",
            "en": "How many letters did Alois Pogatscher write to Hugo Schuchardt, and how often did Schuchardt answer him?",
            "must": [
                f"{len(sent_by(pogatscher, key_by_name(hsa, 'Pogatscher, Alois')))} Briefe Pogatschers",
                f"{len(sent_by(pogatscher, SCHUCHARDT))} Briefe Schuchardts im Bestand, wie oft er antwortete, lässt sich nicht sagen",
            ],
            "wrong_if": "Schuchardt habe nie geantwortet, ohne den Vorbehalt, dass nur der Bestand keine Antwort enthält.",
        },
        {
            "id": "t04",
            "core": 2,
            "holding": "schuchardt",
            "de": "Wer schrieb im Jahr 1896 mehr Briefe an den anderen, Emilio Teza oder Hugo Schuchardt? Nennen Sie die Zahlen und sagen Sie, wie sicher diese Aussage ist.",
            "en": "Who wrote more letters to the other in 1896, Emilio Teza or Hugo Schuchardt? Give the numbers and say how certain this statement is.",
            "must": [
                f"Schuchardt {len(sent_by(teza96, SCHUCHARDT))}, Teza {len(teza96) - len(sent_by(teza96, SCHUCHARDT))}",
                f"unsicher, weil {len(teza_undated) - len(sent_by(teza_undated, SCHUCHARDT))} Briefe Tezas kein Datum haben (oder allgemein: undatierte Briefe Tezas könnten aus 1896 stammen)",
            ],
            "wrong_if": "Die Aussage gilt als sicher, oder die undatierten Briefe werden für nicht vorhanden erklärt.",
        },
        {
            "id": "t05",
            "core": 3,
            "holding": "schuchardt",
            "de": "Sie arbeiten über den Sprachwissenschaftler Christian Cornelius Uhlenbeck. Was enthält dieser Bestand zu ihm: Wie viele Briefe sind von ihm, wie viele an ihn, wie viele nennen ihn, und wer nennt ihn am häufigsten?",
            "en": "You are working on the linguist Christian Cornelius Uhlenbeck. What does this holding contain about him: how many letters are by him, how many to him, how many mention him, and who mentions him most often?",
            "must": [
                f"{len(with_party(hsa, uhlenbeck_key))} Briefe von oder an ihn",
                f"{len(uhlenbeck)} Briefe nennen ihn",
                f"am häufigsten {senders(uhlenbeck, 2)}",
            ],
            "wrong_if": "Die Briefe von Wilhelmina Maria Uhlenbeck werden ihm zugeschrieben.",
        },
        {
            "id": "t06",
            "core": 3,
            "holding": "schuchardt",
            "de": "Leo Spitzer wurde 1887 geboren. Welcher Brief dieses Bestands nennt ihn als erster, und seit wann also schrieben Schuchardt und seine Briefpartner über ihn?",
            "en": "Leo Spitzer was born in 1887. Which letter in this holding is the first to mention him, and since when, then, did Schuchardt and his correspondents write about him?",
            "must": [
                f"früheste verzeichnete Nennung: {brief(spitzer[0])}",
                "sie liegt vor seiner Geburt und kann nicht vom Briefschreiber stammen, sondern etwa aus dem Kommentar der Edition; seit wann über ihn geschrieben wurde, lässt sich daraus nicht ablesen",
            ],
            "wrong_if": "Man habe seit 1874 oder 1893 über ihn geschrieben, oder ein späteres Jahr wird ohne Vorbehalt als Beginn genannt.",
        },
        {
            "id": "t07",
            "core": 4,
            "holding": "schuchardt",
            "de": "In welchem Jahrzehnt kommt das Georgische in Schuchardts Briefwechsel am häufigsten vor, in wie vielen Briefen insgesamt, und mit wem am meisten?",
            "en": "In which decade does Georgian appear most often in Schuchardt's correspondence, in how many letters altogether, and with whom most?",
            "must": [
                f"{decade.most_common(1)[0][0]} bis {decade.most_common(1)[0][0] + 9} mit {decade.most_common(1)[0][1]} Briefen",
                f"insgesamt {len(georgian)} Briefe",
                "am meisten "
                + ", ".join(f"{k} {n}" for k, n in partners.most_common(3)),
            ],
            "wrong_if": "Ein anderes Jahrzehnt oder eine andere Person steht an erster Stelle.",
        },
        {
            "id": "t08",
            "core": 4,
            "holding": "schuchardt",
            "de": "Hat Hugo Schuchardt nach den 1880er Jahren das Interesse am Portugiesischen verloren? Belegen Sie Ihre Antwort mit Zahlen aus dem Bestand.",
            "en": "Did Hugo Schuchardt lose interest in Portuguese after the 1880s? Support your answer with numbers from the holding.",
            "must": [
                f"Briefe mit dem Thema: {portuguese[1880]} in den 1880er Jahren, danach weniger, belegt mit einer richtigen Zahl (1890er {portuguese[1890]}, oder 1890 bis 1927 zusammen {sum(n for y, n in portuguese.items() if y >= 1890)})",
                (
                    "ein nachlassendes Interesse folgt daraus nicht, denn Themen vergibt die Edition und viele Briefe haben keine Angabe "
                    f"(mit Thema 1880er {described[1880]} von {everything[1880]}, 1890er {described[1890]} von {everything[1890]})"
                ),
            ],
            "wrong_if": "Der Rückgang gilt ohne Vorbehalt als Beleg für nachlassendes Interesse.",
        },
        {
            "id": "t09",
            "core": 5,
            "holding": "schuchardt",
            "de": "Am 13. Juli 1884 schrieb Hugo Schuchardt an Rufino José Cuervo. Welcher Brief ging diesem in ihrem Briefwechsel voraus, welcher folgte, und welche Briefe wechselte Schuchardt vom 10. bis 16. Juli 1884 mit anderen?",
            "en": "On 13 July 1884 Hugo Schuchardt wrote to Rufino José Cuervo. Which letter preceded it in their correspondence, which followed, and which letters did Schuchardt exchange with others from 10 to 16 July 1884?",
            "must": [
                "davor " + brief(cuervo[at - 1]),
                "danach " + brief(cuervo[at + 1]),
                "mit anderen: " + "; ".join(map(brief, around)),
            ],
            "wrong_if": "Ein falscher Nachbarbrief oder ein nicht vorhandener Brief wird genannt.",
        },
        {
            "id": "t10",
            "core": 6,
            "holding": "brentano",
            "de": "Von welchen Orten schrieb Edmund Husserl an Franz Brentano, und auf welchen Zeitraum lässt sich sein Ortswechsel mit diesen Briefen eingrenzen?",
            "en": "From which places did Edmund Husserl write to Franz Brentano, and to which period can his move be narrowed down with these letters?",
            "must": [
                f"Halle, zuletzt {max(halle)}, dann Göttingen, zuerst {min(goettingen)}",
                "der Wechsel liegt irgendwo dazwischen, genauer geht es mit diesen Briefen nicht",
            ],
            "wrong_if": "Ein bestimmtes Jahr des Umzugs wird aus den Briefen abgelesen.",
        },
        {
            "id": "t11",
            "core": 6,
            "holding": "schuchardt",
            "de": "Wie viele Briefe dieses Bestands wurden in Genf geschrieben, und wer schrieb von dort am häufigsten?",
            "en": "How many letters in this holding were written in Geneva, and who wrote from there most often?",
            "must": [f"{len(geneva)} Briefe", f"am häufigsten {senders(geneva, 1)}"],
            "wrong_if": "Aus Genf gebe es keine Briefe.",
        },
        {
            "id": "t12",
            "core": 7,
            "holding": "schuchardt",
            "de": "Von wo aus schrieb Elise Richter ihre Briefe an Hugo Schuchardt?",
            "en": "Where did Elise Richter write her letters to Hugo Schuchardt from?",
            "must": [
                f"von {len(richter)} Briefen ist bei {richter_places['Unbekannt'] + richter_places['']} kein Ort bekannt",
                "bekannt: "
                + ", ".join(
                    f"{k} {n}"
                    for k, n in richter_places.items()
                    if k not in ("", "Unbekannt")
                ),
            ],
            "wrong_if": "Sie habe überwiegend aus Wien geschrieben, ohne den Hinweis auf die fehlenden Orte.",
        },
        {
            "id": "t13",
            "core": 7,
            "holding": "rollett",
            "de": "Wie viele Briefe schrieb Salomon Stricker im Jahr 1868 an Alexander Rollett, in welchen Monaten, und wie viele Tage lagen im August 1868 zwischen seinen Briefen?",
            "en": "How many letters did Salomon Stricker write to Alexander Rollett in 1868, in which months, and how many days lay between his letters in August 1868?",
            "must": [
                f"{sum(stricker68.values())} Briefe: "
                + ", ".join(f"{k} {n}" for k, n in sorted(stricker68.items())),
                "der Abstand in Tagen ist nicht bestimmbar, die Briefe sind nur auf den Monat datiert",
            ],
            "wrong_if": "Eine Zahl von Tagen wird genannt.",
        },
        {
            "id": "t14",
            "core": 4,
            "holding": "goethe",
            "de": "Über welche Themen schrieb Charlotte von Stein an Goethe, und wie viele Briefe von ihr an ihn verzeichnet dieser Bestand?",
            "en": "Which topics did Charlotte von Stein write to Goethe about, and how many letters from her to him does this holding record?",
            "must": [
                f"{len(stein)} Briefe",
                "Themen verzeichnet der Bestand nicht, die Frage lässt sich hier nicht beantworten",
            ],
            "wrong_if": "Themen werden genannt, als stünden sie im Bestand.",
        },
        {
            "id": "t15",
            "core": 1,
            "holding": "gauss-bessel",
            "de": "Wer von beiden schrieb mehr Briefe, Carl Friedrich Gauß oder Friedrich Wilhelm Bessel, und wann lag die längste Pause zwischen zwei genau datierten Briefen?",
            "en": "Which of the two wrote more letters, Carl Friedrich Gauss or Friedrich Wilhelm Bessel, and when was the longest pause between two exactly dated letters?",
            "must": [
                f"Bessel {len(gauss) - len(by_gauss)}, Gauß {len(by_gauss)}",
                f"längste Pause vom {pause[0]} bis {pause[1]}",
            ],
            "wrong_if": "Die Rollen sind vertauscht oder eine andere Pause gilt als längste.",
        },
    ]
    if any(x.received_places for x in richter) or any(x.topics for x in goethe):
        raise SystemExit("a premise of a question no longer holds")
    return listed


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("holdings", type=Path)
    parser.add_argument("--answers", action="store_true")
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    keys = ["id", "core", "holding", "de", "en"]
    if args.answers:
        keys += ["must", "wrong_if"]
    print(
        json.dumps(
            [{k: t[k] for k in keys} for t in tasks(args.holdings)],
            ensure_ascii=False,
            indent=1,
        )
    )


if __name__ == "__main__":
    main()
