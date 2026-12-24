---
title: Testing
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
created: 2025-12-03
updated: 2026-12-24
authors: [Christopher Pollin]
template:
  name: Vorlage Testing
  version: 0.3
  url: https://dhcraft.org/Promptotyping/promptotyping-document/testing
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-testing
related: [architecture, data, specification, uncertainty-specification, plan]
---

# Testing

Die Prüfung von CorrespExplorer hat fünf Ebenen: Modultests im Browser an echten Datendateien, einen Browser-Smoke-Test des Wegs durch die Seiten, eine Korpusprüfung des Parsers an Beständen außerhalb des Repositorys, Messungen der Oberfläche und Aufgabenprüfungen durch Agenten, die den Browser bedienen. Seit 2026-11-14 kommt ein fester Aufgabensatz hinzu, dessen Antworten `verification/task_set.py` aus den Daten berechnet und der in jeder Runde erneut läuft. Grüne Tests schließen Fehler der Oberfläche nicht aus, das zeigten alle Durchsichten seit Oktober 2026. Seit dem 23. Dezember 2026 startet [ein GitHub-Workflow](../.github/workflows/tests.yml) die Tests, die ohne Netz und ohne weitere Dateien laufen, bei jedem Push. Er veröffentlicht nichts und braucht keine Zugangsdaten. Ebenen und Garantien stehen unter [Teststrategie](#teststrategie) und [Was garantiert ist](#was-garantiert-ist), die Befehle unter [Ausführen](#ausführen).

## Direktlinks zu Raum, Themen und Erwähnungen

Am 13. Dezember 2026 öffneten die drei HSA-Direktlinks in Chrome bei 390 und 1280 Pixeln Breite zuerst in `e39ae64`, dann in `9401a9e` lokal und nach der Veröffentlichung auch online. Die Zählregeln stehen in [Daten](data.md#drei-zugänge-zum-schuchardt-bestand).

- Die frühere Ansicht [Raum und Zeit](https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json&view=spacetime), deren Adresse jetzt zu „Nach Jahren“ führt, zeigte 10.137 der 11.576 Briefe an 630 Orten. 304 hatten kein Jahr, weitere 1.135 keine verwendbaren Koordinaten.
- [Themenmatrix](https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json&view=topics) zeigte 1.622 Schlagwörter. 6.635 Briefe hatten mindestens eines, davon 2.051 genau eines.
- [Netzwerk mit Erwähnungen](https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json&view=network&variant=mentions) zeigte 1.030 Briefpartner und zusätzlich 1.456 Personen im Außenring. Die Anzeige 2.486 zählt die Schlüssel aus beiden Gruppen zusammen. Bei 179 der 1.030 Briefpartner fehlt die ID im HSA-JSON.

Die Gegenprobe im gesonderten Themennetz ließ alle tatsächlich vorhandenen Paare zu und hob das Knotenlimit auf. Bei 483 von 1.609 verbundenen Schlagwörtern lag die Knotenzahl im Stand `e39ae64` unter der Zeilensumme der Matrix. In `9401a9e` stimmten alle Knotenzahlen mit den Zeilensummen überein. Beide Läufe ergaben 34.652 verschiedene Paare. Nach der Veröffentlichung bestätigte die Forschungskoordination im unabhängigen Abgleich mit dem HSA-XML die Briefzahlen für alle 1.609 verbundenen Schlagwörter und alle 34.652 Paare ohne Anzeigegrenzen. Der [Regressionstest](../docs/js/tests/test-network.js) prüft zusätzlich die unabhängig ausgezählten 698 Briefe mit „Baskisch“ und 109 mit „Baskisch“ und „Spanisch“. Die frühere Zahl 579 erfasste nur Briefe mit mehreren Schlagwörtern. Bei 119 Briefen stand „Baskisch“ allein. Im HSA fehlten Fälle mit mehrfach vergebenem identischem Schlagwort in einem Brief sowie mit ID ohne URI. Diese beiden Fälle konnten dort nicht geprüft werden.

## Umbau von Personen, Briefen und Netzwerk

Am 24. Dezember 2026 wurden neun CMIF-Dateien fremder Anbieter über den Importdialog ohne Ergänzung geöffnet und je elf Adressen aufgerufen. Kein Lauf ergab Seiten- oder Konsolenfehler, die einzige fremde Adresse war die der Grundkarte.

- Ohne zentrale Person und mit Gesamtnetz: Theologenbriefwechsel (18.993 Briefe), Exilbriefe (1.481).
- Mit zentraler Person und Erwähnungen: Weber (10.623), Humboldt (559), Buber (222).
- Mit zentraler Person, ohne Erwähnungen: Henze (772), Wedekind (5.871, ohne Koordinaten), Hainhofer (5), Schmid zum Schwarzenhorn (26, alle aus 1649).

Eine getrennte Auszählung der Quelldateien ergab 77 Briefe zwischen Henze und Weil und 1.604 Briefe anderer, die Weber nennen. Die Oberfläche zeigt dieselben Zahlen. Beim HSA zählt sie 389 Erwähnungen für Meyer-Lübke und 313 für Urquijo, ebenfalls gegen die Datei geprüft. Keine der Dateien enthält Themen, diesen Fall deckt nur das HSA.

## Ansichten und Rückwege

Am 13. Dezember 2026 prüften separate Chrome-Läufe die folgenden Fälle. Die kleinen Fenster verwenden Touch-Emulation. Die unabhängigen Lesungen verglichen HSA-Angaben mit den Briefdaten und die Editionslinks mit den hinterlegten URLs.

- [Einstieg und Übergabe](../tests/browser/explorer_rework.py) prüft die Jahreszahlen, Graz, die Personenauswahl über Ansichten hinweg und den lokalen Schönbach-Import in einem zweiten, leeren Tab.
- [Netzwerk](../tests/browser/network_rework.py) prüft Suchtreffer, Zentrum, Briefzugang, Tastaturfokus, Zoom und Zurück. Die Briefzahl öffnet die Nachweise. Ein Namensklick setzt den Mittelpunkt.
- [Zeit](../tests/browser/timeline_rework.py) prüft Jahreswahl und Schreibrichtungen. Für 1913 sind 333 Briefe verzeichnet. Bei der Quartalsdarstellung des Gesamtbestands bleiben 166 nur jahresgenaue Briefe ohne Quartal. Hinzu kommen 304 ohne Datum. Ein einzelner Punkt ist mobil schwer zu treffen. Tabelle und Briefliste bleiben als Alternativen.
- [Kalender und Chronik](../tests/browser/calendar_history.py) prüft den 4. Februar 1912 mit 23 Briefen, ungenaue Datierungen, Layoutwechsel und Quellen. Im Test wurde der Wikidata-Dialog bis zur Bestätigung geöffnet. Es erfolgte keine Live-Anreicherung.
- [Briefwechsel](../tests/browser/briefwechsel.py) vergleicht die Nachweise beider Korrespondenzen mit dem XML. Die Auswahl von Brief und Quellenangaben hat je ein eigenes Bedienelement.

Die Skripte laufen mit `uv run tests/browser/<Dateiname>`. Bei `calendar_history.py` und `explorer_rework.py` ist ein lokaler Ausgabeordner als Argument erforderlich. `briefwechsel.py` erwartet die Basisadresse eines Servers über `docs/`. Der feste Aufgabensatz erreichte 39 maschinell bestätigte Antworten und 18 manuelle Aufgaben. Separate Browserproben ersetzen keine menschliche Abnahme.

## Direktlink zum Ortsdetail

Am 13. Dezember 2026 verglichen zwei unabhängige Lesungen die Grazer Ortsansicht mit dem Weg über die Briefe im Hugo Schuchardt Archiv. Bei schmaler Anzeige verdeckte der Kopf nach der Rückkehr den Ort. Beim Zurückgehen aus dem offenen Briefdialog blieb dieser über dem Ortsdetail liegen.

`python tests/browser/explorer_rework.py <Ausgabeordner>` prüft die lokale Fassung in Chrome bei 320, 360, 390 und 1366 Pixeln. Das Skript berechnet die erwarteten Briefzahlen aus der HSA-Datei. Der Link `explore.html?json=data/hsa-letters.json&view=places&placeDetail=2778067&year=1913` öffnete für Graz 59 von 2.371 Briefen. Die Gegenlesung verglich die 59 Kennungen mit dem CMIF. Bei 360 Pixeln führte der Test über „Ohne genauen Tag“ zu `o:hsa.letter.2835` und mit der Zurück-Taste zum Ort. Die Prüfung umfasst die Lage von Ortsname, Zahl und Filterknopf zwischen Kopf und Auswahlzeile sowie die Erreichbarkeit ihrer Mittelpunkte. Eine Probe auf einem physischen Telefon und die Abnahme des neuen Einstiegs stehen aus.

## Suche und geöffneter Brief in der Adresse

Am 23. Dezember 2026 fehlten der Suchbegriff der Briefliste und der geöffnete Brief in der Adresse. Der Export enthielt den ganzen Filter, auch wenn die Liste nur die Treffer einer Suche zeigte. `shared_letter_search` im [Smoke-Test](../tests/browser/smoke.py) sucht im Hugo Schuchardt Archiv nach „Spitzer“ und vergleicht CSV und JSON mit den Briefen, deren Absender oder Empfänger in der HSA-Datei so heißen. Der Test lädt die Adresse mit Suche und Brief neu, geht über die Zeitansicht zurück und öffnet einen Brief über der Personenansicht. Eine unbekannte Kennung öffnet keinen Dialog. An einer hochgeladenen Datei prüft er, dass beides nicht in der sichtbaren Adresse steht und nach dem Neuladen wiederkehrt. Ohne die Korrektur scheitert er an der ersten Adresse. Geprüft wurde in Chrome, die Dialoge auch auf Bildern bei 1440 und 390 Pixeln.

Eine unabhängige Durchsicht von `4b40702` fand vier Fehler. Der Schritt vom Brief zur Person leerte den Eintrag, zu dem Zurück führt. Die Suche las die Webadresse der Briefe mit, deshalb traf „Graz“ jeden Brief. Nach zwei Uploads füllte der Browser das Suchfeld mit dem Begriff der ersten Datei. Nach dem Schließen eines geteilten Briefs lag der Fokus auf dem Dokument. `letter_search_returns` und `letter_search_stays_with_its_file` im Smoke-Test sowie ein Fall der Suite Briefliste scheitern ohne die Korrekturen.

## Quellenprüfung und Tastatur

Die [Browserprüfung](../tests/browser/smoke.py) filtert die Ortsliste bis zur leeren Auswahl und öffnet anschließend sichtbare Treffer per Tastatur. Tab, Pfeiltasten, Pos1, Ende, Eingabe und Leertaste prüfen, dass der Fokus auf sichtbaren Orten bleibt. Die Ergebnisprüfung im [Aufgabensatz](../verification/task_set.py) liest für US-23 das VIAF-Linkziel und für US-37 den gemeinsamen Briefpartner im Personenvergleich. Sie prüft weder die Erreichbarkeit des externen Dienstes noch die historische Identifizierung.

Der lokale Gegenversuch in GOSSIP unter `reports/data/atlas-handoff-2026-12-12/check_receipt.py` prüft die Quellendatei gegen die hinterlegte Prüfsumme. Eine andere CMIF-Datei mit gleichem Namen und eine Sitzung ohne Quelldaten dürfen keine Briefe aus dem geteilten Korb anzeigen. Dieselben Bytes unter neuem Namen müssen dieselbe Auswahl ergeben. Nur das Herkunftsfeld für den Dateinamen darf abweichen. Bei gleichem Namen muss auch der JSON-Inhalt übereinstimmen. Der Test benötigt die lokal vorgehaltenen Originale.

Die Schönbach-Datei ergab als Einzelupload und über eine lokale Dateiliste dieselbe SHA-256-Prüfsumme. Die Wiederholung derselben Datei in der Liste ergab den erwarteten Schlüssel für zwei Einträge. Ein absichtlich unterbrochener Abruf der zweiten Datei ergab einen Sitzungsschlüssel. Die Prüfung kontrolliert die Herkunft, keine Dublettenentscheidung.

Die Einzelprüfung am 12. Dezember 2026 ergab bei US-01 und US-02 jeweils 11.576 Briefe aus `data/hsa.xml` über Datei und lokale Adresse. Bei 360 × 740 Pixeln ließen sich Graz und nach einer Suche Rabat per emulierter Berührung auswählen. Der Jahresfilter 1900 ergab 295 Briefe. Kamerawahl und Rücksetzen reagierten. Die Wahrnehmbarkeit einzelner Punkte im dichten Raum, reale Touchbedienung und die fachliche Abnahme bleiben offen.

## Ort und Person im Wissenskorb

Am 12. Dezember 2026 scheiterte US-35 am Stand `7f5d078` bei 1280 × 720 Pixeln. Die Ortstabelle fing den Klick auf „Ort zum Korb“ ab. Bei der Ausrichtung am Zeilenanfang reichte der Inhalt des Detailbereichs über die verfügbare Zeile hinaus. In der Ortsansicht nutzen beide Bereiche jetzt die Zeilenhöhe und scrollen innerhalb ihrer Grenzen.

`tests/browser/smoke.py` prüft US-35 und US-36 zusätzlich zum festen Aufgabensatz. Für 1280 × 720, 1366 × 900 und 390 × 844 Pixel öffnet jede Kombination ein leeres Browserprofil. Nach Auswahl per Klick oder Eingabetaste am fokussierten Knopf prüft der Test die Briefzahl im Korb, die gewählte Orts- oder Personenkennung im JSON und die Zahl der exportierten Briefe. Die Vergleichszahlen stammen aus `verification/task_set.py`. Dieses Skript führt beide Aufgaben weiterhin als manuell.

Die gesonderte Kontrolle der exportierten Briefkennungen nach dem Klick ergab für Graz an allen drei Größen dieselben 2.371 Briefe wie die Suche nach dem Absendeort in `hsa-letters.json`. Für die Person mit Kennung 71397982 stimmten bei 1280 × 720 alle 447 Briefe mit der Auswahl nach Versand- oder Empfangsrolle überein. Verglichen wurden die Häufigkeiten je Kennung. Der Lauf in Chrome prüft weder die vollständige Tab-Reihenfolge noch ein physisches Touchgerät.

## Suche nach abweichenden Tagesdaten

Am 12. Dezember 2026 prüfte der lokale GOSSIP-Lauf `reports/data/atlas-handoff-2026-12-12/check_receipt.py` die elf Versandkonflikte der Schnitzler-Hauptdatei. Bei L00206 nach „2. 5. 1895“ suchen, im Treffer den Wortlaut mit dem Jahr 1893 vergleichen und den Beleg öffnen. Das Intervall für den Empfang endet im Attribut am 4. Mai und im Wortlaut am 6. Mai. Die unabhängige Bildprüfung fand am Desktop einen Umbruch nach jedem Zeichen. Nach Korrektur der Spaltenwahl blieb die Angabe bei 390 und 1280 Pixeln auf einer Zeile.

Alle elf Briefe einzeln in den Korb aufnehmen und im Detail durchsuchen. CSV und JSON enthalten die gesamte Auswahl. Für den geprüften Rückweg dieselbe Datei in einem leeren Profil öffnen und den generierten Korblink laden. Der Test vergleicht Rollen, Versand, Empfang und Verweise mit dem lokalen XML und liest den JSON-Export erneut. Er prüft weder die Zwischenablage noch den Bezug einer anderen Dateifassung. Die fachliche Abnahme steht aus.

Der erste abgeschottete Browserlauf bestand 37 von 43 Prüfungen. Nach Beschränkung der Netzwerksperre auf externe Abrufe und größerer Warteschlange des lokalen Servers blieb nur der blockierte Kartenstil reproduzierbar. Die anderen fünf Ausfälle sind keiner einzelnen Ursache zugeordnet. Im Offline-Modus blockiert der Test OpenFreeMap gezielt und verlangt den Hinweis auf die fehlende Grundkarte und eine sichtbare Kartenfläche. Nur der erwartete Blockierfehler des konkreten Stils ist dabei zulässig. Der Online-Modus wurde nicht geprüft. Der abschließende Lauf bestand alle 43 Offline-Prüfungen und alle 213 Modultests. Im separaten Aufgabensatz überschritt US-34 beim Laden einmal die Zeitgrenze. Die vollständige Wiederholung bestand alle 37 automatisierten Aufgaben. Für die übrigen 20 steht eine manuelle Bewertung aus.

## Empfangsdatum und Übermittlung

Der private GOSSIP-Test `reports/data/atlas-handoff-2026-12-12/check_receipt.py` öffnet die Schnitzler-Hauptdatei im klassischen Explorer und lädt den Tab neu. Über die Briefnummer L03266 die Datumsgrenzen des Empfangs mit dem Wortlaut vergleichen. Bei L00229 die Vermutung zum Ort der Umleitung prüfen, bei L04323 den Empfang über den Jahreswechsel. Die Quellenangaben mit der Tastatur öffnen. Die URL wird lokal geprüft. Eine Prüfung der externen Erreichbarkeit findet dabei nicht statt.

Bei Tagesangaben vergleicht der Test ein vollständiges ISO-Datum mit dem numerischen Wortlaut Tag.Monat.Jahr. Er markiert die Abweichung zur Prüfung und entscheidet keine historische Datierung. Die Belege wurden bei 360, 390 und 1280 Pixeln geprüft. Die fachliche Abnahme bleibt offen.

## Datierung und Ort weiterer Handlungen

Im lokalen Import die Umleitung in L03266 und L00229 der Schnitzler-Hauptdatei prüfen. Beim ersten Fall muss die Datierung, beim zweiten der Ort den Quellenvermerk `evidence="conjecture"` behalten. Dazu `furtherActions` mit der dekodierten Spalte `further_actions_json` und den direkten XML-Elementen vergleichen. Der private Prüfweg liegt in GOSSIP unter `reports/data/atlas-handoff-2026-12-12/check_actions.py`. Die Tests der bisherigen CSV-Spalten prüfen auch die Position der optionalen Objektkennung.

Am 12. Dezember 2026 ergab der feste Aufgabensatz im Browser 35 bestätigte Antworten und keine abweichende Antwort. 22 Aufgaben erfordern eine manuelle Prüfung. Der Vergleich der Exportfelder ersetzt keine fachliche Bedienprobe.

## Alte Demo-Links

Die statische Übersicht hat bereits die Klasse `active`, während die Beispieldaten noch laden. Im Test `retired_links` erst die Weiterleitung zum JSON-Datensatz, dann das Ende der Ladeanzeige und die Briefzahl prüfen. Sonst kann der anschließende Seitenwechsel das Einlesen unterbrechen.

## Transferprüfung an einem zurückgehaltenen Bestand

Als zusätzliche, beim Bau zurückzuhaltende Quelle ist der [CMIF-Stand des Corpus of Berlin Intellectuals](https://raw.githubusercontent.com/DiScholEd/berlin-intellectuals/6272fa2d8140c0b1aecf737d93bd3b66c6767d09/cmif_bi.xml) festgelegt. Die XML-Datei an diesem Commit war bei der Vorbereitung lesbar und enthält 182 Briefbeschreibungen. Vorab geprüft sind Quelle und Struktur. Ein Import oder eine fachliche Abnahme am nächsten Werkzeug steht aus.

## Gebrauchsprüfung der Ansichten 2026-11-28

- HSA, 30. Dezember 1913: Gegen die vier TEI-Datensätze geprüft. Der Kalender und die Briefdetails ergeben drei eingehende und einen ausgehenden Brief. Die Tagesauswahl ist per Tastatur und über den Direktlink mit `year=1913&day=1913-12-30` erreichbar. Das Jahr umfasst 328 taggenau, drei monatsgenau und zwei jahresgenau datierte Briefe. Die fünf ohne genauen Tag lassen sich zusammen öffnen. Bei geringer Fensterbreite werden die Monate untereinander dargestellt.
- Themen: Am HSA enthält die Gesamtansicht 1.622 Themenflächen, die Gruppe „Sprachen als Thema“ 348. Die Suche, die Tabellenalternative und die Filterwahl sind getrennt geprüft. Eine Beschriftung, die gekürzt werden muss, zeigt den vollständigen Namen bei Fokus.
- Personenkreis: Vergrößern, Verschieben, zusätzliche Beschriftungen und Einpassen auf Desktop und Mobilgerät geprüft. Die Such- und Sortierleisten der Personen und Orte wurden bei 390 und 1280 Pixeln bedient.
- Zweiter Bestand: Der normale Upload der beigefügten Schönbach-Datei liefert fünf Briefe. Das Jahr 1911 enthält einen Brief. Editionslink, beide Beteiligten, Absendeort und die Auswahl für CSV und JSON wurden gegen die TEI-Quelle geprüft. Die Gesamtnetzansicht mit mindestens einem Brief zeigt die beiden in der Datei verzeichneten Briefwechsel.

Der feste Forschungsaufgabensatz ergab 35 automatische Bestätigungen und 22 Aufgaben zur manuellen Prüfung. Von diesen wurden US-13 und US-14 zusätzlich bedient und mit dem XML verglichen. Bei US-47 stimmt die Zählung für Graz im Ortsregister, das gemeinsame Register bleibt offen. Nach der Korrektur zeigt der Schönbach-Brief von 1911 den Absendeort Zdislavice und den Empfangsort Graz auch im Detail und im gefilterten Export. Der integrierte Stand bestand die 24 Edge-Smoke-Prüfungen einschließlich Modultestlauf. Die weitere Gegenprüfung des Parsers am lokalen SZD-Korpus bestand alle 24 Prüfungen. Der Arbeitsstand ist lokal. Eine Erprobung bei einem Editionsprojekt außerhalb dieser Entwicklungsrunde steht aus.

## Modellprüfung 2026-11-28

- Die Unsicherheitsfelder aller 11.576 HSA-Briefe wurden nach Briefkennung zwischen XML-Import und vorberechnetem Bestand abgeglichen. Der bestehende HSA-Link für 1913 ergibt 333 Briefe, der Link für Briefe außerhalb der Jahresachse 304.
- Der Browser-Smoke-Test prüft den Wechsel vom Jahr zur Auswahl außerhalb der Jahresachse mit aktivem Sprachfilter sowie Direktlinks und Browsernavigation für Netzwerk und Themen. Der feste Aufgabensatz ergab 35 automatisch bestätigte und 22 manuell zu prüfende Aufgaben.
- `uv run verification/check_local_corpus.py --channel msedge` prüft Dateilisten mit Leerzeichen, Umlaut und Raute im Dateinamen. `node --test verification/test-runner.test.mjs` prüft die Fehlerzählung bei fehlgeschlagener Testbereinigung.
- Die unabhängige XML-Gegenprüfung am lokalen SZD-Bestand bestand alle 24 Prüfungen. Ältere JSON-Exporte mit automatisch gesetzter hoher Datierungssicherheit benötigen für die Unterscheidung einen neuen Import der Quelle.

## Teststrategie

| Ebene | Werkzeug | Fehlerklasse, die nur sie sieht |
|---|---|---|
| Modultests | `docs/test.html` mit den Suites aus `docs/js/tests/run-all-tests.js` | falsche Logik in Parser, Zählung, Filter, URL-Zustand, Export, Geometrie der Figuren |
| Smoke-Test | `tests/browser/smoke.py` (Playwright, Chrome headless) | Fehler, die nur die geladene Seite zeigt: Laden, Konsole, Navigation, Historie, Import, Export |
| Korpusprüfung | `verification/check-corpus.mjs` | Parserfehler an einem ganzen echten Bestand, der nicht gebündelt werden darf |
| Messung | Dichtemessung des ersten Bildschirms, Kontrastrechnung, Bildrate | zu viele Ebenen und Flächen, zu geringer Kontrast, langsames Zeichnen |
| Aufgabenprüfung | Agenten mit Browser, fester Aufgabensatz (`verification/task_set.py`) | ob Forschende ihre Fragen in der Oberfläche beantworten können |

Die Regel des Projekts heißt, keine Mock-Daten zu verwenden. Einzelne Fälle der Suites Letters, Dashboard, Topics, Selection und Personenprofil bauen trotzdem kleine Briefobjekte im Test, etwa für Grenzfälle, die kein Bestand enthält. Ob die Regel das zulässt, steht beim Operator ([plan.md](plan.md#warten-auf-den-operator)). Alle anderen laden echte XML-Dateien aus `docs/data/` über die Produktionsfunktion `parseCMIF`, wo sie die Indexform der Vorprozessierung brauchen, `docs/data/hsa-letters.json` unverändert (Entscheidung des Operators vom 2026-10-30). Ein neuer Fall wird als Brief in eine Fixture-Datei aufgenommen. Tests importieren die echten Funktionen und duplizieren keine Helfer.

## Was garantiert ist

Für jede Prüfung: ob sie gegen den Code läuft, den das Werkzeug nutzt, ob sie die echten Daten abdeckt, und ob sie fehlschlagen kann.

| Prüfung | Was sie behauptet | Code des Werkzeugs | echte Daten | kann fehlschlagen |
|---|---|---|---|---|
| Suite CMIF Parser | Briefsätze, Unsicherheit, weitere Handlungen, Datumsgrenzen, Registerkennungen, Entsprechungen, Zusammenführung je Datierung, unplausible Jahre, seit `f856e11` die Fälle der Parserprüfung an `test-parser-cases.xml` (ergänzter Datumswortlaut, weitere Absendeorte, Anschriften, Verweise ohne Normdatum, Platzhalter, Uhrzeit) | ja, `cmif-parser.js` und `utils.js` | Fixtures, darunter unverändert übernommene Einträge dreier Grazer Editionen | ja |
| Suites Aggregation, State Manager, Selection | Zählungen aus den Briefen, seit `65ea4b8` auch Absender und Jahre eines Orts aus der Auswahl, Filter, URL-Zustand mit Jahr, Gegenüber und Briefauszug, Marken und Zahl der Auswahlzeile (`selectionMarks()`, `drawerCountText()`) | ja | Fixtures und das ganze HSA | ja |
| Suites Spacetime, Network, Topics, Orte und Jahre | Projektion des Editionsvergleichs, Zählung je Ort und Jahr in beiden Rollen, Ausschnitt der Karte, Geometrie des Korrespondenzkreises, Zeichenfolge und Trefferbreite der Sehnen (`chordPaintOrder()`, `chordHitWidth()`), Zählung, Ordnung mit den Sprachen als eigener Gruppe, feste Tönungsskala und Treemap der Themen | ja, über die exportierten reinen Funktionen | das ganze HSA, Raster und Anteile gegen eine unabhängige Zählung für Paris 1882 bis 1892 | ja |
| Suite Letters (seit `c6185bc`) | Briefe ohne Platz auf der Zeitachse, Datumsordnung, Richtung von der zentralen Person aus, Gruppen nach Jahr und Monat, Jahresprofil, voriger und nächster Brief eines Briefwechsels | ja, `letters-view.js` | Fixtures und das HSA, die Spalten 1913 und ohne Jahr gegen eine eigene Zählung der Datei | ja |
| Suite Time (seit `c6185bc`) | Intervall eines Briefs auf der Achse, Wahl der Auflösung, Seite eines Briefs zur zentralen Person, Briefe und Abschnitte eines Zeitraums | ja, `timeline-view.js` | das HSA für 1912 und 1900 bis 1905 gegen eine getrennte Zählung | ja |
| Suite Personenprofil | Briefe von, an und über eine Person, Raster nach Zeitraum und Genauigkeit der eigenen Briefe, Nennungen vor dem ersten Brief, Sprache als BCP-47-Adresse | ja, `person-profile.js` und `cmif-parser.js` | das HSA für Rudolf Meringer mit in Python gezählten Werten, Gauß und Bessel, dazu kleine erfundene Briefe | ja |
| Suite Adressen der Ansichten | frühere und gültige Werte von `view` und `variant`, Ziel und Hinweis bei fehlenden Daten | ja, `view-address.js` | keine Briefe, die Bestände sind als Eigenschaften beschrieben | ja |
| Suite Erwähnungen, Pausen und Summen | Nennungen nach Schreibenden und Genannten, Zahlen der Personenliste gegen das Profil, Filter „Erwähnung“, Suche nach nur Erwähnten, längste Pause, erste Nennung, Summen eines Zeitraums, Themenanteile an Briefen mit Themenangabe | ja, `person-profile.js`, `exchange-year-chart.js` und gemeinsame Helfer | das HSA mit festgehaltenen Zählwerten | ja |
| Suite Exchange Years | Jahresvergleich zweier Briefwechsel mit Richtungen und Briefen ohne Jahr | ja, `exchange-analysis.js`, `exchange-year-chart.js` | das HSA | ja |
| Suite Dashboard (seit `c6185bc`) | Zählungen der Startansicht, `countOf()`, `languageOrder()` und `dominantLanguages()`, Rahmen und Projektion der kleinen Karte | ja, `overview-view.js`, `selection-ui.js`, `mini-figures.js` | Fixtures und das HSA | ja |
| Suites Formatters, Security, Basket, correspSearch, DOM Cache | Anzeige der Unsicherheit, `sharedLetterLabel()`, Escaping, Korb, API-Antworten, DOM-Zugriff | ja | Fixtures, HSA, zwei gespeicherte API-Antworten | ja |
| Suite Research Paths and Export | Zählungen aus `summarizeCorpus()`, Korbauswahl einer Ansicht (`basketSelectionForView()`), CSV- und JSON-Export mit den Spalten der neuen Parserfelder, Filtersatz, Personenindex mit Normdaten | ja, `research-paths.js`, `knowledge-path.js`, `export.js`, `view-support.js`, `utils.js` | Fixtures und das HSA | ja |
| Suite Counting rules | eine Zählregel je Angabe in allen Ansichten: Person je Brief, alle Absender, bekannte Orte, Koordinaten, Jahr, Platzhalter | ja, `utils.js`, `network-model.js`, `research-paths.js` und die Ansichten mit eigenen Listen | Briefnachweise des Theologenbriefwechsels, von Hand gezählt | ja, alle Fälle scheiterten vor der Änderung |
| Suite Demo | Standardschwelle, Kanten, Ego und Organisationen des Netzwerks an der Testdatei `demo-showcase.xml`, escapte Tabelle der Textalternative an `test-hostile.xml` | ja, `network-model.js`, `network-view.js` und `view-support.js` | nur Testdateien, darunter die synthetische Datei des früheren Tutorials | ja |
| Smoke-Test | siehe [Browser-Smoke-Test](#browser-smoke-test) | ja, die ausgelieferten Seiten | HSA, die Testdatei `demo-showcase.xml` über den Importdialog | ja, Exit-Code nur bei vollem Erfolg 0 |
| Korpusprüfung | jeder Eintrag eines Bestands entspricht seiner Quelldatei | ja, der Parser über jsdom | ein ganzer externer Bestand | ja |
| Fester Aufgabensatz | die Oberfläche gibt die aus den Daten berechnete Antwort | die Antworten rechnet `task_set.py` ohne Code des Werkzeugs, die Oberfläche liest es mit `--browser` oder ein Mensch von Hand | das ganze HSA | ja, sobald jemand die Antwort abliest. Eine abweichende Antwort meldet `--browser` als „nein“, der Exit-Code ist nur 1, wenn das Skript selbst eine Probe nicht ausführen kann |

Die Modultests prüfen nicht das gezeichnete Bild (D3, MapLibre, Zeichenflächen), nicht die Aggregationen, die nur in `explore.js` stehen, und keine externen Dienste.

## Abnahme

| Frage | Methode | Ebene | Stand |
|---|---|---|---|
| Liest das Werkzeug, was die Quelle sagt? | Modultests, Korpusprüfung, unabhängige Datenprüfung | automatisch und durch Agenten | Datenprüfung am Bestand von Stefan Zweig Digital vom 2026-11-14 ohne verlorenen oder doppelten Eintrag, die gefundenen Parserfehler behoben ([Journal](journal.md)) |
| Zeigt jede Ansicht die richtige Zahl? | fester Aufgabensatz | Aufgabe mit berechneter Antwort | Automatisierter Browserlauf am 2026-11-16, verbleibende manuelle Aufgaben und US-40 offen |
| Lässt sich die Oberfläche bedienen? | Bedienprüfung durch Agenten mit Zeiger und Tastatur | Agent im Browser | Raum-Zeit am 2026-11-14 geprüft und umgebaut |
| Dient sie den Forschenden? | Urteil am Bildschirm | Operator, Forschende | nichts abgenommen. Gutgeheißen hat der Operator die Startansicht im Stand von `b189cb5`, die Startseite als Figur und die Wahl von Raster und Anteile ([design.md](design.md)) |

## Mobile Zeitansicht

Der Browser-Smoke prüft im klassischen Explorer bei 1280 × 800 und 360 × 740, ob Legende, Jahresprofil und Einzelmarke per Tastatur und Touch erreichbar sind. Der HSA-Zeitfilter für Graz, 1913 und Deutsch führt zum nur aufs Jahr datierten Editionsbeleg `o:hsa.letter.2835`. Der mobile Aufklapper enthält die Sprachfilter, die Eingrenzung auf ein einzelnes Jahr lässt sich an der Filtermarke lösen.

Die unabhängige Prüfung öffnete diesen Editionsbeleg und den undatierten Beleg `o:hsa.letter.6465` in GAMS. Sie prüfte die leere Auswahl, den Erhalt von Orts- und Sprachfiltern beim Wechsel zu „ohne Datum“ und das Scrollen bei einer senkrechten Touch-Geste am Profil.

Der Dichtecheck bestand im HSA mit und ohne Jahresfilter bei beiden Breiten. Bei 360 Pixeln waren für 1913 nach der Änderung 15 statt 21 Bedienelemente im ersten Bildausschnitt sichtbar.

## Gemeinsame Filterseitenleiste

Die automatisierte Browserprüfung öffnet den Filter bei 1280 × 800 und 360 × 740. Sie prüft die Jahresfelder, den Fokus beim Öffnen und nach Escape, unveränderte Auswahl beim Schließen und das Zurücksetzen. Ausgangspunkt sind die 333 HSA-Nachweise von 1913, die Einschränkung auf taggenaue Datierungen ergibt 328.

Die Dichtemessung der Zeitansicht bei 360 Pixeln hält der [Abschnitt zur mobilen Zeitansicht](#mobile-zeitansicht) fest. Die fachliche Abnahme durch den Operator steht aus.

## Öffentliche Einstiege und Seitenrahmen

Der Smoke-Test prüft Wortmarke, Projektlinks und Sprung zum Hauptinhalt am Explorer und an der Projektseite bei 360 und 1280 Pixeln. Er öffnet die Adressen der früheren Startseite und des Atlas und prüft, dass sie in den Explorer führen.

## Import, Filter und Verlauf

Bei der gespeicherten Meinong-Abfrage die dritte Seite zunächst auslassen. Es muss eine Gruppe erscheinen und die Lücke 21–30 sichtbar sein. Die dritte Seite nachladen. Die Warnung muss verschwinden. Im Vergleich mit der Boltzmann-Datei die getrennten Dateiprüfsummen und den gemeinsamen Quellenverweis im Export prüfen.

### Datumswortlaut und Importreihenfolge

Am 12. Dezember 2026 die lokalen CMIF-Dateien `jean-paul-001.xml` und `humboldt-001.xml` des Editionsvergleichs in beiden Reihenfolgen importiert. Für 6.079 eindeutige `atlas_uid` stimmten Quelle, Anbieter, Lizenz, Briefnummer, Dateiname, Editionsangabe, Datum, Wortlaut und Datumslisten zwischen CSV und JSON überein. Vor der Korrektur fehlten in CSV 5.699 Wortlaute neben normalisierten Daten. Zur Gegenprüfung die nichtleeren Wortlaute der direkten Datumselemente unter Versandaktionen je Datei mit ihren Häufigkeiten zählen. Bei mehreren Elementen nur die Liste auswerten, sonst den Einzelwortlaut. Damit stimmen alle 5.700 Wortlaute nach Leerraumbereinigung überein. Bei beiden Mehrfachangaben zusätzlich Reihenfolge, Text und Attribute gegen XML geprüft.

- `I_1-fb` enthält „12. (?) Mai 1781“ bei `when="1781-05-12"` und `cert="medium"`.
- `H0016727` nennt bei gleichen Grenzen für 1834 im zweiten Wortlaut zusätzlich 1838. Die Bedeutung des Trennzeichens bleibt offen.
- `H0020421` nennt den 25. und 28. Juli 1848 mit jeweils hoher Sicherheit. Die Suche in der Belegtabelle fand den Eintrag bei 360 und 1280 Pixeln über beide Schreibweisen des zweiten Tages mit und ohne führende Null, das ISO-Datum und die Kennung. Die Anzeige nennt beide Tage. Der Modultest prüft den Unterschied zu einer sprachlichen Wiederholung. Die Angaben allein entscheiden nicht, wann der Brief tatsächlich abgeschickt wurde.

Die Wiederholung mit den CMIF-Dateien der Druckedition und des Nachlasses vom 11. November 2026 ergab 3.501 eindeutige Kennungen. Die beiden Einträge mit Nummer 651 behielten ihre Zusätze `#row=651` und `#row=657`. Die drei vollständigen Dateien des Dreiecks ergaben 356 Kennungen. Auch in diesen Gruppen blieben die geprüften Felder bei umgekehrter Dateireihenfolge gleich. Eine andere Reihenfolge innerhalb einer Datei ist damit nicht geprüft.

### Dateiauswahl und Verlauf

Am 12. Dezember 2026 ergab die gemeinsame Auswahl von `humboldt-gauss.xml` und einer Kopie mit zusätzlichem Zeilenumbruch vor der Korrektur 55 statt 54 Einträge im Vergleich. Der Eintrag ohne Schlüssel erhielt je Import eine eigene Zeilenkennung. Der Modultest prüft beide Reihenfolgen, identische Bytes, nachträgliches Hinzufügen und einen unabhängigen Bestand. Im Browser blieb zunächst nur dieser Bestand verfügbar. Nach Auswahl einer Fassung wies der Vergleich je Seite genau eine Dateiprüfsumme aus.

Der Smoke-Test lädt eine gespeicherte correspSearch-Seite und lässt die Folgeseite mit HTTP 503 scheitern. Die empfangenen Briefnachweise, der Hinweis und die Quellenangaben im JSON-Export müssen zusammenpassen. Ein zweiter Prüffall ermittelt die erwarteten Brief-IDs aus dem mitgelieferten HSA. Er verbindet Jahr, Absendeort, Person und Briefsprache, prüft den Direktlink, wechselt die Ansicht und liest nach Browser-Zurück sowie Browser-Vorwärts die Brief-IDs im CSV- und JSON-Export.

## Gemeinsame Briefbelege

`tests/browser/briefwechsel.py` prüft den tagesgenauen HSA-Beleg `o:hsa.letter.654`, die Monatsangabe in `o:hsa.letter.975` und den undatierten Beleg `o:hsa.letter.646` im Explorer und in der HSA-Demo. Der Browsertest gleicht die Editionsadresse und die getrennte CMIF-Quelle ab. Die unabhängige Prüfung öffnete den Editionsbeleg in GAMS. Der gemeinsame Import der Dateien Humboldt–Bessel und Nachlass Schönbach prüft für beide Belege die jeweils eigene Metadatenadresse und Lizenz. Humboldt–Bessel, Briefnummer 74, zeigt eine ausdrücklich unsichere Zeitspanne und den Hinweis auf den fehlenden Editionslink.

## Jahresvergleich der Briefwechsel

`tests/browser/briefwechsel.py` liest die originale CMIF-Datei und prüft die beiden Schreibrichtungen und vollständigen Belegmengen für 1912 und 1913 im Explorer und in der HSA-Demo. Die Gruppe ohne eindeutiges Jahr wird getrennt auf ihre Nachweise und erreichbaren Editionslinks geprüft. Der Modultest verwendet den vorhandenen TEI-Testfall mit einer Spanne von 1850 bis 1950 und prüft, dass ihr Nachweis außerhalb der Achse bleibt.

Die unabhängige Gegenzählung am 2026-11-28 im CMIF zählt für 1913 bei Lacombe 46 und bei Urquijo 45 Briefdatensätze mit Schuchardt auf der Gegenseite. Ohne eindeutiges Jahr bleiben neun beziehungsweise sechs. Der Archivdatensatz `o:hsa.letter.654` gehört trotz der Erwähnung Lacombes nur zur Urquijo-Reihe. Bei einem Jahresfilter muss die Prüfung berücksichtigen, welche Datensätze dieser Filter noch einschließt.

## Feste Aufgaben

Bei US-13 und US-14 öffnet die Browserprüfung den Brief über die Suche. Sie vergleicht die sichtbaren Bezeichnungen je Kategorie einschließlich Mehrfachnennungen und die Anzahlen mit dem lokalen JSON. Die Reihenfolge spielt keine Rolle. Den Link zur Edition prüft sie als vollständigen Wert von `href` ohne Aufruf der Zielseite. Für diese beiden Aufgaben entfällt die Normalisierung der Tausenderpunkte.

Jede Story in [specification.md](specification.md#epics-und-user-stories) hat eine Aufgabe am gebündelten Hugo Schuchardt Archiv mit einer Rechenregel. `verification/task_set.py` berechnet die Antworten aus `docs/data/hsa-letters.json`, für US-01 und US-02 aus `docs/data/hsa.xml`, ohne Code des Werkzeugs zu laden. Es überträgt `personKey`, `placeKey`, die Platzhalter für unbekannte Orte und das gültige Jahr der Specification nach Python und nennt je Aufgabe Ansicht und Adresse, unter der die Antwort abzulesen ist. In jeder Runde liest ein Mensch oder ein Agent die Antwort in der Oberfläche ab, eine Abweichung ist ein Befund und wird einer Story, der Gestaltung oder den Daten zugeordnet. Die Arbeitsweise hat der Operator am 2026-11-14 angenommen.

Seit `d9f740b` liegt das Skript im Repository. Es führt die Aufgaben aller Stories mit Antwort und die zwölf Aufgaben der Bedienprüfung der Raum-Zeit-Ansicht als ST-a bis ST-l, deren Gegenstände aus den Skripten jener Prüfung rekonstruiert sind und die von Hand bleiben. Wo kein robuster Selektor besteht, markiert es eine Aufgabe als „von Hand“. Die Probe im Browser vergleicht die Zahlen der Antwort mit dem Text der Ansicht nach Entfernen der Tausenderpunkte. Der Browserlauf vom 2026-11-16 las die automatisierbaren Antworten ab. Sein Ergebnis steht im Prüfstand unten.

Berechnete Antworten, Stand 2026-11-14, Datei `hsa-letters.json` mit `meta.generated` 2026-10-29. Am 2026-11-15 hat `task_set.py` am Stand `65ea4b8` dieselben Antworten gerechnet, dazu US-26 mit 627 Briefen, US-22 mit 1.031 Personen und US-36 mit 447 Briefen:

| Story | Antwort |
|---|---|
| US-03, US-19 | 11.576 Briefe |
| US-01, US-02 | 11.576 `correspDesc` in `hsa.xml` |
| US-04, US-22 | 1.031 Personen (852 mit Normdaten-ID), 774 Orte |
| US-27 | 10.991 Briefe auf den Tag datiert |
| US-40 | 6.551 Briefe mit erwähnten Personen |
| US-11 | Georges Lacombe, 524 Briefe, vor Julio de Urquijo Ybarra (521) und Leo Spitzer (447) |
| US-42 | 1.030 Korrespondenten um Schuchardt |
| US-06 | Graz (2778067), 2.371 Briefe |
| US-07 | 1.851 Briefe Schuchardts aus Graz |
| US-08 | 139 Orte mit GeoNames-ID ohne Koordinaten |
| US-41 | Paris, 1912 mit 56 Briefen |
| US-24, US-26 | „Publikationsversand“, 627 Briefe. Mit den Sprachen als Themen stünde „Baskisch“ (Lexvo) mit 698 Briefen vorn |
| US-25 | José Leite de Vasconcelos, 41 Briefe |
| US-44 | Höhepunkt 1883 mit 33 Briefen |
| US-43 | 295 Briefe im Jahr 1900 |
| US-10, US-36 | 447 Briefe mit Leo Spitzer |
| US-09 | Georges Lacombe an zweiter Stelle nach Schuchardt |
| US-12, US-28 | `o:hsa.letter.8720`, 1859-01-12, Felix von Brusselle an Schuchardt |
| US-13 | zwei Personen, zwei Orte, zwei Themen |
| US-14 | https://gams.uni-graz.at/o:hsa.letter.654 |
| US-16 | 1.393 französische Briefe |
| US-18 | 284 Briefe |
| US-23 | VIAF 71397982 |
| US-37 | ein gemeinsamer Korrespondent, Hugo Schuchardt |
| US-05 | 1912 mit 510 Briefen, 304 Briefe ohne Datum |
| US-15, US-32 | 2.314 Briefe von 1900 bis 1910 |
| US-31 | erster Brief `o:hsa.letter.1426` am 1912-02-03, 447 Briefe |
| US-34 | 1912-02-04 mit 23 Briefen |
| US-20 | 270 Briefe |
| US-21 | 980 Zeilen |
| US-35 | 2.371 Briefe |
| US-39 | 304 Briefe „Ohne Datum“, alle übrigen Merkmale null |
| US-46 | keine Figur zu Poststempeln, kein Brief hat `postmark` (Stand 2026-11-15) |
| US-47 | wie US-06 |
| US-48 | wie US-16 |

Keine berechnete Antwort haben US-29 und US-30 (Wikidata), US-38 (geprüft mit der Korpusprüfung), US-45 (nicht bedient), US-17 und US-33 (nicht mehr bedient). Die Antworten zu US-28 und US-34 sind seit dem 13. Dezember 2026 in Chronik (seit dem 24. Dezember 2026 in „Briefe“) und Kalender ablesbar, die Probe im Skript liest sie noch aus der Tabelle der Zeitansicht. US-49 bis US-55 haben noch keine Aufgabe im Skript. Der spätere Browserlauf ist unten dokumentiert.

## Browser-Smoke-Test

`tests/browser/smoke.py` startet einen lokalen Server auf `docs/`, steuert Chrome headless über Playwright und meldet je Prüfung eine Zeile. Erwartete Zahlen liest es aus den gebündelten Daten. Maßgeblich ist die Liste in `_checks()`. Sie umfasst inzwischen auch Kalender, Chronik, Vergleich und Personenprofil. Die folgenden Punkte erklären den Zweck der Prüfungen aus dem November:

- Test-Runner ohne Fehlschlag
- alle Ansichten der Liste `VIEWS` des Skripts mit dem HSA, seit `d9f740b` mit Raum-Zeit, ohne Konsolen- und Seitenfehler, Laden unter der Zeitgrenze (`--load-limit`, Vorgabe 5 Sekunden, Entscheidung E10)
- Testdatei (seit dem Refactoring, ersetzt den Demo-Link): `demo-showcase.xml` wird im Explorer als eigene Datei geöffnet, ohne Ergänzung, das Netzwerk hat mit seiner Standardschwelle Knoten. Die Prüfung sichert den Weg eigener Daten in den Explorer.
- Stillgelegte Links (seit dem Refactoring, ersetzt „Tour einmal je Browser“): `view=activity` und `view=chronik` mit `demo=true&tour=0` öffnen den Kalender und die Chronik in „Briefe“ ohne Konsolen- und Seitenfehler, ein Link mit `demo=true` ohne Datensatz öffnet die Übersicht des Archivs. Die Prüfung sichert, dass ältere Links weiter öffnen.
- Gesamtnetz: beim HSA nicht angeboten und seine Adresse führt mit Hinweis zum Kreis. Vier Dateien des Repositorys zusammen haben keine zentrale Person und zeigen es.
- Adressen von Ansichten, für die ein Bestand keine Daten hat, führen mit Hinweis zur nächstliegenden, geprüft an `test-counting.xml`
- Link ohne Datensatz öffnet das Archiv und nennt den Grund im Importdialog
- Zurück führt zur vorigen Ansicht, geteilter Filterlink zeigt die gefilterten Briefe, deren Zahl die Prüfung seit `d9f740b` in der Auswahlzeile der Briefliste liest
- CSV-Export mit BOM und Normdatenspalten, Stern legt die Person in den Korb
- Balken „Spanne“ und Hinweis der Karte auf die Ortsliste
- Angezeigte Zahlen (seit dem 23. Dezember 2026): gesendete und empfangene Briefe je Person, Briefe je Ort und Sprache und die Höhe der Jahresbalken gleichen einer Zählung der HSA-Datei, ohne Filter und nur mit tagesgenau datierten Briefen. Auf der Karte prüft der Test einen gefilterten Ort im Popup, alle Orte ohne Filter zählt die Suite Aggregation.
- Wissenskorb (seit dem 23. Dezember 2026): Einzelne Briefe und eine Person bleiben nach dem Neuladen im Korb, die Zahl der Verbindungen und die Briefe der CSV-Datei gleichen einer Zählung der HSA-Datei
- ein Jahresbalken wählt sein Jahr, die Zahl der Auswahlzeile öffnet seine Briefe im Briefauszug, die Zeitansicht bleibt (seit `d9f740b`, vorher über den entfallenen Knopf der Zeitansicht)
- Seitenstruktur, ruhendes Netzwerk unter reduzierter Bewegung, Entscheidung E8 mit JSON-Indizes und Tabellen, deren Briefzahlen seit dem 23. Dezember 2026 einer Zählung der HSA-Datei gleichen
- Themen: eine Zeile je Thema der Datei, Enter setzt das Thema, alle Zeilen bleiben, ein Korrespondent des Streifens setzt den Personenfilter dazu
- Startansicht, Filter (seit `c6185bc`): Ein Thema filtert Personen, Karte und Auswahlzeile, die Zahl der Zeile gleicht einer Zählung der Datei, ein zweiter Klick löst, eine Zeile der Personenliste wählt mit der Tastatur eine Person.
- Startansicht, Skala des Zeitdiagramms (seit `d38b4c8`): Bei drei Fenstergrößen und nach Wahl und Lösen von Französisch in der Sprachlegende füllt die höchste blasse Säule die Fläche, kein Stapel ragt darüber, die Stapel haben mehrere Farben. Die Prüfung entstand, nachdem ein Bild des Operators Balken in voller Höhe und einer Farbe zeigte.
- Frühere Startseite (seit dem 24. Dezember 2026): `index.html`, `start.html` und ihre alten Parameter führen in den Explorer, Ansicht und Brief bleiben erhalten.
- Eigene Briefdaten (seit dem 24. Dezember 2026): Adresse, abgelegte Dateien und Dateiliste öffnen den Bestand, eine Webseite, eine unvollständige Adresse und eine fehlende Liste nennen den Grund, Escape gibt den Fokus zurück.
- Suche nach veröffentlichten Briefen (seit dem 24. Dezember 2026): Mit Tastatur und abgefangenen Antworten von correspSearch findet die Prüfung eine Person, lädt ihre Briefe und liest die Abfrage in der Adresse. Vor dem ersten Gebrauch der Suche lädt die Seite kein Verzeichnis, der getippte Text kommt in keiner Anfrage vor. Rolle und Jahrzehnt prüft sie nicht. Ein Ausfall des Dienstes nennt den Grund, die Treffer aus dem Archiv bleiben.

`--online` prüft zusätzlich einen geteilten correspSearch-Link gegen die API, über das Adressfeld des Importdialogs. `--axe <Pfad>` führt axe-core über alle Seiten und die Startansicht bei 390px.

axe-core lief zuletzt am 24. Dezember 2026 über die Ansichten der veröffentlichten Seite, die Befunde nennt die [Durchsicht](../research-artefacts/review-2026-12-24/README.md). Lücke: Kopf und Fuß der Projektseite, die Filterseitenleiste, die Sprachlegende der einzelnen Ansichten und die neuen Angaben im Briefdialog haben keine eigene Prüfung.

## Korpusprüfung

`verification/check-corpus.mjs` lässt den Parser über einen Ordner mit TEI- oder CMIF-Dateien laufen und vergleicht jeden Eintrag mit seiner Quelldatei: jeder `correspDesc` wird ein Eintrag, IDs sind eindeutig, kein Poststempel und keine Anschrift steht als Absendeort, jede als ergänzt ausgezeichnete Angabe ist als erschlossen markiert, jeder Empfänger und jede Adresszeile bleibt erhalten, kein interner Verweis gilt als identifiziert. Danach prüft es den zusammengeführten Bestand: jeder Eintrag gehört zu genau einem Brief, zusammengeführte Einträge teilen eine Signatur ohne widersprechende Datierung, kein unplausibles Jahr steht auf der Zeitachse, der Personenindex zählt jeden Empfänger. Seit `f856e11` prüft es außerdem, dass ein Datum genau dort als erschlossen gilt, wo das gezeigte Datumselement markiert ist, dass kein markiertes Datumselement spurlos verloren geht, dass jeder ungetypte Absendeort Ort oder weiterer Absendeort ist, dass die Briefe der Zusammenführungsregel entsprechen und dass jeder Brief einer Signatur mit abweichenden Daten die anderen nennt. Am Ende gibt es die Kennzahlen des Laufs aus. Es ist der Beleg für Bestände, deren Daten nicht gebündelt werden dürfen. Am 2026-11-15 bestand es am Bestand von Stefan Zweig Digital (Klon des Repositorys, Ordner der Konvolute unverändert seit `74e08d03`) alle 24 Prüfungen mit 2.135 Einträgen, 1.636 Briefen aus 1.633 Signaturen, zwei davon mit abweichenden Daten.

## Editionsvergleich Schönbach

`node verification/check-edition-cube.cjs http://127.0.0.1:<Port>/edition-cube.html` prüft im installierten Chrome gegen einen lokalen Server über `docs/` den Kartenpunkt und seinen Brief, die Herkunft der Angaben, den Hinweis auf den Ortskonflikt von Habrovan, zwei gleichdatierte Grazer Briefe, den Brief ohne kartierbaren Ort und das Drehen per Tastatur. Der Lauf vom 24. Dezember 2026 bestand.

## Messungen

- Dichtemessung des ersten Bildschirms: zählt Rahmen, Flächen, Schachtelung, Textstile, Überschriften und Bedienelemente über den ganzen ersten Bildschirm einschließlich Kopf und Seitenleiste, nach dem Maßstab „UI-Praxis für agentisch erzeugte Frontends“ des Hauswissens. Die Skripte lagen in den Arbeitsordnern der Sessions und sind nicht Teil des Repositorys. Bis zur Stufe „Gliederung nach Gegenstand“ zählte die Messung nur den Inhaltsbereich und übersah so die Gliederung. Die Listenansichten liegen über dem Arbeitsprofil des Maßstabs ([plan.md](plan.md#listen-und-vergleich)).
- Kontraste nach der WCAG-Formel, Ergebnisse in [design.md](design.md#kontraste).
- Bildrate beim Drehen der Raum-Zeit-Figur, vor und nach dem Umbau auf die Zeichenfläche, nur einmal gemessen.

### Kamerabewegung in Raum und Zeit

Vergleich vom 2026-11-29 mit `d873156`, Hugo Schuchardt Archiv, Headless Chrome 158.0.8127.37, 1280 × 900. Je Zustand und Bedienweg gab es drei Durchläufe nach dem Aufbau der Szene. Der Prüfer bewegt den Zeiger beim Drehen in 24 Schritten und löst beim Zoomen 32 Radereignisse in acht Gruppen aus. Gemessen wird die synchrone Zeit im instrumentierten JavaScript-Renderer. Die Zeitwerte sind Mediane über die drei Durchläufe. Für Bildrate, Eingabelatenz und Anzeigezeit liegen aus diesem Versuch keine Messwerte vor.

| Schritt | Baseline | Optimierter Stand |
|---|---|---|
| Atlas, Abschluss nach Drehung | 7.397 neue SVG-Elemente, 31,8 ms | 108 neue SVG-Elemente, 6,5 ms |
| Atlas, Abschluss nach Zoom | 7.398 neue SVG-Elemente, 29,3 ms | 109 neue SVG-Elemente, 7,2 ms |
| Atlas, Sprachanteile bei Drehung oder Zoom | 5.141 Berechnungen | 529 Berechnungen |
| Klassischer Explorer, Zoom | 32 Zeichnungen, zusammen 71,4 ms | 8 Zeichnungen, zusammen 18,6 ms |
| Klassischer Explorer, Drehung | 25 Zeichnungen, zusammen 57,0 ms | 25 Zeichnungen, zusammen 54,2 ms |

Das Messskript `verification/spacetime_motion.py` ging am 2026-12-24 mit den gemessenen Figuren aus dem Repository, es liegt in der Git-Geschichte. Beide Läufe nutzen dieselben HSA-Daten und Kartenumrisse vom lokalen Server. Die unabhängige Browserprüfung verfolgte den gewählten Atlas-Punkt über Rotation und Zoom bis zur Edition. Die projizierte Trefferposition bei denselben Eingaben stimmte mit dem Ausgangsstand überein. Die Marke Graz 1913 behielt den Tastaturfokus und zeigte 59 Nachweise wie in der Gegenzählung aus dem CMIF. Der Atlas nennt Wikidata als Koordinatenquelle. Atlas und klassischer Explorer öffneten den GAMS-Beleg `o:hsa.letter.5744`. Auf schmalem Bildschirm war der direkte Touch-Weg mit Orts- und Jahresfilter erfolgreich.

## Aufgabenprüfung durch Browser-Agenten

Agenten mit Browserzugang prüfen die Oberfläche an Forschungsaufgaben, getrennt von den Agenten, die bauen. Ein Prüfer erhält Ansichten, Aufgaben mit prüfbarer Antwort, den Maßstab mit seiner Strukturmessung und keinen Hinweis auf die Einschätzung der Bauenden. Datenbefunde eines Prüfers werden an den Quelldateien nachgeprüft, bevor darauf gebaut wird. Ein Prüferbericht ist eine Beobachtung, das Urteil liegt beim Operator. Die Runden vom 2026-10-29, 2026-11-05 und 2026-11-14 stehen im [Journal](journal.md).

### Benchmark mit Forschungsaufgaben

Der Benchmark misst, ob jemand mit dem Werkzeug eine Forschungsfrage beantworten kann, der es nicht kennt. `verification/benchmark/research_tasks.py` stellt zu jeder der sechs [Forschungssituationen](research-situations.md) Aufgaben und berechnet die erwarteten Antworten aus `docs/data/hsa-letters.json`, unabhängig von der Oberfläche. Einige Aufgaben sind Fangfragen, deren richtige Antwort „nicht beantwortbar“ oder „niemand“ lautet.

- Ablauf: Agenten mit frischem Kontext erhalten nur die Fragen und bedienen einen Browser über `verification/benchmark/drive.cjs`. Sie sehen Bildschirmfotos und die Beschriftungen der sichtbaren Bedienelemente. Quelltext, Daten und Dokumentation sind ihnen untersagt. Jede Aufgabe lösen zwei Agenten getrennt.
- Bewertung: Die bauende Session vergleicht jede Antwort mit den erwarteten Fakten (gelöst, teilweise, falsch) und zählt die Irrwege nach den Berichten. Schritte zählt `collect_runs.py` aus dem Protokoll des Browsers. Die Rohdaten jeder Runde liegen unter `verification/benchmark/runs/`.
- Grenzen: Die Prüfer sind Sprachmodelle, keine Forschenden. Sie lesen geduldiger als Menschen und nutzen Beschriftungen, die nur im Quelltext stehen. Die Irrwege zählt dieselbe Session, die gebaut hat. Ob das Werkzeug Forschenden bei eigenen Fragen hilft, zeigt nur ihre [Erprobung](plan.md#nächste-schritte).
- Gegen das Anpassen an den Test: Die Aufgaben a und b waren die Grundlage der Nachbesserungen. Die Aufgaben c entstanden danach mit anderen Personen und Themen.

Ergebnisse vom 2026-12-22. Die Runden haben verschiedene Aufgaben und lassen sich nur über gleiche Aufgaben vergleichen.

| Runde | Stand | Versuche | Gelöst | Irrwege | Schritte im Median |
|---|---|---|---|---|---|
| 1 | `538d451`, Aufgaben a und b | 24 | 23, einer teilweise | 33 | 13,5 |
| 2 | nach der ersten Nachbesserung, dieselben Aufgaben | 24 | 24 | 14 | 7 |
| 3 | nach der zweiten, zwölf Versuche an den unbekannten Aufgaben c, vier an 3b und 5a | 16 | 16 | 18 | 7,5 |
| 4 | nach der Codeprüfung, nur die drei mühsamsten Aufgaben 3b, 5a und 5c | 6 | 6 | 12 | 11 |
| 5 | Endstand, ein Prüfer, 3b und 5a | 2 | 2 | 3 | siehe Rohdaten |
| 6 | nicht übernommene [Variante der Startseite](../research-artefacts/ui-analysis-2026-12-22/README.md#gebaute-variante), 2a, 3b, 4b, 5a, 5c und 6a | 6 | 6 | 7 | 13,5 |

- Der Benchmark misst, ob eine Aufgabe lösbar ist. Ob jemand die Seite gern benutzt und auf Anhieb versteht, misst er nicht: Die Startseite, die der Operator am selben Tag für kein gutes UI hielt, hatte alle Runden bestanden. Eine bestandene Runde begründet deshalb keine Einladung zum Durchklicken. Dafür braucht es zusätzlich einen Leser ohne Vorwissen, der vor dem ersten Klick sagt, was er sieht, was er täte und ob es ihm gefällt, und danach das Urteil des Operators.
- `honest_figures` in `explorer_rework.py` misst die Breite von Deutsch im Sprachbalken gegen die Briefzahl und die Lage der letzten Säule über der offenen Briefliste. `names_reach_persons` prüft Startseite, Kopfsuche und Briefwechselwahl mit der Tastatur. `overview_without_column` prüft an der Übersicht, dass keine Funktion der früheren Filterspalte fehlt, dass ein Griff am Ende eines Jahrs auf dieses Jahr fällt, dass eine Auswahl die Figuren nicht verschiebt und dass die drei häufigsten Personen an ihren Namen erreichbar sind.
- In Runde 6 zeigte der Vergleich, aus einem Profil geöffnet, zweimal null Briefe, weil der Personenfilter weiter galt. Behoben und mit `comparison_from_profile` geprüft.
- Der teilweise gelöste Versuch der ersten Runde ging auf einen Fehler zurück: „Erwähnungen“ ließ Personen ohne Normdatensatz aus.
- Runde 4 fand, dass die Themenansicht Briefe ohne Themenangabe in den Anteil einrechnete. Bei Urquijo standen 142 von 521, mit Themenangabe sind es 312.
- Aufgabe 3b, der Vergleich dreier Briefwechsel über vier Jahre, brauchte in den Runden 1 bis 4 zwischen 13 und 21 Schritte. Am Endstand wählte der Prüfer den Zeitraum und las die Summen ab.
- Offen geblieben sind die Hürden unter [Listen und Vergleich](plan.md#listen-und-vergleich) und [Lesbarkeit](plan.md#lesbarkeit-der-übersicht-und-der-personenansicht).

### Dichte der Ansichten am 2026-12-22

Gemessen mit `check_ui_density.cjs`, Profil `work`, bei 1280 und 360 Pixeln Breite am Hugo Schuchardt Archiv.

- Breit innerhalb aller Grenzen: Übersicht, Personenprofil, Themen, Erwähnungen. Darüber: der Vergleich dreier Personen mit drei statt zwei Auswahlfeldern, seit er den Zeitraum anbietet, die Personenliste mit 49 statt 45 Bedienelementen und die Briefliste mit 138 statt 70 Textelementen.
- Schmal innerhalb aller Grenzen: nur die Übersicht. Personenprofil und Vergleich liegen knapp darüber, Themen, Personenliste, Erwähnungen und Briefliste deutlich.
- Der Kalender liegt mit seinen Tageszahlen in jeder Breite darüber.
- Übersicht, Vergleich und Themen sind am Endstand gemessen, die übrigen vor den letzten Änderungen, die sie nicht berühren.

### Menü der Kopfzeile und Bedienzeile des Netzwerks am 2026-12-23

Unit-Tests und alle Browser-Suiten bestanden, der Aufgabensatz ergab 39 maschinell bestätigte Antworten, keinen Fehler und 18 manuelle Aufgaben. Die Dichte des Netzwerks liegt in beiden Breiten in den Grenzen. Die Erwähnungen überschreiten sie auf dem Telefon wie vor dem Umbau.

Eine unabhängige Durchsicht des Änderungssatzes in Chrome, Firefox und WebKit fand Fehler, die danach behoben und einzeln nachgestellt wurden.

- „erster Brief“ stand an der ersten runden Jahresmarke, beim HSA an 1860 statt 1859. Die Achse beginnt jetzt mit dem Jahr des frühesten ersten Briefs. Ohne datierten Brief gibt es keine Jahresmarken.
- Zwischen 768 und etwa 1100 Pixeln lagen Gegenstände außerhalb der Kopfzeile, ohne sichtbaren Hinweis. Unter 1180 Pixeln haben sie jetzt eine eigene Zeile.
- Die Leertaste wählte keinen Eintrag, weil Einträge eines öffentlichen Bestands Links sind.
- Bei 320 Pixeln war die Lesehilfe links abgeschnitten, bei starkem Zoom auch unten.
- In WebKit ging der Fokus nach dem Öffnen mit der Maus verloren. Ein Menü blieb nach Umschalt und Tab und beim Zurückgehen im Browser offen. Nach einem gescheiterten Laden öffneten die Menüs leere Wege.

[network_rework.py](../tests/browser/network_rework.py) und [smoke.py](../tests/browser/smoke.py) prüfen das früheste Jahr gegen die Daten, die Leertaste, das Schließen und die Breite der Kopfzeile. WebKit und die Lesehilfe bei 320 Pixeln sind nur einmalig geprüft. Nicht geprüft sind echter Safari, ein physisches Telefon und ein Screenreader.

Eine Leserin ohne Vorwissen (Subagent) verstand Mitte, Abstand und Ansicht, aber nicht, welches Jahr der Winkel meint. Darauf geht „erster Brief“ zurück. Offen aus ihrer Lesung sind der dichte Außenring und die Wörter „Netzwerk“ und „Gesamtnetz“ nebeneinander.

### Vereinfachte Übersicht am 2026-12-23

Unit-Tests und alle Browser-Suiten bestanden. Die Zahlen der zehn Personen, die Sprachanteile und die Briefe von 1913 stimmen mit einer Auszählung der HSA-Datei überein. Mit Sprache, Jahr, Person und Ort als Filter änderten sich jeweils die Zahlen aller übrigen Teile. Die Dichte liegt auf breiten Fenstern in den Grenzen, auf dem Telefon sind es weiterhin zu viele Bedienelemente, vor allem Kopfzeile, Sprachen und Personenzeilen.

Eine unabhängige Durchsicht mit dreizehn hochgeladenen Beständen fand Fehler, die danach behoben wurden.

- Beim Lösen einer gewählten Person außerhalb der zehn ging der Tastaturfokus verloren. Er bleibt jetzt in der Liste, Escape löst die Wahl.
- „Baskisch“ stand in anderen Beständen weiter unter den Themen, weil die Art des Schlagworts dort fehlt. Jetzt zählt auch der Name.
- Bei einem Briefwechsel mit nur einem Partner stand ein sinnloser Satz zur Überlieferung, und zwei Personen mit gleich vielen Briefen waren ungleich dargestellt.
- Zwischen 768 und 1200 Pixeln waren Namen von Personen abgeschnitten.

[smoke.py](../tests/browser/smoke.py) prüft Fokus und ungekürzte Namen in fünf Breiten, [explorer_rework.py](../tests/browser/explorer_rework.py) die zehn Personen gegen die Daten und die Farbe der gewählten Sprache. Zwei Leserinnen ohne Vorwissen (Subagenten) verstanden Bestand, Zeit, Personen und die Bedeutung von Farbe und Blässe. Auf ihre Hinweise gehen die Ortsnamen auf der Karte, die Grundlinien der Themen und die leeren Kästchen nicht gewählter Sprachen zurück. Offen aus ihrer Lesung: Die Größe der Kreise hat keine Legende, das Zeichen ↗ liest sich als externer Link, „CMIF öffnen“ ist ohne Vorwissen unklar. Nicht geprüft sind ein physisches Telefon und ein Screenreader.

### Bedienprüfung der Raum-Zeit-Ansicht

Am 2026-11-14 bediente ein unabhängiger Agent die Raum-Zeit-Ansicht mit echtem Zeiger und echter Tastatur an zwölf festen Aufgaben, am eingecheckten Stand vor den Korrekturen. Die zwölf Aufgaben selbst sind im Repository nicht festgehalten, Befund und Korrekturen gibt diese Zusammenfassung nach dem Bericht der koordinierenden Session wieder.

Befunde:

- Klicks trafen in der schrägen Sicht in 30 Prozent der Fälle einen anderen Ort, von vorn in 20 Prozent.
- Ein an der Achse abgelesenes Jahr lag im Median neun Jahre daneben.
- Der Weg zurück war schwer zu finden: Die festen Blickrichtungen behielten Zoom und Verschiebung, kein Knopf zeigte nach freiem Drehen die Sicht an, Escape fehlte, die Kopfzeile brach bei einer Wahl um.
- Ein Ort, dessen Namen man kennt, war nicht zu finden.
- Die Skala der Breite änderte sich mit dem Filter.
- Verblasste Säulen hatten einen Kontrast von 1.1 bis 1.4 zu 1.

Behoben von der koordinierenden Session und im Browser nachgespielt (Commit `f24c8ae`): die nächste Marke gewinnt, erst Ort, dann Jahr, das Jahr steht an der Achse, Escape, feste Blickrichtungen setzen Zoom und Verschiebung zurück, Suche über der Ortsliste, eine Breitenskala, stärkere Abblendung. Offen geblieben ([plan.md](plan.md#orte-und-raum-zeit)): Wien steht als zwei Orte in den Daten ([data.md](data.md#hugo-schuchardt-archiv)), ein Klick ins Leere löste die Wahl im Nachspiel nicht (nicht gesichert). Seit `7e04269` erledigt: die Grundkarte wird nur noch auf der Karte angefragt, die breitere Linie im Korrespondenzkreis liegt oben und erhält den Zeiger.

Die zwölf Aufgaben stehen als ST-a bis ST-l in `verification/task_set.py`, ihre Gegenstände rekonstruiert, ihr Wortlaut nicht überliefert.

## Was nicht geprüft ist

Die folgenden älteren Grenzen werden durch den Prüfstand vom 2026-11-16 ergänzt. Die dort genannten Bildschirm- und Bedienprüfungen sind erfolgt, eine fachliche Validierung bleibt aus.

- Das gezeichnete Bild von Karte, Netzwerk, „Nach Jahren“ und Themen. Gedeckt durch Bildschirmfotos der bauenden Sessions und die Aufgabenprüfung.
- Raster und Anteile, Briefliste, Zeitansicht, Startansicht und Startseite über ihre Modultests und Smoke-Prüfungen hinaus. Gedeckt durch Lesetests frischer Leser an Startseite und Raster und Gegenzählungen der Bau-Agenten an `hsa-letters.json`, je in deren Berichten, nicht unabhängig wiederholt.
- Alles vom 2026-11-14 und 2026-11-15 bei 200 Prozent Zoom und mit einem Screenreader, darunter die Sprachlegende in jeder Ansicht bei 360 Pixel.
- Der klassische Explorer bei 200 Prozent Zoom und in Firefox und WebKit, Excel mit dem BOM.
- Der Wissenskorb mit Einträgen, die dunkle Grundkarte und der Exportdialog im neuen Farbschema.
- Fachliche Richtigkeit von Zusammenführung, Entsprechungen und unplausiblen Jahren. Das entscheiden die Editionen.

## Website und Testdaten

Der lokale Testserver liest das Arbeitsverzeichnis `docs/` direkt. Für eine Website erzeugt Jekyll mit [der Konfiguration](../docs/_config.yml) eine eigene Ausgabe. Die Testseite, ihre Styles, die Tests in `js/tests/` und die Dateien `data/test-*` bleiben außerhalb dieser Ausgabe. Das ungefilterte Verzeichnis enthält die Testdaten weiterhin. Beim Prüfen des Builds müssen die Testpfade HTTP 404 liefern und die Zahlen im Rollenvergleich die zugehörigen Briefe öffnen.

## Ausführen

```bash
python -m http.server 8000 --directory docs
# http://localhost:8000/test.html?test=true  startet einen Lauf, alle Suites müssen grün sein
uv run tests/browser/smoke.py                # alle Prüfungen, Exit-Code 0 nur bei vollem Erfolg
uv run tests/browser/smoke.py --online --axe path/to/axe.min.js
uv run tests/browser/calendar_history.py <Ausgabeordner>
uv run tests/browser/explorer_rework.py <Ausgabeordner>
uv run tests/browser/network_rework.py
uv run tests/browser/timeline_rework.py
uv run tests/browser/briefwechsel.py http://localhost:8000   # Server auf docs/, läuft nicht im Workflow
node --test verification/test-runner.test.mjs                # Fehlerzählung des Runners
node verification/check-corpus.mjs <Pfad zu jsdom> <Ordner mit XML-Dateien>
uv run verification/task_set.py               # Aufgaben mit berechneten Antworten, --json als JSON
uv run verification/task_set.py --browser     # liest jede Antwort in der Ansicht, Server auf docs/ unter http://localhost:8137/
```

`test.html` besitzt den einzigen Auslöser eines Laufs, `run-all-tests.js` startet keinen eigenen, weil zwei Läufe sich den state-manager teilten. Eine neue Suite ist eine Datei `docs/js/tests/test-<modul>.js`, die in `run-all-tests.js` registriert wird. Alle Suites prüfen mit `assert` aus `test-runner.js`, `teardown()` läuft auch nach einem Fehlschlag. `check-corpus.mjs` braucht `jsdom` aus einer vorhandenen Installation, weil das Repository keine Node-Abhängigkeiten führt.

## Abschlussrunde 2026-11-16

- Vollständiger Browser-Smoke-Test mit 20 bestandenen Prüfungen einschließlich 193 Modultests. Nach der letzten CSS-Korrektur wurde der vollständige Smoke-Test erneut bestanden.
- Fester Aufgabensatz mit `--browser --json`: 34 Antworten stimmen überein, eine weicht ab, 22 Aufgaben bleiben manuell. US-40 fragt nach 6.551 Briefen mit erwähnten Personen, die Startseite nennt 2.080 verschiedene Personen. Die unabhängige Prüfung bestätigt beide Zahlen und den offenen Anforderungsstatus. Ein erfolgreicher Skript-Exit allein bedeutet deshalb keinen vollständig bestandenen Aufgabensatz.
- Frischer unabhängiger Agent prüfte Startseite, About und elf Explorer-Ansichten bei 2000, 1280 und 360 Pixeln. Keine JavaScript-Seitenfehler oder horizontalen Dokumentüberläufe. Netzwerk mit Enter/Escape und Fokus, Upload der Fixture `demo-showcase.xml` ohne externe Requests beim Überspringen der Anreicherung und gefilterte Raum-Zeit-Zählung gesondert geprüft.
- JavaScript-Syntax, Ruff lint/format der geänderten Python-Dateien, CFF-Schema und unveränderte Koordinatenwerte geprüft. Das Repository konfiguriert keinen Typechecker.
- Kein neuer Korpuslauf am externen TEI-Bestand, kein neuer axe-core-Lauf, keine systematische Screenreader-Prüfung und keine anderen Browser. Die Prüfung ist `reviewed`, keine fachliche Validierung.

### Dichtemessung 2026-11-16

Gemessen mit dem vorhandenen `check_ui_density.cjs`, Profil `page` für Einstieg und About, `work` für Explorer, jeweils `wide` und `narrow`, nach vier Sekunden Wartezeit. Der Lauf meldet Fehler, keine Dichtekonformität.

| Seite | Breit | Schmal |
|---|---|---|
| Startseite | Textstile 11 > 3, Textelemente 57 > 20, Wörter 123 > 120, Flächen 4 > 2 | Textstile 10 > 3, Textelemente 21 > 14, Flächen 3 > 1 |
| About | Überschriften 4 > 3, Ebenen 3 > 2, Textstile 5 > 3, Wörter 146 > 120 | Überschriften 3 > 2, Textstile 4 > 3, Wörter 97 > 80, Inhaltsbeginn 236 > 220 px |
| Startansicht | ohne Überschreitung | Bedienelemente 17 > 15 |
| Netzwerk | ohne Überschreitung | Textelemente 37 > 35, Bedienelemente 22 > 15 |
| Themen | ohne Überschreitung | Bedienelemente 22 > 15 |
| Raum-Zeit | ohne Überschreitung | Bedienelemente 21 > 15 |

Der unabhängige Prüfer bewertete die vorgelegten Befunde zu Einstieg, About und Startansicht als Verbesserungsbedarf ohne beobachteten Funktionsblocker. Eine umfassende Dichtekonformität oder UI-Abnahme wurde nicht erreicht. Eine Umgestaltung der bereits gutgeheißenen Startfigur wurde in dieser Abschlussrunde nicht vorgenommen.

## Stand

Welche Suites laufen, steht in `run-all-tests.js`. Am Code von `d70b699` bestanden am 24. Dezember 2026 alle 256 Modultests und alle 48 Smoke-Prüfungen (kuratierende Session, Chrome, ohne `--online` und `--axe`). Das Folgende hält ältere Stände fest. Am 2026-11-15 waren es achtzehn Suites: CMIF Parser, Aggregation, Formatters, Security, Research Paths and Export, Demo, correspSearch, Spacetime, Network, Topics, Selection, Letters, Time, Dashboard, Compose, State Manager, DOM Cache, Basket. Neu seit dem Stand von `34fedd9` sind Letters, Time und Dashboard (`c6185bc`) und Compose (`b189cb5`), Topics ist mit dem Raster neu gefasst (`7cbe3c3`). Das Refactoring hat mit der Tagesansicht und den Forschungspfaden deren Tests entfernt, die Zahl der Modultests sank von 191 auf 181. Parserprüfung und Durchgang über die Ansichten (`f856e11` bis `65ea4b8`) haben Tests in den Suites CMIF Parser, Aggregation, Formatters, Network, Topics und Research Paths and Export ergänzt. Suites und Smoke-Prüfungen sind aus den Dateien gezählt.

Läufe:

- Am Commit `34fedd9` nach Bericht der koordinierenden Session 160 Modultests und 16 Smoke-Prüfungen ohne Fehlschlag.
- Am Arbeitsbaum nach dem Refactoring 181 von 181 Modultests (kuratierende Session, 2026-11-15), am Commit `ce4dcf4` 181 von 181 und 18 von 18 Smoke-Prüfungen (Hauptsession).
- Am Commit `65ea4b8` am 2026-11-15 in der kuratierenden Session: `test.html?test=true` mit 192 von 192 Modultests über Playwright in Chrome headless gegen den lokalen Server auf Port 8137. Die Konsole meldete dabei eine Ressource mit Fehler 404, welche, ist nicht ermittelt. `tests/browser/smoke.py` mit 18 von 18 Prüfungen. `verification/task_set.py` ohne `--browser` mit 57 Aufgaben (45 zu Stories, 12 der Bedienprüfung). `verification/check-corpus.mjs` am Bestand von Stefan Zweig Digital mit allen 24 Prüfungen.

### README-Prüfung 2026-11-16

Nach der reinen Dokumentationsänderung wurden 193 von 193 Modultests bestanden und die Antworten des festen Aufgabensatzes mit `verification/task_set.py --json` erneut berechnet. Kein neuer Browser-Aufgabenlauf und keine neue UI-Abnahme. Die bestehenden offenen Aufgaben und Grenzen der Abschlussrunde bleiben unverändert.

## Vergleichsnavigation, 2026-11-29

Der Smoke-Test prüft den Direktlink zum Personenvergleich, die Wiederaufnahme zweier Zeiträume, den Tastaturwechsel zum Ortsvergleich und die Adressparameter nach dem Neuladen. Browser-Zurück stellt die zuvor gewählten Zeiträume wieder her. Der Lauf nutzt das mitgelieferte HSA.

## Gemeinsames Jahr im Briefwechselvergleich, 2026-11-28

Die vier Richtungszahlen pro Jahr für 1912 und 1913 wurden am Versanddatum und den beiden Rollen im CMIF nachgezählt. Die Werte und zwei Einzelbelege stehen beim [Prüffall der Variante](testing.md#briefwechselvergleich-im-hsa). Der bestehende Aufgabensatz wurde mit `uv run verification/task_set.py --json` aus dem mitgelieferten HSA-Bestand neu berechnet. Diese Quellenkontrolle prüft die Zählregel. Die Gebrauchstauglichkeit beim freien Vergleich beurteilen Forschende an der Ansicht.

## Bildschirmprüfung bei 200 Prozent Zoom, 2026-11-29

Browser war das installierte Google Chrome mit frischem Profil, dessen Standard-Zoomstufe auf 200 Prozent gesetzt war. Das ist dieselbe Einstellung wie in den Chrome-Einstellungen, kein emulierter Viewport. Tastenkürzel für den Zoom erreichen Chrome über Playwright nicht. Das Fenster hatte 1280 × 800 Pixel, bei 125 Prozent Windows-Skalierung meldete die Seite 633 × 325 CSS-Pixel und `devicePixelRatio` 2,5. Bildschirmfotos entstanden über CDP, weil Playwrights eigene Aufnahme die gezoomten Maße falsch berechnet. Die Skripte lagen in der Sitzungsablage und sind nicht Teil des Repositorys.

- Tastaturgang durch Zeit, Raum–Zeit, Karte Graz und Wien, Briefwechsel und Schönbach: jeder Tab-Stopp mit sichtbarem Fokusrahmen, kein horizontaler Überlauf. Die Tooltips von Filter, Exportieren, Datenlage, Weitere Zeitfilter und Ansicht zurücksetzen erschienen bei Fokus vollständig im Bild.
- Zeit, Graz 1913: Filter per Enter, Fokus im Feld „Von“ (1913), Escape zurück zum Filterknopf. „59 Briefe öffnen“ per Enter, Fokus auf der Listenüberschrift, „45 von 59 Briefnachweisen angezeigt“. Die Suche „Urquijo“ ergab 21 Zeilen, der JSON-Export der Liste genau diese 21 IDs. Ein Brief öffnete per Enter mit Editionslink, Escape führte zur Zeile zurück.
- Raum–Zeit, Graz 1885–1913: Jahresbelege 1913 und die Marke 1913 per Enter ergaben beide „Graz, 1913: 59 Briefe“, Fokus auf „Briefe öffnen“, Kartenbreite unverändert.
- Karte Graz und Wien 1913: „Wien (4)“ per Enter zeigte die Wiener Paare. Die Kante Schroeder an Schuchardt öffnete o:hsa.letter.12304 und 12305, Escape führte zur Kante zurück.
- Briefwechsel: Gauß–Bessel und Humboldt–Bessel als A und B, Jahr 1830 eingetippt, Belege 2 und 3. Nach „Vergleich entfernen“ blieben Reihe A und 1830, der Fokus stand auf der Briefwechselwahl.
- Schönbach 1900: „Datierung“ öffnete die Wahl 25.2.1919 oder 25.2.1900, Pfeiltaste nach unten wechselte, aus 4 wurden 5 Nachweise, hinzu kam o:hsa.letter.8307, am Beleg „Datierung der Editionsanmerkung für Auswahl und Export“.

Befunde und Korrekturen:

- Die Marken der Raum–Zeit-Ansicht standen in der Tab-Folge in Datenreihenfolge (1910, 1908, 1895 …). Seither nach Ort und aufsteigendem Jahr, nachgeprüft 1885 bis 1913.
- Bei 325 CSS-Pixel Höhe war die Briefliste ein innerer Scrollbereich von rund 225 Pixel, die erste Briefzeile lag darunter. Bei Höhen bis 30rem wächst die Liste seither mit der Seite, nachgeprüft ohne inneres Scrollen.
- Der Knopf „4 in 1900“ im Schönbach-Vergleich hatte einen zugänglichen Namen ohne seinen sichtbaren Text. Der Name beginnt seither mit dem sichtbaren Text.

Nicht geprüft: ein Screenreader. Auf dem Prüfrechner ist weder NVDA noch Orca installiert, und die Windows-Sprachausgabe gibt keine prüfbare Mitschrift. Physische Touchgeräte und Firefox oder WebKit bei echtem Zoom wurden nicht geprüft.

## Unabhängige Durchsicht und Prüfläufe, 2026-11-29

Zwei frische Leser ohne Vorbewertung prüften die gerenderten Atlas-Ansichten bei 1280 × 800 und 360 × 740, einer Gestaltung und Bedienung, einer die Forschungswege A bis F einschließlich Einzel- und Mehrdateiimport. Die exportierten IDs stimmten in allen Wegen mit der geöffneten Auswahl überein. In Chrome nachgestellt und behoben wurden das links abgeschnittene Export-Menü bei 320 und 360 Pixel (jetzt bei 320 bis 1280 Pixel in Zeit, Karte, Briefwechsel und Schönbach im Bild), das fehlende Leerzeichen zwischen Zitat und Link der Schönbach-Edition, die Briefwechselwahl, die nach „Vergleich entfernen“ das entfernte Paar zeigte, und `"dataset": null` im JSON-Export mitgelieferter Bestände. Nicht bestätigt wurde, dass Tooltips bei Fokus fehlen, sie sind Pseudo-Elemente und erschienen auf den Bildschirmfotos. Gestaltungs- und Datenfragen aus der Durchsicht stehen in [plan.md](plan.md#warten-auf-den-operator).

Ein dritter frischer Prüfer versuchte danach, die Korrekturen zu widerlegen. Fünf hielten. Die Briefwechselwahl zeigte nach einer Suche im Feld „Korrespondierende suchen“ weiter das entfernte Paar, weil das verbliebene Paar dann nicht unter den Optionen stand. Das Entfernen setzt seither die Suche zurück, nachgeprüft mit und ohne Suche. Die chronologische Tab-Folge der Raum–Zeit-Marken gilt nur ohne aktive Marke, offen in [plan.md](plan.md#barrierefreiheit-und-telefon).

Prüfläufe auf dem korrigierten Stand: Modultests 199 von 199 einschließlich des neuen Parsertests zur Quellenangabe, Offline-Smoke 42 von 42 (ein Zwischenlauf nach der letzten Briefwechselkorrektur meldete bei „Partial API imports“ ein nicht rechtzeitig sichtbares Element, die Wiederholung bestand vollständig), fester Aufgabensatz im Browser 35 bestanden, 22 Handaufgaben unberührt. Der Lesepfad `check-reading.mjs` mit CSV- und JSON-Abgleich bestand in Chrome, Firefox und WebKit bei 360, 950, 1280 und 1920 Pixel.

## Kritische Durchsicht mit 30 Prüfern, 2026-11-29

Dreißig unabhängige Prüfer bedienten die öffentliche Fassung `2efa540` mit Playwright, je mit eigener Rolle: Erstnutzerin, Philologin, Netzwerkforscherin, Datenkurator, Tastatur, Accessibility-Baum, Kontrast, Reflow, Texte, Gestaltung, Fehlerzustände, URL-Zustand, klassischer Explorer, Projektseiten, Firefox, WebKit, Aussagegrenzen und ein skeptischer Fachgutachter. Ein weiterer Agent fasste ihre Befunde ohne eigene Bewertung zu 146 Gruppen zusammen ([Liste](../research-artefacts/review-2026-11-29/README.md)). Kein Prüfer hatte einen Screenreader mit Sprachausgabe oder ein physisches Gerät.

Zwanzig Gruppen mit Fehlerverdacht prüfte je ein eigener Agent nach. Er stellte den Befund lokal nach und verortete die Ursache im Code. Dreizehn bestätigten sich als Fehler, fünf erwiesen sich als Gestaltungs- oder Datenfragen, zwei ließen sich nicht als Problem bestätigen. Die dreizehn Korrekturen prüfte die bauende Session mit eigenen Skripten nach. Danach versuchte ein frischer Prüfer, sie zu widerlegen. Widerlegt waren:

- Escape mit anschließendem Enter verengte einen mehrjährigen Zeitraum auf sein erstes Jahr. Seither führt `resetCursorToSelection()` einen gesetzten Zeitraum als Cursorbereich, auch beim ersten Fokus.
- `atlas_map_status` hing in Raum–Zeit weiter von der Ansicht ab. Der Export bestimmt den Status seither allein aus der Koordinate. Zeit, Raum–Zeit und Briefwechsel liefern für HSA dieselben Werte, 10.333 `mapped` und 1.243 `coordinates`.
- Am Handy brach ein langer Ortsname die Vorschauzeile in Raum–Zeit um, und die Grafik sprang doch. Seither hat die Zeile auf schmalen Bildschirmen eine feste Höhe von zwei Zeilen. Vor der ersten Wahl zeigt sie einen Hinweis statt leerer Fläche. Nachgeprüft wurde dies mit den drei längsten Ortsnamen bei 360 px.
- Escape im Punkt-Exportmenü schloss das ganze Popover. Seither hält `stopPropagation` das Ereignis im Menü.

Zusätzlich fand der eigene Lauf zwei Regressionen der Korrekturen. Ein Klick auf „CSV“ legt in WebKit den Fokus auf `main`, und das neue Schließen beim Fokusverlust schloss das Menü vor dem Download. Seither gilt diese Regel nur für Tastaturbedienung. Außerdem war in `paintPopover()` eine Variable doppelt deklariert, sodass das Modul nicht lud. `node --check` erkennt das nur, wenn die Datei als Modul geprüft wird.

Prüfläufe auf dem Endstand dieser Runde: Modultests 199 von 199, Offline-Smoke 42 von 42, fester Aufgabensatz im Browser 35 bestanden und 22 Handaufgaben unberührt, Lesepfad `check-reading.mjs` in Chrome, Firefox und WebKit bei vier Breiten bestanden.

## Prüffälle am Material

Die Pfade beziehen sich auf die Wurzel des Repositorys am Referenzcommit `e0ca23ba2af450ca908319d09e042e57d7ddd7a6` vom 28. November 2026. Referenzstand und neue Fassung bekamen dieselbe Eingabe und Forschungsfrage. Pro Aufgabe stehen das erwartete Ergebnis, der sichtbare Bedienweg, die tatsächlich erreichten Einzelbelege und eine mögliche Verschlechterung im Vergleichsbericht. Die Form der Darstellung ist frei.

| Aufgabe | Quelle und Erwartung |
| --- | --- |
| Jahresauswahl auf ihre zeitliche Auflösung prüfen | `data/hsa/CMIF.xml`, 1913. Die 333 Briefe enthalten 328 Tages-, drei Monats- und zwei Jahresdatierungen. Alle fünf ohne genauen Tag bleiben im Jahresbestand zugänglich. |
| Einen Tagesbefund belegen | Dieselbe Quelle, 30. Dezember 1913. Vier Briefe, davon drei an die Bezugsperson und einer von ihr. Die eingehende Teilmenge umfasst genau drei. Jeder Brief führt zur Edition. |
| Rolle eines Ortes beim Export erhalten | `docs/data/schoenbach.xml`, Eintrag mit `key="5"`, 1. September 1911. Detail, gefiltertes CSV und JSON enthalten Zdislavice als Absendeort und Graz als Empfangsort. Der GeoNames-Identifier des Empfangsorts lautet 2778067. |
| Filter wechseln und die Auswahl wieder öffnen | HSA, 1887 und Deutsch: 160 Briefe. Die Wahl außerhalb der Jahresachse ersetzt das Jahr und erhält die Sprache: 206 Briefe. Das Wiederöffnen desselben Zustands liefert dieselbe Auswahl. |
| Gewissheit von Auflösung unterscheiden | `docs/data/test-uncertainty.xml` ist eine synthetische Regression. Fall 006 nennt einen Tag mit niedriger Gewissheit, Fall 025 Grenzen von 1850 bis 1950. Gesondert prüfen, dass die Jahresstatistik den zweiten Fall nicht dem Jahr 1850 zuschlägt. |

### Zusätzlich für die Vergleichsvariante

Zwei Editionen getrennt einlesen, je Edition auf dieselbe Zeitspanne einschränken und die Befunde über Quellenkennung und Einzelbrief zurückverfolgen. Bei gleichlautenden lokalen Schlüsseln, unaufgelösten Namen oder fehlender Datierung die jeweilige Entscheidung festhalten. Vergleichsresultate an den XML-Einträgen nachzählen. Eine weitere Edition erst nach dem ersten Bau zum Übertragungstest heranziehen. Ein unabhängiger Leser prüft dabei auch, was die neue Fassung verloren hat. Der Versuch mit Forschenden, die ihre eigenen Daten einbringen, bleibt eine eigene fachliche Prüfung.

### Erster editionsübergreifender Sollbefund

Über die volle erfasste Zeitspanne werden pro Edition die Briefbeschreibungen gezählt, deren Versand- oder Empfangsaktion die betreffende Personenkennung nennt. Die beiden XML-Bestände haben keine identische ursprüngliche Personen-URI. Im [GND-Datensatz](https://lobid.org/gnd/116859989.json) steht VIAF 7520092 als `sameAs` zu GND 116859989. Das ist der Nachweis für genau diese Zuordnung. Eine Gleichsetzung allein nach dem Nachnamen würde hier auch den zweiten Schönbach-Eintrag verwechseln.

- `data/hsa/CMIF.xml`: 32 Briefbeschreibungen mit `https://viaf.org/viaf/7520092`. [Ein Editionsbeleg](https://gams.uni-graz.at/o:hsa.letter.8307).
- `docs/data/schoenbach.xml`: 4 Briefbeschreibungen mit `https://d-nb.info/gnd/116859989`. [Ein Editionsbeleg](https://schoenbach.acdh.oeaw.ac.at/schoenbach001.html).

### Briefwechselvergleich im HSA

`uv run tests/browser/briefwechsel.py <Basisadresse>` prüft die erreichbaren Editionslinks gegen Absender und Empfänger der CMIF-Datei. Jeder Brief muss innerhalb seines Briefwechsels genau einmal erreichbar sein. Erwähnte Personen zählen nicht als Briefpartner. Kalenderjahre nutzen die bestehende Regel `axisYear`; alle übrigen Belege stehen außerhalb der Achse. Die fachliche Evaluation mit Forschenden ist offen.

2026-11-28, am CMIF ohne Orts- oder Themenfilter nachgezählt. Die Zahlen geben Briefe von Schuchardt / an Schuchardt an.

| Gemeinsames Jahr | Lacombe | Urquijo |
| --- | --- | --- |
| 1913 | 18 / 28 | 21 / 24 |
| 1912 | 45 / 50 | 43 / 35 |

1913 überwiegen in beiden Paaren die an Schuchardt adressierten Briefe. 1912 kehrt sich die Richtung im Urquijo-Paar um. Der [Brief vom 13. Juni 1913](https://gams.uni-graz.at/o:hsa.letter.654) nennt Lacombe in einem Registerverweis, während Versand und Empfang Urquijo und Schuchardt nennen. Er gehört allein in die Urquijo-Auswahl. Der [Brief vom 2. Januar 1912](https://gams.uni-graz.at/o:hsa.letter.5357) belegt die Gegenrichtung für Lacombe. Prüfe im Browser für jedes Jahr, ob beide sichtbaren Richtungszählungen am selben Jahr hängen und die Beleglisten zum gewählten Paar gehören. Ein Jahr mit null Treffern unter einem Filter und eine fehlende Jahreszuordnung sind getrennte Fälle.

## Bestandssuche und zweite Fehlerrunde, 2026-11-29

Die correspSearch-API antwortete in einer Messung nach etwa 20 schnellen Abfragen mit 429 und ohne CORS-Kopf. Der Browser sieht dann nur einen Netzfehler. In getrennten Folgen von je 25 Abfragen mit einer, zwei und drei Abfragen pro Sekunde blieben alle Antworten bei 200. Seither taktet `fetchWithRetry()` in `correspsearch-api.js` alle Abfragen an correspSearch über einen Eimer mit sechs Sofortabfragen und einer weiteren alle 0,6 Sekunden. Nach 429 wartet die Funktion länger. Import und Bestandssuche nutzen diese eine Stelle. Der Atlas lud danach die 297 Briefe der Abfrage „Bessel, schreibt“ vollständig.

Die Bestandssuche wurde bei 1280 und 360 px mit „Bessel“ durchgespielt. Bessel hat 499 Briefe, als Absender 297, in den 1820ern 123. Die Jahrzehnte ergeben 499. Eine künstlich blockierte Zählung erschien als „nicht gezählt“ und wurde über „Erneut zählen“ nachgeholt. Zwei frische Leser beschrieben die Seite ohne Vorwissen so, wie geplant. Ihre unklaren Stellen führten zu Beschriftung der API-Abfrage, „im Atlas öffnen“, „1800er“, einem stärker markierten Rollenschalter, einer Quellenzeile und einer Erklärung von CMIF. Die Dichtemessung ergibt vier statt drei Textstile. Der vierte stammt aus dem gemeinsamen Fuß.

Ein Gegenprüfer widerlegte drei Punkte, die anschließend behoben wurden. Beim Bestand „Briefe an Johann Wolfgang Goethe“ ergeben die Jahrzehnte 15.347 bei 15.312 Briefen, weil Datumsspannen mehrfach zählen. Personen erschienen doppelt über VIAF und GND. Die Trefferzählung wartete bei einem ausgefallenen Dienst bis zu 45 Sekunden. lobid sortierte live nach Namensähnlichkeit, sodass „Goethe“ und „Gauß“ die bekannten Personen nicht fanden. Seither liest die Suche ein mitgeliefertes Register. `preprocessing/build_correspsearch_persons.py` hat es am 2026-11-29 aus der BEACON-Liste (15.623 GND-Kennungen) und lobid-gnd gebaut. 15.141 Kennungen haben einen Namen, 482 hat lobid nicht. Danach fand die Suche Carl Friedrich Gauß, Johann Wolfgang von Goethe, Friedrich Wilhelm Bessel und Hugo Schuchardt mit Briefzahl, ohne Anfrage an lobid. Die Smoke-Prüfung scheitert, wenn das Register fehlt oder diese drei GND-Kennungen nicht enthält.

Zwölf weitere Befundgruppen der Durchsicht mit 30 Prüfern wurden einzeln nachgestellt. Sieben Fehler wurden behoben und im Browser nachgeprüft ([plan.md](plan.md)). Prüfpfade, die die entfernten Beispiele oder die Kopfsuche des Einstiegs nutzten, öffnen die Bestände jetzt über ihre Direktlinks. Der Katalogdialog wird über seine Adresse geöffnet. Nach dem Schließen des Dialogs kehrt der Fokus zur Bestandssuche zurück.

## Dialog „Briefdaten öffnen“ mit Suche, 2026-12-24

Geprüft wurde der Stand nach dem Entfernen der Atlas-Seite. Die 45 Prüfungen von `smoke.py` liefen in zwei Teilen ohne Fehlschlag, darin die Modultests, ohne `--online` und `--axe`. `briefwechsel.py` und `explorer_rework.py` bestanden.

Am echten Dienst nannte die Suche für Bessel 499 Briefe, die 1820er Jahre 123. Beide Mengen ließen sich laden, die 499 in 99 Sekunden. Alle 499 zu laden prüfte nur, ob der Dialog mit den Zahlen erscheint. Ein nachgestellter Ausfall nennt den Grund und den Rat, es später zu versuchen. Bei 1280 × 800 und 390 × 800 blieb der Dialog im Fenster und ohne waagrechten Überlauf. Bei 390 Pixeln scrollt sein Inhalt.

Die Dichtemessung im Profil work zählt die Übersicht hinter dem geöffneten Dialog mit. Bei 1280 Pixeln stehen damit 81 Textelemente gegen die Grenze von 70, die Übersicht allein hat 70. Bei 390 Pixeln lagen mit Dialog Textstile, Textelemente, Wörter und Bedienelemente über den Grenzen, ohne Dialog die Bedienelemente. Gemessen wurde vor der letzten Änderung der Beschriftungen.

Zwei Agenten ohne Vorwissen lasen nacheinander die Bildschirmfotos. Beide nannten die drei Wege und den Weg zu den Briefen einer Person. Nach dem ersten änderten sich Beschriftung, Hinweis zu den Anfragen und Zahlen an den Balken, nach dem zweiten der Rollenschalter und noch einmal der Hinweis. Diese letzte Fassung hat kein neuer Leser gesehen. Screenreader, WebKit und Firefox sind nicht geprüft.

## Protokolle zum entfernten Atlas

Die Seite `atlas.html` ist seit dem 24. Dezember 2026 entfernt, `atlas_*`-Prüfungen, `test-overlap.js` und der Lesetest `research-artefacts/interface-study/check-reading.mjs` laufen nur am Stand `c1f6c3a`. Die folgenden Abschnitte halten fest, was an der Seite geprüft wurde. Ihre Anweisungen gelten für diesen Stand.

### Erschließung prüfen

Im [Dreiecksbeispiel](../docs/atlas.html?dataset=triangle&view=collections) bei jedem Bestand „Erschließung prüfen“ öffnen. Jede aktive Zahl muss ihre eigene Belegliste öffnen. Nach Escape kehrt der Fokus zur Zahl zurück. Im Dialog „Datenlage“ gilt die gesamte Auswahl. Bei 360 und 1280 Pixeln beide Wege prüfen. Der Test in `test-overlap.js` vergleicht je Quelle alle Teilmengen mit den geöffneten Briefen und prüft, dass leere Gruppen keine Liste öffnen.

### Rollenvergleich und Quellenbelege

Die fünf lokalen Meinong-Seiten und die CMIF-Datei des Schuchardt-Archivs mit der lokalen VIAF-Zuordnung und den Sterbejahren öffnen. Bei 390 und 1280 Pixeln in der Gegenprobe für 12443, 12444 und 12445 jeweils beide Nachweise öffnen. Die `atlas_uid` im JSON der geöffneten Liste muss genau der jeweiligen Seite im Paarbericht entsprechen. Nach dem Schließen liegt der Fokus wieder auf dem auslösenden Beleg. Für 12443 zeigen beide Quellen den 6. Mai 1915, für die beiden anderen im Test keine Datierung. Die Gegenprobe belässt GND 118580213 im Schuchardt-Archiv ausschließlich als Erwähnung.

Die archivierte Meinong-Abfrage vollständig laden und mit den CMIF-Dateien vom 11. November 2026 vergleichen. Für Boltzmann die Drucknummer 258 in beiden Eingaben prüfen. Ohne diese beiden Beschreibungen muss die gemeinsame Menge leer sein. Für Schuchardt die beiden lokalen Konkordanzen anwenden und die Briefadressen 12443 bis 12445 prüfen. Ohne deren Nachweise muss der Export für GND 118580213 auf der Meinong-Seite `party` und auf der Archivseite `mention` ergeben. Die Rollen vor dem Ausschluss und alle Dateiprüfsummen müssen erhalten bleiben.

Am 12. Dezember 2026 ergab der direkte Vergleich zweier CMIF-Dateien für GND 118757709 zunächst 32 Briefbelege in der Bestandsliste und 31 in „Verflechtungen“. In Brief 618 steht die Kennung bei unterschiedlichen Namen auf beiden Seiten. Nach der Korrektur öffnen beide Ansichten 31 Nachweise. Bei 360 Pixeln per Touch und bei 1280 Pixeln per Tastatur geprüft, einschließlich Fokusrückkehr. Der Paarbericht nennt bei 618 und L.18 jeweils Versand und Empfang als ausgenommene Rollen. Der Regressionstest beschränkt die Eingabe auf die Beteiligten aus 618 und L.2675. Die konservative Auslassung beider Seiten ist keine historische Identifizierung.

Am 12. Dezember 2026 dieselben drei XML-Dateien vollständig importiert und alle Paarberichte erneut gelesen. Jedes Paar behielt seine eine gemeinsame GND-Kennung. Die Zahl der verschiedenen GND-Kennungen in den Versand- und Empfangsaktionen stieg insgesamt von drei auf fünf. Die beiden weiteren Kennungen kommen jeweils nur in einer Quelle vor („Anlage zu 30“ und „(41a)“). Im selben Bestand stiegen die Belegzahlen der bisher gemeinsamen Kennungen von jeweils 106 auf 108 und 107. Der Eintrag „91“ nennt für den Empfang nur „ale“ ohne Kennung. Der Vergleich der Schnittmengen allein würde diesen Unterschied in der Auswahl verdecken.

Der [Browsertest](../tests/browser/smoke.py) `atlas_pair_export` vergleicht für jedes Paar des Dreiecks die Briefkennungen und Richtungen mit dem allgemeinen JSON-Export. Nach lokalem Import prüft er Dateiprüfsummen und die Rückkehr zum vorigen Paar. Beide Exporte verwenden denselben Parser.

Eine unabhängige XML-Lesung am 12. Dezember 2026 ergab 356 `correspDesc` in den drei [Quelldateien](../docs/data/atlas/). Für jede Datei die GND-Kennungen in den Aktionen `sent` und `received` mit dem zugehörigen Paar in TRIANGLE in beiden Richtungen vergleichen. Der Eintrag ohne Schlüssel mit zweimal „Unknown“ und die Schlüssel „Anlage zu 30“, „(41a)“ und „91“ erfüllen die Paarbedingung nicht. Für die übrigen 352 Einträge stimmten die Briefkennungen in allen zwölf Richtungslisten mit den XML-Aktionen überein. Für die Suche nach weiteren Beteiligten ist die vollständige Datei erforderlich.

Bei `atlas.html?dataset=triangle&view=overlap` die erste Gruppe öffnen. Am 12. Dezember 2026 ergaben sich bei 360 und 1280 Pixeln im ersten Bestand 32 versandte und 21 empfangene Briefe, im zweiten 50 und 56. Alle vier Schaltflächen öffneten Belege. Der Modultest vergleicht jede Richtung mit den Personenkennungen der importierten Briefe.

Bei `atlas.html?dataset=schoenbach-comparison&view=overlap&from=1888&to=1919` den Beleg `o:hsa.letter.8307` prüfen. Mit dem Kopfdatum 1919 muss der Vergleich die Absenderrolle wegen des Sterbejahrs 1911 ausnehmen. Mit der Lesart 1900 kommt ein Brief hinzu. Den Link neu laden und im JSON die gewählte Datierung, die Quellen und die ursprüngliche Kennung kontrollieren. Im kuratierten Beispiel darf keine lokale Datei das Sterbejahr verdrängen.

Für den Vergleich mit Konkordanz zwei Bestände mit unterschiedlichen Registern öffnen. Den direkten Befund sichern, die zugehörigen Konkordanzen gemeinsam wählen und das Ergebnis je Kennung mit einer separaten Berechnung vergleichen. Eine ungültige Datei muss die bisherige Auswahl bewahren. Doppelte JSON-Schlüssel sind abzulehnen. Bei mehreren GND-Zielen bleibt die VIAF-Kennung erhalten. Die ursprüngliche Kennung muss in der Suche, am Beleg und im Vergleichsexport auffindbar sein. Nach Entfernen der Zuordnung muss der direkte Befund wieder erscheinen.

Am 12. Dezember 2026 mit Chrome bei 1280 und 360 Pixeln geprüft. Die Aufgaben beginnen bei `atlas.html?dataset=triangle&view=overlap` und `view=collections`. Der Modultest `test-overlap.js` lädt die echten Dreiecksdateien. Er prüft die Humboldt-Kennung, 53 und 106 Briefbelege, exportierte IDs und die Zuordnung von Paretz im Ortsindex. Der Vergleich eines Jahres muss dieselbe Auswahl über Tastatur und Jahresbalken zulassen.

Die unabhängigen Lesedurchgänge fanden abgeschnittene Namen und einen Widerspruch zwischen Kartenzuordnung und Ortsindex. Nach Korrektur nutzt die Paarwahl die Kurzbezeichnungen. Der erneute Export der ersten 53 Briefe enthält sechs lokalisierte Orte. Der Export des einzelnen Briefs ohne Einzeljahr nennt den Ausschlussgrund in der Auswahlbezeichnung. Dichteprüfung beider Ansichten im Profil work bei beiden Breiten bestanden. Die Lesedurchgänge von Agents ersetzen keine Untersuchung mit Forschenden.

Für die Erprobung mit Forschenden dieselben Aufgaben in wechselnder Reihenfolge in Ausgangsstand und neuer Fassung prüfen. Äquivalente Bestände abwechseln, damit ein bereits bekannter Beleg die Zeitmessung nicht verzerrt. Vorab festlegen, was als korrekter Fund, Hilfe, Abbruch oder falsche Beziehung zählt. Abbrüche im Nenner behalten. Korrekte Lösungen ohne Hilfe je Aufgabe und Gerät, Bearbeitungszeit und Fehlinterpretationen getrennt ausweisen. Die vorgeschlagenen 90 Prozent sind ein Planungswert. Teilnehmerzahl und Unsicherheit pro Aufgabe vor einer Abnahme begründen. Jede Verwechslung von Erwähnung und Korrespondenz am Beleg verlangt eine erneute Prüfung.

### Browserprüfung der Briefauswahl

#### Karte und Personennetz

Der Lesetest in `research-artefacts/interface-study/check-reading.mjs` bedient die Kartenmarken und öffnet die jeweils stärkste Verbindung per Tastatur. Die exportierten Brief-IDs stimmen mit den geöffneten Zeilen überein. Er prüft außerdem den Fokusrücksprung und den gewählten Absendeort nach dem Neuladen.

Für Code-Stand `48cc894` lief dieser Lesepfad in WebKit bei vier Breiten. Ein gesonderter Lauf prüfte die Wiener Kartenmarke, den mobilen Sprunglink, die geöffneten Brief-IDs und den Fokusrücksprung in Chrome und WebKit bei 1280 und 390 Pixeln. Die unabhängige Browserdurchsicht führte zum Sprunglink, weil das Netz am Handy unter dem ersten sichtbaren Ausschnitt lag. Frühere Orca-Prüfungen bezogen sich auf die damalige Oberfläche.

Am 29. November 2026 wurde der Ortsvergleich erneut geprüft. Der Browserlesetest öffnete den Vergleich aus dem Grazer Zeitprofil, verglich die Brief-IDs in Liste, CSV und JSON und kehrte anschließend zu Graz 1913 zurück. Ein unabhängiger Prüflauf bediente in Chromium bei echtem Browserzoom von 200 Prozent die Wiener Ortsmarke, den Sprung zum Personennetz und die Briefverbindung. Die Liste enthielt die zwei belegten Brief-IDs, Escape brachte den Fokus zur Kante zurück. Die Seite blieb ohne horizontalen Dokumentüberlauf. axe-core meldete bei Desktop- und Handybreite für Grazer Netz, Wiener Netz, Wiener Briefliste und Briefdetail keine automatisiert erkannten Verstöße. Der Bericht kennzeichnet zusätzlich Kontrastbefunde, die eine manuelle Prüfung erfordern. Eine Kontraststichprobe im Grazer Zustand bei 390 Pixeln prüfte Titel, Netz- und Kartenbeschriftungen, den Rücklink und die Hauptaktion. Die berechneten Verhältnisse lagen zwischen 6,71:1 und 14,29:1. Weitere Zustände und grafische Elemente wurden in dieser Stichprobe nicht gemessen.

Die Navigation, die beiden stärksten Verbindungen und ihre Briefexporte wurden in Chrome, Firefox und WebKit bei vier Fensterbreiten geprüft. Die separate Inspektion des Accessibility Tree bestätigte Namen und Rollen für die Verbindung, die Briefliste, Suche und Export. Eine Prüfung mit laufendem Screenreader bleibt offen. In der Prüfungsumgebung war kein verifizierbarer Sprachausgabekanal verfügbar.

#### Raum-Zeit, Briefliste und Import

Der Lesetest der Raum-Zeit-Ansicht prüft den geschlossenen Startfilter, die Jahresvorschau und den Rücksprung des Fokus. Beim Öffnen der gesamten Briefliste bleibt die Breite der Karte gleich. Eine unabhängige Browserprüfung wählte Graz 1910 am Desktop per Enter und mobil per emuliertem Antippen. In beiden Fällen enthielt der JSON-Export 60 Grazer Briefnachweise aus 1910. Direkt verlinkte Briefdetails bleiben über ihre Editionsquelle prüfbar.

Der lokale Prüfablauf in `research-artefacts/interface-study/check-reading.mjs` öffnet die Raum-Zeit-Karte für Graz 1885 bis 1913 und wählt die Jahresbelege für 1913. Er prüft die Zahl der Briefe, den Fokus nach dem Schließen und die Lage der Briefliste relativ zur Karte. Der anschließende Durchgang gleicht die IDs in CSV und JSON mit der Auswahl ab, auch nach einer Metadatensuche, beim Wechsel der Datierungsquelle und beim Import eigener CMIF-Dateien.

Bei der unabhängigen Browserbedienung fiel in WebKit der verlorene Rücksprung aus dem Chronologiedetail auf. Nach der Korrektur erreichten beide Wege den Ausgangspunkt wieder, sowohl der Einstieg über die Grafik als auch jener über einen Listeneintrag. Im klassischen Explorer wurde in Chrome bei 360 und 390 Pixeln der Weg über Netzknoten, Jahresfilter und „Alle in der Liste“ geprüft. Physische Touchgeräte, Screenreader und Browserzoom waren kein Teil dieses Durchgangs.

#### Überarbeitetes Zeitprofil

Der Lesetest öffnet Graz 1913, wählt 1912 und prüft den Wechsel auf 132 Briefnachweise ohne Öffnen der Liste. Er kehrt zu 1913 zurück und prüft die Stellung der Jahreswahl oberhalb der Grafik, Sprachsegmente und die Gesamtansicht. Themenabdeckung und Nachweise ohne Versandjahr sind in der Datenlage erreichbar. Ein Mehrjahresimport prüft denselben Jahresfilter an eigener CMIF. Ein unabhängiger Leser prüfte Desktop und Handy, einschließlich Fokusrückkehr aus der Briefliste.

#### Datenvorschauen am Atlas-Einstieg

Bis 2026-11-29, seither entfallen. Der integrierte Lesetest prüfte vier Beispiel-Links, die Grazer Jahresmarke, die fünf Nachlassbelege und den einzelnen zusätzlichen Punkt des Editionsvergleichs. Ein gesonderter Browserlauf prüfte in Chrome und WebKit bei Desktop- und Handybreiten die Ausrichtung gemeinsamer Schönbach-Punkte, die Navigation und das Verhalten bei blockierter Profildatei. Eine unabhängige Erstlektüre bestätigte die Zuordnung des Grazer Einstiegs und die Lesbarkeit der beiden Zählungen. Die Prüfung der interaktiven Fassung wählt Graz 1912 und die Schönbach-Lesart „Editionsanmerkung“. Die Ziele im Atlas zeigen die dazugehörigen Auswahlzahlen. Am Desktop wurde der Link per Enter und mobil durch emuliertes Antippen geöffnet. axe-core meldete für die Startseite mit der alternativen Schönbach-Datierung bei 1280 und 390 Pixeln keine automatisiert erkannten Verstöße.

#### Kompakte Katalog- und Belegdialoge

Die Katalogprüfung sucht nach „Hu“, wählt einen Bestand, öffnet die Jahresfelder und prüft den Rückfokus nach Escape. Kalender und Information wurden in Chrome und WebKit mit Maus, Tastatur und emuliertem Touch geprüft. Nach dem Einklappen blieb der Zeitraum neben dem Kalendersymbol sichtbar. Eine unabhängige Lesung bestätigte die sichtbare Ladeaktion am Desktop und am Handy. Die Prüfung der abgefangenen Abfrage kontrollierte Quelle und Jahresgrenzen auch bei eingeklapptem Zeitraum. Die Personensuche wurde mit Rollen, Jahreswerten und Formularfehlern geprüft. Für die Briefliste vergleicht der Lesetest weiterhin die Export-IDs mit der Suche. Er misst außerdem die mobile Namensspalte und prüft, dass der Datenlage-Dialog die Zeile zum fehlenden Versandjahr nur einmal anbietet. axe-core meldete in Chrome bei 1280 und 390 Pixeln für Katalog, Personensuche, Briefliste und Datenlage keine automatisiert erkannten Verstöße.

### Datierungswahl im Schönbach-Vergleich

Der Browser-Smoke öffnet den Atlas bei 1280 und 360 Pixeln. Beim Wechsel auf die Lesart der Editionsanmerkung steigt die HSA-Zahl für 1888–1905 von 22 auf 23 und für das Jahr 1900 von vier auf fünf. Der Nachlass bleibt bei vier Nachweisen im Zeitraum. Der Test öffnet die Datierung per Tastatur, prüft den Fokus und das geöffnete Feld nach dem Wechsel und folgt dem Konfliktbrief aus der Jahresauswahl bis zum Editionslink. Nach einem Reload bleibt die Wahl erhalten. Beim Rückwechsel zum CMIF-Datum zählen wieder 22 HSA-Nachweise.

Die Prüfung liest die tatsächlichen CSV- und JSON-Downloads. Am Konfliktbrief stehen das Originaldatum 1919-02-25, beide Lesarten und Quellenlinks sowie die angewandte Entscheidung für 1900-02-25. Das JSON enthält die Auswahl zusätzlich in den Filtern. Das kompakte Layout bestand die Dichtemessung bei 1280 × 800 und 360 × 740. Der geöffnete Datierungsbereich und die leere Auswahl wurden zusätzlich bei 320 Pixeln geprüft. Eine unabhängige Sichtprüfung las die Jahreswerte und fand die Datierungswahl auf beiden Größen. Eine getrennte Tastaturprüfung erreichte den Editionslink im Konfliktbrief.

### Schönbach in zwei Editionen

Die Gegenzählung am CMIF für 1888–1905 ergibt 22 HSA-Nachweise (21 als Absender, einen als Empfänger) und vier Nachweise aus dem Nachlass (alle als Empfänger). 1905 öffnen die Jahreszahlen zwei HSA-Nachweise und einen Nachlassnachweis. Bei 1900 ergeben sich vier HSA-Nachweise und kein Nachlassnachweis. Der Konfliktbrief bleibt im CMIF bei 1919 und ist über die Datierungsanmerkung im Vergleich erreichbar.

Der Browser-Smoke prüft Startlink, Normdaten- und Zuordnungslinks, beide Belegwege für 1905, die Wiederherstellung des Vergleichsjahrs, die getrennten Quellen zu 1919 und 1900 und die Dialogdarstellung bei 1280 und 360 Pixeln. Die unabhängige Prüfung hat die beiden Editionsbelege und den Datierungskonflikt per Tastatur und Touch in der jeweiligen Edition geöffnet. Der Dichtecheck des Bestandsvergleichs bestand an beiden Breiten.

### Prüfung des Atlas vom 28. November 2026

Der Browser-Smoke-Test spielt den Kartenstart, den 3D- und 2D-Belegweg, den Absenderfilter, den JSON-Export und den Mehrdateiimport durch. Graz 1913 ergibt 59 Nachweise, nach Filterung auf Schuchardt als Absender 48. Die gedruckten Editionen für Königsberg 1835 liefern die Briefnummern 37 und 173. Die Anwendungssuite und der Browser-Smoke-Test bestanden. Die zusätzlichen Atlas-Prüfungen kontrollieren die Fensterzahl bei Kamerabewegung, die Rückkehr zur lokalen Grundkarte bei blockierten Kacheln sowie den SVG-Fallback mit Tastatur. Der Ortsvergleich prüft das Ortspaar und seine gemeinsamen Versandjahre gegen den gebündelten HSA-Datensatz. Der Perspektivwechsel erhält den geöffneten Beleg und die Kamerastellung. Eine fachliche Nutzungsprüfung bleibt offen.

### Atlas und Briefwechselvergleich, 2026-11-28

Der Browser-Smoke-Test am Atlas prüft Themenabdeckung, Bestand ohne Themenangaben, den kompakten Arbeitskopf, Tastaturfokus und die getrennten Auswahlumfänge. Die Gegenprobe im HSA vergleicht die Auswahlsumme für Graz und Wien mit dem Punkt Graz 1913 und öffnet einen Editionsbeleg. Die unabhängige Browserprüfung bestätigt JSON-Exporte für beide Umfänge und die Koordinatenprovenienz nach dem Perspektivwechsel. Die Zeitansicht bestand die automatisierte Accessibility-Prüfung in beiden Prüfformaten.

Beim festen Aufgabensatz liefen die Browserproben US-27 und US-44 in verschiedenen Gesamtläufen jeweils einmal in ein Timeout. Im Einzeltest bestätigten beide Proben die aus den Daten berechnete Antwort. Manuelle Forschungsaufgaben und die fachliche Bildschirmabnahme stehen aus.

Der separate Browser-Regressionslauf für den HSA-Vergleich prüft die Editionslinks der beiden Briefwechsel gegen das Original-CMIF, die Richtungen für 1912 und 1913, den Direktlink zum gemeinsamen Jahr und die Rückkehr zum auslösenden Element. Der unabhängige Lauf prüfte zusätzlich die schmale Ansicht und die Touch-Bedienung.

### Jahresprofile und CMIF-Import auf der Startseite

Der Browsertest `start_profiles_and_import` öffnet bei 1280 und 360 Pixeln je ein belegtes Jahr aus allen drei Reihen und gleicht die Zahl im Atlas ab. Er prüft Vorschlagssuche, das Laden der Schönbach-CMIF als lokale Datei und per URL sowie die drei direkten Bestandslinks bei Ausfall der Profildatei. Der Dichtecheck misst Such- und Importbereich und Figur in beiden Größen.

### Bestandsfindung und Atlas-Ansichten, 2026-11-28

Die Browser-Suite prüft die Tastaturauswahl im Startkatalog bis zum vorausgewählten HSA-Verzeichnis, den Aufbau der rollenbezogenen Personenabfrage, den Vergleich des Humboldt–Gauß–Bessel-Bestands und die Rückkehr zur gewählten Paar- und Jahresauswahl über die URL. Für Schönbach folgt sie der belegten Ortsverbindung Zdislavice–Graz bis zum Editionsbeleg. Beim HSA-Prüffall steht die Ansicht für Erwähnungen zur Verfügung. Ein separater Live-Lauf prüfte eine Abfrage mit zwei GND-Kennungen und getrennten Rollen bis zum hinterlegten Editionslink. Der Browser-Regressionslauf verwendet eine aufgezeichnete API-Seite und prüft nach dem Ausfall der Folgeseite die erhaltenen Nachweise und den Hinweis unter Datenlage.

Der Smoke-Lauf bestand sämtliche Prüfungen. Der feste Aufgabensatz bestätigte die 35 automatisierten Browseraufgaben. Die dort markierten manuellen Aufgaben und die fachliche Erprobung durch Forschende stehen aus.

### Lokale Briefliste und Export

Der Lesepfad in der lokalen Vorschau (`interface-study.md`) wird mit `research-artefacts/interface-study/check-reading.mjs` geprüft. Der Check lädt CSV und JSON über die Oberfläche herunter und vergleicht die Kennungen mit den geöffneten Briefzeilen. Er unterscheidet die Jahresauswahl einer Edition vom gesamten Vergleichszeitraum, prüft die Suche innerhalb der Liste sowie Herkunft und fehlende Angaben bei lokalen Importen. Die Argumente sind der Playwright-Modulpfad, das Ausgabeverzeichnis für Screenshots und optional die Vorschauadresse.

### Symbolaktionen und Dichte im Atlas

Am 2026-11-29 wurden Zeit für Graz 1913, Raum–Zeit für Graz 1885–1913 und der Briefwechsel Humboldt, Gauß und Bessel bei 1280 × 800 und 360 × 740 im Browser geprüft. In Chrome, Firefox und WebKit öffneten Filter, Export und Datenlage per Maus, Tastatur oder simuliertem Touch. Die Zeitgrafik wählte 1912 mit der Tastatur. Die Jahreswahl an der Karte öffnete die 59 Grazer Belege für 1913. Im Briefwechsel öffnete 1835 seine Nachweise. Das Entfernen der zweiten Reihe stellte den Fokus zur Briefwechselwahl zurück. Eine zu kleine Kartenaktion und der seitliche Überlauf der nativen Briefwechselwahl in WebKit wurden behoben und nachgeprüft.

Das Arbeitsprofil von `check_ui_density.cjs` blieb für alle sechs Normalzustände innerhalb der Dichte- und Grafikgrenzen. Die Zeitgrafik begann auf Desktop und Handy bei 241 und 368 px, die Raum–Zeit-Grafik bei 233 und 312 px, die Briefwechselgrafik bei 352 und 563 px. Im untersuchten ersten Bildschirm blieben bei 360 px rund 100 px der Briefwechselgrafik sichtbar. Der unabhängige Sichttest fand unklare Symbolbedeutungen vor der ersten Verwendung, schwer lesbare Sprachsegmente und die missverständliche Bezeichnung „Briefpaar“. Die Beschriftungen der Suche und Auswahl wurden anschließend präzisiert. Ein Lauf auf physischen Touchgeräten, ein erneuter Screenreader-Test und vollständiger Browserzoom bei 200 Prozent stehen aus.

Der vollständige Offline-Smoke-Lauf mit Modultest-Einstieg bestand mit 42 von 42 Prüfungen. Der feste Forschungsaufgabensatz bestätigte 35 automatisierte Browseraufgaben ohne Fehler. Die 22 manuell markierten Aufgaben bleiben von diesem Lauf unberührt. Der Lesepfad für Graz, Schönbach und den Import bestand bei 360, 950, 1280 und 1920 px. Syntaxprüfungen der geänderten JavaScript-Module und Ruff für den geänderten Browserprüfpfad bestanden.
