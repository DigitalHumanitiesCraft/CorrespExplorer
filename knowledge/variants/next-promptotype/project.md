---
title: Forschungsaufgabe und Erkenntnisse
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
language: de
status: draft
created: 2026-11-28
updated: 2026-11-28
---

# Forschungsaufgabe und Erkenntnisse

Eine Forscherin soll aus einer Beobachtung in einer Korrespondenz zu den Briefen gelangen, an denen sie diese Beobachtung prüfen kann. Die Edition entscheidet mit ihrer Erschließung, welche Fragen sich beantworten lassen. Das Werkzeug arbeitet mit Metadaten; Brieftexte und die Überlieferung außerhalb der Edition sind eigene Quellen.

## Was aus der ersten Fassung folgt

- Im HSA-Kalender treten Briefe auf, die in das gewählte Jahr gehören und keinen Tag haben. Das Datenmodell braucht getrennte Angaben für Auflösung, Gewissheit und Herkunft der Datierung. Ein genauer Tageswert kann ausdrücklich unsicher sein. Ein Zeitintervall darf keinen künstlichen Einzeltermin erhalten.
- Eine Tageszahl allein lässt offen, wer wem schrieb. Die Richtung gilt relativ zu einer benannten Bezugsperson. Der Weg von der Zahl zu den einzelnen Briefen macht die Zählung überprüfbar.
- Erst die Schönbach-Datei machte den Verlust des Empfangsortes im Export sichtbar. Angaben zu Versand und Empfang gehören zu den jeweils beschriebenen Handlungen. Wo die Quelle die Zuordnung zwischen mehreren Orten und Personen offenlässt, muss der Export sie offenlassen.
- Der Filterwechsel vom Jahr zu Briefen außerhalb der Jahresachse darf die Sprachwahl erhalten und muss das vorherige Jahr lösen. Eine geteilte Ansicht soll dieselbe Belegmenge wieder öffnen. Bei lokal hochgeladenen Quellen setzt das voraus, dass der andere Rechner den Bestand ebenfalls laden kann.
- Die Rückmeldung zu den gestapelten Schaltern im Personenkreis betraf die Konkurrenz um Aufmerksamkeit. Pro Ansicht braucht es eine vorrangige Leseaufgabe, einen zugänglichen Weg zu ihren Belegen und bedarfsweise sichtbare Bedienoptionen. Als Gestaltungsbefund gilt die Rückmeldung, die fachliche Abnahme der überarbeiteten Fassung ist offen.

## Ein Jahr in zwei Briefwechseln

Der erste Vergleich (`02dce30`) zeigte zwei Reihen auf derselben Zeitachse. Ein Klick wählte ein Jahr für einen Partner. Wer die Schreibrichtung für beide bestimmen wollte, musste zwei Auswahlhandlungen ausführen und die erste Antwort im Gedächtnis behalten. Auf einem schmalen Bildschirm kam die Schwierigkeit hinzu, das gewünschte Jahr zu treffen.

Der Auftrag präzisiert die Untersuchungseinheit: ein Kalenderjahr, zwei Briefwechsel und je zwei Rollen relativ zu Schuchardt. Das Jahr gehört zur Forschungsfrage; die Wahl eines Partners bestimmt anschließend, welche Briefe zur Prüfung geöffnet werden. Ob insgesamt ähnlich viele Briefe vorliegen und in welcher Richtung mehr Briefe verzeichnet sind, sind verschiedene Fragen. Die Edition belegt die erfassten Briefe. Unterschiede können auch durch Überlieferung und Erschließung bedingt sein. Über die Stärke einer persönlichen Beziehung lässt sich aus diesen Zahlen allein nichts aussagen.

Eine frische Session kann die Entscheidung am Material nachvollziehen: Auftrag und Ausgangsfassung lesen; in `data/hsa/CMIF.xml` für jedes Paar Versand und Empfang getrennt auswerten; die Wahl des gemeinsamen Jahres als Präzisierung von [US-37](../../specification.md#us-37-im-hsa-briefwechselvergleich) festhalten; die Zuordnung anschließend an einem einzelnen Brief und einem zweiten Jahr erproben. Die [Prüffälle](testing.md#briefwechselvergleich-im-hsa) dienen dem Gegenlesen nach der eigenen Auswertung. Die unten beschriebene Arbeit mit zwei Editionen bleibt eine separate Forschungsaufgabe.

## Benannte Variante: Editionsvergleich

Vorschlag für die Leitfrage: Welche Personen sind in zwei Editionen im selben Zeitraum belegt, und welche Briefe belegen die Überschneidung? Eine Edition kann in mehreren Dateien vorliegen. Der gegenwärtige Mehrdateiimport führt Quellen zu einem Bestand zusammen, dessen Einträge nach Signatur und kompatibler Datierung zusammengeführt werden können. Für den Vergleich eigenständiger Editionen muss die Herkunft jedes Eintrags bis zur Auswertung und zum Export sichtbar bleiben. Gleiche lokale Kennungen und gleichlautende Namen reichen für die Gleichsetzung nicht aus.

Ein gemeinsames Zeitfenster und dieselbe Zählregel machen Werte nachvollziehbar. Je Edition muss erkennbar werden, wie viele Einträge überhaupt eine auswertbare Datierung oder Personenkennung besitzen. Wie ein möglicher Namensabgleich angezeigt wird und wie zwei Nachweise desselben historischen Briefs gezählt werden, sind im Entwurf zu begründen. Die Anbindung an das Briefmodell von GOSSIP bleibt ein Projektkontext. Keine der bisherigen Prüfungen belegt die fachliche Eignung der Vergleichsvariante für Dritte.

Die Gewichtung zwischen einer allgemeinen Erkundung einzelner Bestände und dem Editionsvergleich als primärer Forschungsaufgabe entscheidet der Autor. Ein unabhängiger erster Konzeptentwurf auf Basis dieses Vaults ist die empfohlene Arbeitsweise. Die historische Oberfläche kann danach auf Wiederverwendung geprüft werden.

Die [CMIF-Dokumentation](https://correspsearch.net/en/documentation.html) unterscheidet Verzeichnis, bibliografische Quelle und Briefnachweis. Die Variante soll darum auch innerhalb einer CMIF-Datei den Editionsverweis des Briefeintrags auflösen.
