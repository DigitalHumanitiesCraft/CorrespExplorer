---
title: Views Context Map
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
created: 2026-11-16
updated: 2026-12-24
related: [../architecture, ../testing, ../design]
---

# Views Context Map

- `atlas.html?dataset=triangle&view=overlap` führt über das Bestandspaar und die Rolle zur gemeinsamen Belegtabelle.

Ansichtsmodule des Explorers. `explore.js` ruft beim Start `init*View(deps)` mit den Abhängigkeiten auf, die Render-Funktion der aktuellen Ansicht bei jedem Wechsel in die Ansicht und nach jeder Filteränderung (`renderView()`). Die Module importieren `explore.js` nicht, damit keine zirkulären Importe entstehen. Gefilterte und alle Briefe lesen sie über die injizierten Funktionen oder über `state` aus `docs/js/state-manager.js`. Eigener Zustand ist Darstellungszustand wie Auswahl, Layout, Zoom und die Brief-IDs des offenen Details. Eine Wahl in einer Ansicht setzt dieselben Filter wie die Seitenleiste, die Briefe der Auswahl öffnet die Briefleiste (`letters-drawer.js`).

Exporte und Abhängigkeiten stehen im Code: Die Importe und die Aufrufe `init*View({…})` in `explore.js` nennen, was eine Ansicht bietet und erhält. Welche Suite welche Funktionen prüft, nennt [tests.md](tests.md).

| Modul | Ansicht |
|---|---|
| overview-view.js | Startansicht: ein Dashboard kleiner Fassungen der echten Ansichten, Zeit nach Sprache mit der Sprachlegende als Sprachfilter, die häufigsten Personen als Liste, Karte oder Ortsliste, Themen und Merkmale der Überlieferung. Jede kleine Ansicht setzt dieselben Filter wie die Seitenleiste, zeigt die Briefe aller übrigen Filter vor dem blassen Gesamtbestand und markiert das Gewählte in der Auswahlfarbe, ihre Beschriftung öffnet die volle Ansicht. `renderDatasetFacts()` füllt den Bereich „Bestand und Datenlage“ der Filterseitenleiste. `oneSidedNote()` sagt, wenn der Bestand für die meisten Briefpartner nur eine Schreibrichtung enthält |
| map-view.js | Karte der Absendeorte (MapLibre, Clustering), Orte und Bündel in der Farbe der Sprache mit den meisten Briefen, die Bündel summieren dazu die Briefe je Sprache (`placeCategoryCounts()`). Karte, Stil und Kacheln der Grundkarte entstehen erst beim ersten Zeigen der Ansicht (`resizeMap()`, ADR-006). Popup je Ort mit Korb, Briefen und häufigsten Absendern, Rückfall ohne Grundkarte mit Hinweis |
| spacetime-view.js | Raum-Zeit-Figur: Absendeorte auf einer Grundfläche nach ihren Koordinaten, die Jahre als Höhe, je Ort eine Säule mit einer Marke je Jahr, deren Fläche die Briefe zählt. Gemeinsame orthografische Projektion aus spacetime-renderer.js mit drei einrastenden Blickrichtungen, Drehen per Ziehen und Pfeiltasten, Zoom und Zurücksetzen, gezeichnet auf einem Canvas mit Achsen und Ortsnamen als SVG darüber. Ein gewählter Ort steht vor den übrigen in `OUTSIDE_OPACITY` |
| persons-view.js | Korrespondentenliste mit Suche, die auch nur Erwähnte findet, Ordnung und Auswahl der Art, Personen-Dialog mit `personFacts()` aus allen Briefen und Wikidata erst auf Klick („Wikidata nicht erreichbar“ getrennt von „Kein Wikidata-Eintrag“). Jede Person mit einem Farbfeld der häufigsten Sprache ihrer Briefe |
| person-profile.js | Profil einer Person auf einer Zeitachse: die Briefe anderer, die sie nennen, darunter die Briefe von ihr und an sie, am Fuß die Briefe der übrigen Filter ohne die Personenwahl zum Vergleich. Eine Seite ohne Briefe heißt fehlend, ohne einen Grund zu nennen. Jede Marke öffnet ihre Briefe ([US-49](../specification.md#us-49-eine-person-auf-der-zeitachse)) |
| letters-view.js | Briefliste: Zeilen aus der Sicht der zentralen Person (Person des Filters, sonst `findEgo()`), die Gegenseite und Richtung statt der Person in jeder Zeile nennen, Gruppen nach Jahr, bei vielen Briefen nach Monat, oder nach Anfangsbuchstaben, am Ende die Briefe ohne Platz auf der Zeitachse. Bei einem einzelnen Jahr zeigt `letters-calendar.js` die Tage mit ihren Belegen. Das Gruppenprofil dient sonst der Navigation. Die Zeilen einer Gruppe werden erst geschrieben, wenn sie beim Scrollen in die Nähe des sichtbaren Teils kommt. `exchangeOf()` liefert dem Dialog den vorigen und nächsten Brief desselben Briefwechsels. Brief-Dialog mit allen Angaben und allen Einträgen der Quelle, darunter ergänztes Datum, weitere Absendeorte, jede Anschrift auf eigener Zeile und die Briefe derselben Signatur mit anderem Datum, die sich im Dialog öffnen lassen. Gruppen und Zeilen teilt die Briefleiste. Die Zeile über der Liste nennt keine Briefzahl, die steht am unteren Rand, die Sprache einer Zeile ist ein Farbfeld, das die Sprachlegende unter der Figur erklärt |
| letters-drawer.js | Briefleiste am unteren Rand jeder Ansicht: eine Zeile nennt die Zahl der Briefe der Auswahl und öffnet die Liste nach oben über der Ansicht, die ihren Zustand behält. In der Briefliste führt dieselbe Zahl zur Liste selbst. Höhe über einen Griff per Ziehen oder Pfeiltasten, Escape schließt. Zeilen und Brief-Dialog sind die der Briefliste |
| letters-calendar.js | Briefkalender eines Jahres in der Briefliste, ordnet Briefe nach Datierungspräzision einem Tag oder einer gesonderten Gruppe zu |
| timeline-view.js | Die eine Zeitansicht vom ganzen Zeitraum bis zum einzelnen Brief. Oben das Jahresprofil der Auswahl in den Sprachfarben, gezeichnet unter allen Filtern außer dem Zeitraum, mit Balken der undatierten Briefe. Ziehen über das Profil oder die Pfeiltasten wählen den Zeitraum, der der Zeitraum der Seitenleiste ist. Unten der gewählte Zeitraum in der feinsten noch lesbaren Auflösung, in Abschnitten von Monaten bis Jahren oder bei wenigen Briefen als einzelne Marken auf einer echten Zeitachse, mit zentraler Person deren Briefe oberhalb und die Briefe an sie unterhalb der Achse. Umschalt und Enter oder Klick legt die Briefe eines Jahres in den Korb. Hinter der Auswahl steht der ganze Bestand je Jahr blass (`PALE_TOKEN`), außerhalb eines Zeitraums verblasst sie (`OUTSIDE_OPACITY`). Die Briefe öffnet die Zahl am unteren Rand. Zwei Tabellen als Textalternative, jede mit eigenem Namen |
| topics-view.js | Themen in zwei Figuren derselben Themen: das Raster als Standard, eine Zeile je Thema und eine Zelle je Jahr auf einer festen Skala für jede Figur, mit einem Balken für alle Briefe des Themas, geordnet nach dem Höhepunkt und blockweise beim Scrollen, und die Treemap „Anteile“, je Thema eine Fläche nach seinen Briefen, gruppiert nach der Art des Themas. Die Wahl eines Themas setzt den Themenfilter, darunter stehen Korrespondenten, Orte und benachbarte Themen der Wahl als eigene Filter. Das Raster liegt auf einem Canvas unter den Zeilen als HTML-Optionen. Themen, die Sprachen sind, folgen in den zeitlichen Ordnungen als eigene Gruppe unter einer Linie. Alle Themen stehen in Raster und Treemap in der Themenfarbe, eine Sprachlegende hat die Ansicht nicht |
| places-view.js | Ortsliste, teilbares Detail mit `placeDetail`, Koordinatenabdeckung, Wikidata und Tabelle. Schlüssel durchgehend `placeKey` |
| network-view.js | Zwei Arten. Zuerst der Korrespondenzkreis um eine Person (Standard `mostConnectedPerson()`) mit ihren Korrespondenten und auf einer zweiten Ebene den Personen, die deren Briefe erwähnen, beschriftet, soweit Platz ist, Sehnen für Briefe zwischen Korrespondenten. Daneben das Netzwerk aller (D3-Kräftelayout) des Briefwechsels, der Zeitgenossen oder der Themen, Aufbau über `NETWORK_BUILDERS`, das Layout wird vorab berechnet. Knoten mit Roving Tabindex, Enter wählt, eine Kante öffnet die Briefe zwischen zwei Personen, breitere Sehnen liegen beim Zeigen oben (`chordPaintOrder()`). Stufenschalter, Weg zurück und „Auswahl aufheben“ stehen in einer Zeile über der Figur, darunter die Sprachlegende. Tabelle der Verbindungen als Textalternative |
| mentions-view.js | Erwähnungsfluss als Sankey-Diagramm (d3-sankey) mit Suchfeld als Combobox in der Figur, Flüsse und Seitenknoten in der Farbe der häufigsten Sprache ihrer Briefe, Seitenknoten fokussierbar, Tabelle aller Erwähnungspaare als Textalternative, Briefliste im Dialog `.modal` |
| calendar-history.js | Kalender mit Wochenzeile und Schreibrichtung, Wochentage, ungenaue Daten und Chronik mit Karten, kompakter und zweispaltiger Darstellung |
| exchange-year-chart.js | Jahresvergleich von zwei oder drei Briefwechseln im Personenvergleich mit Summe des Zeitraums (`lettersOfPeriod()`). Die beiden Jahre des Zeitraums setzen den Filter der Seite (`onPeriod`) |
| chronik-view.js | Liefert der Zeitansicht und der Chronik Kontext zu einem Brief: seine Stelle im Briefwechsel zweier Personen, Lebensdaten und Alter nach einer Wikidata-Anreicherung auf Klick |
| comparison-view.js | Vergleich zweier Personen, Zeiträume oder Orte über die Indexschlüssel, Suchfelder als Combobox, Top-Orte ohne Platzhalter „Unbekannt“ (`isKnownPlace`) |
| view-support.js | keine Ansicht, gemeinsame Helfer |

## Karte mit Personennetz im Atlas

`atlas.html` öffnet die kombinierte Variante mit `view=map&network=places` und gesetztem Absendeortvergleich. `atlas.js` verwaltet die gewählte Kartenmarke und gibt ihre gefilterten Briefzeilen an `atlas-person-network.js`. Das Netz verwendet die Paarbildung aus `atlas-exchanges.js` und übergibt die Briefzeilen einer Kante an `atlas-records.js`. `project-workspace.css` ordnet Karte, Netz und Briefliste an. `atlas-person-network.css` gestaltet Kanten, Beschriftungen und die vollständige Verbindungsliste.

## Gemeinsame Helfer

- `view-support.js`: `readTokens(names)` liest Werte aus `tokens.css` für D3-Attribute, die `var()` nicht auflösen. `bindCombobox(input, listbox, options)` gibt Suchfeldern `role="combobox"`, eine Liste mit `role="option"`, Pfeiltasten, Enter, Escape und `aria-activedescendant` (Erwähnungsfluss, Vergleich). `renderDataTable(host, table)` schreibt die Tabelle unter einer Grafik, die ein unauffälliger Schalter einblendet, mit der Beschriftung aus der Option `label`, jede Zelle escaped; Zahlen erhalten den Tausenderpunkt, außer in den Spalten der Option `rawColumns` (Jahre). `selectionMarks()` liefert die Marken des Filtersatzes, `describeFilters()` und `filterSentence()` bilden den Satz über aktive Filter, `explore.js` nutzt `filterSentence()` im Exportdialog. `toggleBasketButton()` schaltet einen Korbeintrag über einen Stern und meldet einen vollen Korb (Karte, Briefliste, Brief-Dialog). `detailRow()`, `buildPersonLink()`, `buildPlaceLink()`, `authorityUrl()`, `buildCorrespSearchUrl()` und `correspSearchLink()` bauen Zeilen und Links der Dialoge.
- Aus `../utils.js`: Escaping (`escapeHtml`, `safeUrl`), `personKey`, `placeKey`, `letterRecipients`, `foldText`, `isMultiYearSpan`, `debounce`, `showToast`, `openModal`, `closeModal`, reduzierte Bewegung (`motionMs`, `prefersReducedMotion`).
- Aus `../formatters.js`: `formatDateWithPrecision`, `formatPersonName`, `formatPlaceName`, die Klassen der Präzision und `formatNumber` und `plural` für Zahlen.
- Aus `../selection-ui.js`: `countOf()` für Zählangaben, `renderLanguageKey()` für die Sprachlegende als Filter, `languageCategory()`, `languageColor()` und `dominantLanguages()` für die Farbe einer Marke nach der Sprache ihrer Briefe, `PALE_TOKEN` und `OUTSIDE_OPACITY` für das blasse Ganze. Die Startansicht ruft `renderLanguageKey()` selbst auf, die übrigen Ansichten mit Sprachfarben über die Abhängigkeit `renderLanguageKey(host, {others})` aus `explore.js`, die Zählung, Filter und Liste der übrigen Sprachen einsetzt.
- Aus `../mini-figures.js`: `loadLand()` lädt die Ländergrenzen einmal je Seite für die kleine Karte der Startansicht und für die Raum-Zeit-Figur, `mapFrame()`, `frameProjection()` und `landPath()` zeichnen die kleine Karte. `smallGeometry()` dient nur dem kleinen Korrespondenzkreis der klassischen Startseite.
- Sprachbezeichnungen und -farben über `languageLabel()`, `LANGUAGE_COLORS`, `isRestLanguage()` und `NO_LANGUAGE` aus `../constants.js`. Eine Sprache ohne Eintrag in `LANGUAGE_COLORS` gehört zu den übrigen Sprachen (`other`). Netzwerkvorgaben über `NETWORK_DEFAULTS`, Kartenvorgaben über `MAP_DEFAULTS`.
- Korbaktionen über `addLettersToBasket()` (Zeitansicht) und `addEntityToBasket()` (Korrespondenten, Orte) aus `../basket.js`, Elemente aus `../dom-cache.js`.
- `chronik-view.js` nutzt zusätzlich `enrichPerson()` und `formatLifeDates()` aus `../wikidata-enrichment.js` und fällt ohne `getAllLetters` auf `state.getAllLetters()` aus `docs/js/state-manager.js` zurück.

## Farben der Grafiken

Farbe bedeutet die Sprache der Briefe, die Themen stehen außerhalb dieser Kodierung (Regel 5). Netzwerk und Erwähnungsfluss nehmen ihre übrigen Farben aus Tokens ([design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md#farben)).

- Netzwerk aller: Personen in Briefwechsel und Zeitgenossen `--color-role-sender`, Themen `--color-role-topic`, Organisationen `--color-role-organization`, Kanten `--color-text-light`, hervorgehobene Kanten und Beschriftung `--color-text`, Knotenrand `--color-bg`
- Korrespondenzkreis: Personen und Organisationen in der Farbe der häufigsten Sprache ihrer Briefe (`languageColor()`), die nur Erwähnten auf dem äußeren Ring in `--color-text`, die Sprachlegende nennt diese Farbe, solange der Ring steht
- Erwähnungsfluss: Mitte `--color-primary`, Flüsse und Seitenknoten in der Farbe der Sprache ihrer Briefe, Text `--color-text` und `--color-text-light`

## Einzelheiten je Modul

- `timeline-view.js`: Oberhalb von `LETTER_LIMIT` Briefen im gewählten Zeitraum zählt die untere Figur in Abschnitten, sonst zeichnet sie jeden Brief. Kontext eines Briefs (Stelle im Briefwechsel, Alter) kommt aus `chronik-view.js`.
- `chronik-view.js`: Index der Briefwechsel je Personenpaar über alle Empfänger, jeder Eintrag nennt seine Stelle darin. Unbekannte Personen bilden kein Paar.
- `comparison-view.js`: Zeiträume aus den Jahren der Briefe, frei eingebbar. Personen und Orte der Suchliste mit Briefzahl.
- `places-view.js`: `coordinateCoverage()` liefert `all`, `none` oder `mixed`. Die Marke für fehlende Koordinaten steht nur bei `mixed`.
- `network-model.js` (reine Funktionen, von `network-view.js` gezeichnet): `findEgo()` liefert die Person, die an mindestens der Hälfte der Briefe beteiligt ist, `networkWithoutEgo()` blendet sie im Netzwerk aller aus. Beschriftungen stehen in einer eigenen Ebene ohne Überlappung (`placeEgoLabels()`).
