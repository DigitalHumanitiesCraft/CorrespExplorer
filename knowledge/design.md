---
title: Design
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
  name: Vorlage Design
  version: 0.3
  url: https://dhcraft.org/Promptotyping/promptotyping-document/design
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-design
related: [specification, architecture, uncertainty-specification]
---

# Design

CorrespExplorer ist ein Forschungswerkzeug, dessen Oberfläche aus wenigen großen Figuren über einer gemeinsamen Auswahl besteht, mit ruhigem, papiernahem Charakter aus dem Logo. Dieses Dokument beschreibt den Aufbau der Oberfläche, zuletzt am 2026-12-22 gegen Code und Bildschirm geprüft, die Gestaltungsregeln und ihre Gründe und die Rückmeldungen des Operators, aus denen er entstanden ist. Farben, Abstände, Schriftgrößen, Radien, Schatten und Ebenen stehen in `docs/css/tokens.css`. Breakpoints stehen an den Media Queries, die sie verwenden. Ladereihenfolge und Zuständigkeit der Stylesheets stehen in `knowledge/context-maps/css.md`.

Abgenommen hat der Operator keinen Stand, die meisten Ansichten hat er seit ihrem Umbau im November 2026 nicht gesehen. Gesehen und gutgeheißen hat er die Startansicht des Explorers im Stand von `b189cb5`, die Startseite als Figur und das Raster als Themenansicht mit der Treemap als Anteile, jeweils im Abschnitt der Ansicht genannt. Was seit dem 2026-12-22 hinzukam, Personenprofil, Suche nach nur Erwähnten und Schritte zwischen Briefen, steht nur lokal und nicht auf der veröffentlichten Seite.

## Haltung

- Die Oberfläche lässt die Daten sprechen. Eine Figur nimmt den größten Teil des Bildschirms ein, Kopf und Seitenleiste beschriften nicht, was ihre Bedienelemente selbst sagen.
- Die Gliederung folgt den Gegenständen einer Korrespondenz, nicht der Darstellungstechnik.
- Überblick zuerst, Belege auf Anforderung (Shneiderman, 1996, im Hauswissen als Mantra ausgeführt). Die Briefe einer Auswahl sind von jeder Figur aus einen Klick entfernt.
- Nur unsichere Werte werden markiert, Lücken stehen als Lücken da und werden sachlich benannt.
- Lesbarkeit geht vor Ästhetik. Auf Daten liegen keine Texturen oder dekorativen Verläufe, Daten ändern sich ohne Animation.

## Aufbau

### Gegenstände, Darstellungen und Auswahl

Die Kopfzeile des Explorers nennt den Bestand und die Gegenstände Übersicht, Briefe, Personen, Orte, Zeit und Themen. Ein Gegenstand, für den der Datensatz nichts enthält, erscheint nicht. Ein Gegenstand mit mehreren Darstellungen öffnet sie als Menü unter seinem Eintrag, durch Klick, Tippen oder Tastatur, und nennt die offene Darstellung neben sich („Personen: Netzwerk“), auf dem Telefon darunter. Eine eigene Zeile für die Darstellungen gibt es nicht ([Rückmeldung](#2026-12-23-menü-und-eine-zeile-im-netzwerk)). Unter 1180 Pixeln Breite stehen die Gegenstände unter Titel und Werkzeugen, weil daneben der letzte abgeschnitten wäre.

| Gegenstand | Darstellungen |
|---|---|
| Übersicht | Startansicht |
| Briefe | Briefliste |
| Personen | Liste, Netzwerk, Erwähnungen, Vergleichen |
| Orte | Karte, Nach Jahren, Liste, Vergleichen |
| Zeit | Jahre, Kalender, Chronik, Vergleichen |
| Themen | Themen mit Raster und Anteile |

„Vergleichen“ ist eine Handlung des Gegenstands und vergleicht, was er listet, bei Zeit zwei Zeiträume. Die älteren Adressen bleiben gültig, `view=activity` öffnet den Kalender, `view=chronik` die Chronik, `view=questions` die Startansicht.

### Filterseitenleiste

Atlas und klassischer Explorer öffnen „Filter“ über denselben Knopf im Kopf. Bei breitem Fenster steht die Leiste neben der Darstellung, bei schmalem Fenster öffnet sie sich über der Darstellung. Im klassischen Explorer steht sie seit dem 22. Dezember 2026 nur neben der Übersicht von selbst offen. In den anderen Darstellungen öffnet sie der Knopf, weil die Figur die Breite braucht und die Leiste dort die Hälfte der Bedienelemente stellte (Entscheidung der bauenden Session, nicht bestätigt). Wer sie einmal öffnet oder schließt, behält diese Wahl für die Sitzung. Beim Öffnen per Knopf erhält das erste verfügbare Feld den Fokus. Escape und „Filter schließen“ geben den Fokus zurück. Schließen, Größenwechsel und Wechsel der Ansicht ändern die Auswahl nicht.

„Versandjahre“ verwendet in beiden Leisten die Felder „Von“ und „Bis“. Überschreitet das neu eingegebene Jahr die andere Grenze, zieht diese nach. Der Zeitraum lässt sich weiterhin in den Zeitgrafiken wählen. Weitere Felder richten sich nach dem Bestand und dem Arbeitsbereich. Der klassische Explorer zeigt Briefsprachen, Datenlage und Überlieferung, sofern Angaben vorliegen. Bestandsbeschreibung und Wissenskorb bleiben erreichbar. Der Atlas bietet unter anderem Absendeort, Empfangsort und Personenrollen und nennt die gesetzten Filter im Arbeitskopf. Beide Leisten bieten „Filter zurücksetzen“.

### Auswahlzeile

Am unteren Rand jeder Darstellung nennt eine Zeile die Zahl der Briefe in der Form von Regel 7 („312 von 11.576 Briefen“), mit Export und „Alle in der Liste“ als Weg in die volle Briefliste. Die Filter stehen oben im Arbeitskopf als „Gefiltert nach“ mit entfernbaren Marken in fester Folge (Person, Ort, Zeit, Sprache, Thema, Merkmale) und „Filter aufheben“, solange die Filterseitenleiste geschlossen ist. Die Zahl öffnet die Briefe der Auswahl über der Darstellung, die ihren Zustand behält (Wahl der bauenden Session, vom Operator nicht eigens entschieden), mit einem Griff für die Höhe und Escape zum Schließen. Die Zeilen und der Dialog sind die der Briefliste. In der Briefliste steht die Zeile mit derselben Zahl, die dort zur Liste selbst führt, statt einen Auszug über ihr zu öffnen (seit `7e04269`). Eine Figur, die eine Auswahl setzt und ihre Briefe zeigen will, ruft `revealLetters()` auf, das den Auszug öffnet. Eigene Knöpfe, die Briefe einer Figur zeigen, hat keine Ansicht mehr.

Über oder unter jeder Figur mit Sprachfarben steht dieselbe Sprachlegende (Regel 2), die `explore.js` jeder Ansicht als `renderViewLanguageKey()` reicht. Ihre Marken zählen die Briefe unter allen Filtern außer der Sprache, damit eine abgewählte Sprache ihren Anteil behält und wieder wählbar ist. Wo eine Figur Farben außerhalb der Sprachen nutzt, nennt die Legende sie an ihrem Ende, etwa „Thema“ oder „Nur erwähnte Person“. Kalender und Chronik haben keine Sprachlegende. Ohne Sprachdaten bleibt sie leer.

### Startseite

Der öffentliche Einstieg ist die Übersicht des Hugo Schuchardt Archivs in `explore.html`. `index.html`, `start.html` und `atlas.html` ohne Angaben leiten dorthin. Die klassische Startseite mit Jahresprofilen, Beispielbrief und Figur ist seit dem 24. Dezember 2026 entfernt.

Eigene Daten öffnet „Eigene Briefdaten öffnen“ im Kopf des Explorers, auf schmalen Fenstern steht dort „Öffnen“. Der Dialog „Briefdaten öffnen“ enthält einen Satz zum Format CMIF, die Dateiauswahl und ein Adressfeld. Fortschritt und Fehlergrund stehen im selben Dialog. Dateien lassen sich an jeder Stelle der Seite ablegen. Gebaut, von keinem unabhängigen Leser gelesen, vom Operator nicht gesehen.

Die Wortmarke im Kopf führt in beiden Arbeitsbereichen zum Einstieg. Namen von Beständen und die jeweils verfügbaren Ansichten stehen im Arbeitskopf. Der Fuß verbindet Auswahl, Belegzugang und Export mit dem Projektlink. Auf schmalen Arbeitsflächen führt „Über“ direkt zur Projektseite mit Quellen, Lizenzen und Quellcode.

`composeFigure()` setzt die Figur nach festen Regeln zusammen:

1. Eine Angabe zählt als vorhanden, sobald ein Brief sie enthält.
2. Korrespondenten erscheinen als Korrespondenzkreis, Datierungen als Zeitfigur, mit einer Marke je Brief, solange die Briefe im Browser liegen und wenige genug sind (bis 300), sonst als gestapeltes Profil.
3. Orte erscheinen als Karte, solange einige Koordinaten haben, sonst als Rangfolge ihrer Namen.
4. Die Sprache färbt die Zeitfigur und ihre Legende und erhält neben einer Zeitfigur keine eigene Figur.
5. Der Link zur Edition steht im Brief und erhält keine Figur.
6. Eine Angabe, die der Bestand nicht enthält, erhält keinen Platz. Die Briefsätze zeichnen, wo vorhanden, Poststempel über die Jahre, Einträge je Brief und den Anteil jedes weiteren Merkmals.

Die Reihenfolge folgt dem Datenmodell, Kern des CMIF, Erweiterungen im CMIF und TEI-Briefsätze, die Namen dieser Teile stehen aber nicht auf der Seite. Sie erscheinen in der Textalternative und als Hinweis an den Blättern des Briefs. Der Satz darüber, was dem Bestand fehlt, steht nur in der Textalternative. Der Beispielbrief steht links als Blätter eines Umschlags, eines je Teil. Jede seiner Zeilen und die Marke dieser Zeile in einer Figur zeigen dieselbe Nummer in der Auswahlfarbe, und das Zeigen auf eines hebt beide hervor. Ein Klick auf eine Marke macht einen ihrer Briefe zum Beispiel, beim Archiv nur auf umrandete Marken, deren Brief unter den vorbereiteten Beispielen liegt. „anderer Brief“ geht zum nächsten Beispiel, die Adresse hält Bestand und Brief fest. Jeder Titel einer Figur öffnet ihre Darstellung im Explorer.

Der Operator hat die Startseite als Figur zweimal gesehen. Zur ersten Fassung sagte er, das seien schon die echten Visualisierungen, zur aus dem Bestand zusammengesetzten Fassung mit dem Tutorial als Wahl „Das finde ich ehrlich gesagt jetzt schon sehr gut“ und gab Aufträge ([Rückmeldungen](#rückmeldungen-des-operators)). Diese Aufträge sind in `d38b4c8` gebaut: Archiv als Vorgabe, Tutorial und Bandnamen entfernt, Bestände und eigene Daten in einem Element, Kopf und Fuß. Den gebauten Stand hat er nicht gesehen. Kopf, Fuß, den Satz über der Figur, das Element der Bestände und die Textalternative hat die kuratierende Session am 2026-11-15 im Browser mit dieser Beschreibung verglichen.

### Startansicht des Explorers

Die Startansicht, Reiter „Übersicht“, ist ein Dashboard kleiner echter Darstellungen. Jede kleine Darstellung setzt ihren Filter für alle Ansichten, zeigt die Briefe aller Filter außer ihres eigenen, hält den ganzen Bestand blass dahinter und markiert das Gewählte rostrot. Ihr Titel öffnet die Darstellung in voller Größe. Die Figuren nehmen die ganze Breite ein, Bedienungssätze gibt es nicht. Über den Teilen stehen vier gleich gebaute Titel mit Zahl, beim ersten (Briefe) daneben der Name des Bestands, der Herausgeber, Lizenz und Datenlage öffnet. Die untere Zeile öffnet die Briefe der Auswahl und erscheint deshalb erst mit einem Filter.

- Zeit über die volle Breite: die Briefe je Jahr, gestapelt nach Sprache, der Bestand blass dahinter. Ziehen setzt den Zeitraum, ein gesetzter Zeitraum hat Griffe an beiden Enden, unter jedem Griff steht auf breiten Fenstern sein Jahr als Eingabefeld, ein Klick wählt ein Jahr, Pfeiltasten gehen durch die Jahre.
- Darunter die Sprachlegende (`renderLanguageKey()`), die Namen der Sprachen mit Farbfeld und Anteil an der Auswahl, zugleich Erklärung der Farben und Sprachfilter. Ein Anteil unter einem Prozent heißt „< 1 %“. Eine Sprache ohne Brief in der Auswahl entfällt. Die übrigen Sprachen sind eine Marke, die ihre Liste neben der Marke öffnet. Der Anteilsbalken steht nur noch in den Ansichten Briefe, Personen, Orte und Zeit.
- Personen und Themen stehen untereinander in einer Spalte rechts der Karte und haben dieselbe Zeile aus Name, Briefen je Jahr und Zahl. Über den Spalten steht einmal „Briefe je Jahr“ zwischen erstem und letztem Jahr und „gesamt“. Jede der beiden Listen hat ihre eigene Höhenskala.
- Personen: die zehn Personen mit den meisten Briefen der Auswahl, auf niedrigen Fenstern so viele, wie Platz haben. Hat die zentrale Person mindestens doppelt so viele Briefe wie jede andere, steht sie zuoberst mit „in allen Briefen“ ohne Jahresprofil, weil ihr Profil alle anderen flach drückte. Der Kreis steht in der Ansicht Netzwerk.
- Orte: die Absendeorte auf Länderumrissen, neben der Spalte mit Personen und Themen über die ganze übrige Breite, unter 1024 Pixeln darüber. Ist die Fläche breiter als der Rahmen der Orte, liegt der Überschuss auf der Seite mit mehr Orten. Gezeigt sind der Bestand als blasse Ringe, die Auswahl als gefüllte Kreise auf derselben Skala. Die vier Orte mit den meisten Briefen der Auswahl sind mit Namen beschriftet, soweit die Namen einander nicht verdecken. Stehen weniger als die Hälfte der Briefe mit bekanntem Ort auf der Karte, erscheinen die häufigsten Orte als Rangfolge.
- Themen: die fünf häufigsten Themen der Auswahl. Schlagwörter, die nur eine Sprache nennen, fehlen hier, außer sie sind gewählt oder der Bestand hat keine anderen. Das Infozeichen sagt es mit einem Beispiel, beim Archiv „Baskisch“, die Ansicht Themen zeigt alle.
- Überlieferung: der Anteil jedes Merkmals der Briefsätze als dünner Balken, nur wo der Bestand mindestens zwei Merkmale enthält.

Farbe bedeutet auch hier die Sprache, sie steht aber nur in der Zeit. Personen, Orte und Themen sind ein neutraler Ton. Die Namen stehen in der Linkfarbe, weil sich die Zeilen wählen lassen, und unterstreichen sich erst beim Zeigen und im Fokus. Dasselbe gilt für die Liste neben dem Netzwerk, deren Briefzahl zusätzlich einen Pfeil hat. Wer dort selbst keine Briefe im Bestand hat, lässt sich nicht ins Zentrum rücken. Neben diesen Namen steht „ohne Briefe“, weil sich Linkfarbe und Textfarbe allein zu wenig unterscheiden. Ist genau eine Sprache gewählt, erhält ihre Auswahl in allen Teilen deren Farbe.

Die Zahlen von Personen, Orten und Themen stehen als Überschriften in der Form „143 von 774 Absendeorten“ (`countOf()`), die Zahl der Briefe in der Auswahlzeile.

Die gegenseitige Verknüpfung der kleinen Darstellungen bleibt Entwurfsreferenz. Das lässt sich an der [klassischen Übersicht](../docs/explore.html?json=data/hsa-letters.json&view=overview) und ihrer [Implementierung](../docs/js/views/overview-view.js) nachvollziehen. Ob eine künftige Oberfläche diese Rückkopplung nebeneinander oder mit einer Hauptfigur und einem kompakten Jahresprofil anbietet, bleibt eine Entwurfsfrage.

Der Operator hat diese Ansicht im Stand von `b189cb5` am Hugo Schuchardt Archiv bei rund 1840 Pixel Breite gesehen und gutgeheißen („Ja, das finde ich gut.“). Schmale Schiene, Legende als Sprachbalken, Farbe nach Sprache in Kreis, Karte und Themen und die Zahlen als Überschriften sollten nur auf sein Wort entfallen. Die schmale Schiene ist seit 2026-11-29 (`0aa1ab2`) durch die beschriftete Filterseitenleiste ersetzt, ein Wort von ihm dazu ist nicht festgehalten. Hinzugekommen ist die Hinweiszeile zum Auswählen, entfallen der graue Ring der Erwähnten im kleinen Kreis. Sprachbalken, Kreis und Farbe in Karte und Themen sind am 23. Dezember 2026 auf sein Wort zur Fülle der Ansicht entfallen ([Rückmeldung](#2026-12-23-übersicht-zu-voll)). Den vereinfachten Stand hat er nicht gesehen.

Enthält der Bestand bei mindestens der Hälfte der Briefpartner der zentralen Person nur eine Richtung, steht das im Infozeichen neben der Zahl der Personen (`oneSidedNote()`, Regel 9), damit niemand die fehlende Seite als Schweigen liest.

### Briefe

Der Briefdialog beginnt mit dem Briefwechsel, zu dem der Brief gehört, dem vorigen und dem nächsten Brief mit Datum und Richtung und dem Weg zu allen Briefen zwischen beiden. Die Folge läuft vorwärts in der Zeit und liest den ganzen Bestand, auch wenn ein Filter gesetzt ist. Der Fokus bleibt beim Weiterblättern auf dem Schritt. Ein Brief ohne Jahr hat keine Nachbarn, der Dialog sagt das.

Wenn ein numerisch ausgeschriebener Tag vom vollständigen ISO-Datum abweicht, nennen Briefliste und Korb den Datumswortlaut. Die Liste reserviert dafür die Anmerkungsspalte. Der Briefdialog zeigt zusätzlich die getrennten Angaben zum Empfang. Die Darstellung lässt die historische Datierung offen.

Bei einem einzelnen gefilterten Jahr öffnet der Briefkalender direkt. Die Beschriftung über den Tageszellen nennt für die aktuelle Auswahl den Jahresbestand und die Zahl der Briefe mit genauem Tag. Er ordnet taggenau datierte Briefe den Kalendertagen zu. Die Zahl einer Zelle zählt die Briefe, zwei Marken zeigen Eingang und Ausgang bei der Bezugsperson. Eine Wahl öffnet die Briefbelege. Briefe ohne zuweisbaren Tag bleiben gesondert erreichbar.

Die Zahl der Briefe nennt die untere Zeile. Über der Liste stehen nur die Treffer einer Suche („x von y Briefen enthalten den Suchbegriff“) und, wo die Zeilen von einer Person aus erzählt werden, der Satz „Mit [Person]: „von“ nennt den Absender, „an“ den Empfänger“. Darüber stehen Suche und Sortierung nach Datum (neueste oder älteste zuerst), Person und Ort, unter dem Jahresprofil die Sprachlegende.

- Zeilen relativ zur zentralen Person: Das ist die Person des Personenfilters, sonst die Person, die an mindestens der Hälfte aller Briefe beteiligt ist. Eine Zeile nennt dann nur die Gegenseite mit „von“ oder „an“. Ohne zentrale Person steht Absender, Pfeil und Empfänger.
- Spalten, die über die Zeilen fluchten: Stern zum Korb, Datum, die Personen als Knopf zum Dialog, Ort, die Sprache als Farbfeld mit ihrem Namen, dann die Angaben der Quelle (auch an, weitergeleitet an, ergänztes Datum, weitere Absendeorte, Poststempel, Anschrift oder Anschriften, Signatur, Zahl der Einträge, „Gleiche Signatur wie Brief vom …“).
- Gruppen: Eine Datumsordnung gruppiert nach Jahr, ein Jahr mit mehr als sechzig Briefen nach Monat, am Ende je eine Gruppe für jeden Grund, aus dem ein Brief nicht auf der Zeitachse steht. Eine Namensordnung gruppiert nach Anfangsbuchstaben. Die Bezeichnung der Gruppe steht in einer Randspalte und bleibt beim Scrollen sichtbar.
- Jahresprofil als Navigation: Über der Liste zeigt eine schmale Figur die Auswahl je Jahr nach Sprache, leere Jahre eingeschlossen, und eine Spalte für die Briefe ohne Jahr, in einer Namensordnung je Anfangsbuchstabe. Eine Spalte springt zu ihren Briefen, die sichtbaren Gruppen sind in der Figur markiert.
- Zeilen beim Scrollen: Jede Gruppe steht zuerst als leere Strecke ihrer geschätzten Höhe, ihre Zeilen werden geschrieben, wenn die Strecke in die Nähe des sichtbaren Teils kommt. So öffnet das ganze Archiv ohne zehntausend Zeilen, Bildlaufleiste und Sprung erreichen jeden Brief.

Erschlossenes steht in eckigen Klammern mit einer Legendenzeile darüber. Der Dialog zeigt alles, was die Quelle zu dem Brief verzeichnet, auch was die Zeile schon sagt (Entscheidung des Operators vom 2026-11-14), mit Link zur Quelle und Weg zu correspSearch. Seit `65ea4b8` nennt er das ergänzte Datum neben dem gelesenen, weitere Absendeorte, jede Anschrift auf eigener Zeile und unter „Unter derselben Signatur“ die Briefe, die die Quelle unter derselben Signatur mit anderem Datum führt, jeder an Ort und Stelle zu öffnen. Gebaut in `c6185bc` und den folgenden Commits, vom Operator nicht gesehen.

Im Briefbeleg stehen Versand, Übermittlung und Empfang zusammen. Die Reihenfolge ordnet die Rollen und behauptet keine gesicherte Chronologie. Vermutungen stehen bei der jeweiligen Angabe. Briefnummer, Signatur und Editionslink bleiben sichtbar, soweit vorhanden. „Quellen und Lizenz“ öffnet die längeren Herkunftsangaben und die weiteren Verweise.

Atlas, klassischer Explorer und HSA-Demo verwenden im geöffneten Briefbeleg dieselben Angaben zu Versanddatum, Absendeort und dokumentierten Empfangsorten. Hinweise auf die Datierungsgenauigkeit und auf editorischen Zweifel stehen direkt am Datum. Der Editionslink folgt auf die Ortsangaben. Bibliografische Angabe, Datenanbieter, Datei sowie die Herkunft der Kartenkoordinaten stehen darunter, wenn sie bekannt sind. Die Metadatenquelle und ein ausgewiesener TEI-Volltext haben eigene Links. Fehlt ein Editionslink, steht das an seiner Stelle.

### Personen und der Korrespondenzkreis

Der Einstieg zeigt den ganzen Kreis. Beim Vergrößern und Verschieben werden zusätzliche Namen lesbar. In der Figur nennen der Rand „1 Brief“, die inneren Ringe ihre Zahl und die erste Jahresmarke, die das Jahr des frühesten ersten Briefs nennt, mit „erster Brief“ die beiden Skalen, der Name der Mitte steht am roten Punkt. Farbe, Größe und Außenring erklärt das i-Zeichen. Vergrößern, Verkleinern und Einpassen sind Symbole in der Ecke der Figur.

Das Netzwerk öffnet als Korrespondenzkreis um eine Person, um die gewählte Person oder ohne Wahl um die Person mit den meisten Korrespondenten. Jeder Korrespondent steht in einem Abstand zur Mitte nach der Zahl der Briefe und in einem Winkel nach seinem ersten datierten Brief, Jahresmarken am Rand machen den Winkel lesbar. Jeder Punkt hat die Farbe der häufigsten Sprache seiner Briefe mit der Mitte, Organisationen ebenso, von Personen nur durch die quadratische Form unterschieden. Linien verbinden nur Korrespondenten, die einander schreiben, ihre Breite folgt der Zahl der Briefe. Die breitere Linie liegt oben und hat eine breitere unsichtbare Trefferfläche, damit ein Klick auf sie nicht die schmale daneben trifft (`chordPaintOrder()`, `chordHitWidth()`, seit `7e04269`). Alle Bedienelemente stehen in einer Zeile: die Auswahl des Umfangs mit „Briefpartner“, „Mit Erwähnten“ und „Gesamtnetz“, die ersten beiden mit ihrer Zahl, „Sprachen“ für die Sprachlegende mit ihren Filtern, das i-Zeichen und auf breiten Fenstern rechts die Personensuche über der Liste. Namen erhalten außer der Mitte nur Personen aus der Spitze der Liste, soweit Platz ist. In der Stufe „Mit Erwähnten“ stehen die Personen, die in den Briefen genannt werden, ohne Korrespondenten der Mitte zu sein, auf einem äußeren Ring in Tinte, hohl, wer im Bestand nie einen Brief schreibt. Die Legende nennt diese Farbe als „Nur erwähnte Person“, solange der Ring steht. Im ganzen Netzwerk färbt die Figur nach Art oder Jahr mit eigener Legende, die Sprachlegende ist dort nur Filter. Ein Klick auf einen Korrespondenten rückt ihn in die Mitte und wählt alle seine Briefe. Die Briefe zwischen ihm und der bisherigen Mitte öffnet die Zahl in der Liste.

Der Operator bezweifelt die Form des Kreises ([Rückmeldungen](#rückmeldungen-des-operators)). Was sich bei Briefdaten als Netz in Beziehung setzen lässt, hat ein recherchierender Agent in [network-figures.md](network-figures.md) zusammengetragen. Fünf Fragen dort warten auf den Operator. Die koordinierende Session hat sie am 23. Dezember 2026 bis Ende Januar 2027 zurückgestellt, der Kreis bleibt bis dahin.

Entschieden von der bauenden Session, vom Operator nicht bestätigt: Nicht alle Punkte haben einen Namen, damit alle Korrespondenten im Bild stehen. Eine Liste neben dem Kreis, auf schmalen Fenstern darunter, führt alle mit Namen.

Die Liste der Personen führt zuerst alle mit eigenen Briefen, danach die nur Erwähnten mit der Zahl der Briefe, die sie nennen. Der Titel zählt beide getrennt, ein Auswahlfeld grenzt ein. Nur Erwähnte haben keinen Stern, weil der Korb Personen aus den Korrespondenten auflöst. Die Zeilen der Korrespondenten bestehen aus einem Farbfeld der häufigsten Sprache, Name, Zahl, Stern und Knopf zu den Details, „Körperschaft“ und „ohne Normdatensatz“ als Wort, die Sprachlegende darüber. Der Personen-Dialog zeigt zuerst, was der Datensatz sagt, Wikidata nur auf Klick. Unter einem Filter führt sie auch Personen, die nur in dieser Auswahl bloß genannt sind und sonst selbst schrieben („nur erwähnt, in 16 Briefen dieser Auswahl“). Bei gewähltem Thema nennt jede Zeile die Briefe zum Thema neben allen Briefen der Person und den Anteil an den Briefen mit Themenangabe. Briefe ohne Themenangabe zählen im Nenner nicht mit, weil sie über den Gegenstand nichts aussagen. Dieselben zwei Zahlen stehen in der Themenansicht neben den Korrespondenten eines gewählten Themas („Webster, Wentworth 55 von 55“). Die Darstellung „Erwähnungen“ ist ein Sankey-Fluss von Absendern über die gewählte Person zu den Erwähnten. Ohne Wahl zeigt sie die am häufigsten genannte Person der Auswahl und sagt das. Die Zahl neben dem Suchfeld zählt die Briefe der Auswahl, die die Person nennen, und öffnet sie, ebenso der Balken der Person. Wie viele Personen eine Spalte weglässt, steht an der Spalte. Ihr Suchfeld steht in einer Zeile über der Figur, Flüsse und Seitenknoten stehen in der Farbe der häufigsten Sprache ihrer Briefe, die gewählte Person in der Auswahlfarbe.

#### Eine Person auf der Zeitachse

Ein Klick auf einen Namen der Liste öffnet die Person als Profil in derselben Ansicht (`person-profile.js`). Die Ansicht beantwortet eine Frage: Wann schrieb diese Person, wann wurde ihr geschrieben, und wann sprachen andere über sie?

- Drei Reihen teilen eine Zeitachse, oben andere Briefe, die die Person nennen, darunter die Briefe von ihr über der Achse und die Briefe an sie unter der Achse. Bei einer nur erwähnten Person bleibt die Reihe der Nennungen, ein Satz ersetzt die beiden anderen, und die Auswahl aller Ansichten sind die Briefe, die sie nennen („Erwähnung von …“ im Arbeitskopf). Am Fuß stehen blass die Briefe unter allen Filtern außer der Person, ohne weitere Filter also der ganze Bestand, weil mehr Nennungen in einem Jahr auch nur mehr Briefe in diesem Jahr bedeuten können.
- Die Richtung steht in der Lage, die Farbe bleibt die Sprache, Nennungen stehen in Tinte. Alle Reihen haben denselben Maßstab, ein Kästchen ist ein Brief, solange die Fläche das erlaubt, sonst zeigt die Höhe die Zahl.
- Bei gewähltem Zeitraum ist dieser die Achse, auch wo niemand schrieb.
- Eine Aussage über das Fehlen stützt sich immer auf den ganzen Bestand oder nennt die Auswahl als Grenze.
- Eine Seite ohne Briefe wird als Satz genannt („Keine Briefe an Meringer in diesem Bestand“). Die Ansicht nennt keinen Grund, weil der Bestand ihn nicht kennt.
- Bestände ohne Erwähnungen zeigen nur den Briefwechsel (Regel 9). Eine Person, die an jedem Brief beteiligt ist, hat keine Reihe der Nennungen, darunter steht die Liste ihrer Korrespondenten.
- Eine Nennung kann im Brief stehen oder nur im Kommentar der Edition, die Daten unterscheiden das nicht. Leo Spitzer, geboren 1887, ist bei einem Brief von 1874 genannt.
- Fehlt eine Seite des Briefwechsels, sagt ein Satz unter der Figur, dass daraus nicht folgt, dass es keine Briefe gab. Er steht nur, wenn der ganze Bestand die Seite nicht enthält, nie wegen eines Sprach- oder Themenfilters. Prüfer suchten diesen Hinweis genau dort. Die Überschrift der Nennungen nennt, wie viele davon von der zentralen Person des Bestands stammen („97 andere Briefe nennen Meringer, 22 davon von Schuchardt“).
- Unter der Figur stehen Befunde als Sätze mit anklickbaren Stellen: alle Briefe, die die Person nennen, die früheste datierte Nennung, wer sie nennt, und bei mindestens einem Jahr Abstand die längste Pause des Briefwechsels mit beiden Daten und Dauer. Der Satz zur Pause sagt, dass der Bestand Schweigen und Verlust nicht unterscheidet. Ein nur auf Monat oder Jahr datierter Brief füllt seinen ganzen Zeitraum, die Pause wird also nie länger angegeben, als die Daten erlauben (`longestPause()`). Seine Seite nennt nur Monat oder Jahr, die Dauer heißt dann „mindestens“. Berechnet wird die Pause aus allen Briefen des Briefwechsels, allein ein Zeitraum grenzt sie ein. Die häufigsten Themen zählen nur Briefe mit Themenangabe.
- Jede Marke öffnet ihre Briefe in der Briefleiste, mit Zeiger, Eingabetaste und Pfeiltasten. Zurück führt zur Liste.
- Die Legende führt hier nur Sprachen, in denen die Person Briefe hat, wie die Sprachliste der Seitenleiste.

#### Personen vergleichen

In der Liste lassen sich bis zu drei Personen für den Vergleich wählen. Über den Säulen stehen die beiden Jahre des Zeitraums und daneben je Briefwechsel die Summe mit der Schreibrichtung. Die beiden Jahre sind der Zeitraum der Seite, also derselbe wie in der Filterleiste. Bei wenigen Jahren steht über jeder Säule ihre Zahl, auch die Null. Wechselt das Vergleichsjahr, schließt sich eine geöffnete Briefliste, weil sie sonst unter den Zahlen eines anderen Jahres stünde. Beides folgt aus dem [Benchmark](testing.md#benchmark-mit-forschungsaufgaben), in dem Prüfer die Jahre einzeln zusammensuchten.

### Orte: Karte, Nach Jahren und Liste

In einem Bestand mit Empfangsorten steht im Kopf aller drei Darstellungen dieselbe Wahl „abgesandt“ oder „empfangen“, vorgegeben ist abgesandt. Sie steht in der Adresse (`placeRole`), bleibt beim Wechsel der Darstellung und ist ein Schritt im Verlauf. Überschrift, Zählung, Klick auf einen Ort und Ortsliste folgen ihr. Ein Klick setzt unter „empfangen“ den Filter `receiving`, der neben dem Filter für den Absendeort bestehen kann. Die Auswahlzeile nennt dann „abgesandt in“ und „empfangen in“. Ohne Empfangsorte gibt es die Wahl nicht. Stand: gebaut, vom Operator nicht gesehen.

Die Karte zeigt die Absendeorte oder, wo der Bestand sie nennt, die Empfangsorte auf der hellen Grundkarte von OpenFreeMap, umgefärbt in die Papiertöne. Karte, Stil und Kacheln der Grundkarte entstehen erst, wenn die Kartenansicht zum ersten Mal erscheint (`resizeMap()`, ADR-006, seit `7e04269`), keine andere Ansicht fragt sie an. Kreisgröße und Zahl folgen den Briefen, auch in Clustern. Ein Ort hat die Farbe seiner häufigsten Sprache, ein Cluster die Farbe der Sprache mit den meisten Briefen seiner Orte (`placeCategoryCounts()`), im einheitlichen Modus beide die Datenfarbe. Die Farben erklärt die Sprachlegende über der Karte, eine eigene Sprachliste hat die Karte nicht mehr, nur einen Satz zu Kreisgröße und Zusammenfassung. Der Titel zählt in der Form von Regel 7 („x von y Absendeorten auf der Karte“). Daneben steht, wie viele Briefe fehlen, getrennt nach Briefen ohne bekannten Ort und Briefen an Orten ohne Koordinaten. Der Hinweis öffnet diese Briefe.

Die Karte öffnet mit einem Ausschnitt, den die Orte mit dem Großteil der Briefe bestimmen (`mapExtent()`). Ein einzelner entfernter Ort mit geringem Anteil der Briefe zählt nicht mit, wenn der Ausschnitt ohne ihn weniger als halb so groß ist. „Alle Orte zeigen“ in der Ecke der Karte holt auch diese Orte ins Bild. Ein Filter verschiebt den Ausschnitt nicht, der Wechsel zwischen abgesandt und empfangen setzt ihn neu. In einem Bestand ohne Sprachangaben fehlen der Satz zur Farbe und die Farbwahl. Ist die Grundkarte nicht erreichbar, stehen die Orte auf einfarbiger Fläche. Die Marker sind nicht einzeln fokussierbar, der Tastaturweg ist die Ortsliste.

„Nach Jahren“ (`view=place-years`) ersetzt seit dem 24. Dezember 2026 die Raum-Zeit-Ansicht. Jeder Ort ist eine Zeile, jedes Jahr ein Feld auf einer gemeinsamen Achse, die Orte mit den meisten Briefen stehen oben. Fünf feste Stufen der Datenfarbe zeigen die Briefe je Jahr, sie bedeuten in jedem Bestand und unter jedem Filter dieselbe Zahl. Die Sprache zeigt die Ansicht nicht, dafür steht der Sprachfilter. Rechts von den Jahren stehen die Briefe ohne Jahr, die mit einer Datierung über mehrere Jahre („mehrjährig“) und die Summe. Jahre und beide Spalten ergeben je Ort diese Summe. Neben der Überschrift steht die Zahl der Briefe ohne bekannten Ort als Link zu ihnen. Ein Brief mit mehreren Empfangsorten zählt an jedem davon, das sagt ein Satz über der Figur.

Ein Klick auf den Ort zeigt dessen Briefe, ein Klick auf ein Feld die eines Jahres, derselbe Klick oder Escape gibt die Wahl frei. Die gewählte Zeile führt weiter in die Ortsliste und zu den Briefen ohne Jahr. Die übrigen Orte bleiben verblasst stehen (Regel 6). Verweise stehen nur in der gewählten Zeile, weil Verweise in jeder Zeile die Namen überdeckten.

Entschieden von der bauenden Session, vom Operator nicht gesehen: Die Darstellung ist eine eigene unter Orte und keine Form der Liste, weil die Liste die halbe Breite an das Ortsdetail abgibt und der Operator eine große Figur wollte. Sie braucht keine Koordinaten. Bei einem Bestand aus einem einzigen Jahr fehlt sie, weil jede Zeile nur ein Feld hätte, und ihre Adresse führt in die Ortsliste. Adressen mit `view=spacetime` führen mit ihren Filtern hierher. Weggefallen sind mit der alten Figur die drehbare Grundfläche mit Länderumrissen, die drei Blickrichtungen, Zoom und die Farbe der häufigsten Sprache je Jahr.

Die Ortsliste zählt in jeder Zeile Briefe, Absender und Jahre aus derselben Auswahl (seit `65ea4b8`), nennt die Orte ohne Koordinaten in der Form „x von y Orten“ und hat ihre Tabelle unter demselben ruhigen Link wie jede Ansicht (Regel 4). Hat ein Bestand Empfangsorte, nennt die Zeile zusätzlich die Zahl der anderen Seite. Zwei Orte gleichen Namens unterscheidet ihre GeoNames-Nummer oder der Zusatz „ohne Kennung“ (`placeHints()`), ebenso in „Nach Jahren“, im Popup der Karte und in der Auswahlzeile.

### Zeit

„Datierung auf den Tag genau“ filtert nach der Auflösung des Datums. Ein als unsicher gekennzeichneter Tag bleibt in der Auswahl. Der Balken für Briefe außerhalb der Jahresachse ersetzt ein gewähltes Jahr und erhält die übrigen Filter.

Zeit bietet Jahre, Kalender und Chronik als benachbarte Schalter. In der Jahresansicht zeigt die obere Grafik die Verteilung je Jahr. Die untere nennt die Einheit der Schreibrichtung. Für ein Quartal fehlen unter Umständen hinreichend genaue Angaben. Die Jahresauswahl bleibt beim Wechsel erhalten.

Auf schmalen Fenstern steht zwischen Jahresprofil und Detailfigur ein Aufklapper „Sprachen und Datierung“. Er enthält dieselbe Sprachwahl und Datierungslegende wie die offene Desktopansicht. Das Jahresprofil bleibt direkt bedienbar, eine senkrechte Geste darüber scrollt die Ansicht. Ein einzelner aktiver Filter lässt sich an seiner Marke entfernen. Bei mehreren Filtern bleibt zusätzlich „Filter aufheben“ erreichbar.

- Oben die Briefe je Jahr der Auswahl als Profil, gestapelt nach Sprache, dahinter auf derselben Skala der ganze Bestand je Jahr blass (`PALE_TOKEN`, Regel 6, seit `7e04269`). Ein kleiner Ausschnitt des Bestands wird damit flach, diese Folge liegt dem Operator als Frage vor. Das Profil zeichnet die Auswahl unter allen Filtern außer dem Zeitraum, Jahre außerhalb eines gewählten Zeitraums verblassen in `OUTSIDE_OPACITY`. Die Sprachlegende zwischen Profil und unterer Figur erklärt die Farben beider Figuren, eine Zeile darunter nur Schraffur und Ring der Unsicherheit. Ziehen oder Pfeiltasten wählen einen Zeitraum, und dieser Zeitraum ist der Zeitraum der Seitenleiste, also derselbe für Jahresfelder, Filtermarken, Adresse und alle Ansichten.
- Rechts davon ein Balken für die Briefe ohne Jahr, der sie auswählt, und der Balken „Spanne“ für Zeiträume über mehrere Jahre, der nicht filtert (Entscheidung E5). Eine Schraffur zeigt den Anteil unscharf oder erschlossen datierter Briefe eines Jahrs.
- Darunter der gewählte Zeitraum in der feinsten Auflösung, die für seine Länge lesbar bleibt: in Monaten, Quartalen, Halbjahren oder Jahren gezählt, wenn er viele Briefe enthält, als einzelne Briefe auf einer echten Zeitachse, wenn er wenige enthält, sodass eine Lücke zwischen zwei Briefen ein Abstand ist. Ein Zeitraum von einem Jahr zeigt immer die einzelnen Briefe. Mit einer zentralen Person stehen ihre Briefe über der Achse und die Briefe an sie darunter, der Wechsel liest sich als Dialog.

Der Kalender (`view=activity`, seit dem 13. Dezember 2026) zeigt ein Kalenderjahr oder alle Jahre als Tageszellen, darunter die Verteilung auf Wochentage, und nennt den Tag mit den meisten Briefen des gewählten Jahres. Jede Zelle nennt ihren Tag, außer auf dem Telefon, wo die Zahl zu klein würde. Eine Zelle öffnet ihre Briefe, die unterste Zeile unter jeder Spalte die der ganzen Woche. Die geöffnete Liste führt vom Tag zur Woche und teilt nach Schreibrichtung der zentralen Person. Die Tageszahlen erhöhen die Textelemente des ersten Bildschirms über die Grenze der Dichtemessung, sie sind Teil der Figur (Entscheidung der bauenden Session, nicht bestätigt). Briefe ohne genauen Tag und ohne eindeutiges Jahr stehen in eigenen Gruppen.

Die Chronik (`view=chronik`) führt die Briefe der Auswahl nach Jahren als Karten, Kompaktliste oder zweispaltigen Verlauf, mit der Stelle jedes Briefs im Briefwechsel. Lebensdaten erscheinen nur, wo sie nach ausdrücklicher Abfrage bei Wikidata belegt sind, eine geschätzte Lebensdauer setzt das Werkzeug nicht ein.

Seit `7e04269` hat die Ansicht keinen eigenen Knopf „Briefe zeigen“ mehr, die Briefe öffnet die Zahl am unteren Rand. Die beiden Tabellen heißen „Briefe je Jahr als Tabelle“ und „Die Briefe des Zeitraums als Tabelle“. Mit Umschalt und Pfeiltasten erweitert die Tastatur den Zeitraum ohne den Regler.

### Themen

Die Themenansicht hat zwei Figuren derselben Themen, zwischen denen ein Schalter „Raster“ und „Anteile“ im Kopf der Ansicht wechselt (`topics-view.js`).

- Raster, die Vorgabe: eine Zeile je Thema, eine Zelle je Jahr. Die Tönung zeigt die Zahl der Briefe auf einer festen Skala in vier Stufen (1, 2 bis 3, 4 bis 9, ab 10 Briefen), die für jede Figur und jeden Filter gilt. Ein Balken am Ende der Zeile zählt alle Briefe des Themas. Die Zeilen, die auf den Bildschirm passen, sind die häufigsten Themen, geordnet nach ihrem Höhepunkt, nach Umfang oder nach erstem Auftreten. Scrollen führt zum nächsten Block, die Suche erreicht jedes Thema.
- Anteile: eine Treemap, in der jedes Thema eine Fläche nach seinen Briefen ist, gruppiert nach der Art des Themas, die die Daten angeben. Auch seltene Themen behalten ihre eigene Fläche. Gruppe und Suche vergrößern die passenden Themen. Die vollständigen Namen sind über Fokus und Tabelle erreichbar. Der Verlauf eines gewählten Themas steht unter der Karte als seine Zeile des Rasters.

In den beiden zeitlichen Ordnungen folgen die Themen, die Sprachen sind, den übrigen als eigene Gruppe unter einer Linie in Tinte, in derselben Ordnung (seit `7e04269`, Kriterium von US-44). Nach Umfang stehen seit dem 22. Dezember 2026 alle Themen in einer Rangfolge, weil ein Prüfer das häufige Baskische oben vermisste. Die Gruppe steht in den zeitlichen Ordnungen unten, weil ein Archiv Hunderte von Dialekten nennen kann, die jedes andere Thema vom ersten Bildschirm drängten. Einen sichtbaren Gruppennamen gibt es nicht, der zugängliche Name jeder Zeile nennt „(Sprache)“. Ein Thema zu wählen setzt den Themenfilter. Ein Streifen unter der Figur nennt dann Korrespondenten, Orte und benachbarte Themen der Wahl, jede ein eigener Filter. Bei Korrespondenten steht der Anteil an ihren Briefen mit Themenangabe, weil ein Brief ohne Themenangabe nichts über seinen Gegenstand sagt. Ein genau benanntes Thema steht bei der Suche zuoberst. Das Raster liegt auf einer Zeichenfläche, die Namen sind HTML-Optionen darüber, Pfeiltasten wechseln, Enter wählt, Escape gibt frei. Alle Themen stehen in Raster und Treemap in der Themenfarbe `--color-role-topic`, Rostrot nur das gewählte (Regel 5). Bis zum 23. Dezember 2026 hatten Themen mit dem Namen einer Sprache deren Farbe, und die Sprachlegende stand über der Figur. Beides ist entfallen, weil die Farbe dort nichts über die Sprache der Briefe sagt. Nach Sprache filtert hier das Menü „Filter“. Die Werte stehen auch als Tabelle unter der Figur.

Der Operator hat zwei kleine Fassungen am selben gefilterten Bestand verglichen (`beeff53`) und gewählt: „Raster als Hauptfigur, Treemap als Anteile daneben“. Der Verlauf als Kammlinie, die vorige Themenansicht aus `34fedd9`, ist auf diese Wahl hin entfallen. Gebaut in `7cbe3c3`, den Endstand hat er nicht gesehen. Gebaut ist die Treemap als zweite Figur hinter dem Schalter, nicht gleichzeitig neben dem Raster. Ob das seinem „daneben“ entspricht, ist offen.

### Bestandsfindung und zusätzliche Atlas-Ansichten

„Schönbach in zwei Editionen“ öffnet den Bestandsvergleich mit einer Zeile je Edition und einer gemeinsamen Jahresachse. Die Gesamtzahl steht beim Bestandsnamen und öffnet die Rollen im Zeitraum. Die bündig ausgerichteten Jahreszahlen öffnen über ein Listen-Icon die Nachweise. Null ist als Wert sichtbar. Die VIAF- und GND-Kennungen und die Zuordnung der Deutschen Nationalbibliothek stehen unter „Normdaten“. „Datierung“ mit Kalender-Icon öffnet die Entscheidung direkt beim Schuchardt-Profil. Der Briefbeleg zeigt den Widerspruch ebenfalls. Die Wahl der Datierung steht bei den beiden Quellenlinks. Das CMIF-Datum ist voreingestellt. Die gewählte Lesart steuert Jahresprofil und Briefauswahl und wird im geöffneten Briefbeleg gekennzeichnet.

Das Suchfeld ist der erste Arbeitsgegenstand der Startseite. Vorschläge zeigen Titel und Datenanbieter. Die vollständige Liste und die drei Ladewege führen in den Atlas. Dort teilen Zeit, Raum–Zeit und Briefwechsel einen Arbeitskopf. Weitere Ansichten erscheinen gemäß Bestand. Bei schmalem Fenster bedient ein Auswahlfeld dieselben Ansichten.

Im Briefwechselregister führt die Jahreswahl durch dieselbe Achse für beide Paare. Der Bestandsvergleich verwendet je Quelle eine Zeile. Erwähnungen und Ortsverbindungen sind nach belegten Beziehungen benannt. Ein Ergebnis öffnet seine eigene Belegmenge. Fußzeile und Export verwenden die gemeinsamen Filter. [Atlas-Ansichten und Zählregeln](atlas.md#bestandssuche-und-weitere-ansichten)

### Gemeinsame Briefpartner

Im klassischen Personenvergleich steht ein einzelner gemeinsamer Briefpartner mit seinem Namen neben der Anzahl. Bei mehreren Treffern öffnet die Anzahl die Namensliste. Die Schnittmenge der Briefpartner und die [Briefwechsel nach Jahr](specification.md#us-37-im-hsa-briefwechselvergleich) beantworten unterschiedliche Fragen.

## Gemeinsame Regeln aller Ansichten

Diese Regeln fassen die Urteile des Operators vom 2026-11-14 zusammen, auf seinen Auftrag, sein Feedback über alle Ansichten zu vereinheitlichen ([Rückmeldungen](#rückmeldungen-des-operators)). Die Zusammenfassung stammt von der koordinierenden und der bauenden Session, er hat sie nicht einzeln bestätigt. Wo eine Regel etwas entfernen würde, das er gesehen und gutgeheißen hat, wird es benannt und ihm vorgelegt.

1. Der Filterzustand und die Zahl der Briefe der Auswahl stehen an einem Ort, in jeder Ansicht demselben. Von dort öffnen sich die Briefe. Titel, Regler und Fußzeile wiederholen ihn nicht.
2. Die Legende ist der Sprachfilter, überall. Eine zweite Sprachliste gibt es nicht.
3. Der beschriftete Knopf „Filter“ öffnet im klassischen Explorer ein Menü über der Ansicht, im Atlas eine Seitenleiste. Das Menü enthält auch die Liste der Sprachen, weil die Legende immer nur eine Sprache allein wählt und zwei zusammen die Liste brauchen. Die Jahre stehen im Menü, nur auf breiten Fenstern stehen sie in der Übersicht an den Griffen. Die Bestandsbeschreibung ist im klassischen Explorer als eigener Abschnitt aufklappbar.
4. Keine Untermenüs und keine Aufklapper. Ausgenommen sind auf Wunsch des Operators vom 2026-12-23 die Menüs der Kopfzeile und die Auswahl des Netzwerkumfangs. Was nachrangig ist, bekommt einen Link oder einen Schalter. Die Tabelle als Alternative zu einer Figur ist ein ruhiger Link an derselben Stelle jeder Ansicht.
5. Farbe bedeutet in jeder Figur dasselbe, die Sprache der Briefe. Was keine Sprache der Briefe zeigt, steht erkennbar außerhalb dieser Kodierung, auch ein Thema mit dem Namen einer Sprache. Die Legende steht nur, wo die Figur Sprachen zeigt. Rostrot bleibt dem Gewählten und dem Anklickbaren vorbehalten.
6. Die Auswahl steht in voller Farbe vor dem blassen Ganzen, in jeder Figur.
7. Zählangaben haben eine Form, „x von y“ mit der Sache dahinter, und jede Sache wird auf der ganzen Seite gleich gezählt.
8. Auswählen ist auf den ersten Blick erkennbar und geht in jeder Figur gleich: Zeiger und Fokus zeigen, was sich wählen lässt, ein Klick wählt, derselbe Klick oder Escape gibt frei.
9. Eine Ansicht zeigt nur, was der Bestand enthält. Was ihm fehlt, bekommt keinen Platz und steht einmal als ruhiger Satz.
10. Eine Kopfzeile je Ansicht mit ihrem Titel. Die Darstellungen eines Gegenstands stehen im Menü der Kopfzeile. Bedienelemente einer Figur stehen in der Figur.
11. Die Reihenfolge der Sprachen ist überall dieselbe, nach Häufigkeit im ganzen Bestand.

### Abweichungen am 2026-12-22

Die Oberfläche folgt den Regeln an diesen Stellen nicht (Befund, Review-Agenten am Bildschirm, 2026-12-22). Ob jeweils die Regel oder die Ansicht gilt, entscheidet sich mit der Neuordnung der Anwendung ([plan.md](plan.md#warten-auf-den-operator)).

- Regel 1: Die Filter stehen oben im Arbeitskopf, die Zahl der Briefe am unteren Rand. Auf schmalen Fenstern wiederholt der Kopf der geöffneten Filterleiste diese Zahl.
- Regel 2: „Briefsprachen“ in der Filterseitenleiste ist eine zweite Sprachliste neben der Legende.
- Regel 4: Auf schmalen Fenstern liegt die Sprachwahl der Zeitansicht in einem Aufklapper, im Netzwerk auch auf breiten.
- Regel 5: Der Briefkalender färbt nach Schreibrichtung statt nach Sprache.
- Regel 10: Zur Kopfzeile kommen Filterzeile und Titel der Ansicht. Die Zeile der Darstellungen ist seit dem 23. Dezember 2026 entfallen.

### Jahresvergleich der Briefwechsel

Die waagerechte Achse zeigt Kalenderjahre, die zwei oder drei Reihen benennen die Briefwechsel und die Höhe zählt Briefe auf derselben Skala. Die Beträge des ausgewählten Jahres stehen an jeder Reihe, die Summe des dargestellten Zeitraums über der Figur. Ein Zeitraum der Filterleiste ist die Achse, auch wo niemand schrieb. Sind die Säulen breit genug, steht an jeder ihre Zahl, auch die Null. Drei Reihen sind niedriger gezeichnet, damit alle auf den ersten Bildschirm passen, und die Ansicht lässt sich scrollen. Der Klick auf eine Säule öffnet die Briefe dieser Reihe und dieses Jahres. Die Jahreswahl und die Schaltflächen bieten denselben Weg mit der Tastatur.

## Farben

Die Palette aus Papier, Tinte und Rostrot ist aus dem Logo abgeleitet und vom Operator am 2026-11-14 als Erscheinung des Projekts bestätigt. Die Werte stehen in `tokens.css`.

- `--color-bg` (Papier) ist der Hintergrund, `--color-bg-light` (Manila) der Grund von Steuerleisten, Feldern und der Zeile unter dem Mauszeiger.
- `--color-text` ist Haupttext und Kontur, `--color-text-light` Nebentext.
- `--color-border-light` dient nur für Trennlinien, `--color-border-control` ist der Rand von Eingaben und Knöpfen und erreicht den Kontrast nach WCAG 1.4.11.
- `--color-primary` (Rostrot) ist die Interaktionsfarbe: gefüllte Knöpfe, aktiver Reiter, Auswahl, Fokusrahmen und die Marken des Beispielbriefs der Startfigur. Daten, Kennzahlen, Überschriften und Symbole ohne Funktion erhalten sie nicht, weil ein Ziel umso schwerer zu finden ist, je mehr andere Elemente seine Farbe teilen (Wolfe & Horowitz, 2017). Die Anwendung dieses Befunds aus der Suchforschung auf eine Oberfläche ist eine eigene Übertragung. `--color-link` ist die dunklere Stufe, weil Rostrot auf Manila den Kontrast für Text verfehlt.
- `--color-data` (Tintenblau) ist die Farbe einzelner Datenreihen ohne Sprache: Kartenpunkte und Cluster im einheitlichen Modus, Personen im ganzen Netzwerk. Themen haben `--color-role-topic`. Die nur erwähnten Personen des Korrespondenzkreises stehen in `--color-text`, das keiner Sprache zugeordnet ist. Die Trennung von Interaktions- und Datenfarbe folgt dem Muster Functional Color Semantics des Hauswissens.
- Farbe bedeutet in jeder Figur die Sprache (Regel 5). Der Korrespondenzkreis, Personenliste, Erwähnungen und Karte färben eine Marke nach der häufigsten Sprache ihrer Briefe (`dominantLanguages()` und `languageColor()` in `selection-ui.js`). In der Startansicht zeigt nur die Zeit alle Sprachen, die übrigen Teile allein die gewählte. Themen stehen in der Themenfarbe außerhalb dieser Kodierung.
- `--color-success`, `--color-warning`, `--color-info`, `--color-error` sind Statusfarben und die Farben der Unsicherheit.

Grafiken nehmen ihre Farben aus Tokens. D3-Attribute und Zeichenflächen, die `var()` nicht auflösen, lesen die Werte über `readTokens()` aus `views/view-support.js` oder beim Zeichnen aus dem berechneten Stil.

### Sprachfarben

Mit dem Farbton allein lassen sich nur wenige Kategorien unterscheiden. In einer Suchaufgabe unter kontrollierten Bedingungen waren sieben Farben die Grenze für schnelles Erkennen (Healey, 1996), und Fehler nehmen mit der Größe der Palette zu (Gramazio et al., 2017). Die häufigsten Sprachen eines Datensatzes erhalten deshalb je eine Farbe aus `LANGUAGE_PALETTE` in `docs/js/constants.js`, in der Reihenfolge ihrer Briefzahl, alle übrigen ein gemeinsames warmes Grau, Briefe ohne Sprache ein helleres. Dieselbe Zuordnung gilt in Zeit, Karte, Korrespondenzkreis, Personenliste, Erwähnungen, Themen, Briefliste, Startansicht und Startfigur, in einer Reihenfolge nach der Häufigkeit im ganzen Bestand (Regel 11, `languageOrder()`). Wo eine Ansicht nach Sprache färbt, ist die Sprachlegende dieselbe und zugleich Sprachfilter, auch im Vergleich. Kalender, Chronik, Ortsliste und „Nach Jahren“ haben keine. Ihre letzte Marke „Übrige Sprachen“ öffnet die Liste der Sprachen ohne eigene Farbe. Die Legende der Startfigur nennt drei Sprachen. Bei 360 Pixel Breite übersteigt die Legende in jeder Ansicht den Richtwert für Bedienelemente aus der [Dichtemessung](testing.md#dichtemessung-2026-11-16), ob sie auf dem Telefon kompakt wird oder Regel 2 zurücktritt, liegt beim Operator.

Die Palette besteht aus sechs Farben der Okabe-Ito-Reihe (Okabe & Ito, 2008), die für Lesende mit Farbfehlsichtigkeit entworfen ist. Ihr Gelb fehlt, weil es auf dem Papierton verschwindet, ihr Schwarz, weil Tinte die Textfarbe ist. Nachbarn in der Reihenfolge unterscheiden sich in der Helligkeit (Szafir, 2018). Eine aus der Logofarbe abgeleitete Reihe wurde am 2026-11-14 verworfen, weil Farben einer Tonfamilie schwerer zu benennen und zu trennen sind (Heer & Stone, 2012). Die Grenze bei sechs Farben ist eine eigene Setzung, für das Zusammenfassen des Rests liegt keine Studie vor. Mehrere Farben erreichen auf dem Papierton den Kontrast von 3:1 für Grafikteile nicht, das Werkzeug stützt sich auf die Tabellen unter den Grafiken, nach dem Understanding-Dokument zu WCAG 1.4.11 genügt das.

Fehlen Sprachdaten ganz, bleiben die Balken einfarbig in der Datenfarbe, und die Legende sagt „Keine Sprachdaten im Korpus“.

### Unsicherheit

Unsicherheit spricht in allen Ansichten dieselbe visuelle Sprache. Symbole, Tooltip-Texte und Klassen je Stufe stehen in [uncertainty-specification.md](uncertainty-specification.md#ui-display).

- Unvollständiges Datum in `--color-warning`, Zeitraum in `--color-text-light` mit Symbol, unsichere Datierung (`cert="low"`) in `--color-error`, unbekanntes Datum kursiv.
- Erschlossenes in eckigen Klammern und gedämpft, ein Datum nur als Text kursiv, ein unplausibles Jahr mit dem Wort „unplausibel“, eine einzelne Grenze als „nicht nach 1848“.
- Exakte Daten und der Normalfall eines Datensatzes bleiben unmarkiert. Ein Ort ohne GeoNames-ID erhält keine Marke, fehlen allen Orten die Koordinaten, sagt die Ansicht das in einem Satz.

## Zeichenflächen für große Szenen

Das Raster der Themen, die untere Figur der Zeit und die Karte der Startansicht zeichnen ihre Daten auf eine Zeichenfläche (`canvas`), weil der Neuaufbau einiger tausend SVG-Elemente je Bild Drehen und Scrollen langsam machte. Gemessen an der im Dezember 2026 abgelösten Raum-Zeit-Figur vom 2026-11-14: siebzehn gegen sechzig Bilder je Sekunde beim Drehen. Für solche Szenen gilt dasselbe Muster.

- Die Daten liegen auf der Zeichenfläche, Beschriftungen, Achsen und Bedienelemente stehen als SVG-Text oder HTML-Knöpfe darüber, damit Fokus, Tastatur und zugängliche Namen erhalten bleiben.
- Der Zeiger wird über die Geometrie der letzten Zeichnung den Marken zugeordnet, nicht über Elemente.
- Während Ziehen oder Kamerafahrt entfallen Trefferflächen und Beschriftungen, gezeichnet wird höchstens einmal je Bild.
- Farben kommen aus den Tokens, gelesen beim Zeichnen.
- Unter reduzierter Bewegung springt die Kamera ohne Übergang.
- Jede Szene hat eine Liste oder Tabelle als Tastaturweg zu denselben Daten.

## Typografie, Abstände, Bewegung

Schriftfamilien und Größenskala stehen als `--font-*` und `--font-size-*` in `tokens.css`. Überschriften stehen in Merriweather, Fließtext in der Grundschrift mit Zeilenhöhe 1.6, Zahlen in Kennzahlen und Tabellen mit gleich breiten Ziffern und Tausenderpunkt. Keine Schrift unterschreitet `--font-size-xs`. Abstände nutzen die Skala `--space-*`, Rundungen `--radius-*`.

Rahmen geben Abgrenzung, Schatten erhalten nur schwebende Elemente (Dialoge, Toasts, Menüs, Tooltips, Kartenpopups, mobile Seitenleiste), gesetzt allein in `shadows.css`. Listen sind Zeilen mit Haarlinie statt Kacheln, weil Kacheln bei gleichartigen Einträgen in großer Zahl Platz kosten und den Vergleich erschweren (Laubheimer, 2016, eine Praxisempfehlung ohne Messung). Bewegung beschränkt sich auf Hover-Übergänge, das Einblenden von Dialogen und kurze Kamerafahrten. Bei `prefers-reduced-motion: reduce` setzt `base.css` Übergänge auf ihren Endzustand, `motionMs()` liefert 0ms, das Netzwerk berechnet sein Layout vor dem Zeichnen.

Regeln für Stylesheets: `components.css` ist die einzige Quelle für Knöpfe, Dialoggrundform und Ansichtskopf. Ebenen nur als `--z-*`, Übergänge über `--transition-*`. Sichtbarkeit schaltet die Klasse `.hidden`, Erwähnungsfluss und Ortsliste schalten einzelne Elemente noch über `style.display` ([plan.md](plan.md#aufräumen)).

## Barrierefreiheit

### Kontraste

| Kombination | Verhältnis | Ergebnis |
|---|---|---|
| Text auf BG | 14.3:1 | AAA |
| Primary auf BG | 5.1:1 | AA |
| Primary auf BG Light | 4.45:1 | verfehlt AA, dort `--color-primary-dark` (5.86:1) |
| Data auf BG | 7.2:1 | AAA |
| Link (Primary Dark) auf BG und BG Light | 6.7:1 und 5.9:1 | AA |
| Link gegen umgebenden Text | 2.1:1 | unter 3:1, Links im Fließtext sind deshalb unterstrichen (WCAG 1.4.1, Technik G183). In Listenzeilen gehört aller Text zum Link, oder ein Pfeil kennzeichnet ihn |
| Text Light auf BG und BG Light | 7.0:1 und 6.1:1 | AA |
| Warning und Info auf BG | 6.1:1 und 6.7:1 | AA |
| Border Control auf BG und BG Light | 3.9:1 und 3.4:1 | erfüllt 1.4.11 |
| Border Light auf BG | 1.4:1 | nur für Trennlinien |

Berechnet nach der WCAG-Formel am 2026-10-29, 2026-11-05 und 2026-11-14. Die Farbstufen von „Nach Jahren“ sind nicht nachgemessen.

### Fokus, Tastatur, Struktur

- Alle interaktiven Elemente haben einen sichtbaren Fokus, je nach Element ein Umriss von 2 oder 3px in `--color-primary`. Ziel sind Trefferflächen von mindestens 24 x 24px. Darunter liegen die Kontrollkästchen der Filterleiste, Namen in Listen, schmale Jahresbalken und bei 360 Pixel Breite die Zellen des Kalenders, die auch über die Pfeiltasten erreichbar sind (Ausnahme E6).
- Jede Figur hat einen Tastaturweg zu denselben Daten: die Ortsliste für die Karte, Pfeiltasten durch Orte und Jahre in „Nach Jahren“, die Liste neben dem Korrespondenzkreis, die Namen als Knöpfe in Themen, die Sprachlegende als Knöpfe für den Sprachfilter, die Zeilen der Personen und Themen und Pfeiltasten in Karte und Zeitdiagramm der Startansicht und im Profil der Zeit, dort mit Umschalt auch für einen Zeitraum, die Tabelle hinter einem ruhigen Schalter unter Zeit, Netzwerk, Erwähnungsfluss, Themen und Ortsliste (`renderDataTable()`, Regel 4).
- Dialoge, Filterseitenleiste und Briefauszug schließen mit Escape und geben den Fokus zurück. Dialoge haben `role="dialog"`, `aria-modal` und `aria-labelledby` und halten den Fokus.
- `explore.html` hat ein `h1` vor der Seitenleiste, die Ansichtstitel sind `h2`. Erklärende Zeilen unter den Titeln sind unsichtbar und bleiben für Screenreader im Dokument.
- Die geschlossene Seitenleiste liegt außerhalb der Tab-Folge. Auf schmalen Fenstern brechen Reiter und Darstellungen um. Kein Dokument scrollt seitlich, breite Grafiken scrollen in ihrem eigenen Bereich.

### Quellen der Farbentscheidungen

Die Befunde hat ein lesender Agent am 2026-11-14 aus den Volltexten zusammengetragen, die bauende Session hat sie übernommen. Alle genannten Farbstudien schließen Menschen mit Farbfehlsichtigkeit aus, für sie sprechen hier nur Okabe und Ito und die Begründung der WCAG.

- Gramazio, C. C., Laidlaw, D. H., & Schloss, K. B. (2017). Colorgorical: Creating discriminable and preferable color palettes for information visualization. *IEEE Transactions on Visualization and Computer Graphics*, 23(1), 521–530. https://doi.org/10.1109/TVCG.2016.2598918
- Healey, C. G. (1996). Choosing Effective Colours for Data Visualization. *Proceedings IEEE Visualization '96*, 263–270. https://doi.org/10.1109/VISUAL.1996.568118
- Heer, J., & Stone, M. (2012). Color Naming Models for Color Selection, Image Editing and Palette Design. *CHI '12*. Modellmetriken ohne Nutzertest der Paletten.
- Laubheimer, P. (2016). Cards: UI-Component Definition. Nielsen Norman Group. https://www.nngroup.com/articles/cards-component/. Praxisempfehlung ohne berichtete Messung.
- Okabe, M., & Ito, K. (2008). Color Universal Design (CUD). https://jfly.uni-koeln.de/color/. Praxisrichtlinie, die Farbwerte der Palette sind die verbreitet veröffentlichten und nicht aus dem Text der Quelle gelesen.
- Szafir, D. A. (2018). Modeling Color Difference for Visualization Design. *IEEE Transactions on Visualization and Computer Graphics*, 24(1), 392–401. https://doi.org/10.1109/TVCG.2017.2744359
- Wolfe, J. M., & Horowitz, T. S. (2017). Five factors that guide attention in visual search. *Nature Human Behaviour*, 1, 0058. https://doi.org/10.1038/s41562-017-0058. Review der Laborforschung mit einfachen Displays.
- W3C. Understanding SC 1.4.1 Use of Color, Technique G183 und Understanding SC 1.4.11 Non-text Contrast, WCAG 2.2.

## Grafik und Briefnachweise im Raum-Zeit-Atlas

„Gemeinsame Korrespondierende“ zeigt die Normkennung unter dem Namen. Das unterscheidet gleichlautende Namen in der Liste. Bei mehr als zwei Beständen steht die Zahl der zugehörigen Bestände daneben. Die Briefzahl öffnet die Nachweise. Der Fokus kehrt nach dem Schließen zu dieser Schaltfläche zurück.

Die Schrägansicht nutzt den Arbeitsbereich über der Briefliste. Ort und Jahre bilden den Titel. Der Bestand ist in der Navigation benannt. Filter, Export, Datenlage und Kamerarückstellung sind über Symbole mit zugänglichen Namen erreichbar. Die räumliche und zeitliche Einordnung bleibt an der Grafik sichtbar. Zeigen und Fokussieren erläutern die Jahresmarke, Aktivieren hält die Auswahl fest. Ein eigener Knopf öffnet ihre Briefnachweise. Die Jahreswahl bedient dieselbe Auswahl.

In der Briefliste erscheinen übereinstimmende Orts- und Editionsangaben einmal. Unterschiedliche oder fehlende Angaben bleiben in den Briefzeilen sichtbar. Suche und Export beziehen sich auf dieselbe gefilterte Menge, die Seitenlänge beeinflusst den Exportumfang nicht.

## Absendeort und Personennetz

Der Vergleich Graz und Wien 1913 zeigt die beiden Absendeorte in der Karte. Wahl eines Orts wechselt das zugehörige Personennetz. Die stärksten Verbindungen sind in der Grafik bedienbar, die vollständige Liste führt auch kleinere Verbindungen. Eine Verbindung öffnet ihre Briefnachweise unter Karte und Netz. Im HSA-Beispiel fehlen Empfangsorte. Die Karte zeigt die bekannten Absendeorte und das Netz die Personenbeziehungen.

## Zeitprofil und Briefliste

Das Jahresprofil zeigt die gesamte Zeitreihe für den gewählten Ort und hebt das ausgewählte Jahr mit seiner Briefzahl direkt an der Marke hervor. Jahre und Zeiträume lassen sich an der Grafik mit Zeiger oder Tastatur wählen. Numerische Jahresgrenzen stehen einmal im Filterpanel. Die Darstellung beginnt mit Gesamtzahlen. Eine zweite Einstellung zeigt die Briefsprachen oder Bestandsgruppen, soweit sie in der Zeitreihe erfasst sind. Jahreswahl, Datumswahl und Zeitraum ändern zunächst die Auswahl. Die Briefaktion öffnet die Nachweise.

Ein Kalendersymbol öffnet Thema und Versanddatum aus der Werkzeugzeile, soweit diese Angaben vorliegen. Die Suche verkürzt die Themenwahl in umfangreichen Beständen. Die Datenlage nennt die Themenabdeckung und führt zu den Nachweisen ohne bestimmbares Versandjahr. Der Arbeitskopf verwendet kurze Orts- und Zeitangaben. Filter, Export und Datenlage haben zugängliche Symbolaktionen.

## Werkzeugleisten und Briefwechsel

Filter, Export, Datenlage und Kartenwerkzeuge verwenden im Atlas einheitliche Symbole mit zugänglichem Namen, sichtbarem Tastaturfokus und Tooltip. Antippen aktiviert die Aktion. Die Briefaktion bleibt mit Anzahl beschriftet. Perspektiven behalten ihre Textlabels, da sie die Lesart der Karte benennen. Die Karten-Jahreswahl öffnet örtliche Jahresbelege und ist fachlich von den Jahresgrenzen des Gesamtfilters getrennt. Die Anzahl der gesamten Auswahl steht am Briefknopf. Der Filterkopf wiederholt sie nicht.

Der Briefwechsel verwendet die Überschrift des Arbeitskopfs. Suche und Briefwechselwahl bleiben beschriftet. Auf die Jahreswahl folgt die Grafik, danach die Belege je Paar. Ein Kreuz entfernt die Vergleichsreihe, stellt die Briefwechselwahl auf das verbleibende Paar und führt den Fokus dorthin zurück.

Die Menüs der Werkzeugleiste (Bestandswechsel, Export, Punkt-Export) sind Überlagerungen. Es ist immer nur eines offen. Ein Klick daneben oder Wegtabben schließt es, Escape führt zum Menüknopf zurück. In Raum–Zeit behält die Jahresvorschau ihren Platz über der Grafik. Vor der Wahl nennt sie die Handlung, am Handy hat sie die feste Höhe von zwei Zeilen. Ein gesperrter Briefknopf ist verblasst.

Auf niedrigen Bildschirmen, etwa bei 200 Prozent Zoom, wächst die Briefliste mit der Seite statt in einem eigenen Scrollbereich. Am Handy spannt das Export-Menü die Aktionszeile, damit es an beiden Rändern im Bild bleibt. Die Marken der Raum–Zeit-Ansicht folgen in der Tastaturreihenfolge Ort und Jahr.

## Visuelle Studien zum Vergleich

Zwei Formen des Vergleichs sind vorgesehen. Der Ortsvergleich stellt zwei Briefmengen gegenüber, der Datierungsvergleich zeigt, wie eine andere Lesart die Zuordnung eines einzelnen Nachweises ändert.

Die Bildentwürfe für Graz und Wien sowie für Schönbach erprobten eine helle Arbeitsfläche, dunkle Schrift, Blau und Petrol zur Unterscheidung zweier Datenreihen und Rostrot für die ausgewählte Marke oder Hauptaktion. Die dargestellten Wappen und die auf der Karte eingezeichneten Verbindungslinien stammen aus der Bildgenerierung. Sie sind Entwurfsmaterial. Im Atlas gelten das vorhandene Projektlogo und die tatsächlich überlieferten Ortsangaben.

Im Schönbach-Entwurf zeigte der rostrote fünfte Brief unmittelbar, was sich beim Wechsel der Datierungsgrundlage ändert. Die vier gemeinsamen Briefe waren leicht versetzt. Der daraus abgeleitete Entwurfsvorschlag richtet sie exakt aneinander aus und führt von der zusätzlichen Marke zur Datierungsquelle. In der Graz-Wien-Studie konkurrierten Relief, Ortsnamen und Linien mit der eigentlichen Vergleichsfrage. Der gebaute Prototyp folgt deshalb dem belegten Absendeort und verknüpft Karte und Personennetz. Eine gemeinsame Akzentpalette und eine überarbeitete Schönbach-Figur gehören zum Entwurfsstand.

## Bestandssuche im Einstieg

Seit 2026-12-22 sucht das Feld zuerst unter den Personen des mitgelieferten Hugo Schuchardt Archivs, auch unter den nur Genannten (`docs/data/atlas/archive-persons.json`). Diese Treffer stehen als eigene Gruppe oben, brauchen keine Anfrage und öffnen das Personenprofil im Explorer. Bei einem Ausfall von correspSearch bleiben sie stehen. Eine Suche ohne Treffer sagt, wo gesucht wurde.

Seit 2026-11-29 ersetzt die Bestandssuche die Beispielgrafiken des Atlas-Einstiegs. Ein Suchfeld findet Personen und registrierte CMIF-Dateien. Personen kommen aus einem mitgelieferten Register aller GND-Personen mit Briefen in correspSearch (`docs/data/atlas/correspsearch-persons.json`) und aus dem Personenverzeichnis des HSA. Das Register entsteht mit `preprocessing/build_correspsearch_persons.py` aus der BEACON-Liste von correspSearch und den Namen bei lobid-gnd. Der getippte Text verlässt den Browser nicht. CMIF-Dateien kommen aus dem gebündelten Verzeichnis von correspSearch. Die correspSearch-API kennt keine Namenssuche und filtert nur über Normdaten, deshalb bildet das Werkzeug Text auf GND-, VIAF- oder Datei-URLs ab. Jeder Treffer nennt die Briefzahl, die eine Zählabfrage an correspSearch liefert. Personen ohne Briefe erscheinen nicht. Die Treffer stehen in den Gruppen „Personen“ und „Bestände“, ein Bestand nennt, wer ihn bereitstellt. Das ausgelieferte Register enthält keine Briefzahlen je Person, `preprocessing/build_correspsearch_counts.py` kann sie ergänzen. Ohne diese Zahlen ordnet eine Heuristik die zu zählenden Kandidaten: gleicher Nachname, Namensanfang, Vorkommen im mitgelieferten HSA-Verzeichnis, dann Personen mit Lebensdaten und Berufen. Gezählt werden höchstens vier Treffer mit dem getippten Wort als Nachnamen und sechs weitere, damit ein Vorname wie „Hugo“ auch Personen anderen Nachnamens erreicht. Bekannte Personen außerhalb dieses Pools, etwa Hugo von Hofmannsthal bei „Hugo“, bleiben ungezählt, bis das Register Briefzahlen mitführt. Die Treffer stehen sofort mit „zählt …“ da, ein Ring im Feld zeigt die laufende Zählung, danach ordnet die Zählung bei correspSearch die Liste. Der Fokus im leeren Feld öffnet eine Übersicht mit der Größe beider Suchräume und je drei Beispielen. Eine gescheiterte Zählung lässt den Treffer mit „Briefzahl offen“ stehen. Ein gleichnamiger Eintrag des HSA-Verzeichnisses mit VIAF entfällt neben dem GND-Treffer.

Ein gewählter Treffer zeigt Namen, bei Personen einen Umschalter „alle, schreibt, erhält“ und die Briefe je Jahrzehnt als Balken. Ein Klick auf ein Jahrzehnt wählt es als Zeitraum, ein zweiter hebt die Wahl auf. Nur am gewählten Jahrzehnt steht seine Zahl. Die übrigen nennen sie beim Zeigen und Fokussieren. Was keinem Jahrzehnt zugeordnet ist, steht als „ohne Datum“ darunter. Eine Zeile zeigt die zugrunde liegende API-Abfrage mit Kopiersymbol. Die einzige Hauptaktion „N Briefe im Atlas öffnen“ lädt die Abfrage in den Atlas. Eine Zeile unter dem Suchfeld nennt correspSearch als Quelle. Über der Abrufgrenze nennt sie die ersten 1.000. Eigene CMIF-Dateien öffnen bleibt eine schlichte Zeile darunter. Der gemeinsame Kopf zeigt auf dieser Seite nur die Marke, weil Suche und Import darunter stehen. Der Fuß steht am unteren Fensterrand.

Zählung: Briefnachweise in correspSearch, so wie die API sie zählt. Die API sortiert nach Datum. Erste und letzte Ergebnisseite bestimmen den Zeitraum, je Jahrzehnt folgt eine Zählabfrage. Die Summe steht einmal, an der Hauptaktion. Die API zählt einen Brief mit Datumsspanne in jedem Jahrzehnt, das die Spanne berührt. Dann ergeben die Jahrzehnte mehr als die Summe, und die Seite sagt das, statt einen Rest ohne Datum zu nennen. Eine gescheiterte Zählung erscheint als „nicht gezählt“, nie als null.

## Datenvorschauen im früheren Einstieg

Bis zum 29. November 2026 zeigte der Einstieg vier Beispiele mit Datenvorschau. Die [Bestandssuche](#bestandssuche-im-einstieg) hat sie ersetzt. Heute zeigt er noch das Jahresprofil des Hugo Schuchardt Archivs. Die folgende Beschreibung hält den damaligen Stand fest. Der Atlas-Einstieg hielt Bestandssuche, Projektlogo und Dateiimport sichtbar. Gemeinsame Abstände und Flächenfarben verbanden Kopf, Uploadbereich und Footer. Vier Beispiel-Links zeigten unter einem kurzen Titel jeweils eine Vorschau. Jahresreihen setzten Versandjahr und Briefzahl zueinander in Beziehung. Der Grazer Einstieg markierte 1913 in der Grazer Zeitreihe. Kleine Mengen zeigten einen Punkt je Briefnachweis. Im Schönbach-Vergleich standen die gemeinsamen Punkte an denselben Positionen. Die abweichende Datierungsgrundlage ergänzte den fünften Punkt für 1900. Eine gemeinsame Legende nannte Blau für Briefnachweise und Rostrot für die aktive Auswahl. Die Jahreswahl und die Datierungswahl änderten die Zahl und das Ziel des Atlas-Links. Kontur und Unterstreichung zeichneten die Auswahl zusätzlich aus. Ein Pluszeichen markierte im Schönbach-Vergleich den zusätzlichen Briefnachweis. Jeder Einstieg blieb auch ohne geladene Profildaten als Link verfügbar.

## Katalog, Personensuche und Belegdialoge

Die Dialoge stellen die Aufgabe voran. Im Katalog bilden Suche, Treffer und Ladeaktion den Hauptweg. Ein Kalender öffnet die Jahresgrenzen, ein Info-Symbol die Quelle, das Abrufdatum und die Abfragegrenze. Beide haben einen zugänglichen Namen und zeigen ihre Funktion beim Zeigen und bei Tastaturfokus. Ein gesetzter Zeitraum bleibt neben dem Kalender sichtbar. Die Zahl der gewählten Bestände steht am Ladebutton. Anbieter und Bestandstitel bleiben im Treffer verbunden. Auswahl und ein gesetzter Zeitraum bleiben auch bei geänderter Suche oder eingeklapptem Zeitraum erhalten.

Die Personensuche gruppiert Name und Rolle. Der Briefdialog führt Trefferzahl und Exportformate in einer Zeile zusammen. Gemeinsame Herkunft steht einmal bei der Liste, unterschiedliche Herkunft am jeweiligen Brief. Die Datumsspalte lässt auf schmalen Bildschirmen Raum für die Korrespondierenden. Die Datenlage nennt einen fehlenden Versandzeitpunkt mit dem Bezug zu Ort oder Thema. Die wiederholte Zeile entfällt, wenn derselbe Bestand oder eine leere Jahresauswahl bereits durch den Link zu undatierten Nachweisen erläutert ist.

Katalog, Personensuche, Datenlage und Briefliste verwenden eine Schließen-Schaltfläche mit sichtbarem Zeichen und zugänglichem Namen. Im klassischen Explorer entfallen die Trennlinie im Dialogkopf und der doppelte Abstand zum Inhalt. Im Schönbach-Vergleich bleibt der Titel der Gegenüberstellung sichtbar. Dekorative Zeilentrenner entfallen, Achsen, Datierungsquelle und Editionsbelege bleiben lesbar.

## Rückmeldungen des Operators

Die Sätze des Operators stehen hier wörtlich und vollständig, in der Folge, in der er sie gab, damit sie jeden Umbau überleben. Die Sätze vom 2026-11-14 stammen aus diktierten Eingaben, „Fuse“ ist als „Views“ zu lesen, „Staat“ als „Start“, Namen in eckigen Klammern sind ergänzt. Jeder Satz hat eine Zeile dazu, was daraus folgte und ob es am Bildschirm steht. „Am Bildschirm“ heißt bei den Einträgen vom November im Code am Stand `65ea4b8` vorhanden. Abgenommen hat der Operator nichts davon, seine Zustimmungen sind als solche genannt.

### 2026-12-24, Übersicht und Atlas-Seite

Zu einem Bild der vereinfachten Übersicht, markiert die leere Fläche zwischen Karte und Personen, und zu einem Bild der Startseite `atlas.html`:

> warum ist hero etwas frei. und kann man personen udn themen vl kompakter machen udn elegant zsuammen führen?

> https://dhcraft.org/CorrespExplorer/atlas.html  --> kann ganz weg. das gefällt mri gar nicht

Die Karte behielt ihre alte Breite, wenn sich nur ihr Anteil an der Zeile änderte, sie zeichnet sich jetzt dann neu. Personen und Themen sind eine Spalte mit gleichen Zeilen. `index.html` und `atlas.html` ohne Angaben führen in die Übersicht. Was nur der Atlas kann, steht mit der offenen Frage in [plan.md](plan.md#warten-auf-den-operator). Zum Bild der neuen Jahresprofile fragte er:

> aber was zeigt das an?

Ein unabhängiger Leser verstand die Zahlen ebenfalls nicht. Seitdem stehen „Briefe je Jahr“ und „gesamt“ über den Spalten.

### 2026-12-24, Importdialog

Zu einem Bild des Dialogs „Datensatz konfigurieren“ mit „Semantische Anreicherung“:

> ^kann bei großen daten länger dauern. darum auch als info ?

Der Dialog heißt „Bestand öffnen“, nennt vor dem Start die Dauer der gewählten Ergänzung und beim Laden den Fortschritt und die Restzeit. Der Bestand lässt sich auch währenddessen ohne Ergänzung öffnen. Die Lebensdaten aller Personen sind nicht vorgewählt, weil jede Person eine eigene Anfrage braucht und ihr Eintrag sie auf Klick lädt.

### 2026-12-22, Übersicht mit gelben Markierungen

Zur Häuser-Ansicht des Kulturpools, von Research Mission Control weitergegeben und danach mit einem eigenen markierten Bild auf die Übersicht des klassischen Explorers übertragen:

> alles was gelb markiert ist kann weg oder in icon ode rtool tips! udn inegsamt besser ind das ui integriert werden. wo sit das bei andern auch so? udn warum?

> vertsehts du?

Gelb markiert waren der Bestandsname unter dem Logo, „Versandjahre“, „Von“, „Bis“, „Briefsprachen“, der Satz über das Ziehen der Jahre, der Absatz über dem Personenkreis und „11.576 Briefe“ am unteren Rand. Ein grünes Fragezeichen stand in der leeren Fläche unter dem Filter.

Folge: Die Filterspalte ist aufgelöst, Näheres unter [Startansicht des Explorers](#startansicht-des-explorers). Verloren ging dabei nichts: Bestandsname und Briefzahl stehen über der Zeitfigur, die Jahre an ihren Griffen, einzelne Sprachen in der Legende und mehrere zusammen im Menü „Filter“, alle übrigen Filter und der Wissenskorb ebenfalls dort, die Briefliste hinter der Briefzahl. Die Deutung der Markierungen stammt von den Sessions, abgenommen hat er den Umbau nicht. Dieselbe Art Sätze steht noch in anderen Ansichten ([plan.md](plan.md#erklärende-sätze-in-den-übrigen-ansichten)).

### 2026-12-22, Startseite

Zu einer Bildschirmaufnahme der Startseite `atlas.html`, von Research Mission Control weitergegeben:

> das fidne ich kein gutes ui oder ?

Zum Vorgehen, ebenfalls weitergegeben und an alle laufenden Projekte gerichtet:

> du kansnt alle ai oepratoren beauftragen das sie mti subagents alle ui frotnen analysiern kritisch udn kosntruktiv. udn dann brauch ich einen gesamt beruicht üpber alel ui udn design! dann könen wir es kontroliert überall verbessern

Folge: Die Einladung zum Durchklicken ist zurückgezogen. Die [Analyse der drei Oberflächen](../research-artefacts/ui-analysis-2026-12-22/README.md) nennt die Mängel, einen Vorschlag für den Einstieg über die Person und den Verbleib der 22 Links. Umgebaut wird erst nach dem Gesamtbericht und seiner Entscheidung. Eine zuvor gebaute Variante liegt dort als Patch und ist nicht übernommen. Der [neue Einstieg](../research-artefacts/entry-person-first/README.md) ist seither neben der jetzigen Startseite gebaut und anklickbar, damit er vergleichen kann. Übernommen wird er erst nach seinem Ja.

### 2026-12-22, Einstieg der Forschenden

Eine andere Session fragte ihn: „Was wollen Forschende dort zuerst tun, eine Person finden oder einen ganzen Briefbestand überblicken? Davon hängt ab, wie wir ihn weiterbauen.“ Seine Antwort, von ihr weitergegeben und in ihrem Verlauf nachgelesen:

> Ja, ist das nicht eine Frage, die du beantworten kannst und ausarbeiten kannst?

Folge: Die Frage ist an die Sessions übergeben, bestätigt hat er keine Antwort. Ausgearbeitet ist: Forschende beginnen mit der Suche nach etwas Bestimmtem, meist einer Person, der Überblick über den Bestand liegt als deutlich sichtbarer zweiter Weg daneben ([research-situations.md](research-situations.md#einstieg)). Der Umbau der Startseite danach steht in [plan.md](plan.md#nächste-schritte).

### 2026-12-22, Maßstab für das Durchklicken

> ist es perfekt damit ich es durchklicken kann? haben suabegtns es schon durchgeklcihjt auf grudnalge echter schoalr centred user stroeis wo sie aufgaben smulieren? udn wior habe eien benchamrk umd as zu evaluieren?

> aber dann klicke ich es druch wenn du sagst wir sidn wirklicha uf einem ausgezeichenten stand!

Folge: Der [Benchmark mit Forschungsaufgaben](testing.md#benchmark-mit-forschungsaufgaben) und die Nachbesserungen daraus.

### 2026-12-22, Textmenge

Zur ersten Liste des entstehenden TEI-Explorers, in einer anderen Session gesagt und von ihr weitergegeben:

> hier sit zu viel los udn zu viel text oder ?

Die weitergebende Session versteht den Satz als Maßstab auch für den CorrespExplorer, einen Auftrag dazu gab der Operator nicht. Befund am Bildschirm bei 1280 × 800 (Session, 2026-12-22): Über der Figur des Personenprofils stehen Kopfzeile, Filterzeile, Darstellungen und Titel, daneben die offene Filterleiste, dazu drei erklärende Sätze. Der Briefdialog reiht viele gleich starke Blöcke. Offen, die Kürzung gehört zur Neuordnung und steht in [plan.md](plan.md#nächste-schritte).

### 2026-12-23, Desktop vor Telefon

Zu einem Handybild aus einem anderen Projekt gesagt, von der koordinierenden Session weitergegeben und als Arbeitsreihenfolge auf den CorrespExplorer übertragen:

> mobiel si tnicht so wirhcti! dfaass kann gerne reduziert sein udn wir fokussieren uns auf desktop!

Danach, als Bestätigung für alle Oberflächen:

> ja schon! wobnei wir schon eine sinnvole handy anscith brauchen. aber eben reduziert

Folge: Neue Fassungen werden am Desktop fertiggestellt, gemessen und beurteilt. Auf dem Telefon genügt eine reduzierte, aber sinnvolle Fassung, in der nichts abgeschnitten ist. Die Übersicht erfüllt das, Zeit, Karte, Personen und Themen stehen dort untereinander. Die Karte dürfte dort auf einen Link zu den Orten schrumpfen, die Session hat sie behalten, weil sie bedienbar ist.

### 2026-12-23, Übersicht zu voll

Zum Bild der Übersicht mit Zeit, Kreis, Karte und Themen, von der koordinierenden Session weitergegeben:

> fast zu voll oder ?

Auf ihren Vorschlag, die Ansicht zu vereinfachen, antwortete er mit „ja“. Der Vorschlag im Einzelnen stammt von ihr: Zeit und Karte bleiben groß, Personen als Liste der zehn häufigsten mit Balken statt des Kreises, Farbe nur in der Zeitleiste und bei gewählter Sprache überall, fünf Themen ohne Sprachnamen, die Anteile in der Legende statt im Balken, die gegenseitige Filterung bleibt vollständig.

Entschieden von der bauenden Session, umkehrbar: die zentrale Person als erste Zeile ohne Balken, die Namen der vier häufigsten Orte auf der Karte, das Fehlen der Sprachnamen unter den Themen mit Hinweis im Infozeichen, der Wegfall von Sprachlegende und Sprachfarben in der Ansicht Themen. In Briefe, Personen, Orte und Zeit bleibt der Balken, weil die Farbe dort Sprachen zeigt. Gebaut auf dem Zweig `work/2026-12-22`, vom Operator nicht gesehen ([Aufbau](#startansicht-des-explorers)).

### 2026-12-23, Menü und eine Zeile im Netzwerk

Zu einem Bildschirmfoto der Ansicht Personen, Netzwerk, grün markiert die Zeile „Liste, Netzwerk, Erwähnungen, Vergleichen“ mit einem Pfeil zu „Personen“ im Hauptmenü, gelb die beiden Zeilen darunter vom Umfang bis zur Personensuche:

> Hier mit einem Dropdown arbeiten, und alles, was gelb hinterlegt ist, das kann man irgendwie kompakter im User Interface zusammenführen, oder?

Folge: Die Darstellungen öffnen sich als Menü unter ihrem Gegenstand, die zwei Zeilen des Netzwerks sind eine, die Figur nutzt die gewonnene Höhe ([Aufbau](#gegenstände-darstellungen-und-auswahl)). Dass Orte und Zeit ebenso funktionieren und wie sich die gelben Elemente verteilen, schlug die koordinierende Session vor. Die Beschriftungen „1 Brief“ und „erster Brief“ in der Figur ersetzen den erklärenden Satz. Gebaut auf dem Zweig `work/2026-12-22`, vom Operator nicht gesehen.

### 2026-12-22, Ordnung der ganzen Anwendung

Nach dem Blick auf die Personenansicht:

> dasist die echte startseite dei dann auf github pages ist? hatten wir da nicht deutlich bessere ?

Zu zwei Bildern des Bereichs Zeit mit Jahre, Kalender, Chronik und Vergleichen:

> Das ist ein bisschen schwierig, wenn man hier Unternavigationen hat und auch den Vergleichbereich. Das verstehe ich nicht ganz.

> Ich glaube, wir müssen im Grundsätzlichen noch mal überlegen, wie wir das besser anordnen können für die Gesamtablikation, oder?

Zum Schritt „Briefe lesen“ im gezeichneten Vorschlag:

> Ich glaube, Briefe lesen. Was meinst du damit? Also ist das jetzt wirklich korrekt?

Danach die Richtung:

> vl müssen wir auch noch besser verstehen wie gewis mit korrespondenzen forschen? udn dann könen wir das ui besser ausabreitne wenn wir das schoal centred design besser ausgeabreitet udn spezfiiscier haben oder ?

> was kannst du in der wzsichen zeit tun=? mach das !

Offen. Der Umbau der Navigation und der Startseite ruht, bis Forschungssituationen aus Studien beschrieben und am Werkzeug durchgespielt sind. Der Vorschlag der Session bleibt bis dahin eine Hypothese: eine Navigationszeile ohne zweite Ebene, Zeit, Person, Ort und Thema als gleich aufgebaute Seiten, Vergleichen als Handlung am geöffneten Gegenstand, die Briefzahl der Auswahl rechts im Kopf als Weg zur Briefliste und von dort in die Edition. Der Vorschlag widerspricht [ADR-012](specification.md#adr-012-der-atlas-ist-die-einzige-arbeitsfläche), weil er die Übersicht des klassischen Explorers zur Grundlage nimmt. Entschieden ist darüber nicht. Gegen die Übersicht als ersten Schritt spricht die Rückmeldung der Fachleserin vom 2026-11-20 im [Journal](journal.md#open).

Zum Bau der ersten drei Folgerungen aus den [Forschungssituationen](research-situations.md), Personensuche, Nachbarbriefe und Hinweis zur Überlieferung:

> ja! ich willd ass wir am corresexpolrer deutlich weiterabeiten

Gebaut, lokal, vom Operator am Bildschirm nicht gesehen.

### 2026-12-22, Personenansicht und Explorer als Gattung

Auftrag, unabhängig vom vorhandenen Stand eine Oberfläche für Korrespondenzdaten zu denken:

> was wäör eine xzellentes  udn ivvoatives dunw sisenscahftlicehs wertvolles UI um auf CMKIF oder andern komplexeren korrespondenz daten aufegsetzt zu werden! und was will man wie dann anaylsieren!

Antwort auf das Bild zu Rudolf Meringer, mit dem die Personenansicht vorgeschlagen wurde:

> ja! das sit interessant! aber sit es perfekt? also will man damit arbeiten. und sit es generisch so für viele dante? also es ist vom stil her gut1 UND VON DER GRUND DESIGN1 WIR BRACUEHN ABER AUCH MEHR PRAGAMTISMUS UDN HABEN SCIEHR MEHRER FEATURES IM ui ZU INTERGIREN

Gebaut als [Profil einer Person](#eine-person-auf-der-zeitachse) in der vorhandenen Personenansicht, mit Suche, Filtern, Briefleiste, Korb, Export und geteiltem Link des Werkzeugs. Lokal, vom Operator am Bildschirm nicht gesehen.

Zur Einordnung des Werkzeugs, noch keine Entscheidung:

> CorrespExporer kann auch in ein explorer repo generalisiert werdne oder? weil crafter erzeugt daten und explorer analysier explroativ daten. also man könnte auch einen tei explorer machen oder ?

Vorschlag der Session: Der gemeinsame Kern wird herausgelöst, wenn ein zweiter Explorer mit echten Daten ansteht. Steht als offener Punkt in [plan.md](plan.md#warten-auf-den-operator).

### 2026-12-13, Zugang zu den Ansichten

> mach ein komplettes rework vom corresp explorer! udn schau das wirklich eien exzellente version onlien ist. udn es soll aber auch dei ganzen views die ich entwickelt habe beinahleten !

Teilweise gebaut. Der öffentliche Einstieg nennt seither die Ansichten des Hugo Schuchardt Archivs in einem Verzeichnis, Kalender und Chronik sind neu gebaut. Der Umbau der ganzen Anwendung ist offen.

Für das Ortsdetail gilt Regel 8. Beim Öffnen und bei der Rückkehr sollen Name, Briefzahl und Aktionen sichtbar und mit der Tastatur erreichbar sein. Das Öffnen eines Orts setzt noch keinen Filter.

### 2026-12-12, Orientierung im Bestandsvergleich

> Es muss irgendwie nicht so verschachtelt sein.

> Die Anzahl der Briefe und die Anzahl der Bestände, das hängt irgendwie in der Luft

Im lokalen Atlas entfällt das Untermenü „Weitere Ansichten“. Die Briefzahl steht beim Bestand. Die Wahl des Paars und die Zahl gemeinsamer Kennungen gehören zur selben Abbildung. Der markierte Bogen öffnet dasselbe Paar wie die Tastaturauswahl. Wer die Rollen aufklappt, erreicht die Belege beider Quellen. Die Gestaltung wurde im Browser geprüft. Die Abnahme dieser Integration steht aus.

### 2026-11-29 abends, Startseite, Übersicht und Ladezustand

> Die Seite kann aber den Footer ganz unten haben, und wir können das stärker zentrieren und damit einbauen. Es kann ein bisschen schöner ausschauen. Wir können ein bisschen mehr von der Fläche nutzen, und ich glaube schon, dass wir einen einheitlichen Header brauchen, zumindest später. Den sollten wir schon mit einberücksichtigen, oder? Oder was denkst du? Setze die verbesserte Startseite um.
>
> Wenn ich in den Personen hineinklicke, soll schon das aufgehen, und ich soll eine Übersicht haben, was ich dort überhaupt suchen kann. Ich glaube, ich brauche noch einen Ladebildschirm für die Autosuche, weil es jetzt nicht ganz klar war, dass das jetzt aufgeht. Das braucht also noch etwas. Das müssen wir also noch mal optimieren und verbessern. Das muss irgendwie geschmeidiger und besser funktionieren.

Dazu zeigten seine Bildschirmfotos eine Suche nach „Hugo“, die nur Personen mit dem Nachnamen Hugo fand. Maßstab: Seitenprinzip und Rückmeldung bei Wartezeit (Regeln zu Ladezuständen der UI-Praxis). Folge: Der Fuß steht unten, die Suche sitzt zentriert im oberen Drittel mit 72rem Breite, der gemeinsame Kopf erscheint auch auf der Startseite mit der Marke allein. Der Fokus im leeren Feld öffnet eine Übersicht mit den Größen beider Suchräume und je drei Beispielen. Treffer erscheinen sofort mit „zählt …“, ein Ring im Feld zeigt die laufende Zählung. Personen aus dem mitgelieferten HSA-Verzeichnis zählen zuerst, so steht Hugo Schuchardt bei „Hugo“ oben.

### 2026-11-29, Bestandssuche statt Beispiele

> Ich glaube, das sollte man weggeben, einfach. Wir brauchen hier für eine viel bessere Art und Weise, wie wir. Also, das kommt weg.
>
> Hier kommt das „Briefbestände suchen“ hin, mit einem eigenen UI-Element, das ein „Briefbestände suchen“ ist: eine Volltextsuche, mit der man direkt mit der Koris Search API kommunizieren kann, aber auch gleich sieht, wie man sie auch explorieren kann. Quasi eine Darstellung, eine Art Eröffnung über die API. Und das mal ausarbeiten.

Nach der ersten Skizze:

> Das geht auf jeden Fall in die richtige Richtung. Hier passiert mir aber ein bisschen zu viel. Lass uns das optimieren.

Zur vereinfachten Skizze:

> setze das alles um!

„Koris Search“ meint correspSearch (Spracheingabe). Folge: [Bestandssuche im Einstieg](#bestandssuche-im-einstieg). Die vereinfachte Skizze verzichtet auf Jahresfelder, Optionsfelder mit Zahlen, den Kasten der API-Abfrage und Gruppenüberschriften. Eine erste Fassung fragte lobid live ab und fand bekannte Personen nicht, weil lobid nach Namensähnlichkeit sortiert. Auf seine Freigabe („ja, push und lobid-index bauen“) ersetzt seither ein mitgeliefertes Register den Live-Abruf.

### 2026-11-29, Werkzeuglogo im Atlas-Einstieg

> Hier muss eigentlich das CorrespExplorer-Logo sein und nicht das Digital Humanities Craft-Logo.

Bezug war der Titel des Atlas-Einstiegs. Folge: Der Titel zeigte eine verkleinerte Kopie des archivierten Werkzeuglogos (`docs/assets/correspexplorer/`), bis der Umbau `e39ae64` sie wieder entfernte, ohne dass ein Wort von ihm dazu festgehalten ist. Heute bindet keine Seite das Logo ein, die Kopie liegt noch im ausgelieferten Ordner. Urheber und Lizenz des Logos sind weiterhin nicht belegt und vor einer Veröffentlichung zu bestätigen ([plan.md](plan.md)).

### 2026-11-29, Symbolaktionen im Atlas

> Ja, zieh das jetzt durchs ganze Projekt. Schau bei Zeit, Raum-Zeit und Briefwechsel, wo Icons mit Tooltips Text ersetzen können, räum die doppelten Bedienelemente weg und zeig mir die lokale Vorschau.

Folge: Die drei Atlas-Ansichten nutzen dieselben Symbolaktionen. Die doppelte Jahreswahl im Zeitprofil und die zusätzlichen Hauptüberschriften sind entfernt. Die Belegaktionen bleiben lesbar. Die [Prüfung](testing.md#symbolaktionen-und-dichte-im-atlas) bezieht sich auf den gerenderten Stand.

### 2026-11-29, Platz und Beschriftungen in der Raum-Zeit-Ansicht

> Alles, was ich hier jetzt gelb markiert habe, sind mir zu viele Strukturen, zu viel Text.
>
> - Besser mit Icons arbeiten, Dinge zusammenführen.
> - Das User Interface noch mal auf Redundanzen checken.
> - Mehr Platz für die Visualisierung nehmen.
> - Sich besser überlegen, wie wir die Briefdaten anzeigen, wahrscheinlich besser über Tooltips.
> - Die Grafik braucht mehr Platz und soll wirklich einen großen Teil auch einnehmen, also den Hauptteil.
> - Vielleicht müssen wir diese 3D-Karten-Zeitgrafik auch mit einer besseren Technologie machen, wo wir die Dinge noch besser dynamischer anpassen können.

Folge: Der Operator gab den Entwurf für die lokale Graz-Ansicht frei. Die Briefnachweise öffnen unter der Grafik, die Jahresauswahl zeigt zunächst eine Vorschau. Die Projektion bleibt im vorhandenen SVG- und Canvas-Renderer.

„Ich will 1913 bei beiden Briefwechseln gezielt öffnen können, ohne dass wieder eine Menüebene dazukommt.“

„wobei hadny version nciht der schwerpuntk ist sondenr wirklich den promptotpying prozess zum näcshtne proptoype abzubilden und der soll wirklich konzeptuell einen mehrwert haben!“

Im Briefwechselvergleich ist das Jahr die gemeinsame Auswahl. Beide Reihen sollen im gewählten Jahr die Briefe von und an Schuchardt ausweisen, mit einem direkten Zugang zu den Belegen je Partner. Der Jahreslink hält diese Fragestellung für die Vorführung fest. Die [Forschungsaufgabe](project.md#ein-jahr-in-zwei-briefwechseln) dokumentiert, wie die Auswahl aus der Arbeit am ersten Vergleich entstand.

„Ein Brief, daneben zuerst die Karte, und dann kann ich bei demselben Brief zwischen Orten, Personen und Zeit wechseln.“

Umgesetzt auf der Startseite. Der Ansichtswechsel erhält die Brief-ID.

2026-11-28, zum Kopf der Netzwerkansicht: „hier sidn zu viele ebenen und zu viel unruhe!“

Folge: Die Personennavigation erhält Textreiter. Netzwerkstufen und Sprachfilter öffnen sich gemeinsam auf Wunsch.

2026-11-28, zur Briefansicht: „Und hier ist ja eigentlich nur eine Liste. Das ist keine Informationsvisualisierung.“ Zur Oberfläche: „Mir kommt es ein bisschen zu überladen vor.“

Folge: Die Jahresauswahl erhält einen Briefkalender mit Zugang zu den Belegen. In den Registern stehen Suche und Sortierung nebeneinander, soweit der Platz reicht. Die Suche bekommt eine begrenzte Breite, Kopf und Seitenleiste eine feine Trennlinie. Die Abnahme erfolgt an der lokalen Fassung.

2026-11-28, zum Personenkreis: „Zeit und die Anzahl: Diese Achsen müssen noch irgendwie klarer formuliert werden“. Zu den Themen: „Bei der Tree Map bin ich mir noch nicht ganz sicher.“

Folge: Der Kreis soll in den verfügbaren Ausschnitt passen und dort vergrößerbar sein. Die Themenanteile sollen auch die kleinen Themen einzeln zeigen.

### 2026-11-13 und 2026-11-14, Iteration an den Briefen von Stefan Zweig Digital

> Wir können den CorrespExplorer in dieser Phase jetzt nochmal extra optimieren und genau anpassen und customizen, sodass er mit diesen Zweigdaten auch wirklich sehr gut umgehen kann. Das heißt: wirklich die Views nochmal durchdenken, anpassen, implementieren und umsetzen

Folge: Parser für Briefsätze, Zusammenführung nach Signatur, Merkmale der Überlieferung in allen Ansichten. Am Bildschirm.

> Ich möchte das, was wir haben, auch am Design und dem User Interface verbessern und optimieren und auch refactorn an dieser Stelle. Wir sollten uns dann wirklich überlegen: Wie können wir das evolvieren?

Folge: Refactoring in Ansichtsmodule, Umbau von Farbrollen und Listen. Am Bildschirm.

> Ich möchte bei den Zweigbriefen, die wir hier alle verarbeiten möchten, das in allen Views durchgehen. Das heißt, du sollst Software und Subagents da hinschicken, die wirklich den Browser mit konkreten Aufgaben bedienen. Die sollten uns dann immer wieder Feedback geben, ob das jetzt wirklich besser geworden ist.

Folge: zwei Runden Aufgabenprüfung durch Browser-Agenten, seit 2026-11-14 der feste Aufgabensatz ([testing.md](testing.md#feste-aufgaben)). Arbeitsweise, kein Bildschirmelement.

Festgehaltene Vorlieben aus dem Auftrag: wenige Ebenen, nichts hinter Aufklappern, was man braucht, ist sichtbar oder über einen Filter erreichbar. Folge: Regeln für Briefsätze (Normalfall unmarkiert, Merkmale als Filter). Am Bildschirm.

### 2026-11-14, Gliederung, Startseite, Datenprüfung und Arbeitsfläche

> Warum sind hier zwei Ebenen, und es sind ein bisschen viele Strukturen, oder? Auch hier haben wir das Problem, dass wir zu viele Ebenen haben. Warum wird so viel Fläche nicht verwendet? Sind es nicht ein bisschen zu viele Fuse? Es sind sehr viele Fenster. Das heißt: Was würde man sinnvoll zusammenführen können, und wo kann man jetzt etwas lernen?

Folge: Kopfzeile nach Gegenständen statt zwölf Ansichten nach Technik, Schalter im Kopf der Ansicht. Am Bildschirm.

> Also hier fallen mir auch wieder zu viele Ebenen ein. Also, ich finde, wir haben zu viele Strukturen, auch in der Sidebar, und auch zu viele Ebenen. Die Cards oben (Datensatz, Briefe, Personenorte) sind ein bisschen sehr mächtig. Brauchen wir hier wirklich Untertitel, also Datensatz, Filter, Zeitraum? Wir wollen das User-Interface mehr sprechen lassen.

Folge: Seitenleiste ohne sichtbare Überschriften, Kacheln ausgeblendet. Seit 2026-11-29 durch die beschriftete Filterseitenleiste ersetzt.

> Ich glaube, wir können die Startseite insgesamt ein bisschen innovativer machen und so, dass alles auf einer Seite sichtbar ist, oder?

Folge: Startseite auf einem Bildschirm, später durch die Startfigur ersetzt. Am Bildschirm als Startseite aus dem Bestand zusammengesetzt.

> Ich würde den Feature-Demosatz weggeben und da eben den Stefan-Zweig-Datensatz nehmen, damit wir den quasi nochmal ausarbeiten, statt dem Tutorial oder zusätzlich zum Tutorial. […] Also, wir arbeiten das Tutorial nochmal sauber aus, und wir fügen quasi Stefan Zweig als Beispiel hinzu.

Folge: Stefan Zweig Digital als drittes Beispiel, nur wo lokal eingebunden, weil die Daten keine Lizenz nennen (Entscheidung der bauenden Session). Das Tutorial ist nicht neu ausgearbeitet und hat die Startseite auf seinen späteren Auftrag hin verlassen. Teilweise am Bildschirm.

> Warum ist 3 + 3 > 7? Was kann man hier noch optimieren und klarer machen? Ist es klar, nach welchen Kriterien ich sortieren kann? Sind das alles Sprachen? Wird das Aufklappen der weiteren Sprachen wirklich sehr gut umgesetzt? Warum haben manche dann nur Grau? Wie kann man das lösen, grundsätzlich, weil wir unterschiedliche Daten hier reinbekommen? Ein bisschen generalisierter: Warum nur die Kategorien, warum nicht andere?

Folge: Cluster der Karte zählen Briefe, die Sprachliste klappt, wo die Farben enden. Kategorien aus den Daten abzuleiten ist nicht gebaut ([plan.md](plan.md#datenlage-und-vergleich)). Teilweise am Bildschirm.

> Ich bin der Meinung, dass hier viel mehr von der Seite genutzt werden kann. Ich könnte mir vorstellen, alles an Informationen in eine seitliche Sidebar zu legen, schon wie wir das gehabt hatten. Der Staat erschlägt einen ja ein bisschen. Wieso kann im Staat nicht auch eine Übersicht über die Fuse sein, quasi kleine Bereiche? Wir haben jetzt Briefe, Personenorte und Zeit als Bereiche. Diese vier Bereiche sollten quasi vier Quadranten sein, wo ich auch schon sehe: Das sind die Visualisierungen. Dort kann ich dann tiefer hineingehen, und ich sehe schon mal eine Art aggregierte Form des Wissens von dort. […] Wo gibt es einen Bereich, wo alle Metadaten zu dem Datenbestand genannt sind […]? Quasi die aggregierten Metadaten.

Folge: Startansicht als Arbeitsfläche aus Grafiken, die einander filtern, die Metadaten des Bestands in einer Spalte. Seither durch das Dashboard ersetzt, die Metadaten stehen unter „Bestand und Datenlage“ in der Filterseitenleiste.

> Also, ich hatte schon erwartet, dass wir viel mehr mit Informationsvisualisierungen arbeiten, die die Daten aggregieren und dann sozusagen in die Teilansichten kommen. Hier erscheinen mir Briefe und Personen so klassische Katalogansichten. […] Ich komme zu den Daten und den Metadaten, und dann möchte ich aber eigentlich eher mit Informationsvisualisierungen arbeiten, die wirklich einen großen Teil dieses Tools einnehmen.

Folge: Arbeitsfläche, später die vier großen Ansichten mit dem Briefauszug. Briefe und Personenliste stehen weiter als Darstellungen. Teilweise am Bildschirm.

> Es ist sehr viel blau. Können wir hier nicht einen Stacked Bar Chart machen? Was kann man im User Interface noch verbessern? Ich würde eher erwarten, dass ich hier auf der Sidebar diese Ansicht filtern kann. Die Forschungspfade finde ich eigentlich gar keine gute Idee. Das schaut mir, das versteht keiner. Warum nicht gleich direkt in die Daten gehen? Und alle Forschungspfade waren quasi nur der Gedanke, dass wir alle Forschungs-User-Stories entwickeln. Alle diese wollen wir mit diesen Views, die wir haben, umsetzen. Vielleicht müssen wir alle Views nochmal evoluieren und deutlich ausbauen und vielleicht noch einen weiteren View hinzusetzen, damit alle Forschungspfade mit diesen Views bearbeitbar sind.

Folge: Zeitleiste der Startansicht nach Sprache gestapelt, Seitenleiste auf der Startansicht, Forschungspfade aus der Oberfläche genommen, ein Feld Themen. Die Zuordnung jeder Story zu einer Ansicht steht seit 2026-11-14 in [specification.md](specification.md). Die Maschinerie der Pfade hat das Refactoring vom 2026-11-15 aus dem Code entfernt. Am Bildschirm.

> Und wo ist die Kartenansicht? Die war eigentlich eine Kernkomponente des ganzen Projektes.

Folge: Die Karte steht unter Orte, für Bestände mit Koordinaten. Für Stefan Zweig Digital fehlt sie, weil die Quelle keine Ortskennungen enthält ([plan.md](plan.md#orte-und-raum-zeit)). Am Bildschirm für das HSA.

> Auch die Chronik […] Das gefällt mir jetzt noch nicht. Da müssen wir noch einiges überarbeiten und verbessern. Einige Dinge waren früher besser. Also, ich glaube, wir haben das ein bisschen sehr krass eingedampft. Und diese Unterviews, Zeit, Chronik oder so, das ist ein bisschen schwer zu finden. Das muss irgendwie oben schon ein Dropdown sein, damit ich das wirklich gleich da sehe, also dass ich das immer sehen muss.

Folge: Menü unter jedem Reiter, zwischenzeitlich durch eine zweite Zeile ersetzt, seit dem [23. Dezember 2026](#2026-12-23-menü-und-eine-zeile-im-netzwerk) wieder ein Menü. Die Chronik ging in die Zeitansicht auf und ist seit dem 13. Dezember 2026 wieder eine eigene Darstellung, ohne Porträts und Lebensbalken. Was ihm früher besser gefiel, hat er nicht benannt.

> Wir wollen wirklich ein innovatives, sehr spannendes User-Interface haben, das wirklich alle Dimensionen abbildet. Wir wollen das wirklich professionell umsetzen.

Folge: Entwurf der vier großen Ansichten über einer Auswahl. Am Bildschirm, nicht abgenommen.

### 2026-11-14, nach der Arbeit am Parser

> aber können wir das nicht professionalisieren. wir haben doch beim gossip schon viel gelernt. also was waren die guten views. Wir brauchen auf jeden Fall etwas mit Netzwerk, mit Karte, Space-Time, die Themen. Irgendwie kommt mir vor, dass wir den [CorrespExplorer] vielleicht noch besser denken können. Ich glaube, dass wir den innovativer denken können.

Folge: die vier großen Ansichten Netzwerk, Karte, Raum-Zeit und Themen ([plan.md](plan.md#richtung)). Alle vier am Bildschirm, nicht abgenommen. Die Form des Netzwerks bezweifelt der Operator.

Auf den Vorschlag, den Entwurf auf vier große Ansichten umzuschreiben und die Raum-Zeit-Ansicht zuerst zu bauen: „ja. oder besser mit subagents!“

Folge: Bau von Raum-Zeit und Korrespondenzkreis durch je einen Subagenten. Arbeitsweise.

> Das finde ich jetzt wirklich sehr gut, aber vielleicht können wir das noch optimieren und verbessern. Und vielleicht könntet ihr es auch noch irgendwie performanter machen.

Folge: Raum-Zeit auf einer Zeichenfläche. Am Bildschirm.

> hier wäre es gut, wenn ich die Karte darunter sehe, und es sind ein bisschen viele Kugeln, die sich überschneiden.

Folge: Länderumrisse auf der Grundfläche, Profile je Jahr statt Kugeln. Am Bildschirm.

> Bei den Orten: Das ist eigentlich ganz cool, aber es sollte klar sein, dass man vielleicht einen Button braucht, damit man gleich die Ansicht von oben auf die Karte wieder hat. Man sollte irgendwie genau wissen, dass die Visualisierung dann sagt, dass man sie dann auch drehen kann. Es muss auch irgendwie klar sein, was diese Achse dann ausdrückt. Und können wir mit Farben auch noch arbeiten? Jetzt ist einfach alles nur immer blau.

Folge: Knopf „Karte von oben“ unter drei festen Blickrichtungen, Drehhinweis, Achsentitel, Sprachfarben. Am Bildschirm.

Auf die ausgezählten Möglichkeiten: „ja, färbe die Säulen nach der Sprache“.

Folge: Profile in der Farbe der häufigsten Sprache je Jahr. Am Bildschirm.

> Ja, diese Netzwerke, die schauen immer so aus. Ich bin mir nicht sicher, ob das wirklich die beste Netzwerkvisualisierung ist. Das können wir hier noch optimieren und verbessern. Und diese Auswahl zwischen Liste, Netzwerk und Vergleichen sollte irgendwie präsenter sein. Ich glaube, dass wir hier wieder zu viele Ebenen auch haben. Also im Bild 24 von 282 im Briefwechsel: Das sollte noch besser irgendwie integriert werden.

Folge: Korrespondenzkreis statt zweier Bögen, der Schalter der Darstellungen neben dem Titel, die Zahlen der Stufen im Stufenschalter, seit `7e04269` mit den übrigen Bedienelementen des Kreises in einer Zeile über der Figur. Am Bildschirm, ob die Zahlzeile damit integriert ist, hat niemand geprüft.

> Vielleicht könnten wir hier mit einer sehr innovativen, kreativen und ästhetisch anspruchenden Visualisierung die Funktion oder eine besondere Funktion des [CorrespExplorer] darstellen. Wir überlegen uns, was das Coolste wäre: dass wir alles, was wir hier im Screenshot haben, zusammenführen in eine ästhetisch anspruchende Informationsvisualisierung. Die vermittelt, was der [CorrespExplorer] alles kann und welche Art von Daten man damit darstellen kann. Sie berücksichtigt wirklich das Datenmodell von [correspSearch] auch gleich direkt und die dementsprechenden Erweiterungen, weil Hugo [Schuchardt] ja einen weiteren Datenbestand hat.

Folge: die Startfigur in drei Bändern, seither aus dem Bestand zusammengesetzt und ohne sichtbare Bandnamen ([Startseite](#startseite)). Am Bildschirm.

Auf die Frage, ob CorrespExplorer das Sichtwerkzeug für das gemeinsame Briefmodell von GOSSIP werden soll: „ja das sollten wir auch gleich zusammen denken! da wollte ich hin“.

Folge: neue Ausrichtung des Projekts ([project.md](project.md)). Das Werkzeug liest noch keine Aussagen, nichts davon steht am Bildschirm.

### 2026-11-14, zum Korrespondenzkreis

Der Satz ist so überliefert, wie die koordinierende Session ihn weitergab, mit ihren Auslassungen:

> Ich glaube, die Form von Netzwerk passt noch nicht ganz … was hier überhaupt in Beziehung gestellt wird

Folge: Ein recherchierender Agent untersucht, welche Netzwerkvisualisierungen zu Briefdaten passen. Ergebnis in [network-figures.md](network-figures.md), am Bildschirm unverändert der Korrespondenzkreis.

### 2026-11-14, spät: Raum-Zeit, Filter, Zeit, Briefliste, Startseite

Der vollständige Satz zum Korrespondenzkreis, wie der Operator ihn gab:

> Ich glaube, die Form von Netzwerk passt noch nicht ganz. Also, wir müssen uns noch mal überlegen, was hier überhaupt in Beziehung gestellt wird. Wir haben ja dann auch dieses GOSSIP-Projekt. Dort gibt es sicher irgendwelche Netzwerkinformationen. Also, wir müssen da noch mal genauer verstehen, welche Arten von Netzwerk-Visualisierungen für die Art von Daten wirklich Sinn machen und was man dafür für Daten braucht. Mache auch Web-Suchen dazu. Ich glaube, das ist eine Forschungsfrage, sozusagen, damit wir wirklich sinnvolle Netzwerk-Visualisierungen erzeugen können.

Folge: die Recherche in [network-figures.md](network-figures.md). Am Bildschirm unverändert der Korrespondenzkreis, die Entscheidung liegt bei ihm.

> Ich glaube, die Visualisierung müssen wir noch ordentlich durchtesten: diese Space-Cube-Visualisierung, auch mit Tipps, und uns sozusagen in ihrer Bedienung evaluieren. Die Idee ist sehr gut, aber es ist ein bisschen schwierig zu bedienen

Folge: unabhängige Bedienprüfung an zwölf Aufgaben und die Korrekturen daraus. Am Bildschirm, der Aufgabensatz lief danach nicht erneut.

> Ich glaube, diese Buttons sollen irgendwie besser positioniert werden. Das ist irgendwie wichtig.

Folge: die drei Blickrichtungen der Raum-Zeit-Figur stehen in der Figur oben links. Am Bildschirm.

> Das mit den Filtern ist eh gut, aber es ist sehr streng, und man vergisst das ab und zu. Also, das muss auch irgendwie noch klarer sein, damit man weiß, dass in der Visualisierung etwas eben eingefiltert ist.

Folge: Titel in der Auswahlfarbe, Linie am oberen Rand der Hauptfläche, getönter Block „Gefiltert nach“ in der Seitenleiste. Heute stehen die Filter als Marken im Arbeitskopf und die Zahl am unteren Rand ([Auswahlzeile](#auswahlzeile)).

> Und können Liste und Vergleich nicht irgendwie zusammengeführt werden? Das ist ein bisschen zu viel Funktionalität.

Folge: nicht begonnen ([plan.md](plan.md#zurückgestellt)).

Zur Themenansicht: „braucht man das? Kann man das nicht irgendwie besser visualisieren? Das ist ein sehr behäbiges Interface.“

Folge: die Themen als eine Figur über die Zeit, später durch Raster und Anteile ersetzt.

Zum Block des Bestands, zur Arbeitsfläche und zur Briefliste, je auf einem Bildschirmfoto: „das kann man optimieren oder?“, „das kann man auch optimieren oder?“, „und das?“

Folge: knapper Block, Startansicht als Dashboard kleiner echter Ansichten, Briefliste mit Jahresgruppen und Jahresprofil. Am Bildschirm.

> Es gibt ja viele Untermenüs, also muss man ja ein bisschen durchklicken. Das finde ich fast ein bisschen zu aufwendig. Und die Chronik kann sicher auch noch optimiert werden. Da gibt es sicher noch, dass man das irgendwie übersichtlicher macht und damit Datenbestände besser abbilden kann. Und wieder haben wir zu viele Ebenen drin, oder?

Folge: Zeit als eine Ansicht ohne Untermenü. Seit dem 13. Dezember 2026 stehen Jahre, Kalender und Chronik wieder nebeneinander ([Zeit](#zeit)), am 2026-12-22 nannte er diese Unternavigation schwierig.

Zur Startseite als Figur, erste Fassung: „Also, da sind keine Bilder, das sind schon die echten Visualisierungen. Das ist eine sehr gute Idee. Da haben wir quasi so eine Art Dashboard der Visualisierungen.“

Zur Startseite nach der Schärfung, über die koordinierende Session weitergegeben, „Übersichtszeiten“ ist als „Übersichtsseiten“ zu lesen:

> Das ist schon gut, das ist wirklich kreativ, aber ich glaube, wir können es nach wie vor verbessern. Zum Beispiel: Die Linien müssen noch irgendwie klarer sein, das Bar-Chart könnte irgendwie interessanter ausschauen. Es ist ein bisschen sehr dicht, und es ist wirklich sehr voll, das Ganze. Es ist nicht ganz klar, dass ich bei Hugo [Schuchardt] da was auswählen kann. Das sind so meine Wahrnehmungen gerade. Bei Hugo [Schuchardt] haben wir schon interessante Visualisierungen, aber auch das ist ein bisschen zu überladen. Es gefällt mir schon ganz gut. Wenn wir das, was wir hier haben, noch optimieren können, wäre es super. Und vielleicht sollten wir auch diese Übersichtszeiten an die jeweiligen Daten anpassen, denn wenn ein bestimmter Aspekt der Daten nicht vorhanden ist, funktionieren bestimmte Visualisierungen nicht. Das heißt, sie sollten von ihrem Wissen auch dynamisch sein. Weißt du, was ich damit meine?

Folge: gebaut. Die Startfigur wird aus dem zusammengesetzt, was ein Bestand enthält, statt ein festes Raster zu füllen (`start-compose.js`).

Zur Startansicht des Explorers als Dashboard, über die koordinierende Session weitergegeben, „BASC, Geschrieben“ steht für die Themenzeilen Baskisch und eine weitere:

> Also, das geht auf jeden Fall in die richtige Richtung. Auch jetzt ist es noch ein bisschen zu voll. Wo können wir das, was wir hier haben, noch mal optimieren und verbessern? In User Interfaces, im Design. Ich könnte mir vorstellen, dass die Sidebar noch kompakter ist, mit mehr Icons und Tooltips arbeitet und damit ein bisschen schmäler wird. Dann haben die Visualisierungen ein bisschen mehr Platz. Den mittleren Teil mit den Legenden können wir vielleicht besser zusammenführen. Vielleicht kann sie eine bestimmte Funktion beim Filtern von der Zeit übernehmen. Dieses Selektieren ist natürlich wirklich sehr gut. Das muss ja bei den Userinnen und Usern gleich beim Start klar sein, dass sie das tun können. Bei BASC, Geschrieben, Spanisch, Französisch, Biografisch usw.: Warum ist sonst immer alles nur blau? Kann man bei der Grafik, beim Netzwerk und bei den Themen das noch verbessern? Dann kann man die Anzahlen, also die Briefpartner, die Orte (286 von 774), noch irgendwie besser machen. Nochmal schauen, wo es vielleicht Redundanzen gibt. Zum Beispiel die Briefe links unten, die Anzahl: Vielleicht kann man das dort, wo die Filter sind, irgendwie zusammenführen, sodass man bei den Filterinformationen das noch besser hat, damit das noch besser zusammenspricht. Aber das geht auf jeden Fall in die richtige Richtung. So ist das wirklich cool.

Folge: gebaut in `b189cb5` und danach. Legende als Sprachfilter, schmale Schiene, Farbe in Kreis, Karte und Themen, einheitliche Zählangaben. Der eine Ort für Filterzustand und Briefzahl besteht heute nicht mehr ([Abweichungen](#abweichungen-am-2026-12-22)).

Zur Startansicht des Explorers nach dem Straffen (schmale Schiene links, Zeitdiagramm mit Griffen an beiden Enden, der Sprachbalken mit seinen Namen als Legende, die Zahlen von Personen, Orten und Themen als Überschriften, Kreis und Karte nach Sprache gefärbt), über die koordinierende Session weitergegeben: „Ja, das finde ich gut.“

Folge: Zustimmung zu diesem Stand der Startansicht, festgehalten mit dem Commit, der auf diesen Eintrag folgt. Sie gilt dem, was das Bild zeigte, am Hugo Schuchardt Archiv bei rund 1840 Pixel Breite. Sie gilt keiner anderen Ansicht und ist keine Freigabe zum Push. Schmale Schiene, Legende als Sprachbalken, Farbe nach Sprache in Kreis, Karte und Themen und die Zahlen als Überschriften entfallen von hier an nur auf sein Wort. Offen aus demselben Bild, als Befund der koordinierenden Session: Die Themenzeilen zeigen drei Farbfamilien, und nichts sagt, was Grau und Violett bedeuten. Die Zahl der Briefe steht allein in der Fußzeile, die drei anderen Zahlen als Überschriften.

Zur Zeitansicht, gefiltert auf einen Ort und einen Zeitraum, über die koordinierende Session weitergegeben:

> Auch das geht definitiv in die richtige Richtung, aber auch hier sind gerade viel zu viele Ebenen. Es ist zu viel Struktur, und Sachen mit Ausklappen sind irgendwie unpraktisch. Können wir das jetzt auch noch mal vereinheitlichen mit dem anderen Feedback, das wir haben?

Folge: die [gemeinsamen Regeln aller Ansichten](#gemeinsame-regeln-aller-ansichten) und ein Durchgang über Start, Briefe, Zeit, Themen, Personen und Orte. Die geteilten Teile (`selection-ui.js`, Auswahlzeile, `revealLetters()`, `renderDataTable()`) und der Durchgang über die Ansichten sind gebaut (`7e04269`, `65ea4b8`), vom Operator nicht gesehen. Fragen daraus stehen in [plan.md](plan.md#warten-auf-den-operator).

Zur Themenansicht, gefiltert auf einen Ort und einen Zeitraum, über die koordinierende Session weitergegeben, „Verhandeltliche“ ist ein Diktatfehler, vermutlich für „Vorhandene“:

> Auch die Themenseite geht in die richtige Richtung, aber es scheint mir auch hier noch ein bisschen zu viele Strukturen zu geben. Wie können wir das Verhandeltliche verbessern? Und wäre es nicht sinnvoll, wenn diese Bereiche, diese Polygone, die hier gefunden werden, in Relation zu allen sind? Vielleicht ist hier eine Tree Map oder so etwas besser?

Zur Startseite nach dem Zusammensetzen aus dem Bestand, Tutorial gewählt, über die koordinierende Session weitergegeben. Der erste Satz ist die erste ausdrückliche Zustimmung zu dieser Seite, der Rest sind Aufträge:

> Das finde ich ehrlich gesagt jetzt schon sehr gut. Was jetzt aber ist, ist, dass der Tutorial-Bestand irrsinnig langweilig ist im Vergleich zum Hugo-[Schuchardt]-Archiv. Ich würde sagen, das Hugo-[Schuchardt]-Archiv ist der Default-Eintrag, und das Tutorial wird komplett entfernt.
> weg:
> * Dieser Bestand trägt keine Angaben aus TEI-Briefsätzen wie Poststempel, Anschrift und Signatur. .. diese zeile
> * "Kern des CMIF"
> * Kern des CMIF --> das muss anders gelöst werden und und die beiden Beispiele Hugo [Schuchardt] und Stefan Zweig werden zusammengeführt, quasi in ein Element mit eigenen Daten geladen. Irgendwie muss das besser noch integriert werden mit dem Bestand.
> * Wer schrieb wem, wann und von wo: CorrespExplorer zeigt die Metadaten einer Korrespondenz als Liste, Karte, Zeitleiste und Netzwerk. --> Diesen Text vielleicht noch optimieren und verbessern? So haben wir mit dem Icon jetzt zweimal CorrespExplorer oben. Das ist also Redundanz, das heißt, wir können das besser machen.
> Experiment: ein Forschungsprototyp, mit Coding-Agenten nach Promptotyping entwickelt, kein betreutes Produkt. Ergebnisse vor der Weiterverwendung prüfen, Rückmeldungen in die Issues. --> Das kommt in einen sauberen Header und in einen sauberen Footer, einen, der sozusagen meinen Projekten entspricht. Damit das wirklich tip top passt

Folge: gebaut in `d38b4c8`, von ihm nicht gesehen. Das Hugo Schuchardt Archiv als erster Bestand, das Tutorial aus der Startseite, die Bandnamen und die Zeile über Fehlendes entfallen, die Wahl des Bestands und das Laden eigener Daten in einem Element, der Satz ohne den Namen, Kopf und Fuß nach der Form seiner Projektseiten. Tour und Einstieg des Tutorials hat das Refactoring vom 2026-11-15 entfernt, die Datei des Tutorials bleibt als Testdatei.

Zum Aufbau des Explorers, über die koordinierende Session weitergegeben, eine Frage mit klarer Neigung und noch kein Auftrag zum Umbau:

> Ich finde, beim CorrespExplorer könnten Briefe und Personen viel mehr aufgebaut sein. Ähnlich also, ich finde, so wie das bei Briefen oben die Top-Navigation ist, soll es ja auch bei Personen und Orten einheitlicher sein. Jetzt finde ich, dass wir diese Indexinformationen vielleicht irgendwie zusammenführen können. Können wir Briefe, Personen und Orte sinnvoll in eine Ansicht zusammenführen, weil wir sozusagen nach Personen und Orten dort gleich filtern könnten oder so, damit wir keine Redundanzen haben?

Folge: Antwort im Chat und eine kleine echte Fassung am Hugo Schuchardt Archiv neben den bestehenden Ansichten, im selben Durchgang wie die gemeinsamen Regeln. Nichts Bestehendes entfällt vor seinem Vergleich. Derselbe Schritt löst seinen früheren Wunsch, Liste und Vergleich zusammenzuführen. Nicht gebaut.

An alle laufenden Projekte, über die koordinierende Session weitergegeben: „wir wollen nun überall dafür sorgen dass die promptotyping skills durchgeführt werden. überall: kuratieren, destillieren, refactoren, handoff“.

Folge: am nächsten stabilen Stand in dieser Folge, jeder Schritt mit eigenem Commit: distillieren, kuratieren, refactoren, übergeben. Die Distillation lief am 2026-11-15 als erster Schritt.

Zu den drei Fassungen der Themenansicht, nach dem Vergleich am Bildschirm: „Raster als Hauptfigur, Treemap als Anteile daneben“.

Folge: Entscheidung des Operators. Das Raster aus Themen und Jahren ist die Themenansicht, die Treemap steht als „Anteile“ daneben, der Verlauf als Kammlinie entfällt. Gebaut in `7cbe3c3`, die Anteile als zweite Figur hinter einem Schalter, den Endstand hat er nicht gesehen.

Folge zur Themenansicht davor: Zwei kleine echte Fassungen am selben gefilterten Bestand, eine Treemap und ein Raster aus Themen und Jahren auf gemeinsamer Skala, zur Wahl nebeneinander. Die bestehende Ansicht bleibt bis zu seiner Entscheidung.

### 2026-11-16, Zählgröße bei den erwähnten Personen

Auf die Frage der Research Coordination „Soll die Startseite die Zahl der erwähnten Personen behalten?“ antwortete der Operator im Chat:

> nein

Folge: Die Startseite nennt bei „Erwähnte Personen“ die Zahl der Briefe, die mindestens eine Person erwähnen, wie US-40 es verlangt. Gebaut, vom Operator nicht gesehen.

### 2026-12-22, Zählgröße bei erwähnten Orten und Themen

Der Alternativtext der Bestandsvorschau (`#model-text`) nennt bei „Erwähnte Orte“ und „Themen“ die Zahl der Briefe mit mindestens einem solchen Eintrag, damit alle drei Erwähnungen dasselbe zählen. Der Operator hatte am 2026-12-22 allgemein freigegeben, aus einer vorgelegten Fragenliste umzusetzen, was sicher mit Ja zu beantworten ist. Die Session wählte diesen Punkt aus, einzeln bestätigt hat er ihn nicht. Die sichtbare Figur zeigt nur Orte, Personen und Zeit, die Erwähnungen erscheinen dort seit der Umstellung auf diese drei Reiter nicht, auch „Erwähnte Personen“ nicht. Ob sie sichtbar werden sollen, ist offen.

### 2026-11-28, Zusammenspiel der Explorer-Übersicht

> Das ist schon auch interessant, dass wir das jetzt vielleicht nicht einbauen sollten, aber nicht vergessen, wie hier diese Visualisierung zusammenspielt. Das war schon cool auch.

Die [Startansicht des Explorers](#startansicht-des-explorers) dokumentiert das Zusammenspiel als Entwurfsreferenz für spätere Fassungen.

### 2026-11-28, Kartenfläche und Grundkarten im Atlas

> Ich glaube, mit der Karte können wir noch mehr Platz nutzen. Vielleicht sollten wir noch eine optimierte und verbesserte Bibliothek nutzen, damit das auch besser ausschaut und damit wir unterschiedliche Karten hineinschalten können.

Die [lokale 2D-Karte](atlas.md#2d-karte-im-lokalen-atlas) füllt den Arbeitsbereich und bietet die detaillierte Grundkarte und Briefbelege direkt an der Karte. Die Bildschirmabnahme durch den Operator ist offen.

### 2026-11-28, Raum–Zeit als räumlicher Arbeitsbereich

> Wichtig ist auch die 3D-Ansicht, die wir dann eher haben, oder? Diese Karte alleine finde ich jetzt noch nicht so spektakulär.

Der lokale Atlas führt Schrägansicht und Draufsicht im selben räumlichen Arbeitsbereich. Die Auswahl und der Briefbeleg bleiben beim Wechsel erhalten. Der [Ortsvergleich](atlas.md#ortsvergleich-in-raum-und-zeit) gibt der Ansicht eine Aufgabe, an der sich der Entwurf prüfen lässt.

### Entscheidungen des Operators ohne wörtlichen Satz

Diese Entscheidungen stehen im Journal mit ihrem Tag und sind hier nur mit ihrer Wirkung genannt: die Palette aus dem Logo bleibt (2026-11-14), die Einstiegskacheln der Übersicht entfallen (2026-11-14), der Brief-Dialog bleibt vollständig (2026-11-14), die Forschungspfade verlassen die Oberfläche, die Startansicht wird über die Seitenleiste gefiltert, die Unteransichten sind oben zu finden (2026-11-14), keine Ampel für die Datenlage (2026-10-29), die Ausnahme für die Zellen der Heatmap (E6, 2026-11-05).

## Abschlusskorrekturen für 0.9.0

Die Startfigur und die Ansichten verwenden dieselben benannten Sprachfarben. Themen behalten in der Themenansicht den vorhandenen Farbwert `--color-role-topic`; die Flächenstufen der Themen sind Tönungen davon. Die Sprachlegende bricht innerhalb ihrer verfügbaren Breite um. Karte und Raum-Zeit benennen die jeweils darstellbaren Absendeorte, wobei Raum-Zeit zusätzlich ein Jahr benötigt. Die Netzwerkoption „Mit Erwähnten“ bezeichnet die Vereinigungsmenge aus Korrespondenten und erwähnten Personen. Escape löst die Personenwahl und stellt den Tastaturfokus wieder her. Die DHCraft-Marke ersetzt auf der Startseite und als Favicon das Werkzeuglogo, dessen Herkunft ungeklärt ist. Aufbau und Navigation bleiben erhalten.
