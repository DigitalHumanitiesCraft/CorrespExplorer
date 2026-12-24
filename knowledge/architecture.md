---
title: Architecture
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
created: 2025-11-26
updated: 2026-12-24
authors: [Christopher Pollin]
template:
  name: Vorlage Architecture
  version: 0.4
  url: https://dhcraft.org/Promptotyping/promptotyping-document/architecture
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-architecture
related: [data, specification, design, testing]
---

# Architecture

CorrespExplorer ist eine statische Browser-Anwendung ohne Backend und ohne Build-Schritt. GitHub Pages liefert den Ordner `docs/` aus, alle Verarbeitung läuft im Browser in ES-Modulen, die Wissensbasis liegt außerhalb in `knowledge/`. Dieses Dokument beschreibt Seiten, Module, Stylesheets, ungenutzten Code, Datenfluss und die Stellen, an denen eine neue Ansicht ansetzt, zuletzt am 2026-12-22 gegen den Code geprüft, Einstieg und Import am 2026-12-24. Die Modulliste führt `knowledge/context-maps/js.md`, die Ansichtsmodule `knowledge/context-maps/views.md`.

## Übergang zwischen Atlas und Übersicht

Bei einer HSA-Auswahl prüft `sharedOverview()` die Folge der ausgewählten Originalnachweise gegen den gemeinsamen Filter. Nur bei Übereinstimmung verwendet der Wechsel die öffentliche JSON-Adresse mit den passenden Filtern. Andernfalls erzeugt `atlasSelection()` eine lokale Arbeitskopie der Auswahl mit neuem Index, ursprünglicher Kennung, Quellenangaben und gegebenenfalls Datumsentscheidung. Der Inhalt dieser Auswahl bestimmt die SHA-256-Kennung für den Korb. Eine weitere Übergabe ersetzt den eigenen Speicherplatz `atlas-selection` im Tab. Der ursprüngliche CMIF-Import bleibt separat. Ein abgelaufener Link darf keine andere Auswahl öffnen.

Welche Ansicht eine Adresse öffnet, entscheidet `resolveAddress()` in `view-address.js` ohne DOM. Frühere Werte führen an den neuen Ort und behalten Filter und Person: `view=chronik` zur Chronik in „Briefe“ (`view=letters&variant=chronik`), `view=mentions-flow` zum Profil der Person oder zur Personenliste nach Erwähnungen (`view=persons&sort=mentions-desc`), `view=questions` zur Übersicht. Fehlen dem Bestand die Daten einer Ansicht oder Stufe, öffnet sich die nächstliegende, und `showViewNotice()` nennt das in einem Satz, der beim nächsten Ansichtswechsel verschwindet. `view=activity` lädt den Kalender aus `calendar-history.js` im Zeitbereich. Bei öffentlichem Material bezeichnen `calendarYear`, `calendarDay` und `layout` die Darstellung. Bei lokalen Dateien bleiben fachliche Filter im Verlauf des Tabs. Ein Ortsdetail (`placeDetail`) lässt den Filter (`place`) unverändert.

## Datensatz im Wissenskorb

Bei lokalen Uploads verweist `correspDataSource.upload` auf die Ladezeit der bereits im Tab gespeicherten Quelle. Der Wissenskorb liest sie über `readDataset()` und vergleicht Ladezeit und Datensatzschlüssel. So bleibt die komprimierte Fassung nutzbar, wenn eine zweite Kopie den Speicher überschreiten würde. Für vorverarbeitete Daten gilt weiterhin der geprüfte relative JSON-Pfad. Ungespeicherte Abfragen verwenden eine separate Kopie. Ein geteilter Korblink enthält keine hochgeladene Datei. Bei vollständigen Dateiimporten mit Web Crypto ist der Schlüssel die SHA-256-Prüfsumme der Originalbytes. Bei mehreren Dateien wird die Folge ihrer hexadezimalen Prüfsummen mit Doppelpunkten verbunden und erneut gehasht. Reihenfolge und Wiederholung gehören zur Identität. Der Dateiname bleibt als Herkunftsangabe im Export erhalten. Teilimporte und Browser ohne Web Crypto erhalten einen zufälligen Sitzungsschlüssel. Frühere dateinamenbasierte Körbe werden nicht automatisch einer Datei zugeordnet. Die Prüfung belegt keine historische Identität von Briefen. Bei URL-Quellen und vorbereiteten JSON-Dateien bleibt der Pfad maßgeblich.

## Verflechtungen

`reviewedRoles()` in `atlas-overlap.js` verbindet die Rollenprüfung mit der Indexbildung. Die Bestandsliste nutzt nur Versand und Empfang ohne lokale Konkordanz. Verflechtungen berücksichtigt auch Erwähnungen. `atlas-exchanges.js` verwendet dieselbe Prüfung auf eine gemeinsame Kennung beider Briefseiten. Die Quelleneinträge bleiben unverändert.

`atlas.js` übergibt die aktuelle Auswahl und die Kurzbezeichnungen an `atlas-contexts.js`. Die Ansicht `overlap` nutzt dessen Gruppierung nach Quellen. `atlas-overlap.js` bildet je Kennung getrennte Mengen für Korrespondenz und Erwähnung. Die Paarwahl steuert die Aufteilung und öffnet über `openAnalysisRecords` die vorhandene Belegtabelle. Die Kreisgrafik verwendet die mitgelieferte D3-Bibliothek für drei bis zwölf Bestände. Bei zwei Quellen genügt die Rollenverteilung. Bei größeren Importen bleibt die Paarwahl ohne quadratische Grafik verfügbar.

Bei mitgelieferten Beständen bewahrt `overlapSource` beide Quellen in der URL. Für hochgeladene Dateien werden keine Herkunftsangaben in der URL ergänzt. Ein Neuladen stellt lokale Dateien nicht wieder her.

## Briefwechsel im Personenvergleich

Für die gemeinsame Personenliste in `comparison-view.js` ermittelt `findComparisonOverlap()` pro Vergleichsperson alle Schlüssel der Gegenseite und schneidet beide Mengen. `personKey()` verwendet die Kennung, sonst die lokale Referenz oder den Namen. Die beiden ausgewählten Schlüssel sind ausgeschlossen.

`exchange-analysis.js` bildet aus Versand- und Empfangsrollen die Beleggruppen für Atlas, klassischen Personenvergleich und eigenständige HSA-Demo. `axisYear` ordnet Briefe einem eindeutigen Kalenderjahr zu. Die Gruppe ohne Jahr enthält auch quellenbelegte Mehrjahresspannen. Ein Nachweis mit beiden Richtungen steht je Paar einmal in der Beleggruppe und zählt in einer eigenen Richtungskategorie. Die Oberflächen übergeben beim Öffnen die ursprünglichen Briefe oder Atlas-Nachweise. Der Atlas gibt dem Modul nach Sammlung qualifizierte lokale Kennungen und Normdaten, der klassische Explorer seine Indexschlüssel und die HSA-Demo ihre VIAF-Kennungen. Die Auswertung führt keine Belege aus verschiedenen Editionen zusammen. Das Stylesheet steht in `docs/css/exchange-year-chart.css`. Das Beispiel im Werkzeugmenü öffnet die integrierte Ansicht mit beiden Partnern und dem Vergleichsjahr in der URL.

## Stack

| Bibliothek | Version | Zweck | Lizenz |
|---|---|---|---|
| MapLibre GL JS | 4.7.1 | Karte im Explorer, im Atlas und im Korb | BSD-3-Clause |
| D3 | 7.9.0 | Netzwerk, Themen, Verflechtungen im Atlas, Zeitleiste und Netzwerk des Korbs | ISC |
| Font Awesome Free | 6.4.0 | Symbole (nur woff2) | Icons CC BY 4.0, Schriften OFL 1.1, Code MIT |
| Inter, Lato, Merriweather | Stand 2026-10-29 | Schriften des Werkzeugs | OFL 1.1 |
| Bausteine der DHCraft-Projektseiten (`dhcraft-tokens.css`, `dhcraft-components.css`, Sora, Instrument Sans) | `brand-assets` bei `b0641cc` | DHCraft-Favicon und archivierte Stile | Stylesheets MIT, Schriften OFL 1.1, DHCraft-Zeichen geschützt |

Alle Bibliotheken liegen versioniert in `docs/vendor/` mit ihrer Lizenzdatei, dazu die Länderumrisse von Natural Earth (`docs/vendor/natural-earth/`, [data.md](data.md#länderumrisse)). Die Bausteine der Projektseiten liegen in `docs/assets/dhcraft/`. Raum-Zeit, das Raster der Themen, die untere Figur der Zeit und Kreis und Karte der Startansicht zeichnen ohne Bibliothek auf eine Zeichenfläche. Extern bleibt allein die Grundkarte von OpenFreeMap, die erst angefragt wird, wenn die Kartenansicht zum ersten Mal erscheint. Ohne sie zeigt die Karte die Orte auf einfarbiger Fläche. Wikidata, GeoNames über Wikidata und correspSearch werden nur auf Aktion abgefragt ([ADR-006](specification.md#adr-006-externe-dienste-nur-auf-ausdrückliche-aktion)).

## Seiten

| Seite | Skript | Aufgabe |
|---|---|---|
| `index.html`, `start.html` | `entry-redirect.js` | Weiterleitungen der früheren Startseite in den Explorer. Sie geben die Parameter weiter, die der Explorer liest, und setzen ohne eigene Quelle das Hugo Schuchardt Archiv und die Übersicht ein. |
| `explore.html` | `explore.js`, `upload.js` | Einstieg und Explorer mit Gegenständen, Darstellungen, Filterseitenleiste, Briefauszug und Export, dazu der Import eigener Briefdaten |
| `atlas.html` | `atlas.js` | Bestandsabhängige Zeit- und Kartenrecherche mit einem Filterzustand und einem Belegweg, dazu die Suche in correspSearch. Ohne Angaben leitet die Seite in die Übersicht. Die gemeinsame geografische Kamerareferenz der zwei Renderer ist in der [Atlas-Variante](atlas.md#implementierung-und-wiedereinstieg) beschrieben. |
| `briefwechsel.html` | `briefwechsel.js` | Vergleich zweier Briefwechsel je Jahr |
| `edition-cube.html` | `edition-cube.js`, `edition-cube-map.js` | Schönbach in zwei Editionen als Raum-Zeit-Würfel und Karte |
| `wissenskorb.html` | `wissenskorb.js` | Analyseseite des Korbs mit Listen, Zeitleiste, Netzwerk, Karte, Export und Teilen |
| `about.html` | `site-frame.js` | Projektinformation, Quellen und Lizenzen |
| `test.html` | `tests/run-all-tests.js` | Test-Runner, einziger Auslöser eines Laufs |

Atlas, Explorer und Projektseite verwenden die gemeinsame Wortmarke und `site-frame.css`. Die Projektlinks setzt `site-frame.js` im Explorer ein, Atlas und Projektseite haben eigenes Markup. Die Auswahlleiste am unteren Rand enthält den Export und die Briefbelege der jeweils aktiven Auswahl.

## Module

Die Module stehen in `docs/js/`, die Ansichten in `docs/js/views/`. In der Briefansicht halten die URL-Parameter `day` und, falls gewählt, `dayDirection` den geöffneten Tag und die Richtung fest, `search` den Suchbegriff. `letter` nennt in jeder Ansicht den Brief, dessen Dialog offen ist. Die globalen Filter begrenzen die erreichbaren Belege. Das Modul `letters-calendar.js` ordnet Briefe nach der Datierungspräzision Kalendertagen und gesonderten Beleggruppen zu. Die Briefansicht verwendet dafür ihre vorhandene Auswahl und Zeilendarstellung.

- Daten: `cmif-parser.js` liest CMIF und TEI-Briefsätze, auch mehrere Dateien als einen Bestand (`parseCMIF()`, `parseCMIFFiles()`), führt Einträge gleicher Signatur zusammen, markiert Entsprechungen und unplausible Jahre ([data.md](data.md#was-der-parser-liest)). `correspsearch-api.js` lädt die correspSearch-API seitenweise. Beide bilden die Indizes mit `buildIndices()` aus `utils.js`.
- Zustand: `state-manager.js` hält Daten, Filter und Darstellungszustand. `toURLParams()` und `fromURLParams()` übersetzen den gemeinsamen Zustand in URL-Parameter und zurück. Die Browseradresse und den Verlauf führt `explore.js`. Filter: `temporal` (Zeitraum oder undatiert), `year` (ein in einer Figur gewähltes Jahr neben dem Zeitraum), `languages`, `person` und `partner` (die Briefe zwischen zwei Personen; `person` allein wählt bei jemandem ohne eigene Briefe die Briefe, die ihn nennen, dann entfällt `partner`), `subject`, `place`, `features` (Merkmale der Überlieferung) und `quality`. Darstellung: `currentView` und `drawerOpen`. `filterLetters()` filtert einen beliebigen Filtersatz, damit eine Ansicht die Briefe aller Filter außer ihrem eigenen zeichnen kann.
- Helfer: `utils.js` (Escaping, Schlüssel `personKey` und `placeKey`, Datumsklassifikation `classifyDate()`, unterschiedliche Datumswerte `sourceDates()`, `datedYearRange()`, `isMultiYearSpan()`, Indizes, Dialoge, Toast), `formatters.js` (Datum, Person, Ort mit Unsicherheit, `formatNumber()`, `plural()` und `sharedLetterLabel()`, das einen anderen Brief derselben Signatur als „Brief vom …“ benennt), `constants.js` (`VIEWS`, `LETTER_FEATURES`, Sprachpalette, Vorgaben, Korbgrenzen), `dom-cache.js`, `export.js` (CSV und JSON).
- Zählung: `research-paths.js` liefert `summarizeCorpus()` und `datasetQuality()`, die Quelle der Kennzahlen von Startansicht, Filterseitenleiste, Export und Upload. Mehr enthält das Modul nicht mehr, sein Name stammt von den entfernten Forschungspfaden. Welche Funktion welche Angabe zählt, steht in den [Zählregeln](data.md#zählregeln).
- Netzwerke als Daten: `network-model.js` enthält die reinen Funktionen für Briefpaare, die drei Netzwerke, die zentrale Person und den Korrespondenzkreis samt Geometrie. Das Modul kennt weder DOM noch Zustand und importiert keine Ansicht, Ansichten und Korbseite lesen es.
- Geteilte Teile der Auswahl: `selection-ui.js` hält, was nach den [gemeinsamen Regeln](design.md#gemeinsame-regeln-aller-ansichten) jede Ansicht gleich tun soll. Es nutzen die Startansicht, `explore.js` für die Titel und die Sprachlegende jeder Ansicht und die Ansichten selbst für Sprachfarben und das blasse Ganze.
  - `countOf(part, total, one, of)` gibt die eine Zählform („774 Orte“, unter einem Filter „95 von 774 Orten“, Regel 7).
  - `renderLanguageKey(host, {counts, totals, chosen, onToggle, onRest, tip, others, sharesAsText})` zeichnet die Sprachlegende: ein maßstäblicher Balken der Anteile, darunter die Namen als Sprachfilter (Regeln 2, 5, 11). Mit `sharesAsText` stehen die Anteile als Prozent beim Namen (`shareText()`) und der Balken entfällt, so in der Startansicht. `languageOrder()`, `languageCategory()`, `languageColor()` und `languageName()` geben die eine Reihenfolge und Farbe der Sprachen, `dominantLanguages()` die häufigste Sprache je Marke.
  - `PALE_TOKEN` (`--color-border-light`) und `OUTSIDE_OPACITY` (0.3) sind die Werte, mit denen eine Figur das Ganze blass hinter die Auswahl stellt (Regel 6). Seit `7e04269` sind sie wieder exportiert. Die Zeitansicht liest beide, die Raum-Zeit-Ansicht `OUTSIDE_OPACITY`.
  - `CHOOSABLE` und `OVER_MARK` sind die Klassen, die Zeiger und Umriss sagen lassen, dass ein Klick wählt (Regel 8).
- Auswahl in `explore.js` und `view-support.js`: `revealLetters()` öffnet die Briefe einer eben gesetzten Auswahl im Briefauszug, in der Briefliste setzt es den Fokus auf deren Titel. Ansichten erhalten es über ihre `deps`. `renderViewLanguageKey(host, {others})` in `explore.js` zeichnet mit `renderLanguageKey()` die Sprachlegende einer Ansicht und setzt Zählung, Filter und die Liste der übrigen Sprachen ein. Die Marken zählen die Briefe unter allen Filtern außer der Sprache, die Summen des Bestands einmal nach dem Laden. Karte, Raum-Zeit, Zeit, Netzwerk, Personen, Themen, Briefliste und Vergleich erhalten sie als `deps.renderLanguageKey`, die Startansicht ruft den Helfer selbst auf, Kalender, Chronik und Ortsliste haben keine Legende. `others` nennt Farben, die keine Sprache sind. `updateSelectionLine()` füllt die Zeile am unteren Rand mit der Zahl der Briefe, `renderSelectionSentence()` den Satz „Gefiltert nach“ im Arbeitskopf, `selectionMarks()` in `view-support.js` liefert dessen Marken. `renderDataTable(host, {caption, columns, rows, limit, label})` setzt die Tabelle einer Figur hinter einen ruhigen Schalter, dessen Text `label` ist (Vorgabe „Daten als Tabelle“). Der Zustand steht in `host.dataset.tableShown` und überlebt ein Neuzeichnen (Regel 4).
- Kleine Figuren: `mini-figures.js` hält Zeichenteile der Übersicht: `loadLand()` lädt die Länderumrisse einmal je Seite, `mapFrame()`, `frameProjection()` und `landPath()` legen Ausschnitt und Projektion der kleinen Karte fest. Auch die Raum-Zeit-Figur nutzt `loadLand()`.
- Import: `upload.js` öffnet eigene Briefdaten im Explorer. Der Dialog „Briefdaten öffnen“ nimmt Dateien und eine Adresse an, Dateien lassen sich auch auf die Seite ziehen, `?files=` nennt eine Dateiliste (`corpus-list.js`). Der Dialog zeigt Fortschritt und Fehlergrund. Danach nennt „Bestand öffnen“ Umfang, mögliche Ergänzungen und Dauer. Das Markup beider Dialoge steht in `explore.html`, ihre Regeln in `import-dialog.css`.
- Anreicherung: `wikidata-enrichment.js`, `geonames-enrichment.js`, beide mit `AbortSignal`.
- Korb: `basket.js` (ein Korb je Datensatz in localStorage, Tab-Synchronisation, Teilen per URL) und `knowledge-path.js`, das nur noch den Korbabschnitt der Seitenleiste enthält (`initKnowledgePath()`, `basketSelectionForView()`). Der Modulname stammt vom entfernten Wissenspfad.
- Ansichten: je ein Modul für Startansicht (`overview-view.js`), Karte, Raum-Zeit, Korrespondenten mit Personen-Dialog und dem Profil einer Person auf der Zeitachse (`person-profile.js`), Briefe mit Brief-Dialog und Chronik, Zeit mit Kalender (beide in `calendar-history.js`), Themen, Orte, Netzwerk und Vergleich, dazu `letters-drawer.js` für den Briefauszug und `view-support.js` für Geteiltes (Filtersatz, Tokens für Grafiken, Tabellen als Textalternative, Stern des Korbs, Zeilen der Dialoge).

Einzelne Ansichten:

- `map-view.js` legt Karte, Stil und Kacheln der Grundkarte erst beim ersten Zeigen der Ansicht an (`resizeMap()`), die Knöpfe in der Ecke wirken erst, wenn die Karte besteht. Jeder Ort erhält seine Briefe je Sprachkategorie als Eigenschaften (`placeCategoryCounts()`), die Cluster summieren sie und nehmen die Farbe der Sprache mit den meisten Briefen.
- `overview-view.js` zeichnet das Dashboard der Startansicht, Zeit mit Griffen und Sprachlegende als SVG, die Karte auf einer Zeichenfläche, Personen, Themen und Überlieferung als Knöpfe. Die Farbe der gewählten Sprache reicht `--dash-fill` an die Teile weiter. `lettersBeside(dimension)` gibt jeder kleinen Darstellung die Briefe aller Filter außer ihres eigenen. `renderDatasetFacts()` füllt den Bereich „Bestand und Datenlage“ der Filterseitenleiste.
- `network-view.js` hat zwei Betriebsarten. „Ego“ baut mit `buildEgoNetwork()` aus `network-model.js` den Korrespondenzkreis um eine Person (Partner mit Briefzahl und erstem Brief, Sehnen zwischen Korrespondenten, erwähnte Personen als äußerer Ring) und legt ihn mit `egoGeometry()`, `egoScales()` und `egoLayout()` aus, alles reine Funktionen. Die Punkte färbt es mit `dominantLanguages()`, die nur Erwähnten in `--color-text`. `chordPaintOrder()` zeichnet die Sehnen von der schmalsten zur breitesten, `chordHitWidth()` gibt jeder eine unsichtbare Trefferfläche von mindestens 10px. „Gesamt“ ist das Kräftelayout mit den Bauern aus `NETWORK_BUILDERS` (Briefwechsel, Zeitgenossen, Themen).
- `spacetime-view.js` aggregiert Briefe je Ort und Jahr mit der häufigsten Sprache (`aggregatePlaceYears()`), projiziert orthographisch ohne Bibliothek (`groundLayout()`, dazu `createProjection()` und `fitBox()` aus `spacetime-renderer.js`) und zeichnet auf eine Zeichenfläche. Achse und Ortsnamen sind SVG darüber, der Zeiger wird über die Geometrie der letzten Zeichnung zugeordnet (`hitAt()`).
- `letters-view.js` sortiert (`sortLetters()`), gruppiert (`groupLetters()`) und zählt das Jahresprofil (`selectionProfile()`), alles rein. `rowCentre()` bestimmt die zentrale Person, `letterDirection()` die Richtung eines Briefs von ihr aus. `renderLetterGroups()` schreibt Zeilen erst, wenn ihre Gruppe in die Nähe des sichtbaren Teils kommt, und dient Briefliste und Briefauszug. `showDisplay()` wechselt zwischen Liste und Chronik (`variant=chronik`, `layout`), beide zeigen die Treffer derselben Suche.
- `persons-view.js` zählt je Person mit `personCounts()` aus `utils.js` gesendete, empfangene, eigene Briefe und Briefe anderer, die sie nennen. Die Sortierung nach Erwähnungen gibt es nur mit solchen Angaben (`offerSort()`), eine andere Ordnung als die Vorgabe steht als `sort` in der Adresse. `mentionFlows()` in `person-profile.js` ordnet die Nennungen einer Person nach Schreibenden und nach Genannten.
- `letters-drawer.js` zeigt die Briefe der Auswahl über jeder Ansicht, mit Zeilen und Dialog aus `letters-view.js`. In der Briefliste führt dieselbe Zahl zur Liste selbst (`updateLettersDrawer({inList})`). `drawerCountText()` bildet die Zahl am unteren Rand. `openLetterEvidence()` öffnet dort eine Belegliste, ohne die Filter zu ändern.
- `timeline-view.js` zeichnet die Jahresansicht mit dem Profil je Jahr oben und dem gewählten Zeitraum unten in der feinsten lesbaren Auflösung (`timeResolution()`, `binLetters()`, `periodLetters()`, `axisInterval()`, `letterSide()`), einzelne Briefe bis `LETTER_LIMIT`. Hinter dem Profil zeichnet sie den ganzen Bestand je Jahr blass (`wholeYears()`). Stelle im Briefwechsel, Lebensdaten und Alter liest sie aus `chronik-view.js`.
- `chronik-view.js` hält nur noch den Index der Briefwechsel (`buildCorrespondenceIndex()`, `correspondenceContext()`, `contextText()`) und die Anreicherung mit Lebensdaten auf Aktion (`personAge()`, `lifeDatesOf()`), die die Zeitansicht von der Chronik übernimmt.
- `network-view.js` bietet das Gesamtnetz nur an, wenn `findEgo()` aus `network-model.js` im ganzen Bestand keine zentrale Person findet, also niemand an mindestens der Hälfte der Briefe beteiligt ist. Filter ändern das Angebot nicht.
- `topics-view.js` zeichnet das Raster aus Themen und Jahren auf eine Zeichenfläche, die Namen sind HTML-Optionen darüber (`subjectProfiles()`, `orderSubjects()` mit `languagesApart` für die Sprachen als eigene Gruppe, `matchSubjects()`, `topEntries()`, `shadeStep()` mit `SHADE_BOUNDS`), und die Treemap „Anteile“ (`mapGroups()` gruppiert jeden Themeneintrag, der Gruppenzoom und die Suche grenzen die sichtbaren Flächen ein).

`view-menu.js` verbindet einen Knopf mit einer Liste über der Seite. Öffnen, Schließen, Escape und die Rückgabe des Fokus leistet das `popover`-Element, das Modul ergänzt den Ort unter dem Knopf, die Pfeiltasten, die Leertaste auf Einträgen, die Links sind, und das Schließen beim Verlassen mit Tab, beim Zurückgehen im Browser und nach einer Wahl. Bis ein Bestand geladen ist, ist die Navigation `inert`. Es bedient die Menüs der Kopfzeile, den Umfang des Netzwerks und dessen Lesehilfe. Bei einem öffentlichen Bestand sind die Einträge Links mit eigener Adresse, außer „Vergleichen“, dessen Adresse erst mit der Wahl der Seiten entsteht.

`explore.js` orchestriert: Es lädt den Datensatz, liest die Auswahl aus dem State Manager, bindet die Filterfelder, wechselt die Ansicht, füllt Arbeitskopf und untere Zeile und öffnet den Export. Das Modul `filter-sidebar.js` stellt für Atlas und Explorer Öffnen, Schließen, Fokusführung und Eingabe der Jahresgrenzen bereit. Im Explorer ist der Filter mit `overlay: true` ein Menü über der Ansicht. Die zwei Jahresfelder gibt es einmal, `placeYearFields()` setzt sie in der Übersicht auf breiten Fenstern an die Griffe der Zeitfigur und sonst ins Menü. `showMenuPart('holding')` zeigt im selben Menü nur Herkunft und Datenlage, geöffnet vom Namen des Bestands. Die Ansichtsmodule erhalten ihre Abhängigkeiten über `init*View(deps)` und importieren `explore.js` nicht.

### Bestandssuche und Atlas-Ansichten

Die Kopfsuche des Atlas und der Katalogdialog verwenden denselben lokalen Katalogindex aus `catalogue-index.js`. Ein Direktlink übergibt Suchbegriff und Quellen-URL an den Dialog. `atlas-people.js` baut aus geprüften Normdaten-URIs und Rollen den bestehenden correspSearch-Ladeweg auf.

`atlas-exchanges.js` löst Beteiligte im Geltungsbereich ihrer Kennung auf und gibt die Auswahl an `exchange-analysis.js` weiter. `atlas-contexts.js` berechnet Quellenprofile, gemeinsame Normdaten, dokumentierte Erwähnungen und Paare von Absende- und Empfangsorten. Die Komponenten erhalten die Auswahl aus `atlas.js` und öffnen über dessen Belegtabelle die jeweils zugehörigen Nachweise. Der benannte Schönbach-Vergleich lädt in `atlas-data.js` zwei vorhandene Bestände und verwendet die belegten Kennungen aus `docs/data/atlas/schoenbach-evidence.json` für die Rollenauswahl. `atlas-contexts.js` baut den Vergleich aus Bestandskennungen, Rollenzahlen und der gemeinsamen Jahresachse. Beim Wechsel der Datierung aktualisiert es Profile und Nachweisaktionen in den bestehenden Bestandszeilen. Die Elemente für Jahreswahl, Datierung und Normdaten behalten dabei ihren Zustand. Die Datierungswahl wird in `atlas.js` über den Ansichtslink wiederhergestellt. `atlas-data.js` erzeugt bei alternativer Wahl eine Kopie für die Auswertung und exportiert die Quellangabe zusammen mit der Entscheidung. `letter-evidence.js` zeigt beide Datierungen, ihre Quellen und die gewählte Lesart im Beleg.

## Stylesheets

Ladereihenfolge und Zuständigkeit führt `knowledge/context-maps/css.md`. Dazu gehören:

- `filter-sidebar.css`: Aufbau und Eingabefelder der gemeinsamen Filterseitenleiste. `rail.css`: der Satz der Filter, die Sprachlegende und die Filterstile des klassischen Explorers.
- `dashboard.css`: Block des Bestands und Dashboard der Startansicht.
- `letters.css`: Briefliste und Liste des Briefauszugs.
- `time.css`: die Zeitansicht.
- `topics.css`: Raster und Anteile.
- `site-frame.css`: gestaltet Kopf und Fuß von Einstieg, Explorer, Atlas und Projektseite. Die kopierten Stylesheets aus `assets/dhcraft/` bindet keine Seite ein.

`docs/assets/dhcraft/` enthält die unverändert kopierten Bausteine der Projektseiten aus dem Repository `brand-assets` mit Herkunft und Lizenz ([data.md](data.md#gemeinsame-bausteine-der-projektseiten)). Eine neuere Fassung wird durch erneutes Kopieren des Ordners übernommen, angepasst wird nur in `site-frame.css`.

## Ungenutzt

Das Refactoring vom 2026-11-15 (Schritt „refactoren“ der Promptotyping-Folge) hat entfernt, was keine Oberfläche mehr erreichte. Entfernt sind:

- Tutorial und Tour: `demo-tour.js`, der Einstieg `demo=true` mit `loadDemoDataset()` und `DEMO_DATASET_URL`, Markup und Regeln der Tour, ihr Knopf im Block des Bestands und der Abschnitt der Tour in `about.html`. Ein älterer Link mit `demo=true` ohne Datensatz öffnet die Übersicht des Hugo Schuchardt Archivs, `tour=0` bleibt ohne Wirkung. `docs/data/demo-showcase.xml` bleibt als Testdatei.
- `views/activity-view.js` mit der Kalender-Heatmap und seinen Tests, die Knöpfe „Chronik“ und „Tage“ und die Regeln `.chronik-*` und `.activity-*`. Seit 13. Dezember 2026 öffnen beide Adressen die neu implementierten Darstellungen in `calendar-history.js`, die Chronik seit 24. Dezember 2026 in „Briefe“.
- `views/mentions-view.js` und `vendor/d3-sankey`, entfernt am 24. Dezember 2026. Der Inhalt steht im Personenprofil.
- Die Maschinerie der Forschungspfade mit Pfadleiste, Fragekarten und `analyzeResearchQuestions()`. `knowledge-path.js` enthält nur noch den Korb, `research-paths.js` nur noch `summarizeCorpus()` und `datasetQuality()`.
- Die alte Seitenleiste berechnet keine verborgenen Kennzahlen mehr. Die sichtbare Übersicht nutzt weiter `datasetQuality()`. Der klassische Vergleich erhält den Modus direkt vor dem Ansichtswechsel.
- Tote Regeln, ungenutzte Exporte, ungenutzte Getter in `dom-cache.js` und `renderFilterNotice()`. Einige Exporte sind modulintern geworden. `PALE_TOKEN` und `OUTSIDE_OPACITY` exportiert `selection-ui.js` seit `7e04269` wieder.

Was ungenutzt bleibt oder doppelt besteht ([Aufräumen](plan.md#aufräumen)):

- Der Ordner `docs/vendor/nouislider` wird von keiner Seite und keinem Modul eingebunden.
- Mehrfach gebaute Helfer für Hinweisfelder, Trefferprüfung und die zentrale Person in Startansicht, Zeit, Raum-Zeit, Themen, Briefliste und Netzwerk.

## Wo eine neue Ansicht ansetzt

1. Modul `docs/js/views/<name>-view.js` mit `init<Name>View(deps)` und einer Zeichenfunktion, eigenes Stylesheet in `docs/css/` mit `<link>` in `explore.html`.
2. `VIEWS` in `constants.js`, damit `view=<name>` als Adresse gilt.
3. In `explore.js`: Import und Aufruf von `init…` mit den `deps`, die die Ansicht braucht, `revealLetters` eingeschlossen, wenn sie Briefe öffnet. Eintrag in `VIEW_GROUPS` unter ihrem Gegenstand, Bedingung in `detectAvailableViews()`, `case` in `renderView()`, bei Bedarf ein Titel in `updateViewTitle()`.
4. In `explore.html`: Eintrag `.view-menu__item` mit `data-view` und `title` im Menü `#view-menu-<gegenstand>` der Kopfzeile, und ein Bereich `<div id="<name>-view" class="tab-content">` mit `.view-header` und `h2.view-header__title`. `VIEW_GROUPS` ordnet die Darstellung ihrem Reiter zu.
5. Die geteilten Teile verwenden statt eigener: `countOf()` für Zählungen, `renderLanguageKey()` für Sprachen, die Werte `PALE_TOKEN` oder `OUTSIDE_OPACITY` für das blasse Ganze, `deps.renderLanguageKey` für die Sprachlegende, `CHOOSABLE` und `OVER_MARK` für wählbare Marken, `renderDataTable()` mit eigenem `label` für die Tabelle, `revealLetters()` für die Briefe. Die Ansicht setzt keine eigene Zahl der Auswahl und keinen eigenen Filtersatz, beides steht im gemeinsamen Rahmen.
6. `VIEWS` und `GROUP_OF` in `tests/browser/smoke.py`, eine Suite für die reinen Funktionen, registriert in `run-all-tests.js`, `knowledge/context-maps/views.md`, und die Story in [specification.md](specification.md).

## Kamera in Raum und Zeit

### Absendeort und Personennetz

Der Atlas legt den gewählten Absendeort im vorhandenen Kartenzustand ab. `atlas-person-network.js` erhält die gefilterten Atlas-Zeilen dieses Orts und verwendet den Index der Briefwechsel aus `atlas-exchanges.js`. Die Kante übergibt ihre Originalzeilen an die gemeinsame Briefansicht.

### Jahresmarken, Ausschnitt und Projektion

Der Atlas hält die Auswahl einer Jahresmarke in seinem bestehenden Punktzustand. In der Schrägansicht öffnet der Vorschauknopf die gemeinsame Briefkomponente. Der SVG-/Canvas-Renderer erhält den Ausschnitt der gewählten Orte über die Szenenkonfiguration. Die interaktive Draufsicht erhält ihre eigenen Grenzen.

Die Länderumrisse der Canvas-Zeichnungen liegen als wiederverwendbarer Pfad in Kartenkoordinaten vor. Die Kamera transformiert diesen Pfad und setzt die Konturbreite im Bildschirmmaß. Im Atlas bleiben beim Kamerastopp die SVG-Marken der aktuellen Auswahl im Dokument. Ihre Positionen, Achsen und Beschriftungen werden an die neue Projektion angepasst. Die Sprachanteile werden pro Beleggruppe und Farbreihe gespeichert. Der klassische Explorer bündelt Mausradereignisse pro Bild. Beim Drehen entfallen Ortsbeschriftungen und Trefferberechnung bis zum Abschluss.

## Gemeinsame Briefbelege

`letter-evidence.js` rendert die gemeinsamen Belegfelder und Links. Der Atlas nutzt sie im Kartenpunkt und in der Belegtabelle, der klassische Explorer im Briefdialog und die HSA-Demo beim Öffnen einer Zeile. Die CMIF-Dateien eines Mehrdateiimports behalten ihre Herkunftsangaben je Datei. Der klassische Explorer löst sie über die Herkunftsdatei des Belegs auf. Bei mehreren gleichnamigen Dateien bleibt die dateibezogene Zuordnung offen. Die Quellenangabe am einzelnen Brief hat Vorrang vor der Sammlung.

## Profildaten des Atlas-Einstiegs

`preprocessing/build_atlas_example_profiles.cjs` berechnet die Jahresprofile aus den gebündelten Beständen. Der Grazer Ausschnitt nutzt den Ortsindex des Atlas. Der Schönbach-Vergleich verwendet die Datierungsentscheidung und dieselbe Belegidentität wie der Auswertungsbereich. Die vollständigen Bestandsprofile bleiben in der bereits verwendeten Datei erhalten. Der Atlas-Einstieg liest sie über `start-profiles.js` und zeigt daraus das Profil des Hugo Schuchardt Archivs.

## Datenfluss

Im klassischen Explorer speichert `placeDetail` den Schlüssel des geöffneten Orts. `place` ist der davon unabhängige Filter für den Absendeort. Nur in der Ortsliste wird das Detail in die Adresse geschrieben. Beim Wiederherstellen prüft die Liste, ob der Ort in der aktuellen Auswahl vorkommt. Der Sprung zu den Briefen übernimmt den Ort als Filter und wechselt die Ansicht in einem einzigen Verlaufsschritt.

Atlas und klassischer Explorer verwenden `importCMIF()` als Grenze für eine Datei oder eine URL und `datasetImportNotices()` für Abdeckung und übersprungene Eingaben. Im klassischen Explorer können mehrere Dateien einer Edition gemeinsam ausgewertet werden. Der Atlas hält die Herkunft der einzeln geladenen Quellen fest. Scheitert eine API-Folgeseite, werden die geladenen Nachweise mit einem Hinweis auf den Teilbestand übernommen. Ein Abbruch beendet den Import.

`letter-filters.js` prüft Briefdatierung, Beteiligte, Orte, Sprache, Thema und die vorhandenen Zusatzmerkmale. Im klassischen Explorer besitzt `state-manager.js` den Filterzustand. Der Atlas hält die Werte seiner Bedienelemente in einer Auswahl, aus der sichtbare Belege, Filterparameter und Exporte folgen. Seine Analyseansichten können die Zeit- oder Themenachse im Kontext des gesamten Bestands anzeigen. Das ändert die zur Auswahl gehörende Belegmenge nicht.

1. Laden. `upload.js` übergibt Datei, Dateien oder Adresse an den Parser, ergänzt Koordinaten aus `docs/data/geonames_coordinates.json` und auf Wunsch aus Wikidata und GeoNames, legt das Ergebnis in sessionStorage und lädt den Explorer neu. `explore.html?json=data/….json` lädt einen vorprozessierten Datensatz direkt (nur relative Pfade unter `data/`), `?files=` eine Dateiliste, `cs=` eine correspSearch-Abfrage. Ohne Datensatz öffnet der Explorer das Hugo Schuchardt Archiv. Ein geteilter Link, dessen Daten nur im Tab der teilenden Person lagen, zeigt darüber den Importdialog mit dem Grund (`notice=dataset-missing`). Bei `?files=` lädt `explore.js` nichts, bis `upload.js` den Bestand gelesen hat.
2. Einstieg. Die Basisadresse leitet in die Übersicht des Hugo Schuchardt Archivs in `explore.html`. `atlas.html#upload-home` enthält weiter die Bestandssuche aus `collection-search.js` mit `collection-search.css`, den Dateiimport, eine Jahresfigur des Archivs aus `start-profiles.js` und ein Verzeichnis der Ansichten. Die Profildatei erzeugt `preprocessing/build_atlas_example_profiles.cjs` an einem lokalen Server über den produktiven Atlas-Import und seine Jahreszuordnung. Suchfeld und Vorschlagsliste teilen ihre Tastaturlogik über `combobox.js` mit der Kopfsuche des Atlas (`start-catalog.js`, `start-catalogue.css`). Die Menüs der Atlas-Werkzeugleiste verwaltet `atlas-menus.js`. Die Suche bildet Text auf Normdaten und CMIF-Adressen ab, zählt mit der correspSearch-API und öffnet die Abfrage über `atlas.html?source=`. Alle Abfragen an correspSearch laufen über `fetchWithRetry()` in `correspsearch-api.js`, das sie gegen die Mengenbegrenzung der API taktet.
3. Indizes und Kennzahlen. Beim Laden bildet `explore.js` einmal `summarizeCorpus()` und `datasetQuality()` über alle Briefe. Die Indexformen von Parser und HSA-Datei unterscheiden sich ([Datenmodell](#datenmodell)), Zählungen kommen deshalb aus den Briefen.
4. Filter. `fromURLParams()` setzt alle Filter vor dem ersten Zeichnen. `applyFilters()` ruft für geänderte Werte `state.updateFilters()` auf und liest die gefilterten Briefe zurück. Filtersatz, Briefzahl und Titel der Ansichten folgen daraus. `axisYear()` ordnet einen Brief einem Jahresbalken zu. Mehrjährige Spannen haben in der Zeitansicht eine eigene Gruppe.
5. Ansichten. Die aktive Ansicht zeichnet die gefilterten Briefe. Raum-Zeit, Themen, Korrespondenzkreis, das Profil der Zeitansicht und die kleinen Darstellungen der Startansicht zeichnen die Briefe aller Filter außer dem, der in ihnen gewählt ist, und heben die Wahl hervor.
6. URL. `updateUrlState()` legt bei einem Ansichtswechsel, der Wahl einer Darstellungsvariante, dem Wechsel der Person in der Personenansicht und im Netzwerk bei der Wahl von Person, Partner oder Briefleiste ebenso bei jedem Filter und beim Öffnen eines Briefs einen Historieneintrag an und ersetzt ihn bei der Suche und beim Schließen eines Briefs. Der Eintrag eines geschlossenen Briefs trägt `closedLetter`, Zurück und Vorwärts überspringen ihn. Das Schließen meldet `closeModal()` mit dem Ereignis `close`. `view=network` öffnet den Korrespondenzkreis, `variant=mentions` blendet die Erwähnten ein, `variant=whole` das Gesamtnetz, sofern der Bestand keine zentrale Person hat. `view=letters&variant=chronik` öffnet die Chronik. `view=topics` öffnet das Raster, `variant=treemap` die Anteile. Unbekannte Varianten fallen auf die Grundfigur zurück. Bei Zurück und Vorwärts stellt der Explorer Ansicht und Variante wieder her, auch bei abweichenden Filtern setzt er den Zustand aus der Adresse innerhalb der laufenden Seite.
7. Korb. Ansichten legen Briefe, Personen und Orte über `basket.js` ab, unter einem Schlüssel je Datensatz. Die Analyseseite wertet die Vereinigung aus Briefen des Korbs und allen Briefen seiner Personen und Orte aus.
8. Vorprozessierung außerhalb des Browsers: `build_hsa_data.py` erzeugt `hsa-letters.json`, `resolve_geonames_wikidata.py` die Koordinatentabelle.

## Datenmodell

Ein Brief hat `id`, `url`, `date`, `dateTo`, `year`, `datePrecision` (day, month, year, range, unknown), `dateCertainty`, `sender` und `recipient` (`name`, `id`, `authority`, `precision`, wo vorhanden `localRef` und `isOrganization`), `place_sent` (`name`, `geonames_id`, `lat`, `lon`, `precision`), `language` (`code`, `label`) und `mentions` (`subjects`, `persons`, `places`, bei CMIF v2 `orgs` und `bibls`).

Wo die Quelle es enthält, kommen hinzu: `senders` und `recipients` bei mehreren Beteiligten (`letterRecipients()` liefert die Empfänger jedes Briefs), `dateInferred`, `dateText`, `dateWording`, `dateElements` (mehrere Datumsangaben in Quellenfolge), `dateSupplied` (der Wortlaut eines ergänzten Datums neben dem gelesenen), `dateBound`, `dateImplausible`, `placeText`, `placeAlternatives` (weitere Absendeorte mit Name, GeoNames-ID und Markierung), `postmark`, `address` und bei mehreren Anschriften `addresses`, `signature`, `records` und `recordsDiffer`, `sharedSignature` (die anderen Briefe einer Signatur mit abweichendem Datum, je mit `id` und `date`), `furtherActions`, `file` und `parallels`, am Absendeort `inferred`. Ein Brief ohne diese Angaben behält seine Form. Bedeutung und Erkennung in [data.md](data.md#was-der-parser-liest) und [uncertainty-specification.md](uncertainty-specification.md#editorial-inference-postmarks-and-implausible-years).

Die Briefe der HSA-Datei haben bei Personen und Orten kein Feld `precision`. Parser und correspSearch-Lader schlüsseln Indizes mit `personKey` und `placeKey` und zählen `letter_count`. Die HSA-Datei schreibt Sprachen als Bezeichnung, Personen mit `viaf`, `letters_sent` und `letters_received` und nur Personen mit Normdaten-ID. `personAuthority()` liest beide Formen.

## Entwurfsmuster

- Kein Build: ES-Module direkt im Browser.
- Live Bindings: `constants.js` exportiert die Sprachfarben als Objekt, das `computeLanguageColors()` nach dem Laden neu befüllt, damit alle Ansichten dieselbe Zuordnung lesen.
- Zeichenfläche für große Szenen mit Trefferprüfung über die Geometrie ([design.md](design.md#zeichenflächen-für-große-szenen)).
- Speicher: hochgeladene Datensätze in sessionStorage (etwa 5 bis 10 MB je Browser), vorprozessierte per Pfad, der Korb in localStorage.
- Der klassische Explorer projiziert die Filter aus `state-manager.js` in seine Eingaben zurück. Beide Arbeitsbereiche schreiben bei Ansichtswechseln einen Verlaufseintrag. Der Atlas aktualisiert den aktuellen Eintrag bei Filteränderungen, im Explorer ist jeder Filter ein eigener Schritt. Die vorhandenen URL-Parameter beider Ansichten bleiben gültig. Im Atlas verweist der Verlauf bei Importen auf die jeweilige Zusammenstellung im Speicher des Tabs. Öffentliche correspSearch-Abfragen lassen sich erneut abrufen. Für lokale Dateien ist nach einem Neuladen ein erneuter Import nötig.

## Jahresauswahl im Briefwechselvergleich

`docs/js/briefwechsel.js` liest die beiden Reihen aus der gemeinsamen Auswertung und wendet Orts- und Themenfilter auf ihre Belege an. `briefwechsel.html?year=1913` bezeichnet das gemeinsame Kalenderjahr. Die Wahl des Partners für die Belegliste ist eine zweite, davon getrennte Entscheidung. Briefe ohne eindeutige Jahreszuordnung behalten ihren gesonderten Zugang. Das Datenmodell des Hauptdashboards bleibt die Grundlage.

## Grenzen

- Der Upload versucht zuerst JSON im Tab. Bei überschrittenem Speicherlimit versucht `session-dataset.js` komprimiertes JSON (gzip, Base64). Bleibt das Kontingent zu klein oder fehlt die Browserunterstützung, endet der Import mit einer Meldung. Die Quelldatei bleibt für einen späteren Import erforderlich.
- Ein geteilter Link enthält bei einem Upload nur Ansicht und Filter.
- correspSearch-Abfragen laden höchstens `API_DEFAULTS.correspSearchMaxLetters` Briefe.
- Alle Browsertests unter `tests/browser/` laufen in Chrome über Playwright. Firefox und WebKit prüft nur der Lesepfad `check-reading.mjs` und einzelne Durchsichten ([testing.md](testing.md)).
