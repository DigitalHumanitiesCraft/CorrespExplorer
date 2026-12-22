---
title: Journal-Archiv
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
status: active
language: de
created: 2026-11-29
updated: 2026-12-22
authors: [Christopher Pollin]
related: [journal]
---

# Journal-Archiv: CorrespExplorer

Die vollständigen, unveränderten Einträge, die beim Verdichten aus dem [Journal](journal.md) genommen wurden, älteste zuerst. Das Archiv wird nur ergänzt und nie umgeschrieben.

## Einträge

### 2025-11-26 (Architektur-Entscheidungen E1 bis E4)

- Entschieden: E1, CMIF ist Austauschformat, weil es ein TEI-basierter Standard ist, correspSearch es nutzt, viele Editionsprojekte es liefern und es Sender, Empfänger, Datum und Ort klar strukturiert. E2, das Tool ist normdaten-agnostisch und parst und normalisiert VIAF-, GND-, GeoNames- und Lexvo-URIs. E3, Koordinaten werden über Wikidata SPARQL statt über die GeoNames-API aufgelöst, weil keine API-Keys nötig und Batch-Abfragen möglich sind. E4, das Datenmodell ist briefzentriert, Indizes für Personen, Orte und Themen erlauben sekundäre Sichten.
- Belege: `593e972`, `7a87099`

### 2025-11-26 (HSA-Implementation)

- Entschieden: Das Hugo Schuchardt Archiv dient als Referenzimplementierung. Eine Python-Vorverarbeitung erzeugt das Briefe-JSON und löst GeoNames-IDs über Wikidata SPARQL zu Koordinaten auf. Die Karte clustert Orte mit MapLibre GL JS.
- Geändert: Kennzahlen und Vokabulare des HSA in [data.md](data.md#hugo-schuchardt-archiv).
- Belege: `25037b4`, `593e972`, `1d51c1d`

### 2025-11-26 (Projektvision)

- Entschieden: CorrespExplorer wird ein generischer Explorer für beliebige CMIF-Dateien. Entscheidung E9, CMIF wird im Browser geparst statt serverseitig vorverarbeitet, weil kein Backend nötig ist, Nutzer die Kontrolle über ihre Daten behalten, die Visualisierung sofort folgt und DOMParser für typische CMIF-Größen reicht. Für sehr große Dateien bleibt die Python-Pipeline.
- Belege: `6a52268`, `7a87099`

### 2025-11-26 (Feature-Komplett)

- Entschieden: Entscheidung E10, ein hybrides Speichermodell. Große Datensätze wie das HSA laden per URL-Parameter als vorprozessiertes JSON, weil sessionStorage bei etwa 5 MB endet. Kleinere Uploads nutzen sessionStorage und melden eine Quotenüberschreitung.
- Geändert: Phasen 1 bis 4 mit CMIF-Parser, Upload, Karte, Listen, Timeline, Filtern und Export.
- Belege: `6a52268`, `31d4c86`

### 2025-11-26 (Phase 5: Erweiterte Features)

- Entschieden: Entscheidung E11, der Filterzustand steht in der URL, damit gefilterte Ansichten sich bookmarken und teilen lassen und die Zurück-Funktion arbeitet. `history.replaceState` statt `pushState`, damit die Browser-History nicht überläuft.
- Geändert: Personenfilter und Timeline mit Gruppierung nach Dekaden bei langen Zeitspannen.
- Belege: `6337d95`

### 2025-11-26 (Phase 6: Brief-Details und Timeline-Verbesserung)

- Geändert: Brief-Detail-Modal mit Erwähnungen und Normdaten-Links (US-13), eine Timeline, die gefilterte gegen ungefilterte Briefe zeigt, und ein erstes Dokument der User Stories.
- Belege: `e376860`

### 2025-11-26 (Phase 7: Netzwerk-View Konzeption)

- Befund: Der Subjects-Index und die Erwähnungen wurden kaum genutzt.
- Entschieden: Entscheidung E12, ein Dashboard mit Themen-Fokus. Geprüft wurden Force-Directed Graph (unübersichtlich bei vielen Personen), Sankey (verliert Details), Matrix-Heatmap (abstrakt), Chord-Diagramm (begrenzt auf rund 50 Elemente) und Dashboard. Gewählt wurde das Dashboard, weil es den ungenutzten Subjects-Index erschließt, die Frage „Worüber wurde geschrieben“ beantwortet, sich ins Filtersystem fügt und keine Performanceprobleme großer Graphen hat.
- Belege: `c666fe3`

### 2025-11-26 (Phase 7: Themen-Explorer Implementation)

- Entschieden: Eine Frequenzliste statt Tag-Cloud, weil sie Themen vergleichbar macht. Ein expliziter Filter-Button trennt Erkunden und Filtern. Co-Occurrence beruht auf gemeinsamen Briefen.
- Geändert: Topics-View mit Detail-Panel und Integration ins globale Filtersystem (US-25 bis US-27).
- Belege: `c666fe3`, `d3a01cb`

### 2025-11-26 (Phase 8: Integration und Netzwerk)

- Befund: GitHub-Raw-URLs lassen sich wegen erlaubtem CORS direkt laden, getestet mit einer externen CMIF-Datei ohne Koordinaten.
- Entschieden: Alle HerData-Dateien werden entfernt, der Fokus liegt ausschließlich auf CorrespExplorer. Die correspSearch-API v2.0 wird als Datenquelle integriert. Das Netzwerk erkennt Ego-Netzwerke und legt sie radial an.
- Geändert: Netzwerk-Visualisierung (US-11), correspSearch-Verknüpfung (US-24) und Liste der Orte ohne Koordinaten (US-08).
- Belege: `9a01c32`, `215f701`, `61a11e6`, `d235bcd`, `e963d13`

### 2025-11-26 (Phase 9: Wissenskorb Erweiterung)

- Entschieden: Der Wissenskorb wird vom Modal zur eigenen Analyseseite mit Timeline, Netzwerk, Karte und Briefliste, mit Kapazitätsgrenzen, Export und Teilen per URL.
- Belege: `d707f1e`

### 2025-11-26 (Phase 10: Code-Refactoring)

- Geändert: Gemeinsame Hilfsfunktionen liegen in `utils.js`, und HerData-Altklassen wurden aus `components.css` entfernt.
- Belege: `d707f1e`

### 2025-11-26 (Phase 11: Demo-Datensaetze und Dokumentation)

- Befund: Die Analyse externer CMIF-Dateien zeigte unsichere Datierungen (`cert="low"`, Zeitbereiche), `[NN]` für unbekannte Personen und `unknown` für unbekannte Orte, seltene Sprachangaben, keine Themen und durchgängig GND und GeoNames.
- Entschieden: Externe Datensätze werden als klickbare Presets angeboten. Die Verbesserungsvorschläge der Analyse stehen in [plan.md](plan.md), die Presets als historischer Stand in [architecture.md](architecture.md).
- Belege: `2554df2`

### 2025-11-26 (Phase 12: GND-Enrichment - deprecated)

- Korrigiert: Die GND-Anreicherung über lobid.org wurde durch Phase 13 ersetzt.
- Belege: `bf4b5ca`

### 2025-11-26 (Phase 13: Wikidata-Enrichment mit Konfigurationsdialog)

- Entschieden: Die Personen-Anreicherung läuft über Wikidata SPARQL statt lobid.org, weil Wikidata GND und VIAF unterstützt, eine einheitliche Quelle für alle Personen ist und Bilder direkt von Wikimedia Commons liefert. Ein Konfigurationsdialog beim Laden bietet die Anreicherung vor der Visualisierung an und warnt bei großen Datensätzen.
- Belege: `10364fe`

### 2025-11-26 (Phase 14: Design-Ueberarbeitung)

- Entschieden: Das Design-System leitet seine Farben aus dem Logo ab, mit Rost-Rot als Primärfarbe, Creme und Manila als Flächen und Tinte als Rahmen, und arbeitet mit Rahmen statt Schatten. Veraltete und redundante Dokumente (`refactoring-plan.md`, `enrichment-concept.md`) wurden gelöscht.
- Korrigiert: Der Eintrag nannte `#C65D3B` als PRIMARY_COLOR in `explore.js`. Die Angleichung an `#A64B3F` steht in `dbda53f` (Eintrag zur Vereinheitlichung).
- Belege: `b79a95e`

### 2025-11-26 (Phase 15: Datensatz-Vergleich und Bug-Fixes)

- Entschieden: Eine eigene Seite vergleicht zwei CMIF-Datensätze nach gemeinsamen Personen und Orten über Normdaten-IDs (US-23, entfernt in Phase 34).
- Korrigiert: Orte werden über `geonames_id` statt `id` verglichen.
- Belege: `b791e52`, `93c446c`

### 2025-11-27 (Phase 16: Sprachfarben fuer Kartenmarker)

- Entschieden: Kartenmarker zeigen die dominante Briefsprache eines Ortes, Cluster bleiben einfarbig, ein Schalter wechselt zur einheitlichen Farbe.
- Belege: `f1f116d`, `c038af3`

### 2025-11-27 (Phase 17: Themen-Filter Bugfix und Verbesserung)

- Befund: Der Themenfilter grenzte nicht ein, weil CMIF-Subjects `uri` statt `id` tragen.
- Geändert: Alle Stellen lesen `s.uri || s.id || s.label`, und die Sidebar zeigt eine durchsuchbare Themenliste.
- Belege: `f1f116d`

### 2025-11-27 (Phase 18: Quick Wins Refactoring)

- Geändert: Duplizierte Hilfsfunktionen liegen zentral in `utils.js`, Magic Numbers als Konstantengruppen in `constants.js`.
- Belege: `a2bb732`

### 2025-11-27 (Phase 19: Timeline Improvements)

- Entschieden: Undatierte Briefe stehen in einem abgesetzten Balken rechts der Timeline. Die dominante Sprache erhält eine kräftige Farbe, alle anderen Pastelltöne. Ohne Sprachdaten zeichnet die Timeline einfarbige Balken und sagt das in der Legende.
- Belege: `1acde42`

### 2025-11-27 (Phase 20: Network View Improvements)

- Befund: Platzhalterjahre wie 9999 verzerrten die Zeitachse, und ein fester Mindestwert für gemeinsame Jahre funktionierte bei kleinen Korpora nicht.
- Entschieden: Jahre außerhalb 1400–2100 werden gefiltert. Der Mindestwert passt sich der Zeitspanne an. Die Legende folgt dem gewählten Netzwerktyp. Knoten lassen sich nach Eintrittsjahr färben, um die Entwicklung des Netzwerks zu zeigen.
- Belege: `739c914`, `2fef680`

### 2025-11-27 (Phase 21: Demo Dataset und Onboarding Tour)

- Entschieden: Ein synthetischer Demo-Datensatz mit fiktiven Briefen, erzeugt mit Claude Opus 4.5, demonstriert alle Funktionen einschließlich der Unsicherheitsfälle. Die Beschreibung weist auf die KI-Erzeugung hin. Eine mehrstufige Tour startet über `?demo=true`.
- Belege: `e473e8e`

### 2025-12-01 (Phase 22: Mobile Responsiveness)

- Geändert: Hamburger-Menü unter 768px, Touch-Ziele von mindestens 44px und angepasste Views und Sidebar für kleine Bildschirme.
- Belege: `0f158df`, `4f8d359`

### 2025-12-01 (Phase 23: Wissenskorb WIP-Status)

- Entschieden: Der Wissenskorb wird als „in Arbeit“ gekennzeichnet und seine Buttons im Explorer vorläufig entfernt, weil die Grundfunktion steht, die Visualisierungen aber unvollständig sind und Erwartungen klar kommuniziert werden sollen.
- Belege: `0b23da7`, `8afe41e`

### 2025-12-01 (Phase 24: correspSearch Form Cleanup)

- Entschieden: Das correspSearch-Suchformular auf der Startseite entfällt, weil es nicht vollständig funktionierte und direkte API-Anfragen an CORS scheiterten. URLs lassen sich weiter direkt eingeben, die Verknüpfung im Personen-Detail bleibt.
- Geändert: Korrekturen am Wissenskorb (Synchronisation zwischen Tabs, Speicherquote, leerer Zustand).
- Belege: `6a2d26c`

### 2025-12-01 (Phase 25: Wikidata Enrichment Visual Indicators)

- Geändert: Angereicherte Personen tragen ein Badge mit Tooltip zur Datenquelle, die Anreicherung zeigt Fortschritt und Fehler mit Retry.
- Belege: `541afe5`

### 2025-12-01 (Phase 26: Uncertainty Documentation und HSA Update)

- Geändert: Das Unsicherheitskonzept, heute [uncertainty-specification.md](uncertainty-specification.md), ist nach Datum, Person, Ort und Sonderfällen gegliedert, mit systematischen Testfällen in `data/test-uncertainty.xml`. Die vorprozessierten HSA-Daten wurden aktualisiert.
- Belege: `f9758dd`

### 2025-12-02 (Phase 27: Mentions Flow View)

- Entschieden: Ein Sankey-Diagramm zeigt, welche Personen in wessen Briefen erwähnt werden, bipartit von Korrespondenten zu Erwähnten, Personen in beiden Rollen als Hybrid-Knoten. Gegen kognitive Überlastung stehen die Schwellen als Bedienelemente in der Sidebar (Top N, Mindest-Erwähnungen je Sender, Mindest-Flussstärke), mit URL-Persistenz. Die Nutzer steuern damit selbst den Kompromiss zwischen Detail und Klarheit, statt fest kodierter Grenzen. Ein bipartites Netzwerk als Alternative blieb ungebaut.
- Belege: `9a03db5`, `1d8a48c`, `809fdd3`, `94590f8`, `1bfa0b1`, `141e682`

### 2025-12-03 (Phase 28: CSS-Refactoring Abschluss)

- Befund: Doppelte `.btn-primary`-Definition und Pill-Formen in der Navigation, offen blieb ein Review der übrigen Box-Shadows.
- Entschieden: Modulare CSS-Architektur mit fester Importfolge (tokens, base, components, shadows, style, Seite), die Spezifitätsprobleme verhindert. Konsistente `--color-*`-Tokens ohne Legacy-Aliase. Border-based Design mit 2px- und 3px-Rahmen für reguläre Elemente. Hybrid Shadow Approach (Option B), Schatten nur für schwebende Elemente. `:focus-visible` statt `:focus` für WCAG-2.1-AA-konforme Fokuszustände. Der Eintrag begründete die Schatten-Regel damals mit „Shadows verbessern Z-Achsen-Wahrnehmung um 34% (Nielsen Norman Group) aber erhoehen kognitive Last um 23%“.
- Korrigiert: Die NN/g-Zahlen ließen sich in keiner Quelle finden und wurden am 2026-10-28 aus Code und Dokumentation entfernt. Der Satz bleibt hier als Historie (Eintrag zur Kuration).
- Belege: `3a406c8`

### 2025-12-03 (Phase 29: HTML-Refactoring - Inline-Styles entfernt)

- Entschieden: Alle Inline-Styles der HTML-Dateien weichen CSS-Klassen, die Testseite erhält ein eigenes Stylesheet, damit Inhalt und Darstellung getrennt sind.
- Belege: `5be9f76`, `96692bb`

### 2025-12-03 (Phase 30: Koordinaten-Anreicherung mit Wikidata SPARQL)

- Befund: CMIF-Daten enthalten oft nur GeoNames-IDs, und der statische Koordinaten-Cache war unvollständig, sodass die Karte für manche Datensätze nicht nutzbar war.
- Entschieden: Das Interface passt sich den Daten an, der Map-View verschwindet ohne Koordinaten. Nutzer können Koordinaten über Wikidata SPARQL (GeoNames-ID P1566 zu Koordinaten P625) nachladen, gebündelt, mit Pause zwischen Anfragen und lokalem Cache, vor der Personen-Anreicherung.
- Belege: `5a9c1fc`

### 2025-12-09 (Phase 32: Vollstaendiges Entity Component Refactoring)

- Befund: Topics- und Places-View hatten identische Struktur mit getrennten CSS-Klassen, und das Detail-Panel der Topics wurde wegen eines Selektors auf eine alte Klasse nicht angezeigt.
- Entschieden: Eine gemeinsame Entity-Komponente in `components.css` trägt Layout, Detail-Inhalte und Karten beider Views, die alten Klassen entfallen.
- Belege: `b00037b`, `abfb369`

### 2025-12-18 (Phase 33: teiHeader Metadaten und Landing Page Optimierung)

- Befund: `gams.uni-graz.at` erlaubt keine CORS-Anfragen, und die correspSearch-API liefert nur einen kleinen Ausschnitt des HSA statt des vollständigen Archivs. Das HSA trägt erweiterte Annotationen (`mentionsSubject`, `mentionsPerson`, `mentionsPlace`).
- Entschieden: Zwei Datensatztypen, Standard-CMIF mit Live-Parsing von XML und erweiterte Datensätze als vorprozessiertes JSON mit zusätzlichen Annotationen. Die Startseite führt nur noch die Feature-Demo und das HSA. Der Hinweis „Vibe-Coding Demo“ heißt jetzt „Promptotyping Demo“. Die teiHeader-Metadaten werden vollständig extrahiert und nur im Overview angezeigt, weil Sidebar und Overview sie sonst doppelt führen und die Sidebar Filtern und Statistik dient.
- Belege: `a40f14c`, `84a058b`, `ddc47b6`, `3717704`

### 2025-12-18 (Phase 34: Compare-Feature entfernt)

- Entschieden: Die Vergleichsseite `compare.html` mit Skript und Stylesheet wird vollständig entfernt, weil sie selten genutzt wurde, der Fokus auf der Kernfunktionalität liegt und die Wartungslast sinkt. Die Story US-23 (Datensatz-Vergleich) entfällt, die Stories wurden neu nummeriert.
- Belege: `7959a5c`

### 2025-12-18 (Phase 35: Chronik-View implementiert)

- Entschieden: Ein vertikaler Zeitstrahl gruppiert alle Briefe nach Jahren, die Wikidata-Anreicherung für Porträts und Lebensdaten läuft nur auf Abruf und nutzt das bestehende Anreicherungsmodul.
- Belege: `7959a5c`, `ffde902`

### 2025-12-18 (Phase 36: Chronik als Forschungswerkzeug)

- Entschieden: Die Chronik wird zum kontextualisierten Lesewerkzeug mit Alter der Korrespondenten zum Briefzeitpunkt, Lebensleiste, Beziehungskontext („Erster Brief“, „Brief X von Y“) und drei Layouts (Karten, Kompakt, Timeline mit Kommunikationsrichtung). Lebensdaten kommen aus der Wikidata-Anreicherung oder aus dem CMIF.
- Geändert: US-30 bis US-32 in [specification.md](specification.md).
- Belege: `f728c72`

### 2025-12-18 (Phase 37: Anreicherungs-Feedback und UI-Fixes)

- Geändert: Die Wikidata-Anreicherung zeigt ein Live-Log je Person und eine Zusammenfassung der gefundenen Daten. Die Kreise der Timeline sitzen exakt auf der Linie.
- Belege: `6774c80`

### 2025-12-18 (Phase 38: Forschungspfade View)

- Entschieden: Ein elfter View zeigt, welche Fragen mit den Daten beantwortbar sind, in vier epistemischen Kategorien (deskriptiv, analytisch, interpretativ, nicht beantwortbar), jede Frage mit einem mehrstufigen Pfad durch die Views. Nicht beantwortbare Fragen nennen Anreicherungsvorschläge. „Anreicherungspotential“ ersetzt „Datenqualität“, weil die UI-Sprache gegenüber Partnerdaten nicht wertend sein soll.
- Befund: Der CMIF-Parser verwendet `letter_count` statt `letters_sent`, Subject-Objekte haben `label` statt `name`, Sprach-URLs müssen über `LANGUAGE_LABELS` gemappt werden.
- Geändert: US-33 in [specification.md](specification.md), ADR-004 und ADR-005.
- Belege: `2534ef8`

### 2025-12-18 (Phase 39: Activity Heatmap View)

- Entschieden: Ein zwölfter View zeigt als Kalender-Heatmap, wann Briefe geschrieben wurden, ohne Annahmen über Antworten oder Latenz, sodass er auch mit der Hub-Struktur des HSA funktioniert. Der aktivste Tag wird nur aus exakten Daten (`datePrecision === 'exact'`) berechnet, weil Platzhalter wie 1798-01-01 die Statistik verfälschten. Entwickelt auf einem Feature-Branch, nach Tests nach main gemergt.
- Geändert: US-34 in [specification.md](specification.md).
- Belege: `aa73072`, `c1cb9cc`, `70db9d4`, `e7adb9b`

### 2026-10-02 (Phase 40: Sicherheits-, Stabilitaets- und Tastatur-Fixes)

- Anlass: Befunde eines Code-Reviews auf main, jeweils im Code verifiziert.
- Befund: Die DOM-Variante von `escapeHtml` ließ Anführungszeichen in Attributen stehen. Personen- und Themenfilter brachen `applyFilters` ab, weil `.stats-cards` kein direktes Kind von `.sidebar` ist. Chronik-, Aktivitäts- und Erwähnungs-Klicks riefen undefinierte Funktionen auf. CARTO liefert nur noch einen API-Key-Platzhalter.
- Entschieden: Escaping per String-Replace, `safeUrl()` lässt nur http und https zu, und alle innerHTML-Senken escapen CMIF-, JSON- und Wikidata-Werte. `?json=` lädt nur relative Pfade unter `data/` mit Endung `.json`. Inline-onclick mit Datenwerten weicht data-Attributen und Listenern. Beide Karten nutzen OpenFreeMap. `parseCMIF` prüft seine Eingabe explizit und vergibt eine deterministische Fallback-ID. Datei-Input, Datensatzkarten und Listeneinträge sind per Tastatur bedienbar.
- Geändert: neue Testsuite `test-security.js` mit `data/test-hostile.xml` und Parser-Tests. Personenfilter ohne Normdaten-ID und verdeckte Kartenbedienelemente blieben offen, heute Befunde 6 und 7 in [plan.md](plan.md).
- Belege: `6204990`, `c65c7af`, `d35643f`, `24ba8f9`, `5cea2bf`, `6536181`, `a0de0b8`, `cedf6b8`

### 2026-10-28 (Kuration fuer die Promptotyping-Fallstudie)

- Anlass: Das Repository dient als Fallstudie in einem Paper über Promptotyping. Die Kuration korrigiert Sachfehler und macht die Entstehung für externe Leser nachvollziehbar, die historische Form der Wissensbasis bleibt erhalten. Keine Phasennummer, weil der unverschmolzene Branch `feature/research-dashboards` die Nummern 40 bis 46 bereits vergibt.
- Befund: Die Angaben „34 %“ und „23 %“ zu Schatten, der Nielsen Norman Group zugeschrieben, ließen sich in keiner NN/g-Quelle finden. `explore-tests.js` importierte kein Produktionsmodul, wurde von keiner Seite geladen und implementierte die geprüften Logiken inline auf Mock-Arrays nach. Die Context Map bescheinigte sich selbst „12/12 compliant, keine Redundanz“. Der correspSearch-API-Pfad paginiert fehlerhaft.
- Entschieden: Die NN/g-Zahlen werden aus `shadows.css`, `design.md` und `css/CONTEXT-MAP.md` entfernt, der Eintrag zu Phase 28 bleibt als Historie stehen. `explore-tests.js` wird gelöscht, und `testing.md` löst den Widerspruch zwischen Real-Data-Regel und Inline-Testdaten zugunsten kleiner CMIF-Fixture-Dateien auf. Ungemessene Coverage- und Laufzeitwerte entfallen.
- Korrigiert: Das Behebungsdatum der Probleme 1 und 4 ist `dbda53f` (2025-11-27).
- Geändert: Das README führt die correspSearch-API nicht mehr als Feature und hat den Abschnitt „How this was built“. Die defekte Paginierung ist Befund 8 in [plan.md](plan.md).
- Belege: `85da32f`, `86ef43c`, `2f60cbf`, `39b86d4`, `0b2e9c9`, `77fb766`, `4cb2a32`. Geprüft mit dem Browser-Test-Runner (`test.html?test=true`) in headless Chrome vor und nach der Löschung.

### 2026-10-28 Vereinheitlichung nach Promptotyping-Vorlagen

- Anlass: Angleichung der Wissensbasis in `docs/knowledge/` an die Konvention für Promptotyping Documents und ihre Vorlagen. Der Stand davor ist `29dfc15`, den das Paper zur Fallstudie zitiert. Die Belegcommits der Fallstudie bleiben gültig, `91d965a` (Einführung der Context Map) und `39b86d4` (Entfernung ihrer Selbstbescheinigung) für die Episode der Context Map, `85da32f` für die entfernten unbelegten NN/g-Zahlen.
- Befund: Aus dem früheren Archiv bekannter Probleme fehlten im Journal einige Behebungen. PRIMARY_COLOR in `explore.js` von `#C65D3B` auf `#A64B3F` und der README-Verweis auf die gelöschte `refactoring-plan.md` stehen in `dbda53f` (2025-11-27). Sidebar-Breite über `var(--sidebar-width)` (`7657cd1`) und die fehlende VIEWS-Konstante MENTIONS_FLOW (`c528d8c`) wurden am 2025-12-09 als Phase 31 verzeichnet, die im Journal sonst fehlt. Die Synchronisation von design.md mit tokens.css war am 2025-12-18 (Phase 33) als behoben vermerkt.
- Entschieden: Die Aussage „Alle 34 User Stories sind implementiert“ und die Status-Zeilen je Story gingen nicht in `specification.md` über, weil der Umsetzungsstand nie gegen den Code geprüft war und die Befunde 6 und 8 ihm widersprechen. Die unbelegte Angabe „unter 200 ms Renderzeit“ entfiel.
- Geändert: `CONTEXT-MAP.md` heißt `INDEX.md`, `JOURNAL.md` heißt `journal.md`, `uncertainty-concept.md` heißt `uncertainty-specification.md`, und die Paper-Dateien liegen in `research-artefacts/`. `user-stories.md` wurde zu [specification.md](specification.md) mit Anforderungen, Stories, Funktionsumfang und ADR-001 bis ADR-005. CMIF-Standard, Demo-Datensätze und Quellen gingen in [data.md](data.md) auf, `learnings.md` wurde auf [data.md](data.md), [architecture.md](architecture.md), [design.md](design.md) und die ADRs verteilt, die offenen Befunde 6 bis 8 stehen in [plan.md](plan.md). Neu sind `project.md`, `plan.md` und `handoff.md` mit dem offenen Punkt zum Branch `feature/research-dashboards`. `docs/js/vault.js` entfernt YAML-Frontmatter vor dem Rendern und leitet alte Anker weiter.
- Belege: `5953383`, `af1f9b2`, `a4cbba0`, `a001765`, `8da6176`. Geprüft mit dem Browser-Test-Runner und `vault.html` für jeden Dokumentanker in headless Chrome.

### 2026-10-28 verdichtet Journal

- Vorgängerstand: `2ecd575`
- Bereich: alle Einträge von den Gründungsphasen im November 2025 bis zur Vereinheitlichung vom 2026-10-28, dazu der Kopf mit Phasenübersicht und die Abschnitte „Architektur-Entscheidungen“, „HSA-Datenstruktur“ und „Mögliche Erweiterungen“ am Dateiende.
- Ergebnis: Die Einträge folgen den Feldern der Vorlage Journal 0.6 und stehen neueste zuerst. Überschriften und Phasennummern bleiben unverändert, weil das Paper zur Fallstudie die Phasen als Abschluss je eines Journaleintrags zitiert. Behalten sind Entscheidungen mit Grund, die benannten Entscheidungen E1 bis E4 und E9 bis E12, Rückbaugründe, Korrekturen und alle Commit-Hashes. Die Phasenübersicht entfällt, weil die Überschriften sie tragen. Die HSA-Kennzahlen stehen in [data.md](data.md#hugo-schuchardt-archiv). Die „Möglichen Erweiterungen“ entfallen, weil Netzwerk (Phase 8), Koordinaten-Auflösung (Phase 30), Themenfilter (Phase 7) und Brief-Detail (Phase 6) umgesetzt sind. Funktionsnamen, CSS-Klassen, Datei- und Löschlisten, Code-Blöcke und Zeilenzahlen sind ausschließlich über Git bewahrt. Die Belege der Einträge bis Oktober 2026 sind nach Datum und Commit-Betreff zugeordnet, wo der Eintrag selbst keinen Hash nannte.
- Belege: `2ecd575`

### 2026-10-29 Qualitätsanzeige, Datenrechte und correspSearch-API

- Anlass: Die Übersicht zeigte für das HSA 0 % identifizierte Personen. Dazu Sichtung des Branchs `feature/research-dashboards`, des Skripts `test-quick.js`, der Rechte an den gebündelten Datensätzen und des offenen Befunds 8.
- Befund: `renderOverview` erkannte identifizierte Personen an einer ID mit Präfix `http`. Parser und Vorprozessierung speichern die Normdaten-ID ohne URL (`18030027`) und das System in `authority`, gezählt wurden nur Personen mit unbekanntem Normdatensystem. Die Datumsqualität las `meta.uncertainty.imprecise_dates`, das weder Parser noch Vorprozessierung schreiben, und zeigte immer 100 %. Der aktivste Tag der Aktivitätsansicht verglich `datePrecision` mit `'exact'`, das nie vorkommt, und blieb leer. `test-quick.js` bricht unter Node ab, weil `fetch` keinen relativen Pfad lädt, und deckt nur Prüfungen der Parser-Suite ab. Die CMIF-Datei des HSA steht laut teiHeader unter CC BY 4.0, die Schönbach-Datei unter CC0. Die correspSearch-API liefert beobachtet 10 Briefe je Seite, ihre Dokumentation nennt 100.
- Entschieden: Die Personenquote zählt über die neue Funktion `countIdentifiedPersons` in `utils.js`, die Datumsqualität über `datePrecision === 'day'` der geladenen Briefe wie die Qualitäts-Icons im Kopf. `test-quick.js` entfällt, der Testort bleibt `docs/js/tests/` mit `run-all-tests.js`. Befund 8 bleibt Operatorentscheidung und ist um die geprüfte API-Lage ergänzt. Der Branch bleibt unverschmolzen, die Sichtung steht in [handoff.md](handoff.md).
- Korrigiert: Die Aussage, die Rechte an den HSA-Daten lägen beim Archiv, in `data.md` und README durch die Lizenzangabe der Datei ersetzt.
- Geändert: [data.md](data.md#rechte-und-lizenzen) mit Lizenztabelle und drei offenen Rechtsfragen, [plan.md](plan.md), [architecture.md](architecture.md), `docs/js/tests/CONTEXT-MAP.md`.
- Belege: `9324b24`, `764cabc`, `e7cf201`. Browser-Test-Runner in headless Chrome ohne Fehlschlag, der neue Regressionstest schlägt mit der alten Bedingung fehl. Übersicht mit `hsa-letters.json`: Personen 83 % (852/1031), Datum 95 % (10991/11576), gegengerechnet in Python aus der Datei. Aktivster Tag 1912-02-04 mit 23 Briefen, gegengerechnet ebenso.

### 2026-10-29 Merge von feature/research-dashboards, Browser-Prüfung und Bereinigung

- Anlass: Auftrag des Operators, den Branch `feature/research-dashboards` in main zu führen, das Werkzeug im Browser zu prüfen, aufzuräumen und zu verbessern. Der Branch trug seit Dezember 2025 die Wissenspfade mit Datenkorb (US-35, US-36), Icon-Navigation, kompakte Startansicht, CMIF-v2-Erwähnungen im Tutorial-Datensatz, die Vergleichsansicht (US-37), die Auslagerung von acht Ansichten nach `docs/js/views/` und das Löschen alter Module. Sein Journal führte das als Phasen 40 bis 46.
- Befund: Konflikte in `README.md`, `docs/index.html`, `explore.js`, `vault.js`, `tests/CONTEXT-MAP.md`, `architecture.md`, `testing.md` und den auf main umbenannten Wissensdokumenten. Auf Windows überschrieb das `JOURNAL.md` des Branchs beim Merge `journal.md`. Die verschobenen Ansichten trugen die Sicherheitsfixes von main nicht, der aktivste Tag verglich weiter mit `'exact'`, und neuer Code des Branchs setzte Lizenz- und CMIF-Links ungeprüft in HTML. Die Browser-Prüfung mit Playwright und zwei unabhängige Prüfungen durch Sonnet-Subagenten (Oberfläche, Code) fanden Laufzeitfehler: Karten-Popups und die Koordinatenauflösung warfen `ReferenceError`, der Datenkorb erhielt nie Daten (`state.getDataIndices` existiert nicht), „Alle Pfade anzeigen“ scheiterte an `'unanswerable'` statt `'unavailable'`. Dazu kamen verdeckte Kartenknöpfe (Befund 7), ein Personenfilter ohne Normdaten-ID ohne Treffer (Befund 6), ein Sprachfilter, der beim HSA Briefe in den Sprachen jenseits der zehn häufigsten ausschloss, eine Heatmap mit um einen Tag verschobenen Zellen östlich von UTC, eine URL ohne `?json=` nach dem ersten Filter, Escape ohne Wirkung in Dialogen, eine unbedienbare Sidebar unter 768px und interne Links im Vault mit 404. Alle Bibliotheken und Schriften kamen zur Laufzeit von CDNs, marked und D3 ohne feste Version. Die Koordinatentabelle `docs/data/geonames_coordinates.json` ordnet 13 von 58 GeoNames-IDs einer anderen Stadt zu (Befund 9).
- Entschieden: Die Sicherheitsfixes, die Wissensbasis-Struktur und die Qualitätsfixes von main gehen vor, Funktionen und Modularisierung des Branchs werden übernommen. Die Phasennummern 40 bis 46 des Branchs bleiben in dessen Git-Historie und werden nicht als Journalüberschriften übernommen, weil sie mit Phase 40 auf main kollidieren. `docs/data/schoenbach.xml` bleibt erhalten, weil keine Entscheidung zum Entfernen vorlag, die Löschungen von `enrichment.js`, `test-uncertainty.js`, zwei Migrationsskripten und der erzeugten Liste `data/geonames_missing.json` gelten. Befund 8 wird behoben, der Ladepfad bleibt. Bibliotheken werden in `docs/vendor/` eingebunden, marked auf 12.0.2 festgelegt. `hsa-letters.json` erhält einen Änderungsvermerk, `test-hostile.xml` die Lizenz CC BY 4.0 der übrigen synthetischen Dateien ([data.md](data.md#rechte-und-lizenzen)). Die Koordinatentabelle bleibt als Datenbestand unverändert, ihre Bereinigung ist Operatorentscheidung.
- Korrigiert: `project.md` und README schrieben die Rechte am HSA dem Archiv zu, maßgeblich ist die Lizenz CC BY 4.0 im teiHeader. `about.html` nannte für das ganze Werkzeug „CC-BY“, es gelten MIT für Code und CC BY 4.0 für Dokumentation.
- Geändert: Merge mit Nachziehen der Fixes in den Ansichtsmodulen, gemeinsame Helfer `externalLink`, `classifyDate`, `personKey`, `placeKey`, `csvCell` und `enableModalKeyboard` in `utils.js`, Ortsfilter über den state-manager, Kartenfallback ohne Grundkarte, Filter-Schalter für schmale Bildschirme, zugängliche Namen der Ansichtsknöpfe, CSV-Zellen gegen Formeln geschützt, Normdaten-IDs vor SPARQL geprüft, correspSearch-URLs am Host erkannt. Entfernt wurden tote Funktionen und Importe, die unerreichbaren Dialoge, 51 ungenutzte DOM-Getter, `basket-ui.js` und veraltete Kommentare. [architecture.md](architecture.md) ist neu gefasst, [plan.md](plan.md) schließt die Befunde 6 bis 8 und führt 9 bis 11, [specification.md](specification.md) hat US-35 bis US-37, dazu [data.md](data.md), [design.md](design.md), [testing.md](testing.md), [handoff.md](handoff.md) ohne offene Punkte und die vier CONTEXT-MAPs.
- Belege: `14b2d17`, `b80eff0`, `22f7102`, `6fa1fe3`, `6d5a7f6`, `b7a29c9`, `6a6f392`, `1a091f1`, `b32c420` und der Commit dieses Eintrags. Browser-Test-Runner headless ohne Fehlschlag, die zwei neuen Filtertests schlagen mit dem alten state-manager fehl. correspSearch-API mit `d=1890-01-01` geladen (87 Briefe, 9 Seiten). Playwright-Durchlauf aller Ansichten mit `hsa-letters.json` und drei hochgeladenen Fixtures ohne Seitenfehler, Protokoll in [testing.md](testing.md#browser-prüfung-der-ansichten). Koordinatentabelle gegen `sws.geonames.org` abgeglichen.

### 2026-10-29 Befunde 9 bis 11 nach Entscheidung des Operators behoben

- Anlass: Der Operator entschied die offenen Fragen aus [plan.md](plan.md). Die Koordinatentabelle des Uploads wird durch die Wikidata-Tabelle der Vorprozessierung ersetzt (Befund 9), der Personen-Dialog fragt Wikidata erst auf Klick (Befund 10), die Qualitäts-Chips verlieren die Ampelfarben. Die übrigen Punkte aus Befund 11 waren abzuarbeiten.
- Befund: Wikidata verknüpft Genf mit der GeoNames-ID 7285902, nicht mit 2660646 aus dem Tutorial-Datensatz, die reine Wikidata-Tabelle hätte Genf deshalb ohne Koordinaten gelassen. Der Balken der undatierten Briefe war nie sichtbar, weil die Klasse `hidden` mit `!important` das gesetzte `style.display` überstimmte. noUiSlider löst `update` schon beim Binden aus, das setzte den Zeitfilter aus der URL beim Laden zurück, und `initialLanguageFilter` wurde gelesen, aber nie angewandt. `updateFilterCounts` wiederholte die Filterlogik des state-managers und zählte Briefe ohne Sprache nie. Der Toast nach „Briefe zum Korb“ meldete auch Briefe, die der Korb wegen seiner Obergrenze abwies. Die Korbseite rief den Toast über ein statisches Element mit `hidden` auf, das nie erschien. Die Quelle des HSA schreibt für Ladinisch selbst `target="None"`. Das Zeitgenossen-Netzwerk brauchte auf dem HSA unter 100 ms, die Bitmasken-Fassung liefert identische Knoten, Kanten und Kennzahlen in einem Bruchteil davon.
- Entschieden: Fehlende IDs der gebündelten CMIF-Dateien löst das Skript über Wikidata und, wo Wikidata die ID nicht trägt, über den GeoNames-RDF-Dienst auf. Der Code für Briefe ohne Sprache heißt intern `_none` (`NO_LANGUAGE`), damit der Quellwert `None` eine Sprache bleibt. Der Korb wird je Datensatz gespeichert, der Wissenspfad nur zum Datensatz geladen, auf dem er begann. Ein Korb unter dem früheren Schlüssel `correspexplorer-basket` wird nicht mehr gelesen. Die Korbseite wertet Briefe, Personen und Orte des Korbs gemeinsam aus, Orte erzeugen dabei keine Netzwerkknoten. Parser und correspSearch-Lader teilen `buildIndices` mit `personKey` und `placeKey` wie in ADR-001, hochgeladene Datensätze führen dadurch auch Personen und Orte ohne Normdaten-ID im Index, und die Quote „Georeferenziert“ zählt Orte ohne GeoNames-ID mit. Neu ist [ADR-006](specification.md#adr-006-externe-dienste-nur-auf-ausdrückliche-aktion).
- Korrigiert: [architecture.md](architecture.md) nannte die Wikidata-Abfrage beim Öffnen der Personendetails als Ausnahme, [data.md](data.md#hugo-schuchardt-archiv) führte die Doppeldeutigkeit von `None` auf die Vorprozessierung zurück, sie stammt aus der CMIF-Datei.
- Geändert: `docs/data/geonames_coordinates.json` neu aus `resolve_geonames_wikidata.py --served`, `upload.js` liest das Format `{meta, coordinates}`. Personen-Dialog mit Schaltfläche und Verwerfen veralteter Antworten. Zeitfilter `{ undated: true }`, Sprachfilter `null` für keinen Filter, `filterLetters()` im state-manager, URL-Filter beim Laden, Ansichtswechsel schreibt die URL. Gemeinsame Helfer `openModal`, `closeModal`, `showToast`, `buildIndices`, `cleanId`, `languageLabel`, `addLettersToBasket` und `assert` des Test-Runners statt der Kopien. Fall 023 in `test-uncertainty.xml`, Regressionstests für leere Sprachauswahl, undatierte Briefe, URL-Rundweg, `filterLetters` und den Code `None`. Ungenutztes CSS der Qualitätsbalken entfernt. [plan.md](plan.md) ohne offene Befunde, dazu [data.md](data.md), [design.md](design.md), [specification.md](specification.md), [testing.md](testing.md), [uncertainty-specification.md](uncertainty-specification.md) und die CONTEXT-MAPs.
- Belege: `6ec84a5`, `53de6ef`, `442c5ee`, `f2ff136` und der Commit dieses Eintrags. Browser-Test-Runner headless ohne Fehlschlag, die neuen Tests schlagen gegen den alten state-manager fehl. Koordinatentabelle Eintrag für Eintrag gegen `sws.geonames.org` abgeglichen. Netzwerk alt gegen neu auf `hsa-letters.json` für fünf Einstellungen verglichen. Browser-Durchlauf in [testing.md](testing.md#browser-prüfung-der-ansichten).

### 2026-10-29 Gesamtprüfung durch Subagenten und Konsolidierung für das Paper

- Anlass: Auftrag des Operators, das ganze Werkzeug tief zu prüfen und zu verbessern, damit das Promptotyping-Paper auf einen sauberen, geprüften Stand verweisen kann. Geprüft werden sollten Funktion aller Ansichten und Filter, Datenkorb, Benachrichtigungen, Barrierefreiheit, Design, Responsivität, Refactoring-Bedarf und die Übereinstimmung von README und Wissensdokumenten mit dem Code. Dieser Eintrag markiert den Stand, den das Paper als vorläufigen Endstand zitieren kann.
- Befund: Fünf lesende Subagenten prüften parallel je einen Bereich (Klickdurchlauf von explore.html, übrige Seiten mit Korb und Toasts, WCAG 2.2 AA mit axe-core, Design und Responsivität bei fünf Breiten, Code und Dokumentation). Wesentlich waren: Sprach- und Themenfilter der Sidebar nie sichtbar, weil `style.display` gegen die Klasse `hidden` mit `!important` verlor (dasselbe Muster beim leeren Wissenskorb und beim Zeithinweis des Uploads). Ortsfilter und Qualitätsfilter überstanden das Neuladen nicht, das Betrachten eines Themas setzte stillschweigend einen Themenfilter. Chronik lud nie mehr als 100 Briefe, die Heatmap legte Monats-, Jahres- und Zeitraumdaten auf Tage, der Brief-Dialog zeigte unscharfe Daten als Tagesdatum. Für hochgeladene Dateien fehlten im Personen-Dialog Normdaten- und correspSearch-Links, weil `buildIndices` die ID nicht speicherte. Die Forschungspfade lasen die Indexform des HSA falsch und erkannten das Ego-Netzwerk nie. Export und Detail-Tab der Korbseite übergingen Briefe und Orte des Korbs, geteilte Korb-Links trugen keinen Datensatz und überschrieben den Korb. Rund 40 CSS-Tokens waren nicht definiert, wodurch Hintergründe und alle Dialog-Schatten ausfielen, während nicht schwebende Elemente Schatten trugen. Mehrere Bedienelemente waren nur mit der Maus erreichbar, Eingabefelder hatten keinen sichtbaren Fokus, Dialoge hielten den Fokus nicht. `build_hsa_data.py` erkannte die Kurzform `viaf.org/{id}` nicht, die die HSA-Quelle für Erwähnungen schreibt, 11.653 von 17.413 Erwähnungsverweisen trugen deshalb keine ID. Die Testsuite lief auf `test.html?test=true` zweimal gleichzeitig.
- Entschieden: Vier schreibende Subagenten behoben die Befunde mit getrennten Dateizuständigkeiten (CSS, explore.js mit utils.js, Ansichtsmodule mit state-manager, übrige Seiten), danach prüfte ein unabhängiger Subagent den gesamten Änderungssatz gegen den alten Stand und ein letzter behob dessen Befunde. `state.fromURLParams` ist der einzige URL-Parser. Personen und Orte werden in Übersicht, Sidebar und Forschungspfaden einheitlich aus den Briefen über `personKey` und `placeKey` gezählt, der Platzhalter „Unbekannt“ zählt nicht als Ort. Nicht beantwortbare Forschungsfragen erscheinen als „Anreicherungspotential“ (ADR-005). `components.css` ist die einzige Quelle für Knöpfe und Dialoge, `shadows.css` die einzige für Schatten, Umbrüche liegen bei 767px. Geteilte Korb-Links tragen den Datensatz (`basket_dataset`) und werden zusammengeführt. Die Suite Research Paths lädt zusätzlich `data/hsa-letters.json`, weil der Fehler an der Indexform des HSA nur dort sichtbar wird, das weicht von der Regel ab, nur CMIF-Fixtures über `parseCMIF` zu laden, und liegt dem Operator zur Entscheidung vor.
- Korrigiert: Mehrere Stories in [specification.md](specification.md) beschrieben Funktionen, die es nicht gibt (US-05, US-11, US-22, US-27), die Lücken stehen jetzt in [plan.md](plan.md). [uncertainty-specification.md](uncertainty-specification.md) nannte veraltete HSA-Kennzahlen, Anzeigeformate und Exportspalten. [testing.md](testing.md) führte Netzwerk-Aggregation und `aggregateLettersByPlace` als getestet. `about.html` beschrieb den Erwähnungsfluss als Themendiagramm und die Kacheln als OpenStreetMap, [project.md](project.md) nannte CDNs statt `docs/vendor/`.
- Geändert: Neue Module `research-paths.js`, `knowledge-path.js`, `export.js` und `views/view-support.js`, aus explore.js herausgelöst oder neu als gemeinsame Helfer. Neue Suites Basket und Research Paths, Tests für den URL-Rundweg aller Filter und für alte Ortslinks. `hsa-letters.json` neu erzeugt, die Indizes blieben gleich, nur die Erwähnungen tragen jetzt ihre VIAF-ID. `preprocessing/requirements.txt`. Tastaturwege für Zeitleiste, Heatmap, Netzwerk, Erwähnungsfluss, Vergleichssuche, Forschungspfade und Demo-Tour, Fokusfalle in allen Dialogen, sichtbarer Fokus, Kontraste über `--color-primary-dark`, dunklere Werte für `--color-warning` und `--color-info`. Rund 400 tote CSS-Regeln entfernt. Alle Wissensdokumente, README, codemeta.json und die vier CONTEXT-MAPs nachgezogen. Offene Punkte (Heatmap-Zellen unter 24px, Sprachsegmente und Flussverbindungen ohne Tastaturweg, Schraffur der Zeitleiste, einheitlicher Ansichtskopf, Story-Lücken) stehen in [plan.md](plan.md#vorhaben).
- Belege: Commit dieses Eintrags. Browser-Test-Runner headless ohne Fehlschlag. Playwright-Durchläufe aller Seiten und der zwölf Ansichten mit `hsa-letters.json` und den drei hochgeladenen Fixtures ohne Seitenfehler, ohne horizontalen Überlauf bei 320, 390, 768 und 1440px, axe-core ohne Verstöße. ESLint ohne Fehler. HSA-Kennzahlen mit Python aus `docs/data/hsa-letters.json` gegengerechnet. Protokoll in [testing.md](testing.md#browser-prüfung-der-ansichten).

### 2026-10-30 Entscheidungen des Operators zu Testregel, Ansichtskopf und Paper-Entwurf

- Anlass: Nach der Gesamtprüfung vom 2026-10-29 lagen drei Fragen beim Operator. Er entschied, die Testregel zu erweitern, die Kopfbereiche der Ansichten zu vereinheitlichen und im Paper-Entwurf nur die Fakten zu korrigieren.
- Befund: Die Kopfbereiche der zwölf Ansichten hatten Überschriften zwischen 16 und 32px, zentriert oder linksbündig, Karte, Personen und Briefe hatten keine Überschrift. Ein axe-Lauf bei 390px fand zwei ältere Verstöße, die die Läufe bei Desktop-Breite nicht zeigten: Der Rücklink der Navigation hatte keinen Namen, sobald der Datensatztitel ausgeblendet ist, und gekürzte Beschriftungen im Erwähnungsfluss fehlten im zugänglichen Namen der Knoten. Der Paper-Entwurf und der Review-Prompt in `research-artefacts/` nannten zehn statt zwölf Ansichten, das Repository unter `chpollin/` und eine CONTEXT-MAP in jedem Verzeichnis.
- Entschieden: Tests dürfen gebündelte vorprozessierte Datensätze unter `docs/data/*.json` unverändert laden, wenn sie die Indexform der Vorprozessierung brauchen, nachgebaute Kopien bleiben ausgeschlossen. Alle Ansichten beginnen mit der Komponente `.view-header` ([design.md](design.md)). Modellangaben und die Rahmung der Dokumentation als „Single Source of Truth“ im Paper-Entwurf bleiben Sache des Operators.
- Korrigiert: Die Aussage des Journaleintrags vom 2026-10-29, die Suite Research Paths weiche von der Testregel ab, gilt mit der erweiterten Regel nicht mehr.
- Geändert: `CLAUDE.md` und [testing.md](testing.md) mit der erweiterten Testregel. `.view-header` mit Titel, Beschreibung und Aktionsbereich in `components.css`, neue Überschriften für Karte, Personen und Briefe, alte Kopfregeln in `explore.css` entfernt, `.map-stage`. Rücklink mit verstecktem Text „Zur Startseite“, Sankey-Knoten mit der sichtbaren Kurzform am Anfang ihres Namens. In `research-artefacts/` Anzahl der Ansichten, Repository-URL, die vier Verzeichnisse mit CONTEXT-MAP und die Chronik als letzte Ansicht ihrer Phase. [design.md](design.md), `docs/css/CONTEXT-MAP.md`, [plan.md](plan.md).
- Belege: Commit dieses Eintrags. Browser-Test-Runner headless ohne Fehlschlag. axe-core bei 320, 390, 768 und 1440px auf allen Seiten und den zwölf Ansichten mit `hsa-letters.json`, dazu Prüfung auf horizontalen Überlauf und Seitenfehler. Screenshots vorher und nachher der Ansichtsköpfe bei 390, 768 und 1440px.

### 2026-11-05 Prüfung des Forschungswegs vor dem Workshop und Behebung der schweren Befunde

- Anlass: Der CorrespExplorer wird im Workshop am 9. und 10.11.2026 gezeigt und steht als Beispiel auf der Seite „fancy (research) tools!“ von Digital Humanities Craft. Beim Aufnehmen von Screenshots brachen Tour und Ansichtsleiste das Aufnahme-Skript der Website. Der Operator ließ das Werkzeug zuerst prüfen und dann die schweren Befunde beheben.
- Befund: Zwei unabhängige Subagenten gingen live und lokal den Weg einer Forscherin durch (Demo, Upload, correspSearch-URL, alle Ansichten, Filter, Korb, Export, Teilen, Zurück), dazu liefen axe-core und eigene Messungen. Die Tour öffnete in jedem neuen Tab erneut, weil ihr Zustand in sessionStorage lag, und ließ den Fokus nach Escape auf `body`. Links mit `demo=true` ohne vorherigen Upload leiteten still zur Startseite. Das Netzwerk des Tutorial-Datensatzes war mit der Standardschwelle leer, weil die Schwelle nur nach der Zeitspanne gewählt wurde. correspSearch schreibt genaue Daten als `from` gleich `to`, `classifyDate` stufte sie als Zeitspanne ein, bei der Abfrage für 1890 galten 54 von 87 Briefen als ungenau datiert. Das Aufnahme-Skript suchte die Ansicht über ihren sichtbaren Text, der in der Leiste immer ausgeblendet war. Die zugänglichen Namen der Ansichtsknöpfe waren vorhanden, axe-core fand auf keiner Seite einen Verstoß.
- Entschieden: Demo-Links laden den Tutorial-Datensatz selbst, mit demselben Korbschlüssel wie der Weg über die Startseite und ohne Wikidata (ADR-006). Links ohne ihren Datensatz führen zur Startseite mit einem Hinweis. Die Tour merkt sich ihr Ende in localStorage, `tour=0` unterdrückt sie. Die Standardschwelle des Netzwerks ist der höchste Wert bis zum Vorgabewert, der noch eine Kante zeigt. Die Ansichtsleiste zeigt ab 1600px die Bezeichnungen, „Mentions Flow“ heißt in der Oberfläche „Erwähnungen“. Die übrigen Befunde stehen als 12 bis 17 und als offene Entscheidungen in [plan.md](plan.md).
- Korrigiert: [design.md](design.md#netzwerk) begründete die Schwelle nach der Zeitspanne als lesbar für alle Datensätze, für den Tutorial-Datensatz traf das nicht zu. [specification.md](specification.md#us-20-gefilterte-ansicht-teilen) nannte nur Uploads als Links ohne Datensatz, correspSearch-Abfragen gehören dazu.
- Geändert: `classifyDate` in `utils.js`, `demo-tour.js` mit `shouldStartDemoTour()`, `loadDemoDataset()` und `addTableCoordinates()` in `cmif-parser.js` (der Upload nutzt dieselbe Koordinatenfunktion), `explore.js` mit Demo-Laden und Hinweisweiterleitung, Hinweis in `upload.js`, `defaultNetworkThreshold()` in `network-view.js` statt der Zeitspannenregel, Beschriftung der Ansichtsleiste in `style.css`, Bezeichnungen in `explore.html`, `about.html`, `index.html` und `research-paths.js`. Fall 024 in `test-uncertainty.xml`, neue Suite Demo. [architecture.md](architecture.md), [specification.md](specification.md), [design.md](design.md), [testing.md](testing.md), [uncertainty-specification.md](uncertainty-specification.md), [plan.md](plan.md), README und die CONTEXT-MAPs.
- Belege: Commit `4a4b9b0`. Browser-Test-Runner headless ohne Fehlschlag. Gegenprobe ohne die Änderungen: Die Suite Demo lädt nicht, ohne die Änderung an `classifyDate` scheitern Fall 024 und der Qualitätsfilter des state-managers. Playwright gegen den lokalen Server: Demo-Links aller zwölf Ansichten bleiben im Explorer, Netzwerk des Tutorial-Datensatzes mit Knoten bei Schwelle 1, Tour einmal je Browser und Fokus auf dem aktiven Ansichtsknopf, Hinweis auf der Startseite, Weg über die Demo-Karte unverändert, Ansichtsleiste ohne Überlauf bei 1366, 1599, 1600 und 1920px. axe-core ohne Verstöße auf allen Seiten, den zwölf Ansichten mit `hsa-letters.json` und dem Demo-Netzwerk.

### 2026-11-05 Zweite Runde: technische Befunde behoben, Entscheidungsfragen vorbereitet

- Anlass: Der Operator ließ die offenen Punkte in selbst entscheidbare technische Fixes und Fragen an ihn trennen. Die Fixes waren umzusetzen, die Fragen so vorzubereiten, dass er mit Ja oder Nein entscheiden kann.
- Befund: Der Konfigurationsdialog zählte Orte und Personen mit eigenen Kopien der Zählung und den Platzhalter „Unbekannt“ als Ort. `analyzeCoordinateNeeds` gab Ortsnamen als GeoNames-IDs an die Wikidata-Auflösung. correspSearch-Abfragen ohne Treffer öffneten einen leeren Explorer, Herausgeber und Lizenz der API-Antwort gingen verloren, obwohl der teiHeader sie trägt. `fetch` meldet unbekannte Hosts, fehlendes Netz und CORS gleich, die Meldung nannte nur CORS, und unter HTTP/2 fehlt der Statustext. Die Kennzahlen der Sidebar blieben bei jedem Filter auf dem Gesamtwert, `#active-filters` wurde nie gefüllt. Die Aktivitätsansicht verschwieg undatierte Briefe, die Zeitleiste renderte die Schraffur nicht, die ihre Legende ankündigt. Rund 250 Oberflächentexte schrieben Umlaute als ae, oe, ue.
- Entschieden: Der Dialog zählt mit `summarizeCorpus` wie der Explorer. Die Kennzahlen zeigen bei Filter den gefilterten Wert mit „von“ und Gesamtzahl, Filter-Chips für Zeitraum und Sprache kamen nicht hinzu, weil deren Bedienelemente den Zustand schon zeigen. Testfixtures für correspSearch sind unverändert gespeicherte API-Antworten, auch für den leeren Fall, damit keine nachgebauten Daten in die Tests kommen. Die Umlaute ersetzt eine Liste ausdrücklich deutscher Wörter, damit englische Bezeichner wie `value` oder `queue` unberührt bleiben. Zehn Fragen stehen als E1 bis E10 mit Optionen und Empfehlung in [plan.md](plan.md#offene-entscheidungen-und-abhängigkeiten).
- Korrigiert: [design.md](design.md#unsicherheits-indikatoren) führte die Schraffur als nicht gerendert, [plan.md](plan.md) die Befunde 12 bis 14, 16 und 17 und die Vorhaben zu Formelschutz, correspSearch-Transformation und Erwähnungen als offen.
- Geändert: `upload.js`, `geonames-enrichment.js`, `correspsearch-api.js` mit `datasetFromPages()`, `utils.js` mit `httpErrorMessage()` und `ignoreMissingStyleImages()`, `cmif-parser.js`, `explore.js` mit `updateStatCounts()`, `formatters.js` mit `formatCountOf()`, `components.css`, `activity-view.js`, `timeline-view.js`, `wissenskorb.js`, Umlaute in den Seiten und Modulen. Fall „Tabellenformeln“ in `test-hostile.xml`, die Fixtures `test-correspsearch.json` und `test-correspsearch-empty.json`, die Suite correspSearch und neue Tests in Parser, Aggregation, Formatters und Basket. [plan.md](plan.md), [architecture.md](architecture.md), [data.md](data.md), [design.md](design.md), [specification.md](specification.md), [testing.md](testing.md) und die CONTEXT-MAPs.
- Belege: Commit dieses Eintrags. Browser-Test-Runner headless ohne Fehlschlag, ohne die Änderungen lädt die Testseite nicht, weil die neuen Exporte fehlen. Playwright-Prüfung desselben Ablaufs gegen `e9d9c0a` und gegen den neuen Stand: Ortszahl im Dialog 7 gegen 6 vorher, 6 und 6 nachher, Sidebar „24“ gegen „22 von 24“, leere correspSearch-Abfrage öffnet den Dialog gegen Meldung, Quellzeile leer gegen Herausgeber und Lizenz, eine Warnung `circle-11` gegen keine, 0 gegen 57 Schraffuren im HSA. axe-core ohne Verstöße auf allen Seiten und den zwölf Ansichten.

### 2026-11-05 Dritte Runde: Entscheidungen E1 bis E7, E9 und E10 umgesetzt

- Anlass: Der Operator übertrug die technischen und umkehrbaren Entscheidungen aus [plan.md](plan.md) der koordinierenden Session, mit dem Auftrag, Rückmeldung so einzuholen, dass er geführt wird. Sie entschied E1 bis E7, E9 und E10 nach der Empfehlung und ließ E8 als inhaltliche Frage beim Operator.
- Befund: Beim Bau des Smoke-Tests zeigte sich, dass die Startseite correspSearch-Abfragen als Quelltyp `correspsearch` speichert, nicht `url`. Mit dem neuen Brief von 1850 in `test-uncertainty.xml` scheiterte der Test des Qualitätsfilters, weil `state.setData` die Filter behält und der vorige Test seinen Zeitraum stehen ließ.
- Entschieden: Ansichtswechsel bekommen einen Historieneintrag, Filteränderungen nicht (E1). Stern und Detail-Knöpfe legen Person oder Ort ab, das Banner „In Arbeit“ entfällt (E2). Geteilte Links auf correspSearch-Abfragen tragen `cs=`, ADR-006 ist um das Laden des Datensatzes ergänzt (E3). Der CSV-Export hat die Spalten `sender_authority` und `recipient_authority` und ein BOM, die Wirkung in Excel ist ungeprüft (E4). Spannen über mehrere Jahre stehen im Balken „Spanne“ und zählen nicht zum Zeitraum, der Balken filtert nicht, weil der Jahresfilter nach dem Anfangsjahr wählt (E5). Die Heatmap-Zellen bleiben 12px mit begründeter Ausnahme (E6). Die Karte nennt die Ortsliste als Tastaturweg (E7). `tests/browser/smoke.py` prüft den Weg im Browser, die Ladezeit mit großzügiger Grenze (E9, E10). E8 wartet auf den Operator.
- Korrigiert: [architecture.md](architecture.md) und US-20 beschrieben `replaceState` für alle Änderungen, US-36 Briefe statt Personen und Orte. Der Test des Qualitätsfilters setzt die Filter jetzt selbst zurück.
- Geändert: `explore.js` (Historie, `cs=`, Korb-Knöpfe, Zeitraum, Link der Karte), `utils.js` mit `sameFilterParams()`, `isMultiYearSpan()` und `datedYearRange()`, `basket.js` mit `addEntityToBasket()`, `correspsearch-api.js` mit `correspSearchShareUrl()`, `cmif-parser.js` mit `loadUrlDataset()`, `export.js`, `timeline-view.js` mit `renderSpanBin()`, `places-view.js`, `explore.html`, `wissenskorb.html`, `components.css`, `wissenskorb.css`. Fall 025 in `test-uncertainty.xml`, neue Tests in State Manager, Basket, Aggregation, Research Paths und correspSearch, `tests/browser/smoke.py`. [plan.md](plan.md), [specification.md](specification.md), [architecture.md](architecture.md), [design.md](design.md), [testing.md](testing.md), [uncertainty-specification.md](uncertainty-specification.md), README und die CONTEXT-MAPs.
- Belege: Commit dieses Eintrags. Browser-Test-Runner headless ohne Fehlschlag. `tests/browser/smoke.py --online --axe` mit allen zwölf Prüfungen bestanden, derselbe Lauf gegen `29c39a2` mit fünf Fehlschlägen, genau den Prüfungen zu E1, E2, E3, E4 und E5 mit E7. Ruff ohne Befund für `smoke.py`.

### 2026-11-05 UI-Refactoring: Kaskade, eine Dialogform, eine Pfadleiste, Barrierefreiheit

- Anlass: Der Operator fragte, wo die Oberfläche zu viele Strukturen hat, und gab den Auftrag, CSS, Responsive und Barrierefreiheit gemeinsam zu bereinigen und das Ergebnis zu bewerten. Grundlage war ein Lese-Audit über `docs/` vom selben Tag und eine Durchsicht der zwölf Ansichten mit dem HSA.
- Befund: Die Grundregeln der Ansichtsleiste standen in `style.css` hinter den Telefonregeln und hoben sie auf, mobile Regeln für Timeline und Netzwerk verloren gegen spätere Grundregeln oder zielten auf ein fehlendes Element. Rund zweihundert Zeilen CSS waren tot (Burger-Menü, `.tabs`, `.card`, `.badge` u. a.), Reset, `body` und Überschriften standen doppelt. Es gab drei Dialoggrundformen, literale z-index-Werte neben der Token-Skala, `transition: all`, Ränder von Bedienelementen mit 1.4:1 und Schriften unter 12px. Strukturell gab es zwei Pfadnavigationen, drei Korbzähler, zwei Themenlisten in der Themenansicht und zwei Rechenwege für die Datenlage. Die Seite begann mit `h4` vor dem `h1`, ein Navigations-Landmark steckte im anderen, die Beschreibungen der Ansichtsknöpfe erreichten Screenreader nicht, und nichts beachtete reduzierte Bewegung. Die Karte startete dunkel, die Heatmap zeigte einen Knopf je Jahr.
- Entschieden: Komponenten mit eigenen Breakpoints führen diese hinter ihren Grundregeln. Eine Dialogform `.modal` für alle Seiten. Neue Tokens `--color-border-control`, `--transition-properties` und eine vollständige `--z-*`-Skala. Die Schriftuntergrenze bleibt `--font-size-xs`, ein kleineres Token wurde verworfen, weil design.md sie festlegt. Die Pfadleiste oben ist die einzige Pfadsteuerung, ohne eigenen Korbzähler. Die Datenlage kommt aus `datasetQuality()` über dieselbe Zusammenfassung wie die Zähler. Die Themenliste der Sidebar tritt in der Themenansicht zurück. Die Heatmap wählt das Jahr über eine Auswahlliste mit Vor und Zurück. Die Karte startet hell (Positron), ein eigener Stil nach design.md ist ein Vorhaben.
- Korrigiert: Die Datenlage-Symbole der Sidebar lasen `meta.uncertainty` und zählten Absender, die Chips der Übersicht zählten alle Personen. Beide zählen jetzt Personen und Orte wie die Listen. Die Zahl der Sidebar-Karten überdeckte bei 1440px das Datenlage-Symbol. [uncertainty-specification.md](uncertainty-specification.md#statistics-display) beschrieb den alten Rechenweg.
- Geändert: alle Stylesheets außer `test.css`, `explore.html` (Pfadleiste, Überschriften, Landmarks, Dialog-Rollen, Jahresauswahl), `explore.js` (Kennzahlen, Beschreibungen der Ansichtsknöpfe, Themenliste, Kartenstil), `knowledge-path.js`, `research-paths.js` mit `datasetQuality()`, `utils.js` mit `prefersReducedMotion()`, `motionMs()`, `settleWithoutMotion()` statt `countIdentifiedPersons()`, `activity-view.js`, `comparison-view.js`, `mentions-view.js`, `network-view.js`, `wissenskorb.js`, `demo-tour.js`, Test in `test-aggregation.js`, zwei Prüfungen in `tests/browser/smoke.py`. [design.md](design.md), [architecture.md](architecture.md), [testing.md](testing.md), [plan.md](plan.md), [uncertainty-specification.md](uncertainty-specification.md) und die CONTEXT-MAPs.
- Belege: Commit `acd448b` (CSS) und der Commit dieses Eintrags. `tests/browser/smoke.py --axe` mit allen dreizehn Prüfungen bestanden, darin der Test-Runner ohne Fehlschlag und axe-core ohne Verstoß. Die zwei neuen Prüfungen scheitern gegen `acd448b`, die übrigen bestehen dort. Durchsicht der zwölf Ansichten bei 1440, 1024, 768 und 390px ohne horizontalen Überlauf, ohne Konsolenfehler und ohne Text unter 12px. Ruff ohne Befund für `smoke.py`.

### 2026-11-05 Entscheidung E8 umgesetzt, Kartenfarben nach design.md, Tabellen als Textalternative

- Anlass: Der Operator gab das Entscheidungsbündel „Werkzeuge“ frei. Für CorrespExplorer folgt E8 der Empfehlung, mit freigegeben sind die zwei offenen Punkte des UI-Umbaus, ein heller Kartenstil nach [design.md](design.md#karte) ohne neue externe Ressource und tabellarische Textalternativen der Grafiken.
- Befund: Der Abgleich der Stories hatte vier Kriterien offen gelassen (US-05, US-11, US-22, US-27). Positron zeigt Land und Wasser grau. Die Tabellen unter den Grafiken lösten bei geöffnetem Zustand den axe-Befund `scrollable-region-focusable` aus, weil ihr Scrollbereich nicht fokussierbar war. Die Code-Übersicht der Ansichten (`js/views/CONTEXT-MAP.md`) war in der vorigen Runde nicht nachgezogen worden.
- Entschieden: US-11 und US-22 umgesetzt, die offenen Kriterien von US-05 und US-27 gestrichen ([ADR-007](specification.md#adr-007-umfang-der-stories-nach-dem-abgleich-mit-dem-code)). Das Netzwerk startet im Modus Briefwechsel. Der JSON-Export liefert die vollständige Datenstruktur statt der flachen Zeilen. Die Kartenfarben kommen als Tokens `--color-map-land` und `--color-map-water` auf die geladenen Positron-Ebenen. Die Tabellen sind eingeklappt und stehen unter Timeline, Netzwerk, Erwähnungsfluss und Heatmap, die Karte verweist auf die Ortsliste.
- Korrigiert: Scrollbereich der Tabellen fokussierbar und benannt. `js/views/CONTEXT-MAP.md` nennt jetzt auch Jahresauswahl, reduzierte Bewegung und den Dialog des Erwähnungsflusses aus der vorigen Runde.
- Geändert: `network-view.js` mit `buildCorrespondenceNetwork()` und `NETWORK_BUILDERS`, `constants.js` (`minLetters`), `export.js` mit `datasetToJson()` statt `lettersToJson()`, `explore.js` (JSON-Export, `applyPaperBasemap()`), `view-support.js` mit `renderDataTable()`, `timeline-view.js`, `mentions-view.js`, `activity-view.js`, `explore.html`, `components.css`, `tokens.css`, Tests in `test-demo.js` und `test-research-paths.js`, eine Prüfung in `tests/browser/smoke.py`. [specification.md](specification.md), [plan.md](plan.md), [design.md](design.md), [architecture.md](architecture.md), [testing.md](testing.md) und die CONTEXT-MAPs.
- Belege: Commits dieses Eintrags. `tests/browser/smoke.py --axe` mit allen vierzehn Prüfungen bestanden, darin der Test-Runner ohne Fehlschlag. axe-core mit geöffneten Tabellen in Timeline, Netzwerk, Heatmap und Erwähnungsfluss bei 1440, 768 und 390px ohne Verstoß. Durchsicht der zwölf Ansichten bei 1440, 768 und 390px ohne Seitenüberlauf, Konsolenfehler oder Text unter 12px, Sichtprüfung der Karte mit beigem Land und hellblauem Wasser.

### 2026-11-05 Nachprüfung des UI-Umbaus: Überschriftentest, eine Zählung, Kleinpunkte

- Anlass: Ein unabhängiger Prüfer bewertete die Commits `acd448b` und `6304e5a` mit „gut“ und nannte Befunde, die die koordinierende Session in diese Runde gab.
- Befund: Die Prüfung der Überschriftenfolge im Smoke-Test filterte auf `.hidden`. In der Startansicht ist die ganze Sidebar verborgen, die Prüfung bestand deshalb auch gegen den alten Stand. `analyzeResearchQuestions()` bildete die Zusammenfassung des Datensatzes bei jeder Übersicht ein zweites Mal. Dazu kamen literale Dauern in Übergängen, eine Pfadleiste, deren Schritte bei 390px nicht sicher umbrachen, Schritt-Chips unter 24px Höhe, tote Reste (`components/navbar.html`, `.filter-group h4`, `config-modal-content`), Attribut `hidden` neben der Klasse `.hidden` und eine Jahresauswahl, deren Zahl „Briefe“ hieß, obwohl sie nur tagesgenaue zählt.
- Entschieden: Die Überschriftenprüfung läuft in der Briefansicht mit sichtbarer Sidebar über alle Überschriften in DOM-Reihenfolge außerhalb von `#load-error`: zuerst `h1`, keine Ebene übersprungen. Sichtbarkeit schaltet nur `.hidden` ([design.md](design.md#css-architektur)). `--color-border-control` bleibt, das ist entschieden (D9).
- Korrigiert: `analyzeResearchQuestions(letters, indices, summary)` nimmt die beim Laden gebildete Zusammenfassung, die Anteile kommen aus `datasetQuality()`. Alle Übergangsdauern stehen als Token. Die Schritte der Pfadleiste brechen bei 390px in eine eigene Zeile (`flex-basis: 100%`), die Chips sind mindestens 24px hoch. Die Jahresauswahl nennt „(N tagesgenau)“.
- Geändert: `research-paths.js`, `explore.js`, `activity-view.js`, `index.html`, `components.css`, `explore.css` und die übrigen Stylesheets mit Übergängen, `components/navbar.html` gelöscht, Test in `test-research-paths.js`, Überschriften- und Pfadprüfung in `tests/browser/smoke.py`. [architecture.md](architecture.md), [design.md](design.md), `css/CONTEXT-MAP.md`.
- Belege: Commit dieses Eintrags. `tests/browser/smoke.py --axe` mit allen vierzehn Prüfungen bestanden, darin axe-core mit aktivem Wissenspfad bei 390px ohne Verstoß und ohne Seitenüberlauf. Die neue Überschriftenprüfung meldet gegen `acd448b` „first heading is h4“ und besteht auf dem neuen Stand. Durchsicht der zwölf Ansichten bei 1440, 768 und 390px ohne Befund.

### 2026-11-10 Wissensbasis aus der ausgelieferten Seite genommen

- Anlass: Nach der Veröffentlichungsregel des Operators liefert eine Pages-Seite nur für Lesende bestimmte Inhalte aus, nie den Ordner `knowledge/`. Die öffentliche Seite lieferte die Wissensdokumente unter `/knowledge/` als von Jekyll gerenderte HTML-Seiten aus, dazu die Viewer-Seite `vault.html`.
- Entschieden: Die Wissensbasis liegt nach der Konvention unter `knowledge/` im Repository-Root, `vault.html` entfällt, die Navigation verlinkt `knowledge/INDEX.md` auf GitHub ([ADR-008](specification.md#adr-008-wissensbasis-nicht-auf-der-website)).
- Geändert: `docs/knowledge/` mit `git mv` nach `knowledge/`, `vault.html`, `js/vault.js`, `css/vault.css` und `vendor/marked/` gelöscht, Vault-Links in `index.html`, `about.html`, `explore.html`, `wissenskorb.html` und `test.html` auf GitHub umgestellt. `CLAUDE.md`, README, [INDEX.md](INDEX.md), [architecture.md](architecture.md), [project.md](project.md), [handoff.md](handoff.md), [uncertainty-specification.md](uncertainty-specification.md) und die CONTEXT-MAPs nachgezogen.
- Belege: Commit dieses Eintrags. Browser-Test-Runner und `tests/browser/smoke.py` auf dem neuen Stand, lokaler Abruf von `/knowledge/INDEX.md` und `/vault.html` mit 404.

### 2026-11-10 Kopfzeile in zwei Zeilen, Achse der Startseite, Sprachliste und Hinweis als Experiment

- Anlass: Der Operator legte drei Bildschirmfotos vor und nannte die Oberfläche nicht in Ordnung. Die Upload-Fläche der Startseite saß links neben der Achse von Logo und Einleitung, die Kopfzeile war abgeschnitten, und die Seitenleiste listete rund zwanzig Sprachen, viele ohne Treffer. Er verlangte außerdem einen eindeutigen Hinweis, dass das Werkzeug ein Experiment ist.
- Befund: `main.landing-main` hatte keine Regel und nahm die Breite seines breitesten Kinds, die schmaleren Teile standen an seinem linken Rand. Die Ansichtsleiste zeigte ihre Namen erst ab 1600 Pixel und teilte sich die eine Zeile mit Datensatztitel und vier Verweisen, sodass der Titel gekürzt wurde und bei 1920 Pixel der letzte Name aus der Leiste lief. Die Sprachliste zeigte jede Sprache des Datensatzes, auch wenn die übrigen Filter ihr keinen Brief ließen. Der Hinweis der Startseite nannte Promptotyping eine Context-Engineering-Arbeitstechnik und trug die Erklärung in einem Tooltip, der nur bei Hover erschien.
- Korrigiert: Die Kopfzeile der Arbeitsansicht hat ab 768 Pixel zwei Zeilen, oben Datensatztitel und Verweise, unten die zwölf Ansichten mit Icon und Namen. `--navbar-height` trägt die Höhe nur auf der Seite mit Ansichtsleiste, über `html:has(.view-switcher)`. Unter 1280 Pixel stehen die Namen enger, darunter scrollt die Leiste wie bisher. Die Teile der Startseite stehen auf einer Achse. Eine Sprache ohne Brief unter den übrigen Filtern verlässt die Liste, und nach den acht häufigsten Sprachen folgt die aufklappbare Gruppe weitere Sprachen, die ihre Zahl nennt. Der Verweis Vault heißt Wissensbasis.
- Geändert: `docs/css/style.css`, `docs/css/upload.css`, `docs/css/components.css`, `docs/css/shadows.css`, `docs/explore.html`, `docs/index.html`, `docs/js/explore.js`, `README.md`. Das Hinweisfeld der Startseite und der erste Absatz des README nennen das Werkzeug ein Experiment, sagen, was es zeigt, dass es kein fertiges oder betreutes Produkt ist, und verweisen auf die Issues. Die Regeln des entfallenen Tooltips sind entfernt.
- Belege: `test.html?test=true` meldete alle Tests bestanden. Bildschirmfotos von Startseite, Übersicht und Briefen mit dem Datensatz des Hugo Schuchardt Archivs bei 1280, 1440, 1920 und 360 Pixel zeigten kein seitliches Scrollen des Dokuments und keine abgeschnittene Kopfzeile. Bei eingegrenztem Zeitraum 1925 bis 1927 standen keine Sprachen mit null Treffern in der Liste. Nicht geprüft sind die übrigen neun Ansichten am Bildschirm, die Tour mit der höheren Kopfzeile und ein Lauf mit axe.
- Offen: Der Oberflächenplan zur Entlastung liegt dem Operator zur Entscheidung vor, siehe [plan](plan.md).

### 2026-11-14 Briefsätze, mehrere Dateien und Überlieferung: eine Iteration an den Briefen von Stefan Zweig Digital

- Anlass: Für die Fertigstellung des Aufsatzes zur Promptotyping-Methode sollte CorrespExplorer die Briefmetadaten von Stefan Zweig Digital gut laden und zeigen. Der Operator beauftragte am 2026-11-13 eine begrenzte Iteration und erweiterte sie am 2026-11-14 auf die Überarbeitung aller Ansichten, geprüft durch Agenten, die den Browser mit konkreten Aufgaben bedienen ([design.md](design.md#briefsätze-und-überlieferung-iteration-november-2026)). Ein erster Ladeversuch der schreibenden Session mit dem unveränderten Parser lag vor (Repository `promptotyping-paper`, Commit `ec8b860`).
- Befund: Die Edition veröffentlicht kein CMIF, sondern TEI je Konvolut mit einem `biblFull` je Brief. Der alte Parser nahm Poststempel als Absendeort, zeigte erschlossene Angaben als gesichert, verlor weitere Empfänger und Anschriften und vergab kollidierende IDs. Die Prüfer der ersten Runde fanden dazu, was der Ladeversuch nicht zeigte: Derselbe Brief ist in mehreren Dateien verzeichnet (2.135 Einträge, 1.633 Signaturen), 35 Briefe haben ein Jahr im falschen Jahrhundert, und in jeder Ansicht standen Markierungen am Normalfall und fehlten am Besonderen. GAMS liefert die Dateien ohne CORS-Freigabe, der Browser lädt sie also nicht von dort. Alles in [data.md](data.md#stefan-zweig-digital-tei-auf-briefebene-kein-cmif).
- Entschieden: Einträge gleicher Signatur sind ein Brief ([ADR-009](specification.md#adr-009-einträge-gleicher-signatur-sind-ein-brief)). Unplausible Jahre werden gekennzeichnet und nicht korrigiert ([ADR-010](specification.md#adr-010-unplausible-jahre-kennzeichnen-nicht-korrigieren)). Ein Ort ohne GeoNames-ID ist kein unsicherer Ort und bleibt unmarkiert. Die Daten der Edition werden nicht gebündelt, weil die Dateien keine Lizenz nennen, sie werden lokal oder über eine Dateiliste geladen. Jede Regel hängt an Eigenschaften der Daten, der Code nennt keine Edition.
- Korrigiert: `letter_count` und die große Zahl der Korrespondentenliste zählen Briefe und nicht Rollen, sodass Übersicht, Liste und Netzwerk für dieselbe Person dieselbe Zahl nennen. Der Anteil „auf den Tag datiert“ lässt unplausible Jahre aus. Eine Suche der Briefliste wirkt nach einem Sprung aus einer anderen Ansicht nicht mehr unsichtbar weiter. Die Monatszeile der Heatmap und das Ortsdetail neben einer langen Liste standen nach dem ersten Umbau falsch und sind nach der zweiten Prüfrunde berichtigt.
- Geändert: `cmif-parser.js` (Briefsätze, `parseCMIFFiles()`, `mergeRecords()`, `flagImplausibleYears()`), `utils.js`, `constants.js` (`LETTER_FEATURES`), `state-manager.js`, `formatters.js`, `upload.js`, `explore.js`, `export.js`, `research-paths.js`, alle Ansichtsmodule außer Themen und Erwähnungen, `wissenskorb.js`, `explore.html`, `index.html`, `about.html`, die Stylesheets, Testdateien `test-letter-records.xml` und `test-letter-records-b.xml`, Tests in vier Suites, `verification/check-corpus.mjs` und `verification/serve_local_corpus.py`. Wissensbasis: [data.md](data.md), [specification.md](specification.md), [uncertainty-specification.md](uncertainty-specification.md), [architecture.md](architecture.md), [design.md](design.md), [testing.md](testing.md), [plan.md](plan.md), [INDEX.md](INDEX.md), die CONTEXT-MAPs, README.
- Belege: Commits `bf0a9e2`, `58b44a9` und der Commit dieses Eintrags. `verification/check-corpus.mjs` über die 303 Dateien des SZD-Repositorys (Commit `74e08d03`): alle Prüfungen bestanden, 2.135 Einträge, 1.637 Briefe, Zeitraum 1901 bis 1947. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen bestanden. Zwei Runden Aufgabenprüfung durch Browser-Agenten ([testing.md](testing.md#aufgabenprüfung-durch-browser-agenten)): Die zweite Runde nannte die Befunde zu Datierung, Zusammenführung, Trefferzahl, Karte, Markierung der Orte, Lesbarkeit des Netzwerks und Export behoben oder teilweise behoben. Nicht behoben und offen in [plan.md](plan.md#offen-aus-der-iteration-vom-november-2026). Die Dichtemessung des ersten Bildschirms liegt bei 1280 Pixel in jeder gemessenen Ansicht weiter über mindestens einem Grenzwert. Nicht geprüft: 200 Prozent Zoom, axe-core auf dem neuen Stand, die Ansichten Themen und Erwähnungen mit Briefsätzen.
- Wer was tat: Den Ladeversuch und die Zählungen davor erzeugte die schreibende Session des Aufsatzes. Diese Session prüfte sie an den Dateien, schrieb Parser, Datenmodell, Briefliste, Übersicht und Korrespondenten und die Wissensbasis, mit Claude Opus 5.5 für Prüfung und Plan und Claude Fable 5.2 für die Umsetzung, beide in Claude Code. Zwei Agenten (Claude Opus 5.5) bauten die übrigen Ansichten, fünf weitere prüften im Browser. Die Session prüfte die Datenbefunde der Prüfer an den Quelldateien nach. Bestätigt hat der Operator den Plan und die Erweiterung. Seine Beurteilung am laufenden Explorer und jede fachliche Abnahme stehen aus.
- Offen: Kein Push, die öffentliche Seite ist unverändert. Die Rückmeldung an die Edition zu den Datenbefunden liegt beim Operator.

### 2026-11-14 Refactoring und Kuration nach der Iteration an Briefsätzen

- Anlass: Auftrag des Operators nach der Iteration vom selben Tag, „alles refactoren und kuratieren“.
- Befund: `explore.js` enthielt neben Laden, Filtern und URL-Zustand noch vier Ansichten und beide Dialoge. `explore.css` enthielt Regeln der aufgeklappten Briefzeile, die der Dialog ersetzt hat. Die Ansichtsmodule riefen einen Logger auf, dessen Methoden nichts taten. [design.md](design.md) bestand aus einer nummerierten älteren und einer neueren Schicht, die sich widersprachen und Werte aus `tokens.css` wiederholten, [testing.md](testing.md) zur Hälfte aus allgemeinen Abschnitten ohne Projektbezug. Im Brief-Dialog schloss die Zeile der Sprache den Rahmen des Dialogs für jeden Brief mit nur einem Eintrag zu früh.
- Entschieden: Jede Ansicht liegt in einem eigenen Modul unter `docs/js/views/`, `explore.js` orchestriert. Geteilte Bausteine der Dialoge und der Stern des Korbs stehen in `view-support.js`. Der doppelt geführte Filterzustand in `explore.js` und state-manager bleibt und steht als offener Punkt in [plan.md](plan.md#offen-aus-der-iteration-vom-november-2026), weil sein Umbau Verhalten ändern würde.
- Korrigiert: Die Sprache steht im Brief-Dialog unter den Grunddaten, der Rahmen schließt richtig. Die Zeitleiste setzt den Überlieferungsfilter über `showLettersWithFeature()` statt über die Checkboxen der Seitenleiste. Die Karte übernimmt eine Filteränderung auch, während Kacheln laden. Die zweite Story mit der Nummer US-37 heißt US-38, die folgende US-39. [design.md](design.md) nennt nach Abgleich mit dem Code unter anderem die Schrift der Überschriften, die Standardfarbe der Kartenpunkte und die Beschriftung im Netzwerk richtig.
- Geändert: Neue Module `overview-view.js`, `map-view.js`, `persons-view.js`, `letters-view.js`, erweitertes `view-support.js`, gekürztes `explore.js`. Entfernt: tote CSS-Regeln, vier doppelte Selektoren, der Logger, Exporte, die nur das eigene Modul nutzt. [design.md](design.md) und [testing.md](testing.md) neu gegliedert und gekürzt, [plan.md](plan.md) auf Offenes reduziert und nach Daten, Bedienung und Code geordnet, [architecture.md](architecture.md) und die CONTEXT-MAPs nachgezogen, die Abschnitte „November 2026“ der CONTEXT-MAPs in die Modulbeschreibungen eingearbeitet.
- Belege: Commit `1c99a8b` und der Commit dieses Eintrags. Vergleich des gerenderten Zustands vor und nach dem Umbau über Playwright: Text, Geometrie und berechnete Stile jedes Elements in den zwölf Ansichten des HSA, neun Ansichten und vier Zuständen der Briefe von Stefan Zweig Digital, beiden Dialogen, Start-, Projekt- und Korbseite, je bei 1280 und 360 Pixel. Zwei Läufe des alten Stands stimmten überein, der neue Stand weicht allein im Brief-Dialog des HSA ab, wie beabsichtigt. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen, `verification/check-corpus.mjs` über den Bestand von Stefan Zweig Digital (Commit `74e08d03`) bestanden. Der Vergleich erfasst keine Zustände unter Mauszeiger oder Fokus und keine Karten- und Canvas-Inhalte. Die Vergleichsskripte lagen im Arbeitsordner der Session und sind nicht Teil des Repositorys.
- Wer was tat: Diese Session (Claude Fable 5.2 in Claude Code) baute Code, CSS, Plan, Architektur und CONTEXT-MAPs um. Ein Agent (Claude Opus 5.5) kuratierte [design.md](design.md) und [testing.md](testing.md) gegen den Code, die Session prüfte den Erhalt der wörtlichen Anforderungen des Operators und zog die geänderten Anker nach. Der Operator gab den Auftrag, eine Abnahme steht aus.
- Offen: Vom Agenten gemeldet und nicht behoben: `style.display` in `mentions-view.js`, `network-view.js` und `places-view.js` gegen die Regel, Sichtbarkeit nur über `.hidden` zu schalten. Die Legende der Zeitleiste zeigt ohne Sprachdaten weiter „Keine Sprachdaten im Korpus“. `wissenskorb.css` und `test-runner.js` setzen einzelne Werte ohne Token. `docs/assets/logo.jpg` und `docs/favicon.svg` bindet keine Seite ein, ob sie bleiben, entscheidet der Operator.

### 2026-11-14 handoff.md im Journal aufgelöst

- Anlass: Entscheidung des Operators vom 2026-11-14, dass ein Promptotyping-Repository kein `knowledge/handoff.md` mehr führt und das Journal mit dem Offenen beginnt.
- Befund: `knowledge/handoff.md` führte keinen offenen Punkt. Das Offene stand in [plan.md](plan.md) und im Feld „Offen“ des Refactoring-Eintrags vom selben Tag.
- Geändert: `knowledge/handoff.md` entfernt. Das Journal beginnt mit `## Open`, das auf [plan.md](plan.md) verweist und die offenen Punkte des Refactoring-Eintrags samt ausstehender Abnahme aufnimmt. `CLAUDE.md` und [INDEX.md](INDEX.md) lesen beim Sessionstart den Anfang des Journals, die Zeile des Handoffs in Register und Ablagezonen und der Eintrag in `related:` von [plan.md](plan.md) sind entfernt. Nichts wurde fallen gelassen.
- Belege: der Commit dieses Eintrags.

### 2026-11-14 Farbrollen, Sprachpalette und Listen als Zeilen

- Anlass: Der Operator fragte nach der Kuration, was sich an Gestaltung und Farben verbessern ließe, ließ die Vorschläge gegen das Hauswissen und die Forschungsliteratur prüfen und gab dann den Auftrag, die ganze Seite auf die nächste Stufe zu bringen.
- Befund: Rostrot stand zugleich an Knöpfen, Links, Symbolen, Kennzahlen, Überschriften und Datenmarken. Die Zeitleiste gab der häufigsten Sprache eine kräftige Farbe und allen anderen Pastelltöne, ab der achten Sprache dasselbe Grau. Briefe, Korrespondenten, Orte und Themen standen als gefüllte Kacheln mit Rahmen, die Forschungspfade als Kacheln in einer Kachel. Mehrere ungenutzte Farbtokens und drei gleichwertige Aliasnamen standen in `tokens.css`. Der Abgleich mit dem Hauswissen zeigte, dass die Kacheln eine dort schon geltende Regel verletzten und dass mein erster Vorschlag, die Sprachfarben aus der Logofarbe abzuleiten, der Literatur widerspricht.
- Entschieden: Rostrot ist die Interaktionsfarbe, Tintenblau (`--color-data`) die Farbe einzelner Datenreihen. Die sechs häufigsten Sprachen eines Datensatzes erhalten Farben der Okabe-Ito-Reihe, alle übrigen ein gemeinsames Grau. Listen sind Zeilen mit Haarlinie. Begründungen und Quellen stehen in [design.md](design.md#farben) und [design.md](design.md#sprachfarben). Die Grundpalette aus dem Logo (Papier, Tinte, Rostrot, Serifenüberschriften) bleibt unberührt. Das Hauswissen führt genau diese Kombination als Standardkleid des Genres, ob sie die Erscheinung des Projekts bleiben soll, ist eine Entscheidung des Operators.
- Korrigiert, aus zwei unabhängigen Durchsichten am laufenden Werkzeug: Der Info-Knopf tat bei Personen ohne Normdatensatz nichts. Der Stern der Briefzeile folgte dem Stern im Dialog nicht. Die Suche in Briefen und Korrespondenten fand „Müller“ unter „Muller“ nicht. Ein Suchrest in der Briefliste verengte still, was ein Klick in der Zeitleiste versprach. Der Fokus ging nach einem Wechsel aus der Übersicht und aus der Korrespondentenliste verloren und war auf dem aktiven Reiter unsichtbar. Der Balken ohne Jahr stand bei schmaler Breite in einem anderen Maßstab als die Jahresbalken und ohne Sprachdaten in der Farbe des Sprachrests. Die Schiene der Balken in Themen und Orten war dunkler als ihre Füllung. Das Kartenpopup nannte Sprachen als Code. Links im Fließtext waren nicht unterstrichen.
- Geändert: `tokens.css` (Rollen `--color-link`, `--color-data`, `--color-role-organization`, Skala der Heatmap, entfernte Tokens und Aliasnamen), alle Stylesheets unter `docs/css/`, `constants.js` (`LANGUAGE_PALETTE`, `isRestLanguage()`), `utils.js` (`foldText()`), `view-support.js` (`focusViewHeading()`), die Ansichten Zeitleiste, Karte, Korrespondenten, Briefe, Übersicht, Netzwerk und Erwähnungsfluss, `explore.js`, `explore.html`.
- Belege: der Commit dieses Eintrags und der Code-Commit davor. Bildschirmfotos aller Ansichten beider Datensätze bei 1280 und 360 Pixel vor und nach dem Umbau, mit einer Zählung der Rahmen, Flächen, Textstile und Bedienelemente im ersten Bildschirm. In den Listenansichten sank die Zahl der Rahmen und Flächen, in der Übersicht die Schachtelungstiefe von drei auf zwei, kein Dokument scrollt horizontal. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Die Kontrastwerte sind nach der WCAG-Formel nachgerechnet. Die Korrekturen aus den Durchsichten sind am Bild der Zeitleiste, der Karte und der Themenliste gesehen, die Fokus- und Suchkorrekturen nur über die Tests und nicht erneut durch eine Durchsicht geprüft. Die Skripte lagen im Arbeitsordner der Session.
- Wer was tat: Diese Session (Claude Fable 5.2 in Claude Code) baute um. Ein Agent (Claude Opus 5.5) las die Forschungsliteratur im Volltext, ein Agent (Claude Sonnet 5.5) inventarisierte das Hauswissen, zwei Agenten (Claude Opus 5.5) prüften den gerenderten Stand unabhängig, einer Farbe und Datenkodierung bei 1280 Pixel, einer die Bedienung bei 360 und 1280 Pixel mit Zeiger und Tastatur. Der Operator gab den Auftrag, seine Abnahme steht aus.
- Offen: Die nicht behobenen Befunde der beiden Durchsichten stehen in [plan.md](plan.md#offen-aus-den-durchsichten-vom-2026-11-14).

### 2026-11-14 Offene Punkte aus plan.md abgearbeitet, Palette bestätigt

- Anlass: Der Operator entschied, dass die Grundpalette aus dem Logo bleibt, und gab den Auftrag, die offenen Punkte aus [plan.md](plan.md) zu beheben.
- Entschieden: Die Palette aus Papier, Tinte und Rostrot ist die Erscheinung des Projekts (Operator). Eine Zeile führt ein Ziel und den Stern, der Link zur Quelle und der Weg zu correspSearch stehen im Dialog. Die Legende der Zeitleiste ist der Tastaturweg zum Sprachfilter. Auf schmalem Bildschirm nennt jede Ansicht den aktiven Filter selbst, weil die Seitenleiste dort eingeklappt ist.
- Korrigiert: Die Sprachen der Legende sind Schalter. Der Balken ohne Jahr zeigt eine entfernbare Filtermarke. Der Stern der Korrespondentenliste ist derselbe Schalter wie in der Briefliste. Das Kartenpopup schließt mit Escape. Nach dem Start eines Forschungspfads und nach „Alle Pfade anzeigen“ bleibt der Fokus im Inhalt. Die Forschungspfade zählen eine Person je Brief einmal, damit stimmen Pfad und Korrespondentenliste überein. Chronik und Vergleich stehen ohne gefüllte Kacheln, ihre Moduswahl sieht gleich aus, „Zum Korb“ und correspSearch sind in beiden Dialogen Nebenknöpfe. Themen stehen im Netzwerk in einer eigenen Datenfarbe. Die CSV-Spalte `date_certainty` bleibt leer, wo die Quelle nichts nennt. Ein Ort ohne Koordinaten sagt das in Worten. Die Startseite führt den Link „Tests“ nicht mehr, alle Seiten nennen die Wissensbasis gleich.
- Belege: der Commit dieses Eintrags und der Code-Commit davor. Eine Prüfung im Browser stellte die Bedienpunkte einzeln nach, jede mit vorher festgelegtem Ergebnis, und bestand alle (Legende mit Tastatur, Filtermarke, Stern, Dialog ohne Normdatensatz, Fokus, Suche ohne Diakritika, leerer Zustand, Zeile ohne Quellenlink, Filterhinweis bei 360 Pixel, gleiche Zahl in beiden Datensätzen). `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Chronik, Vergleich, Orte, Brief-Dialog, Erwähnungsfluss und die Briefliste bei 360 Pixel sind am Bild gesehen. Eine zweite unabhängige Durchsicht des neuen Stands hat nicht stattgefunden.
- Wer was tat: Diese Session (Claude Fable 5.2 in Claude Code) baute und prüfte. Der Operator gab Auftrag und Palettenentscheidung, seine Abnahme steht aus.
- Offen: Was bleibt, führt [plan.md](plan.md#offen-aus-den-durchsichten-vom-2026-11-14), darunter drei Punkte, die eine Entscheidung des Operators brauchen.

### 2026-11-14 Übersicht ohne Einstiegskacheln, Forschungspfade als kurze Zeilen

- Anlass: Der Operator stimmte drei Empfehlungen aus [plan.md](plan.md) zu und gab den Auftrag zur Umsetzung.
- Entschieden (Operator): Die sechs Einstiegskacheln der Übersicht entfallen, weil die Ansichtsleiste in dieselben Ansichten führt. Ein Forschungspfad zeigt in der Übersicht Frage, Beschreibung und Startknopf, die Schritte stehen in der Leiste des gestarteten Pfads. Der Dialog eines Briefs bleibt vollständig und wiederholt die Angaben der Zeile.
- Geändert: `explore.html`, `views/overview-view.js`, `research-paths.js` und `explore.css` ohne Kacheln, Vorschau und Schrittknöpfe. Die Vorschau der häufigsten Einträge ist auch aus den Daten der Pfade entfernt, weil nichts sie mehr zeigt. Zwei Tests in `test-research-paths.js` prüften die Vorschau und prüfen jetzt dieselben Zählungen an `summarizeCorpus()`. [specification.md](specification.md#us-27-datensatz-übersicht-als-einstieg), [design.md](design.md#forschungspfade) und [architecture.md](architecture.md) sind nachgezogen.
- Belege: der Commit dieses Eintrags. Im ersten Bildschirm der Übersicht bei 1280 Pixel sank die Zahl der Rahmen und Flächen gegenüber dem Stand vor dem Tag auf die Hälfte, die Schachtelungstiefe von drei auf zwei. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen, die Übersicht am Bild gesehen.
- Wer was tat: Diese Session (Claude Fable 5.2 in Claude Code) baute und prüfte. Der Operator entschied, seine Abnahme am Bildschirm steht aus.

### 2026-11-14 Gliederung nach Gegenstand: fünf Ansichten, Seitenleiste und Köpfe entlastet

- Anlass: Der Operator sah den Stand nach dem Farbumbau am Bildschirm durch und beanstandete zwei Kopfebenen, zu viele Strukturen und Ebenen in Start, Karte und Seitenleiste, die ungenutzte Fläche und die Zahl der Ansichten. Seine Sätze stehen wörtlich in [design.md](design.md#gliederung-nach-gegenstand-stufe-vom-2026-11-14). Er schlug vor, die nächste Stufe mit der ganzen Rückmeldung zu bauen und danach wieder am Bildschirm zu urteilen.
- Befund: Die zwölf Ansichten waren nach Darstellungstechnik benannt (Karte, Netzwerk, Heatmap), mehrere zeigten denselben Gegenstand. Kopf und Seitenleiste beschrifteten, was ihre Bedienelemente selbst sagen. Farbumbau, Zeilen und die zwei unabhängigen Durchsichten desselben Tages hatten die Kodierung verbessert und die Gliederung nicht berührt. Die Zählung im ersten Bildschirm hatte nur den Inhaltsbereich der Ansicht erfasst.
- Entschieden: Die Kopfzeile führt Start, Briefe, Personen, Orte, Zeit und Themen, jede Ansicht schaltet ihre Darstellungen im eigenen Kopf um (Operator stimmte der Gliederung und dem Vorgehen zu). Die Forschungspfade bleiben ein eigener Teil der Startansicht, der Vergleich steht in dieser Stufe als Darstellung unter Personen. Beides hatte die bauende Session als Annahme genannt.
- Geändert: `explore.html` (Kopfzeile, Umschaltung `#view-variants`, Seitenleiste ohne sichtbare Überschriften, Startansicht mit `#overview-chart`), `explore.js` (`VIEW_GROUPS`, `syncViewVariants()`, `updateViewTitle()`, Farbfelder der Sprachen), `views/overview-view.js` (`renderOverviewChart()`), `style.css`, `components.css`, `explore.css`, `tokens.css` (schmalere Seitenleiste), `demo-tour.js`. `tests/browser/smoke.py` erreicht eine Darstellung über ihren Gegenstand und prüft, dass die Seitenleiste keine Themen mehr listet.
- Belege: der Commit dieses Eintrags. Bildschirmfotos aller Darstellungen beider Datensätze bei 1280 und 360 Pixel vor und nach der Stufe, mit einer Zählung über den ganzen ersten Bildschirm. Im ersten Bildschirm der Startansicht des HSA bei 1280 Pixel sanken Rahmen und Flächen von elf auf fünf und die Schachtelung von zwei auf eine Ebene, in Karte und Briefliste die Rahmen und Flächen von zehn auf sechs und von dreizehn auf sieben. Die Zahl der Überschriften zeigt die Zählung nicht richtig, weil sie auch die für Screenreader erhaltenen, unsichtbaren Überschriften mitzählt. Kein Dokument scrollt horizontal, bei 360 Pixel sind alle Reiter beschriftet. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Start, Karte, Briefe, Personen und Zeit sind am Bild gesehen, die Zweig-Briefe an der Startansicht. Eine unabhängige Durchsicht hat nicht stattgefunden.
- Wer was tat: Der Operator gab Rückmeldung, Richtung und Auftrag. Diese Session (Claude Fable 5.2 in Claude Code) schlug die Gliederung vor, baute und prüfte. Die Abnahme der Stufe am Bildschirm steht aus.
- Offen: Was diese Stufe bewusst noch nicht umzieht, führt [plan.md](plan.md#offen-nach-der-stufe-vom-2026-11-14).

### 2026-11-14 Nacharbeit zur Gliederung nach Gegenstand

- Anlass: Auftrag des Operators, die offenen Punkte der Stufe fertigzustellen.
- Geändert: „Vergleichen“ ist eine Handlung bei Personen und Orten und keine vierte Darstellung der Personen, der Vergleich öffnet mit der passenden Wahl. Die ausgeblendete Themenliste der Seitenleiste ist aus Markup, `explore.js`, `dom-cache.js` und `style.css` entfernt. Titel, eigene Bedienelemente und Umschaltung einer Ansicht stehen in einer Zeile. Korb, Export und About haben keinen Rahmen mehr. Der Abschnitt des Wissenskorbs erscheint in der Seitenleiste erst mit einem Eintrag. Die Startansicht führt keinen sichtbaren Titel, der Name des Datensatzes steht nur noch in der Kopfzeile. Der Smoke-Test prüft die Themenliste nicht mehr.
- Belege: der Commit dieses Eintrags. Die Zählung des ersten Bildschirms unterscheidet jetzt sichtbare von unsichtbaren Überschriften: Jede Darstellung zeigt höchstens eine sichtbare Überschrift, die Briefliste keine. Vor der Stufe waren es mit Seitenleiste sechs je Ansicht mit Seitenleiste. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen, kein Dokument scrollt horizontal. Chronik, Vergleich und Personenliste sind am Bild gesehen.
- Wer was tat: Diese Session (Claude Fable 5.2 in Claude Code) baute und prüfte. Der Operator gab den Auftrag, seine Abnahme der Stufe steht aus.
- Offen: [plan.md](plan.md#offen-nach-der-stufe-vom-2026-11-14).

### 2026-11-14 Zwei Durchsichten der neuen Gliederung und ihre Korrekturen

- Anlass: Auftrag des Operators, die vier Restpunkte der Stufe zu erledigen und danach alles mit Agenten zu prüfen.
- Geändert vor den Durchsichten: Der Vergleich öffnet auch aus der Zeit und vergleicht dann Zeiträume, seine eigene Moduswahl ist nicht mehr sichtbar. Ein Jahr der Startgrafik zeigt seine Briefe. Der Kopf der Chronik passt in eine Zeile. Die Links der Startseite stehen ohne Kasten.
- Befund der Durchsichten: Eine prüfte alle Darstellungen beider Datensätze gegen die wörtlichen Sätze des Operators und mit dem Dichtecheck des Hauses, die andere bediente die Navigation mit Zeiger und Tastatur. Am schwersten wogen dieselbe Zahl in Seitenleiste und Titel, eine Umschaltung, die beim Wechseln ihren Platz verließ und den Fokus verlor, die geschlossene Seitenleiste in der Tab-Folge bei schmaler Breite, Titel mit Zahlen, die die Darstellung nicht zeigt, und eine Demo-Tour, die auf die alte Navigation zeigte.
- Korrigiert: Die Kennzahlen der Seitenleiste sind ausgeblendet, die Titelzeile nennt die Zahl. Die Karte zählt die Orte, die sie zeichnet, der Vergleich nennt, was er vergleicht, Netzwerk und Erwähnungen führen keinen sichtbaren Titel neben ihrer eigenen Zahlzeile. Die Umschaltung hält ihre rechte Kante, behält den Fokus und bricht bei 360 Pixel um. Die geschlossene Seitenleiste verlässt dort die Tab-Folge. „Filter aufheben“ und die Marken der Datenlage geben den Fokus an die Ansicht. Ein Jahr der Startgrafik hebt bestehende Filter auf, weil die Grafik den ganzen Bestand zeigt. Erwähnungen nennen den aktiven Filter. Zahlen haben überall den Tausenderpunkt. Zwischentitel in Details und Dialogen stehen nicht mehr in Versalien, der Kreis mit Initialen ist aus dem Personen-Dialog entfernt, die Auswahllisten zeigen kein sichtbares Etikett. Neben der Seitenleiste zeigt die Kartenlegende nur noch einen Satz, die Sprachliste ist ihre Legende. Die Demo-Tour zeigt auf die neuen Reiter, die Projektseite spricht von Darstellungen in sechs Ansichten.
- Belege: der Commit dieses Eintrags und der Code-Commit davor. Elf Nachprüfungen im Browser mit vorher festgelegtem Ergebnis bestanden (Fokus und Kante der Umschaltung, Kartentitel, Jahr aus der Startansicht, Fokus nach „Filter aufheben“, Seitenleiste und Umschaltung bei 360 Pixel, Kopf der Chronik). `test.html?test=true` ohne Fehlschlag. `tests/browser/smoke.py` bestand nach der Anpassung an die Zahlzeile der Briefliste dreimal in Folge mit allen dreizehn Prüfungen, ein Lauf davor meldete zwölf von dreizehn, die betroffene Prüfung habe ich nicht festgehalten. Ortsliste mit Detail bei 1280 und Personenliste bei 360 Pixel sind am Bild gesehen. Die Korrekturen selbst hat keine weitere Durchsicht geprüft.
- Wer was tat: Zwei Agenten (Claude Opus 5.5) prüften unabhängig und ohne Kenntnis der Einschätzung der bauenden Session. Die zweite Durchsicht arbeitete ohne Bildschirmfotos, ihre Befunde stammen aus Messungen im DOM und aus dem Code. Diese Session (Claude Fable 5.2 in Claude Code) baute und korrigierte. Der Operator gab den Auftrag, seine Abnahme der Stufe steht aus.
- Offen: [plan.md](plan.md#offen-nach-der-stufe-vom-2026-11-14).

### 2026-11-14 Startseite auf einem Bildschirm, lokales Beispiel, Karte und Sprachliste

- Anlass: Der Operator wünschte eine Startseite, auf der alles sichtbar ist, den Bestand von Stefan Zweig Digital als Beispiel neben dem Tutorial und die Umsetzung weiterer Befunde. Während der Arbeit kam Rückmeldung zu Karte und Sprachliste. Seine Sätze stehen wörtlich in [design.md](design.md#gliederung-nach-gegenstand-stufe-vom-2026-11-14).
- Entschieden (bauende Session, umkehrbar): Der Zweig-Bestand erscheint als Beispiel nur, wo er lokal eingebunden ist. Der ursprüngliche Auftrag schloss aus, die Daten ins Repository zu legen oder auszuliefern, und der Operator hat das nicht aufgehoben. Das Tutorial bleibt.
- Geändert: `index.html`, `upload.css` und `upload.js` für die Startseite in zwei Spalten mit den Beispielen als Zeilen. Die Schritte der Forschungspfade heißen wie die Umschaltung. Themen stehen neben ihrem Detail. Der Hinweis auf Orte ohne Koordinaten ist eine Zeile. Der Balken ohne Datum heißt nicht mehr „k.A.“. Ein Cluster der Karte zählt Briefe. Die Sprachliste klappt nach den Sprachen mit eigener Farbe.
- Belege: der Commit dieses Eintrags. Die Startseite misst bei 1280 und bei 1680 Pixel Breite genau die Höhe des Bildschirms und scrollt bei 360 Pixel nur senkrecht. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Startseite und Karte sind am Bild gesehen. Themenansicht, Ortshinweis und Pfadnamen sind nur über die Tests geprüft.
- Wer was tat: Der Operator gab Rückmeldung und Auftrag. Diese Session (Claude Fable 5.2 in Claude Code) baute und prüfte. Die Abnahme am Bildschirm steht aus.
- Offen: Die Frage des Operators, warum die Seitenleiste nur Sprachen als Kategorie anbietet, führt [plan.md](plan.md#offen-nach-der-stufe-vom-2026-11-14) als Richtungsfrage. Das Tutorial ist noch nicht neu ausgearbeitet.

### 2026-11-14 Datenprüfung am Bestand von Stefan Zweig Digital, Parserkorrekturen und Arbeitsfläche

- Anlass: Der Operator sah den Bestand von Stefan Zweig Digital im Werkzeug durch, wünschte eine saubere Prüfung von Daten, Führung, Gestaltung und Funktion und beanstandete Startansicht und Listen. Er erwartete Visualisierungen, die die Daten aggregieren und in die Teilansichten führen, statt Katalogansichten. Seine Sätze stehen wörtlich in [design.md](design.md#gliederung-nach-gegenstand-stufe-vom-2026-11-14). Er entschied die Reihenfolge: zuerst die Parserfehler, dann die Arbeitsfläche.
- Befund der Datenprüfung: Ein Agent zählte die Quelldateien mit einem eigenen Skript nach, ohne den Parser des Werkzeugs, und verglich Stichproben von Brief-Dialogen Feld für Feld mit der Quelle. Kein Eintrag ging verloren oder wurde doppelt gezählt, Ort, Stempel, Anschrift, Signatur und Datum stimmten für alle Briefe. Falsch waren: Bei Absendern aus Person und Organisation zeigte das Werkzeug nur die Person und machte so in einzelnen Fällen den Empfänger zum Absender. Beim Zusammenführen mehrerer Einträge übernahm ein Brief die Empfängerliste eines anderen Eintrags, obwohl der Dialog das Gegenteil behauptete. Der Wortlaut einer Adresse wurde zum Absendeort. Ein ganzes Datum galt als erschlossen, sobald irgendein Datumselement so markiert war. Die Sprache des Datensatzes (`textLang`) wurde nicht gelesen. Die Korpusprüfung des Projekts deckte nichts davon ab.
- Befund an der Quelle, vom Werkzeug nicht zu beheben: Mehrere Personen haben in den Dateien die Normdatennummer einer anderen Person und zählen deshalb unter deren Namen. Namensformen wechseln zwischen „Nachname, Vorname“ und der umgekehrten Folge. Ein Brief steht doppelt, weil einer seiner Einträge ein Jahr im falschen Jahrhundert nennt. Die bauende Session hat die erste dieser Aussagen an einer Datei nachgesehen.
- Korrigiert im Parser: Alle Absender der Quelle bleiben erhalten (`senders`), und wer zugleich Empfänger ist, steht hinter den übrigen Absendern zurück. Empfänger werden nur ergänzt, wo der führende Eintrag keinen nennt. Ein reiner Ortswortlaut ist kein Ort und bleibt als Text (`placeText`). Klammern folgen dem Datumselement, dessen Wert gezeigt wird. Der Wortlaut eines Datums bleibt erhalten und steht im Dialog, wo das Jahr unplausibel ist. Die Sprache wird aus `textLang` gelesen. Der Dialog sagt wahrheitsgemäß, dass fehlende Angaben aus anderen Einträgen ergänzt sind.
- Gebaut: Die Startansicht als Arbeitsfläche aus Grafiken, die einander filtern, mit den Metadaten des Bestands in einer Spalte ([design.md](design.md#gliederung-nach-gegenstand-stufe-vom-2026-11-14)).
- Belege: der Commit dieses Eintrags und der Parser-Commit davor. Neuer Test zu Mitabsendern, Ortswortlaut, Datum und Sprache an einer eigenen Testdatei. `verification/check-corpus.mjs` mit vier neuen Prüfungen bestanden, nachdem zwei alte Prüfungen die korrigierten Regeln übernommen haben. Am geladenen Bestand gezählt: Briefe mit sich selbst als Absender und Empfänger sanken von achtzehn auf zwei, die zwölf Scheinorte aus Adresswortlauten sind entfallen, der Bestand hat Sprachen. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Acht Bedienprüfungen der Arbeitsfläche im Browser bestanden (Person, Zeitraum, Sprache, Aufheben, gleiche Zahl in der Briefliste), eine neunte schlug fehl, weil ihre Erwartung falsch war, nicht das Werkzeug. Die Arbeitsfläche ist für beide Bestände bei 1280 Pixel am Bild gesehen.
- Wer was tat: Drei Agenten (Claude Opus 5.5) prüften unabhängig Daten, Führung und Gestaltung, der Bericht zur Führung stand beim Schreiben dieses Eintrags noch aus. Diese Session (Claude Fable 5.2 in Claude Code) korrigierte den Parser und baute die Arbeitsfläche. Der Operator gab Rückmeldung, Richtung und Reihenfolge, seine Abnahme steht aus.
- Offen: [plan.md](plan.md#offen-nach-der-datenprüfung-und-der-arbeitsfläche).

### 2026-11-14 Rückmeldung zur Arbeitsfläche: gestapelte Jahre, Seitenleiste, keine Forschungspfade, Menüs

- Anlass: Der Operator klickte die Arbeitsfläche am Bestand von Stefan Zweig Digital durch. Seine Sätze stehen wörtlich in [design.md](design.md#gliederung-nach-gegenstand-stufe-vom-2026-11-14).
- Entschieden (Operator): Die Forschungspfade verlassen die Oberfläche, ihre Fragen sollen in den Ansichten bearbeitbar sein. Die Startansicht wird über die Seitenleiste gefiltert. Die Unteransichten sind oben in der Kopfzeile zu finden.
- Geändert: Die Zeitleiste der Arbeitsfläche stapelt nach Sprache, Rangfolgen stehen in neutralem Grau. Die Seitenleiste steht auf der Startansicht mit der Beschreibung des Bestands über den Filtern. Die Forschungspfade und ihr Tourschritt sind aus Markup und Übersicht entfernt, eine gespeicherte Pfadleiste kehrt nicht zurück. Die Arbeitsfläche hat ein Feld Themen. Reiter mit mehreren Darstellungen haben ein Menü. Der Smoke-Test prüft die Pfadleiste nicht mehr.
- Nicht geändert, mit Grund: Eine Karte für den Bestand von Stefan Zweig Digital. Die Quelle nennt für keinen Ort eine Kennung oder Koordinaten. Die mitgelieferte Koordinatentabelle stammt aus einem anderen Bestand und würde über den Namen nur gut ein Viertel der Orte treffen, die häufigen Orte in Amerika nicht. Eine solche Karte zeigte ein schiefes Bild. Im Bestand des Hugo Schuchardt Archivs steht die Karte unter Orte.
- Belege: der Commit dieses Eintrags. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Sieben Browserprüfungen zu Menü, Seitenleiste, Themenfeld und entfernten Pfaden bestanden, die acht Bedienprüfungen der Arbeitsfläche weiter. Die Startansicht des Hugo Schuchardt Archivs bei 1280 Pixel ist am Bild gesehen. Stand: gebaut, noch nicht unabhängig gelesen.
- Wer was tat: Der Operator gab Rückmeldung und Auftrag. Diese Session (Claude Fable 5.2 in Claude Code) baute und prüfte.
- Offen: Der Operator nennt die Chronik und weitere Stellen zu stark eingedampft und will eine innovative, professionelle Oberfläche, die alle Dimensionen abbildet. Was früher besser war, ist noch nicht benannt. Die Maschinerie der Forschungspfade steht noch im Code ([plan.md](plan.md#offen-nach-der-datenprüfung-und-der-arbeitsfläche)).

### 2026-11-14 Parser an den Grazer Fällen: weitere Handlungen, Datumsgrenzen, Registerkennungen, Entsprechungen

- Anlass: Die Session des Projekts GOSSIP fragte im Auftrag des Operators, was das Werkzeug mit den Briefdaten von fünf Grazer Editionen kann. Die Antwort am Code nannte vier Lücken, der Operator beauftragte ihre Behebung.
- Befund: Jede `correspAction` außer `sent` und `received` wurde verworfen. Ein Datum nur mit `notAfter` erschien als Zeitraum mit gleichem Anfang und Ende und ohne Jahr, eines nur mit `notBefore` stand im Jahr seiner Grenze. `persName/@corresp`, der Verweis in das Register der Edition, wurde nicht gelesen, Personen ohne Normdatum trugen den Namen als Schlüssel. Derselbe Brief in zwei Beständen blieb unbemerkt. Beim Bau kamen dazu: eine GND-Nummer ohne `gnd/` im Pfad galt nicht als GND, „ohne Ort“ galt als Ort, und „o. D.“ im Datumselement galt als Datum in Worten.
- Entschieden (bauende Session, vom Operator nicht bestätigt): Weitere Handlungen bleiben mit Typ und Personen erhalten und machen niemanden zum Korrespondenten. Eine einzelne Datumsgrenze ist kein Datum auf der Zeitachse. Übereinstimmung über Bestände wird benannt und nicht zusammengeführt ([ADR-011](specification.md#adr-011-übereinstimmung-über-bestände-benennen-nicht-zusammenführen)).
- Geändert: `cmif-parser.js`, `utils.js`, `constants.js`, `formatters.js`, `export.js`, Briefdialog und Zeitleiste. Die Regeln stehen in [uncertainty-specification.md](uncertainty-specification.md#editorial-inference-postmarks-and-implausible-years). Der Export führt sechs weitere Spalten. Drei Testdateien mit unverändert übernommenen Einträgen der Editionen ([data.md](data.md)), zwei neue Tests, eine Prüfung in `verification/check-corpus.mjs` angepasst.
- Belege: der Commit dieses Eintrags. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen im zweiten Lauf, im ersten fiel wie schon früher eine aus. `check-corpus.mjs` am Bestand von Stefan Zweig Digital ohne Fehlschlag, die Zahl der Briefe und Personen dort unverändert, vier Einträge mit „o. D.“ zählen jetzt als undatiert. Die drei Testdateien über den Datei-Upload geladen und alle fünf Briefdialoge am Text gelesen, einer am Bild. Stand: gebaut, noch nicht unabhängig gelesen.
- Wer was tat: Der Operator gab den Auftrag. Diese Session (Claude Fable 5.2 in Claude Code) las die Fälle aus der Wissensbasis von GOSSIP und den öffentlichen Briefdateien der Edition, baute und prüfte.
- Offen: [plan.md](plan.md#offen-nach-der-arbeit-an-den-grazer-fällen).

### 2026-11-14 Raum-Zeit und Korrespondenzkreis gebaut, Richtung auf das gemeinsame Briefmodell

- Anlass: Der Operator gab die Richtung auf vier große Ansichten frei und ließ sie mit Subagenten bauen, gab an jeder Stufe Rückmeldung am Bildschirm und entschied am Ende, dass das Werkzeug das Sichtwerkzeug für das gemeinsame Briefmodell des Projekts GOSSIP wird. Seine Sätze stehen wörtlich in [design.md](design.md#gliederung-nach-gegenstand-stufe-vom-2026-11-14).
- Entschieden (Operator): Push freigegeben. Säulen der Raum-Zeit-Ansicht nach Sprache gefärbt. Startseite als eine Figur des Datenmodells. Richtung auf das gemeinsame Briefmodell ([plan.md](plan.md#richtung-sichtwerkzeug-für-das-gemeinsame-briefmodell)).
- Gebaut: Die Raum-Zeit-Ansicht unter Orte, mit den Orten auf einer Grundfläche mit Länderumrissen, der Zeit als Höhe, einem Profil je Ort in den Sprachfarben, drei festen Blickrichtungen und freiem Drehen. Die Szene liegt auf einer Zeichenfläche, weil der Neuaufbau einiger tausend SVG-Elemente je Bild das Drehen langsam machte. Das Netzwerk als Korrespondenzkreis um eine Person: Abstand zur Mitte nach Zahl der Briefe, Winkel nach Beginn des Briefwechsels, Linien nur zwischen Korrespondenten untereinander, die Erwähnten als äußerer Ring, das ganze Netzwerk als zweite Betriebsart. Der Schalter zwischen den Darstellungen eines Gegenstands steht neben dem Titel. Das Menü unter einem Reiter schließt nach einer Wahl.
- Entschieden (bauende Session): Im Kreis haben nicht alle Punkte einen Namen, damit alle Korrespondenten im Bild stehen. Der Ausschnitt der Grundfläche folgt den Orten mit dem Großteil der Briefe, Orte außerhalb stehen hohl am Rand. Die Länderumrisse sind Natural Earth, gemeinfrei, unter `docs/vendor/natural-earth/` mit Herkunftsvermerk.
- Belege: Commit `e9cd779` und der Commit dieses Eintrags. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen dreizehn Prüfungen. Gegenzählungen an `hsa-letters.json`: ein Ort in einem Jahr in Marke, Jahreswahl und Briefliste gleich, die Zahlen der beiden Stufen des Kreises für zwei Mittelpunkte und einen Zeitraum. Drehen der Raum-Zeit-Figur vor und nach dem Umbau gemessen, siebzehn gegen sechzig Bilder je Sekunde. Stand: gebaut, von der bauenden Session am Bild gesehen, nicht unabhängig gelesen, nicht gepusht.
- Wer was tat: Der Operator gab Richtung, Rückmeldung und Entscheidungen. Zwei Subagenten (Claude Opus 5.5) bauten je eine Ansicht nach Auftrag dieser Session. Diese Session (Claude Fable 5.2 in Claude Code) schrieb die Raum-Zeit-Ansicht auf die Zeichenfläche um, baute Umrisse, Profile, Sprachfarben, Achsentitel, Drehhinweis und den Schalter und prüfte die Ergebnisse.
- Offen: die unabhängige Durchsicht vor dem Push, Tastatur, Zoom und reduzierte Bewegung im Browser, die Startseite, die weiteren Bauabschnitte des Entwurfs.

### 2026-11-14 Wissensbasis nach der neuen Richtung distilliert

- Anlass: Der Operator entschied am 2026-11-14, dass CorrespExplorer das Sichtwerkzeug für das gemeinsame Briefmodell von GOSSIP wird und aus vier großen Ansichten über einer Auswahl besteht. Die Wissensdokumente beschrieben noch einen Explorer für CMIF mit zwölf Ansichten, führten fünf angewachsene Abschnitte offener Punkte und ein Design in Schichten eines Tages. Die koordinierende Session gab die Distillation in Auftrag.
- Zusammengeführt: Die fünf Abschnitte offener Punkte und die Entscheidung E11 sind eine Liste in [plan.md](plan.md) nach Gegenstand, mit Herkunft und Vermerk zum Operator. Der Abschnitt „Gliederung nach Gegenstand (Stufe vom 2026-11-14)“ und „Briefsätze und Überlieferung“ sind in eine Beschreibung des heutigen Aufbaus in [design.md](design.md) aufgegangen, die Sätze des Operators stehen wörtlich und vollständig unter „Rückmeldungen des Operators“, je mit Folge und Stand am Bildschirm. Die Stories US-01 bis US-39 stehen in [specification.md](specification.md) unter Epics nach dem heutigen Aufbau, je mit Stand im Werkzeug und einer festen Aufgabe am HSA. Sechs Stories (US-40 bis US-45) sind als Vorschlag für Funktionen ergänzt, die der Operator verlangt hat. [data.md](data.md) hat Abschnitte zum Parser, zum gemeinsamen Briefmodell, zu `examples.json` und zu den Länderumrissen, [testing.md](testing.md) den festen Aufgabensatz mit berechneten Antworten und die Bedienprüfung der Raum-Zeit-Ansicht, [architecture.md](architecture.md) die Stellen, an denen eine neue Ansicht ansetzt.
- Korrigiert gegen den Code: Die VIAF-Nummer von Leo Spitzer ist 71397982 und nicht 46804188, die in keiner HSA-Datei vorkommt. Wien steht unter zwei GeoNames-IDs (2761368 und 2761369) und nicht mit allen Briefen unter einer. Die Rangfolge der Korrespondenten nannte Absender und nicht Beteiligte. Eine einzelne Datumsgrenze ergibt kein Jahr mehr (`classifyDate()` in `utils.js`), ein Ortswortlaut allein keinen Ort mehr (`extractPlace()` in `cmif-parser.js`), beides beschrieben `data.md` und `uncertainty-specification.md` noch anders. Die Grenzen 1400 und 2100 stehen in `datedYearRange()` und den Ansichten, nicht in `explore.js`. `parseAuthorityRef()` erkennt GeoNames und Lexvo nicht, dafür gibt es eigene Funktionen. Die Netzwerkansicht öffnet als Korrespondenzkreis, nicht im Modus Briefwechsel (ADR-007). Die Kacheln der Seitenleiste sind ausgeblendet, ihre Symbole werden weiter befüllt. Die Exportspalten von US-21 waren unvollständig. Der Smoke-Test hat fünfzehn Prüfungen und kennt die Raum-Zeit-Ansicht nicht.
- Fallen gelassen, mit Grund: Offene Punkte zu den Forschungspfaden (Weiter ohne Personenwahl, zwei Streifen unter der Kopfzeile, Wiederholung der Kennzahlen), weil die Pfade keinen Einstieg mehr haben. Die Fragen von E11 (Menü „Mehr“, gekürzte Startansicht, Palette mit sechs Farben, Netzwerk mit benannten Knoten), weil die Gliederung nach Gegenstand, die Okabe-Ito-Palette und der Korrespondenzkreis sie beantwortet haben. Aus [data.md](data.md) die Tabellen „Datenabdeckung“ und „Prüfreihenfolge“ der externen Testdatensätze vom November 2025, die keine Prüfung mehr nutzt. Die Grundschrift von 16px aus E11 ist nicht weiter verfolgt.
- Nicht geändert: ältere Journaleinträge, Code, Daten und alles unter `docs/`.
- Belege: Antworten des Aufgabensatzes mit einem eigenen Skript aus `docs/data/hsa-letters.json` berechnet, ohne Code des Werkzeugs, Ergebnis in [testing.md](testing.md#feste-aufgaben). Der Abgleich mit dem Code lief über Lesen von `cmif-parser.js`, `utils.js`, `state-manager.js`, `explore.js`, `explore.html`, `index.html`, `constants.js`, `export.js`, der Ansichtsmodule und `tests/browser/smoke.py`. Das Modell von GOSSIP ist in `knowledge/data.md` des Repositorys `gossip` gelesen. Test-Runner und Smoke-Test sind nicht gelaufen. `git` zeigt `origin/main` auf `2f78951`, main dreißig Commits voraus.
- Wer was tat: Ein Agent (Claude Opus 5.5 in Claude Code) im Auftrag der koordinierenden Session distillierte und rechnete. Nicht unabhängig gelesen, vom Operator nicht bestätigt.

### 2026-11-14 Übergabe: Startfigur, Briefe der Auswahl, Bedienprüfung, Themen, Netzwerk als Forschungsfrage

- Anlass: Der Operator steuerte den Abend über Bildschirmfotos und kurze Aufträge und rief am Ende die Übergabe auf. Seine Sätze stehen wörtlich in [design.md](design.md).
- Gebaut, je von einem Subagenten (Claude Opus 5.5) nach Auftrag dieser Session:
  - Die Startseite als eine Figur des Briefdatensatzes und seines Datenmodells in drei Bändern, gefüllt aus dem gewählten Bestand, der Beispielbrief in jeder kleinen Grafik markiert, eigene Daten als weitere Auswahl (`bb86afe`, `b5c4e5e`). Die Zahlen der Figur für das Hugo Schuchardt Archiv kommen aus `docs/data/examples.json`, das `preprocessing/build_examples.py` erzeugt, ein Smoke-Check vergleicht sie mit der Rechnung im Browser.
  - Die Briefe der Auswahl unter jeder Ansicht und ein Auswahlmodell für alle Ansichten, mit den Zustandsfeldern `partner` und `year` und dem Satz der Auswahl in der Seitenleiste (`f24c8ae`).
  - Die Themenansicht als eine Figur der Themen über die Zeit (`34fedd9`).
- Geprüft: Ein unabhängiger Agent prüfte die Bedienung der Raum-Zeit-Ansicht am eingecheckten Stand mit Zeiger und Tastatur an zwölf Aufgaben. Befund: In der schrägen Sicht traf ein Klick in der Mitte einer Jahresmarke in knapp einem Drittel der Fälle einen anderen Ort, ein an der Achse abgelesenes Jahr lag im Median um Jahre daneben, der Rückweg war schwer zu finden, ein Ort ließ sich nicht über den Namen finden, die Breitenskala änderte sich mit dem Filter.
- Korrigiert von dieser Session (`f24c8ae`): Die nächstliegende Marke trifft, der erste Klick wählt den Ort und der zweite das Jahr, das Jahr unter dem Zeiger und das gewählte Jahr stehen an der Achse, Escape nimmt die Auswahl zurück, die benannten Sichten setzen Zoom und Verschiebung zurück, eine Suche steht über der Ortsliste, die Breitenskala gilt für jeden Filter, entfernte Säulen sind kräftiger. Die Fälle der Prüfung sind im Browser nachgespielt, der Aufgabensatz selbst lief nicht erneut.
- Entschieden (Operator): Das Werkzeug wird das Sichtwerkzeug für das gemeinsame Briefmodell. Die Startseite ist eine Figur der echten Ansichten. Die Form des Netzwerks ist eine Forschungsfrage.
- Recherchiert: Welche Netzwerkfiguren Briefdaten erlauben und welche Daten jede braucht, mit Websuche und Volltextlektüre durch einen Recherche-Agenten, festgehalten in [network-figures.md](network-figures.md) als Bericht eines Agenten.
- Arbeitsweise übernommen, auf Angebot der Research Coordination: ein fester Aufgabensatz mit Antworten, die ein Skript aus den Daten rechnet, die Kette von der Nutzergeschichte zur Aufgabe je Ansicht, und die Zuordnung jedes Befunds zu Geschichte, Gestaltung oder Daten.
- Belege: die genannten Commits. Am Commit `34fedd9` `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen sechzehn Prüfungen, `verification/check-corpus.mjs` am Bestand von Stefan Zweig Digital ohne Fehlschlag. Beim Schreiben der Übergabe bestand der Smoke-Test mit dem nicht eingecheckten Zwischenstand der Bau-Agenten nur fünf von sechzehn Prüfungen. Messung des Drehens der Raum-Zeit-Figur und Gegenzählungen an `hsa-letters.json` in den Berichten der Agenten, die diese Session an Stichproben im Browser nachgespielt hat.
- Wer was tat: Der Operator gab Aufträge, Rückmeldung und Entscheidungen. Subagenten bauten, prüften und recherchierten. Diese Session (Claude Fable 5.2 in Claude Code) schrieb die Aufträge, las die Ergebnisse am Bild, baute die Korrekturen der Raum-Zeit-Ansicht und die Zeichen für einen gesetzten Filter und führte die Wissensbasis.
- Offen: der Abschnitt Open oben.

### 2026-11-14 Startansicht als Dashboard, Briefliste, Zeit als eine Ansicht

- Anlass: Drei Bildschirmfotos des Operators mit der Frage, ob sich das verbessern lasse, und sein Satz zur Chronik und zu den Untermenüs ([design.md](design.md)).
- Gebaut, je von einem Subagenten (Claude Opus 5.5): die Startansicht des Explorers als Dashboard kleiner echter Ansichten mit einem knappen Block zum Bestand, die Zeichenfunktionen dafür in `docs/js/mini-figures.js` gemeinsam mit der Startseite. Die Briefliste mit „von“ und „an“ relativ zur zentralen Person, Spalten, Gruppen nach Jahr und Monat, einem Jahresprofil als Navigation und Zeilen, die beim Scrollen geschrieben werden. Die drei Zeitdarstellungen als eine Ansicht, deren untere Figur den gewählten Zeitraum nach Monaten oder als einzelne Briefe auf einer Zeitachse zeigt, Briefe von der zentralen Person über und an sie unter der Achse.
- Entschieden (Bau-Agenten, vom Operator nicht bestätigt): Jede kleine Ansicht des Dashboards zeigt die Briefe aller Filter außer ihres eigenen. Der Zeitraum der Zeitansicht ist der Zeitraum der Seitenleiste. Aus der Chronik entfallen die Schalter der Darstellung, Porträts und Lebensbalken, aus der Tagesansicht Wochentagszeilen und der Satz zum briefreichsten Tag, die Stelle im Briefwechsel und die Anreicherung auf ausdrückliche Handlung bleiben.
- Belege: Commit `c6185bc` und der Commit dieses Eintrags. `test.html?test=true` ohne Fehlschlag, `tests/browser/smoke.py` mit allen siebzehn Prüfungen, darunter je eine neue für Dashboard und Briefe im Auszug. Gegenzählungen der Agenten an `hsa-letters.json` für Briefliste, Zeit und Dashboard in ihren Berichten, je ein unabhängiger Leser am Bildschirmfoto. Diese Session hat die Ergebnisse am Bild gelesen und die Prüfungen am zusammengeführten Stand laufen lassen. Stand: gebaut, nicht unabhängig geprüft, nicht abgenommen.
- Offen: der Abschnitt Open oben.

### 2026-11-15 Kontrolliertes Ende: Startseite, Startansicht, Themen, gemeinsame Regeln

- Anlass: Urteile des Operators am späten Abend des 2026-11-14 zu Startseite, Startansicht, Zeit und Themen, über die koordinierende Session weitergegeben, und sein Wunsch, kontrolliert zu enden.
- Entschieden (Operator): Das Hugo Schuchardt Archiv ist der erste Bestand der Startseite, das Tutorial entfällt. Bandnamen und die Zeile über Fehlendes entfallen. Bestände und eigene Daten stehen in einem Element. Kopf und Fuß folgen der Form seiner Projektseiten. Die Themenansicht ist das Raster mit der Treemap als Anteile. Die Startansicht des Explorers im Stand von `b189cb5` ist gutgeheißen.
- Gebaut, je von einem Subagenten (Claude Opus 5.5): die Startseite aus dem zusammengesetzt, was ein Bestand enthält (`start-compose.js`), mit nummerierten Marken statt Linien und einem Schalter für die Bestände (`d38b4c8`). Die Startansicht mit schmaler Schiene, der Legende als Sprachfilter und Farbe nach Sprache (`b189cb5`, weitergeführt bis zum Commit dieses Eintrags). Die Themenansicht als Raster aus Themen und Jahren auf fester Skala und als Treemap, die Kammlinie entfernt.
- Geschrieben: die gemeinsamen Regeln aller Ansichten in [design.md](design.md#gemeinsame-regeln-aller-ansichten), als Zusammenfassung seiner Urteile durch die koordinierende und die bauende Session, von ihm nicht einzeln bestätigt.
- Nicht getan: der Durchgang über alle Ansichten, das Register aus Briefen, Personen und Orten, die vier Promptotyping-Schritte bis auf diese Übergabe. Der Agent der geteilten Teile wurde angehalten, bevor er fertig war.
- Belege: die genannten Commits. Am Commit dieses Eintrags `test.html?test=true` ohne Fehlschlag und `tests/browser/smoke.py` mit allen Prüfungen. Lesetests frischer Leser an Startseite und Raster in den Berichten der Agenten, drei Gegenzählungen je Ansicht an `hsa-letters.json`. Diese Session hat die Ergebnisse am Bild gelesen und die Prüfungen am zusammengeführten Stand laufen lassen. Stand: gebaut, nicht unabhängig geprüft, bis auf die genannten Zustimmungen nicht abgenommen.
- Offen: der Abschnitt Open oben.

### 2026-11-15 Wissensbasis nach dem Umbau des Abends distilliert

- Anlass: der erste Schritt der Promptotyping-Folge, die der Operator für alle Projekte verlangt hat („kuratieren, destillieren, refactoren, handoff“), in der Reihenfolge des Abschnitts Open. Die Wissensdokumente beschrieben den Stand vom frühen Abend des 2026-11-14.
- Geschrieben: [design.md](design.md) beschreibt im Präsens Schiene, Auswahlzeile, Startseite mit den Regeln von `composeFigure()`, Startansicht, Briefliste, Zeit als eine Ansicht und Themen mit Raster und Anteile, je mit dem, was der Operator gesehen hat, und die Folge-Zeilen der Rückmeldungen, die von „in Arbeit“ zu gebaut wechselten. Die elf Regeln und die Sätze des Operators sind unverändert. [specification.md](specification.md) hat den Stand jeder Story am Code, US-32 nicht mehr bedient, US-28, US-31, US-34, US-40 und US-44 geändert, US-03 ohne Tutorial auf der Startseite, und drei Vorschläge US-46 (Startseite aus dem Bestand), US-47 (Register) und US-48 (Auswahlzeile). [architecture.md](architecture.md) führt die geteilten Teile, `mini-figures.js`, `start-compose.js`, die neuen Stylesheets, einen Abschnitt „Ungenutzt“ und die Schritte zum Eintragen einer Ansicht, wie sie heute sind. [testing.md](testing.md) zählt achtzehn Suites und achtzehn Smoke-Prüfungen aus den Dateien und beschreibt die neuen. [data.md](data.md) beschreibt die Schlüssel von `examples.json`, `docs/assets/dhcraft/` mit Herkunft und Lizenzen und das Tutorial außerhalb der Startseite. [plan.md](plan.md) ist eine Liste nach Gegenstand im Einklang mit Open, das Gebaute ist entfallen. [INDEX.md](INDEX.md) hat Lesepfade für Durchgang und Aufräumen und die Begriffe Schiene, Auswahlzeile, Sprachlegende, Startfigur, Startansicht, Raster und Anteile. Kleine Korrekturen in [project.md](project.md), [uncertainty-specification.md](uncertainty-specification.md), `README.md` und `CLAUDE.md`.
- Befund beim Abgleich: Die Anteile stehen hinter einem Schalter und nicht neben dem Raster, wie der Operator „daneben“ sagte. Regel 9 sieht einen ruhigen Satz über Fehlendes vor, auf der Startseite steht er auf seinen Auftrag nur in der Textalternative und lautet dort „Dieser Bestand trägt keine …“. `topics-view.js` liest am Stand `ef0c0d4` bereits `host.dataset.tableShown`, der Befund der Liste in Open dazu ist zu prüfen. Alle drei stehen in [plan.md](plan.md).
- Nicht geändert: Open, ältere Einträge, Code, Daten und alles unter `docs/`, `tests/`, `verification/` und `preprocessing/`. Während der Distillation lagen im Arbeitsbaum nicht eingecheckte Änderungen einer anderen Session an `docs/explore.html`, `explore.js`, `upload.js`, `utils.js` und `overview-view.js` (Entfernen von Tutorial und Pfadleiste). Die Dokumente beschreiben den eingecheckten Stand `ef0c0d4`, nicht diese Änderungen.
- Belege: Lesen von `index.html`, `explore.html`, `explore.js`, `selection-ui.js`, `mini-figures.js`, `start-compose.js`, Teilen von `start-figures.js`, `start-summary.js`, `overview-view.js`, `letters-view.js`, `timeline-view.js`, `chronik-view.js`, `topics-view.js`, `view-support.js`, der Kopfkommentare der übrigen Ansichten und neuen Stylesheets, von `run-all-tests.js`, `smoke.py`, `build_examples.py` und `docs/assets/dhcraft/`. Die Schlüssel von `examples.json` an den Commits `b5c4e5e`, `c6185bc`, `b189cb5` und `d38b4c8` verglichen. Kein Brief in `hsa-letters.json` hat `postmark` (Antwort von US-46). Test-Runner und Smoke-Test sind nicht gelaufen.
- Wer was tat: Ein Agent (Claude Opus 5.5 in Claude Code) im Auftrag der koordinierenden Session distillierte. Nicht unabhängig gelesen, vom Operator nicht bestätigt, nicht eingecheckt.

### 2026-11-15 Refactoring und Kuration nach der Distillation

- Anlass: die Schritte „refactoren“ und „kuratieren“ der Promptotyping-Folge, die der Operator für alle Projekte verlangt hat („kuratieren, destillieren, refactoren, handoff“), nach der Distillation in `db2befc`.
- Entfernt (Refactoring): Tutorial und Tour mit `docs/js/demo-tour.js`, dem Einstieg `demo=true`, `loadDemoDataset()`, `DEMO_DATASET_URL`, Markup und Regeln der Tour, dem Knopf im Block des Bestands und dem Abschnitt der Tour in `about.html`, auf seinen Auftrag vom 2026-11-14 („das Tutorial wird komplett entfernt“). `docs/js/views/activity-view.js` mit seinen Tests und die Knöpfe und Regeln der Tagesansicht und der Layouts der Chronik. Die Maschinerie der Forschungspfade mit Pfadleiste und Fragekarten, `knowledge-path.js` behält nur den Korb, `research-paths.js` nur `summarizeCorpus()` und `datasetQuality()`. Tote Regeln, ungenutzte Exporte, ungenutzte Getter in `dom-cache.js` und `renderFilterNotice()`, mehrere Exporte sind modulintern, darunter `PALE_TOKEN` und `OUTSIDE_OPACITY`.
- Zusammengeführt (Refactoring): `formatNumber` und `plural` einmal in `formatters.js`, die Tokens in Karte und Raum-Zeit über `readTokens()`, die Länderumrisse einmal über `loadLand()` in `mini-figures.js`. Die Oberflächentexte der Startseite sagen „enthält“ und „nennt“ statt „trägt“ (`missingSentence()`, Beschriftungen der Blätter, Textalternative).
- Erhalten: `docs/data/demo-showcase.xml` als Testdatei der Suite Demo und der Smoke-Prüfung des Datei-Uploads. Links mit `view=activity`, `view=chronik`, `demo=true` oder `tour=0` öffnen ohne Fehler.
- Geändert in den Prüfungen: Die Smoke-Prüfung des Demo-Links lädt die Testdatei jetzt über den Datei-Upload der Startseite (`fixture_network`), „Tour einmal je Browser“ ist durch `retired_links` ersetzt. `VIEWS` des Smoke-Tests führt `chronik` und `activity` nicht mehr. Die Modultests sanken mit den entfernten Tests von 191 auf 181.
- Erledigt aus Open: Die Themenansicht baut kein eigenes `<details>` mehr, ihre Tabelle läuft über `renderDataTable()` mit `host.dataset.tableShown` (am Code gesehen). Der wirkungslose Aufruf von `renderFilterNotice()` im Vergleich ist mit der Funktion entfallen. Ob die Datei des Tutorials gelöscht wird, ist keine Frage mehr, sie ist Testdatei. Der Satz über Fehlendes in der Textalternative lautet nicht mehr „trägt“.
- Kuratiert (kuratierende Session, gegen den Arbeitsbaum nach dem Refactoring): Alle Wissensdokumente, `README.md` und `CLAUDE.md` beschreiben Tutorial, Tour, Tagesansicht und Forschungspfade als entfernt. [architecture.md](architecture.md#ungenutzt) trennt Entferntes von dem, was ungenutzt bleibt, [plan.md](plan.md#aufräumen) führt nur noch das Verbleibende. [testing.md](testing.md) beschreibt die Suites Demo und Research Paths and Export nach ihrem heutigen Inhalt und die zwei ersetzten Smoke-Prüfungen mit dem, was sie sichern. [specification.md](specification.md) setzt US-03, US-33, US-34, US-35 und ADR-004 auf den Stand nach dem Entfernen. Das bildliche „tragen“ ist in allen Dokumenten durch ein schlichtes Verb ersetzt, auch in Regel 9 der gemeinsamen Regeln („was der Bestand enthält“), außer in den wörtlichen Sätzen des Operators.
- Befund (kuratierende Session): `PALE_TOKEN` und `OUTSIDE_OPACITY` liest nach dem Refactoring niemand, für den Durchgang sind sie wieder zu exportieren. Die beiden Tabellenschalter der Zeitansicht heißen gleich, weil `nameTable()` ein `summary` sucht, das `renderDataTable()` nicht schreibt. Das Raster der Themen führt Sprachen nicht getrennt (Kriterium von US-44). Die Antwort von US-34 ist nur mittelbar ablesbar. Dateien ohne Verweis einer Seite und Tokens, die niemand liest, stehen in [plan.md](plan.md#aufräumen). Die Context Maps unter `docs/` sind teils älter als der Umbau vom 2026-11-14, die Liste steht im Bericht an die Hauptsession.
- Belege: `test.html?test=true` am Arbeitsbaum nach dem Refactoring mit 181 von 181 Modultests ohne Fehlschlag, gelaufen in der kuratierenden Session im Browser der Desktop-App gegen den lokalen Server. Im Browser abgelesen: Zeitansicht mit Leo Spitzer und 1912 (US-31), Zeitraum 1859 (US-28), Zeitraum 1912 (US-34), Raster der Themen (US-44), Startansicht und Startseite mit `index.html?demo=true`. Suites und Smoke-Prüfungen aus `run-all-tests.js` und `smoke.py` gezählt. Den Smoke-Test hat die kuratierende Session nicht ausgeführt, sein Lauf und die Commits sind von der Hauptsession zu bestätigen.
- Wer was tat: Das Refactoring lief in einer eigenen Session vor der Kuration, sein Bericht ist hier nur so weit übernommen, wie die Dateien ihn bestätigen. Kuratiert hat ein Agent (Claude Opus 5.5 in Claude Code) im Auftrag der Hauptsession. Nicht unabhängig gelesen, vom Operator nicht gesehen, beim Schreiben nicht eingecheckt.

### 2026-11-15 Übergabe: Prüfung des ausgelieferten Stands und Push

- Anlass: Auftrag des Operators vom 2026-11-15, über die koordinierende Session weitergegeben („ja!“ auf die Frage, ob die Session die vier offenen Schritte abschließt und den Stand danach pusht, damit er anschließend eine Version vergeben kann).
- Geprüft vor dem Push: ein unabhängiger Prüfer (Subagent, Claude Opus 5.5, nur lesend, ohne die Einschätzung der bauenden Session) las den Arbeitsbaum als das, was GitHub Pages ausliefert. Ohne Befund blieben Daten von Stefan Zweig Digital im Repository, lokale Pfade und Schlüssel, defekte Verweise, Reste der entfernten Funktionen im sichtbaren Text und Konsolenfehler auf den Seiten. Nach außen geht nur die Anfrage an die Grundkarte.
- Behoben vor dem Push: Die Testdatei `docs/data/test-graz-cases.xml` zitierte drei Kopfdatensätze einer Edition unter CC BY-NC 4.0, und die Frage, ob das eine nicht kommerzielle Nutzung ist, war offen. Die Datei enthält jetzt erfundene Einträge mit derselben Struktur, die Tests sind angepasst. Der frühere Auszug steht in den Commits vom 2026-11-14 weiter in der Geschichte des Repositorys, gekennzeichnet und mit Quelle. Die Startseite nennt im Fuß Herausgeber, Lizenz und Bearbeitung der Daten des Hugo Schuchardt Archivs. Kommentare im ausgelieferten Code nennen den Grund ohne Vermerke, wer wann entschied. README und CHANGELOG sind berichtigt, die Verweise der Modulübersichten zeigen auf GitHub, der User-Agent der Wikidata-Anfrage nennt das richtige Repository.
- Nicht behoben: die Punkte unter „Offen ohne Entscheidung“ oben.
- Entscheidungen der Session: zwei verwaiste Module und keine weitere Datei gelöscht (`demo-tour.js`, `activity-view.js`, je einzeln mit `git rm`), weil der Schritt Refactoren sie benannte. Die Testdatei ersetzt statt den Push anzuhalten, weil die ausgelieferte Seite damit kein Material mit ungeklärten Rechten enthält.
- Versionsvorschlag, nicht ausgeführt: `v0.9.0` als erste getaggte Fassung. Das Repository hat keinen Tag, `CITATION.cff` und `codemeta.json` nennen keine Version. Für eine Null vor dem Punkt spricht, dass die Oberfläche nicht abgenommen und die Form des Netzwerks offen ist, für die hohe Nebenversion, dass Parser, Datenmodell und Prüfungen seit einem Jahr gewachsen sind. `1.0.0` passt nach seiner Abnahme der Ansichten. Zum Tag gehören `version` und `date-released` in `CITATION.cff`, `version` und `datePublished` in `codemeta.json` und die Überschrift der Fassung in `CHANGELOG.md` anstelle von „Unreleased“.
- Belege: am Commit dieses Eintrags `test.html?test=true` mit 181 von 181 Tests, `tests/browser/smoke.py` mit 18 von 18 Prüfungen, `node --check` an den geänderten Skripten. Bildvergleich von siebzehn Seiten und Ansichten vor und nach dem Refactoring bei 1280 × 800 im Bericht des Refactoring-Agenten, von dieser Session an drei Bildern gelesen. Stand: gebaut und geprüft wie genannt, veröffentlicht, vom Operator nicht abgenommen.

### 2026-11-15 Runde 1 zur Version 0.9.0: Parser, Ansichten nach den gemeinsamen Regeln, Aufgabensatz

- Anlass: der stehende Auftrag des Operators, über die koordinierende Session weitergegeben: „wir wollen in allen deisne projekt alels weiter msetzen udn alles auf eien fertige stabiel version brignen udn auch alles evaluieren udn optimier udn kuratiern udn refacotren“. Für CorrespExplorer hat er die Version entschieden: „ja, v0.9.0 passt“ (über die koordinierende Session, 2026-11-15).
- Gebaut, je von einem Agenten im Auftrag der koordinierenden Session:
  - Parser nach einer Prüfung gegen das Hugo Schuchardt Archiv und die Briefe von Stefan Zweig Digital (`f856e11`): ergänzter Datumswortlaut neben dem gelesenen Datum als `dateSupplied`, weitere Absendeorte als `placeAlternatives`, alle Anschriften als `addresses`, Briefe einer Signatur mit abweichenden Daten mit `sharedSignature`, Zusammenführung je Datierung, Ort und Datum nur aus den eigenen Kindelementen einer Handlung, unbekannte URLs als `localRef`, die Briefnotiz nur aus direkten Kindern, Platzhalter für fehlendes Datum, Uhrzeit im Datum. Vier Exportspalten, die Testdatei `test-parser-cases.xml`, weitere Prüfungen in `check-corpus.mjs`.
  - `about.html` mit Kopf und Fuß der Startseite und dem heutigen Text, die Startseite fragt die lokale Dateiliste nur auf einem lokalen Host ab, das Jahr in `LICENSE` lautet 2025–2026, die Rechtetabelle in [data.md](data.md#rechte-und-lizenzen) führt die Testdateien zu correspSearch (`8464b92`).
  - Der Durchgang über alle Ansichten nach den gemeinsamen Regeln (`7e04269`): dieselbe Sprachlegende in jeder Ansicht über `renderViewLanguageKey()`, Zählungen der Auswahl in der Form von Regel 7, die Grundkarte erst beim ersten Öffnen der Karte, die Sprachthemen als eigene Gruppe im Raster, die breitere Sehne im Korrespondenzkreis oben mit breiterer Trefferfläche, die Bedienelemente des Netzwerks in einer Zeile über der Figur, der Ring der Erwähnten in Tinte, Organisationen in der Sprachfarbe. Der Knopf „Briefe zeigen“ der Zeitansicht ist entfallen, ihre beiden Tabellen haben eigene Namen.
  - Der feste Aufgabensatz als `verification/task_set.py` mit berechneten Antworten und einer Probe im Browser, Raum-Zeit in `VIEWS` des Smoke-Tests (`d9f740b`).
  - Die neuen Parserfelder in Briefzeile, Briefdialog und Korb, `sharedLetterLabel()` in `formatters.js`, die Ortsliste zählt Absender und Jahre der Auswahl, ADR-006 zur Grundkarte nachgeführt (`65ea4b8`).
- Erledigt aus Open: der Durchgang über die Ansichten, der Aufgabensatz im Repository, Raum-Zeit im Smoke-Test, die Grundkarte bei jeder Ansicht, die Befunde zu `about.html` aus der Prüfung des ausgelieferten Stands, der Fehler 404 der lokalen Dateiliste auf der öffentlichen Seite, das Jahr in `LICENSE`, die Testdateien zu correspSearch in der Rechtetabelle, der Fehlgriff auf eine schmale Sehne im Korrespondenzkreis.
- Entschieden (Sessions, vom Operator nicht bestätigt): Einträge ohne Datum schließen sich einer Signatur nur an, wenn alle datierten Einträge übereinstimmen, sonst bleiben sie einzeln, und eine Signatur mit abweichenden Daten ergibt je Datierung einen Brief ([ADR-009](specification.md#adr-009-einträge-gleicher-signatur-sind-ein-brief)). Ein ergänztes Datum bleibt als Wortlaut neben dem gelesenen Datum, das gelesene wird nicht nachträglich als erschlossen eingestuft ([uncertainty-specification.md](uncertainty-specification.md#editorial-inference-postmarks-and-implausible-years)). Register und Kopf und Fuß des Explorers sind zurückgestellt (koordinierende Session).
- Befunde der Parserprüfung am Bestand von Stefan Zweig Digital, nach [data.md](data.md#stefan-zweig-digital-tei-auf-briefebene-kein-cmif): 2.135 Einträge mit 1.633 Signaturen ergeben 1.636 Briefe, zwei Signaturen haben Einträge mit verschiedenen Daten. 39 Einträge nennen zwei ungetypte Absendeorte, in 35 Einträgen steht ein ungekennzeichnetes `@when` neben einem ergänzten Wortlaut, 409 von 3.950 Datumselementen im Versand haben kein maschinenlesbares Attribut, 35 Briefe haben ein Jahr zwischen 2008 und 2030. Das HSA markiert keine Angabe als erschlossen.
- Kuratiert (kuratierende Session, gegen den Code am Stand `65ea4b8`): [design.md](design.md) beschreibt Briefliste, Netzwerk, Erwähnungen, Personenliste, Karte, Raum-Zeit, Ortsliste, Zeit, Themen, Sprachfarben und Barrierefreiheit nach dem Durchgang. [uncertainty-specification.md](uncertainty-specification.md) nennt die Anzeige der vier neuen Felder statt „not yet shown by the views“. [specification.md](specification.md) setzt US-16, US-43, US-44, US-48 und ADR-009 auf den gebauten Stand und hält zu US-40 einen offenen Befund fest: Die Aufgabe fragt nach Briefen mit erwähnten Personen, die Startseite nennt die Zahl der erwähnten Personen. [architecture.md](architecture.md) führt `renderViewLanguageKey()`, die Karte beim ersten Zeigen, `sharedLetterLabel()`, die exportierten Werte des blassen Ganzen und die neuen Felder des Datenmodells. [testing.md](testing.md) beschreibt Aufgabensatz, Smoke-Test und Korpusprüfung am Stand `65ea4b8`. [plan.md](plan.md) führt nur noch Offenes. [data.md](data.md), [project.md](project.md), [INDEX.md](INDEX.md), `README.md` und `CLAUDE.md` sind nachgeführt, darunter zwei Aussagen, die schon vor dieser Runde nicht stimmten: `README.md` nannte alle Testdateien außer zwei synthetisch, auch die gespeicherten Antworten der correspSearch-API, und [project.md](project.md) nannte Einträge dreier Grazer Editionen, von denen einer seit `ce4dcf4` erfunden ist. Der Plan nannte für die Zeitansicht keinen Tastaturweg des Zeitraums ohne den Regler, Umschalt mit Pfeiltasten gab es schon vorher.
- Belege: am Commit `65ea4b8` in der kuratierenden Session `test.html?test=true` mit 192 von 192 Modultests (Playwright, Chrome headless, lokaler Server auf Port 8137, die Konsole meldete eine Ressource mit 404), `tests/browser/smoke.py` mit 18 von 18 Prüfungen, `verification/task_set.py` mit 57 Aufgaben und denselben Antworten wie in [testing.md](testing.md#feste-aufgaben), `verification/check-corpus.mjs` am Bestand von Stefan Zweig Digital (Klon mit unverändertem Ordner der Konvolute seit `74e08d03`) mit allen 24 Prüfungen. Nicht gelaufen: `task_set.py --browser`, `smoke.py --axe` und `--online`, eine Prüfung bei 200 Prozent Zoom oder mit Screenreader.
- Wer was tat: Der Operator gab den Auftrag und die Version. Agenten (Claude Opus 5.5 in Claude Code) bauten im Auftrag der koordinierenden Session. Kuratiert hat ein Agent (Claude Opus 5.5) im Auftrag der koordinierenden Session. Die unabhängige Durchsicht dieser Runde war beim Schreiben nicht gelaufen. Stand: gebaut und geprüft wie genannt, nicht unabhängig gelesen, nicht gepusht, vom Operator nicht abgenommen.

### 2026-11-15 Unabhängige Prüfung der Runde 1 und Behebung

- Anlass: Die Runde endet erst, wenn ein unabhängiger Prüfer mit frischem Kontext keinen wesentlichen Befund mehr meldet (stehender Auftrag des Operators über die koordinierende Session).
- Geprüft: ein Subagent (Claude Opus 5.5, nur lesend, ohne die Einschätzung der bauenden Session) am Stand `65ea4b8` in Chrome bei 1280 und 360 Pixel und mit der Tastatur. 25 Zahlen auf dem Bildschirm stimmten mit seiner eigenen Zählung aus `hsa-letters.json`. Keine Konsolenfehler. Nur die Kartenansicht fragt einen fremden Server an. Kein ungeescapter Wert aus einer hochgeladenen Datei gelangt in das Markup. Kein getrackter Pfad enthält Daten von Stefan Zweig Digital.
- Wesentliche Befunde, behoben in `c516485`: Jahreszahlen erschienen in Datentabellen mit Tausenderpunkt (`renderDataTable()` hat jetzt `rawColumns`). Die Menüs der Kopfzeile öffneten sich beim Tabben und schlossen nicht mit Escape (jetzt Enter oder Leertaste öffnen, Escape schließt mit dem Fokus auf dem Tab, eine Smoke-Prüfung sichert es). Die Sprache eines Briefs stand in der Briefliste nur als Farbe (jetzt mit Namen). Ein vierter wesentlicher Befund, das Werkzeuglogo ohne dokumentierte Rechte, liegt beim Operator. Die bauende Session hält ihn nicht für versionsblockierend, weil die Datei mit einem Commit des Operators ins Repository kam und nichts auf fremdes Material deutet.
- Ebenfalls behoben: toter Code aus dem Durchgang, die Reihenfolge der Sprachen in der Zeitansicht über `languageOrder()`, Datumsvermerke in Kommentaren, die Suche nach Briefkennungen, „1 gemeinsamer Korrespondent“, Zeitspannen mit Halbgeviertstrich, „Häufigste Absender“, „Mär“ statt „Maer“ in Datumsangaben.
- Nicht geändert: Die Ortsfarben der Karte und die Zählung der Erwähnungsansicht bleiben eigene Rechnungen, weil `languageOrder()` und `dominantLanguages()` dort nicht nachweislich dasselbe ergeben.
- Belege: am Commit `c516485` 193 von 193 Modultests und 19 von 19 Smoke-Prüfungen, `node --check`, Startansicht und Startseite bei 1280 × 800 pixelgleich zum Stand vorher. Eine zweite unabhängige Prüfung nach der Behebung ist nicht gelaufen. Stand: gebaut und geprüft wie genannt, nicht abgenommen.

### 2026-11-16 Veröffentlichungsdatum im Zitierhinweis

- Anlass: Issue [#4](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/issues/4) und Auftrag des Operators, das Veröffentlichungsdatum zu prüfen, zu ergänzen, zu validieren und zu pushen.
- Befund: Das Repository wurde am 2025-12-01 angelegt. Der früheste erhaltene erfolgreiche Pages-Lauf [19827572469](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/actions/runs/19827572469) veröffentlichte Commit `4f8d359de9c5d7c54cc10d1921eec9467b52dd14`; sein Deploy-Job endete am 2025-12-01 um 15:19:14 UTC. Tags und GitHub Releases sind nicht vorhanden. Die frühere Git-Historie enthält auch den Vorgänger HerData und belegt für sich kein Veröffentlichungsdatum von CorrespExplorer.
- Entschieden: `date-released: '2025-12-01'` bezeichnet die erste durch den Deployment-Verlauf belegte Veröffentlichung. Die geplante Version 0.9.0 bleibt offen; bei ihrer Veröffentlichung werden Version und Datum gemeinsam aktualisiert.
- Geändert: `CITATION.cff`.
- Belege: `uvx --from cffconvert cffconvert --validate -i CITATION.cff` bestätigt CFF 1.2.0. Der BibTeX-Export mit `cffconvert -f bibtex` enthält `year = {2025}`. `uv run tests/browser/smoke.py` besteht einschließlich der Modultestsuite. Keine Programm- oder Website-Datei wurde geändert.

### 2026-11-16 Abschlussrunde für 0.9.0

- Auftrag des Operators, den Stand unabhängig zu prüfen, Tag und Release vorzubereiten sowie zu committen und zu pushen. Tag und Release bleiben beim Operator.
- Sprachfarben zwischen Startseite und Explorer vereinheitlicht, nichtsprachliche Themen durchgehend violett, Sprachlegende umbrechbar. Die frühere Behauptung eines HSA-Überlaufs bei 360 Pixeln ließ sich nicht reproduzieren. Der Netzwerkschalter heißt „Mit Erwähnten“, Escape hebt die Personenauswahl auf und stellt den Fokus wieder her. Raum-Zeit zählt die tatsächlich darstellbaren Orte mit Koordinaten und Jahr.
- Interne Modulübersichten nach `knowledge/context-maps/` verschoben. Altlogos mit ungeklärter Herkunft unverändert nach `source-material/legacy-logo/` verschoben. Die Website verwendet die vorhandene DHCraft-Marke unter ihrer dokumentierten Erlaubnis. Koordinatentabellen und Generator nennen Wikidata CC0 und GeoNames CC BY 4.0 getrennt, sämtliche Koordinatenwerte bleiben unverändert.
- Hauptsession prüfte vollständigen Smoke-Test einschließlich Modultests, festen Aufgabensatz im Browser, JavaScript-Syntax, Ruff und CFF. Der Aufgabensatz ist nicht vollständig bestanden. Die einzelne Abweichung US-40 und manuelle Aufgaben bleiben ausdrücklich offen. Die Dichtemessung ist ebenfalls nicht vollständig bestanden. Ergebnisse und nicht ausgeführte Prüfungen stehen in [testing.md](testing.md).
- Ein frischer, nur lesender Subagent prüfte die Oberfläche unabhängig bei 2000, 1280 und 360 Pixeln, den Datei-Upload, Netzwerkbedienung und Raum-Zeit-Zählung. Sein Urteil lautet: „Kein materieller Code- oder Darstellungsblocker für den begrenzten v0.9.0-Preview gefunden. Die Prüfung ersetzt keine fachliche Abnahme.“ Er las die relevanten Code-Diffs, Lizenztexte und US-40 vollständig, übrige Projektquellen selektiv. Die Hauptsession glich den Bericht mit Arbeitsbaum, Testausgaben und ausgewählten Bildern ab. Der angeforderte Claude-Reviewer war in dieser Umgebung nicht verfügbar, die Subagents nutzten das Standardmodell der Umgebung.
- Prüfstand `reviewed` für den begrenzten Preview. Keine fachliche Validierung, kein Tag und kein GitHub Release durch die Session.
- Veröffentlichung von `69cecf41dcfa9eb5a73bf2ecc81fd01ed336d313` mit erfolgreichem [Pages-Lauf 43837232423](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/actions/runs/43837232423), Deploy beendet am 2026-11-16 um 09:10:18 UTC. Live bestätigt sind die neue Marke, die Netzwerkbeschriftung und die Lizenzmetadaten. Das heruntergeladene Pages-Artefakt enthält keine Kontextkarten, Wissensdokumente oder Altlogos. Der alte Logopfad antwortet mit 404. Der alte Markdown-Pfad lieferte bei der HTTP-Prüfung 503, weshalb seine Entfernung anhand des gebauten Artefakts geprüft wurde. Erst danach wurden Version und Datum in CFF und CodeMeta eingetragen.
- Abweichung vom vollständigen Abnahmeverfahren des Web-Skills: Diese begrenzte Fehlerkorrektur verändert die bereits gutgeheißenen Darstellungen nicht grundlegend. Die ausdrückliche Release-Vorbereitung und der Erhalt dieser Darstellungen gehen einer durch Dichtewerte ausgelösten Neugestaltung vor. Fehlgeschlagene Dichtekriterien bleiben dokumentiert. Der unabhängige Review wird nicht als vollständige UI-Abnahme ausgegeben.

### 2026-11-16 README und Entwicklungsgeschichte

- Anlass: Auftrag des Operators, den README wie vorgeschlagen zu überarbeiten, die Entwicklungsgeschichte ins Journal zu verschieben, zu prüfen, zu committen und zu pushen.
- Entschieden: Der englische README beginnt mit Forschungszweck und Einstieg. Unterstützte Daten, externe Dienste, Prüfgrenzen, Entwicklung sowie Lizenz und Zitation stehen in eigenen kurzen Abschnitten. Die ausführliche Funktionsliste, Tageschronik und Agentenchronik entfallen aus dem Einstieg.
- Geändert: `README.md` und dieser Eintrag. Historische Journaleinträge bleiben unverändert. Die Anwendung und ihr Prüfstand werden durch die Textänderung nicht verändert.
- Belege: Ausgangsfassung des README in `19f5832e14b6eca1e05efac0253901363039afeb`. Die folgenden Absätze sind aus dieser Fassung übernommen. Sie dokumentieren deren historische Aussagen, keine erneute Prüfung der damaligen Modellangaben. Relative Links sind an den neuen Ort angepasst.

- Belege der Prüfung: Alle relativen README-Verweise und Zielanker vorhanden, externe README-Links mit HTTP 200 erreichbar. Die Übernahme der historischen Absätze wurde gegen die Ausgangsfassung abgeglichen. Modultests bestanden, der feste Aufgabensatz erneut berechnet. Ein unabhängiger Agent las den Text und fand zwei Präzisierungen, beide übernommen: Inhalte statt Verfügbarkeit der Ansichten hängen vom Bestand ab, Änderungsmetadaten stehen in `hsa-letters.json` und nicht in jedem JSON-Derivat. Kein neuer Browser-Aufgabenlauf, da Anwendung und Daten unverändert sind.

#### Aus dem bisherigen README übernommene Entwicklungsgeschichte

> State on 2026-11-15: the start page, the start view, the letter list, the time view and the topics grid were rebuilt on 2026-11-14 and in the following night. On 2026-11-15 a refactoring removed the tutorial with its tour, the retired day and chronicle views and the unused research-path machinery from the code; old links to them still open. Later on 2026-11-15 a review of the parser against the Hugo Schuchardt Archiv and the Stefan Zweig Digital letters led to fixes (supplied date wording, further places of sending, all addresses, letters under one shelfmark with different dates), every view was brought under the shared rules of the design (one language key in every view, the basemap only on the map), and the fixed task set became a script. The interface of this state has not been accepted as a whole, and the form of the network is an open research question ([journal](journal.md)).
>
> GitHub Pages serves the `main` branch. The branch `feature/research-dashboards` (December 2025, phases 40 to 46 of its own journal) was merged into main on 2026-10-29 (`14b2d17`).
>
> CorrespExplorer began in October 2025 as HerData, a prototype for women in Goethe's correspondence (first commit `dbef54b`), and became a generic explorer for any CMIF file on 2025-11-26 (`9a01c32`). Christopher Pollin developed the tool with Promptotyping, a working practice for translating research data and their contexts, with LLM agents, into research artefacts that fit researchers’ purposes and ways of working ([Promptotyping: Von der Idee zur Anwendung](https://dhcraft.org/excellence/blog/Promptotyping/)). The harness was Claude Code. Where commits carry a co-author trailer, it names the coding agent: in 2025 mostly an unversioned "Claude", Claude Opus 4.5 from December 2025, Claude Opus 4.8 on the July 2026 licensing commit and Claude Opus 5.5 from October 2026. In November 2026 one further iteration was made for the completion of the paper on the Promptotyping method, with Claude Opus 5.5 and Claude Fable 5.2 in Claude Code: the tool now reads TEI letter records, loads an edition published as many files as one dataset, and shows postmarks, addresses, values inferred by the edition and letters recorded several times as what they are. On 2026-11-14 the operator decided that the tool becomes the viewing tool for the shared letter model of the project GOSSIP, with four large views over one selection ([journal](journal.md)). The project knowledge lives in [knowledge/](INDEX.md), and [CLAUDE.md](../CLAUDE.md) is the agent's entry point.
>
> Checking is layered. Verification runs the browser test runner `docs/test.html`, which loads CMIF fixture files through the production parser; there is no CI. Agentic review by LLM agents checked behaviour beyond the tests, among them a prompt for an external review ([review-prompt.md](../research-artefacts/review-prompt.md)), a code review round on 2026-10-02, a browser test of every view with Playwright on 2026-10-29 and, on the same day, an audit by subagents (function, pages, accessibility, design, code and documentation) with the fixes reviewed independently, and on 2026-11-05 a walkthrough of the researcher's path, live and locally, ahead of a workshop. Commit `29dfc15` is the state before the knowledge base was aligned with the Promptotyping document templates on 2026-10-28. The episodes in which output looked correct and was not are recorded in the [journal](journal.md).

### 2026-11-16 GitHub Pre-release veröffentlicht

- Anlass: Ausdrücklicher Auftrag des Operators, den zuvor vorbereiteten Release direkt anzulegen. Dieser konkrete Auftrag autorisiert Tag und Veröffentlichung für diesen Schritt.
- Geändert: Tag `v0.9.0` und [CorrespExplorer v0.9.0](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/releases/tag/v0.9.0) als veröffentlichter Pre-release am geprüften Commit `16eb8d5c4897b56c9595d29f950d4365d65a7fb5`. Der zuvor im Chat vorgelegte Release-Text wurde übernommen. README, Changelog und aktueller Plan nennen den veröffentlichten Stand.
- Belege: GitHub-Read-back bestätigt `isDraft=false`, `isPrerelease=true`, Tag-Ziel und Veröffentlichung am 2026-11-16 um 10:44:28 UTC. Der Prüfstand bleibt `reviewed`, die fachlichen Grenzen bleiben offen. Der Tag wird durch die anschließende Statuskorrektur der Dokumentation nicht verschoben.

### 2026-11-16 Startseite zählt bei erwähnten Personen die Briefe

- Anlass: Der Operator hat die offene Zählgröße von US-40 entschieden. Auf die Frage, ob die Startseite die Zahl der erwähnten Personen behalten soll, antwortete er „nein“ ([design.md](design.md#2026-11-16-zählgröße-bei-den-erwähnten-personen)).
- Befund: Die Zusammenfassung führt die verlangte Zahl bereits als `coverage.mentionsPerson`, ein neuer Zähler war nicht nötig.
- Geändert: `docs/js/start-figures.js` nennt bei „Erwähnte Personen“ die Briefe mit mindestens einer erwähnten Person. [specification.md](specification.md), [plan.md](plan.md), [design.md](design.md) und `CHANGELOG.md` unter Unreleased sind nachgezogen. Die veröffentlichte Version 0.9.0 und ihr Tag bleiben unberührt.
- Offen: Erwähnte Orte und Themen nennen weiter die Zahl der verschiedenen Orte und Themen.
- Belege (Research Coordination, nicht unabhängig gelesen, vom Operator nicht gesehen): `tests/browser/smoke.py` mit 20 von 20 Prüfungen, darunter der Vergleich von `examples.json` mit `start-summary.js`. `verification/task_set.py --browser` mit 35 übereinstimmenden Antworten, keiner Abweichung und 22 Aufgaben von Hand, US-40 liest „6.551“ von der Startseite ab. Die Startseite am lokalen Server gelesen, der Link lautet „Erwähnte Personen, 6.551 Briefe“.

### 2026-11-16 Lehren des Projekts in project.md

- Anlass: Ein fremder Leser stellte fest, dass die Lehren des Projekts nur als Vorfälle im Journal stehen. Dieselbe Lektüre lief für zwei Schwesterprojekte, die dieselbe Kernlehre unabhängig gezogen haben. Die koordinierende Session gab den Eintrag in Auftrag.
- Geändert: [project.md](project.md#was-das-projekt-gelernt-hat) hat den Abschnitt „Was das Projekt gelernt hat“ mit drei Lehren und dem Unterabschnitt „Geteilt mit Schwesterprojekten“. Die Konvention des Ordners sieht für Lehren keinen eigenen Ort vor.
- Befund: Die Lehre zu plausibel wirkenden Ansichten ist an den Einträgen vom 2026-11-14 und 2026-10-29 belegt. Der Eintrag vom 2026-10-28 belegt eine eigene Lehre zu Tests ohne Produktionscode. Die Lehre zum Bestand um eine Person ist im Umfang von [data.md](data.md#grenzen) eingetragen, der Literaturbezug nur als Verweis auf den ungeprüften Agentenbericht in [network-figures.md](network-figures.md).
- Belege: die genannten Journaleinträge und Abschnitte, vollständig gelesen. Die Aussagen über die Schwesterprojekte stammen aus der Lektüre ihrer Wissensordner vom 2026-11-16 und sind nicht nachgeprüft.
- Wer was tat: Ein Agent (Claude Opus 5.5 in Claude Code) prüfte die Stellen und schrieb den Abschnitt im Auftrag der koordinierenden Session. Die koordinierende Session schlug drei der zitierten Stellen nach. Nicht unabhängig gelesen, vom Operator nicht gesehen.

### 2026-11-28 Datierung, Filter und teilbare Ansichten

Der CMIF-Import und der vorberechnete HSA-Bestand unterscheiden eine fehlende Angabe zur Datierungssicherheit von einer ausdrücklich angegebenen Sicherheit. Die Ansichten verwenden dieselbe Zuordnung zur Jahresachse. Die URL hält auch die Netzwerkebene und die Themen-Treemap fest. Startseite und Explorer laden lokale Dateilisten über dasselbe Modul. Prüfergebnisse und Grenzen stehen in [testing.md](testing.md#modellprüfung-2026-11-28).

### 2026-11-28 Drei Ansichten und der Weg zum Briefbeleg

Anlass: Der Operator möchte das Instrument für die Arbeit mit Editionsdaten einsetzen und am ÖAW-Beispiel erklären, was beim Promptotyping aus der Erprobung folgt.

Geändert: Der Briefkalender öffnet bei Wahl eines Jahres, der Personenkreis passt sich dem Fenster an und die Themenanteile bilden jedes Thema einzeln ab. Suche, Sortierung und Navigation beanspruchen weniger Platz.

Belege: Beim 30. Dezember 1913 stimmen die vier Belege im Hugo Schuchardt Archiv nach Datum und Richtung mit dem Kalender überein. Die Prüfung am Schönbach-Bestand deckte einen fehlenden Empfangsort im Datenmodell auf. Nach der Korrektur enthalten Briefdetail und gefilterte Exporte Graz als Empfangsort des Briefs von 1911. Ergebnisse stehen in [testing.md](testing.md#gebrauchsprüfung-der-ansichten-2026-11-28). Die Abnahme am Bildschirm steht aus.

### 2026-11-28 Kopf der Netzwerkansicht

Der Operator beanstandete die gestapelten Bedienebenen. Die vier Personenansichten stehen jetzt als Textreiter über der Figur. Netzwerkstufe und Sprachwahl öffnen sich über einen Schalter. Die lokale Bedienprüfung umfasste 360 und 1366 Pixel Breite und den Tastaturrückweg mit Escape.

### 2026-11-28 Referenzstand und neuer Projekt-Vault

Der Referenzcommit `e0ca23ba2af450ca908319d09e042e57d7ddd7a6` hält den lauffähigen Explorer und seine Wissensbasis zusammen. Die [Vergleichsvariante](testing.md#prüffälle-am-material) verdichtet Beobachtungen und Quelltests für eine neue Session. Die Entscheidung über ihre Leitfrage steht aus.

### 2026-11-28 Kalender und Demonstration

- Befund: Eine XML-Auswertung der Versanddatierungen in `data/hsa/CMIF.xml` ergibt für 1913 genau 328 Tages-, drei Monats- und zwei Jahresangaben. Vier Briefbeschreibungen nennen den 30. Dezember.
- Korrigiert: US-34 unterscheidet den heutigen Briefkalender von der früheren Zeitansicht. Der Einstieg der Variante trennt die Exploration im Versuch von den bekannten Prüferwartungen.
- Belege: `calendarBuckets` in `docs/js/views/letters-calendar.js`, Einbindung in `letters-view.js`, [Prüffälle](testing.md#prüffälle-am-material). Projektinterne Prüfung durch Codex.

### 2026-11-28 Umfang der Jahresauswahl im Kalender

- Geändert: Über dem Briefkalender stehen die Zahl aller Briefe des gewählten Jahres und die Zahl mit genauem Tag in der aktiven Auswahl. Der bestehende Belegzugang zeigt die Briefe ohne genauen Tag.
- Belege: US-34, `calendarBuckets` und der Browser-Modultest in `docs/js/tests/test-letters.js` mit HSA 1913 und der eingehenden Teilmenge vom 30. Dezember.

### 2026-11-28, ein Brief mit wechselnder Perspektive

Anlass: Der Operator empfand die gleichzeitig gezeigten Grafiken als zu komplex. Geändert: Die Startseite zeigt den Brief und jeweils Orte, Personen oder Zeit. Beleg: Der Browserdurchlauf in `tests/browser/smoke.py` wechselt alle drei Ansichten und prüft die Briefadresse. Ausgangsstand: `c3c98d1`.

### 2026-11-28, CMIF-Datei als Einstieg

Anlass: Der Operator wollte das Werkzeug für eigene Editionen öffnen und das Archiv als Beispiel kennzeichnen. Geändert: Dateiauswahl im Kopf, kompakte Quellenangabe am Brief, größere Karte und direkter Zugang zum bestehenden Dashboard. Ausgangsstand: `621abea`.

### 2026-11-28, Dashboard als Einstieg

Anlass: Für die Exploration sollen Personenkreis, Karte und Zeit gleichzeitig die Auswahl zeigen. Geändert: Der öffentliche Einstieg öffnet die vorhandene Arbeitsübersicht. Ihr neuer Dateiöffner nutzt den bestehenden Import. Der nächste Promptotype bleibt als gesonderte Variante geplant. Ausgangsstand: `68a5142`.

### 2026-11-28, zwei Briefwechsel auf gemeinsamer Zeitachse

Anlass: Der Operator möchte Schuchardts Briefwechsel mit Lacombe und Urquijo am Einzelbeleg vergleichen. Geändert: Vergleichsansicht mit gemeinsamer Skala, Schreibrichtung und Jahresauswahl. Prüfkriterien in [Abnahme am Material](testing.md#prüffälle-am-material). Ausgangsstand: d93f3e2.

### 2026-11-28 Gemeinsames Jahr als Vergleichseinheit

Anlass: Der Operator will 1913 bei beiden Briefwechseln öffnen und den Erkenntnisgewinn des nächsten Promptotype nachvollziehen. Befund: Die vorige Fassung (`02dce30`) koppelte die Auswahl eines Jahres an einen einzelnen Partner. Entschieden: Das Jahr gilt für beide Paare, die Rolle wird relativ zu Schuchardt gezählt, die Einzelbriefe bleiben je Paar prüfbar. Der Wechsel auf 1912 liefert eine Gegenprobe mit abweichendem Richtungsverhältnis. Belege: [Ausgangsfrage und Rekonstruktion](project.md#ein-jahr-in-zwei-briefwechseln), [am CMIF nachgezählte Richtungen](testing.md#briefwechselvergleich-im-hsa).

### 2026-11-28: Jahresvergleich im Personenbereich

Anlass war die getrennte Darstellung von Korrespondenzpartnern und Briefaufkommen im Forschungswerkzeug. Der Auftrag verbindet zwei Briefwechsel auf derselben Jahresskala. Die Vergleichsfigur gehört in den vorhandenen Personenvergleich. Die Gegenzählung gegen den Bestand und die Grenzen der Jahreszuordnung stehen in [testing.md](testing.md#jahresvergleich-der-briefwechsel). Die fachliche Abnahme am Bildschirm ist offen.

### 2026-11-28 Gemeinsamer Raum-Zeit-Renderer

Der Auftrag fasst die drei Kartenimplementierungen zusammen und erhält die vorhandenen Belegwege. Atlas und Editionsvergleich teilen die Punktzeichnung. Der klassische Explorer zeichnet seine Jahresprofile über denselben Renderer. Die Browserprüfung verfolgt Graz 1913 bis zum Originalbrief und überprüft den Editionsvergleich mit dem Ortskonflikt in Habrovan, zwei gleichdatierten Nachweisen und dem unkartierten Brief. Die unabhängige Durchsicht fand einen mobilen Überhang in der Kopfzeile des Atlas. Bestand, Import und Filter sind in der korrigierten Kopfzeile auch bei 360 Pixeln erreichbar. Einzelheiten stehen in [atlas.md](atlas.md), [edition-cube.md](atlas.md#schönbach-in-zwei-editionen) und im Test `spacetime_evidence`.

### 2026-11-28 Gemeinsame Arbeitsfläche für Raum und Zeit

Die nächste lokale Fassung verbindet den Start mit mehreren Beispielen, den Bestandsimport und eine Arbeitsfläche mit den Ansichten Raum und Zeit. Beide nutzen dieselbe Auswahl, ihre Darstellungen lassen unterschiedliche Nachweise zu. Die unabhängige Prüfung fand überlagerte Zählungen in der 2D-Karte. Die Karte priorisiert seither die Zahlen ausgewählter und großer Marken. Der Katalog stammt aus dem offiziellen CMIF-Verzeichnis, die Briefdaten aus der gewählten Quelle. Der Einstiegs- und Prüfpfad steht in [atlas.md](atlas.md). Der neue Stand steht zur Rückmeldung bereit.

### 2026-11-28 Verknüpfte Auswahl als Entwurfsreferenz

Anlass: Rückmeldung zur klassischen Explorer-Übersicht mit gewähltem Zeitraum. Befund: Zeit, Personen, Orte, Sprachen und Themen reagieren auf dieselbe Auswahl und zeigen den Gesamtbestand als Bezug. Die [Entwurfsnotiz](design.md#startansicht-des-explorers) hält die Interaktion für spätere Fassungen fest. Belege: Bildschirmfoto des Operators und `docs/js/views/overview-view.js` im Stand `5f28d4f`.

### 2026-11-28 Darstellung nach Bestandsprofil

Anlass: Die Fassung soll mit Zeit beginnen und Karte sowie Raum–Zeit nach Bestand anbieten. Befund: Die Briefliste allein verdeckt bei Schönbach Zeitabstände und Unterschiede zwischen den zwei Briefwechseln. Die lineare Achse zeigt die fünf Briefnachweise als einzeln anwählbare Marken. Bei Bullinger 1545 verteilen sich die zuweisbaren Nachweise auf Monate, bei Schuchardt auf Jahre. Ein Umschalter verbindet die Darstellungen und erhält die Auswahl. Die Bullinger-Live-Abfrage lieferte 310 Nachweise, davon 247 mit Monatszuweisung. Wiederholte API-Aufrufe stießen auf Ratenbegrenzung. Das fertige Monatsprofil wurde unabhängig davon mit einem temporären XML-Auszug aus dem Originalexport und dessen 247 auf 1545 datierten Nachweisen geprüft. [Bestandsregeln und Prüffälle](atlas.md#prüffälle-für-die-wahl-der-darstellung).

### 2026-11-28 Kartenfläche und Zählung im Atlas

Anlass war die Rückmeldung zur Kartenfläche und zu den Bedienebenen. Befund der Kuration gegen das Projekt: In 2D sind die Ortskreise einfarbig. Die Kartenabdeckung bezieht sich auf den voreingestellten geografischen Rahmen. Ein lesender Agent hat den Unterschied zwischen Koordinatenabdeckung und geografischem Rahmen am Hugo Schuchardt Archiv nachgezählt. Geändert wurden die Beschreibung des laufenden Atlas und der [Kartenentwurf samt Abnahmeaufgaben](atlas.md#2d-karte-im-lokalen-atlas). Belege im Stand `9295148` sind `docs/js/atlas.js`, `docs/js/atlas-data.js` und `docs/js/spacetime-renderer.js`. Die Anwendungssuite bestand.

### 2026-11-28 Flächige 2D-Karte und nachprüfbare Abdeckung

Der lokale Atlas verwendet die vendorte MapLibre-Bibliothek für die 2D-Karte. Die Oberfläche unterscheidet Auswahl, weltweit kartierbare Nachweise und Nachweise im Kartenfenster. Im HSA ergeben sich 11.576 Nachweise, davon 10.333 mit Koordinate und 1.243 ohne. 420 der kartierbaren Nachweise lagen außerhalb der früheren festen Geografie. Dieser Wert ist eine Referenz für den alten Rahmen. Der sichtbare Bestand der neuen Karte ändert sich mit dem Bildfenster. Der Erstlesetest führte zur Beschriftung der Gruppenringe und zur Bezeichnung „Bestand laden“. Die Funktionsprüfung verfolgte Graz 1913 aus der Karte bis zum Editionslink und zur Koordinatenquelle, auch bei schmaler Ansicht. Die gemeinsamen Atlas-Prüfungen und die automatisierten Aufgaben des bestehenden Explorers bestanden. Die Prüffälle für Grundkartenwechsel und Fallback stehen in `tests/browser/smoke.py`. [Arbeitsfläche und Prüfkriterien](atlas.md#2d-karte-im-lokalen-atlas).

### 2026-11-28 Zwei Absendeorte in einem räumlichen Arbeitsbereich

Die Schrägansicht und die Draufsicht nutzen jetzt einen Eintrag im Arbeitskopf. Der HSA-Prüffall vergleicht Graz und Wien als Stadt zwischen 1907 und 1913. Nachgezählt in `docs/data/hsa-letters.json` ergeben sich für die ausgewählten Ortskennungen 529 und 22 Briefnachweise im Zeitraum sowie 59 und 4 im Jahr 1913. Eine zweite, in der Edition ebenfalls Wien genannte GeoNames-Kennung ist im gelieferten Koordinatencache dem Wienfluss zugeordnet. Der Browser prüft beide Bezeichnungen, den ausgewählten Zeitraum, den Grazer Editionslink und die Kamera beim Perspektivwechsel. Die User Story steht in [specification.md](specification.md#vergleich-von-zwei-absendeorten-im-atlas).

### 2026-11-28 Bestandssuche, Atlas-Auswahl und gemeinsames Vergleichsjahr

Die Kuration glich die Beschreibung des Atlas mit dem Jahresprofil und den getrennten Auswahl- und Punktexporten in `fce9bfb` ab. Die [Atlas-Fassung](atlas.md#bestandssuche-und-weitere-ansichten) dokumentiert den Katalogbefund aus dem Browser und die Voraussetzungen aus der CMIF- und API-Dokumentation. Die Spezifikation führt Autocomplete und das Briefwechselregister als Vorschläge mit Abnahmekriterien. Der Plan berücksichtigt die tatsächlichen Verbraucher der Favicon- und Korpusdateien.

Der separat gesicherte Briefwechselvergleich `a9a666a` hält das Vergleichsjahr für beide Paare fest. Zwei Browserläufe prüften die Editionslinks, Schreibrichtungen und Bedienwege an der mitgelieferten Quellenfassung. Die [Testdokumentation](testing.md#atlas-und-briefwechselvergleich-2026-11-28) hält den Prüfstand und die Grenzen fest.

### 2026-11-28 Bestandsfindung und weitere Atlas-Ansichten

Der Auftrag setzt die Katalogsuche auf der Startseite und die datenabhängigen Forschungsansichten um. Eine katalogisierte Quelle lässt sich vor dem API-Aufruf wählen. Der Personenmodus erzeugt eine rollenbezogene Abfrage. Fällt eine Folgeseite aus, lässt der Atlas die bereits geladenen Nachweise als Teilbestand offen und nennt die Abdeckung unter Datenlage. Das Briefwechselregister nutzt die vorhandene Belegtabelle. Der Bestandsvergleich hält Nachweise je Quelle und gemeinsame Normdaten getrennt fest. Erwähnungen und Ortsverbindungen erscheinen entsprechend den Daten. Die [Spezifikation](specification.md#bestandsfindung-und-zusätzliche-atlas-ansichten) nennt die Bedingungen und die [Prüfnotiz](testing.md#bestandsfindung-und-atlas-ansichten-2026-11-28) die Referenzfälle.

### 2026-11-29 Bereinigung des klassischen Explorers

Die ausgeblendeten Kennzahlen der alten Seitenleiste wurden nach der Datenauswahl noch berechnet. Ihre Aktualisierung, das HTML und die zugehörigen CSS-Regeln sind entfernt. Die Datenlage der Übersicht nutzt weiter dieselben Zählungen. Der Vergleich setzt seinen Modus vor der Navigation. Zuvor wurde nach der Navigation ein verborgener Knopf ausgelöst. Die Moduswechsel und die Wiederherstellung der Zeiträume prüft `classic_comparison_navigation()` im Browser. Der [Aufräumplan](plan.md#aufräumen) führt die getrennten nächsten Umbauten an Briefwechsel, Import, Filterzustand, Belegen und öffentlichen Seiten.

### 2026-11-29 Gemeinsame Auswertung der Briefwechsel

Atlas, klassischer Personenvergleich und HSA-Demo bilden ihre Jahresreihen und die Belegauswahl aus `exchange-analysis.js`. Das Modul erhält die Beteiligtenkennungen der jeweiligen Ansicht und verwendet Versand- und Empfangsrollen. Briefe ohne eindeutiges Jahr bleiben als Gruppe erreichbar. Beide Schreibrichtungen in einem Nachweis zählen je Paar einmal und erhalten eine eigene Kategorie. Der Quellenvergleich in `tests/browser/briefwechsel.py` liest die HSA-CMIF-Datei und prüft daraus beide Richtungszahlen und die Mitgliedschaft der einzelnen Beleggruppen. Die noch offenen Schritte stehen im [Aufräumplan](plan.md#aufräumen).

### 2026-11-29 Gemeinsamer Import und Filterauswertung

Atlas und klassischer Explorer verwenden dieselbe Importgrenze und dieselben Briefprädikate. Der klassische Explorer hält seine Filter im State Manager. Im Atlas verwenden Ansicht, Export, Adresse und Verlauf dieselbe Auswahl. Die bestehenden Direktlinks und die Herkunft der importierten Nachweise sind Teil der [Prüfung](testing.md#import-filter-und-verlauf). Der [Aufräumplan](plan.md#aufräumen) führt die offenen Arbeiten an den Belegen und öffentlichen Einstiegen.

### 2026-11-29 Gemeinsame Briefbelege

Atlas, klassischer Explorer und HSA-Demo zeigen Versanddatum, Orte und Herkunft über eine gemeinsame Komponente. Der Editionslink bleibt von der Metadatenquelle getrennt. In der unabhängigen Bildschirmprüfung lag der Editionslink am Kartenpunkt zunächst unter dem sichtbaren Ausschnitt. Der Beleg öffnet nun oben und stellt den Editionslink vor die technischen Herkunftsfelder. Die [Prüfung](testing.md#gemeinsame-briefbelege) hält die Fälle am Original fest.

### 2026-11-29 Zeichenarbeit der Raum-Zeit-Ansicht

Die Kameramessung trennt die Zeichnung während der Bewegung vom erneuten Aufbau der interaktiven Ansicht. Der klassische Explorer zeichnete bei einer Folge von Mausradereignissen mehrfach pro Bild. Der Atlas ersetzte beim Kamerastopp auch die unveränderten Trefferflächen und verlor dabei den Fokus. Die Korrektur hält die Trefferflächen im Dokument, bündelt Radereignisse und verwendet den Pfad der Länderumrisse erneut. Der unabhängige Nachtest öffnete den Editionsbeleg für Graz 1913 aus Atlas und klassischem Explorer. [Messablauf und Nachweise](testing.md#kamerabewegung-in-raum-und-zeit)

### 2026-11-29 Gemeinsamer öffentlicher Einstieg

Die Startseite führt Katalog, Beispielbestände und klassische Vorschau zusammen. Die ältere Startadresse erhält Parameter und Fragment. Atlas und klassischer Explorer verwenden dieselbe Wortmarke und dieselben Projektlinks. Beide bieten Export neben der Auswahl an. In der unabhängigen Prüfung fehlte der Fokus auf die Vorschau bei alten Beispielbrief-Links und das Atlas-Exportmenü ragte bei schmalem Fenster aus dem Bild. Die Vorschau öffnet jetzt am Inhalt, das Exportmenü bleibt innerhalb des Fensters. [Browserprüfung](testing.md#öffentliche-einstiege-und-seitenrahmen)

### 2026-11-29 Gemeinsame Filterseitenleiste

Atlas und klassischer Explorer verwenden dasselbe Panel mit Jahresfeldern, Fokusführung und Rücksetzknopf. Die früheren separaten Fenster der klassischen Symbolschiene entfallen. Die Filter beider Arbeitsbereiche behalten ihre fachliche Bedeutung und den Bezug zur Auswahl. Der Atlas nennt gesetzte Personenrollen in der Auswahlzeile. [Browserprüfung](testing.md#gemeinsame-filterseitenleiste)

### 2026-11-29 Mobile Zeitansicht

Die Sprachwahl und die Erläuterung der Datierungsmarken teilen sich auf schmalen Fenstern einen Aufklapper. Bei einem Filter genügt die Entfernen-Schaltfläche seiner Marke. Senkrechtes Wischen am Jahresprofil scrollt die Ansicht. Die gemeinsame Legende und der Belegweg aus der Grafik sind in [Testing](testing.md#mobile-zeitansicht) geprüft.

### 2026-11-29 Schönbach in zwei Editionen

Der Atlas führt über einen belegten VIAF–GND-Abgleich in die beiden Quellen. Der Datierungswiderspruch eines HSA-Briefs erscheint mit getrennten Quellenlinks im Vergleich und im Beleg. Die Jahresskala verwendet das CMIF-Datum. [Browserprüfung](testing.md#schönbach-in-zwei-editionen)

### 2026-11-29 Wählbare Datierung im Schönbach-Vergleich

Die Datierung des HSA-Konfliktbriefs lässt sich zwischen CMIF und Editionsanmerkung wechseln. Die Wahl wirkt auf die gemeinsame Auswahl und Jahreszählung. Beide Datierungen, ihre Quellen und die angewandte Lesart stehen im Export am Brief. [Browserprüfung](testing.md#datierungswahl-im-schönbach-vergleich)

### 2026-11-29 Kompakter Schönbach-Vergleich im Atlas

Die Bestandszeilen zeigen den Gesamtwert mit aufklappbaren Rollen. Die Jahresnachweise und die Datierung sind mit Listen- und Kalender-Icon erreichbar. Die Datierungswahl bleibt beim Aktualisieren geöffnet. [Darstellung](design.md#bestandsfindung-und-zusätzliche-atlas-ansichten) [Browserprüfung](testing.md#datierungswahl-im-schönbach-vergleich)

### 2026-11-29 Such- und Importstart mit realen Jahresprofilen

Die Startseite bündelt die Such- und Importwege. Die drei gleich aufgebauten Jahresprofile öffnen das markierte Jahr im Atlas. Nachweise ohne eindeutiges Versandjahr bleiben an der Achse sichtbar. [Prüfung](testing.md#jahresprofile-und-cmif-import-auf-der-startseite)

### 2026-11-29 Lokaler Vergleich der Einstiege

Jahresprofil, Briefwechsel und Briefregister wurden mit denselben Beispieldaten an drei Breiten geprüft. Der unabhängige Erstgebrauch erreichte einen Editionsbrief aus der HSA-Jahresauswahl. Das Exportmenü nennt nach der Durchsicht die tatsächliche Ausgabemenge. [Prüfung und Quellen](interface-study.md).

### 2026-11-29 Historischer Einstieg für eigene Daten

Auf Wunsch des Operators nimmt die lokale Vorschau die Startseite aus Commit `3bd0c28` als Vorlage. Der Dateiimport läuft im aktuellen Atlas. [Umsetzung und Prüfung](interface-study.md#entscheidung-zur-startseite-am-29-november-2026).

### 2026-11-29 Gemeinsame Navigation der lokalen Vorschau

Start, Atlas und Projektinformation nutzen einen gemeinsamen Projektrahmen nach DoCTA und den DHCraft-Brand-Assets. Die drei Beispielbestände öffnen konkrete Forschungsperspektiven. [Umsetzung und Prüfung](interface-study.md#projektkopf-fußzeile-und-beispielzugänge).

### 2026-11-29 Briefliste und mengengetreuer Export

Die lokale Vorschau öffnet den Graz-Nachweisweg und exportiert die Treffer der jeweils geöffneten Liste. Die [Prüfung des Lesepfads](interface-study.md#lesepfad-und-export-der-auswahl) gleicht beide Exportformate mit den IDs der Oberfläche ab.

### 2026-11-29, kuratierte Bestandszugänge und Briefliste

- Anlass: lokale Bildschirmprüfung für Graz, eigene CMIF-Dateien und den Editionsvergleich.
- Geändert: Forschungsfragen beim Einstieg, sichtbare Teilmenge bei seitenweiser Anzeige, Quellenangabe für den Schönbach-Nachlass und Rückkehr zum Öffner der Grazer Liste nach Mausklick in WebKit.
- Belege: Lesepfad in Firefox und WebKit, unabhängige Sichtprüfung bei 360 und 1280 Pixel Breite. Die historische Logodatei bleibt außerhalb des öffentlichen Verzeichnisses.

### 2026-11-29, statische Webfassung zur lokalen Abnahme

- Anlass: Übernahme von Projektkopf, Fußzeile, Dateiimport und vier Bestandsfragen in die statische Auslieferung.
- Geändert: DHCraft-Marke am Einstieg, eine Aktion für die Briefe der Auswahl, direkte Beschriftung der einzelnen Raum-Zeit-Marke und Markierung des Einzeljahrs an der Achse.
- Belege: unabhängige visuelle Prüfungen der Startseite und des Weges zur Quelle, Browserdurchgänge mit Größen zwischen 360 und 1920 Pixeln, Abgleich der CSV- und JSON-IDs beim Editionsvergleich und bei lokalen Dateien. Die statische Fassung liegt zur fachlichen Abnahme vor.

### 2026-11-29, Einstieg und Tastaturbedienung der Briefliste

- Anlass: Prüfung der statischen Fassung und Aufräumen nach der Übernahme der Studienoberfläche.
- Geändert: Ortsdaten werden beim Öffnen eines Bestands und die Kartenbibliothek bei der ersten Draufsicht angefordert. Die Studienfassung übernimmt die Layoutregeln der Webfassung. Die mobile Briefliste öffnet bei der ersten Zeile. Wer weitere Briefe lädt, erreicht den ersten neuen Nachweis per Tastatur.
- Belege: Netzwerkprüfung im lokalen Browser, Exportabgleich mit check-reading.mjs und Prüfung von Einstieg, Briefauswahl und Projektinformation mit axe-core.

### 2026-11-29, Wissensstand der statischen Webfassung

[CorrespExplorer als Forschungswerkzeug](research-workspace.md) ordnet Datenbasis, Lesepfade und Prüfergebnisse dem Code-Stand `7c7acc8` zu und benennt die offenen fachlichen Fragen.

### 2026-11-29, Briefliste neben der Raum-Zeit-Karte

Die Browserprüfung reproduzierte die unter die Karte gerutschte Briefliste für Graz 1885 bis 1913. Karte und Liste teilen sich auf breiten Bildschirmen eine Zeile. Die Zeitachse zeigt den gewählten mehrjährigen Zeitraum eines Orts. Eine Jahreswahl öffnet dieselben Belege wie die jeweilige Kartenmarke. In der mobilen Zeitansicht lassen sich einzelne Jahre ebenfalls über ein Auswahlfeld filtern. Die gemeinsame Briefliste sortiert nach Datum. Beim Schließen eines Chronologiedetails kehrt der Fokus zum auslösenden Element zurück. Abläufe und Grenzen der Nachprüfung stehen in [Testing](testing.md#browserprüfung-der-briefauswahl).

### 2026-11-29, Raum-Zeit-Grafik mit eigener Briefvorschau

Nach dem markierten Bildschirmbild wurde der Entwurf mit großem Kartenbereich und gemeinsamem Briefpanel unter der Grafik freigegeben. Die vorherige Anordnung in zwei Spalten entfällt in der Schrägansicht. Die Jahresmarken zeigen eine auswählbare Vorschau. Gleiche Metadaten werden in der Briefliste zusammengefasst. Die lokale Prüfung in `research-artefacts/interface-study/check-reading.mjs` kontrolliert, dass die Karte beim Öffnen der Briefliste ihre Breite behält und die Jahresvorschau die richtige Teilmenge öffnet.

### 2026-11-29, Absendeorte und Personennetz für Graz und Wien

Das HSA-Beispiel für 1913 verknüpft die Karte mit dem Personennetz der Wahl. Die Briefbelege werden aus dem gemeinsamen Index der Briefwechsel geöffnet. Im gebündelten CMIF fehlen Empfangsorte, daher beruht die Karte auf den belegten Absendeorten. Der Browserprüffall steht in [Testing](testing.md#karte-und-personennetz).

### 2026-11-29, Wissensstand des gekoppelten Ortsvergleichs

Die Projektübersicht berücksichtigt den Raum-Zeit-Umbau in `439d8d2` und den Ortsvergleich in `48cc894`. XML und abgeleitetes JSON bestätigen die fehlenden Empfangsorte in der Grazer und Wiener HSA-Auswahl. Die ältere Aussage über fehlende Empfangsorte wurde auf das HSA eingegrenzt. Der Schönbach-Nachlass liefert ein Gegenbeispiel. Der [Entwurfsbefund](design.md#visuelle-studien-zum-vergleich) und der [Prüfstand](testing.md#karte-und-personennetz) machen Bildstudien und gebaute Funktionen auffindbar.

### 2026-11-29, Einstieg in den Grazer Ortsvergleich

Das Grazer Zeitprofil verlinkt den Vergleich mit Wien. Der Rückweg öffnet Graz 1913 im Zeitprofil. Die [Browserprüfung](testing.md#karte-und-personennetz) beginnt deshalb am sichtbaren Einstieg und schließt mit dem Rückweg.

### 2026-11-29, Bestandsübergreifende Zeitansicht

Das Zeitprofil trennt die Auswahl von der Brieföffnung. Jahr und Briefzahl stehen an der Marke, die Jahreswahl vor der Grafik. Die Gesamtansicht bietet auf Wunsch Sprach- oder Bestandsgruppen. Thema, genaues Datum und Datenabdeckung sind über ihre jeweiligen Bedienelemente erreichbar. Der [Lesetest](testing.md#überarbeitetes-zeitprofil) verwendet Grazer Nachweise und einen CMIF-Import. Die Zeitansicht ist der erste geprüfte Arbeitsbereich für dieses Bedienmuster.

### 2026-11-29, Datenzeichen als Einstieg in die Beispiele

Die Rückmeldung zum Bildschirmbild benannte zu viel Text und zu viele Ebenen. Die Atlas-Startseite bündelt deshalb Titel, Grafik und Ziel in einem Link je Beispiel. Datenprofile und Schönbach-Zählungen werden aus den Auswertungsfunktionen des Atlas erzeugt. Die [Browserprüfung](testing.md#datenvorschauen-am-atlas-einstieg) bestätigt Startwege und Datenzeichen.

### 2026-11-29, Auswahl direkt in den Beispielgrafiken

Nach der Rückmeldung zu den Begriffen und Farben entfällt der Untertitel. Eine gemeinsame Legende erklärt die Farbbedeutungen. Die Vorschauen lassen Versandjahr oder Datierungsgrundlage wählen. Briefzahl und Verweis beziehen sich auf denselben Zustand. Der [Lesetest](testing.md#datenvorschauen-am-atlas-einstieg) prüft den Weg von der Auswahl in der Vorschau bis zur entsprechenden Menge im Atlas.

### 2026-11-29, Ebenen und Trennlinien in Such- und Belegdialogen

Die markierte Bildschirmaufnahme des Katalogs führte zu einer kompakteren Suche. Zeitraum und Abrufinformationen bleiben zugänglich, der Ladebutton benennt die Auswahl. Ein unabhängiger Lesetest bestätigte den Weg am Desktop und auf dem Handy. Die gleiche Gestaltungsregel gilt in Personensuche, Briefliste, Datenlage und Editionsvergleich. Beim Schließen eines direkt geöffneten Katalogs kehrt der Fokus zur sichtbaren Bestandssuche zurück.

### 2026-11-29, Symbolaktionen im Katalog

Nebenaktionen im Katalog verwenden Kalender und Information. Suche, Treffer und Ladeaktion bleiben ausgeschrieben. Die Beschriftungen der Symbole sind bei Tastaturfokus und beim Zeigen sichtbar. Antippen öffnet den jeweiligen Bereich. Die gesetzten Jahresgrenzen bleiben auch im eingeklappten Zustand sichtbar.

### 2026-11-29, Zeitachse im öffentlichen Katalogeinstieg

Der Arbeitsstand des Einstiegs unter `index.html` wurde separat geprüft. Die Bestandsreihen verwenden eine gemeinsame Jahresachse. Import und Katalog sind im Kopf erreichbar. Bei Ausfall der Profildaten bleiben die direkten Bestandslinks erreichbar. Der Atlas-Einstieg mit Uploadfläche und vier Beispielen bleibt unter `atlas.html` erreichbar. Der [Prüfpfad](testing.md#jahresprofile-und-cmif-import-auf-der-startseite) kontrolliert reale Bestandszahlen und Übergänge.

### 2026-11-29, Atlas-Werkzeugleisten und Promptotyping-Handoff

Anlass war die Übertragung des Symbolmusters im Katalog auf Zeit, Raum–Zeit und Briefwechsel. Die Ansichten verwenden kompakte Nebenaktionen mit Tooltips. Die Jahresgrafik und das Filterpanel übernehmen die frühere zusätzliche Jahreswahl. Der Briefwechsel setzt die Grafik direkt nach der Jahreswahl und lässt sich über ein Symbol wieder auf eine Reihe reduzieren. In WebKit blieb die Auswahl mit langen Korrespondenznamen nach Korrektur innerhalb der mobilen Seite.

Die unabhängigen Durchsichten bestätigten die Schritte in den Beispielen und benannten unklare Beschriftungen und die Unterschiede im Auswahlumfang. Diese Unterschiede stehen beim [Ortsvergleich](research-workspace.md#graz-und-wien-1913). Kuration gegen Daten, Code und gerenderte Oberfläche. Der [Prüfabschnitt](testing.md#symbolaktionen-und-dichte-im-atlas) hält die Browserbelege und offenen Prüfungen fest, der [Wiedereinstieg](research-workspace.md#wiedereinstieg) führt zur nächsten Sitzung.

### 2026-11-29, Bildschirmprüfung bei 200 Prozent Zoom und Veröffentlichung

- Anlass: offene Bildschirmprüfung der Atlas-Ansichten bei 200 Prozent Zoom und mit Screenreader, danach der Auftrag des Operators, das CorrespExplorer-Logo statt der DHCraft-Marke in den Einstieg zu setzen und den verbesserten Stand auf GitHub Pages zu bringen.
- Befund: Bei echtem Chrome-Zoom bleiben alle fünf Forschungswege mit der Tastatur bedienbar. Die Raum–Zeit-Marken standen in Datenreihenfolge im Tab-Gang, die Briefliste war bei 325 CSS-Pixel Höhe ein zu kleiner innerer Scrollbereich. Zwei unabhängige Leser fanden ein abgeschnittenes Export-Menü am Handy, eine verklebte Quellenangabe, eine veraltete Briefwechselwahl und einen leeren Bestandskopf im JSON-Export, alle nachgestellt.
- Korrigiert: Tab-Folge der Marken, Höhe der Briefliste auf niedrigen Bildschirmen, Verankerung des Export-Menüs, `citationText()` im Parser, Briefwechselwahl nach „Vergleich entfernen“, `dataset` im Atlas-JSON, zugänglicher Name von „4 in 1900“, Werkzeuglogo im Einstieg mit Herkunftsvermerk.
- Verworfen: die Meldung fehlender Tooltips bei Fokus. Die Tooltips sind Pseudo-Elemente und erschienen auf den Bildschirmfotos.
- Nicht geprüft: ein Screenreader, weil auf dem Prüfrechner keiner mit prüfbarer Sprachausgabe installiert ist.
- Belege: [testing.md](testing.md#bildschirmprüfung-bei-200-prozent-zoom-2026-11-29), Modultests, Offline-Smoke, Aufgabensatz und `check-reading.mjs` in drei Browsern auf dem korrigierten Stand.

### 2026-11-29, Kritische Durchsicht mit 30 Prüfern

- Anlass: Auftrag des Operators, die veröffentlichte Fassung von 30 kritischen Subagents prüfen zu lassen und das Feedback kontrolliert einzuarbeiten.
- Befund: 146 Befundgruppen, darunter Verlauf und Teilen, Benennung der Zähleinheit, die Schönbach-Farben und die Lesbarkeit der Raum–Zeit als Messinstrument als häufigste Gestaltungsfragen. Von zwanzig nachgestellten Fehlerkandidaten bestätigten sich dreizehn.
- Korrigiert: Zeitgrafik (Escape und Ansage eines Zeitraums), feste Vorschauzeile in Raum–Zeit, Menüs der Werkzeugleiste, Fokus auf Kartenmarken im Ortsnetz, Netzhinweis, Statusregion im Accessibility-Baum, gesperrter Briefknopf, Kartenstatus im Export, Pluralformen, Randbeschriftungen der Säule, Hinweis von explore.html ohne Parameter. Vier Korrekturen waren nach der ersten Fassung widerlegt und wurden an der Ursache nachgezogen.
- Verworfen: die Meldungen zum Editionslink neben „Metadatenquelle öffnen“ und zum offenen Importdialog. Beide ließen sich nicht als Fehler bestätigen.
- Belege: [testing.md](testing.md#kritische-durchsicht-mit-30-prüfern-2026-11-29), [Befundliste](../research-artefacts/review-2026-11-29/README.md), offene Punkte in [plan.md](plan.md#kritische-durchsicht-mit-30-prüfern-2026-11-29).

### 2026-11-29, Bestandssuche, gemeinsame API-Taktung und Kuration

- Anlass: Der Operator ließ die Beispiele des Atlas-Einstiegs durch eine Bestandssuche über die correspSearch-API ersetzen. Danach gab er den Auftrag, Suche, Refactoring, Fehlerbehebung und Kuration in dieser Reihenfolge zu erledigen. Die Variante `next-promptotype` durfte nach der Übernahme entfallen.
- Befund: Die API kennt keine Namenssuche und begrenzt schnelle Abfragen mit 429 ohne CORS-Kopf. Jahrzehntzählungen überlappen bei Datumsspannen. lobid rankt Namen nicht nach Briefen.
- Entschieden: Suche über lokale Verzeichnisse und lobid mit BEACON-Abgleich, Zählung je Treffer und Jahrzehnt bei correspSearch, eine gemeinsame Taktung für alle Abfragen. Die Variante ist in `atlas.md`, `interface-study.md`, `project.md` und `testing.md` übernommen und gelöscht.
- Verworfen: eigene Wiederholungslogik je Modul. Die Prüfung blieb ohne lobid, nachdem die Probeabfrage abgelehnt wurde.
- Belege: [testing.md](testing.md#bestandssuche-und-zweite-fehlerrunde-2026-11-29), [design.md](design.md#bestandssuche-im-einstieg), Modultests, Smoke, Aufgabensatz und Lesepfad in drei Browsern.

### 2026-11-29, Personenregister der Bestandssuche und Kuration

- Anlass: Der Operator gab Push und den Bau eines lokalen Personenregisters frei („ja, push und lobid-index bauen“) und rief danach „curate & distil“ auf.
- Befund: lobid fand live bekannte Personen nicht. Eine unabhängige Durchsicht der Wissensbasis fand widersprüchliche Angaben zur Personenquelle, auch auf `about.html`, dazu Reste der Beispiele und der Variante sowie eine fehlende Story.
- Entschieden: Register aller GND-Personen mit Briefen in correspSearch als mitgelieferte Datei, Rangfolge der zu zählenden Kandidaten per Heuristik, gescheiterte Zählungen bleiben als „Briefzahl offen“ wählbar. Die Story der Bestandssuche steht als Vorschlag in der Spezifikation.
- Korrigiert: `design.md`, `about.html`, `context-maps/js.md`, `plan.md`, `research-workspace.md`, `interface-study.md`, `atlas.md`, `project.md`, `specification.md` und `testing.md` an den Code angeglichen. Kuration gegen das Projekt und unabhängige Durchsicht. Gegen externe Quellen wurde nicht neu geprüft.
- Belege: [testing.md](testing.md#bestandssuche-und-zweite-fehlerrunde-2026-11-29), Smoke-Prüfung des Registers, Browserlauf mit „Goethe“, „Gauß“, „Bessel“ und „Schuchardt“.

### 2026-12-12 Rollen bei gemeinsamen Kennungen

Anlass war die Übernahme des Bestandsvergleichs. In der lokalen Prüfung erhöht die Bereinigung von Leerraum an Normverweisen die Zahl gemeinsamer Kennungen von 76 auf 88. Die Rollen verteilen sich auf 1, 24, 1 und 62. Das nicht numerische Ende eines weiteren GND-Verweises bleibt ungeklärt. In der Druckedition mit doppelt vergebener Nummer 651 bleiben 687 Datensätze getrennt. Belege sind [Modultests](../docs/js/tests/test-overlap.js) und [Prüfprotokoll](testing.md#rollenvergleich-und-quellenbelege). Die Änderungen sind lokal und nicht zur Veröffentlichung abgenommen.

### 2026-12-12 Vergleichbarkeit der Kennungen

Ein direkter Vergleich kann leer bleiben, wenn die Bestände verschiedene Normdateien verwenden. Der Atlas zeigt die Anzahl unterschiedlicher GND- und VIAF-Kennungen pro Bestand auf Anfrage. Bei leerem Vergleich unterscheidet er fehlende Kennungen, getrennte Register und ausbleibende direkte Treffer. Die [Tests](../docs/js/tests/test-overlap.js) prüfen alle drei Fälle. Der Atlas löst keine Register über externe Dienste auf.

### 2026-12-12 Lokaler Normdatenabgleich

Im Vergleich zweier Bestände ohne direkten Treffer macht eine lokal geladene Konkordanz zwölf gemeinsame Kennungen sichtbar. Der [Vergleich](data.md#kennungen-im-rollenvergleich) bleibt umkehrbar. Der Export enthält die ursprünglichen Kennungen, die Rollen und die Briefkennungen beider Seiten. Eine unabhängige Prüfung zeigte, dass ein doppelt geschriebener Schlüssel einen Widerspruch verbergen konnte. Der Import weist solche Dateien jetzt zurück.

### 2026-12-12 Belege nebeneinander

Im Vergleich mit zwölf gemeinsamen Kennungen bleiben die beiden Bestände als Spalten über der Trefferliste sichtbar. Für den Vergleich mit fa6fe19 wurde die Liste in Chrome an die obere Fensterkante gesetzt. Bei 760 Pixeln Höhe sind auf 360 Pixeln Breite drei statt zwei vollständige Zeilen sichtbar, bei 1280 Pixeln sieben statt vier. Vollständig heißt, dass beide Zeilenränder im Fenster liegen. Die erste Schaltfläche öffnet den Beleg mit Enter und erhält nach Escape den Fokus zurück. Die Messung betrifft die Darstellung. Bearbeitungszeit und Verständnis wurden nicht erhoben.

### 2026-12-12 Datierung und Rollenbelege

- Anlass. Genügt eine übereinstimmende Kennung zur Kontrolle des Vergleichs?
- Befund. Bei der Postkarte `o:hsa.letter.8307` verändert die Lesart des Jahres die Zahl der Briefe, die als Beleg gelten.
- Geändert. Der Vergleich zeigt ausgenommene Rollen und erhält beide Datierungen im Beispiel.
- Belege. Die [Prüfung](testing.md#rollenvergleich-und-quellenbelege) schließt den Wechsel der Lesart ein.

### 2026-12-12 Versand und Empfang

- Anlass. Bei gemeinsamer Kennung kann die Richtung des Briefwechsels wechseln.
- Geändert. Die Übersicht gruppiert weiterhin nach Beteiligung und Erwähnung. Im Detail öffnet jede Richtung ihre eigene Belegliste.
- Belege. Im [Dreiecksbeispiel](testing.md#rollenvergleich-und-quellenbelege) wurden die Listen in beiden Bildschirmbreiten geöffnet und geschlossen.

### 2026-12-12 Erschließung der Auswahl

- Anlass. Welche Briefe fehlen bei der Auswertung eines Merkmals?
- Entschieden. Die Zahlen öffnen ihre Belege im vorhandenen Lesebereich. Die Ansicht bleibt auf die geladenen Angaben beschränkt.
- Belege. [Klicktest und Bildschirmgrößen](testing.md#erschließung-prüfen), [Zählregeln](data.md#erschließung-der-auswahl).

### 2026-12-12 Rollen in den beiden Beständen

- Die Spalten der Rollenansicht übernehmen die Kurzbezeichnungen der Paarwahl, sofern sie sich unterscheiden. Beim Öffnen einer Zahl bleibt der vollständige Bestandstitel am Briefbeleg erhalten.
- In Chrome bei 360 und 1400 Pixeln öffneten sich im [Dreiecksbeispiel](testing.md#rollenvergleich-und-quellenbelege) für die gemeinsame Kennung die Listen der gesendeten und empfangenen Briefe. Die JSON-Exporte enthielten im ersten Bestand 32 und 21, im zweiten 50 und 56 unterschiedliche Nachweise. Jede Kennung stand in der jeweils gewählten Rolle. Die Prüfung betrifft das Beispiel. Die fachliche Abnahme bleibt offen.

### 2026-12-12 Testdaten im lokalen Website-Build

- Die [Build-Prüfung](testing.md#website-und-testdaten) mit Jekyll 4.4.1 fand alle regulären Dateien in der Ausgabe. Die Testpfade waren nicht erreichbar. Die vier Rollenlisten des Dreiecks ließen sich bei 360 und 1280 Pixeln öffnen. Die veröffentlichte Website wurde weder geändert noch geprüft.

### 2026-12-12 Export des angezeigten Bestandspaars

Der [Paarvergleich](specification.md#rollenvergleich-im-atlas) lässt sich auch ohne Prüfhinweis exportieren. Der [Quellenabgleich](testing.md#rollenvergleich-und-quellenbelege) erklärt die Differenz zwischen Quelldateien und kuratierter Auswahl. Die lokale Paarwahl bleibt im Tab nachvollziehbar. Unterschiedliche Fassungen derselben Quelle sind weiterhin gesondert zu prüfen.

### 2026-12-12 Konkurrierende Quelldateien und Auswahlgrenzen

Eine zusätzliche Leerzeile in einer Kopie führte zu einem weiteren Beleg ohne Briefnummer. Der [Import](testing.md#import-filter-und-verlauf) hält konkurrierende Fassungen auseinander. Der [Vergleich mit den vollständigen Dateien](testing.md#rollenvergleich-und-quellenbelege) zeigt, dass konstante Schnittmengen Unterschiede im Personenkreis verdecken können. Lokal geprüft, keine Abnahme.

### 2026-12-12 Datumsangaben in Beleg und Export

Die [Prüfung der Importreihenfolge](testing.md#datumswortlaut-und-importreihenfolge) zeigte, dass der CSV-Export den Wortlaut neben maschinenlesbaren Daten ausließ. Der Vergleich mit XML ergab eine zweite Lücke bei wiederholten Datumselementen. Beide Exporte erhalten jetzt deren Reihenfolge, Text und Attribute. Bei unterschiedlichen maschinenlesbaren Datierungen zeigt der Briefbeleg die Werte und die Auswertung folgt weiterhin dem ersten. Lokal geprüft, fachliche Abnahme offen.

### 2026-12-12 Gemeinsame Korrespondierende

Die [Gegenprüfung](testing.md#rollenvergleich-und-quellenbelege) zeigte, dass die Bestandsliste einen in „Verflechtungen“ beanstandeten Brief mitzählte. Die direkte Rollenprüfung gilt nun auch in der Bestandsliste. Die Kennung unter dem Namen macht das Kriterium sichtbar. Der experimentelle Abgleich zwischen Normdateien bleibt auf „Verflechtungen“ beschränkt.

### 2026-12-12 Gespeicherte Abfragen

Die Meinong-Abfrage erschien seitenweise als mehrere Bestände. Der [Importtest](testing.md#import-filter-und-verlauf) unterscheidet Suchergebnis, Datei und Briefnachweis. Ein gemeinsamer Quellenverweis kann auch nach der Zusammenführung in zwei Auswahlgruppen vorkommen.

### 2026-12-12 Gemeinsame Quellenverweise

Der [Rollenvergleich](specification.md#rollenvergleich-im-atlas) zeigt, ob die gemeinsame Kennung auch nach dem Ausschluss geteilter Verweise vorkommt. Der [Vergleich mit Schuchardt](testing.md#rollenvergleich-und-quellenbelege) zeigt einen Rollenwechsel. Der Browserexport hält ihn je Seite fest.

### 2026-12-12 Objektkennungen im Atlas

Für die Zweig-Korrespondenz stimmen Datei, XML-Kennung, Signatur und [Objektverweise](data.md#teilimporte-und-herkunft) in beiden Exporten mit den TEI-Einträgen überein. Die vollständige Gegenprüfung liegt in GOSSIP unter `reports/data/atlas-handoff-2026-12-12/check_szd_export.py`.

### 2026-12-12 Kurzbelege im Vergleich

Die [Gegenprobe](testing.md#rollenvergleich-und-quellenbelege) benennt bei einer verbleibenden Kennung die unterschiedliche Rolle je Bestand. Kurze Briefnummern ersetzen die GAMS-Adressen des Schuchardt-Archivs in der Beschriftung. Die vollständigen Verweise bleiben im Paarbericht.

### 2026-12-12 Quellenangaben zur Übermittlung

Befund. Eine als Vermutung gekennzeichnete Umleitung verlor im Export den Vorbehalt zum Datum. Die unabhängige Gegenprüfung fand dasselbe Problem beim Ort. Die [Quellenprüfung](testing.md#datierung-und-ort-weiterer-handlungen) bestätigt beide Fälle.

Geändert. Der Parser bewahrt die Datums- und Ortsangaben der Handlung in Quellenreihenfolge. Der CSV-Export ergänzt die strukturierte Fassung neben der bisherigen Kurzform. Die Anzeige im Briefdetail bleibt unverändert. Die fachliche Abnahme steht aus.

### 2026-12-12 Briefbelege und große Importe

Befund. Die Schnitzler-Hauptdatei überschritt nach dem Einlesen das Kontingent im Tab. Zwei unabhängige Lesungen der ersten Ansichten fanden fehlende Empfangsdaten. Die zweite Prüfung fand widersprüchliche Tagesangaben.

Geändert. Die [Quellenprüfung](testing.md#empfangsdatum-und-übermittlung) verbindet den komprimierten Import mit dem Empfangsdatum im Briefbeleg und im Export. Die ausführliche Quellenangabe öffnet sich auf Wunsch. Der lokale Browsertest prüfte die Auswahl nach erneutem Laden. Eine dauerhafte Ablage ist damit nicht verbunden.

### 2026-12-12 Briefdialog im festen Aufgabensatz

- Befund. In Brief 654 sind alle drei Kategorien gleich groß. Die unabhängige Gegenlesung erkannte, dass ein reiner Zahlenvergleich eine Vertauschung übersehen würde.
- Geändert. [US-13 und US-14](testing.md#feste-aufgaben) prüfen den geöffneten Dialog und den Editionsverweis.
- Belege. `verification/task_set.py` im lokalen Chrome ergab 37 bestätigte Antworten und 20 Aufgaben ohne automatische Prüfung. Danach beide Briefaufgaben mit zusätzlichem Abgleich der Bezeichnungen erfolgreich wiederholt. Eine Vertauschung der erwarteten Personen und Orte allein im Arbeitsspeicher führte wie erwartet zur Abweichung. Originalabgleich mit `docs/data/hsa.xml`, Zeilen 32 bis 53. Die menschliche Bedienprüfung bleibt offen.

### 2026-12-12 Sicherheit in Briefdetails und Export

- HPE 2597 unterscheidet den unmarkierten Absender von zwei Angaben mit mittlerer Sicherheit. Die Anzeige nennt Rolle und Grad. Ein fehlender Grad bleibt offen. Der CSV-Anhang field_certainties hält Feld, nullbasierten Index, Namen und Grad fest.
- Alle 461 betroffenen TEI-Dateien des lokalen HPE-Stands vom 14. November 2026 durch parseCMIF, JSON-Ausgabe, Rücklesen und Briefdetails geprüft. Die 441 Orts- und 26 Empfängerangaben stimmten je Brief nach Feld und Grad. Der mitgelieferte CMIF-Stand enthält diese Angaben nicht. Der Regressionstest in docs/js/tests/test-research-paths.js verwendet einen gekürzten Ausschnitt aus 2597.

### 2026-12-12 Rollen beim Export

Die CSV enthielt einzelne Briefpartnerfelder und Themen. Die zusätzliche Spalte person_roles_json macht nun auch mehrere Beteiligte und Erwähnungen getrennt überprüfbar. Der lokale GOSSIP-Test reports/data/atlas-handoff-2026-12-12/check_roles.py prüft die acht Einzeldateien einschließlich der Kurzform cmif:mentionsPerson und einer vertauschten Briefrichtung je Datei. Die richtige historische Zuschreibung bleibt offen.

### 2026-12-12 Getrennte Empfangsangaben

Der Test an SZDKOR.altmann-eva.3 sichert die getrennten Empfangsaktionen im [Briefexport](data.md#rollen-im-briefexport). Der Abgleich aller zehn Bestände in GOSSIP prüft die Mehrdateienbestände in beiden Dateireihenfolgen. Ohne die Positionsangabe blieben bei Zweig sämtliche Namen erhalten, obwohl die Zuordnung zur Aktion fehlte.

### 2026-12-12 Datumswortlaut und Wissenskorb

Bei der Suche nach abweichenden Versanddaten fehlte der Wortlaut in der klassischen Liste. Beim Wechsel in den Korb scheiterte die zusätzliche unkomprimierte Kopie des Uploads. Die [Quellenprüfung](testing.md#suche-nach-abweichenden-tagesdaten) belegt den korrigierten Weg mit der Schnitzler-Datei. Ein Treffer über den Wortlaut ändert die zeitliche Einordnung des Briefes nicht. Die Abnahme durch den Operator bleibt offen.

### 2026-12-12 Ortsauswahl im Wissenskorb

Bei geringer Fensterhöhe überdeckte der Bereich der Ortstabelle die Schaltfläche für den Korb. Ortsliste und Detail nutzen nun die Höhe der gemeinsamen Zeile. Die [Bedienprüfung](testing.md#ort-und-person-im-wissenskorb) umfasst auch die Personenauswahl und den Export.

### 2026-12-12 Quellenidentität und gemeinsame Briefpartner

Ein gleicher Dateiname konnte unterschiedliche Quellen demselben Wissenskorb zuweisen. Die [Quellenprüfung](testing.md#quellenprüfung-und-tastatur) kontrolliert die Wiederherstellung. Der Personenvergleich nennt gemeinsame Briefpartner nach Gegenrolle. Die gefilterte Ortsliste bleibt auch nach einer leeren Suche mit der Tastatur erreichbar. Der Ausgangsstand ist `d5865fc`. Der abschließende lokale Lauf bestand 46 Browserprüfungen einschließlich der Modulprüfung. Der Aufgabensatz ergab 39 bestätigte Antworten und 18 manuell zu beurteilende Aufgaben. Die fachliche Abnahme steht aus.

### 2026-12-12 Dokumentationsabgleich

Die [Parserbeschreibung](data.md#was-der-parser-liest) unterscheidet den erhaltenen Empfangsort von der offenen Zuordnung zur einzelnen Handlung. Die Beschreibungen der Testquellen folgen den tatsächlichen Importprüfungen. Der [Projekteinstieg](project.md#worum-es-geht) hält den Vorrang der Einzelbestandserkundung fest.

### 2026-12-13 Ortsdetail und Rückweg

Anlass war der Unterschied zwischen der öffentlichen Startansicht und einem lokal geöffneten Grazer Ortsdetail. Auf der Basis `86c681d` haben wir beim klassischen Explorer die direkte Ortsauswahl vom Absendeortfilter getrennt. Die sichtbaren Aktionen stehen beim Namen, ein offener Briefdialog schließt bei der Rückkehr. Den ursprünglichen Ansatz mit alleiniger Fokusprüfung haben wir nach zwei Gegenlesungen verworfen. Die [Browserprüfung](testing.md#direktlink-zum-ortsdetail) kontrolliert auch die sichtbaren Grenzen.

Vor und nach der Korrektur bestanden alle 46 Offline-Browserprüfungen einschließlich des Modultests. Der feste Aufgabensatz ergab jeweils 39 automatisch bestätigte Antworten und 18 manuelle Aufgaben. Die neue Gestaltung ist damit nicht abgenommen. Keine Änderung der veröffentlichten Fassung.

### 2026-12-13 Gemeinsame Übersicht und frühere Darstellungen

- Auf `ed144cf` aufbauend verbinden die Startseite und die Auswahl im Atlas den Bestand mit der Übersicht. Die Netzwerksuche trennt Zentrum und Briefzugang. Die Zeitansicht benennt die Auflösung und öffnet Kalender und Chronik. Die historischen URLs sind bedienbar.
- Unabhängige Lesungen fanden einen verdeckten Tastaturfokus, überlagerte Kreisbeschriftungen und einen fehlenden Rückweg vom Brief. Die [Browserprüfungen](testing.md#ansichten-und-rückwege) prüfen diese Wege gegen reale Daten. Veröffentlichungsziel ist der bestehende Pages-Build aus `main/docs`. Testmaterial bleibt lokal.

### 2026-12-13 Zählung im Themennetz

- Der [Vergleich der drei Einstiege](testing.md#direktlinks-zu-raum-themen-und-erwähnungen) trennt die Nachweise für Absendeort, Schlagwort und Personenerwähnung. Der öffentliche Vergleichsstand war `e39ae64`.
- Die lokale Änderung zählt Schlagwörter einmal je Brief. Vorher schloss das Themennetz Briefe mit nur einem Schlagwort schon vor der Knotenzählung aus. Die [fachlichen Grenzen](data.md#drei-zugänge-zum-schuchardt-bestand) gelten unabhängig von der Darstellung. Die Folien blieben unverändert. Im anschließenden Abgleich der Repositories ging die Korrektur mit `9401a9e` online.
