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

Der Einstieg ohne Parameter öffnet die Karte mit dem Hugo Schuchardt Archiv. Der Bestandswähler bietet auch die drei Briefwechsel zwischen Humboldt, Gauß und Bessel. Einige Bestände lassen sich über mehrere CMIF-Dateien erfassen. Die Dateien können gleichzeitig oder nacheinander im Browser geöffnet werden. Sie behalten ihre Quellen und ihre Zuordnung zum jeweiligen Import.

Die Karte zeigt Absendeorte. Höhe bedeutet Versandjahr. Die Breite der Jahresmarken wächst mit der Zahl der Nachweise. In der Draufsicht ist die Kreisfläche proportional zur Zahl der Nachweise je Ort innerhalb der aktiven Filter. Die Anteile im Kreis zeigen Sprachen, Bestände oder Briefwechsel gemäß Kontext. Die Bezugsgröße des größten Kreises steht im Fuß. Ein Punkt öffnet die Belege daneben. Die Auswahl bleibt beim Perspektivwechsel erhalten. Mit einem ausgewählten Jahr bezieht sich in der Draufsicht auch die Karte auf dieses Jahr. Ein farbiger Streifen an der Marke verweist auf die Sidebar, die zugleich filtert und die Farben erklärt.

Absender, Empfänger und erwähnte Person sind getrennte Rollen. Themen bleiben bei den Beständen auswählbar, die Themen erschließen. Bei eingeschränkten Versandjahren enthält die Auswahl nur Nachweise mit einem zugewiesenen Jahr im Zeitraum. Der Dialog zur Datenlage zeigt die jeweils fehlenden Absendeorte, unzugewiesenen Jahre und Nachweise außerhalb des geografischen Ausschnitts jeweils mit Zugriff auf ihre Belege.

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
