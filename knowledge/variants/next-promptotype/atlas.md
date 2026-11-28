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

Die Karte zeigt Absendeorte. Die gefilterten Nachweise innerhalb des voreingestellten geografischen Rahmens erscheinen in der 2D-Karte als einfarbige Ortskreise. Ihre Fläche entspricht der Zahl der Nachweise je Ort. Raum–Zeit verwendet die Höhe für das Versandjahr sowie die Breite der Jahresmarke für die Zahl der Nachweise. Farbe kennzeichnet dort je nach Bestandskonfiguration Sprache, Bestand oder Briefwechsel. Eine Marke öffnet die zugehörigen Belege neben dem Punkt. Der Ansichtswechsel erhält die Auswahl, beim Wechsel zwischen Karte und Raum–Zeit setzt Atlas die Kamera zurück. Bei einem gewählten Ort mit Jahresbezug zeigt die 2D-Karte dessen Jahresauswahl.

Absender, Empfänger und erwähnte Person sind getrennte Rollen. Absende- und Empfangsort sind eigene Filter. Sprach- und Themenfilter erscheinen gemäß Bestand. Zeit zeichnet ein Jahresprofil aus derselben Vorauswahl. Ein Klick, Ziehen oder die Tastatur wählen einen Zeitraum. Ein Tagesdatum öffnet die taggenauen Nachweise. 2D nutzt kartierbare Nachweise auch ohne zuweisbares Jahr. Die 3D-Karte benötigt Ort und Jahr. Datenlage und gemeinsame Brieftabelle geben Zugang zu den ausgeschlossenen Nachweisen.

CSV und JSON beziehen sich bei geöffnetem Ort auf dessen Auswahl, sonst auf die aktiven Bestandsfilter. Die Exportzeilen enthalten Editionsherkunft und Quellenangaben. JSON erhält außerdem den Filterzustand. Ein Link rekonstruiert die Auswahl für die mitgelieferten Bestände. Ein am Kartenpunkt geöffneter Brief kann im Link stehen. Die Detailauswahl aus der Brieftabelle und aus der Chronologie wird separat verwaltet. Eigene Dateien bleiben im Browser. Der Wiederaufruf eines importierten Bestands erfolgt über die ursprüngliche Datei oder Quelle.

## Entwurf für die 2D-Karte

Als Forschende möchte ich die räumliche Verteilung meiner gefilterten Briefnachweise untersuchen, Kartenorte vergleichen und einen einzelnen Nachweis bis zur Edition verfolgen können. Die Kartenansicht soll auch bei einem Wechsel der Grundkarte dieselbe Frage und denselben Ausschnitt zeigen.

Der Entwurf sieht eine Karte über der gesamten verfügbaren Arbeitsfläche neben der einklappbaren Filterleiste vor. Ein Umschalter zeigt „Zeit“, „Karte“ und je nach Bestandsprofil „Raum–Zeit“. Zeit bleibt der Einstieg, die räumlichen Darstellungen behalten ihre eigene Lesart. Die Karte beantwortet Fragen nach der Verteilung der Absendeorte. Raum–Zeit zeigt zusätzlich die Versandjahre als Höhe. „Bestand wechseln“ bündelt Katalog und Dateiimport im Arbeitsbereich. Zeitraum und Absendeort bleiben in der Filterleiste unmittelbar erreichbar. Weitere verfügbare Facetten öffnen sich bei Bedarf. Die aktiven Filter bleiben auch bei geschlossener Leiste sichtbar. „Briefe“ und „Datenlage“ stehen kompakt bei der Zahl der ausgewählten Nachweise. Der mobile Aufbau der Zeitansicht bleibt eine eigene Entwurfsfrage.

Vorgeschlagen sind zwei Grundkarten unter einem Kartenmenü. „Übersicht“ hält Ortsnamen und Grenzen zurückhaltend. „Ortsdetails“ hilft bei der Lokalisierung im Zoom. Der bestehende Raum–Zeit-Renderer ließe sich für eine größere Draufsicht weiterverwenden. MapLibre GL JS bietet sich für 2D an, weil der klassische Explorer damit bereits Grundkarten wechselt und Ortsmarken gruppiert. Die verfügbare lokale Kartengeometrie ermöglicht einen Fallback für fehlende externe Kartendaten oder WebGL. Der Fallback muss auch die Briefnachweise zugänglich halten.

### Zählung und Belegzugang

Beobachtungseinheit ist der erfasste Briefnachweis. Die Datenlage unterscheidet die gefilterte Auswahl, ihre kartierbaren Nachweise mit nutzbarer Koordinate des Absendeorts und den Anteil im aktuellen Kartenfenster. Raum–Zeit verlangt zusätzlich ein zuweisbares Versandjahr. Zu jedem Ausschluss bleibt der Grund mit den betroffenen Nachweisen abrufbar. Kamerabewegungen können den sichtbaren Anteil ändern. Filter, Exporte und die Eignung eines Bestands für eine Darstellung richten sich nach der Auswahl beziehungsweise nach dem geladenen Bestand.

Ein Ortskreis zeigt über seine Fläche die Anzahl der Nachweise an diesem Ort. Bei geringer Zoomstufe können mehrere Orte als klar erkennbare Gruppe erscheinen. Die Zahl der Gruppe summiert Briefnachweise. Ein Klick auf die Gruppe vergrößert den Ausschnitt. Ein einzelner Ort öffnet seine Briefe direkt an der Karte. Die Ansicht zum einzelnen Nachweis hält die Herkunft der Editionsdaten und die Herkunft der Koordinate unterscheidbar. Ein digitaler Editionsbeleg führt zur Originaladresse. Bei gedruckten Nachweisen geben Bibliografie und Briefnummer die Fundstelle an. Bei einem lokalen Import ohne Beleg-URL nennen Dateiname und verfügbarer Quellschlüssel die Fundstelle. Die Briefliste bietet denselben Zugang per Tastatur und bei fehlender Karte.

### Abnahme des Entwurfs

- Im Hugo Schuchardt Archiv die Karte am Desktop und auf schmalem Bildschirm öffnen. Die Grundkarte nutzt den Arbeitsbereich bis zu seinen Rändern. Graz und Wien bleiben unterscheidbar. Die Beschriftung einer Ortsgruppe entspricht der Summe ihrer Nachweise.
- Den Ausschnitt verschieben, die Grundkarte und anschließend einen Filter wechseln. Prüfen, dass der Ausschnitt erhalten bleibt, die Datenmarken auf den Filter reagieren und eine weiterhin gültige Belegauswahl offen bleibt. „Ansicht zurücksetzen“ stellt die Startausdehnung wieder her.
- Über Graz und 1913 einen Nachweis mit Editionsbeleg und Koordinatenquelle öffnen. Die Zahlen für Auswahl, Kartierbarkeit und Kartenfenster getrennt gegen den Bestand prüfen. Beim Verschieben dürfen sich nur die Sichtzahlen ändern. Je einen Nachweis außerhalb des bisherigen HSA-Rahmens, ohne Koordinate und ohne zuweisbares Jahr prüfen. In der Briefliste die Fundstelle eines gedruckten und eines lokal importierten Nachweises wiederfinden.
- Die Grundkarte ohne externe Kacheln und ohne WebGL prüfen. Anschließend Schönbach, Bullinger 1545 und Schuchardt erneut öffnen. Die Bestandsregeln bestimmen den Einstieg und die verfügbaren Darstellungen. Direktlinks und der Zugang zum Editionsbeleg bleiben überprüfbar.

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

Schönbach öffnet zwei Briefwechsel mit fünf datierten Marken auf derselben Skala. Die zwei Briefe aus 1888 stehen deutlich näher beisammen als die Briefe aus verschiedenen Jahren. Die letzte Marke führt zum Editionsbeleg `schoenbach005`. Die correspSearch-Abfrage für Bullinger 1545 öffnet ein Monatsprofil und bietet Karte an. Die Monatswahl bleibt beim Wechsel in die Karte erhalten. Schuchardt öffnet das Jahresprofil und bietet beide Kartenperspektiven. Die vorhandenen Beleglinks für Graz und Königsberg greifen auch bei älteren URLs. Die Tests stehen in `tests/browser/smoke.py`. Der Bullinger-Fall läuft mit `--online`.
