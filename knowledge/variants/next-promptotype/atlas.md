---
title: Raum-Zeit-Karte als Arbeitsfläche
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
language: de
created: 2026-11-28
updated: 2026-11-28
related: [project, design, specification, testing]
---

# Raum-Zeit-Karte als Arbeitsfläche

## Bedienung und Forschungsaufgaben

Die Startseite führt zu eigenen CMIF-Dateien, zum correspSearch-Katalog und zu drei Beispielen. Sie startet den gewählten Bestand in der Zeitansicht. Vor der Bestandswahl lädt der Atlas bei einem Importaufruf kein Beispiel. Über CorrespExplorer erschließt https://correspsearch.net, Datenquellen, Lizenzen und Zählregeln. Die bekannten Explorer-Links bleiben verfügbar.

Ein Umschalter verbindet Zeit, Karte und Raum–Zeit. Die Auswahl und der Zugang zu den Briefbelegen bleiben beim Wechsel erhalten. Die verfügbaren Darstellungen werden beim Laden eines Bestands ermittelt. Ein Zeitfilter ändert die Auswahl innerhalb der Darstellung und lässt den Umschalter stabil.

- Bis zwölf Nachweise zeigt Zeit eine lineare Zeitleiste mit tatsächlich verstrichener Zeit zwischen den Marken. Jede gerichtete Kombination aus Absender und Empfänger bildet eine Zeile. Taggenaue Angaben erscheinen als Punkte, Monate, Jahre und geschlossene Datumsbereiche als Strecken. Unplatzierbare Datierungen bleiben in der aufklappbaren Briefliste zugänglich. Jede Marke führt zum Editionsbeleg. Bei einem einzigen zuweisbaren Jahr und Monatsdaten zeigt Zeit ein Monatsprofil, bei mehreren Jahren ein Jahresprofil. Ohne zuweisbares Jahr ist die Briefliste verfügbar.
- Die Karte erscheint ab zehn kartierbaren Briefnachweisen an mindestens zwei Absendeorten innerhalb des Ausschnitts. Raum–Zeit setzt zusätzlich mindestens zehn gemeinsam verortete und einem Jahr zuweisbare Nachweise voraus. Mindestens zwei Orte müssen in mehr als einem Jahr vorkommen. Diese Schwellen sind eine erste Darstellungsregel, die am Material geprüft wird. Sie beurteilen keine Edition.
- Das Monatsprofil zählt Nachweise mit zuweisbarem Monat und öffnet die Auswahl mit derselben Fußzeile wie das Jahresprofil. Nachweise ohne Monatszuweisung stehen in der Datenlage und bleiben in der Brieftabelle zugänglich.
- Auf der Karte zeigt die Kreisfläche die Zahl der Nachweise am Ort. Die Ortsnamen stehen außerhalb der Kreise. Briefsprachen und Bestände lassen sich über die Sidebar filtern. In Raum–Zeit bleiben die Reihen farblich unterscheidbar.

Die Karte zeigt Absendeorte. Höhe bedeutet Versandjahr. Die Breite der Jahresmarken wächst mit der Zahl der Nachweise. In der Draufsicht ist die Kreisfläche proportional zur Zahl der Nachweise je Ort innerhalb der aktiven Filter. Die Anteile im Kreis zeigen Sprachen, Bestände oder Briefwechsel gemäß Kontext. Die Bezugsgröße des größten Kreises steht im Fuß. Ein Punkt öffnet die Belege daneben. Die Auswahl bleibt beim Perspektivwechsel erhalten. Mit einem ausgewählten Jahr bezieht sich in der Draufsicht auch die Karte auf dieses Jahr. Ein farbiger Streifen an der Marke verweist auf die Sidebar, die zugleich filtert und die Farben erklärt.

Absender, Empfänger und erwähnte Person sind getrennte Rollen. Absende- und Empfangsort sind eigene Filter. Sprach- und Themenfilter erscheinen gemäß Bestand. Zeit zeichnet ein Jahresprofil aus derselben Vorauswahl. Ein Klick, Ziehen oder die Tastatur wählen einen Zeitraum. Ein Tagesdatum öffnet die taggenauen Nachweise. 2D nutzt kartierbare Nachweise auch ohne zuweisbares Jahr. Die 3D-Karte benötigt Ort und Jahr. Datenlage und gemeinsame Brieftabelle geben Zugang zu den ausgeschlossenen Nachweisen.

CSV und JSON beziehen sich bei geöffnetem Ort auf dessen Auswahl, sonst auf die aktiven Bestandsfilter. Die Exportzeilen enthalten Editionsherkunft und Quellenangaben. JSON erhält außerdem den Filterzustand. Ein Link rekonstruiert diese Filter für die mitgelieferten Bestände. Eigene Dateien bleiben im Browser und können mit anderen Mitteln erneut bereitgestellt werden.

## Implementierung und Wiedereinstieg

`atlas-data.js` nutzt `parseCMIF`, `axisYear` und die vorhandenen Export- und Rollenfunktionen. Der Parser liest mit `sourceReferences: true` die Briefnummer und die über `@source` gewählte Bibliografie pro Nachweis. Die Originaldateien und ihre Lizenzhinweise sind unter `docs/data/atlas/` verknüpft. Die vorhandene Koordinatentabelle und die aus GeoNames ergänzten Werte bleiben nach ihrer Quelle unterscheidbar.

`atlas.js` verwaltet Auswahl, Filter und Belegfenster. `spacetime-renderer.js` projiziert die Geometrie und zeichnet SVG und Canvas. Jahresmarken und Kreise nutzen dieselbe Größenfunktion im SVG und im Canvas während der Kamerabewegung. Die bisherige Raum-Zeit-Ansicht in `explore.html` bleibt über ihre bisherige URL erreichbar. Die ursprünglichen Aufrufer von `index.html` mit Parametern für Upload, Hinweis und Bestandsauswahl bleiben gültig.

## Prüfung vom 28. November 2026

Der Browser-Smoke-Test spielt den Kartenstart, den 3D- und 2D-Belegweg, den Absenderfilter, den JSON-Export und den Mehrdateiimport durch. Graz 1913 ergibt 59 Nachweise, nach Filterung auf Schuchardt als Absender 48. Die gedruckten Editionen für Königsberg 1835 liefern die Briefnummern 37 und 173. Die Anwendungssuite und der Browser-Smoke-Test bestanden. Eine fachliche Nutzungsprüfung bleibt offen.

## Gemeinsamer Raum-Zeit-Renderer

Atlas, klassische Explorer-Ansicht und fokussierter Editionsvergleich verwenden dieselbe orthografische Projektion, Grundkartenlogik und Größenberechnung. Atlas und Editionsvergleich zeichnen ihre punktuellen Nachweise über dieselbe Scene-Funktion. Die kontinuierlichen Jahresprofile des Explorers bleiben als Darstellungsform im gemeinsamen Modul. Das Modul bietet die Geometrie und die Trefferflächen an. Auswahl, Sichtgrenzen und Zugang zum Brief bleiben in der jeweiligen Ansicht.

Der Atlas zählt Nachweise außerhalb seines Ausschnitts separat. Der Explorer markiert weiter entfernte Orte hohl am Kartenrand. Der Editionsvergleich bietet regionale Sicht und Gesamtausdehnung. Die direkten URLs zu Bestand, Ort, Jahr, Briefauszug oder Editionsbeleg bleiben gültig.

Die Browserprüfung stellt den klassischen Link mit Graz 1913 und geöffnetem Briefauszug nach und öffnet den Brief aus dem HSA. Der Atlas-Test prüft den Wechsel zwischen Schrägansicht und Draufsicht, den Export und den lokalen CMIF-Import. Der Editionsvergleichstest prüft den Ortskonflikt von Habrovan, die zwei gleichdatierten Graz-Briefe, den unkartierten Brief und die Gesamtsicht mit Kairo.

## Start, Import und Briefnachweise

Bestände suchen lädt eine aus dem offiziellen CMIF-Verzeichnis erzeugte Liste. Der Refresh läuft über preprocessing/build_atlas_catalog.py. Erst nach Bestandswahl fragt der Browser die Briefmetadaten der correspSearch API v2 ab. Der schon vorhandene Ladeweg begrenzt die Zahl der geladenen Briefe je Abfrage. Ein Teilresultat wird angezeigt. Bei mehreren gewählten Quellen bleiben die Anbieter und ursprünglichen CMIF-Adressen erhalten. Ein ungültiger Upload wird einzeln gemeldet. Die übrigen Dateien werden geöffnet. Der aktive Import liegt im Arbeitsspeicher. Identische Dateiimporte und identische Quellabfragen werden in derselben Sitzung erkannt.

Die Brieftabelle in der gemeinsamen Fußzeile folgt der Auswahl. Der einzelne Brief nennt Rollen, Zeit, Orte, Quelle, Drucknachweis und, soweit vorhanden, einen TEI-Volltextlink. Die Link-Suche führt zur Volltextsuche von correspSearch. Eine Volltextindizierung innerhalb des CorrespExplorers ist offen. Die Metadatensuche der Brieftabelle arbeitet lokal.

Die neue Startseite und Arbeitsfläche werden lokal zur Abnahme vorgelegt. Die alte Fallstudien- und Explorer-Navigation bleibt über ihre direkten Adressen erreichbar.

## Prüffälle für die Wahl der Darstellung

Schönbach öffnet zwei Briefwechsel mit fünf datierten Marken auf derselben Skala. Die zwei Briefe aus 1888 stehen deutlich näher beisammen als die Briefe aus verschiedenen Jahren. Die letzte Marke führt zum Editionsbeleg `schoenbach005` führt. Die correspSearch-Abfrage für Bullinger 1545 öffnet ein Monatsprofil und bietet Karte an. Die Monatswahl bleibt beim Wechsel in die Karte erhalten. Schuchardt öffnet das Jahresprofil und bietet beide Kartenperspektiven. Die vorhandenen Beleglinks für Graz und Königsberg greifen auch bei älteren URLs. Die Tests stehen in `tests/browser/smoke.py`. Der Bullinger-Fall läuft mit `--online`.
