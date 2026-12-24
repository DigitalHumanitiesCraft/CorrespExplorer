---
title: JavaScript Context Map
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

# JavaScript Context Map

- `session-dataset.js` speichert und liest den Upload im Tab für `upload.js` und `explore.js`. Die Ortsansicht meldet ergänzte Koordinaten an den Explorer zurück.

ES-Module ohne Build-Schritt. Aufbau und Datenfluss beschreibt [architecture.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/architecture.md), die Ansichtsmodule [views.md](views.md), die Tests [tests.md](tests.md).

## Analyse im Atlas

- `atlas-coverage.js` bildet die Teilmengen für die [Erschließung der Auswahl](../data.md#erschließung-der-auswahl). `atlas-contexts.js` zeigt sie im Bestandsprofil und im Dialog „Datenlage“.

- `atlas-role-review.js` prüft Rollen und gemeinsame Quellenverweise für den Bestandsvergleich.

- `atlas-concordance.js` liest lokale VIAF-GND-Konkordanzen und verwirft widersprüchliche Dateistrukturen. `atlas-data.js` liefert die gemeinsamen Belegkennungen für Briefexport und Vergleich.
- `atlas-overlap.js` bildet in `atlas-contexts.js` den Vergleich nach GND- und VIAF-Kennungen und Rollen.
- `atlas-map.js` verwaltet 2D-Kamera, Grundkarten, gruppierte Ortsmarken und Treffer. `atlas-timeline.js` zeichnet Monatsprofil, Chronologie und Jahresprofil. `atlas-topic-picker.js` ergänzt die Themenauswahl um ein Suchfeld. `atlas-catalog.js` ist der Dialog über dem Katalog von correspSearch.
- `edition-cube.js` und `edition-cube-map.js` bilden den Editionsvergleich zu Schönbach in `edition-cube.html`.

- `atlas-people.js` liest die Personensuche von correspSearch, `atlas-records.js` zeichnet und ordnet die Belegzeilen.

## Einstiegspunkte

- upload-entry.js - Dateiauswahl, Ablegen und Verzeichnis der Ansichten im Einstieg `atlas.html` ohne Bestand
- upload.js - klassische Startseite `index.html`: Upload, URL-Feld, Beispieldatensätze, die Startgrafik über `initStartFigure()` und `showOwnDataset()` aus `start-figures.js`, Konfigurationsdialog mit Anreicherung und Abbruch über `AbortController`, `?notice=dataset-missing` meldet einen Link ohne seinen Datensatz, mehrere Dateien und eine Dateiliste `?files=data/….json` über `fetchListedFiles()` und `parseCMIFFiles()`
- explore.js - Explorer `explore.html`: Laden mit sichtbarer Fehlermeldung (`#load-error`), URL-State über `state.fromURLParams()`, die Filterseitenleiste mit Versandjahren, Briefsprachen, Datenlage, „Überlieferung“ (`buildFeatureFilter()`) und dem aufklappbaren Bereich „Bestand und Datenlage“, `syncWorkspaceHeader()` für den gemeinsamen Arbeitskopf mit den Filtermarken, Briefzahl und Export in der Zeile am unteren Rand, Ansichtswechsel, Export, Escape schließt die mobile Sidebar, Initialisierung der Ansichtsmodule, der Briefleiste und des Korbabschnitts der Sidebar. `view=activity` öffnet den Kalender, `view=chronik` die Chronik. Ein Link des entfernten Tutorials (`demo=true`) ohne Datensatz öffnet die Übersicht des Archivs. Die Ansichten selbst liegen in `views/`. `VIEW_GROUPS` gliedert die Darstellungen nach Gegenstand, `updateViewTitle()` schreibt deren Titel aus dem gefilterten Bestand
- wissenskorb.js - Analyseseite `wissenskorb.html` des Wissenskorbs, lädt bei einem geteilten Link auf einen vorprozessierten Datensatz dessen Datei selbst, verlinkt nach einem `data/*.json`-Datensatz mit `?json=` zurück in den Explorer, exportiert über `lettersToCsv()` und `letterExportRow()` aus `export.js`, Farben über `readTokens()` aus `views/view-support.js`

## Personennetz im Atlas

`atlas.js` wählt über die Kartenmarke die Briefzeilen eines Absendeorts. `atlas-person-network.js` nutzt `atlasExchangePairs()` aus `atlas-exchanges.js` und übergibt die ursprünglichen Belegzeilen an die gemeinsame Briefansicht. Der [Ansichtenindex](views.md#karte-mit-personennetz-im-atlas) nennt den Einstieg.

## Startgrafik

- corpus-list.js - Gemeinsamer Import lokaler XML-Dateilisten für Upload und Startfigur. Er lädt die benannten Dateien relativ zum Manifest und meldet ungültige Einträge und HTTP-Lesefehler.
- atlas-menus.js - `initDisclosureMenus()` für die Menüs der Atlas-Werkzeugleiste: nur eines offen, Schließen bei Außenklick, bei Wegtabben und mit Escape, Fokus zurück zum Menüknopf
- combobox.js - `createListbox()`, gemeinsamer Tastaturzustand von Suchfeld und Vorschlagsliste für `start-catalog.js` und `collection-search.js`
- `loading-slow` in `explore.html` und `style.css`: Hinweis „Seite neu laden“ nach zwölf Sekunden Laden, allein über CSS, weil eine ausgefallene Skriptdatei sich nicht selbst melden kann
- collection-search.js - Bestandssuche auf dem Atlas-Einstieg: zuerst Personen des Hugo Schuchardt Archivs aus `data/atlas/archive-persons.json` mit Sprung ins Profil, dann Personen aus `data/atlas/correspsearch-persons.json` (GND-Register aus BEACON und lobid, `preprocessing/build_correspsearch_persons.py`) und `data/atlas/people.json` (HSA, VIAF), Bestände aus dem Katalog, Zählabfragen und Jahrzehntprofil über die correspSearch-API, Rolle und Jahrzehnt als Parameter `s` und `d`, Öffnen über `atlas.html?source=`
- start-figures.js - Grafik der Startseite: ein Dashboard der Visualisierungen des Explorers im Kleinen, zusammengesetzt aus dem, was der gewählte Datensatz enthält, links ein Beispielbrief, dessen Zeilen und Marken nummerierte Zeichen teilen. Exporte für `upload.js`: `initStartFigure()`, `showOwnDataset()` für eigene Daten im Browser. Zahlen aus `summarizeLetters()` oder aus `data/examples.json`
- start-compose.js - `composeFigure()` setzt die Startgrafik nach festen Regeln aus den Aussagen zusammen, die ein Bestand enthält, `missingSentence()` nennt in einem Satz, was ihm fehlt. Rein und für jeden Datensatz gleich
- start-summary.js - Zusammenfassung eines Datensatzes für die Startgrafik: `STATEMENTS` mit den Aussagen des Datenmodells, `summarizeLetters()` mit den kleinen Aggregaten je Aussage, `recordOf()` für den Beispielbrief, `letterTime()` für die Zeit eines Briefs als Bruchteil eines Jahres. `preprocessing/build_examples.py` bildet dieselben Regeln für das Hugo Schuchardt Archiv nach
- mini-figures.js - Zeichenteile der kleinen Figuren von Startseite und Startansicht des Explorers: `loadLand()` lädt die Ländergrenzen einmal je Seite, `mapFrame()`, `frameProjection()` und `landPath()` für die kleine Karte, `smallGeometry()` für den kleinen Korrespondenzkreis der Startseite. Auch die Raum-Zeit-Figur nutzt `loadLand()`

## Daten

- cmif-parser.js - `parseCMIF()` für Datei, URL oder XML-String, leitet correspSearch-API-URLs an correspsearch-api.js weiter, `enrichWithCoordinates()`, `addTableCoordinates()` aus `data/geonames_coordinates.json`, `loadUrlDataset()` für correspSearch-Links ohne Upload. Liest auch TEI mit `correspDesc` je Briefsatz (`biblFull`, `bibl`, `msDesc`): ID vom Datensatz, alle Empfänger, Poststempel, Anschrift, Signatur, erschlossene Angaben. `parseCMIFFiles()` lädt mehrere Dateien als einen Bestand, führt Einträge gleicher Signatur zusammen und kennzeichnet Ausreißerjahre
- correspsearch-api.js - `isCorrespSearchUrl()`, `fetchFromCorrespSearchUrl()` mit Seiten ab `x=1` und Obergrenze, `correspSearchShareUrl()` für `cs=` in geteilten Links, `datasetFromPages()` mit Herausgeber und Lizenz aus dem teiHeader und Abbruch ohne Treffer, Hinweis auf CORS bei Netzwerkfehlern, `tei-xml.xql` abgelehnt
- state-manager.js - `state` mit Daten, Filtern (Zeitraum oder undatiert, Sprachen, Person und Partner, Ort, Thema, ein in der Raum-Zeit-Figur gewähltes Jahr, Qualität, Merkmale der Überlieferung als `features`, URL `feat`), Cache, `filterLetters()` für beliebige Filtersätze, `toURLParams()` und `fromURLParams()` als einzige URL-Serialisierung
- formatters.js - Datum, Person und Ort mit Unsicherheitsanzeige, CSS-Klassen, Initialen (`getPersonInitials`), Zahlen mit deutscher Gruppierung (`formatNumber`) und mit ihrem Substantiv (`plural`), ein Brief derselben Signatur als „Brief vom …“ (`sharedLetterLabel`)

## Gemeinsame Helfer

- letter-evidence.js - Belegfelder, Herkunft und Links eines Briefs für Atlas, Explorer, Wissenskorb und `briefwechsel.html`
- letter-filters.js - Prüfung eines Briefs gegen die Filter, gemeinsam für Atlas und `state-manager.js`. `mentionKey` legt fest, unter welchem Schlüssel eine erwähnte Person gezählt wird
- filter-sidebar.js - Öffnen, Schließen und Briefzahl der Filterseitenleiste in Atlas und Explorer. `follow()` passt sie beim Wechsel der Ansicht an, solange niemand sie bedient hat
- catalogue-index.js - Wortindex der Personen und Bestände für die Bestandssuche
- site-frame.js - Projektlinks im Kopf von Startseite und Explorer
- start-profiles.js - Jahresprofile der Beispielbestände in `index.html` und `atlas.html`
- briefwechsel.js - die eigenständige Seite `briefwechsel.html`
- spacetime-renderer.js - Projektion, Länderumrisse und Größenberechnung der drei Raum-Zeit-Ansichten. Zeichnet die Atlasmarken und den Editionsvergleich als SVG und die Bewegung im Atlas als Canvas. Die kontinuierlichen Jahresprofile des Explorers liegen im selben Modul. Die jeweiligen Seiten halten Kamera, Filter und Zugang zu Briefbelegen.
- utils.js - Escaping (`escapeHtml`, `safeUrl`, `isAllowedJsonPath`), `csvCell`, `downloadFile`, `showToast`, Dialoge (`openModal`, `closeModal`, `enableModalKeyboard` mit Fokusfalle, die nur bei Änderungen an Dialogen prüft), Normdaten (`parseAuthorityRef` mit VIAF in beiden URI-Formen, `parseGeoNamesRef`, `buildAuthorityLink`, `personAuthority`), `classifyDate` (`from` gleich `to` gilt als genaues Datum), `httpErrorMessage` (deutscher Grund, auch ohne Statustext unter HTTP/2), `sameFilterParams` (Zurück-Navigation), `isMultiYearSpan` und `datedYearRange` (Spannen über mehrere Jahre), `ignoreMissingStyleImages` für Symbole, die der Grundkarte fehlen, `personKey`, `placeKey`, `isUnknownPlaceName`, `isKnownPlace` (Platzhalter wie „Unbekannt“ zählen nicht als Ort), `cleanId`, `buildIndices`, `debounce`, reduzierte Bewegung (`prefersReducedMotion`, `motionMs` für D3-Übergänge, `settleWithoutMotion` für Kräftelayouts), `letterRecipients()` für jede Stelle, die Empfänger zählt oder zeigt, `foldText()` als Suchform ohne Diakritika
- constants.js - Sprachfarben (`LANGUAGE_PALETTE` für die häufigsten Sprachen, ein Grau für die übrigen, `computeLanguageColors()`, `isRestLanguage()`), die eine Bezeichnungstabelle `LANGUAGE_LABELS` mit `languageLabel()` und `registerLanguageLabels()`, `NO_LANGUAGE` für Briefe ohne Sprache, `VIEWS` mit den Ansichten einschließlich `activity` (Kalender) und `chronik` (Chronik), Karten-, Netzwerk- und API-Vorgaben, Korbgrenzen `BASKET_LIMITS`, `LETTER_FEATURES` mit den Merkmalen der Überlieferung für Filter, Übersicht und Export
- exchange-analysis.js - gemeinsame Auswertung von Briefpaar, Jahr und belegter Schreibrichtung für Atlas, klassischen Explorer und HSA-Demo. Die Beleggruppen enthalten die ursprünglichen Datensätze.
- view-menu.js - `initViewMenu(button, menu)`: Ort und Pfeiltasten der Menüs von `explore.html` (Kopfzeile, Umfang und Lesehilfe des Netzwerks), das Öffnen und Schließen leistet `popover`.
- selection-ui.js - Teile, die alle Ansichten für die Anzeige und das Setzen der Auswahl teilen: `countOf()` als eine Form für Zählangaben, `renderLanguageKey()` für die Sprachlegende, die zugleich der Sprachfilter ist, `languageCategory()`, `languageColor()` und `dominantLanguages()` für die eine Ordnung und Farbe der Sprachen, `CHOOSABLE` und `OVER_MARK` als Klassen für wählbare Marken, `PALE_TOKEN` und `OUTSIDE_OPACITY` für das blasse Ganze. Genutzt von `explore.js`, das mit `renderViewLanguageKey()` jeder Ansicht dieselbe Sprachlegende als Abhängigkeit reicht, und von den Ansichten
- dom-cache.js - `elements` mit Gettern für wiederholt genutzte Elemente des Explorers und `getById()`, `initDOMCache()` lädt die ersten vorab
- export.js - `LETTER_EXPORT_COLUMNS`, `letterExportRow()`, `lettersToCsv()` (Kopfzeile auch ohne Briefe), `datasetToJson()` (Briefe mit Erwähnungen, Indizes, Metadaten und Quelle)

## Anreicherung

- wikidata-enrichment.js - Personen über VIAF oder GND bei Wikidata, Lebensdaten, Bilder, Berufe, `enrichPerson()` (`null` ohne Eintrag, wirft bei gescheiterter Anfrage), `enrichPersonsBatch()` mit `AbortSignal`
- geonames-enrichment.js - Koordinaten zu GeoNames-IDs über Wikidata, `resolveGeoNamesCoordinates()` mit `AbortSignal`

## Zusammenfassung und Korb

- network-model.js - reine Funktionen der Netzwerke: `letterPairs()`, `buildCorrespondenceNetwork()`, `buildContemporariesNetwork()`, `buildTopicsNetwork()`, `findEgo()`, `networkWithoutEgo()`, `mostConnectedPerson()`, `buildEgoNetwork()` und die Geometrie des Korrespondenzkreises
- research-paths.js - enthält nur `summarizeCorpus()` und `datasetQuality()`. `summarizeCorpus()` ist die Zusammenfassung einer Briefliste, aus der Sidebar, Übersicht, Export und Startseite die Personen und Orte zählen (Personen über `namedPersons`, Orte über `isKnownPlace`), `datasetQuality()` die Datenlage für die Sidebar aus derselben Zusammenfassung. Reine Funktionen über `personKey` und `placeKey`. Der Dateiname ist historisch
- knowledge-path.js - enthält nur die Korbsteuerung der Sidebar: `initKnowledgePath()` bindet „Zum Wissenskorb“ und „Korb leeren“ und hält Zähler und Abzeichen aktuell, `basketSelectionForView()` wählt, was eine Ansicht in den Korb legt. Der Dateiname ist historisch
- basket.js - Wissenskorb je Datensatz in localStorage (`initBasket(datasetKey(sourceInfo))`), `addItemsToBasket(type, ids)` mit einer Speicherung und `{added, duplicates, rejected}`, `addLettersToBasket()` mit Hinweistext zur Obergrenze, `addEntityToBasket()` für Person und Ort ohne Briefe, `onBasketChange()` mit Rückgabe zum Abmelden, Tab-Synchronisation, Teilen per URL (`basketToParams()`, `basketFromParams()`, `getSharedBasketDataset()`, `generateBasketUrl()`, `loadBasketFromUrl()` mit Zusammenführen, Format `basket_v=2` und `basket_dataset`)

## Regeln

- Jeder Wert aus CMIF, JSON, Wikidata oder Storage passiert `escapeHtml` vor `innerHTML`, Links passieren `safeUrl` und erhalten `rel="noopener noreferrer"`.
- Personen werden über `personKey`, Orte über `placeKey` verglichen, im Filter, in Indizes, in den Ansichten und im Korb. Normdaten einer Person liefert `personAuthority()`.
- Ansicht und Filter aus der URL liest nur `state.fromURLParams()`, Ansichtsnamen prüft `VIEWS`. Datensatz (`json`, `cs`) und geteilter Korb (`basket_*`) haben ihre eigenen Leser in `explore.js` und `basket.js`.
- Dateinamen kebab-case, Funktionen camelCase, Rendering `render*()`, Filter `apply*()`.
