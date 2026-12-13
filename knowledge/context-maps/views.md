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
updated: 2026-12-13
related: [../architecture, ../testing, ../design]
---

# Views Context Map

- `atlas.html?dataset=triangle&view=overlap` führt über das Bestandspaar und die Rolle zur gemeinsamen Belegtabelle.

Ansichtsmodule des Explorers. `explore.js` ruft beim Start `init*View(deps)` mit den Abhängigkeiten auf, die Render-Funktion der aktuellen Ansicht bei jedem Wechsel in die Ansicht und nach jeder Filteränderung (`renderView()`). Die Module importieren `explore.js` nicht, damit keine zirkulären Importe entstehen. Gefilterte und alle Briefe lesen sie über die injizierten Funktionen oder über `state` aus `docs/js/state-manager.js`. Eigener Zustand ist Darstellungszustand wie Auswahl, Layout, Zoom und die Brief-IDs des offenen Details. Eine Wahl in einer Ansicht setzt dieselben Filter wie die Seitenleiste, die Briefe der Auswahl öffnet die Briefleiste (`letters-drawer.js`).

Die Spalte Exporte nennt, was andere Module importieren. Was nur die Tests importieren, steht unter [Reine Teile für die Tests](#reine-teile-für-die-tests).

| Modul | Ansicht | Abhängigkeiten aus explore.js | Exporte |
|---|---|---|---|
| overview-view.js | Startansicht: ein Dashboard kleiner Fassungen der echten Ansichten, Zeit nach Sprache mit der Sprachlegende als Sprachfilter, Korrespondenzkreis, Karte oder Ortsliste, Themen und Merkmale der Überlieferung. Jede kleine Ansicht setzt dieselben Filter wie die Seitenleiste, zeigt die Briefe aller übrigen Filter vor dem blassen Gesamtbestand und markiert das Gewählte in der Auswahlfarbe, ihre Beschriftung öffnet die volle Ansicht. `renderDatasetFacts()` füllt die Angaben zum Bestand hinter dem Info-Zeichen der Seitenleiste | getAllLetters, getFilteredLetters, getDataIndices, getCorpusSummary, getCorpusQuality, getFilterState, togglePerson, togglePlace, toggleSubject, toggleLanguage, toggleFeature, setYearRange, releaseYears, showLettersWithFeature, showLettersOfYear, switchView, isViewAvailable, openLanguageList | initOverviewView, renderOverview, renderDatasetFacts |
| map-view.js | Karte der Absendeorte (MapLibre, Clustering), Orte und Bündel in der Farbe der Sprache mit den meisten Briefen, die Bündel summieren dazu die Briefe je Sprache (`placeCategoryCounts()`). Karte, Stil und Kacheln der Grundkarte entstehen erst beim ersten Zeigen der Ansicht (`resizeMap()`, ADR-006). Popup je Ort mit Korb, Briefen und häufigsten Absendern, Rückfall ohne Grundkarte mit Hinweis | getPlaceAggregation, applyPlaceFilter, applyPersonFilter, revealLetters, renderLanguageKey | initMapView, updateMapPlaces, resizeMap, aggregateLettersByPlace |
| spacetime-view.js | Raum-Zeit-Figur: Absendeorte auf einer Grundfläche nach ihren Koordinaten, die Jahre als Höhe, je Ort eine Säule mit einer Marke je Jahr, deren Fläche die Briefe zählt. Gemeinsame orthografische Projektion aus spacetime-renderer.js mit drei einrastenden Blickrichtungen, Drehen per Ziehen und Pfeiltasten, Zoom und Zurücksetzen, gezeichnet auf einem Canvas mit Achsen und Ortsnamen als SVG darüber. Ein gewählter Ort steht vor den übrigen in `OUTSIDE_OPACITY` | getDataIndices, togglePlace, showLettersOfPlaceYear, pickYear, renderLanguageKey | initSpacetimeView, renderSpacetime |
| persons-view.js | Korrespondentenliste mit Suche, Ordnung und Auswahl der Art, Personen-Dialog mit `personFacts()` aus allen Briefen und Wikidata erst auf Klick („Wikidata nicht erreichbar“ getrennt von „Kein Wikidata-Eintrag“). Jede Person mit einem Farbfeld der häufigsten Sprache ihrer Briefe | getFilteredLetters, getAllLetters, getDataIndices, showLettersOfPerson, renderLanguageKey | initPersonsView, renderPersonsList |
| letters-view.js | Briefliste: Zeilen aus der Sicht der zentralen Person (Person des Filters, sonst `findEgo()`), die Gegenseite und Richtung statt der Person in jeder Zeile nennen, Gruppen nach Jahr, bei vielen Briefen nach Monat, oder nach Anfangsbuchstaben, am Ende die Briefe ohne Platz auf der Zeitachse. Bei einem einzelnen Jahr zeigt `letters-calendar.js` die Tage mit ihren Belegen. Das Gruppenprofil dient sonst der Navigation. Die Zeilen einer Gruppe werden erst geschrieben, wenn sie beim Scrollen in die Nähe des sichtbaren Teils kommt. Brief-Dialog mit allen Angaben und allen Einträgen der Quelle, darunter ergänztes Datum, weitere Absendeorte, jede Anschrift auf eigener Zeile und die Briefe derselben Signatur mit anderem Datum, die sich im Dialog öffnen lassen. Gruppen und Zeilen teilt die Briefleiste. Die Zeile über der Liste nennt keine Briefzahl, die steht in der Auswahlzeile, die Sprache einer Zeile ist ein Farbfeld, das die Sprachlegende unter der Figur erklärt | getFilteredLetters, hasActiveFilter, showLettersOfPerson, renderLanguageKey | initLettersView, renderLettersList, showLetterDetail, clearLetterSearch, sortLetters, renderLetterGroups, bindLetterRows, rowCentre, letterDirection |
| letters-drawer.js | Briefleiste am unteren Rand jeder Ansicht: eine Zeile nennt die Zahl der Briefe der Auswahl und öffnet die Liste nach oben über der Ansicht, die ihren Zustand behält. In der Briefliste führt dieselbe Zahl zur Liste selbst. Höhe über einen Griff per Ziehen oder Pfeiltasten, Escape schließt. Zeilen und Brief-Dialog sind die der Briefliste | getFilteredLetters, getTotal, hasActiveFilter, openLetterList, onToggle | initLettersDrawer, setDrawerOpen, updateLettersDrawer |
| timeline-view.js | Die eine Zeitansicht vom ganzen Zeitraum bis zum einzelnen Brief. Oben das Jahresprofil der Auswahl in den Sprachfarben, gezeichnet unter allen Filtern außer dem Zeitraum, mit Balken der undatierten Briefe. Ziehen über das Profil oder die Pfeiltasten wählen den Zeitraum, der der Zeitraum der Seitenleiste ist. Unten der gewählte Zeitraum in der feinsten noch lesbaren Auflösung, in Abschnitten von Monaten bis Jahren oder bei wenigen Briefen als einzelne Marken auf einer echten Zeitachse, mit zentraler Person deren Briefe oberhalb und die Briefe an sie unterhalb der Achse. Umschalt und Enter oder Klick legt die Briefe eines Jahres in den Korb. Hinter der Auswahl steht der ganze Bestand je Jahr blass (`PALE_TOKEN`), außerhalb eines Zeitraums verblasst sie (`OUTSIDE_OPACITY`). Die Briefe öffnet die Zahl der Auswahlzeile. Zwei Tabellen als Textalternative, jede mit eigenem Namen | getFilteredLetters, getAllLetters, showUndatedLetters, showLetterDetail, setPeriod, renderLanguageKey | initTimelineView, renderTimeline |
| topics-view.js | Themen in zwei Figuren derselben Themen: das Raster als Standard, eine Zeile je Thema und eine Zelle je Jahr auf einer festen Skala für jede Figur, mit einem Balken für alle Briefe des Themas, geordnet nach dem Höhepunkt und blockweise beim Scrollen, und die Treemap „Anteile“, je Thema eine Fläche nach seinen Briefen, gruppiert nach der Art des Themas. Die Wahl eines Themas setzt den Themenfilter, darunter stehen Korrespondenten, Orte und benachbarte Themen der Wahl als eigene Filter. Das Raster liegt auf einem Canvas unter den Zeilen als HTML-Optionen. Themen, die Sprachen sind, folgen im Raster als eigene Gruppe unter einer Linie, ein Thema, das wie eine Sprache der Briefe heißt, steht in Raster und Treemap in deren Farbe | getFilteredLetters, getAllLetters, toggleSubject, togglePerson, togglePlace, renderLanguageKey | initTopicsView, renderTopicsList, topicCounts, subjectProfiles |
| places-view.js | Ortsliste, teilbares Detail mit `placeDetail`, Koordinatenabdeckung, Wikidata und Tabelle. Schlüssel durchgehend `placeKey` | getFilteredLetters, getAllLetters, getDataIndices, openPlaceLetters, onDetailChange, onDataUpdated | initPlacesView, renderPlacesList, placeDetail, restorePlaceDetail, focusPlaceDetail |
| network-view.js | Zwei Arten. Zuerst der Korrespondenzkreis um eine Person (Standard `mostConnectedPerson()`) mit ihren Korrespondenten und auf einer zweiten Ebene den Personen, die deren Briefe erwähnen, jeder Knoten beschriftet, Sehnen für Briefe zwischen Korrespondenten. Daneben das Netzwerk aller (D3-Kräftelayout) des Briefwechsels, der Zeitgenossen oder der Themen, Aufbau über `NETWORK_BUILDERS`, das Layout wird vorab berechnet. Knoten mit Roving Tabindex, Enter wählt, eine Kante öffnet die Briefe zwischen zwei Personen, breitere Sehnen liegen beim Zeigen oben (`chordPaintOrder()`). Stufenschalter, Info-Zeichen, Weg zurück und „Auswahl aufheben“ stehen in einer Zeile über der Figur, darunter die Sprachlegende. Tabelle der Verbindungen als Textalternative | getFilteredLetters, getAllLetters, applyPersonFilter, applySubjectFilter, showLettersBetween, revealLetters, renderLanguageKey | initNetworkView, renderNetwork, findEgo, mostConnectedPerson, buildEgoNetwork, egoLayout |
| mentions-view.js | Erwähnungsfluss als Sankey-Diagramm (d3-sankey) mit Suchfeld als Combobox in der Figur, Flüsse und Seitenknoten in der Farbe der häufigsten Sprache ihrer Briefe, Seitenknoten fokussierbar, Tabelle aller Erwähnungspaare als Textalternative, Briefliste im Dialog `.modal` | getFilteredLetters, showLetterDetail, renderLanguageKey | initMentionsView, renderMentionsFlow |
| calendar-history.js | Kalender, Wochentage, ungenaue Daten und Chronik mit Karten, kompakter und zweispaltiger Darstellung | Auswahl, Briefdialog, Verlauf und Quellenart aus explore.js | renderHistory |
| chronik-view.js | Liefert der Zeitansicht und der Chronik Kontext zu einem Brief: seine Stelle im Briefwechsel zweier Personen, Lebensdaten und Alter nach einer Wikidata-Anreicherung auf Klick | über timeline-view.js: getFilteredLetters, getAllLetters, onEnriched | initChronikView, correspondenceContext, contextText, personAge, lifeDatesOf |
| comparison-view.js | Vergleich zweier Personen, Zeiträume oder Orte über die Indexschlüssel, Suchfelder als Combobox, Top-Orte ohne Platzhalter „Unbekannt“ (`isKnownPlace`) | getFilteredLetters, getIndices, applyPersonFilter, applyPlaceFilter, applyFilters, switchView, renderLanguageKey | initComparisonView, setComparisonMode, renderComparison |
| view-support.js | keine, gemeinsame Helfer | keine | selectionMarks, filterSentence, readTokens, bindCombobox, renderDataTable, toggleBasketButton, focusViewHeading, detailRow, correspSearchLink, authorityUrl, buildCorrespSearchUrl, buildPersonLink, buildPlaceLink |

## Karte mit Personennetz im Atlas

`atlas.html` öffnet die kombinierte Variante mit `view=map&network=places` und gesetztem Absendeortvergleich. `atlas.js` verwaltet die gewählte Kartenmarke und gibt ihre gefilterten Briefzeilen an `atlas-person-network.js`. Das Netz verwendet die Paarbildung aus `atlas-exchanges.js` und übergibt die Briefzeilen einer Kante an `atlas-records.js`. `project-workspace.css` ordnet Karte, Netz und Briefliste an. `atlas-person-network.css` gestaltet Kanten, Beschriftungen und die vollständige Verbindungsliste.

## Gemeinsame Helfer

- `view-support.js`: `readTokens(names)` liest Werte aus `tokens.css` für D3-Attribute, die `var()` nicht auflösen. `bindCombobox(input, listbox, options)` gibt Suchfeldern `role="combobox"`, eine Liste mit `role="option"`, Pfeiltasten, Enter, Escape und `aria-activedescendant` (Erwähnungsfluss, Vergleich). `renderDataTable(host, table)` schreibt die Tabelle unter einer Grafik, die ein unauffälliger Schalter einblendet, mit der Beschriftung aus der Option `label`, jede Zelle escaped; Zahlen erhalten den Tausenderpunkt, außer in den Spalten der Option `rawColumns` (Jahre). `selectionMarks()` liefert die Marken der Auswahlzeile, `describeFilters()` und `filterSentence()` bilden den Satz über aktive Filter, `explore.js` nutzt `filterSentence()` im Exportdialog. `toggleBasketButton()` schaltet einen Korbeintrag über einen Stern und meldet einen vollen Korb (Karte, Briefliste, Brief-Dialog). `detailRow()`, `buildPersonLink()`, `buildPlaceLink()`, `authorityUrl()`, `buildCorrespSearchUrl()` und `correspSearchLink()` bauen Zeilen und Links der Dialoge.
- Aus `../utils.js`: Escaping (`escapeHtml`, `safeUrl`), `personKey`, `placeKey`, `letterRecipients`, `foldText`, `isMultiYearSpan`, `debounce`, `showToast`, `openModal`, `closeModal`, reduzierte Bewegung (`motionMs`, `prefersReducedMotion`).
- Aus `../formatters.js`: `formatDateWithPrecision`, `formatPersonName`, `formatPlaceName`, `getPersonInitials`, die Klassen der Präzision und `formatNumber` und `plural` für Zahlen.
- Aus `../selection-ui.js`: `countOf()` für Zählangaben, `renderLanguageKey()` für die Sprachlegende als Filter, `languageCategory()`, `languageColor()` und `dominantLanguages()` für die Farbe einer Marke nach der Sprache ihrer Briefe, `PALE_TOKEN` und `OUTSIDE_OPACITY` für das blasse Ganze. Die Startansicht ruft `renderLanguageKey()` selbst auf, alle übrigen Ansichten über die Abhängigkeit `renderLanguageKey(host, {others})` aus `explore.js`, die Zählung, Filter und Liste der übrigen Sprachen einsetzt.
- Aus `../mini-figures.js`: `loadLand()` lädt die Ländergrenzen einmal je Seite für die kleine Karte der Startansicht und für die Raum-Zeit-Figur, `mapFrame()`, `frameProjection()`, `landPath()` und `smallGeometry()` zeichnen die kleine Karte und den kleinen Korrespondenzkreis der Startansicht.
- Sprachbezeichnungen und -farben über `languageLabel()`, `LANGUAGE_COLORS`, `isRestLanguage()` und `NO_LANGUAGE` aus `../constants.js`. Eine Sprache ohne Eintrag in `LANGUAGE_COLORS` gehört zu den übrigen Sprachen (`other`). Netzwerkvorgaben über `NETWORK_DEFAULTS`, Kartenvorgaben über `MAP_DEFAULTS`.
- Korbaktionen über `addLettersToBasket()` (Zeitansicht) und `addEntityToBasket()` (Korrespondenten, Orte) aus `../basket.js`, Elemente aus `../dom-cache.js`.
- `chronik-view.js` nutzt zusätzlich `enrichPerson()` und `formatLifeDates()` aus `../wikidata-enrichment.js` und fällt ohne `getAllLetters` auf `state.getAllLetters()` aus `docs/js/state-manager.js` zurück.

## Farben der Grafiken

Farbe bedeutet in jeder Figur die Sprache (Regel 5). Netzwerk und Erwähnungsfluss nehmen ihre übrigen Farben aus Tokens ([design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md#datenvisualisierung)).

- Netzwerk aller: Personen in Briefwechsel und Zeitgenossen `--color-role-sender`, Themen `--color-role-topic`, Organisationen `--color-role-organization`, Kanten `--color-text-light`, hervorgehobene Kanten und Beschriftung `--color-text`, Knotenrand `--color-bg`
- Korrespondenzkreis: Personen und Organisationen in der Farbe der häufigsten Sprache ihrer Briefe (`languageColor()`), die nur Erwähnten auf dem äußeren Ring in `--color-text`, die Sprachlegende nennt diese Farbe, solange der Ring steht
- Erwähnungsfluss: Mitte `--color-primary`, Flüsse und Seitenknoten in der Farbe der Sprache ihrer Briefe, Text `--color-text` und `--color-text-light`

## Einzelheiten je Modul

- `timeline-view.js`: Oberhalb von `LETTER_LIMIT` Briefen im gewählten Zeitraum zählt die untere Figur in Abschnitten, sonst zeichnet sie jeden Brief. Kontext eines Briefs (Stelle im Briefwechsel, Alter) kommt aus `chronik-view.js`.
- `chronik-view.js`: Index der Briefwechsel je Personenpaar über alle Empfänger, jeder Eintrag nennt seine Stelle darin. Unbekannte Personen bilden kein Paar.
- `comparison-view.js`: Zeiträume aus den Jahren der Briefe, frei eingebbar. Personen und Orte der Suchliste mit Briefzahl.
- `places-view.js`: `coordinateCoverage()` liefert `all`, `none` oder `mixed`. Die Marke für fehlende Koordinaten steht nur bei `mixed`.
- `network-view.js`: `findEgo()` liefert die Person, die an mindestens der Hälfte der Briefe beteiligt ist, `networkWithoutEgo()` blendet sie im Netzwerk aller aus. Beschriftungen stehen in einer eigenen Ebene ohne Überlappung (`placeEgoLabels()`).

## Reine Teile für die Tests

Diese Exporte sind reine Funktionen, die nur die Suites in `docs/js/tests/` importieren.

- overview-view.js: `licenceName`, `partnerCounts`, `mentionCounts`, `placeCounts`, `yearLanguageCounts`
- spacetime-view.js: `CAMERAS`, `aggregatePlaceYears`, `groundLayout`
- spacetime-renderer.js: `createProjection`, `fitBox` sind die Projektions- und Einpassungsfunktionen für Renderer und Tests.
- letters-view.js: `offAxisReason`, `compareByDate`, `groupLetters`, `selectionProfile`
- letters-drawer.js: `drawerCountText`
- timeline-view.js: `LETTER_LIMIT`, `axisInterval`, `timeResolution`, `letterSide`, `periodLetters`, `chronicleStart`, `binLetters`
- topics-view.js: `orderSubjects` (mit `languagesApart`), `matchSubjects`, `topEntries`, `shadeStep`, `mapGroups`
- places-view.js: `indexPlaces`, `coordinateCoverage`, `countLettersByPlace`
- map-view.js: `placeCategoryCounts`
- network-view.js: `chordPaintOrder`, `chordHitWidth`, `defaultNetworkThreshold`, `buildCorrespondenceNetwork`, `buildContemporariesNetwork`, `buildTopicsNetwork`, `networkWithoutEgo`, `egoGeometry`, `placeEgoLabels`
- view-support.js: `describeFilters`
