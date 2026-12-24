---
title: Vergleich der Einstiege in CorrespExplorer
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
language: de
authors: [Christopher Pollin]
created: 2026-11-29
updated: 2026-12-24
related: [design, atlas, testing]
---

# Vergleich der Einstiege in CorrespExplorer

Dieses Dokument hält die Studie unter `research-artefacts/interface-study/` fest und beschreibt den Stand bis zum 29. November 2026. Der Atlas, den alle drei Entwürfe verwenden, ist am 24. Dezember 2026 entfernt, die Skripte der Studie laufen nur am Stand `c1f6c3a`. Schon vorher ersetzte die [Bestandssuche](design.md#suche-nach-veröffentlichten-briefen) die Beispiele des Einstiegs, und die Kopfsuche entfällt dort. Die lokale Studie behält ihre eigenen Beispiele.

## Referenz und Forschungsaufgaben

Die öffentliche [Startseite](https://dhcraft.org/CorrespExplorer/) führt über eine Bestandssuche im Hauptteil zum Atlas. In der lokalen Arbeitskopie steht die Suche bereits im Header. Der Atlas bündelt Suche und Import in beiden Fällen im Bestandsmenü. Die Teilmengen stimmen rechnerisch, aber ihr Geltungsbereich wechselt. Im personenbezogenen Jahresvergleich kann die Tabelle fünf Nachweise zeigen, während der Fuß den ganzen Zeitraum exportiert. Die Arbeitskopie bei Beginn basierte auf `7c9bff2` mit weiteren Änderungen an Startseite, Katalog-CSS, Jahresprofilen und Browser-Smoke. Die [lokale Studie](../research-artefacts/interface-study/) verwendet die Daten und Module dieser Arbeitskopie. Die drei Einstiege teilen denselben Atlas, damit Änderungen am Parser oder an der Zählung den Vergleich nicht beeinflussen.

1. Eine Grafikmarke muss genau die zugehörigen Nachweise erschließen. Für HSA 1913 müssen es 333 sein. Der einzelne Nachweis muss zu Jahr, Beteiligten und Edition passen. Eine allgemeine Trefferliste ohne diese Einschränkung ist ein fachlicher Fehler.
2. Beim Editionsvergleich ist die Aufgabe erst mit der richtigen Erklärung und einer nachvollziehbaren Exportzeile gelöst. Die Neudatierung verschiebt einen Nachweis. Beide Datumsangaben und die Links zu ihren Quellen bleiben erhalten. Die Zahl am Export muss seinem tatsächlichen Umfang entsprechen.
3. Die kleine Edition muss erkennen lassen, wem die Briefe galten. Für Aussagen zum historischen Nachlass fehlt der Nachweis der Vollständigkeit. Das Verwechseln von Bestand, Person und tatsächlichem Briefaufkommen zählt als Fehlinterpretation.
4. Der Zugang muss für Katalog und eigene Dateien funktionieren. Ein Suchvorschlag genügt für den Suchtest erst, wenn er zur richtigen Edition im Katalog führt. Der Dateitest endet bei fünf eingelesenen Nachweisen. Als Umweg gilt ein zusätzlicher Ansichtswechsel oder das erneute Setzen einer bereits getroffenen Auswahl. Als Abbruch gilt ein unerreichbarer Nachweis oder eine Aufgabe, die ohne Erklärung offenbleibt. Es gab keine Zeitmessung.

## Daten und Aussagegrenzen

- Im HSA liegen 11.576 Nachweise. Davon haben 10.991 Tages-, 115 Monats- und 166 Jahresgenauigkeit. Bei 304 fehlt ein zuweisbares Jahr. 11.000 haben einen bekannten Absendeort, 10.333 lassen sich auf der Karte darstellen. Angaben zu erwähnten Personen stehen bei 6.551, Themen bei 6.635 und erwähnte Orte bei 3.435 Nachweisen. Empfangsorte fehlen. Versand- und Erwähnungsrollen führen zu verschiedenen Mengen. Die IDs 424 und 425 zeigen, warum gleiche Beteiligte am selben Tag keinen sicheren Dublettenschluss erlauben.
- Das Dreieck umfasst 352 Nachweise aus drei Druckeditionen mit 53, 106 und 193 zu den jeweiligen Paaren gehörenden Einträgen. Die Jahresachse reicht von 1804 bis 1854. Bei 27 Nachweisen steht ein Intervall, bei drei ist das Datum unbekannt, bei zehn lässt sich kein einzelnes Achsenjahr angeben. Niedrige Sicherheit und Datumspräzision sind getrennte Eigenschaften. 320 Nachweise sind kartierbar. Bibliografie und Briefnummer identifizieren den Einzelbrief.
- Die fünf Schönbach-Nachweise sind tagesgenau datiert und digital verlinkt. Alle fünf haben einen Absendeort, einer zusätzlich einen Empfangsort. Vier gehen an Anton Emanuel Schönbach, einer an Anna Schönbach. Für 1900 enthält diese Edition keinen Nachweis. Das HSA führt die Person über VIAF, die Nachlassedition über die GND. Der dokumentierte Normdatenabgleich verbindet die Person. Die Briefnachweise behalten ihren jeweiligen Quellschlüssel.
- Brief 8307 steht im CMIF am 25. Februar 1919. Der Poststempel und die zweite Anmerkung begründen die Lesart 25. Februar 1900. Der Wechsel erhöht für 1888–1905 die HSA-Zahl von 22 auf 23. Vier Nachlassnachweise bleiben im selben Vergleich. JSON und CSV des Fußmenüs umfassen damit 27 Nachweise. [Edition](https://gams.uni-graz.at/o:hsa.letter.8307)

## Forschung und Vergleichswerkzeuge

- Die Aufgabenklassifikation bei Shneiderman (1996) unterscheidet Überblick, Einschränkung, Detail, Rückweg und Extraktion. Für eine historische Quellenfrage leiten wir daraus ab, den Umfang einer Auswahl im Detail und im Export zu benennen. Die Veröffentlichung bietet ein Ordnungsschema für Entwürfe. Aussagen über den besten Einstieg in eine Briefedition erfordern einen eigenen Aufgabenvergleich. [Volltext](https://www.cs.umd.edu/~ben/papers/Shneiderman1996eyes.pdf)
- In Experiment 1A von Heer und Bostock (2010) schätzten Versuchspersonen Größenverhältnisse zweier markierter Werte in statischen Grafiken. Position auf gemeinsamer Skala erlaubte genauere Urteile als Winkel und Kreisfläche. Für einen Editionsvergleich sind beschriftete Reihen mit gemeinsamer Skala und Zahlen sinnvoll. Die drei Startprofile haben dagegen je einen eigenen, bezifferten Höchstwert. Ihre Höhen sind nur innerhalb eines Bestands vergleichbar. [Volltext](https://vis.stanford.edu/files/2010-MTurk-CHI.pdf)
- Für eine auswählbare Marke fordert WCAG 2.1.1 eine gleichwertige Tastaturhandlung. Hier öffnet die Jahreswahl dieselben Nachweise wie der Balken. WCAG 1.4.1 verlangt für Informationen, die über Farbe vermittelt werden, eine weitere sichtbare Unterscheidung. Die getrennte Editionsbeschriftung bleibt deshalb auch beim Datierungswechsel sichtbar. Diese Entscheidungen prüfen einzelne Funktionen. [Tastatur](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html), [Farbe](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- Die Suche nach Edition in correspSearch zeigt für Schönbach fünf Ergebniszeilen mit Beteiligten und Jahresfacetten. Der erste Editionslink öffnet Brief 004. Das HSA verknüpft in seiner Korrespondenzliste Signatur, Datum und Ort direkt mit der Edition. Der widersprüchliche Brief ist dort unter der Signatur 21-10166 erreichbar. Beide Beispiele sprechen für lesbare Einzelzeilen bei kleinen Treffermengen. [correspSearch](https://correspsearch.net/de/suche.html?e=d010a412-a337-4bec-bc09-3a15537dc8ff&x=1&w=0), [HSA](https://gams.uni-graz.at/context:hsa.letters.2664)

## Entwürfe und Prüfung

Alle drei verwenden den Header mit Bestandssuche und Dateiimport, die Projektschriften Merriweather und Lato, Rostrot für bedienbare Elemente und Tintenblau für Daten. Breite Bildschirme zeigen die Bestände nebeneinander. Bei mittlerer Breite stehen Bestandsname und Bedienfläche nebeneinander, mobil untereinander. Filter, Ausgaben und Briefbelege nutzen die vorhandenen Atlas-Module.

- Im [Jahresprofil](http://127.0.0.1:48627/zeit/) führt der Balken direkt zur Jahresauswahl. Eine Jahreswahl mit Zahlen ergänzt die schmalen Marken. Im unabhängigen Durchgang führte 1900 über 295 Nachweise zum edierten Brief aus Vizela vom 12. August. Die unterschiedlich skalierten Profile und die getrennte Gruppe ohne Jahr setzen der Übersicht Grenzen.
- Im [Briefwechselregister](http://127.0.0.1:48627/paare/) öffnet ein Personenpaar seine gemeinsame Achse. Für 1926 führte die Auswahl im Paar Lacombe/Schuchardt zu sieben und vier Briefen je Richtung und zu elf Belegen. Der Fuß zeigte weiterhin den ganzen HSA-Bestand. Die Vorauswahl der häufigsten Paare erleichtert Fragen nach großen Briefwechseln, erschwert aber den Einstieg über selten belegte Personen.
- Im [Belegregister](http://127.0.0.1:48627/belege/) öffnet ein Eintrag die Edition mit seinen Metadaten. Die fünf Schönbach-Nachweise stehen in der überarbeiteten Fassung direkt im Register. Bei großen Beständen führt der Weg zu einer Jahresauswahl über einen zusätzlichen Ansichtswechsel. Nach dem unabhängigen Durchgang erhielten die Briefdetails beide Korrespondenzrollen und das Exportmenü aller Varianten die tatsächliche Zahl der ausgegebenen Nachweise.

Die automatisierten Prüfungen verwenden Chromium bei 360 × 740, 950 × 800 und 1920 × 1080 Pixeln. Sie verfolgen in jedem Entwurf die Jahresmenge 1913, den Editionslink, Suche mit und ohne Treffer, Dateiimport, Filter, leere Briefsuche, Nachweise ohne Jahresangabe, Tastaturwechsel der Datierung und den zurückgelesenen JSON-Export. Der mobile Import wurde per emuliertem Touch bedient. Die unabhängige Erstbenutzung lief am Desktop mit einem Agenten in der Reihenfolge Belege, Zeit, Paare. Diese Reihenfolge erlaubt Lerneffekte. Die Suchvorschläge wurden zusätzlich mit dem längsten Titel des lokalen Katalogs geprüft. Die wirkliche leere Jahresauswahl im Nachlass für 1900 ergab null Nachweise. Die Projekt-Testsuite bestand vollständig. Beim Dichtecheck lagen Jahresprofil und HSA-Atlas in beiden Messbreiten innerhalb der Grenzen. Das alternative Belegregister zeigt mobil vier statt der angesetzten drei Überschriften. Eine Nutzungsbeurteilung durch Forschende und ein Test auf physischer Touch-Hardware stehen aus.

Für den geprüften Ablauf empfehlen wir das Jahresprofil. Den Ausschlag gibt der direkte Weg von einer datierten Teilmenge zur Edition. Der Vergleich begründet keine generelle Überlegenheit für seltene Personen, räumliche Fragen oder die Lektüre einer kleinen Edition. Die Übertragung der Richtung auf weitere Ansichten wartet auf die Bildschirmabnahme.

Die Vorschau startet im Repository mit `node research-artefacts/interface-study/serve.mjs` auf Port 48627. Der Browsercheck `research-artefacts/interface-study/check.mjs` erhält nacheinander den lokalen Playwright-Modulpfad, das Chromium-Executable und einen Ausgabeordner für Screenshots. Publizierter Code und private Studie haben getrennte Verzeichnisse.

## Entscheidung zur Startseite am 29. November 2026

Der Operator legte die Startseite vom 10. November mit großem Projektlogo und eigener Uploadfläche als Ausgangspunkt fest. Die [lokale Vorschau](http://127.0.0.1:48628/start/) zeigt zuerst das Werkzeug und öffnet eigene CMIF-Dateien über den aktuellen Atlas-Import. Katalogsuche, URL-Import und die drei Beispielbestände bleiben erreichbar. Das historische Logo wird für die Vorschau aus dem lokalen Quellenordner geladen. Die Rechtefrage für eine öffentliche Verwendung steht in [plan.md](plan.md).

Die Vorschau startet mit `node research-artefacts/interface-study/serve.mjs 48628`. Der Test `research-artefacts/interface-study/check-upload.mjs` öffnet die Auswahl per Tastatur, lädt den Schönbach-Bestand, verfolgt einen Nachweis bis zum Editionslink und prüft Mehrdatei-Drop, URL-Dialog und Importfehler in drei Bildschirmbreiten.

### Projektkopf, Fußzeile und Beispielzugänge

Die lokale Startseite, der Atlas und die Projektinformation verwenden denselben Kopf mit Startlink, Bestandssuche und CMIF-Import. Die Fußzeile folgt DoCTA und dem Web-Specimen der DHCraft-Brand-Assets. Links stehen die DHCraft-Marke und der Betreiber, rechts Projektinformation, Lizenzen, die Hinweise zur Datenverarbeitung, GitHub und das zentrale [Impressum](https://dhcraft.org/imprint/). Die Auswahl- und Exportaktionen bleiben im Atlas am Datenbestand.

Die Beispielzugänge öffnen die Grazer Absendeorte im Jahr 1913, das Briefwechselregister im Dreiecksbestand und die Chronologie der fünf Nachlassbriefe sowie den Editionsvergleich für 1900. Jede Auswahl beginnt mit einer Frage an den Bestand. Der Browsertest prüft die zugehörigen Mengen, die Linkziele und den gemeinsamen Seitenrahmen an drei Breiten.

## Lesepfad und Export der Auswahl

Der [Graz-Einstieg](http://127.0.0.1:48628/start/atlas.html?dataset=hsa&view=time&place=2778067&from=1913&to=1913) nennt Absendeort, Jahr und Bestand. Ort und Zeit im Titel folgen den Filtern. Eine Jahresmarke oder die Zahl öffnet die Briefliste. Bei breiter Ansicht steht sie neben der Grafik, bei schmaler darunter. Die Rückkehr aus einem Brief stellt die zuvor benutzte Zeile und Scrollposition wieder her.

Die Trefferzeile nennt bei einer teilweise dargestellten Liste die sichtbare und die gesamte Zahl. Die Exportaktionen nennen ihre eigene Bezugsmenge. Die Liste enthält vorhandene Briefnummern. Am strittig datierten Brief steht die Lesart, die Auswahl und Export verwenden.

Der lokale Export schreibt alle Treffer der geöffneten Briefliste einschließlich der weiteren Seiten. Eine Suche innerhalb der Liste grenzt auch den Export ein. Im Fuß der Arbeitsfläche bleibt die gesamte gefilterte Auswahl exportierbar. In beiden Formaten identifiziert `atlas_record_id` die Zeile im geladenen Bestand. Im JSON liegt der Wert im Atlas-Objekt jedes Nachweises. Quelldatum und dokumentierte Lesarten folgen dem bestehenden Datenmodell.

Der Abgleich mit `research-artefacts/interface-study/check-reading.mjs` prüft die IDs aus CSV und JSON gegen die Briefzeilen. Für Graz 1913 umfasst die Auswahl 59 Nachweise. Beim [Schönbach-Vergleich](http://127.0.0.1:48628/start/atlas.html?dataset=schoenbach-comparison&collectionYear=1900) verändert die alternative Datierung den HSA-Jahreswert von vier auf fünf und die gesamte Auswahl von 26 auf 27. In beiden Fällen kommt allein Brief 8307 hinzu. Der Test prüft Quelldatum, angewandtes Datum und die Verweise auf das Briefverzeichnis und die Editionsanmerkung. Für den lokalen Import wurden die fünf Nachweise aus `schoenbach.xml` und zwei gemeinsam geladene Dateien anhand der Quellenfelder rückverfolgt. Ein weiterer Prüffall entfernte Titel, Ortsangaben und Briefdaten aus einer im Browser erzeugten Kopie. Alle fünf Briefe blieben unter dem Dateinamen erreichbar.

Die Fachlogik für Filter, Briefdetails und Serialisierung ist gemeinsam. Die statische Webfassung unter docs/ übernimmt die Briefliste und ihre Exportfelder. Der Einstieg verwendet die DHCraft-Marke. Die lokale Studie bewahrt das historische Werkzeuglogo. Am 29. November 2026 öffnete ein Aufruf der Startseite ohne Parameter den Atlas mit Dateiauswahl und vier Forschungsfragen. Die Browserdurchgänge und der unabhängige Agententest prüfen Bedienung und Datenkonsistenz. Eine Beobachtung mit Forschenden steht aus.
