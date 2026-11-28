---
title: Abnahme am Material
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
language: de
status: draft
created: 2026-11-28
updated: 2026-11-28
---

# Abnahme am Material

Die Pfade beziehen sich auf die Wurzel des CorrespExplorer-Repositories am Referenzcommit im [Index](INDEX.md). Beide Fassungen bekommen dieselbe Eingabe und Forschungsfrage. Pro Aufgabe stehen das erwartete Ergebnis, der sichtbare Bedienweg, die tatsächlich erreichten Einzelbelege und eine mögliche Verschlechterung im Vergleichsbericht. Die Form der Darstellung ist frei.

| Aufgabe | Quelle und Erwartung |
| --- | --- |
| Jahresauswahl auf ihre zeitliche Auflösung prüfen | `data/hsa/CMIF.xml`, 1913. Die 333 Briefe enthalten 328 Tages-, drei Monats- und zwei Jahresdatierungen. Alle fünf ohne genauen Tag bleiben im Jahresbestand zugänglich. |
| Einen Tagesbefund belegen | Dieselbe Quelle, 30. Dezember 1913. Vier Briefe, davon drei an die Bezugsperson und einer von ihr. Die eingehende Teilmenge umfasst genau drei. Jeder Brief führt zur Edition. |
| Rolle eines Ortes beim Export erhalten | `docs/data/schoenbach.xml`, Eintrag mit `key="5"`, 1. September 1911. Detail, gefiltertes CSV und JSON enthalten Zdislavice als Absendeort und Graz als Empfangsort. Der GeoNames-Identifier des Empfangsorts lautet 2778067. |
| Filter wechseln und die Auswahl wieder öffnen | HSA, 1887 und Deutsch: 160 Briefe. Die Wahl außerhalb der Jahresachse ersetzt das Jahr und erhält die Sprache: 206 Briefe. Das Wiederöffnen desselben Zustands liefert dieselbe Auswahl. |
| Gewissheit von Auflösung unterscheiden | `docs/data/test-uncertainty.xml` ist eine synthetische Regression. Fall 006 nennt einen Tag mit niedriger Gewissheit, Fall 025 Grenzen von 1850 bis 1950. Gesondert prüfen, dass die Jahresstatistik den zweiten Fall nicht dem Jahr 1850 zuschlägt. |

## Zusätzlich für die Vergleichsvariante

Zwei Editionen getrennt einlesen, je Edition auf dieselbe Zeitspanne einschränken und die Befunde über Quellenkennung und Einzelbrief zurückverfolgen. Bei gleichlautenden lokalen Schlüsseln, unaufgelösten Namen oder fehlender Datierung die jeweilige Entscheidung festhalten. Vergleichsresultate an den XML-Einträgen nachzählen. Eine weitere Edition erst nach dem ersten Bau zum Übertragungstest heranziehen. Ein unabhängiger Leser prüft dabei auch, was die neue Fassung verloren hat. Der Versuch mit Forschenden, die ihre eigenen Daten einbringen, bleibt eine eigene fachliche Prüfung.

## Erster editionsübergreifender Sollbefund

Über die volle erfasste Zeitspanne werden pro Edition die Briefbeschreibungen gezählt, deren Versand- oder Empfangsaktion die betreffende Personenkennung nennt. Die beiden XML-Bestände haben keine identische ursprüngliche Personen-URI. Im [GND-Datensatz](https://lobid.org/gnd/116859989.json) steht VIAF 7520092 als `sameAs` zu GND 116859989. Das ist der Nachweis für genau diese Zuordnung. Eine Gleichsetzung allein nach dem Nachnamen würde hier auch den zweiten Schönbach-Eintrag verwechseln.

- `data/hsa/CMIF.xml`: 32 Briefbeschreibungen mit `https://viaf.org/viaf/7520092`. [Ein Editionsbeleg](https://gams.uni-graz.at/o:hsa.letter.8307).
- `docs/data/schoenbach.xml`: 4 Briefbeschreibungen mit `https://d-nb.info/gnd/116859989`. [Ein Editionsbeleg](https://schoenbach.acdh.oeaw.ac.at/schoenbach001.html).

## Briefwechselvergleich im HSA

`uv run tests/browser/briefwechsel.py <Basisadresse>` prüft die erreichbaren Editionslinks gegen Absender und Empfänger der CMIF-Datei. Jeder Brief muss innerhalb seines Briefwechsels genau einmal erreichbar sein. Erwähnte Personen zählen nicht als Briefpartner. Kalenderjahre nutzen die bestehende Regel `axisYear`; alle übrigen Belege stehen außerhalb der Achse. Die fachliche Evaluation mit Forschenden ist offen.

2026-11-28, am CMIF ohne Orts- oder Themenfilter nachgezählt. Die Zahlen geben Briefe von Schuchardt / an Schuchardt an.

| Gemeinsames Jahr | Lacombe | Urquijo |
| --- | --- | --- |
| 1913 | 18 / 28 | 21 / 24 |
| 1912 | 45 / 50 | 43 / 35 |

1913 überwiegen in beiden Paaren die an Schuchardt adressierten Briefe. 1912 kehrt sich die Richtung im Urquijo-Paar um. Der [Brief vom 13. Juni 1913](https://gams.uni-graz.at/o:hsa.letter.654) nennt Lacombe in einem Registerverweis, während Versand und Empfang Urquijo und Schuchardt nennen. Er gehört allein in die Urquijo-Auswahl. Der [Brief vom 2. Januar 1912](https://gams.uni-graz.at/o:hsa.letter.5357) belegt die Gegenrichtung für Lacombe. Prüfe im Browser für jedes Jahr, ob beide sichtbaren Richtungszählungen am selben Jahr hängen und die Beleglisten zum gewählten Paar gehören. Ein Jahr mit null Treffern unter einem Filter und eine fehlende Jahreszuordnung sind getrennte Fälle.
