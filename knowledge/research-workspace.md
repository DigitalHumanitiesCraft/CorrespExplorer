---
title: CorrespExplorer als Forschungswerkzeug
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
created: 2026-11-29
updated: 2026-11-29
related: [project, specification, data, design, architecture, testing, plan, journal]
---

# CorrespExplorer als Forschungswerkzeug

Dieses Dokument hält den Stand vom 29. November 2026 fest und wird nicht fortgeschrieben. Den heutigen Stand führen die Dokumente, die der [Index](INDEX.md) nennt. Es ist Kandidat zur Löschung, sobald der Operator zustimmt.

CorrespExplorer erschließt historische Korrespondenz über die Metadaten von Briefeditionen. Forschende können untersuchen, wer wem schrieb, welche Orte und Zeiträume belegt sind und welche Personen oder Themen eine Edition erfasst hat. Hinter einer Zahl in der Grafik steht eine Auswahl konkreter Briefnachweise. Diese Auswahl lässt sich öffnen, durchsuchen, bis zur Edition verfolgen und exportieren. Dieses Wissensdokument fasst den Arbeitsstand für den Promptotyping-Handoff vom 29. November 2026 zusammen. Die technische Prüfung und die fachliche Abnahme haben unterschiedliche Aufgaben. Die fachliche Abnahme steht aus.

## Daten und Aussagegrenzen

Das Werkzeug liest XML-Dateien im Correspondence Metadata Interchange Format (CMIF). Ein Nachweis beschreibt einen Brief aus Sicht einer Edition. Dieselbe historische Korrespondenz kann in mehreren Editionen unterschiedlich erschlossen sein. Der Explorer führt solche Nachweise bestandsübergreifend nicht automatisch zusammen. Eine Themenangabe setzt voraus, dass die Edition Themen erschlossen hat. Eine fehlende Angabe lässt offen, ob der Brief ein Thema behandelt. Für die Lektüre führt der Editionslink zum Brief, sofern die Metadaten einen solchen Link enthalten.

Der Einstieg sucht Personen und registrierte Bestände in correspSearch und zeigt ihre Briefzahl je Jahrzehnt, bevor der Atlas sie lädt. Eigene Dateien lassen sich einzeln oder gemeinsam auswählen oder auf die Seite ziehen. Der Browser verarbeitet sie lokal. Beim Laden über eine URL oder über den Katalog ruft er den jeweiligen Anbieter auf. Bei einem Mehrdateiimport bleibt der einzelne Nachweis seiner Herkunftsdatei zugeordnet. Im Detail stehen, soweit überliefert, Edition, Briefnummer, Signatur, Datenanbieter, Metadatenquelle und Lizenzlink. Fehlende Editions- und Lizenzlinks werden kenntlich gemacht. Die [Datendokumentation](data.md) und die [Regeln für unsichere Angaben](uncertainty-specification.md) beschreiben die Auswertung.

## Vier mitgelieferte Bestände

Bis zum 29. November 2026 standen diese Bestände als Beispiele auf dem Einstieg. Seither erreicht man sie über ihre Direktlinks, die [Wiedereinstieg](#wiedereinstieg) nennt.

| Einstieg | Forschungsfrage und Lesepfad |
|---|---|
| Hugo Schuchardt Archiv, Graz 1913 | Welche Briefe wurden 1913 aus Graz verschickt? Der Einstieg setzt Absendeort und Versandjahr. Die Grafik öffnet die zugehörigen Nachweise. |
| Humboldt, Gauß und Bessel | In welchen Jahren schrieben die drei einander? Das Briefwechselregister erschließt die drei Korrespondenzpaare und ihre Jahresauswahlen. |
| Nachlass Schönbach | An wen gingen die fünf Briefe? Die Chronologie führt über Datum und Korrespondenzpartner zum Editionsbrief. |
| Schönbach in zwei Editionen | Warum ergeben sich im Schuchardt Archiv für 1900 vier oder fünf Briefe? Der Vergleich öffnet die Jahresnachweise und macht die zugrunde gelegte Datierung prüfbar. |

In der Grazer Prüfauswahl wurden 59 Briefe gezählt. Zu 37 lagen Themenangaben vor. Die Briefliste zeigte zunächst 45 Zeilen, der Export umfasste bereits alle 59 Treffer. Eine Suche innerhalb der Liste schränkt den Listenexport dagegen auf die gefundenen Briefe ein. Die Angabe zu Briefen ohne Versandjahr bezieht sich auf Nachweise außerhalb der gewählten Jahresauswahl. Diese Unterschiede erklären, weshalb Grafik, Themenfilter, sichtbare Zeilenzahl und Export verschiedene Zahlen ausweisen können. Der [Browserprüfpfad](../research-artefacts/interface-study/check-reading.mjs) vergleicht die Nachweis-IDs in Liste, CSV und JSON.

Beim Schönbach-Vergleich ist Brief 8307 der entscheidende Beleg. Der mitgelieferte CMIF-Nachweis nennt den 25. Februar 1919. Die im Projekt dokumentierte alternative Lesart verweist auf Editionsanmerkung und Poststempel und setzt den 25. Februar 1900 an. Beim Wechsel kommt im Jahreswert 1900 genau dieser Brief zu den vier bisherigen hinzu. Im Vergleichszeitraum 1888 bis 1905 wächst die Auswahl entsprechend von 26 auf 27. Die ursprüngliche Datierung bleibt nachvollziehbar. Die Exportfelder halten die für die Auswertung gewählte Datierung und ihre Quellen fest. Grundlage dieser Beschreibung ist der [im Repository dokumentierte Datierungskonflikt](../docs/data/atlas/schoenbach-evidence.json). Eine neue fachliche Entscheidung zwischen den Lesarten wurde in dieser Entwicklungsrunde nicht getroffen.

## Graz und Wien 1913

Im [lokalen Ortsvergleich](http://127.0.0.1:48631/atlas.html?dataset=hsa&view=map&from=1913&to=1913&place=2778067&comparePlace=2761369&network=places) bestimmt die Wahl eines Absendeorts, welche Briefwechsel im Personennetz erscheinen. Im Grazer Zeitprofil führt „Graz mit Wien vergleichen“ dorthin. „Graz in der Zeitansicht“ stellt die ursprüngliche Orts- und Jahresauswahl wieder her. Karte und Netz stehen am Desktop nebeneinander und auf dem Handy untereinander. Der mobile Link „Zum Personennetz“ führt nach der Ortswahl zur Grafik. Eine Netzlinie öffnet die zugehörige Briefliste. Unter „Verbindungen“ sind auch die Paare zugänglich, die außerhalb der sechs häufigsten liegen.

Der HSA-Datenstand enthält für das Versandjahr 1913 und die beiden Ortsschlüssel 59 Nachweise aus Graz und vier unter der Wiener Kennung 2761369. Unter der zweiten Kennung für Wien, 2761368, stehen 47 weitere ([data.md](data.md#hugo-schuchardt-archiv)). In beiden Auswahlen fehlen Empfangsorte. Der Ortswechsel filtert daher das Personennetz nach Absendeort. Die Linien im Personennetz stehen für die überlieferten Rollen der Korrespondierenden. Für Ortsverbindungen braucht es dokumentierte Absende- und Empfangsorte. Der Nachlass Schönbach enthält ein solches Paar. Der ausgewählte Ort bestimmt das sichtbare Netz. „Briefe öffnen“ am Arbeitskopf und der dortige Export beziehen sich auf beide Orte. Wer eine Verbindung im Netz öffnet, erhält nur die Belege dieser Verbindung am gewählten Absendeort. Die [Datendokumentation](data.md#grenzen) hält die Aussagegrenzen fest, die [Netzwerkfiguren](network-figures.md#absendeorte-und-personenbeziehungen) erläutern die Zählung.

## Gestaltung und Bedienung

Als Ausgangspunkt wurde die ältere Oberfläche mit großem Werkzeuglogo gewählt. Seit dem 29. November 2026 zeigt der Einstieg das Werkzeuglogo, dessen Urheber und Lizenz noch nachzutragen sind, und darunter die Bestandssuche. Sie ersetzt die vier Beispielgrafiken. Im Arbeitsbereich bietet der Kopf Bestandswechsel, Katalog, Personensuche und Import. Der Fuß erschließt Projektinformation, Datenverarbeitung, Quellen und Lizenzen, GitHub und Impressum. Die [Einstiegsstudie](interface-study.md) dokumentiert die Entwicklung und die [Provenienznotiz](../source-material/legacy-logo/README.md) die Herkunft der alten Dateien.

Im Atlas folgt die Darstellung der Datenlage. Ein Zeitprofil erschließt Versandjahre, eine Karte die zuordenbaren Absendeorte. Die schräge Raum-Zeit-Ansicht verbindet Ort und Versandjahr. In der Grazer Auswahl bezeichnet „Graz, 1913 (59)“ die einzelne Marke. Die Erwähnungsliste zählt Briefe, in denen eine Person erwähnt wird. Dieselbe Person kann dabei zugleich an der Korrespondenz beteiligt sein. Der klassische Explorer bleibt über seine Direktlinks erreichbar und bietet unter anderem Personenkreis, Themenansichten und Briefkalender.

Filter, Export und Datenlage erscheinen in den Atlas-Ansichten als Symbolaktionen. Maus und Tastatur zeigen kurze Tooltips, Antippen führt direkt in die Aktion. Die Hauptaktion benennt die Zahl der Briefe. Im Zeitprofil gibt es zwei Wege zur Jahreseingrenzung: an den Marken der Grafik und über „Von“ und „Bis“ im Filterpanel. Der Kalender bei der Zeitgrafik führt zu Thema und Versanddatum, soweit der Bestand diese Angaben enthält. In Raum–Zeit bleiben die Jahresbelege als örtliche Teilmenge direkt an der Karte zugänglich. In Briefwechsel steht die Grafik direkt nach der Jahreswahl, die Belege je Paar und Richtung folgen darunter. Das Kreuz entfernt den zweiten Briefwechsel und erhält den ersten.

Am Kopf der Grafik lässt sich die gesamte Auswahl öffnen. Die Schrägansicht und der Ortsvergleich mit Personennetz behalten die volle Breite ihrer Grafik, wenn sich die Liste darunter öffnet. Im übrigen Atlas kann die Liste auf breiten Bildschirmen daneben stehen. Einheitliche, vollständige Angaben zu Absendeort und Edition erscheinen einmal über der Liste. Beim bewussten Öffnen auf dem Handy erscheint die erste Zeile im Sichtbereich. Beim Nachladen erreicht die Tastatur den ersten zusätzlichen Brief. Aus einem Briefdetail führt Escape zur zuvor gewählten Zeile zurück, aus der Liste zum Öffner. Die Gestaltungsentscheidungen und früheren Rückmeldungen stehen im [Designdokument](design.md).

Die freigegebene Ausrichtung des Forschungswerkzeugs nimmt die Briefauswahl als Bezugspunkt beim Wechsel zwischen Zeit, Karte und Briefwechsel. Zwei Formen des Vergleichs sind vorgesehen. Der Ortsvergleich stellt zwei Briefmengen gegenüber. Der Datierungsvergleich zeigt, wie eine andere Lesart die Zuordnung eines einzelnen Nachweises ändert. Die beiden ImageGen-Entwürfe waren visuelle Studien für diese Richtung. Übernehmbar sind direkt beschriftete Daten, eine schlanke Navigation und ein sichtbarer Akzent am fünften Brief. Für Kartenlinien gelten die dokumentierten Orte. Bei der Gegenüberstellung von Datierungen sollten identische Nachweise an derselben Position stehen. Der [Entwurfsbefund](design.md#visuelle-studien-zum-vergleich) benennt die vom aktuellen Prototyp abweichenden Ideen.

## Technischer Stand und Nachnutzung

GitHub Pages liefert die statischen Dateien aus `docs/` aus. Die Projektwissensbasis liegt außerhalb dieses Verzeichnisses. Die [lokale Webfassung](http://127.0.0.1:48631/) dient der Abnahme, die [lokale Studie](http://127.0.0.1:48628/start/) bewahrt den Einstieg mit historischem Logo. Beide Adressen benötigen den jeweiligen lokalen Server. Die Website hat zwei Einstiege, `index.html` nur mit Parametern, ohne Parameter leitet sie zum Atlas. `index.html` führt über Suche, Importmenü und eine gemeinsame Jahresachse für drei Bestände zum Atlas. Der Schönbach-Vergleich ist daneben direkt verlinkt. `atlas.html` ohne Auswahl zeigt den Einstieg mit Werkzeuglogo, [Bestandssuche](design.md#bestandssuche-im-einstieg) und Dateiimport. Die mitgelieferten Bestände bleiben über ihre Direktlinks erreichbar. Die klassische Startfigur ist von `index.html` aus erreichbar. Ihre Direktlinks bleiben für den festen Aufgabensatz relevant. Die Webfassung lädt Ortsdaten beim Öffnen eines Bestands und die Kartenbibliothek bei der ersten interaktiven Draufsicht. Zeitprofil und Briefliste lassen sich ohne diese Bibliothek verwenden.

Für den Code gilt MIT, für die Dokumentation CC BY 4.0. Für die Nachnutzung von Metadaten ist die Angabe der jeweiligen Edition maßgeblich. So nennt der Schönbach-Nachlass CC0 für seine Metadaten, das Schuchardt Archiv CC BY 4.0. Die [Quellennachweise der mitgelieferten Bestände und Kartendaten](../docs/data/atlas/SOURCES.html) führen die einzelnen Bestände und ihre Bedingungen auf.

## Prüfstand und offene Forschungsfragen

Die Modultests und die Offline-Browsersuite bestanden im Entwicklungsstand des Ortsvergleichs. Die Lesepfade zu Graz, Schönbach und eigenen CMIF-Dateien wurden in Firefox und WebKit geprüft. Für Karte und Personennetz sind Browserläufe in Chrome und WebKit belegt, einschließlich Ortswahl, Fokusrückkehr sowie Abgleich der exportierten Brief-IDs mit der Liste. Der jüngste Test auf schmaler Ansicht verwendet emulierten Touch. Beim Editionsvergleich wurden die exportierten IDs und Quellenfelder kontrolliert. Unabhängige UI-Leser prüften Desktop und Handy. Für Einstieg, Graz, geöffnete Liste und Projektinformation meldete axe-core bei zwei Breiten keine Verstöße. Eine frühere Prüfrunde untersuchte Graz außerdem bei echtem 200-Prozent-Zoom und mit dem Screenreader Orca in Firefox. Diese Ergebnisse gelten für die jeweils geprüften Abläufe. [Prüfdokumentation](testing.md) und [Projektjournal](journal.md) unterscheiden technische Prüfung und fachliche Abnahme.

Bei den neuen Symbolaktionen prüften Chrome, Firefox und WebKit die drei Atlas-Ansichten auf Desktop- und Handybreite. Die Dichtemessung des ersten Bildschirms bestand in allen drei Normalzuständen. Beim unabhängigen Lesen blieb die Bedeutung einzelner Symbole vor dem ersten Kontakt offen. Die Beschriftungen der Briefwechselwahl wurden präzisiert. Die feinen Sprachsegmente der Schrägansicht und die schmalen Jahresmarken sind auf dem Handy weiterhin anspruchsvoll zu lesen.

Alle fünf Forschungswege wurden anschließend in Chrome bei echtem 200-Prozent-Zoom mit der Tastatur bedient. Fokus, Tooltips und Exporte blieben erhalten. Korrigiert wurden die Tab-Folge der Raum–Zeit-Marken, eine zu niedrige Briefliste bei gezoomtem Fenster, das abgeschnittene Export-Menü am Handy, die Briefwechselwahl nach dem Entfernen eines Vergleichs, die Trennung von Zitat und Link in Quellenangaben und die Bestandsangabe im JSON-Export. Der Atlas-Einstieg zeigt das Werkzeuglogo, dessen Urheber und Lizenz noch nachzutragen sind. Eine Prüfung mit Screenreader steht aus, weil auf dem Prüfrechner keiner mit prüfbarer Sprachausgabe verfügbar war. Die Belege stehen in der [Prüfdokumentation](testing.md#bildschirmprüfung-bei-200-prozent-zoom-2026-11-29).

Die unabhängigen Leser griffen in Raum–Zeit, Briefwechsel und Schönbach zuerst zur Hauptaktion, die die gesamte Auswahl öffnet, und nicht zur gewählten Jahresteilmenge. Beim Schönbach-Export tragen `date` und `year` weiter die CMIF-Datierung, die angewandte Lesart steht in eigenen Feldern. Beides sind Gestaltungs- und Fachfragen im [Arbeitsplan](plan.md#warten-auf-den-operator).

Für die Abnahme ist besonders aufschlussreich, woran Forschende in der Briefliste einen gesuchten Brief erkennen, ob die Herkunft bei mehreren geladenen Editionen verständlich bleibt und ob die beiden Datierungen bei Schönbach ohne Erläuterung durch Dritte nachvollziehbar sind. Die Eignung für unterschiedlich erschlossene Bestände bleibt eine fachliche Frage.

Für GOSSIP ist CorrespExplorer als Sichtwerkzeug für ein gemeinsames Modell aus Brief, Stelle, Person und Aussage vorgesehen. Der gegenwärtige Stand erschließt Briefdaten. Ein gemeinsames Register für Briefe, Personen und Orte ist zurückgestellt. Lieferform, Darstellung und fachliche Prüfung von Aussagen über Dritte bleiben offen. Diese Entwicklungsperspektive ist in [Projektauftrag](project.md) und [Arbeitsplan](plan.md) verankert.

## Wiedereinstieg

Die nächste Session beginnt mit `CLAUDE.md`, liest das [Offene im Journal](journal.md#open), dann den [Index](INDEX.md) und die betroffenen Abschnitte der [Spezifikation](specification.md) und [Prüfdokumentation](testing.md). Für eine lokale Vorschau den statischen Server über `docs/` starten, zum Beispiel `python -m http.server 48631 --directory docs`. Die Prüfbeispiele sind der [Einstieg mit Bestandssuche](http://127.0.0.1:48631/atlas.html), [Graz 1913 in Zeit](http://127.0.0.1:48631/atlas.html?dataset=hsa&view=time&place=2778067&from=1913&to=1913), [Graz in Raum–Zeit](http://127.0.0.1:48631/atlas.html?dataset=hsa&view=spacetime&place=2778067&from=1885&to=1913), [Graz und Wien 1913](http://127.0.0.1:48631/atlas.html?dataset=hsa&view=map&from=1913&to=1913&place=2778067&comparePlace=2761369&network=places), [Humboldt, Gauß und Bessel im Briefwechsel](http://127.0.0.1:48631/atlas.html?dataset=triangle&view=exchanges) und [Schönbach in zwei Editionen](http://127.0.0.1:48631/atlas.html?dataset=schoenbach-comparison&collectionYear=1900). Die Prüfbefehle nennt `CLAUDE.md`, den Lesepfad mit Exportabgleich [testing.md](testing.md#lokale-briefliste-und-export).
