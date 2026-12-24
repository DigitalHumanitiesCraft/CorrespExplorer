---
title: Index
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
version: 0.1
created: 2025-12-03
updated: 2026-12-24
authors: [Christopher Pollin]
template:
  name: Vorlage Index
  version: 0.4
  url: https://dhcraft.org/Promptotyping/promptotyping-document/index
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-index
related: [project, data, specification, architecture, design, testing, plan, journal]
---

# Index

Die Wissensbasis von CorrespExplorer richtet sich an Menschen und Coding-Agents, die am Werkzeug arbeiten. Sie liegt unter `knowledge/` im Repository-Root, außerhalb des ausgelieferten Ordners `docs/`, und wird nicht als Teil der Website ausgeliefert ([ADR-008](specification.md#adr-008-wissensbasis-nicht-auf-der-website)). Die Arbeitsregeln für Agenten stehen in `CLAUDE.md` im Repository-Root, code-nahe Übersichten in `knowledge/context-maps/js.md`, `knowledge/context-maps/views.md`, `knowledge/context-maps/tests.md` und `knowledge/context-maps/css.md`. Die gemeinsame Schemaversion der Dokumente steht im Feld `version` dieses Index.

## Dokumente

| Pfad | Funktion | Routing Question | Aktualisierung |
|---|---|---|---|
| [journal.md](journal.md) | Provenance | Was ist offen, und wie ist der heutige Stand entstanden? | bei jedem Übergang, `## Open` bei jeder Übergabe |
| [journal-archive.md](journal-archive.md) | Provenance | Wie lauteten die verdichteten Einträge im Wortlaut? | nur ergänzt, beim Verdichten des Journals |
| [project.md](project.md) | Charter | Wofür ist das Werkzeug da, wofür nicht, und woran wird es entwickelt? | bei Änderung von Zweck oder Abgrenzung |
| [specification.md](specification.md) | Specification | Was soll das Werkzeug für Forschende leisten, was davon tut es, wie prüft man es, und warum ist es so gebaut? | bei neuen Stories, Entscheidungen und Änderungen des Funktionsumfangs |
| [research-situations.md](research-situations.md) | Domain knowledge | Wie forschen Menschen mit Briefen, und wie weit kommt man dabei mit dem Werkzeug? | wenn der Operator oder Forschende eine Situation bestätigen, ändern oder verwerfen |
| [data.md](data.md) | Material | Was liest das Werkzeug, was enthalten die Datensätze und die erzeugten Dateien, wie verhält sich das gemeinsame Briefmodell dazu? | bei neuen Datensätzen, Quellen oder Parser-Änderungen |
| [uncertainty-specification.md](uncertainty-specification.md) | Specification | Wie werden unsichere und fehlende Angaben erkannt, angezeigt und getestet? | bei Änderung der Unsicherheitsbehandlung |
| [design.md](design.md) | Design | Wie sieht die Oberfläche aus, nach welchen gemeinsamen Regeln, was hat der Operator dazu gesagt und was davon gesehen? | bei Änderung von Aufbau, Ansichten oder Gestaltungsregeln |
| [architecture.md](architecture.md) | Architecture | Wie ist das Werkzeug gebaut, welche Teile teilen die Ansichten, was ist ungenutzt, und wo setzt eine Änderung an? | bei Änderung von Modulen, Seiten oder Datenfluss |
| [testing.md](testing.md) | Quality Assurance | Was garantieren die Prüfungen, wie laufen sie, und was bleibt ungeprüft? | bei neuen Prüfungen und nach jeder Prüfrunde |
| [plan.md](plan.md) | Planning | Was ist offen, woher kommt es, und was wartet auf den Operator? | bei neuen Befunden, Entscheidungen und nach deren Erledigung |
| [network-figures.md](network-figures.md) | Domain knowledge | Was lässt sich bei Briefdaten als Netz in Beziehung setzen, und welche Daten braucht es? | vor jeder Arbeit am Netzwerk |

## Neubau

Auf dem Zweig `redesign/2026-12` entsteht die Anwendung neu. Ihre Wissensbasis liegt in [redesign/](redesign/journal.md) und ist englisch. Die übrigen Dokumente dieses Index beschreiben die veröffentlichte Anwendung.

| Pfad | Routing Question |
|---|---|
| [redesign/journal.md](redesign/journal.md) | Was ist offen, und wie kam es dazu? |
| [redesign/plan.md](redesign/plan.md) | In welcher Reihenfolge wird gebaut, und wo entscheidet der Operator? |
| [redesign/project.md](redesign/project.md) | Wofür ist die Anwendung da, und was gilt in jeder Fassung? |
| [redesign/research-questions.md](redesign/research-questions.md) | Welche Fragen beantwortet sie? |
| [redesign/specification.md](redesign/specification.md) | Was muss sie leisten, und woran erkennt man es am Bildschirm? |
| [redesign/data.md](redesign/data.md) | Was enthalten die Bestände, und wie wird gezählt? |
| [redesign/design.md](redesign/design.md) | Wie sieht sie aus, und was hat der Operator dazu gesagt? |
| [redesign/architecture.md](redesign/architecture.md) | Wie ist sie gebaut? |
| [redesign/evaluation.md](redesign/evaluation.md) | Woran wird sie gemessen? |

## Atlas

Die zweite Oberfläche `atlas.html`, die Zeit, Karte, Briefwechsel und Bestandssuche neben dem Explorer anbot, entfernt am 24. Dezember 2026. Ihre Suche steht im Dialog „Briefdaten öffnen“ ([design.md](design.md#suche-nach-veröffentlichten-briefen)), was entfallen ist, in [specification.md](specification.md#mit-dem-atlas-entfallen). Den letzten Stand der Seite und ihrer Beschreibung enthält Commit `c1f6c3a`. „Klassischer Explorer“ meint in älteren Texten den Explorer im Unterschied zum Atlas.

## Modulübersichten

- [JavaScript](context-maps/js.md) erschließt die Einstiegspunkte und geteilten Module.
- [Ansichten](context-maps/views.md) nennt je Modul, was die Ansicht zeigt.
- [Tests](context-maps/tests.md) erschließt die registrierten Suites.
- [CSS](context-maps/css.md) beschreibt Ladereihenfolge und Zuständigkeit der Stylesheets.

## Ablagezonen

- `knowledge/` enthält die Promptotyping Documents.
- `research-artefacts/` enthält den Paper-Entwurf zur Entstehung des Werkzeugs, den Prompt für ein externes LLM-Review, unter `review-2026-11-29/` die Befundgruppen der Durchsicht mit 30 Prüfern und unter `ui-analysis-2026-12-22/` die [Analyse der drei Oberflächen](../research-artefacts/ui-analysis-2026-12-22/README.md) mit Aufnahmen und einer nicht übernommenen Startseite. Dazu kommen der zur Wahl gestellte [neue Einstieg](../research-artefacts/entry-person-first/README.md), die Einstiegsstudie mit dem Lesepfad `interface-study/check-reading.mjs` und frühere Entwürfe unter `startseite/` und `editionsvergleich/`.
- `docs/data/` enthält Beispiel- und Testdatensätze, `preprocessing/` die Python-Skripte, die sie erzeugen.
- `verification/` enthält Prüfwerkzeuge für Bestände außerhalb des Repositorys (`check-corpus.mjs`, `serve_local_corpus.py`) und den festen Aufgabensatz mit berechneten Antworten (`task_set.py`), dazu den Benchmark mit Forschungsaufgaben (`benchmark/`) und Prüfungen einzelner Teile. `tests/browser/` enthält den Smoke-Test und die Browsertests der Ansichten, `.github/workflows/tests.yml` startet sie außer `briefwechsel.py` bei jedem Push. Daten liegen dort nicht.
- `docs/vendor/` enthält Bibliotheken, Schriften und die Länderumrisse mit ihren Lizenzen, `docs/assets/dhcraft/` die Bausteine von Kopf und Fuß der Projektseiten mit Herkunft und Lizenz.

## Lesepfade

- Sessionstart: `CLAUDE.md`, der Abschnitt `## Open` am Anfang von [journal.md](journal.md), dieser Index, dann [plan.md](plan.md) und die Dokumente der Aufgabe.
- Neue Funktion oder Ansicht: [research-situations.md](research-situations.md) (welcher Arbeit sie dient), [specification.md](specification.md) (Story und Aufgabe), [design.md](design.md) (Aufbau, gemeinsame Regeln und Rückmeldungen des Operators), [architecture.md](architecture.md#wo-eine-neue-ansicht-ansetzt).
- Gemeinsame Regeln der Ansichten: [design.md](design.md#gemeinsame-regeln-aller-ansichten), die geteilten Teile in [architecture.md](architecture.md#module), wo die Oberfläche abweicht, in [design.md](design.md#abweichungen-am-2026-12-22).
- Aufräumen: [architecture.md](architecture.md#ungenutzt), [plan.md](plan.md#aufräumen).
- Daten und Parser: [data.md](data.md#was-der-parser-liest), [uncertainty-specification.md](uncertainty-specification.md), [testing.md](testing.md#korpusprüfung).
- Prüfrunde: [testing.md](testing.md#feste-aufgaben) mit den Aufgaben der Specification und `verification/task_set.py`, Befunde nach [plan.md](plan.md).
- Gemeinsames Briefmodell: [data.md](data.md#gemeinsames-brief--und-aussagemodell), [plan.md](plan.md#gemeinsames-briefmodell), `knowledge/data.md` im Repository `gossip`.

## Konvention

Die Wissensbasis folgt der Konvention für Promptotyping Documents mit ihren Vorlagen (https://dhcraft.org/Promptotyping/templates/convention.md). Bis Oktober 2026 (Commit `29dfc15`) bestand sie aus Journal, Context Map, einer Liste bekannter Probleme und Themendokumenten. Am 2026-11-14 wurde sie nach der neuen Richtung des Werkzeugs distilliert, am 2026-11-15 nach dem Umbau von Startseite, Startansicht, Briefliste, Zeit und Themen erneut, nach dem anschließenden Refactoring kuratiert und nach Parserprüfung und Durchgang über die Ansichten noch einmal kuratiert. Am 2026-12-22 wurde sie gegen Code, Daten und Oberfläche geprüft und auf die Forschungssituationen als Maßstab ausgerichtet ([Journal](journal.md)).

## Begriffe

### CMIF

Correspondence Metadata Interchange Format, ein TEI-basiertes Format der TEI Correspondence SIG für den Austausch von Briefmetadaten.

### correspSearch

Webservice der Berlin-Brandenburgischen Akademie der Wissenschaften, der CMIF-Dateien vieler Editionen aggregiert und über eine API durchsuchbar macht.

### Briefsatz

Ein TEI-Eintrag, der einen Brief in einem eigenen Datensatz beschreibt, etwa ein `biblFull` mit `correspDesc`, Signatur, Poststempel und Anschrift. Stefan Zweig Digital veröffentlicht seine Briefmetadaten so.

### Gegenstand

Einer der Reiter des Explorers: Übersicht, Briefe, Personen, Orte, Zeit, Themen. Ein Gegenstand hat eine oder mehrere Darstellungen.

### Darstellung

Eine Figur oder Liste zu einem Gegenstand, etwa Karte, Nach Jahren und Liste unter Orte. Ihre Adresse ist der URL-Parameter `view`.

### Auswahl

Die Menge der Briefe unter allen gesetzten Filtern. Alle Darstellungen zeigen dieselbe Auswahl.

### Arbeitskopf

Der Bereich über jeder Darstellung mit Bestand, Reitern, Darstellungen und den gesetzten Filtern als entfernbare Marken („Gefiltert nach“).

### HSA-Demo

Die eigenständige Seite `briefwechsel.html`, die Schuchardts Briefwechsel mit zwei wählbaren Personen je Jahr nebeneinander zeigt.

### Startseite

In älteren Einträgen der Wissensdokumente die klassische Startseite `index.html`, entfernt am 24. Dezember 2026. Die Adresse leitet seither in die Übersicht. „Atlas-Einstieg“ meint `atlas.html#upload-home`, entfernt am selben Tag.

### Auswahlzeile

Die Zeile am unteren Rand jeder Darstellung mit der Zahl der Briefe in der Auswahl, dem Weg zu ihnen und dem Export. In älteren Texten nennt sie auch die Filter, die heute im Arbeitskopf stehen ([design.md](design.md#auswahlzeile)).

### Briefauszug

Die Briefe der Auswahl als Liste über der Darstellung, geöffnet über die Zahl der Auswahlzeile (`letters-drawer.js`). In der Briefliste führt dieselbe Zahl zur Liste selbst.

### Filterseitenleiste

Das Menü mit den Filterfeldern, geöffnet über „Filter“ ([design.md](design.md#filterseitenleiste)). Sie ersetzte am 2026-11-29 die Schiene, eine schmale Spalte aus Zeichen, die in Journal und Rückmeldungen noch so heißt.

### Forschungssituation

Eine wiederkehrende Arbeit mit Briefen, etwa alles zu einer Person zu finden oder einen Brief im Zusammenhang zu deuten, beschrieben aus Studien und am Werkzeug durchgespielt ([research-situations.md](research-situations.md)). Sie ist der Maßstab für neue Stories.

### Nur erwähnte Person

Jemand, den Briefe des Bestands nennen, ohne dass dort ein Brief von ihm oder an ihn verzeichnet ist. Als Filter gewählt steht die Person für die Briefe, die sie nennen.

### Sprachlegende

Die eine Zeile der Sprachen mit ihren Farben, jede so breit wie ihr Anteil an der Auswahl, die zugleich erklärt, was die Farben bedeuten, und als Sprachfilter dient (`renderLanguageKey()` in `selection-ui.js`). Sie steht in jeder Darstellung mit Sprachfarben, außerhalb der Startansicht über `renderViewLanguageKey()` in `explore.js`.

### Korrespondenzkreis

Die Darstellung Netzwerk in ihrer Grundform: eine Person in der Mitte, ihre Korrespondenten nach Briefzahl und Beginn des Briefwechsels, auf der zweiten Stufe die Erwähnten.

### Raum-Zeit

Die frühere Darstellung, die die Absendeorte auf eine Grundfläche und die Jahre als Höhe darüber stellte. Im Explorer ersetzt sie „Nach Jahren“ mit einer Zeile je Ort, im Editionsvergleich besteht sie weiter.

### Startfigur

Die Figur der früheren Startseite aus kleinen Darstellungen und einem Beispielbrief, mit ihr am 24. Dezember 2026 entfernt.

### Startansicht

Die Darstellung unter dem Reiter „Übersicht“ des Explorers, ein Dashboard kleiner echter Darstellungen, die einander filtern. Sie ist von der Startseite zu unterscheiden.

### Raster

Die Hauptfigur der Themenansicht mit einer Zeile je Thema und einer Zelle je Jahr, getönt auf einer festen Skala nach der Zahl der Briefe. Themen, die Sprachen sind, folgen den übrigen als eigene Gruppe.

### Anteile

Die zweite Figur der Themenansicht, eine Treemap, in der jedes Thema eine Fläche nach seinen Briefen ist.

### Erweiterter Datensatz

Datensatz, der über Absender, Empfänger, Ort und Datum hinaus erwähnte Personen, Orte, Themen und Sprachen enthält, wie das Hugo Schuchardt Archiv. Er wird in Python vorprozessiert und als JSON geladen.

### Aussage

Im gemeinsamen Briefmodell von GOSSIP das, was eine Stelle eines Briefs mit einer dritten Person tut, mit Verweis, Familie, Stimme und Prüfstand ([data.md](data.md#gemeinsames-brief--und-aussagemodell)). Das Werkzeug liest noch keine Aussagen.

### Wissenskorb

Sammlung ausgewählter Briefe, Personen und Orte eines Datensatzes, im localStorage gehalten, über Tabs synchronisiert, per Link teilbar und auf `wissenskorb.html` ausgewertet. In Oberfläche und Commits heißt er auch Korb oder Datenkorb.

### Forschungspfad, Wissenspfad

Eine Folge von Ansichten zu einer Forschungsfrage und ihre geführte Leiste. Seit 2026-11-14 ohne Einstieg in der Oberfläche, seit dem Refactoring vom 2026-11-15 auch aus dem Code entfernt ([specification.md](specification.md#us-33-methodisch-geleitete-exploration)). Der Name lebt nur in den Modulnamen `knowledge-path.js` und `research-paths.js` fort, die heute Korb und Zählung enthalten.

### Editionsübergreifender Space-Time-Cube

`edition-cube.html` für Schönbach als Korrespondenzpartner im Hugo Schuchardt Archiv und in der Nachlassedition. Den Ortskonflikt eines Briefs hält [data.md](data.md#normdaten-und-anschlüsse) fest.
