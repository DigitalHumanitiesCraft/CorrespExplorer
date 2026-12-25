---
title: Journal
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
language: de
created: 2025-11-26
updated: 2026-12-25
authors: [Christopher Pollin]
template:
  name: Vorlage Journal
  version: 0.6
  url: https://dhcraft.org/Promptotyping/promptotyping-document/journal
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-journal
related: [project, specification, plan]
---

# Journal: CorrespExplorer

## Open

Was als Nächstes gebaut wird, was angenommen und nicht gebaut ist und welche Befunde offen sind, steht vollständig in [plan.md](plan.md). Hier steht, was die nächste Session zuerst wissen muss.

Beim Operator, in dieser Reihenfolge:

1. Er arbeitet mit der veröffentlichten Seite und meldet, was stört.
2. Die Fragen unter [Warten auf den Operator](plan.md#warten-auf-den-operator). Sie blockieren keinen weiteren Schritt.

Auf einem anderen Rechner weiterarbeiten:

- `git pull` auf `main`. Ein Bauschritt und weitere Daten sind nicht nötig.
- Der Zwischenspeicher der Briefzählung je Person (`.claude/counts-cache.json`) ist nicht in Git. Ein Stand mit 500 Personen vom 29. November 2026 liegt nur am Stand-PC im älteren Klon `Documents/GitHub/ResearchTools/CorrespExplorer/.claude/counts-cache.json`. Vor der Fortsetzung ist er in diesen Klon zu kopieren, sonst beginnt der Lauf von vorn.

Ohne Entscheidung möglich:

- Der Ladefortschritt einer Person aus correspSearch, der erste offene Punkt unter [Aussagen der Oberflächen](plan.md#falsche-oder-irreführende-aussagen-der-oberflächen), den er nicht entscheiden muss.
- Briefzahl je Person im Register der Suche nach veröffentlichten Briefen ([plan.md](plan.md#abschluss-von-0100)). Der Lauf dauert mehrere Stunden und teilt sich das Rate-Limit von correspSearch mit dem Browser.
- Die [ausstehenden Prüfungen](plan.md#ausstehende-prüfungen), soweit der Rechner sie zulässt.
- Aus der Erprobung mit fremden Beständen (Eintrag 2026-12-24) offen: Der Vergleich zweier Zeiträume nennt keine häufigsten Personen. Wikidata-Verweise gelten nicht als Normdaten. Das Netzwerk zeigt bei Beständen um eine Person kaum mehr als die Liste.

## Einträge

### 2026-12-24 Befunde der Durchsicht behoben

- Anlass: Der Operator ließ die veröffentlichte Seite von einem Agenten durchtesten, der an ihr nicht mitgebaut hatte, und den [Bericht](../research-artefacts/review-2026-12-24/README.md) hier bearbeiten.
- Befund: Alle nachgestellten Fehler bestanden am veröffentlichten Stand. „Leo Spitzer“ fand in der Briefsuche keinen Brief, der Punkt von Urquijo lag im Netzwerk unter dem von Lacombe, „Anteile“ nannte als Bezug auch die Briefe ohne Thema, der Kopf überlappte im Querformat die Überschrift.
- Entschieden: Jede Suche nach Namen und Briefen verlangt jedes Wort in beliebiger Folge (`wordsMatcher()`). Verdeckte Punkte rücken nur so weit, dass beide sichtbar sind.
- Verworfen: verdeckte Punkte ganz nebeneinander zu stellen. Urquijo stünde dann um 28 Grad neben dem Jahr seines ersten Briefs, mit dem kleineren Schritt sind es 15.
- Korrigiert: Eine unabhängige Prüfung fand, dass „2. 4. 1912“ mit Leerzeichen die Briefe vom 4. Februar traf, dass der Hinweis zu einem Link nach einer neuen Wahl stehen blieb und dass drei neue Tests falsche Logik durchließen.
- Geändert: Suche, Vergleich, Netzwerk, Karte, Themen, Kopf im Querformat, Fenstertitel, Hinweise zu unbekannten Angaben in einem Link, die Projektseite. Offen gebliebene Punkte stehen in [plan.md](plan.md#durchsicht-der-veröffentlichten-seite-24-dezember-2026).
- Belege: `review_december()` in `explorer_rework.py` scheitert an `b698490` und besteht danach. Neue Modultests zählen am Hugo Schuchardt Archiv selbst nach.

### 2026-12-24 Stylesheets nach Ansichten getrennt, tote Regeln und toter Code entfernt

- Anlass: Auftrag, das CSS ohne sichtbare Änderung zu bereinigen.
- Befund: `explore.css` enthielt die Regeln von Personenliste, Ortsliste, Karte, Netzwerk, Vergleich und Briefdialog. Mehrere Regeln trafen kein Element, das eine Seite bildet. `drawSpacetimeScene()` hatte Zweige für den entfernten Atlas, die der Editionsvergleich nie aufruft.
- Entschieden: `explore.css` enthält nur, was mehrere Ansichten teilen. Regeln einer Ansicht stehen in deren Datei, der Rest von `workbench-home.css` und `project-workspace.css` in `site-frame.css`. Eine Regel ohne Treffer in den aufgenommenen Zuständen blieb stehen, wenn ein Skript ihre Klasse bilden kann, etwa nach einer Abfrage an Wikidata.
- Geändert: neu `comparison.css`, `enrichment.css`, `map.css`, `persons.css`, `places.css`. Gelöscht `workbench-home.css`, `project-workspace.css`, `getPersonInitials()`, `buildAuthorityLink()` und `fitBox()` mit ihren Testfällen. [css.md](context-maps/css.md) und [architecture.md](architecture.md#ungenutzt) nachgezogen.
- Belege: Alle Seiten und Ansichten vor und nach dem Umbau in 1280 × 800 und 360 × 740 pixelgleich. Ausgenommen ist die Suche nach veröffentlichten Briefen, deren Bild von der Antwort von correspSearch abhängt. Mit abgefangener Antwort ist sie gleich, bis auf einen Sprung der Scrollposition, der auch am alten Stand gelegentlich auftritt. Der Editionsvergleich ergab über Drehen, Auswahl und Ziehen dasselbe SVG. Unit-Suiten bestanden.

### 2026-12-24 Früher Druck auf Enter in der Suche nach veröffentlichten Briefen

- Anlass: Der erste Testlauf auf GitHub nach der Veröffentlichung scheiterte in `explorer_rework.py`, lokal bestand er.
- Befund: Das Suchmodul lädt erst mit dem Dialog. Enter vor dem Ende dieses Ladens schickte das Formular ab, und die Seite öffnete neu in der Übersicht. Auf einer langsamen Verbindung trifft das auch Menschen.
- Geändert: `upload.js` fängt das Absenden von Anfang an ab und gibt es an das Suchmodul weiter, das dann den ersten Treffer öffnet.
- Belege: Der ergänzte Fall in `names_reach_persons()` hält das Modul zurück. Er scheitert an `2c8a903` und besteht danach.

### 2026-12-24 Ortsliste, Karte und Zeit mit weniger Text, Freigabe zur Veröffentlichung

- Anlass: Der Operator stimmte zu, nach dem Muster des Personenprofils nur diese drei Ansichten zu ändern und den Stand danach zu veröffentlichen ([Wortlaut](design.md#2026-12-24-textmenge-im-personenprofil)).
- Geändert: In der Ortsliste stehen neben dem Titel zwei kurze Zahlen statt zweier Hinweiszeilen. Die eine öffnet die Briefe ohne bekannten Ort, die andere einen Hinweis zu Orten ohne Koordinaten mit dem Nachladen. Sie zählt jetzt die Orte der gezeigten Auswahl. Der Kasten auf der Karte und der Satz zu Briefen ohne Quartal stehen hinter einem Info-Zeichen.
- Verworfen: Vergleich, Personenliste, Briefe und Themen im selben Zug umzubauen, Gründe in [plan.md](plan.md#erklärende-sätze-in-den-übrigen-ansichten).
- Belege: `tests/browser/timeline_rework.py` öffnet und schließt den Hinweis per Tastatur.

### 2026-12-24 Personenprofil mit weniger Text

- Anlass: Der Operator markierte im Personenprofil Erklärungen und Wiederholungen als zu viel Text ([Rückmeldung](design.md#2026-12-24-textmenge-im-personenprofil)).
- Entschieden: Erklärungen zur Bedienung entfallen. Vorbehalte und Einzelbefunde stehen hinter einem Info-Zeichen an ihrer Reihe, die längste Pause als Klammer in der Figur. Die Filterzeile entfällt, solange die Person der einzige Filter ist.
- Befund: Ein Leser ohne Vorwissen verstand Reihen, Klammer und Info-Zeichen, vermisste aber eine Skala. Seither nennt die höchste Säule jeder Reihe ihre Zahl. Offen blieb für ihn, dass Säulen anklickbar sind, was erst beim Darüberfahren sichtbar wird, und ob die Sprachen unter „Themen“ Gegenstand oder Briefsprache sind.
- Belege: Dichtecheck bei 1280 Pixeln innerhalb der Grenzen, `tests/browser/explorer_rework.py` prüft Info-Zeichen, Pause und Fokusrückkehr per Tastatur.

### 2026-12-24 Drei Dokumente zum Atlas gelöscht

- Anlass: Der Operator hat der Löschung von `atlas.md`, `interface-study.md` und `research-workspace.md` nach dem Übertragen zugestimmt.
- Übertragen: Ortskonflikt Habrovan, Briefe 424 und 425, Datumsgrenzen bei Humboldt, Gauß und Bessel und die Wiener Höchstwerte nach [data.md](data.md), der Aufbau eines Nutzungsvergleichs nach [plan.md](plan.md), die Schwellen der Atlas-Ansichten nach [specification.md](specification.md#mit-dem-atlas-entfallen). Zahlen wurden vorher an `docs/data/` nachgezählt.
- Aufgegeben: die Beschreibung der Atlas-Bedienung, die Urteile über die drei Einstiegsentwürfe und die getrennte Zählung nach Kartenfenster. Sie betreffen nur die entfernte Seite.
- Belege: letzter Stand der drei Dokumente in Commit `c1f6c3a`.

### 2026-12-24 Unabhängige Durchsicht des Umbaus

- Anlass: Ein Subagent ohne Vorwissen prüfte den zusammengeführten Umbau (`e6337ab`) im Code und im Browser.
- Korrigiert: Daten ohne Jahr (`--06-03`) in leeren Datumselementen gingen verloren. Genannte mit Kennung standen neben denselben Korrespondenten mit Editionskennung doppelt in der Personenliste (Jean Paul, 15 Personen). „Nach Jahren“ löschte beim Klick auf einen Ort einen anderswo gesetzten Jahresfilter. Bestände nur mit Empfangsorten öffneten leer. Ein Rollenwechsel bei verborgener Karte berechnete den Ausschnitt ohne Kartengröße. Ein Schritt zurück in eine früher geöffnete Datei zeigt jetzt einen Hinweis.
- Geblieben: Die Kästchen „Vergleich“ und die GeoNames-Nummer hinter gleichnamigen Orten erklären sich einem neuen Leser nicht von selbst.

### 2026-12-24 Orte nach Jahren statt Raum-Zeit, Empfangsorte auf der Karte

- Anlass: Auftrag des Operators, die Raum-Zeit-Ansicht durch eine lesbare Darstellung zu ersetzen und auf der Karte auch Empfangsorte zu zeigen.
- Befund: Die Karte öffnete am Mittelwert aller Orte in fester Vergrößerung. Zwei Einträge gleichen Namens waren in der Ortsliste nicht zu unterscheiden. Die Zeitfigur im Ortsdetail lief bei langen Zeiträumen über den Rand (Heidelberg im Theologenbriefwechsel). Die Koordinatentabelle und `applyCoordinatesToData()` füllten nur Absendeorte. Die Karte war auf dem Telefon höher als der sichtbare Bereich.
- Entschieden: „Nach Jahren“ ist eine eigene Darstellung unter Orte mit einer Zeile je Ort. Alte Adressen führen mit ihren Filtern dorthin. Die Wahl „abgesandt“ oder „empfangen“ gilt in allen drei Darstellungen und steht als `placeRole` in der Adresse. Der erste Ausschnitt der Karte lässt einen einzelnen entfernten Ort beiseite.
- Verworfen: Verweise in jeder Zeile (zu viele Bedienelemente, zwei Leser verwechselten ihre Ziele) und eine Form der Ortsliste, weil dort die halbe Breite fehlt.
- Entfallen: drehbare Grundfläche, Blickrichtungen und die Sprachfarbe je Jahr. Der Aufgabensatz fragt statt der zwölf Bedienaufgaben jener Ansicht nach Briefen je Ort.
- Geändert: neu `place-model.js`, `place-years-view.js`, `place-years.css`, `test-place-model.js`. Gelöscht `spacetime-view.js`, `spacetime.css`, `spacetime_motion.py` und die Atlasteile in `spacetime-renderer.js`, der nur noch den Editionsvergleich zeichnet.
- Belege: `place_years_keyboard`, `place_years_evidence` und `place_roles` in `smoke.py`, `test-place-model.js`. Je Ort und in der Summe gegen die Dateien geprüft an HSA, Theologenbriefwechsel, Lavater, Katharina II., Exile Letters, Bahr und den Missiven aus St. Gallen. Koordinaten kamen dabei aus einem lokalen Zwischenspeicher, die Grundkarte war gesperrt. Textelemente im ersten Bildschirm liegen über dem Maßstab der Dichtemessung, wie bei der Briefliste. Vom Operator nicht gesehen.

### 2026-12-24 Atlas-Seite entfernt, Suche in den Dialog gezogen

- Anlass: Der Operator hatte zur Atlas-Seite gesagt „kann ganz weg“. Den Umbau mit dem Umzug der Suche gab er nach Angabe der koordinierenden Session am selben Tag frei.
- Entschieden: Die Suche nach veröffentlichten Briefen ist der dritte Weg im Dialog „Briefdaten öffnen“. Eine gewählte Abfrage geht denselben Weg wie eine eingegebene Adresse und steht als `cs=` im Link. `atlas.html` bleibt als Weiterleitung und behält nur eine Abfrage an correspSearch.
- Befund: correspSearch liefert die letzten Seiten großer Treffermengen leer, bei Goethe am selben Tag beobachtet. Der Zeitraum wird dann über Zählabfragen bestimmt.
- Korrigiert: Archivtreffer ohne eigene Briefe führten auf eine nur erwähnte Person und erscheinen nicht mehr. Nach den Einwänden zweier Leser ohne Vorwissen sagt der Dialog, was beim Suchen an correspSearch geht, was ein Archivtreffer öffnet und was der Rollenschalter meint, und die Balken nennen ihre Zahl.
- Verworfen: die Kopierzeile der API-Abfrage, weil der geteilte Link die Abfrage enthält. Den Ordner `docs/data/atlas/` umzubenennen, weil Build-Skripte und Quellennachweis ihn benennen.
- Entfallen: die Aufgaben unter [Mit dem Atlas entfallen](specification.md#mit-dem-atlas-entfallen). Kein anderer Ort der Anwendung bedient sie.
- Geändert: `collection-search.js`, `upload.js`, `explore.html`, `entry-redirect.js`, `filter-sidebar.js`, `letter-filters.js`, `SOURCES.html`, `about.html`, zugehörige Stile, Tests und Wissensdokumente. Gelöscht sind alle Module und Stile des Atlas, die Bibliothek noUiSlider, `geonames.json`, `schoenbach-evidence.json`, `example-profiles.json` und `test-overlap.js`.
- Verlustabgleich: Nur in `atlas.md` stehen die Schwellen, ab denen eine Karte oder Raum-Zeit-Ansicht angeboten wurde, die Referenzwerte und der Aufbau eines Nutzungsvergleichs zum Ortsvergleich, die getrennte Zählung von Auswahl, Kartierbarkeit und Kartenfenster und der Prüfweg für `edition-cube.html`. Nur in `interface-study.md` stehen die Zählung der Datumsgenauigkeit im Dreieck Humboldt, Gauß und Bessel, das Beispiel der Briefe 424 und 425 gegen einen vorschnellen Dublettenschluss und die Urteile über die drei Einstiege. In `research-workspace.md` fehlt sonst nirgends etwas, das noch gilt.
- Belege: Browserprüfung „published letters found and opened from the dialog by keyboard“, `tests/browser/briefwechsel.py`, `tests/browser/explorer_rework.py`, Modultests zu Objektkennungen und GND-Zusätzen in `test-cmif-parser.js`. Am echten Dienst ergaben die Bessel-Briefe der 1820er Jahre 123 und ließen sich laden.

### 2026-12-24 Erwähnungen ins Personenprofil, Chronik in die Briefe

- Anlass: Der Operator hat den Umbau freigegeben ([Rückmeldung](design.md#2026-12-24-erwähnungen-chronik-und-gesamtnetz)).
- Entschieden: Das Profil führt in zwei Listen, wer die Person nennt und wen sie nennt, die Personenliste nennt die Zahl der Erwähnungen und lässt sich danach ordnen. Die Chronik ist eine Darstellung in „Briefe“ und folgt nun auch der Briefsuche. Das Gesamtnetz gibt es nur ohne zentrale Person. Eine Stelle löst alle Adressen auf und nennt den Grund, wenn sie zu einer anderen Ansicht führt.
- Verworfen: der Sankey-Fluss samt d3-sankey, weil er höchstens 15 Personen je Seite zeigte und die Listen alle nennen. Seine Bandfarben nach Sprache entfallen, die Sprachen stehen in der Figur darüber.
- Korrigiert: Als Erwähnung zählen im Profil und in der Liste nur Briefe, die weder von der Person noch an sie sind. Der Fluss zählte in anderen Beständen auch Briefe an sie mit, beim HSA kommt der Fall nicht vor. Zwei Leserdurchgänge führten zu eindeutigen Überschriften der Listen, zur Zahl der Erwähnungen am Zeilenende und zum genannten Anteil der zentralen Person im Hinweis.
- Geändert: `view-address.js` (neu), `explore.js`, `persons-view.js`, `person-profile.js`, `letters-view.js`, `calendar-history.js`, `network-view.js`, `utils.js`, entfernt `mentions-view.js` und `vendor/d3-sankey`.
- Belege: [Umbau von Personen, Briefen und Netzwerk](testing.md#umbau-von-personen-briefen-und-netzwerk), `test-view-address.js`, `test-mentions.js`.

### 2026-12-24 Durchgang mit 88 CMIF-Dateien, je eine pro Anbieter

- Anlass: Auftrag des Operators, alle Unterseiten mit mehr CMIF-Beständen zu prüfen. Ein Skript öffnete jede Datei in allen 13 Ansichten, drei Subagents beurteilten Personen, Orte und Zeit im Browser.
- Befund: 83 Dateien ließen sich öffnen, ohne Skriptfehler. Wikidata führt viele GeoNames-Nummern nicht, dadurch fehlten bei Lavater Zürich und Bern auf der Karte. Bei Beständen aus einem einzigen Jahr blieb die Zeitfigur der Übersicht leer.
- Korrigiert: `geonames-enrichment.js` fragt für unbekannte Nummern GeoNames. Die Übersicht zeigt bei einem einzigen Jahr die Monate und nennt die Briefzahl immer.
- Korrigiert, zweiter Schritt: Briefe ohne Jahr bestimmen nicht mehr die Skala der Jahre (Weber), ein höherer Balken ist unterbrochen gezeichnet. Der Kalender nennt vor 1700 keine Wochentage, weil Quellen den Kalenderstil selten angeben. Erwähnungen zählen Briefe statt Nennungen (Karl Hegel). Der CSV-Export hat die Spalte `senders_all`.
- Korrigiert, dritter Schritt: Jeder Filter und jeder geöffnete Brief ist ein eigener Schritt im Verlauf. Das ersetzt die Entscheidung E1 vom 2026-11-05, weil „Zurück“ mehrere Filter zugleich verwarf und bei offenem Brief die Ansicht verließ. Test `back_undoes_one_step`.
- Belege: Test `monthCounts` in `test-dashboard.js`, Browsersuite vollständig bestanden, Lavater im Browser mit Zürich auf der Karte.

### 2026-12-24 Unabhängige Durchsicht des zusammengeführten Stands

- Anlass: Ein Subagent ohne Vorwissen prüfte die Commits 2baac57 bis ba62a3a im Code und im Browser.
- Befund: Kein Datenverlust und kein Abfluss lokaler Daten. Die Monatsfigur zählte Zeiträume im Anfangsmonat, der Eintrag eines geschlossenen Briefs hinterließ ein wirkungsloses „Zurück“, ein Ausfall von Wikidata oder GeoNames wurde nicht gemeldet und konnte lange dauern, die Namensraum-Reparatur konnte eine gültige Datei treffen.
- Korrigiert: Alle diese Punkte, dazu der Hinweis auf Briefe vor 1700 im Kalender über mehrere Jahre und überholte Angaben in README, `CLAUDE.md` und Wissensdokumenten. Die Briefleiste ist außerhalb des Netzwerks kein Schritt im Verlauf. Die Dialoge nennen Dateityp, Dateiname und was an fremde Dienste geht.
- Belege: `back_undoes_one_step` mit dem gefundenen Ablauf, `monthCounts` mit einem Zeitraum, beide Ausfälle im Browser mit abgefangenen Anfragen nachgestellt.

### 2026-12-24 Import in den Explorer gezogen, frühere Startseite entfernt

- Anlass: Auftrag des Operators, das ganze Repository zu überarbeiten. Dies sind die ersten zwei Schritte.
- Befund: `upload.js` holte seinen Dialog aus `index.html` und lud die Startfigur mit, die der Explorer nie zeigte. Adresse, Ablegen und Dateiliste gab es nur auf der Startseite. Bullinger Digital und Spohr Briefe öffneten nicht, weil ihre Wurzel den TEI-Namensraum abweichend angibt.
- Entschieden: Ein Dialog „Briefdaten öffnen“ in `explore.html` nimmt Dateien und Adressen an und zeigt Fortschritt und Fehlergrund. `index.html` und `start.html` sind Weiterleitungen über `entry-redirect.js`. `?files=` und `notice=dataset-missing` liest der Explorer selbst. Den Namensraum gleicht der Parser vor dem Lesen an.
- Verworfen: `start-catalog.js`, `start-profiles.js`, `start-catalogue.css` und `example-profiles.json` jetzt zu löschen. Der Atlas bindet sie ein, sie gehen mit ihm. Einen Knopf für den lokal eingebundenen Bestand gibt es nicht mehr, `serve_local_corpus.py` nennt die Adresse.
- Entfallen: Startfigur mit Beispielbrief, die Jahresprofile dreier Bestände nebeneinander und die Angabe je Bestand, welche Teile des Datenmodells er füllt (US-40, US-46).
- Geändert: `explore.html`, `upload.js`, `explore.js`, `cmif-parser.js`, `import-dialog.css`, `site-frame.css`, `mini-figures.js`, `task_set.py`, zugehörige Tests. Gelöscht sind `start-figures.js`, `start-summary.js`, `start-compose.js`, `upload.css`, `examples.json`, `build_examples.py` und `test-compose.js`.
- Belege: `import_dialog`, `missing_dataset_notice` und `retired_start_page` in `smoke.py`, zwei neue Tests in `test-cmif-parser.js`. Beide fremden Dateien öffnen mit so vielen Briefen, wie sie `correspDesc` enthalten.

### 2026-12-24 Eine Zählregel je Angabe

- Anlass: Eine unabhängige Durchsicht fand, dass Ansichten dieselbe Person, denselben Ort und dasselbe Jahr verschieden zählten. Auftrag der koordinierenden Session.
- Befund: Karte, Ortsliste, Netzwerk der Zeitgenossen, Korb und Briefwechsel im Briefdialog lasen nur den ersten Absender. Die Ortsliste führte „Unbekannt“ als Ort, die Übersicht nicht. Karte und Filter hielten die Breite 0 für eine fehlende Koordinate. Mehrjährige Spannen und einseitig begrenzte Daten hatten in Ortsliste, Netzwerk, Vergleich und Korb ein Jahr, auf der Zeitachse keines. „N. N.“ mit Leerzeichen, „?“ und „[Unbekannt]“ galten als Person.
- Entschieden: Die Regeln stehen als [Zählregeln](data.md#zählregeln) in `data.md`. Ein Platzhalter zählt auch in der Gesamtzahl der Personen nicht, wie „Unbekannt“ bei den Orten, weil er mehrere Unbekannte zusammenfasst. „s. l.“ und „o. O.“ gelten als unbekannter Ort. Der Vergleich zweier Zeiträume zählt mit dem Filter, den „Briefe anzeigen“ setzt.
- Korrigiert: Bei mehreren Absendern steigen die Absender je Ort und die Zeitgenossen, Beispiel Theologenbriefwechsel mit 1.669 statt 1.329 Absendern über alle Orte der Karte. Im HSA ändert sich nur die Ortsliste, 774 statt 775 Einträge, 576 Briefe stehen jetzt im Hinweis darüber.
- Geändert: `utils.js`, `network-model.js` (aus `network-view.js` herausgelöst), `research-paths.js`, `letter-filters.js`, `cmif-parser.js`, `knowledge-path.js`, `wissenskorb.js`, die Ansichten mit Personen, Orten oder Jahren, `test-counting.xml`. Die ungenutzten häufigsten Personen des Vergleichs und die Jahreszählung in `summarizeCorpus()` sind entfernt.
- Belege: Suite Counting rules, alle Fälle scheiterten am Stand davor. Zahlen vor und nach der Änderung für HSA, Theologenbriefwechsel, Exile Letters und Weber-Gesamtausgabe per Skript verglichen. `smoke.py` erwartet die Ortsliste jetzt ohne „Unbekannt“.

### 2026-12-24 Vier fremde CMIF-Bestände im Browser erprobt

- Anlass: Frage des Operators, ob der Explorer mit echten CMIF-Daten sinnvoll ist. Vier Subagents bearbeiteten im Browser Forschungsfragen zu Katharina II. (CatCor), Edvard Munch (eMunch), den Exile Letters und der Grazer Nuntiatur und verglichen die Antworten mit dem XML.
- Befund: Umfang, Zeitverlauf, Briefpartner und der Weg zur Edition sind in allen vier Beständen zu finden. Falsch waren Bestände mit mehreren Absendern. Stand jeder Absender in einer eigenen `correspAction`, gingen die weiteren Absender und ein dort genanntes Datum verloren, sonst zählten Übersicht, Suche und Netzwerk nur den ersten.
- Korrigiert: Alle Absender zählen in Übersicht, Register, Suche, Liste, Netzwerk und Export. Orte ohne Koordinaten stehen in Raum-Zeit nicht mehr bei 0/0. „Zurück“ hebt nach einem Import zuerst den Filter auf. „Koordinaten nachladen“ endet auch ohne Treffer. Übersicht und Karte nennen, was in ihnen fehlt. Der Briefdialog zeigt den Wortlaut julianischer Daten. Die Briefsuche findet auch Empfangsorte.
- Belege: Neue Tests in `test-cmif-parser.js` und `test-spacetime.js`. Die Personenzahlen von Munch und Exile Letters stimmen nach der Korrektur mit dem XML überein.

### 2026-12-24 Importdialog sagt, was er ergänzt und wie lange es dauert

- Anlass: Rückmeldung des Operators ([Wortlaut](design.md#2026-12-24-importdialog)).
- Geändert: `index.html`, `upload.js`, `import-dialog.css`.
- Belege: Im Browser mit den CMIF-Dateien zu Katharina II., Edvard Munch und Constance de Salm geöffnet, dazu die Importprüfungen aus `smoke.py`. Die Dauer je Person ist an einem Bestand gemessen.

### 2026-12-24 Übersicht verdichtet, Atlas-Seite als Einstieg abgelöst

- Anlass: Rückmeldung des Operators zu Übersicht und Startseite ([Wortlaut](design.md#2026-12-24-übersicht-und-atlas-seite)).
- Befund: Die Karte zeichnete sich nur neu, wenn sich die Größe der ganzen Übersicht änderte. Änderte sich nur ihr Anteil an der Zeile, blieb neben ihr ein leerer Streifen. Wie es auf seinem Rechner dazu kam, ist nicht nachgestellt.
- Entschieden: Personen und Themen haben eine Zeilenform aus Name, Briefen je Jahr und Zahl. `index.html` und `atlas.html` ohne Angaben führen in die Übersicht. Die Module des Atlas bleiben, bis über die Suche in correspSearch entschieden ist.
- Geändert: `overview-view.js`, `mini-figures.js`, `dashboard.css`, `explore.html`, `index.html`, `atlas.html`, `about.html`, zugehörige Tests.
- Belege: `overview_without_column` in `explorer_rework.py`, `start_figure` und `dashboard_filters` in `smoke.py`, `personYearCounts` in `test-dashboard.js`. Ein unabhängiger Leser verstand die Zahlen ohne Spaltentitel nicht, danach kamen die Titel dazu. Mit den Titeln hat ihn niemand neu gelesen.

## Ältere Einträge

Der volle Wortlaut mit Anlass, Belegen und Änderungen steht im [Archiv](journal-archive.md), jeweils unter dem verlinkten Titel.

- 2026-12-23, [Dokumentation gegen den Code geprüft](journal-archive.md#2026-12-23-dokumentation-gegen-den-code-geprüft). Einzelne Stellen beschrieben den Stand vor der vereinfachten Übersicht und sind berichtigt, keine Regel ist geändert.
- 2026-12-23, [Prüfungen für vertauschte Rollen, Zahlen und Filter](journal-archive.md#2026-12-23-prüfungen-für-vertauschte-rollen-zahlen-und-filter). Eingebaute Fehler blieben meist unbemerkt, seither vergleichen Tests Rollen, Orte und angezeigte Zahlen mit den Daten. Der Workflow startet bei jedem Push auf jedem Zweig.
- 2026-12-23, [Rückweg zur Suche nach der unabhängigen Durchsicht](journal-archive.md#2026-12-23-rückweg-zur-suche-nach-der-unabhängigen-durchsicht). Der Schritt zur Person ist ein Eintrag im Verlauf, und die Webadresse eines Briefs gehört nicht mehr zum durchsuchten Text.
- 2026-12-23, [Suche und geöffneter Brief in der Adresse, Export der Treffer](journal-archive.md#2026-12-23-suche-und-geöffneter-brief-in-der-adresse-export-der-treffer). `search` gilt nur in der Briefliste, `letter` in jeder Ansicht. Beide ersetzen den Eintrag im Verlauf und bleiben bei hochgeladenen Dateien aus der Adresse.
- 2026-12-23, [Zwei offene Fragen geregelt, Namen in der Linkfarbe](journal-archive.md#2026-12-23-zwei-offene-fragen-geregelt-namen-in-der-linkfarbe). Die Koordination nahm den Charlemagne-Atlas als Vorbild der Navigation und ließ die Form des Netzwerks bis Ende Januar 2027 ruhen. Links in Listen stehen in der Linkfarbe und unterstreichen sich erst beim Zeigen und im Fokus.
- 2026-12-23, [Übersicht vereinfacht](journal-archive.md#2026-12-23-übersicht-vereinfacht). Der Operator stimmte der Vereinfachung zu. Verworfen ist die zentrale Person mit Balken, weil sie jeden anderen Balken zu einem Strich verkürzt.
- 2026-12-23, [Darstellungen als Menü, Netzwerk mit einer Bedienzeile](journal-archive.md#2026-12-23-darstellungen-als-menü-netzwerk-mit-einer-bedienzeile). Darstellungen stehen im Menü des Gegenstands. Verworfen ist eine seitlich rollende Kopfzeile, weil nichts anzeigt, dass Gegenstände fehlen.
- 2026-12-22, [Verlustabgleich für research-workspace.md](journal-archive.md#2026-12-22-verlustabgleich-für-research-workspacemd). Alle noch gültigen Aussagen standen schon in anderen Dokumenten, übertragen wurden die Adressen der Beispiele mit ihren Fragen.
- 2026-12-22, [Aufräumrunde, Journal verdichtet](journal-archive.md#2026-12-22-aufräumrunde-journal-verdichtet). Ein Jahr wird nicht aus einer Datierung gelesen, die nur als Text vorliegt, weil das Werkzeug Quellenangaben nicht deutet.
- 2026-12-22, [Neuer Einstieg mit Gesamtverlauf und vier Wegen](journal-archive.md#2026-12-22-neuer-einstieg-mit-gesamtverlauf-und-vier-wegen). Ein Vorschlag außerhalb von `docs/`, ein Leser ohne Vorwissen fand alle vier Wege. Die Briefzahl als Spalte vor den Balken ist verworfen, weil die Lücke vor späten Briefwechseln damit bestehen bliebe.
- 2026-12-22, [Übersicht ohne Filterspalte nach den Markierungen des Operators](journal-archive.md#2026-12-22-übersicht-ohne-filterspalte-nach-den-markierungen-des-operators). Die Filterspalte entfiel, die Sprachliste kam ins Menü zurück, weil sich sonst zwei Sprachen nicht zusammen wählen ließen. Der Benchmark prüft Lösbarkeit, auch eine Startseite, die der Operator ablehnt, kann ihn bestehen.
- 2026-12-22, [Irreführende Aussagen behoben, neuer Einstieg zum Vergleich](journal-archive.md#2026-12-22-irreführende-aussagen-behoben-neuer-einstieg-zum-vergleich). Deutsch belegte im Sprachbalken 35 statt 68 Prozent, weil jede Marke mindestens so breit war wie ihr Name. Der Balken zeigt seither den wahren Anteil.
- 2026-12-22, [Drei Oberflächen kritisch gelesen, Vergleich berichtigt](journal-archive.md#2026-12-22-drei-oberflächen-kritisch-gelesen-vergleich-berichtigt). Der Weg von der Person zum Brief funktioniert, die Startseite überfordert mit gleichrangigen Links. Der Vergleich zählt Themen nach ihrem Schlüssel. Eine Startseite mit zwölf Links ist verworfen, kein Umbau vor dem Gesamtbericht.
- 2026-12-22, [Mit Forschungsaufgaben gemessen und nachgebessert](journal-archive.md#2026-12-22-mit-forschungsaufgaben-gemessen-und-nachgebessert). Agenten ohne Kenntnis des Werkzeugs lösten fast alle Aufgaben mit vielen Irrwegen. Drei Fehler, die zu falschen Aussagen führten, sind behoben. Womit Forschende beginnen, überließ der Operator den Sessions.
- 2026-12-22, [Wissensbasis kuratiert und als Baugrundlage verdichtet](journal-archive.md#2026-12-22-wissensbasis-kuratiert-und-als-baugrundlage-verdichtet). Die Dokumente sind an Code, Daten und laufender Oberfläche berichtigt, darunter das stärkste Jahr von Wien, 1917 mit 89 Briefen. ADR-012 gilt als angezweifelt.
- 2026-12-22, [Nur Erwähnte finden, von Brief zu Brief gehen, fehlende Seite benennen](journal-archive.md#2026-12-22-nur-erwähnte-finden-von-brief-zu-brief-gehen-fehlende-seite-benennen). Eine nur erwähnte Person steht im Personenfilter für die Briefe, die sie nennen. Der Knopf „Briefe von“ im Briefdialog entfiel, weil er bei Schuchardt zum ganzen Bestand führte.
- 2026-12-22, [Forschungssituationen aus Studien und am Werkzeug](journal-archive.md#2026-12-22-forschungssituationen-aus-studien-und-am-werkzeug). Sechs Situationen sind am HSA durchgespielt und bleiben Vorschläge, der Umbau der Navigation ruht bis dahin. Die Suche vergleicht seither Apostrophe und Umlaute in mehreren Schreibungen.
- 2026-12-22, [Eine Person auf der Zeitachse](journal-archive.md#2026-12-22-eine-person-auf-der-zeitachse). Das Profil entstand in der vorhandenen Personenansicht. Verworfen ist eine eigene Seite, weil Suche, Filter und Export dort fehlen würden. Nennungen in Brieftext und Kommentar bleiben ungetrennt, weil die Daten sie nicht unterscheiden.
- 2026-12-22, [Erwähnungen zählen im Alternativtext Briefe](journal-archive.md#2026-12-22-erwähnungen-zählen-im-alternativtext-briefe). Erwähnte Orte und Themen zählen wie erwähnte Personen die Briefe.
- 2026-12-13, [Übersicht verbunden, Ortsdetail, Rückwege und Zählung im Themennetz](journal-archive.md#2026-12-13-übersicht-verbunden-ortsdetail-rückwege-und-zählung-im-themennetz). Das Themennetz zählt Schlagwörter einmal je Brief und schließt Briefe mit nur einem Schlagwort nicht mehr aus.
- 2026-12-12, [Rollenvergleich zweier Bestände](journal-archive.md#2026-12-12-rollenvergleich-zweier-bestände). Der Atlas löst keine Register über externe Dienste auf, der Abgleich der Normdateien läuft über eine lokal geladene Konkordanz. Bereinigte Verweise erhöhten die gemeinsamen Kennungen von 76 auf 88.
- 2026-12-12, [Import, Quellenidentität und Wissenskorb](journal-archive.md#2026-12-12-import-quellenidentität-und-wissenskorb). Ein gleicher Dateiname gilt nicht mehr als dieselbe Quelle, und konkurrierende Fassungen eines Briefs bleiben auseinander.
- 2026-12-12, [Datum, Übermittlung, Sicherheit und Rollen in Beleg und Export](journal-archive.md#2026-12-12-datum-übermittlung-sicherheit-und-rollen-in-beleg-und-export). Bei widersprüchlichen Datierungen zeigt der Beleg alle Werte, die Auswertung folgt dem ersten. Ein fehlender Sicherheitsgrad bleibt offen.
- 2026-11-29, [Journal verdichtet](journal-archive.md#2026-11-29-journal-verdichtet). Die Einträge vor den fünf neuesten kamen ins Archiv und wurden zu Meilensteinen verdichtet.
- 2026-11-29, [Push und Sessionende](journal-archive.md#2026-11-29-push-und-sessionende). Der Stand bis `6fe2879` wurde auf Auftrag des Operators veröffentlicht. Der Zähllauf der Briefzahlen hält bei 500 Personen.
- 2026-11-29, [Iteration 0.10.0, erster Teil](journal-archive.md#2026-11-29-iteration-0100-erster-teil). „Briefe“ ist die einzige Zähleinheit in den Oberflächentexten. Wien bleibt unter zwei GeoNames-Kennungen, weil das Werkzeug Quellenangaben nicht korrigiert.
- 2026-11-29, [Ausbauplan bis 0.12.0](journal-archive.md#2026-11-29-ausbauplan-bis-0120). Der Operator nahm den Plan in drei Iterationen und ADR-012 bis ADR-015 an.
- 2026-11-29, [Startseite mit Übersicht, Ladezustand und Vornamenssuche](journal-archive.md#2026-11-29-startseite-mit-übersicht-ladezustand-und-vornamenssuche). Alle Seiten erhielten einen gemeinsamen Kopf, und die Suche nennt Treffer sofort. Verworfen ist die vertikal mittige Suche, weil die geöffnete Liste die Seite springen lässt.
- 2026-11-29, [Refactoring und Abschluss der Arbeitsphase](journal-archive.md#2026-11-29-refactoring-und-abschluss-der-arbeitsphase). Beim Umbau von `start-catalog.js` war `openResult()` mitentfernt worden, die Funktion ist wiederhergestellt.
- 2026-11-29, [Veröffentlichung, Durchsicht mit 30 Prüfern und Bestandssuche über correspSearch](journal-archive.md#2026-11-29-veröffentlichung-durchsicht-mit-30-prüfern-und-bestandssuche-über-correspsearch). Die Suche läuft über lokale Verzeichnisse und lobid mit gemeinsamer Taktung aller Abfragen, gescheiterte Zählungen bleiben als „Briefzahl offen“ wählbar. Verworfen ist eine eigene Wiederholungslogik je Modul.
- 2026-11-29, [Briefliste an der Raum-Zeit-Karte, Ortsvergleich Graz und Wien, Zeitprofil und Symbolaktionen](journal-archive.md#2026-11-29-briefliste-an-der-raum-zeit-karte-ortsvergleich-graz-und-wien-zeitprofil-und-symbolaktionen). Der Operator gab den großen Kartenbereich mit Briefpanel unter der Grafik frei. Nebenaktionen sind Symbole mit Beschriftung bei Fokus und Zeigen.
- 2026-11-29, [Einstiege und statische Webfassung zur lokalen Abnahme](journal-archive.md#2026-11-29-einstiege-und-statische-webfassung-zur-lokalen-abnahme). Die lokale Vorschau nahm auf Wunsch des Operators die Startseite aus `3bd0c28` als Vorlage. Ortsdaten und Kartenbibliothek laden erst bei Bedarf.
- 2026-11-29, [Gemeinsame Bausteine von Atlas und klassischem Explorer, Schönbach in zwei Editionen](journal-archive.md#2026-11-29-gemeinsame-bausteine-von-atlas-und-klassischem-explorer-schönbach-in-zwei-editionen). Atlas und Explorer teilen Zählung, Briefprädikate, Beleg und Filter. Die Datierung des Konfliktbriefs lässt sich zwischen CMIF und Editionsanmerkung wechseln.
- 2026-11-28, [Atlas mit gemeinsamem Raum-Zeit-Renderer, 2D-Karte und Bestandsfindung](journal-archive.md#2026-11-28-atlas-mit-gemeinsamem-raum-zeit-renderer-2d-karte-und-bestandsfindung). Atlas und Editionsvergleich teilen den Renderer, und die Darstellung folgt dem Bestandsprofil, weil eine Liste allein Zeitabstände verdeckt. Fällt eine Folgeseite aus, bleibt der Teilbestand mit Angabe der Abdeckung offen.
- 2026-11-28, [Gebrauchsprüfung, Briefkalender, neue Einstiege und Briefwechselvergleich](journal-archive.md#2026-11-28-gebrauchsprüfung-briefkalender-neue-einstiege-und-briefwechselvergleich). Eine fehlende Angabe zur Datierungssicherheit bleibt von einer ausdrücklichen unterschieden. Im Briefwechselvergleich gilt das Jahr für beide Paare.
- 2026-11-15 bis 2026-11-16, [Version 0.9.0](journal-archive.md#2026-11-15-bis-2026-11-16-version-090). Erste getaggte Fassung, `1.0.0` folgt nach der Abnahme der Ansichten. Eine Testdatei mit ungeklärten Rechten enthält seither erfundene Einträge, und eine Signatur mit abweichenden Daten ergibt je Datierung einen Brief.
- 2026-11-14 bis 2026-11-15, [Kontrolliertes Ende, Distillation und Refactoring nach dem Umbau](journal-archive.md#2026-11-14-bis-2026-11-15-kontrolliertes-ende-distillation-und-refactoring-nach-dem-umbau). Auf Entscheidung des Operators wurde das HSA erster Bestand der Startseite, Tutorial und Tour entfielen, und die Themen erscheinen als Raster mit Treemap.
- 2026-11-14, [Grazer Fälle, Raum-Zeit, Korrespondenzkreis und Richtung auf das gemeinsame Briefmodell](journal-archive.md#2026-11-14-grazer-fälle-raum-zeit-korrespondenzkreis-und-richtung-auf-das-gemeinsame-briefmodell). Der Operator bestimmte das Werkzeug zum Sichtwerkzeug für das gemeinsame Briefmodell. Übereinstimmung über Bestände wird benannt und nicht zusammengeführt (ADR-011).
- 2026-11-14, [Farbrollen, Gliederung nach Gegenstand und Arbeitsfläche](journal-archive.md#2026-11-14-farbrollen-gliederung-nach-gegenstand-und-arbeitsfläche). Rostrot ist die Farbe der Bedienung, Tintenblau die einzelner Datenreihen, Sprachen folgen Okabe-Ito. Verworfen sind Sprachfarben aus der Logofarbe und eine Karte für den Zweig-Bestand, dem Kennungen der Orte fehlen.
- 2026-11-13 bis 2026-11-14, [Briefsätze von Stefan Zweig Digital, Refactoring und Auflösung von handoff.md](journal-archive.md#2026-11-13-bis-2026-11-14-briefsätze-von-stefan-zweig-digital-refactoring-und-auflösung-von-handoffmd). Einträge gleicher Signatur sind ein Brief (ADR-009), unplausible Jahre werden gekennzeichnet und nicht korrigiert (ADR-010). Jede Regel hängt an Eigenschaften der Daten, der Code nennt keine Edition.
- 2026-11-10, [Wissensbasis aus der Website genommen, Kopfzeile in zwei Zeilen](journal-archive.md#2026-11-10-wissensbasis-aus-der-website-genommen-kopfzeile-in-zwei-zeilen). Die Wissensbasis liegt unter `knowledge/` außerhalb der Website (ADR-008), und die Seite nennt sich ein Experiment.
- 2026-11-05, [Workshopprüfung, Entscheidungsrunden und UI-Refactoring](journal-archive.md#2026-11-05-workshopprüfung-entscheidungsrunden-und-ui-refactoring). Demo-Links laden ihren Datensatz selbst (ADR-006). Verworfen sind Filtermarken für Zeitraum und Sprache, weil deren Bedienelemente den Zustand zeigen.
- 2026-10-02 bis 2026-10-30, [Sicherheitsfixes, Kuration für die Promptotyping-Fallstudie, Merge und Gesamtprüfung](journal-archive.md#2026-10-02-bis-2026-10-30-sicherheitsfixes-kuration-für-die-promptotyping-fallstudie-merge-und-gesamtprüfung). Nicht belegbare Zahlen und falsch zugeordnete Koordinaten sind entfernt, die Rechte geklärt (CC BY 4.0 für Dokumentation und HSA, MIT für Code).
- 2025-12-01 bis 2025-12-18, [Ausbau der Ansichten](journal-archive.md#2025-12-01-bis-2025-12-18-ausbau-der-ansichten). Der Wissenskorb hieß „in Arbeit“, das Suchformular entfiel, weil direkte Anfragen an CORS scheiterten. Verworfen ist ein bipartites Netzwerk.
- 2025-11-26 bis 2025-11-27, [Gründung als generischer CMIF-Explorer](journal-archive.md#2025-11-26-bis-2025-11-27-gründung-als-generischer-cmif-explorer). CMIF als Austauschformat, Parsen im Browser, ein briefzentriertes Datenmodell und Koordinaten über Wikidata wurden festgelegt. Verworfen sind Force-Graph, Sankey, Matrix und Chord-Diagramm für die Übersicht und die Anreicherung über lobid.
