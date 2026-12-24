---
title: Specification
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
  name: Vorlage Specification
  version: 0.3
  url: https://dhcraft.org/Promptotyping/promptotyping-document/specification
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-specification
related: [project, data, architecture, design, testing, uncertainty-specification, plan]
---

# Specification

Die Specification hält fest, was CorrespExplorer für Forschende leisten soll und warum es so gebaut ist. Die Anforderungen ändern sich selten, die Stories nennen ihren Stand im Werkzeug, die Entscheidungen wachsen monoton und werden bei Revision durch einen neuen Eintrag abgelöst. Die Behandlung unsicherer Daten spezialisiert [uncertainty-specification.md](uncertainty-specification.md), was offen ist, führt [plan.md](plan.md).

## Anforderungen

Die funktionalen Anforderungen stehen als Kriterien bei den Stories.

- NFR-01: Die Anwendung läuft vollständig im Browser ohne Backend. Hochgeladene Dateien verlassen den Rechner nicht, URL-Importe laden direkt von der angegebenen Quelle. Maßstab: keine Serverkomponente im Repository, Auslieferung als statische Seite über GitHub Pages.
- NFR-02: Kein Build-Schritt. Maßstab: `docs/` ist ohne Werkzeugkette lauffähig ([architecture.md](architecture.md#entwurfsmuster)).
- NFR-03: Werte aus den Daten und aus Wikidata werden vor jeder Ausgabe in HTML escaped, Links nur mit `http` und `https` gesetzt. Maßstab: Suite Security gegen `test-hostile.xml`.
- NFR-04: Unsicherheit und Lücken in den Daten bleiben sichtbar und werden nicht durch falsche Präzision überdeckt. Maßstab: [uncertainty-specification.md](uncertainty-specification.md) und der Abschnitt [Lücken, Unsicherheit und Prüfstand](#lücken-unsicherheit-und-prüfstand).
- NFR-05: Alle interaktiven Elemente sind per Tastatur bedienbar und haben einen sichtbaren Fokus. Jede Figur hat einen Tastaturweg zu denselben Daten. Maßstab: [design.md](design.md#barrierefreiheit).

## Epics und User Stories

Die Stories adressieren Forschende in den Digital Humanities, der Geschichts- und Literaturwissenschaft, Archive, Bibliotheken und Editionsprojekte. Sie sind aus der Entwicklungspraxis abgeleitet und nicht mit Forschenden validiert. Situationen aus veröffentlichter Forschung, an denen sie sich prüfen lassen, beschreibt [research-situations.md](research-situations.md). Die Stories US-01 bis US-39 hat der Operator über die Entwicklung hinweg angenommen oder entschieden (zuletzt [ADR-007](#adr-007-umfang-der-stories-nach-dem-abgleich-mit-dem-code)). Die Stories US-40 bis US-55 sind Vorschläge von Sessions, ausgenommen US-49, das der Operator beauftragt hat. US-40 bis US-48 entstanden am 2026-11-14 und 2026-11-15 für Funktionen, die der Operator verlangt hat und die bis dahin keine Story abdeckte, US-49 bis US-55 am 2026-12-22 aus den Forschungssituationen. Sie bleiben Vorschläge, bis der Operator sie annimmt, auch wo sie gebaut sind.

Die Stories nennen ihren Stand im Werkzeug, zuletzt am 2026-12-22 gegen Code und laufende Oberfläche geprüft. Vom Operator gesehen ist davon nur, was bei der Story so genannt ist.

- bedient: Das Werkzeug erfüllt die Kriterien, an der genannten Stelle.
- geändert: Das Werkzeug dient der Story auf anderem Weg als ihre Kriterien beschreiben. Die Abweichung ist genannt.
- nicht mehr bedient: Die Oberfläche bietet die Story nicht mehr an.
- nicht bedient: Die Story ist ein Vorhaben.

Die Stories haben eine feste Aufgabe am gebündelten Hugo Schuchardt Archiv (`explore.html?json=data/hsa-letters.json`). `verification/task_set.py` berechnet die Antworten aus `docs/data/hsa-letters.json` unabhängig von der Oberfläche. Für US-49 bis US-55 steht die Aufgabe erst hier, im Skript fehlen sie noch, ebenso die nicht mehr bedienten US-17 und US-33. Die Aufgabe nennt die Rechenregel, die berechneten Antworten mit Datum stehen in [testing.md](testing.md#feste-aufgaben). Die Regeln zählen wie das Werkzeug: eine Person über `personKey` (Normdaten-ID, sonst Registerkennung, sonst Name) als Absender oder Empfänger, ein Ort über `placeKey` (GeoNames-ID, sonst Name) ohne Platzhalter wie „Unbekannt“, ein Jahr nur, wenn es zwischen 1400 und 2100 liegt und kein Zeitraum über mehrere Jahre ist. Wo die Antwort nicht aus der Datei folgt, sagt die Aufgabe das.

### Startfigur und Überblick

#### US-03 Beispieldatensatz erkunden

Als neue Nutzerin möchte ich einen Beispieldatensatz laden, um die Funktionen des Werkzeugs kennenzulernen.

- Tutorial und Hugo Schuchardt Archiv sind mit einem Klick zu öffnen.
- Links auf den Tutorial-Datensatz (`explore.html?…&demo=true`) öffnen ihn auch in einem neuen Tab, die Tour erscheint einmal je Browser und entfällt mit `tour=0`.

Stand: geändert. Der öffentliche Einstieg `atlas.html` führt über ein Verzeichnis der Ansichten in das Hugo Schuchardt Archiv. Die klassische Startseite, die nur mit Parameter oder Fragment erscheint, bietet es als Vorgabe und „Im klassischen Explorer öffnen“, das Tutorial hat sie auf Auftrag des Operators verlassen (`d38b4c8`, „das Tutorial wird komplett entfernt“). Das Refactoring vom 2026-11-15 hat Tutorial und Tour auch aus Explorer und `about.html` entfernt. Ältere Links mit `demo=true` öffnen ohne Datensatz die Übersicht des Archivs, `tour=0` bleibt ohne Wirkung. Das zweite Kriterium bedient das Werkzeug damit nicht mehr. `docs/data/demo-showcase.xml` bleibt als Testdatei ([data.md](data.md#datensätze-im-repository)).

Aufgabe: Öffnen Sie das Archiv vom Einstieg `atlas.html`. Wie viele Briefe nennt der Explorer? Antwort: Zahl der Einträge in `letters`.

#### US-04 Datensatz-Statistiken sehen

Als Forschende möchte ich auf einen Blick sehen, wie viele Briefe, Personen und Orte der Datensatz enthält.

- Kernzahlen für Briefe, Personen und Orte, der Zeitraum.

Stand: geändert. Auf der Startansicht stehen die Zahlen der Personen, Orte und Themen als Überschriften ihrer kleinen Darstellungen, die Zahl der Briefe in der Zeile am unteren Rand, die Beschreibung des Bestands unter „Bestand und Datenlage“ in der Filterseitenleiste. Dazu die Titelzeilen der Ansichten und die Titel der Startfigur.

Aufgabe: Wie viele Personen und wie viele Orte nennt die Startansicht? Antwort: Zahl der verschiedenen `personKey` über Absender und Empfänger aller Briefe, Zahl der verschiedenen `placeKey` der bekannten Absendeorte.

#### US-27 Datensatz-Übersicht als Einstieg

Als Forschende möchte ich beim Laden eines Datensatzes eine Übersicht sehen, um Datenlage und Struktur sofort einschätzen zu können.

- Übersicht als Standardansicht beim Laden, Kennzahlen aus den Briefen gezählt.
- Drei neutrale Angaben zu den Anteilen datierter Briefe, identifizierter Personen und georeferenzierter Orte, ohne Ampelfarben ([ADR-005](#adr-005-nicht-wertende-sprache-für-partnerdaten)).
- Quelle aus dem teiHeader mit Publisher, Lizenz und Änderungsvermerk.
- Grafiken, die einander filtern, statt Einstiegskacheln (Entscheidung des Operators vom 2026-11-14).

Stand: bedient. Explorer, Reiter „Übersicht“: Dashboard aus Zeit mit Sprachlegende, Personen, Orten, Themen und Überlieferung ([design.md](design.md#startansicht-des-explorers)), die Beschreibung des Bestands mit den drei Angaben zur Datenlage unter „Bestand und Datenlage“ in der Filterseitenleiste. Im Stand von `b189cb5` vom Operator gesehen und gutgeheißen, der spätere, am 23. Dezember 2026 vereinfachte Stand nicht.

Aufgabe: Wie viele Briefe sind auf den Tag datiert? Antwort: Zahl der Briefe mit `datePrecision` „day“.

#### US-40 Datenmodell eines Bestands auf einen Blick

Vorschlag, Agent, 2026-11-14. Grundlage ist die Rückmeldung des Operators zur Startseite ([design.md](design.md#rückmeldungen-des-operators)).

Als Forschende möchte ich auf der Startseite sehen, welche Angaben des Datenmodells ein Bestand enthält und wie viele seiner Briefe sie nennen, um vor dem Öffnen zu wissen, welche Fragen er beantworten kann.

- Jede Angabe des Modells steht an ihrem Platz, gefüllt mit einer kleinen echten Figur des Bestands, oder leer und benannt, wo er sie nicht enthält.
- Jede Angabe führt in die Ansicht, die sie zeigt.
- Ein Beispielbrief ist in jeder Figur markiert, eigene Daten füllen die Figur ebenso.

Stand: nicht mehr bedient seit dem 24. Dezember 2026. Die Startseite mit ihrer Figur ist beim Refactoring entfernt worden, ihr Code steht in der Git-Geschichte vor diesem Tag. Ob die Story entfällt oder in der Übersicht aufgeht, ist nicht entschieden. Bis dahin galt: Startseite, `start-figures.js`. Seit `d38b4c8` erhält eine Angabe, die der Bestand nicht enthält, keinen Platz, und die Teile des Modells stehen ohne sichtbaren Namen ([US-46](#us-46-startseite-aus-dem-zusammengesetzt-was-ein-bestand-enthält)). Was fehlt, nennt ein Satz nur in der Textalternative. Damit erfüllt das Werkzeug das Kriterium „leer und benannt“ nicht mehr, auf Auftrag des Operators. Die Startseite als Figur hat er gutgeheißen, den gebauten Stand nicht gesehen.

Aufgabe: Wie viele Briefe des Archivs nennen erwähnte Personen? Antwort: Zahl der Briefe mit mindestens einem Eintrag in `mentions.persons`.

Befund, erledigt (kuratierende Session, 2026-11-15, am Code von `start-figures.js` und an `verification/task_set.py`): Die Aufgabe fragt nach Briefen, die Startseite nannte bei „Erwähnte Personen“ die Zahl der verschiedenen erwähnten Personen (`mentioned.persons.distinct`). Der Operator hat am 2026-11-16 entschieden, dass die Startseite die Briefe zählt ([design.md](design.md#2026-11-16-zählgröße-bei-den-erwähnten-personen)). Sie nennt seither `coverage.mentionsPerson`, die Zahl der Briefe mit mindestens einer erwähnten Person, und der Browserlauf des Aufgabensatzes liest die Antwort von der Seite ab. Seit dem 2026-12-22 zählen auch „Erwähnte Orte“ und „Themen“ die Briefe, alle drei Angaben stehen derzeit nur im Alternativtext der Vorschau ([design.md](design.md#2026-12-22-zählgröße-bei-erwähnten-orten-und-themen)).

#### US-46 Startseite aus dem zusammengesetzt, was ein Bestand enthält

Aktuelle Fassung des Einstiegs: Eine Person öffnet den Beispielbrief und betrachtet ihn nacheinander nach Absendeort, Beteiligten und Datum. Prüfkriterium: Beim Wechsel bleibt die Brief-ID in der URL gleich und genau eine Grafik ist sichtbar.

Vorschlag, Agent, 2026-11-15. Grundlage sind die Rückmeldung des Operators zur Startseite nach der Schärfung („sie sollten von ihrem Wissen auch dynamisch sein“) und seine Aufträge zur zusammengesetzten Fassung ([design.md](design.md#rückmeldungen-des-operators)).

Als Forschende möchte ich auf der Startseite nur die Figuren sehen, die mein Bestand füllen kann, und Beispielbestände und eigene Daten an einer Stelle wählen, um ohne leere oder falsche Figuren zu erfahren, was der Bestand enthält.

- Eine Figur erscheint nur für eine Angabe, die mindestens ein Brief enthält. Eine Figur, die etwas Fehlendes braucht, weicht einer, die mit dem Vorhandenen auskommt, etwa die Rangfolge der Ortsnamen statt der Karte.
- Das Hugo Schuchardt Archiv ist die Vorgabe. Beispielbestände und eigene Daten stehen in einem Element, eigene Daten werden nach denselben Regeln zusammengesetzt.
- Jede Zeile des Beispielbriefs und ihre Marke in einer Figur zeigen dieselbe Nummer.

Stand: nicht mehr bedient seit dem 24. Dezember 2026. Die Startseite mit ihrer Figur ist beim Refactoring entfernt worden, ihr Code steht in der Git-Geschichte vor diesem Tag. Ob die Story entfällt oder in der Übersicht aufgeht, ist nicht entschieden. Bis dahin galt: Startseite, `start-compose.js` mit `composeFigure()`, `start-figures.js`, gebaut in `d38b4c8`, vom Operator nicht gesehen. Sichtbar sind je ein Reiter für Orte, Personen und Zeit. Sprache, Erwähnungen und Themen nennt nur die Textalternative.

Aufgabe: entfällt mit der Startseite.

### Die vier großen Ansichten

Netzwerk, Karte, Raum-Zeit und Themen sind die vier großen Ansichten über einer gemeinsamen Auswahl (Entscheidung des Operators vom 2026-11-14). An die Stelle von Raum-Zeit tritt seit dem 2026-12-24 „Nach Jahren“.

#### US-11 Korrespondenznetzwerk visualisieren

Als Forschende möchte ich sehen, wer mit wem korrespondiert hat, um Netzwerke und Cluster zu erkennen.

- Ein Klick oder Enter auf eine Person setzt den Filter.
- Das ganze Netzwerk mit den Arten Briefwechsel, Zeitgenossen und Themen bleibt erreichbar. Eine Kante des Briefwechsels verbindet zwei Personen, die einander schrieben, ihre Stärke folgt der Zahl der Briefe in beide Richtungen.
- Unter dem Netzwerk steht eine Tabelle der gezeigten Verbindungen hinter einem Schalter.

Stand: geändert. Personen, Darstellung „Netzwerk“: Die Ansicht öffnet als Korrespondenzkreis um eine Person ([US-42](#us-42-umfeld-einer-person-mit-korrespondenz-und-erwähnten)), das ganze Netzwerk ist die Stufe „Gesamtnetz“ des Schalters.

Aufgabe: Welche Person steht im Kreis um Hugo Schuchardt der Mitte am nächsten, mit wie vielen Briefen? Antwort: Für jeden Brief, an dem Schuchardt (VIAF 261931943) beteiligt ist, zählt die Gegenseite (der Absender, oder bei Schuchardt als Absender jeder andere Empfänger). Die Person mit der größten Zahl.

#### US-42 Umfeld einer Person mit Korrespondenz und Erwähnten

Vorschlag, Agent, 2026-11-14. Grundlage ist der vom Operator freigegebene Entwurf der vier Ansichten.

Als Forschende möchte ich eine Person mit ihren Korrespondenten und den Personen sehen, die in diesen Briefen erwähnt werden, um ihr Umfeld Name für Name zu lesen und Dritte zu finden, die weder schreiben noch Post bekommen.

- Abstand zur Mitte nach Zahl der Briefe, Winkel nach Beginn des Briefwechsels, Linien nur zwischen Korrespondenten, die einander schreiben.
- Eine Auswahl zwischen den Stufen „Briefpartner“ und „Mit Erwähnten“ nennt die Zahl jeder Stufe.
- Ein Klick auf einen Korrespondenten wählt die Briefe zwischen beiden.

Stand: geändert, nicht abgenommen. Personen, Darstellung „Netzwerk“, `network-view.js`. Ein Klick rückt die Person in die Mitte und wählt alle ihre Briefe. Die Briefe zwischen beiden öffnet die Zahl in der Liste neben dem Kreis.

Aufgabe: Wie viele Korrespondenten hat Schuchardt im Kreis? Antwort: Zahl der verschiedenen Gegenseiten nach der Regel von US-11.

#### US-06 Korrespondenz auf der Karte sehen

Als Forschende möchte ich die Absendeorte auf einer Karte sehen, um die räumliche Verteilung zu verstehen.

- Zoom und Pan, Clustering bei vielen Punkten, Kreisgröße und Zahl nach Briefen.
- Nennt der Bestand Empfangsorte, zeigt die Karte wahlweise diese. Adresse, Überschrift, Klick und Ortsliste folgen der Wahl.
- Der erste Ausschnitt passt zu den Orten des Bestands, ein einzelner entfernter Ort verkleinert ihn nicht.
- Die Karte nennt, wie viele Briefe auf ihr fehlen und warum.

Stand: bedient. Empfangsorte, Ausschnitt und Zahl der fehlenden Briefe sind gebaut und vom Operator nicht gesehen. Orte, Darstellung „Karte“.

Aufgabe: Von welchem Ort kommen die meisten Briefe, wie viele? Antwort: der `placeKey` mit den meisten Briefen unter den bekannten Absendeorten.

#### US-07 Orts-Details abrufen

Als Forschende möchte ich auf einen Ort klicken, um zu sehen, wie viele Briefe von dort gesendet wurden und von wem.

- Anzahl der Briefe und die fünf häufigsten Absender.

Stand: bedient. Popup der Karte und Detail der Ortsliste.

Prüfaufgabe zum Teilen nach US-20. Das Detail Graz für 1913 öffnen, die Adresse in einem neuen Tab laden und die Briefe dieses Orts aufrufen. Zurück muss das Ortsdetail mit der Jahresauswahl wiederherstellen. Der Ortsfilter darf erst beim Aufruf der Briefe hinzukommen.

Aufgabe: Wie viele Briefe schrieb Schuchardt aus Graz? Antwort: Briefe mit `place_sent.geonames_id` 2778067 und Absender Schuchardt.

#### US-08 Fehlende Koordinaten erkennen

Als Forschende möchte ich wissen, welche Orte keine Koordinaten haben, um die Datenlage einschätzen zu können.

- Die Orte ohne Koordinaten sind genannt und als Liste abrufbar.

Stand: bedient. Orte, Darstellung „Liste“, Kennzeichnung „ohne Koordinaten“. Die Karte nennt die Briefe an Orten ohne Koordinaten neben ihrer Überschrift.

Aufgabe: Wie viele Orte mit GeoNames-ID haben keine Koordinaten? Antwort: verschiedene GeoNames-IDs der Absendeorte mit leerem `lat`.

#### US-41 Orte über die Zeit lesen

Fassung vom 2026-12-24, vom Operator beauftragt. Sie ersetzt die Raum-Zeit-Ansicht.

Als Forschende möchte ich je Ort seine Briefe über die Jahre sehen, um zu erkennen, wann von wo geschrieben wurde und wann wo Briefe ankamen.

- Je Ort eine Zeile auf einer gemeinsamen Jahresachse, die Orte mit den meisten Briefen zuerst.
- Jede Zeile führt zum Ort und zu seinen Briefen, ein Feld zu den Briefen eines Jahres.
- Briefe ohne Jahr und mit einer Datierung über mehrere Jahre stehen als Zahl an ihrem Ort, Briefe ohne bekannten Ort neben der Überschrift.
- Ein Ort ist über eine Suche zu finden, alle Wege gehen auch mit der Tastatur.
- Adressen der früheren Ansicht (`view=spacetime`) führen mit ihren Filtern hierher.

Stand: gebaut, vom Operator nicht gesehen. Orte, Darstellung „Nach Jahren“, `place-years-view.js`.

Aufgabe: In welchem Jahr kamen die meisten Briefe aus Paris, wie viele? Antwort: Briefe mit GeoNames-ID 2988507 je gültigem Jahr, das Jahr mit der größten Zahl.

#### US-24 Themen durchsuchen

Als Forschende möchte ich alle Themen des Datensatzes durchsuchen, um relevante Diskurse zu finden.

- Suchfeld über alle Themen, Briefanzahl je Thema.

Stand: bedient, nicht abgenommen. Themen, Suche über dem Raster, die jedes Thema erreicht, und die Zahl der Briefe am Ende jeder Zeile. Gebaut in `7cbe3c3` ([US-44](#us-44-themen-als-verläufe-über-die-zeit)).

Aufgabe: Welches Thema, das keine Sprache ist, nennen die meisten Briefe? Antwort: Briefe je `mentions.subjects[].uri`, ohne die Kategorien `lexvo` und `hsa_language`.

#### US-25 Thema im Detail ansehen

Als Forschende möchte ich zu einem Thema sehen, wer darüber geschrieben hat und wann.

- Korrespondenten, zeitliche Verteilung und verwandte Themen über gemeinsame Briefe.

Stand: bedient, nicht abgenommen. Ein Streifen unter Raster und Anteile nennt Korrespondenten, Orte und benachbarte Themen der Wahl, je als eigener Filter. Die zeitliche Verteilung zeigt die Zeile des Themas im Raster, in den Anteilen steht sie unter der Karte.

Aufgabe: Wer schreibt außer Schuchardt die meisten Briefe zum Thema „Publikationsversand“ (`https://gams.uni-graz.at/o:hsa.subjects#S.948`)? Antwort: Personen nach `personKey` in den Briefen mit diesem Thema, ohne Schuchardt, nach Briefzahl.

#### US-26 Nach Thema filtern in allen Ansichten

Als Forschende möchte ich alle Briefe filtern, die ein bestimmtes Thema erwähnen.

- Ein Thema zu wählen setzt den Filter, er erscheint als entfernbare Marke im Satz der Auswahl, alle Ansichten zeigen nur seine Briefe.

Stand: bedient. Themenansicht, Startansicht, Auswahlzeile.

Aufgabe: Wie viele Briefe hält die Auswahl „Publikationsversand“? Antwort: Briefe mit dieser URI in `mentions.subjects`.

#### US-17 Nach Thema filtern in der Seitenleiste

Als Forschende möchte ich in der Seitenleiste nach Themen filtern.

Stand: nicht mehr bedient. Die Themenliste der Seitenleiste ist seit 2026-11-14 entfernt, ein Thema wählt man in der Themenansicht oder in der Startansicht. Die Story geht in US-24 und US-26 auf und ist ein Kandidat zur Streichung.

Aufgabe: entfällt mit der Story.

#### Bedienaufgaben zur lokalen Überarbeitung vom 2026-11-28

- Die Auswahl der Briefe für 1913 öffnen. Einen belegten Dezembertag wählen und die angezeigten Briefe nach Datum und Richtung prüfen. Datierungen mit geringerer Präzision müssen als solche erkennbar bleiben.
- Im Personenkreis eine dicht belegte Stelle vergrößern, die Position einer Person anhand beider Skalen erklären und den ganzen Kreis wieder einpassen.
- In den Themenanteilen ein kleines Thema suchen, seine Gruppe untersuchen und die zugehörigen Briefe aufrufen.

#### US-44 Themen als Verläufe über die Zeit

Vorschlag, Agent, 2026-11-14. Grundlage sind die Rückmeldung des Operators („die Themen“ unter den guten Ansichten) und der freigegebene Entwurf.

Als Forschende möchte ich sehen, wann Themen in der Korrespondenz aufkommen und mit wem sie verbunden sind, um Diskurse über die Zeit zu verfolgen.

- Jedes Thema ist eine Zeile mit seinen Briefen je Jahr auf gemeinsamer Achse, die häufigsten oben, geordnet nach Umfang oder nach ihrem Höhepunkt.
- Sprachen als Themen stehen getrennt von den übrigen Themen.

Stand: geändert, nicht abgenommen. Themen, Darstellung „Raster“, `topics-view.js`, gebaut in `7cbe3c3` nach der Wahl des Operators („Raster als Hauptfigur, Treemap als Anteile daneben“). Die Zeile ist eine Folge von Zellen je Jahr auf einer festen Skala statt eines Kamms, die Ordnung lässt sich auf Umfang und erstes Auftreten umstellen. Die Treemap „Anteile“ gruppiert nach der Art des Themas, Sprachen eingeschlossen. Seit `7e04269` folgen im Raster die Themen, die Sprachen sind, den übrigen als eigene Gruppe unter einer Linie in Tinte, in derselben Ordnung (`orderSubjects()` mit `languagesApart`), und ein Thema, das wie eine Sprache der Briefe heißt, steht in Raster und Treemap in deren Farbe. Damit erfüllt das Raster das zweite Kriterium. Einen sichtbaren Namen hat die Gruppe nicht, nur der zugängliche Name nennt „(Sprache)“. Diese Form liegt dem Operator als Frage vor ([Journal](journal.md#open)). Den Endstand hat der Operator nicht gesehen.

Aufgabe: In welchem Jahr erreicht „Publikationsversand“ seinen Höhepunkt? Antwort: Briefe des Themas je gültigem Jahr, das Jahr mit der größten Zahl.

### Die Auswahl und ihre Briefe

#### US-43 Briefe der Auswahl unter jeder Ansicht

Vorschlag, Agent, 2026-11-14. Grundlage ist der vom Operator freigegebene Entwurf („Die Briefe der Auswahl stehen in jeder Ansicht als ausklappbare Liste bereit“).

Als Forschende möchte ich unter jeder Figur die Briefe meiner Auswahl öffnen, ohne die Figur zu verlassen, um vom Muster zum Beleg und zurück zu gehen.

- Eine Zeile nennt die Zahl der Auswahl und öffnet die Liste über der Ansicht, die Ansicht behält ihren Zustand.
- Der offene Zustand steht in der URL.

Stand: bedient, nicht abgenommen. In der Zeile am unteren Rand jeder Ansicht, `letters-drawer.js`. In der Briefliste führt dieselbe Zahl zur Liste selbst, statt einen Auszug über ihr zu öffnen (seit `7e04269`).

Aufgabe: Wählen Sie in der Zeitansicht das Jahr 1900. Wie viele Briefe nennt die Zeile? Antwort: Briefe mit gültigem Jahr 1900.

#### US-10 Briefe einer Person filtern

Als Forschende möchte ich alle Briefe einer bestimmten Person sehen, um deren Korrespondenz zu analysieren.

- Ein Klick auf eine Person filtert, eine Marke im Satz der Auswahl zeigt den Filter und hebt ihn auf.
- Eine zweite Person beschränkt auf die Briefe zwischen beiden.

Stand: bedient. Personenliste, Korrespondenzkreis, Startansicht, Marke im Arbeitskopf.

Aufgabe: Wie viele Briefe hält die Auswahl Leo Spitzer? Antwort: Briefe, an denen VIAF 71397982 als Absender oder Empfänger beteiligt ist.

#### US-09 Korrespondenten durchsuchen

Als Forschende möchte ich alle Korrespondenten durchsuchen und sortieren, um wichtige Kontakte zu identifizieren.

- Durchsuchbare Liste, Sortierung nach Briefanzahl und Name, gesendet und empfangen.
- Die Suche findet auch Personen, die nur erwähnt werden, und sagt das. Ihre Auswahl sind die Briefe, die sie nennen.

Stand: bedient. Personen, Darstellung „Liste“. Der Entwurf der vier Ansichten sieht die Listen als Ergebnis einer Auswahl, der Operator will Listen und Vergleich zusammenlegen ([plan.md](plan.md#zurückgestellt)).

Aufgabe: Wer steht nach Briefanzahl an zweiter Stelle? Antwort: Briefe je `personKey` über Absender und Empfänger, Rang 2.

#### US-49 Eine Person auf der Zeitachse

Auftrag des Operators, 2026-12-22 ([design.md](design.md#2026-12-22-personenansicht-und-explorer-als-gattung)).

Als Forschende möchte ich zu einer Person auf einer Zeitachse sehen, wann sie schrieb, wann ihr geschrieben wurde und wann andere sie nannten, um Lücken, Wechsel und Erwähnungen außerhalb des eigenen Briefwechsels zu finden.

- Fehlende Richtungen, Briefe ohne genaues Datum und die Grenze der Nennungen stehen als Satz an der Figur, ohne Deutung.
- Jede Marke öffnet genau ihre Briefe. Wer die Person nennt, steht mit Zahl unter der Figur.
- Die Ansicht funktioniert mit reinem CMIF ohne Erwähnungen und Normdaten.

Stand: gebaut, nicht abgenommen. Personen, Darstellung „Liste“, Klick auf einen Namen ([design.md](design.md#eine-person-auf-der-zeitachse)).

Aufgabe: Wie viele Briefe anderer nennen Rudolf Meringer im Jahr 1911? Antwort: Briefe des Jahres mit VIAF 17549012 in `mentions.persons`, an denen er nicht als Absender oder Empfänger beteiligt ist.

#### US-50 Vom Brief zu seinen Nachbarn im Briefwechsel

Aus den Forschungssituationen, 2026-12-22 ([research-situations.md](research-situations.md)).

Als Forschende möchte ich von einem geöffneten Brief zum vorigen und nächsten Brief derselben zwei Personen gehen, um ihn im Zusammenhang zu lesen.

- Beide Schritte nennen Datum und Richtung. Ein gesetzter Filter verdeckt keinen Nachbarn.
- Ein Knopf öffnet alle Briefe zwischen beiden und hebt andere Filter auf, damit die genannte Zahl stimmt.
- Bei mehreren Empfängern gilt das gewählte Paar, sonst der erste Empfänger.

Stand: gebaut, nicht abgenommen. Briefdialog, `exchangeOf()`.

Aufgabe: Welcher Brief folgt auf den von Kuno Meyer an Schuchardt vom 31. Dezember 1912? Antwort: der nächste datierte Brief zwischen VIAF 74006218 und 261931943.

#### US-12 Briefe durchsuchen

Als Forschende möchte ich alle Briefe durchsuchen und sortieren, um bestimmte Korrespondenzen zu finden.

- Suche, Sortierung nach Datum und Absender, Zahl der Treffer über der Liste.
- US-12 und US-35, lokal geprüft. Datumswortlaut, ISO-Wert und Anzeigeform führen zum Brief innerhalb der aktuellen Auswahl. Der Zeitfilter bleibt an die maschinenlesbare Datierung gebunden. [Prüfung mit abweichenden Tagesdaten](testing.md#suche-nach-abweichenden-tagesdaten).

Stand: bedient. Reiter „Briefe“. Sortiert wird nach Datum (neueste oder älteste zuerst), Person und Ort, nach Person bei einer zentralen Person nach der Gegenseite. Zeilen nennen die Gegenseite der zentralen Person mit „von“ und „an“, Gruppen nach Jahr oder Anfangsbuchstabe, ein Jahresprofil über der Liste springt zu den Gruppen ([design.md](design.md#briefe)). Gebaut in `c6185bc`, vom Operator nicht gesehen.

Aufgabe: Welcher Brief steht nach „Datum (älteste)“ zuerst? Antwort: der Brief mit dem kleinsten `date`.

#### US-13 Brief-Details ansehen

Als Forschende möchte ich alle Metadaten eines Briefs sehen, einschließlich erwähnter Personen, Orte und Themen.

- Dialog mit allen Angaben der Quelle, Links zu Normdaten, erwähnte Entitäten.

Stand: bedient. Dialog aus jeder Briefzeile, der Briefliste wie dem Auszug unter den Ansichten.

Aufgabe: Wie viele erwähnte Personen, Orte und Themen nennt der Dialog von `o:hsa.letter.654`? Antwort: Längen von `mentions.persons`, `mentions.places`, `mentions.subjects` dieses Briefs.

#### US-14 Zur Quelle navigieren

Als Forschende möchte ich von einem Brief zur Edition navigieren, um den Volltext zu lesen.

- Link zur Quell-URL in neuem Tab, sofern vorhanden.

Stand: bedient im Dialog. Für Briefsätze ohne `correspDesc/@ref` fehlt ein Link ([plan.md](plan.md#daten-und-parser)).

Aufgabe: Wohin führt der Link von `o:hsa.letter.654`? Antwort: sein Feld `url`.

#### US-16 Nach Sprache filtern

Als Forschende möchte ich nach Briefsprache filtern, um etwa nur französische Briefe zu sehen.

- Sprachen mit ihrer Farbe und Briefanzahl, Mehrfachauswahl.

Stand: bedient. Die Filterseitenleiste bietet „Briefsprachen“, wenn der Bestand Sprachangaben enthält. Die Sprachlegende setzt denselben Filter.

Aufgabe: Wie viele Briefe sind französisch? Antwort: Briefe mit `language.code` „fr“.

#### US-18 Filter kombinieren

Als Forschende möchte ich mehrere Filter kombinieren, um komplexe Anfragen zu stellen.

- Alle Filter gleichzeitig, UND-Verknüpfung.

Stand: bedient.

Aufgabe: Wie viele französische Briefe kamen zwischen 1880 und 1900 aus Paris? Antwort: Briefe mit GeoNames-ID 2988507, `language.code` „fr“ und gültigem Jahr von 1880 bis 1900.

#### US-19 Filter zurücksetzen

Als Forschende möchte ich alle Filter mit einem Klick zurücksetzen, um zur Gesamtansicht zurückzukehren.

Stand: bedient. „Filter zurücksetzen“ in der Seitenleiste leert in beiden Arbeitsbereichen die Auswahlfilter. Im klassischen Explorer lassen sich die Filter auch einzeln im Arbeitskopf aufheben.

Aufgabe: Nach dem Aufheben aller Filter, wie viele Briefe nennt die Zeile unter der Ansicht? Antwort: Zahl aller Briefe.

#### US-23 Mit correspSearch verknüpfen

Als Forschende möchte ich von einer Person zu ihrer Suche bei correspSearch navigieren, um weitere Korrespondenzen zu finden.

Stand: bedient im Personen-Dialog.

Aufgabe: Welche Kennung enthält der Link für Leo Spitzer? Antwort: `sender.id` der Briefe von Spitzer mit `authority` „viaf“.

#### US-37 Elemente vergleichen

Als Forschende möchte ich zwei Personen, Zeiträume oder Orte nebeneinander vergleichen, um Unterschiede und Gemeinsamkeiten der Korrespondenz zu erkennen.

- Zwei Spalten mit Briefanzahl, Zeitraum, Orten, Themen und Sprachen, Überschneidungen, gemeinsame Briefe im Dialog.

Stand: geändert. „Vergleichen“ ist eine Handlung bei Personen, Orten und Zeit, der Gegenstand bestimmt, was verglichen wird. Der Personenvergleich lässt sich mit den Schlüsseln beider Personen aufrufen. Als gemeinsame Briefpartner zählen ausschließlich Personen auf der jeweils anderen Seite von Versand und Empfang. Bloße Erwähnungen und Personen, die lediglich auf derselben Seite stehen, scheiden aus. Ein Namensschlüssel erlaubt noch keine sichere historische Identifizierung.

Aufgabe: Welche Korrespondenten teilen Leo Spitzer und Georges Lacombe? Antwort: Schnittmenge der Personen, die mit VIAF 71397982 und mit VIAF 34446283 jeweils auf gegenüberliegenden Seiten eines Briefes stehen.

#### US-37 im HSA-Briefwechselvergleich

Als Forschende möchte ich ein Jahr für beide Briefwechsel gemeinsam wählen, um die Schreibrichtung bei Lacombe und Urquijo im selben Jahr zu vergleichen und die zugrunde liegenden Briefe je Partner zu öffnen.

Aufgabe: Vergleiche beide Richtungen für 1913, öffne aus jeder Reihe die Belege und wechsle anschließend zu 1912. Welche Beobachtung ändert sich? Die Erwartungswerte und Grenzen stehen in der [Abnahme am Material](testing.md#briefwechselvergleich-im-hsa). Der Auftrag gilt für die Vergleichsvariante innerhalb des HSA. Die fachliche Abnahme ist offen.

### Zeit

#### US-05 Zeitliche Verteilung verstehen

Als Forschende möchte ich die zeitliche Verteilung der Korrespondenz sehen, um Hochphasen und Lücken zu erkennen.

- Balken je Jahr, gestapelt nach Sprache, undatierte Briefe in einem eigenen Balken, Zeiträume über mehrere Jahre im Balken „Spanne“ (Entscheidung E5 vom 2026-11-05).
- Aufklappbare Tabelle als Textalternative.

Stand: bedient. Zeit, oberes Profil, verkleinert in der Startansicht und in der Startfigur. Die Tabelle steht hinter einem ruhigen Schalter statt in einem Aufklapper (Regel 4 in [design.md](design.md#gemeinsame-regeln-aller-ansichten)).

Aufgabe: Welches Jahr hat die meisten Briefe, wie viele, und wie viele Briefe stehen ohne Datum? Antwort: Briefe je gültigem Jahr, Maximum, und Briefe ohne `date` und ohne `dateText`.

#### US-15 Nach Zeitraum filtern

Als Forschende möchte ich die Korrespondenz auf einen Zeitraum einschränken, um Phasen zu analysieren.

- Start- und Endjahr in der Seitenleiste wählbar, alle Ansichten folgen.

Stand: bedient. Die Eingabefelder heißen „Von“ und „Bis“ und stehen in der Übersicht an den Griffen der Zeitfigur, sonst im Filter. Im klassischen Explorer setzen die Jahresfelder, das Profil der Zeitansicht und das Zeitdiagramm der Startansicht denselben Zeitraum. Ein Klick auf ein Jahr der Zeitansicht setzt den Zeitraum auf dieses Jahr, „Nach Jahren“ setzt stattdessen ein gewähltes Jahr neben dem Zeitraum. Ob beide gleich arbeiten sollen, fragt [plan.md](plan.md#warten-auf-den-operator).

Aufgabe: Wie viele Briefe liegen zwischen 1900 und 1910? Antwort: Briefe mit gültigem Jahr von 1900 bis 1910.

#### US-28 Chronologische Briefansicht

Als Forschende möchte ich alle Briefe auf einem Zeitstrahl sehen, um den Verlauf der Korrespondenz nachzuvollziehen.

- Älteste zuerst, undatierte am Ende, Gruppierung nach Jahren, Nachladen in Blöcken.

Stand: bedient, nicht abgenommen. Die Chronik gruppiert die Auswahl nach Jahren, bietet am Einzelbrief den Beleg und führt Briefe ohne eindeutiges Jahr gesondert.

Zwischen `c6185bc` und dem 13. Dezember 2026 stand an ihrer Stelle die untere Figur der Zeitansicht ([Journal](journal.md)).

Aufgabe: Welcher Brief steht zuerst, von wem, an welchem Tag? Antwort: der Brief mit dem kleinsten `date`.

#### US-29 Biografische Anreicherung

Als Forschende möchte ich biografische Informationen zu den Korrespondenten sehen, um den historischen Kontext zu verstehen.

- Anreicherung über Wikidata auf ausdrückliche Aktion, nur für Personen mit Normdaten ([ADR-006](#adr-006-externe-dienste-nur-auf-ausdrückliche-aktion)).

Stand: bedient. Zeitansicht und Chronik mit Bestätigungsdialog, Personen-Dialog, Dialog nach dem Laden eigener Daten.

Aufgabe: keine aus `hsa-letters.json` berechenbare, die Antwort kommt von Wikidata. Prüfbar ist, dass ohne Klick keine Anfrage an Wikidata geht.

#### US-30 Alter in der Chronik

Als Forschende möchte ich das Alter der Korrespondenten zum Zeitpunkt des Briefs sehen, um ihre Lebensphasen einzuordnen.

Stand: bedient, nicht abgenommen. Die Chronik zeigt bei belegtem Geburtsjahr und zuweisbarem Briefjahr ein ungefähres Alter. Bei widersprüchlicher Lebensspanne bleibt das Alter offen.

Aufgabe: keine aus `hsa-letters.json` berechenbare, das HSA enthält keine Lebensdaten.

#### US-31 Beziehungskontext in der Chronik

Als Forschende möchte ich den Kontext einer Korrespondenzbeziehung sehen, um Briefwechsel einordnen zu können.

- Marke des ersten Briefs zweier Personen, „Brief X von Y“, Lücken ab zwei Jahren.

Stand: geändert. In der Zeitansicht nennt jeder Brief seine Stelle im Briefwechsel („Erster von …“, „493. von 521 Briefen zwischen beiden“, „nach einer Lücke seit …“, `contextText()` in `chronik-view.js`). Auch die Chronik nennt die Stelle im Briefwechsel, der Briefdialog führt von dort zum vorigen und nächsten Brief ([US-50](#us-50-vom-brief-zu-seinen-nachbarn-im-briefwechsel)). Eine eigene Marke in der Figur hat der erste Brief nicht mehr. Mit Leo Spitzer und dem Zeitraum 1912 nennt die Tabelle der unteren Figur den Brief vom 3.2.1912 als „Erster von 447 Briefen zwischen beiden“, die berechnete Antwort (am 2026-11-15 von der kuratierenden Session im Browser abgelesen).

Aufgabe: Wann beginnt der Briefwechsel zwischen Schuchardt und Spitzer, und wie viele Briefe umfasst er? Antwort: Briefe mit beiden als Beteiligten, der früheste `date` und die Zahl.

#### US-32 Chronik-Layout umschalten

Als Forschende möchte ich zwischen Chronik-Layouts wechseln, um je nach Frage die passende Darstellung zu wählen.

- Karten, Kompaktliste und zweispaltiger Verlauf öffnen beim frühesten datierbaren Brief dieselbe Quelle. Der Layoutwechsel erhält die Filter.

Stand: bedient, nicht abgenommen. Zeit, „Chronik“, seit dem 13. Dezember 2026.

Aufgabe: Wie viele Briefe zeigt die Chronik für 1900 bis 1910 in jeder der drei Darstellungen? Antwort: wie US-15.

#### US-34 Korrespondenzaktivität visualisieren

Als Forschende möchte ich die Korrespondenz als Kalender sehen, um Aktivitätsphasen und Muster zu erkennen.

- Heatmap je Tag, Jahresauswahl, Klick auf einen Tag zeigt seine Briefe, der aktivste Tag nur aus tagesgenauen Daten.

Stand: bedient, nicht abgenommen. Der Kalender unter Zeit nennt den Tag mit den meisten Briefen, seine Briefe und die Verteilung auf Wochentage. Der Briefkalender in der Briefliste zeigt die Tage eines einzelnen Jahres (`letters-calendar.js`). Beide ordnen nur gültige Tagesdatierungen einem Tag zu und führen Briefe ohne genauen Tag gesondert. Material und Abnahmeaufgaben: [HSA-Kalender](testing.md#prüffälle-am-material).

Aufgabe: Welcher Tag hat die meisten tagesgenau datierten Briefe, wie viele? Antwort: Briefe mit `datePrecision` „day“ je `date`, Maximum.

### Daten laden

#### US-01 CMIF-Datei hochladen

Als Forschende möchte ich eine lokale CMIF-XML-Datei laden, um meine eigenen Korrespondenzdaten zu visualisieren.

- Dateidialog oder Ziehen auf die Seite, Meldung bei ungültigem Format.

Stand: geändert. Im Einstieg des Atlas über „Dateien auswählen“ oder Ziehen auf die Seite, danach öffnet der Atlas den Bestand. Im Explorer über „Eigene Briefdaten öffnen“ oder Ziehen auf die Seite, danach folgt der Dialog mit Umfang und Ergänzungen.

Aufgabe: Laden Sie `docs/data/hsa.xml` als eigene Datei. Erwartet ist entweder der Explorer mit der Zahl aller Briefe oder eine Meldung, die diese Zahl nennt, weil die Datei das Kontingent von sessionStorage überschreiten kann. Antwort: Zahl der `correspDesc` in `hsa.xml`, gleich der Zahl der Briefe in `hsa-letters.json`.

#### US-02 CMIF von URL laden

Als Forschende möchte ich eine CMIF-Datei von einer URL laden, um Daten aus Online-Repositorien zu nutzen.

- URL-Feld mit Hinweis bei CORS-Fehlern. URLs der correspSearch-API v2.0 laden alle Trefferseiten bis zu einer Obergrenze, eine Abfrage ohne Treffer öffnet keinen leeren Explorer.

Stand: geändert. Explorer, „Eigene Briefdaten öffnen“, Feld „Adresse im Netz“.

Aufgabe: Laden Sie bei lokalem Server die Adresse `http://localhost:8000/data/hsa.xml`. Antwort wie US-01.

#### US-38 Edition aus vielen Dateien laden

Als Forschende möchte ich eine Edition laden, die je Korrespondenz eine TEI-Datei veröffentlicht, um den ganzen Bestand als einen Datensatz zu erkunden.

- Mehrere Dateien oder eine Dateiliste `?files=`, Briefsätze ohne Umwandlung, übersprungene Dateien gezählt, Einträge gleicher Signatur zusammengeführt ([ADR-009](#adr-009-einträge-gleicher-signatur-sind-ein-brief)).

Stand: bedient. Explorer, „Eigene Briefdaten öffnen“ und `explore.html?files=`.

Aufgabe: keine am HSA, das eine Datei ist. Geprüft wird die Story mit `verification/check-corpus.mjs` am Bestand von Stefan Zweig Digital und mit den Testdateien `test-letter-records*.xml`.

### Export und Wissenskorb

#### US-20 Gefilterte Ansicht teilen

Als Forschende möchte ich einen Link zu meiner Auswahl teilen, um Kolleg:innen eine bestimmte Auswahl zu zeigen.

- Ansicht, alle Filter (Zeitraum oder undatiert, Jahr, Sprachen, Person und Gegenüber, Ort, Thema, Qualität, Merkmale), der offene Briefauszug, die Suche der Briefliste (`search`) und der geöffnete Brief (`letter`) stehen in der URL, ein fehlender Parameter bedeutet keinen Filter. Bei hochgeladenen Dateien stehen Suche und Brief nur im Verlauf des Tabs, weil sie Personen nennen können. Die Sortierung der Briefliste steht nicht in der URL.
- Bei `?json=` sehen Empfänger dieselben Briefe. Bei hochgeladenen Dateien öffnet sich das Hugo Schuchardt Archiv mit einem Hinweis im Importdialog.
- Ein Ansichtswechsel legt einen Eintrag in der Browser-Historie an, ebenso jeder Filter. Änderungen, die einander innerhalb von 800 ms folgen, bleiben ein Schritt, damit ein gezogener Zeitraum den Verlauf nicht füllt. Bis zum 2026-12-24 ersetzten Filteränderungen den Eintrag (Entscheidung E1 vom 2026-11-05), ein „Zurück“ verwarf dadurch mehrere Filter zugleich. Auch die Wahl einer Darstellung, der Wechsel der Person im Profil und im Netzwerk die Wahl von Person, Partner und Briefleiste legen einen Eintrag an. Ein geöffneter Brief ist ein Schritt, „Zurück“ schließt ihn. Die Suche ersetzt den Eintrag. `cs=` enthält eine correspSearch-Abfrage (Entscheidung E3).

Stand: bedient.

Aufgabe: Wählen Sie Leo Spitzer und den Zeitraum 1910 bis 1920 und öffnen Sie den Link in einem neuen Tab. Wie viele Briefe nennt er? Antwort: Briefe mit Spitzer und gültigem Jahr von 1910 bis 1920.

#### US-21 Als CSV exportieren

`received_dates` enthält die Liste der Datierungen des Empfangs als JSON. `further_actions_json` steht davor und enthält die strukturierten weiteren Handlungen einschließlich der Datums- und Ortsbelege, sofern vorhanden. `further_actions` bleibt die Kurzform mit Typ und Namen. Beim Versand enthält `date_wording` den Wortlaut neben einer maschinenlesbaren Datierung und `date_elements` die JSON-Liste mehrerer Datumsangaben. Die bisherigen Spalten behalten auch beim Atlas ihre Position. Zur Prüfung einen Brief mit mehreren Versanddaten in der Belegtabelle über den zweiten Tag suchen und beide Angaben mit dem Export vergleichen. Der Zeitfilter richtet sich weiter nach dem ersten maschinenlesbaren Datum. Die Suche arbeitet innerhalb der gefilterten Auswahl.

Als Forschende möchte ich die gefilterten Briefe als CSV exportieren, um sie in anderen Werkzeugen zu analysieren.

- Export der Auswahl, deaktiviert bei null Briefen. In der Briefliste gehört der Suchbegriff zur Auswahl, der Dialog nennt ihn. Spalten nach `LETTER_EXPORT_COLUMNS` in `export.js`, darunter Präzision, Normdatei, Merkmale der Überlieferung, Datumsgrenze, Registerkennungen, weitere Handlungen, Datei und Entsprechungen. UTF-8-BOM für Excel (Entscheidung E4, in Excel nicht geprüft).

Stand: bedient. Zeile am unteren Rand, „Export“.

Aufgabe: Wie viele Zeilen hat der CSV-Export unter dem Sprachfilter Italienisch? Antwort: Briefe mit `language.code` „it“, ohne Kopfzeile.

#### US-22 Als JSON exportieren

Als Entwicklerin möchte ich die Daten als JSON exportieren, um sie programmatisch weiterzuverarbeiten.

- Briefe mit allen Feldern, Indizes der Personen, Orte und Themen, gezählt wie die Listen, Metadaten mit Quelle (`datasetToJson()`, Entscheidung E8). `filters` nennt die Auswahl, in der Briefliste mit dem Suchbegriff unter `search`.

Stand: bedient.

Aufgabe: Wie viele Personen führt der Index des ungefilterten Exports? Antwort: wie US-04.

#### US-35 Geführte Exploration mit Wissenskorb

Als Forschende möchte ich von einer Forschungsfrage geleitet durch die Ansichten gehen und dabei Briefe, Personen und Orte sammeln, um eine Exploration methodisch zu strukturieren.

- Der Wissenskorb sammelt je Datensatz in localStorage, synchronisiert zwischen Tabs und führt zur Analyseseite `wissenskorb.html`, die ihn per Link teilen kann.

Stand: geändert. Der Korb ist bedient. Die Leitung durch eine Forschungsfrage ist nicht mehr bedient, weil die Forschungspfade seit 2026-11-14 keinen Einstieg haben (Entscheidung des Operators). Leiste und Maschinerie hat das Refactoring vom 2026-11-15 aus dem Code entfernt.

Aufgabe: Legen Sie Graz in den Korb. Wie viele Briefe wertet die Analyseseite aus? Antwort: Briefe mit GeoNames-ID 2778067.

#### US-36 Kontextuelle Korb-Aktionen

Als Forschende möchte ich aus jeder Detailansicht Einträge in den Korb legen, um ohne Seitenwechsel zu sammeln.

- Brief-Dialog, Briefzeile, Kartenpopup, Personen-Dialog und Personenliste, Orts-Detail und Jahresbalken (Entscheidung E2 vom 2026-11-05). Rückmeldung mit Zahl, bei vollem Korb mit den abgewiesenen.

Stand: bedient.

Aufgabe: Setzen Sie den Stern bei Leo Spitzer. Wie viele Briefe wertet die Analyseseite aus? Antwort: wie US-10.

#### US-33 Methodisch geleitete Exploration

Als Forschende möchte ich sehen, welche Forschungsfragen mit dem aktuellen Datensatz beantwortbar sind, um meine Analyse methodisch zu strukturieren.

Stand: nicht mehr bedient. Der Operator hat die Forschungspfade am 2026-11-14 aus der Oberfläche genommen, ihre Fragen sollen in den Ansichten selbst bearbeitbar sein. `analyzeResearchQuestions()` und die Pfadleiste hat das Refactoring vom 2026-11-15 entfernt. Kandidat zur Streichung, mit [ADR-004](#adr-004-epistemische-kategorien-für-forschungsfragen).

Aufgabe: entfällt mit der Story.

### Unsicherheit und Überlieferung

#### US-39 Überlieferung eines Briefs sehen und filtern

Als Forschende möchte ich sehen, was die Edition erschlossen hat und was auf dem Brief selbst steht, um Datierung und Ort eines Briefs einschätzen zu können.

- Erschlossene Daten und Orte in eckigen Klammern mit Legende. Poststempel, Anschrift und Signatur benannt, nie als Absendeort. Alle Empfänger genannt und gezählt.
- Die Seitenleiste bietet je vorhandenem Merkmal einen Filter mit Zahl, der Zustand steht in der URL.

Stand: bedient. Gruppe „Überlieferung“ der Filterseitenleiste, Briefzeile und Dialog, Feld „Überlieferung“ der Startansicht, auf der klassischen Startseite nennt sie nur die Textalternative.

Aufgabe: Wie viele Briefe nennt das Merkmal „Ohne Datum“? Antwort: Briefe ohne `date` und ohne `dateText`. Die übrigen Merkmale enthält das HSA nicht, ihre Zahl ist null.

#### US-45 Aussagen über Dritte mit ihrem Prüfstand sehen

Vorschlag, Agent, 2026-11-14. Grundlage ist die Entscheidung des Operators, dass das Werkzeug das Sichtwerkzeug für das gemeinsame Briefmodell wird.

Als Forschende möchte ich sehen, was die Briefe über dritte Personen aussagen, mit der Stelle und mit dem Stand ihrer Prüfung, um maschinelle Vorschläge von bestätigten Aussagen zu unterscheiden.

- Jede Aussage zeigt Stelle, Familie, Stimme und Stand mit ihrer Quelle ([data.md](data.md#gemeinsames-brief--und-aussagemodell)).
- Bestätigte Aussagen nennen, wer sie bestätigt hat.

Stand: nicht bedient. Das Werkzeug liest keine Aussagen. Welche Figuren sie zeigen, ist offen und beim Operator ([plan.md](plan.md#gemeinsames-briefmodell)).

Aufgabe: keine am HSA, dessen CMIF keine Aussagen enthält.

### Gemeinsame Teile der Ansichten

#### US-47 Briefe, Personen und Orte in einem Register

Vorschlag, Agent, 2026-11-15. Grundlage ist die Frage des Operators, ob sich Briefe, Personen und Orte sinnvoll in eine Ansicht zusammenführen lassen, und sein früherer Wunsch, Liste und Vergleich zusammenzuführen ([design.md](design.md#rückmeldungen-des-operators)). Die Frage hatte eine klare Neigung und war noch kein Auftrag zum Umbau.

Als Forschende möchte ich Briefe, Personen und Orte in einer Ansicht durchsuchen und dort gleich nach Person und Ort filtern, um ohne doppelte Listen vom Register zu den Briefen zu kommen.

- Eine Ansicht führt Briefe, Personen und Orte mit Facetten, eine Wahl in einer Facette filtert die anderen.
- Sie steht zuerst als kleine echte Fassung am Hugo Schuchardt Archiv neben den bestehenden Ansichten, nichts Bestehendes entfällt vor dem Vergleich durch den Operator.

Stand: nicht bedient.

Aufgabe: Wie viele Briefe nennt das Register für Graz als Absendeort? Antwort: wie US-06.

#### US-48 Die Auswahl an einem Ort

Vorschlag, Agent, 2026-11-15. Grundlage sind der Satz des Operators zur Startansicht („Vielleicht kann man das dort, wo die Filter sind, irgendwie zusammenführen“) und Regel 1 der [gemeinsamen Regeln](design.md#gemeinsame-regeln-aller-ansichten), die er nicht einzeln bestätigt hat.

Als Forschende möchte ich in jeder Ansicht an derselben Stelle sehen, wie viele Briefe meine Auswahl enthält und welche Filter sie bilden, um nie zu vergessen, dass eine Figur gefiltert ist.

- Eine Zeile am unteren Rand jeder Ansicht nennt die Zahl in der Form „x von y Briefen“, die Filter als entfernbare Marken und „Filter aufheben“, und öffnet die Briefe.
- Titel, Regler und andere Zeilen wiederholen Zahl und Filter nicht.

Stand: geändert, nicht abgenommen. Der Arbeitskopf nennt die Filter als entfernbare Marken, bei geschlossener Filterleiste mit „Filter aufheben“. Die Zeile am unteren Rand nennt die Zahl der Briefe und öffnet sie. Zahl und Filter stehen damit an zwei Orten, das erste Kriterium ist nicht erfüllt. Ob das Kriterium oder die Ansicht geändert wird, gehört zur Neuordnung der Anwendung.

Aufgabe: Wählen Sie in der Startansicht die Sprache Französisch. Welche Zahl nennt die Auswahlzeile? Antwort: wie US-16.

### Schönbach in zwei Editionen

Als Forschende möchte ich die Rollen einer Person in zwei Editionen mit unterschiedlichen Normdatensystemen vergleichen und die Aussagen bis zum Editionsbeleg prüfen. Die Rolle und die Jahreszuordnung bleiben am Nachweis seiner Edition. Die belegte Zuordnung der Kennungen und beide Quellen des Datierungswiderspruchs sind zugänglich.

Abnahme: Der Vergleich öffnet für 1888–1905 und das Bezugsjahr 1905. Aus beiden Reihen lässt sich ein Editionsbeleg öffnen. „Datierung“ an der HSA-Reihe und der HSA-Briefnachweis zeigen die Datumslesarten 1919 und 1900. Beim Wechsel bleiben die Wahl geöffnet und der Tastaturfokus an der gewählten Lesart. Die Voreinstellung zählt nach CMIF. Bei Wahl der Editionsanmerkung geht der HSA-Nachweis in das Jahr 1900 ein. Der Link erhält Vergleichsjahr und Datierungswahl. CSV und JSON enthalten am exportierten Konfliktbeleg beide Datierungen, ihre Quellen sowie die für die Auswertung gewählte Lesart.

### Rollenvergleich im Atlas

Wenn beide Auswahlen dieselbe Adresse oder dieselbe Literaturangabe mit derselben Briefnummer enthalten, berechnet der Atlas eine Gegenprobe. Er lässt alle Nachweise mit solchen Verweisen beidseitig weg und bestimmt die Rollen der gemeinsamen Kennungen erneut. Versand und Empfang haben weiterhin Vorrang vor einer Erwähnung. Die Auswahl und die Ausgangszahlen bleiben erhalten. Ein gemeinsamer Verweis kann eine Sammlung bezeichnen. Die Gegenprobe entscheidet daher weder über die Identität zweier Briefe noch über die Unabhängigkeit der übrigen Quellen.

Im Paarbericht enthält `rolesWithoutCommonPointers` je verbleibender Kennung die Rollen links und rechts. `party` bezeichnet Versand oder Empfang, `mention` ausschließlich Erwähnungen. Eine leere Liste bedeutet keine gemeinsame Kennung nach Ausschluss im gewählten Vergleichsmodus. Ohne gemeinsamen Verweis entfällt die Gegenprobe (`null`).

Gespeicherte correspSearch-Seiten mit ausgewiesenem Trefferbereich zählen für dieselbe Abfrage als eine Auswahlgruppe. Die Seitenzahl entfällt nur für den Vergleich der Abfrageadressen. Die Herkunft je Datei bleibt erhalten. Lücken erscheinen als Warnung, widersprüchliche Bereiche verhindern die Aufnahme der betroffenen neuen Seiten. Die Vollständigkeit bezieht sich auf die ausgewiesenen Treffer. Sie sagt nichts über die Zahl verschiedener Briefe aus.

„Gemeinsame Korrespondierende“ verlangt einen Beleg für Versand oder Empfang unter derselben GND- oder VIAF-Kennung in mindestens zwei Quellen. Prüffall für zwei importierte Bestände mit einer Kennung auf beiden Seiten eines Briefs. Die Liste und der direkte Rollenvergleich öffnen dieselben Briefbelege. Der strittige Brief bleibt in der Auswahl auffindbar. Die lokale Konkordanz und die Prüfung am Sterbejahr gelten nur in „Verflechtungen“. Lokal geprüft, fachliche Abnahme offen.

Beim Import prüft der Atlas zuerst die Dateiprüfsumme, sofern der Browser sie berechnen kann. Identische Dateien werden übersprungen. Nennen mehrere Eingaben dieselbe Quellenadresse und ist eine davon eine lokale Datei, bleibt eine bereits geladene Fassung erhalten. Bei einer gemeinsamen Neuauswahl übernimmt der Atlas keine der konkurrierenden Fassungen. Die Forschenden wählen eine davon erneut aus. Unabhängige Quellen bleiben als Teilbestand verfügbar. Reine Abfrageausschnitte dürfen weiterhin dieselbe Quelle nennen. Die Prüfung erkennt weder verschiedene Adressen derselben Edition noch die Identität einzelner Briefe über Editionen hinweg.

„Vergleich als JSON“ umfasst die beiden angezeigten Bestände nach der Filterung. Der Export enthält auch bei leerer Schnittmenge die Briefkennungen beider Seiten. Für jede gemeinsame Kennung hält er die Rollengruppe und die Belege je Seite fest. „Auswahl als JSON“ exportiert dagegen die Briefe aller gefilterten Bestände. Bei Dateiimporten beziehen sich die Prüfsummen im Vergleich auf Dateien mit berücksichtigten Datensätzen. Die Paarwahl lässt sich im selben Tab über den Browserverlauf wiederherstellen. Der Verlauf verweist dafür mit einem Index auf die im Arbeitsspeicher gehaltenen Quellen.

Forschende können ausgenommene Rollenbelege und gemeinsame Quellenverweise am Bestandspaar prüfen. Die Datierung im kuratierten Beispiel lässt sich wechseln. Der Vergleich hält die Quelle der gewählten Lesart fest. Der Ausschluss betrifft nur die jeweilige Rolle im Vergleich.

Ein leerer Direktvergleich soll erkennen lassen, ob die Bestände verschiedene Normdateien nutzen. Unter „VIAF und GND abgleichen“ können Forschende lokale Zuordnungen probeweise anwenden und zum direkten Ergebnis zurückkehren. Die Funktion verändert weder die Briefdaten noch die übrigen Ansichten. Der Link zur Ansicht enthält keine lokale Zuordnung. Für die spätere Prüfung hält „Vergleich als JSON“ die Belege und Prüfsummen fest.

Als Forschende möchte ich wissen, welche Einträge zwei Bestände verbinden und in welcher Rolle sie in den Briefen vorkommen. Eine gemeinsame Kennung genügt weder als Nachweis eines Briefwechsels noch als Beweis persönlicher Bekanntschaft.

Lokal implementiert, fachliche Abnahme offen. Aufgabe zur Prüfung mit dem Bestand Humboldt, Gauß und Bessel. Wähle die beiden Humboldt-Briefwechsel, öffne die gemeinsame Kennung und prüfe auf beiden Seiten den ersten Beleg. Nummer, Datum und Metadatenquelle müssen trotz gleicher Briefnummer unterscheidbar bleiben. Prüfe danach die undatierten Belege im Bestandsvergleich. Der JSON-Export muss die Auswahl benennen. [Prüfprotokoll](testing.md#rollenvergleich-und-quellenbelege).

### Vergleich von zwei Absendeorten im Atlas

Als Forschende möchte ich das Aufkommen zweier Absendeorte auf derselben Zeitskala betrachten, um ein auffälliges Jahr an den darin verzeichneten Briefen zu prüfen.

Der räumliche Arbeitsbereich bietet bei ausreichender Orts- und Jahresabdeckung eine Schrägansicht und eine Draufsicht. Beide verwenden dieselben Bestandsfilter. Der Vergleich schränkt die Nachweise auf zwei gewählte Ortskennungen und einen Zeitraum ein. Die Jahresmarken zeigen die Nachweiszahl je Ort und Versandjahr. Am geöffneten Brief sind Editionsbeleg und Koordinatenherkunft erreichbar. Bei fehlender Darstellbarkeit bleibt die Datenlage erreichbar.

Prüfaufgabe im HSA. Graz und die Wiener Kennung 2761369 für 1907–1913 wählen. Sie umfasst nur einen kleinen Teil der Wiener Briefe ([atlas.md](atlas.md#forschungsaufgabe-und-nutzungsprüfung)). Für 1913 beide Jahresmarken gegen die Ortskennungen im Datensatz prüfen. Einen Grazer Brief öffnen und zwischen beiden Perspektiven wechseln. Auswahl, Zeitraum, Beleg und räumliche Orientierung bleiben überprüfbar. `atlas_spatial_comparison` in `tests/browser/smoke.py` prüft den Ablauf.

### Arbeit in einer Forschungssituation

Abgeleitet am 2026-12-22 aus den [Forschungssituationen](research-situations.md), an denen auch US-49 und US-50 hängen. US-51 bis US-55 sind Vorschläge der Session. Der Operator hat weder die Situationen noch die Stories angenommen, ihre Reihenfolge folgt seiner Auswahl ([plan.md](plan.md#nächste-schritte)).

#### US-51 Briefe über eine Person als Auswahl

Als Forschende möchte ich die Briefe, die eine Person nennen, wie ihre eigenen Briefe auswählen, durchsuchen und exportieren, um zu verfolgen, wie andere über sie oder ihre These schrieben.

- Die Auswahl heißt „Erwähnung von …“ und gilt in allen Ansichten, der Liste und dem Export.
- Eigene Briefe und Nennungen lassen sich getrennt und zusammen wählen.
- Ein Satz nennt, bei wie vielen Briefen des Bestands Nennungen verzeichnet sind.

Stand: gebaut am 2026-12-22, nicht abgenommen, das zweite Kriterium zur Hälfte. Der Filter `mention` wählt für jede Person die Briefe, die sie nennen, in allen Ansichten, der Liste, dem Export und der Adresse. Er wird gesetzt aus dem Profil, aus der Ansicht „Erwähnungen“ und aus der Briefsuche, die unter dem Suchfeld genannte Personen anbietet. Für Personen ohne eigene Briefe bleibt `person` die Auswahl der Nennungen, damit es für dieselben Briefe keine zwei Auswahlen gibt. Eigene Briefe und Nennungen sind getrennt wählbar, zusammen zeigt sie nur das Profil. Eine Nennung mit Kennung und ein Briefpartner gleichen Namens ohne Kennung gelten als eine Person (`mentionKeyIn()` in `utils.js`). Situation 2.

Aufgabe: Wie viele Briefe nennen Georg von der Gabelentz? Antwort: Briefe mit VIAF 32144891 in `mentions.persons`. Mit seinen eigenen Briefen überschneiden sie sich nicht.

#### US-52 Viele Briefwechsel auf einer Zeitachse

Als Forschende möchte ich viele Briefwechsel als Zeilen auf derselben Zeitachse sehen, um zu beurteilen, ob eine Pause in einem davon auffällt oder viele betrifft.

- Jede Zeile zeigt beide Richtungen getrennt. Eine Richtung, die der Bestand nicht enthält, sieht anders aus als ein Jahr ohne Brief.
- Die Zeilen lassen sich nach Beginn, Briefzahl und längster Pause ordnen.
- Jede Marke öffnet ihre Briefe.

Stand: nicht bedient. Der Vergleich im klassischen Explorer nimmt bis zu drei Briefwechsel auf eine Jahresachse und nennt ihre Summe im gewählten Zeitraum, der Atlas zwei. Das Personenprofil nennt die längste Pause eines Briefwechsels mit beiden Daten. Die Übersicht über viele Zeilen und das Ordnen nach Pause fehlen. Situation 3.

Aufgabe: Wie viele Briefwechsel mit Schuchardt haben Briefe aus den Jahren 1910 bis 1914 und ab 1919, aber keinen aus den Jahren 1915 bis 1918? Antwort: Personen mit mindestens einem datierten Brief in jedem der beiden äußeren Zeiträume und keinem im mittleren.

#### US-53 Was in denselben Tagen geschrieben wurde

Als Forschende möchte ich bei einem geöffneten Brief sehen, welche Briefe wenige Tage davor und danach an andere gingen oder von anderen kamen, um ihn aus seinem Umfeld zu deuten.

- Nur tagesgenau datierte Briefe erscheinen, der Zeitraum steht dabei.
- Jeder Brief öffnet im selben Dialog, der Weg zurück bleibt erhalten.

Stand: nicht bedient. Der Kalender der Zeitansicht zeigt einen Tag, vom Brief führt kein Weg dorthin. Situation 4.

Aufgabe: Welche Briefe liegen höchstens drei Tage vor oder nach dem Brief `o:hsa.letter.3219` vom 31. Dezember 1912? Antwort: Briefe mit `datePrecision` „day“ und einem Datum vom 28. Dezember 1912 bis zum 3. Januar 1913.

#### US-54 Thema im Verhältnis zum ganzen Briefwechsel

Als Forschende möchte ich bei einem gewählten Thema zu jeder Person sehen, wie viele ihrer Briefe das Thema verzeichnen und wie viele es insgesamt sind, um einen Kreis um ein Thema abzugrenzen.

- Beide Zahlen stehen an der Person, dazu die Zahl ihrer Briefe mit überhaupt verzeichneten Themen.
- Nach dem Anteil lässt sich ordnen. Ein kleiner Briefwechsel mit hohem Anteil bleibt als solcher erkennbar.

Stand: gebaut am 2026-12-22, nicht abgenommen. Ist ein Thema gewählt, nennt die Personenliste in jeder Zeile die Briefe zum Thema, alle Briefe der Person unter den übrigen Filtern, den Anteil und die Zahl ihrer Briefe ohne Themenangabe. Die Sortierung „Anteil des Themas“ gibt es nur bei gewähltem Thema. Situation 5.

Aufgabe: Wie viele der Briefe zwischen Julio de Urquijo und Schuchardt verzeichnen das Thema Baskisch, und wie viele sind es insgesamt? Antwort: Briefe mit VIAF 18030027 als Absender oder Empfänger, davon solche mit `http://lexvo.org/id/iso639-3/eus` in `mentions.subjects`.

#### US-55 Funde sammeln und der Reihe nach in der Edition lesen

Als Forschende möchte ich Briefe aus mehreren Suchen zu einer benannten Sammlung verbinden, sie behalten und nacheinander in der Edition öffnen, um einer Spur durch viele Briefe zu folgen.

- Die Sammlung lässt sich als lokale Datei speichern und wieder laden.
- Zu jedem Brief lässt sich ein eigener Satz festhalten. Er bleibt im Browser und in der gespeicherten Datei.
- Die Sammlung zeigt, welche Briefe schon geöffnet waren.

Stand: teilweise gebaut. Der Wissenskorb sammelt Briefe, Personen und Orte im Browser und lässt sich als Link teilen ([US-35](#us-35-geführte-exploration-mit-wissenskorb)). Datei, Notiz und Lesefolge fehlen. Situation 6.

Aufgabe: Drei Briefe aus zwei verschiedenen Suchen sammeln, die Sammlung speichern, in einem frischen Browser laden und den zweiten Brief in der Edition öffnen. Die Antwort folgt nicht aus der Datei.

## Bestandsfindung und zusätzliche Atlas-Ansichten

### Personennetz eines Absendeorts

Als Forschende möchte ich in der Karte einen Absendeort wählen und eine Personenverbindung öffnen, um die Briefe und ihre Quellen gemeinsam zu prüfen. Der lokale Prüffall Graz und Wien 1913 vergleicht die Brief-IDs der geöffneten Verbindung mit CSV und JSON.

### Jahresprofil und Brieföffnung

Als Forschende möchte ich die jährlichen Briefzahlen vergleichen und einen Zeitraum prüfen, um die Auswahl vor dem Öffnen oder Exportieren ihrer Briefnachweise zu kontrollieren. Derselbe Bedienweg gilt für mitgelieferte Bestände und eigene CMIF-Dateien mit Jahresprofil. Die Anzeige wählt je nach Datenlage ein Jahresprofil, Monatsprofil oder eine Chronologie.

### Briefauswahl an der Jahresmarke

Als Forschende möchte ich einzelne Jahresmarken prüfen und ihre Nachweise öffnen, um die Karte beim Lesen der Briefauswahl in voller Breite zu behalten. Lokaler Prüffall: Graz 1885 bis 1913 öffnen, das Jahr 1913 auswählen, Briefe öffnen und die Breite der Grafik vor und nach dem Öffnen vergleichen. Die Browserprüfung steht in [Testing](testing.md#browserprüfung-der-briefauswahl).

### Bestandssuche, Briefwechsel und weitere Ansichten

Als Forschende möchte ich auf der Startseite einen Bestand finden oder eigene CMIF laden. Suche, Datei und URL öffnen ihren jeweiligen Atlas-Einstieg. Der Einstieg des Atlas zeigt das Jahresprofil des Hugo Schuchardt Archivs, die klassische Startseite drei Jahresprofile. Sie verwenden dieselbe Zuordnung zum Versandjahr wie der Atlas. Das markierte Jahr öffnet den passenden Jahresfilter. Wenn die Profildatei fehlt, bleiben die Beispielbestände über ihre Namen zugänglich.

- Als Forschende möchte ich auf der Startseite nach einem Briefverzeichnis suchen, um einen Bestand zu öffnen, dessen Namen ich nur ungefähr kenne. Abnahme: Eine Teilzeichenfolge liefert Vorschläge aus Titel und Datenanbieter. Die Auswahl lässt sich mit Pfeiltasten, Enter und Escape bedienen. Ohne Suchbegriff ist das Verzeichnis erreichbar. Bei einer begrenzten Abfrage ist der geladene Umfang am Eintritt in den Atlas nachvollziehbar.
- Als Forschende möchte ich ein belegtes Briefpaar in einem geladenen Bestand wählen, um Veränderungen in der Schreibrichtung nachzuvollziehen und die Briefe dahinter zu prüfen. Abnahme: Im Beispiel Humboldt–Gauß–Bessel sind die Paare auffindbar. Zwei gewählte Paare verwenden dieselbe Jahresskala. Ein Jahr führt zu den Briefnachweisen des jeweiligen Paars und zum Editionsbeleg. Wird die zweite Reihe entfernt, bleibt die erste erhalten und der Fokus kehrt zur Briefwechselwahl zurück.
- Die Personensuche übersetzt eine oder zwei geprüfte Normdaten-IDs, Rolle und Zeitraum in die dokumentierte Abfrage bei correspSearch. Bestände vergleichen verwendet getrennte Quellen und eine gemeinsame Jahresachse. Erwähnungen zählen die Belege einer dokumentierten Nennung. Ortsverbindungen öffnen Nachweise zu beiden in der Edition erfassten Endpunkten.

- Als Forschende möchte ich eine Person oder einen Bestand mit dem Namen finden und vor dem Laden sehen, wie viele Briefe correspSearch dazu hat, aus welchen Jahrzehnten und in welcher Rolle, um gezielt nur die Briefe zu öffnen, die meine Frage betrifft. Abnahme: „Gauß“ und „Goethe“ zeigen Carl Friedrich Gauß und Johann Wolfgang von Goethe mit Briefzahl. Bei Bessel ergeben die Jahrzehnte 499 Briefe, „schreibt“ 297 und die 1820er 123. Die Hauptaktion lädt genau die gezeigte Abfrage in den Atlas, die API-Abfrage lässt sich kopieren. Eine gescheiterte Zählung erscheint als offen, nie als null. Ergeben die Jahrzehnte mehr als die Summe, nennt die Seite die Mehrfachzählung von Datumsspannen. (Vorschlag, Agent, 2026-11-29, Richtung vom Operator beauftragt, [design.md](design.md#bestandssuche-im-einstieg))

Diese Funktionen sind im Atlas implementiert. Der [Befund zur Bestandsfindung](atlas.md#bestandssuche-und-weitere-ansichten) beschreibt Datengrundlage, Voraussetzungen und Grenzen.

## Lücken, Unsicherheit und Prüfstand

- Unsichere Werte haben Farbe und Symbol, exakte bleiben unmarkiert ([ADR-002](#adr-002-unsicherheit-sichtbar-machen), [uncertainty-specification.md](uncertainty-specification.md)).
- Briefe ohne Jahr, mit einer einzelnen Datumsgrenze, mit unplausiblem Jahr oder einem Zeitraum über mehrere Jahre stehen neben der Zeitachse in eigenen Balken und werden in jeder Figur gezählt, die sie nicht zeichnet. „Nach Jahren“ nennt sie je Ort in eigenen Spalten.
- Eine Angabe des Datenmodells, die ein Bestand nicht enthält, erhält auf der Startseite keinen Platz. Ein Satz in der Textalternative nennt, was fehlt. Den sichtbaren Satz hat der Operator am 2026-11-14 entfernen lassen, Regel 9 der gemeinsamen Regeln sieht ihn einmal als ruhigen Satz vor.
- Lücken in fremden Daten werden sachlich benannt, etwa „ohne Koordinaten“ ([ADR-005](#adr-005-nicht-wertende-sprache-für-partnerdaten)).
- Einen Prüfstand von Aussagen zeigt das Werkzeug nicht, weil es keine Aussagen liest. Alles, was es zeigt, ist die Angabe der Edition, wie die Quelle sie gibt. Eine Unterscheidung von bestätigten und vorgeschlagenen Aussagen kommt erst mit [US-45](#us-45-aussagen-über-dritte-mit-ihrem-prüfstand-sehen).

## Funktionsumfang

Ansichten und Funktionen von `explore.html` und `atlas.html` mit den Stories, denen sie dienen. Aufbau und Gestaltung beschreiben [architecture.md](architecture.md#module) und [design.md](design.md).

| Ort | Ansicht oder Funktion | Stories |
|---|---|---|
| Einstieg `atlas.html` | Bestandssuche, Jahresprofil des Archivs, Verzeichnis der Ansichten, Import | US-01, US-03, US-38 |
| „Eigene Briefdaten öffnen“ im Explorer | Dateien, Adresse, Ablegen, Dateiliste | US-01, US-02, US-38 |
| Übersicht | Dashboard, Sprachlegende | US-04, US-16, US-27 |
| Briefe | Briefliste mit Kalender, Briefdialog | US-12, US-13, US-14, US-39, US-50 |
| Personen | Liste mit Profil, Netzwerk (Kreis und Gesamtnetz), Erwähnungen, Vergleich | US-09, US-10, US-11, US-23, US-37, US-42, US-49, US-51, US-54 |
| Orte | Karte, Nach Jahren, Liste, Vergleich | US-06, US-07, US-08, US-37, US-41 |
| Zeit | Jahre, Kalender, Chronik, Vergleich | US-05, US-15, US-28 bis US-32, US-34, US-37 |
| Themen | Raster und Anteile | US-24, US-25, US-26, US-44 |
| Arbeitskopf | Filter als entfernbare Marken | US-10, US-19, US-48 |
| unterer Rand | Zahl der Briefe, Briefauszug, Export | US-21, US-22, US-43, US-48 |
| Filterseitenleiste | Versandjahre, Briefsprachen, Datenlage, Überlieferung, Bestand | US-15, US-16, US-18, US-27, US-39 |
| Menü „Mehr“ | Korb | US-35 |
| nicht gebaut | Register aus Briefen, Personen und Orten, viele Briefwechsel auf einer Achse, Briefe derselben Tage | US-47, US-52, US-53 |
| `wissenskorb.html` | Analyseseite des Korbs | US-35, US-36 |

Ohne Story und damit Kandidaten zur Streichung, die der Operator entscheidet:

- Die Darstellung „Erwähnungen“ (Erwähnungsfluss, `mentions-view.js`). Keine Story verlangt sie, sie ist aber seit dem 2026-12-22 einer der Wege zur Auswahl von [US-51](#us-51-briefe-über-eine-person-als-auswahl), und Prüfer wählten sie auf der Startseite als ersten Weg. Das Personenprofil ([US-49](#us-49-eine-person-auf-der-zeitachse)) und die Stufe „Mit Erwähnten“ des Korrespondenzkreises zeigen dieselben Personen auf anderem Weg.
- Der Dialog „Datensatz konfigurieren“ nach dem Laden eigener Daten dient mit der Personenanreicherung US-29, mit der Georeferenzierung keiner Story. Ob er bleibt, fragt [plan.md](plan.md#warten-auf-den-operator).

Forschungspfade und Tour des Tutorials hat das Refactoring vom 2026-11-15 entfernt. Kalender und Chronik sind seit dem 13. Dezember 2026 neu gebaut ([architecture.md](architecture.md#ungenutzt)).

### Vergleich zweier Briefwechsel im Arbeitsbereich Personen

Als Forschende möchte ich die Briefwechsel einer Bezugsperson mit zwei ausgewählten Personen über die Jahre vergleichen und aus einem Jahr die zugrunde liegenden Briefe öffnen. Die Auswahl des Bestands und die aktiven Filter gelten für beide Reihen. Erwähnungen begründen keine Teilnahme am Briefwechsel. Ein Brief mit mehreren Beteiligten kann zu beiden Reihen gehören und wird je Reihe einmal gezählt. Sind für dasselbe Paar beide Schreibrichtungen belegt, erhält der Brief eine eigene Richtungskategorie. Briefe ohne eindeutiges Kalenderjahr bleiben getrennt erreichbar. Atlas, klassischer Explorer und HSA-Demo verwenden dafür dieselbe Auswertung.

## Entscheidungen

Die Gründungsentscheidungen E1 bis E4 und E9 bis E12 (CMIF als Austauschformat, Normdaten-Agnostik, Wikidata für Koordinaten, briefzentrierte Struktur, Parsing im Browser, hybrides Speichermodell, URL-State, Themen-Explorer) stehen mit Kontext im [Journal](journal.md). Die Entscheidungen E1 bis E10 vom 2026-11-05 stehen dort im Eintrag des Tages und sind in den Stories genannt. Die folgenden Einträge halten übergreifende Entscheidungen fest.

### ADR-001 Normdaten-URIs als primärer Schlüssel

Kontext. CMIF enthält zu Personen und Orten eine Normdaten-URI (`@ref`) und einen Anzeigenamen. Editionen schreiben denselben Namen verschieden.

Wahl. Abgleich und Aggregation laufen über die URI, der Name dient nur der Anzeige. Fehlt die URI, gilt die Kennung im Register der Edition, sonst der Name.

Begründung. VIAF-, GND- und GeoNames-URIs sind eindeutig und erlauben korrekte Aggregation über Schreibvarianten hinweg.

Effekt. Filter, Indizes und Korb verwenden dieselben Schlüssel `personKey` und `placeKey` aus `utils.js`. Die Registerkennung kam am 2026-11-14 hinzu ([data.md](data.md#was-der-parser-liest)).

### ADR-002 Unsicherheit sichtbar machen

Kontext. Historische Korrespondenzdaten sind lückenhaft und unscharf datiert. Forschende ziehen aus einer Visualisierung Schlüsse über Zeit und Raum.

Wahl. Unsicherheit wird erkannt, markiert und erklärt, nie korrigiert oder versteckt. Gute Daten bleiben ohne Markierung.

Begründung. Verschwiegene Unsicherheit führt zu Fehlinterpretationen. Markierungen nur an unsicheren Werten halten das Bild ruhig.

Effekt. Kategorien und Tests in [uncertainty-specification.md](uncertainty-specification.md), visuelle Umsetzung in [design.md](design.md#unsicherheit).

### ADR-003 Ein zentraler Filterzustand

Kontext. Alle Ansichten zeigen dieselbe gefilterte Briefmenge.

Wahl. Der Filterzustand liegt zentral in `state-manager.js`, keine Ansicht hält eine eigene Kopie der Filter. Ein gewähltes Jahr und die Auswahl außerhalb der Jahresachse ersetzen einander. Ein geteilter Link mit beiden Angaben öffnet die Auswahl außerhalb der Achse und behält die übrigen Filter.

Begründung. Doppelte Zustände führen zu Synchronisationsfehlern zwischen Ansichten.

Effekt. Zeitraum, gewähltes Jahr, Sprachen, Person und Gegenüber, Ort, Thema, Qualität und Merkmale laufen über den state-manager. `explore.js` leitet die Eingaben und die Briefauswahl aus dem State Manager ab. Der Atlas verwendet dieselbe Auswertung aus `letter-filters.js` mit eigener Darstellungsauswahl. Auf beiden Oberflächen stellt Browser-Zurück die Filter des früheren Ansichtseintrags wieder her ([architecture.md](architecture.md#entwurfsmuster)). „Nach Jahren“, Themen, Netzwerk, das Profil der Zeitansicht und jede kleine Darstellung der Startansicht zeichnen die Briefe aller Filter außer dem, der in ihnen selbst gewählt ist, damit eine Wahl unter den übrigen hervortritt.

### ADR-004 Epistemische Kategorien für Forschungsfragen

Kontext. Die Übersicht schlug Forschungspfade als Fragen an den Datensatz vor.

Wahl. Fragen werden nach der Art der nötigen Erkenntnis eingeteilt in deskriptiv, analytisch, interpretativ und nicht beantwortbar. `analyzeResearchQuestions()` ordnet nach Datenverfügbarkeit zu.

Begründung. Die Kategorie macht den epistemischen Status einer Antwort sichtbar, bevor man sie sucht.

Effekt. Seit 2026-11-14 hat die Funktion keinen Einstieg in der Oberfläche (Entscheidung des Operators, [US-33](#us-33-methodisch-geleitete-exploration)). Das Refactoring vom 2026-11-15 hat sie mit ihren Tests aus dem Code entfernt, die Entscheidung gilt damit für keinen Teil des Werkzeugs mehr.

### ADR-005 Nicht wertende Sprache für Partnerdaten

Kontext. Die Daten stammen von Editionen und Forschungspartnern.

Wahl. Die Oberfläche spricht von „Anreicherungspotential“ statt von „Datenqualität“ oder „Datenabdeckung“.

Begründung. „Qualität“ bewertet die Arbeit der Partner, „Anreicherungspotential“ richtet den Blick auf Möglichkeiten.

Effekt. Gilt für alle Texte, die Lücken in fremden Daten benennen. Das Wort selbst steht am 2026-12-22 an keiner Stelle der Oberfläche, sie sagt „Datenlage“ oder „ohne Koordinaten“ und vermeidet die wertenden Wörter. Die Angaben zur Datenlage der Startansicht zeigen Anteile ohne Ampelfarben (Entscheidung des Operators vom 2026-10-29).

### ADR-006 Externe Dienste nur auf ausdrückliche Aktion

Kontext. Wikidata-Anfragen übermitteln die Normdaten-ID einer historischen Person an einen fremden Dienst.

Wahl. Jede Anfrage an Wikidata oder GeoNames startet erst auf eine ausdrückliche Aktion der Nutzenden (Entscheidung des Operators vom 2026-10-29).

Begründung. Nutzende sollen sehen und bestimmen, wann Daten das Werkzeug verlassen.

Effekt. Gilt für Personen-Dialog, Zeitansicht, Orte und den Dialog nach dem Laden. Das Laden des Datensatzes selbst fällt nicht darunter: Ein Link mit `cs=` lädt die genannte correspSearch-Abfrage beim Öffnen (Entscheidung E3 vom 2026-11-05). Die Grundkarte von OpenFreeMap ist kein Dienst mit Personenbezug. Seit 2026-11-15 wird sie erst angefragt, wenn die Kartenansicht zum ersten Mal erscheint, vorher bei jedem Öffnen des Explorers. Die kleine Karte der Startansicht zeichnet mitgelieferte Länderumrisse und fragt nichts an.

### ADR-007 Umfang der Stories nach dem Abgleich mit dem Code

Kontext. Der Abgleich der Stories mit dem Code vom 2026-10-29 ließ vier Kriterien offen: Kanten aus dem Briefwechsel im Netzwerk (US-11), ein JSON-Export der vollständigen Datenstruktur (US-22), eine Gruppierung der Zeitleiste nach Dekade (US-05) und Top-5-Korrespondenten, Sprachverteilung und Ansichtsempfehlungen in der Übersicht (US-27).

Wahl. US-11 und US-22 werden umgesetzt, die offenen Kriterien von US-05 und US-27 gestrichen (Entscheidung E8 des Operators vom 2026-11-05).

Begründung. „Wer schrieb wem“ ist die Grundfrage eines Korrespondenznetzes. Der JSON-Export ist eine Serialisierung vorhandener Daten. Die Zeitleiste bleibt über Jahrzehnte lesbar.

Effekt. Das ganze Netzwerk startet in der Art Briefwechsel. Seit 2026-11-14 öffnet die Netzwerkansicht als Korrespondenzkreis um eine Person, das ganze Netzwerk ist eine zweite Betriebsart.

### ADR-008 Wissensbasis nicht auf der Website

Kontext. GitHub Pages liefert alles unter `docs/` aus. Die Wissensbasis lag in `docs/knowledge/`.

Wahl. Die Wissensbasis liegt in `knowledge/` im Repository-Root, die Website verlinkt `knowledge/INDEX.md` auf GitHub (Veröffentlichungsregel des Operators, umgesetzt am 2026-11-10).

Begründung. Eine Pages-Seite liefert nur für Lesende bestimmte Inhalte aus.

Effekt. Vor einem Push, der die Seite ändert, wird der Baum `docs/` auf solches Material geprüft.

### ADR-009 Einträge gleicher Signatur sind ein Brief

Kontext. Eine Edition kann denselben Brief mehrfach verzeichnen, etwa in der Datei jedes beteiligten Konvoluts ([data.md](data.md#stefan-zweig-digital-tei-auf-briefebene-kein-cmif)). Jede Zählung nach Einträgen überschätzt Briefe.

Wahl. Einträge mit gleicher Signatur und gleicher maschinenlesbarer Datierung werden ein Brief. Nennt eine Signatur verschiedene Datierungen, entsteht je Datierung ein Brief, und jeder nennt die anderen in `sharedSignature`. Einträge ohne Datum schließen sich nur an, wenn alle datierten Einträge der Signatur übereinstimmen, weil das Werkzeug sonst nicht weiß, zu welchem Brief sie gehören. Der erste Eintrag mit Datum führt, die anderen füllen nur, was ihm fehlt, Empfänger nur, wo der führende Eintrag keinen nennt. Die Markierung als erschlossen folgt dem Eintrag, aus dem der gezeigte Wert stammt. Der Brief behält alle Einträge (`records`) und den Vermerk, ob sie sich unterscheiden (`recordsDiffer`).

Begründung. Das Werkzeug entscheidet nicht zwischen abweichenden Einträgen, es zeigt sie. Zusammengeführt wird nur über ein Merkmal, das die Quelle selbst vergibt.

Effekt. Die Übersicht nennt Einträge und Briefe, die Seitenleiste filtert „Mehrfach verzeichnet“ und „Einträge weichen ab“, der Dialog listet die Einträge. Seit `65ea4b8` nennen Briefzeile und Korb die übrigen Briefe einer Signatur („Gleiche Signatur wie Brief vom …“), der Dialog öffnet sie unter „Unter derselben Signatur“. Dass Empfänger nicht über Einträge gemischt werden, kam mit der Parserkorrektur vom 2026-11-14 hinzu. Bis 2026-11-15 blieb eine Signatur mit widersprechenden Datierungen ganz ungeteilt, auch ihre übereinstimmenden Einträge, so dass ein Brief des Bestands von Stefan Zweig Digital mit einer Jahrhundertverschiebung in einem Eintrag dreimal erschien. Die Zusammenführung je Datierung kam mit der Parserprüfung dieses Tages hinzu, entschieden von der bauenden Session ([Journal](journal.md)).

### ADR-010 Unplausible Jahre kennzeichnen, nicht korrigieren

Kontext. Das Projekt korrigiert keine Daten ([project.md](project.md)). Eine Quelle kann ein zweistelliges Jahr ins falsche Jahrhundert auflösen.

Wahl. Trennt eine Lücke von mindestens 40 Jahren weniger als ein Zwanzigstel der datierten Briefe vom Rest, gelten diese Briefe als unplausibel datiert. Sie behalten ihr Datum, verlieren ihr Jahr und erhalten das Wort „unplausibel“.

Begründung. Eine stille Korrektur wäre eine Aussage über die Quelle, die dem Werkzeug nicht zusteht.

Effekt. Die Regel ist eine Heuristik und kann einen echten Nachzügler treffen. Der Filter „Datum unplausibel“ listet alle Betroffenen.

### ADR-011 Übereinstimmung über Bestände benennen, nicht zusammenführen

Kontext. Derselbe Brief kann in zwei Beständen verzeichnet sein, mit verschiedenen Kennungen und ohne gemeinsame Signatur. Dieselbe Übereinstimmung von Absender, Empfängern und Tag kommt auch innerhalb eines Bestands vor und steht dort für zwei Briefe eines Tages, für Brief und Beilage oder für einen doppelten Eintrag.

Wahl. Stimmen Briefe aus verschiedenen Dateien in identifiziertem Absender, identifizierten Empfängern und Tag überein, nennt jeder die anderen als mögliche Entsprechung. Nichts wird zusammengeführt. Innerhalb einer Datei entsteht kein Verweis.

Begründung. Ob zwei Einträge einen Brief meinen, ist eine Aussage über die Überlieferung, die Fachkenntnis der Editionen braucht.

Effekt. Zählungen über mehrere Bestände enthalten solche Briefe doppelt, der Filter „Auch in anderer Datei“ listet sie. Die Wahl traf die bauende Session am 2026-11-14, der Operator hat sie nicht bestätigt.

### ADR-012 Der Atlas ist die einzige Arbeitsfläche

Kontext. Atlas und klassischer Explorer bieten verschiedene Ansichten desselben Bestands mit eigenen Zuständen, Menüs und Gestaltungen. Die Durchsicht mit 30 Prüfern fand vier Gestaltungssysteme auf den öffentlichen Seiten.

Wahl. Ab 0.11.0 ist der Atlas die einzige Arbeitsfläche. Was nur der Explorer bietet, zieht um, danach entfällt der Explorer. Alte Adressen leiten in die entsprechende Atlas-Ansicht weiter.

Begründung. Ein Weg vom Bestand zur Auswahl und zu den Briefen ist leichter zu lernen, zu prüfen und zu pflegen als zwei.

Effekt. Bis zum Umzug bleiben beide Oberflächen erreichbar. Entschieden vom Operator am 2026-11-29.

Angezweifelt am 2026-12-22 (Session). Am 2026-12-13 verlangte der Operator, die entwickelten Ansichten zu behalten, und seither entstehen neue Funktionen im klassischen Explorer. Der Entwurf der Neuordnung vom 2026-12-22 geht von dessen Übersicht aus. Ob der Explorer weiterhin entfällt, entscheidet der Operator ([plan.md](plan.md#warten-auf-den-operator)).

Aufgehoben am 2026-12-24 (Operator): Die Seite `atlas.html` „kann ganz weg“. Die Übersicht des Explorers ist der Einstieg. Ob die Suche in correspSearch in sein Menü umzieht, ist offen.

### ADR-013 Erkundung eines Bestands vor dem Editionsvergleich

Kontext. [project.md](project.md#vorschlag-editionsvergleich) schlägt den Editionsvergleich als Forschungsaufgabe vor, offen war seine Gewichtung gegenüber der Erkundung eines Bestands.

Wahl. Bis 0.12.0 ist die Erkundung eines Bestands die Hauptaufgabe. Der Vergleich zweier Bestände kommt in 0.12.0 als Ausbau der Bestandssuche.

Begründung. Der Vergleich setzt eine Arbeitsfläche voraus, auf der ein einzelner Bestand verlässlich lesbar ist.

Effekt. Entschieden vom Operator am 2026-11-29.

### ADR-014 Die Hauptaktion folgt der lokalen Wahl

Kontext. In Raum–Zeit, Briefwechsel und Schönbach-Vergleich öffnete „N Briefe öffnen“ die gesamte Auswahl, auch wenn eine Jahresmarke oder ein Jahr gewählt war. Beide unabhängigen Leser vom 2026-11-29 erwarteten die Briefe der Wahl.

Wahl. Ist eine Jahresmarke oder ein Jahr gewählt, öffnet die Hauptaktion deren Briefe und nennt deren Zahl. Ohne lokale Wahl öffnet sie die Auswahl.

Begründung. Die Aktion soll tun, was ihre Zahl verspricht, und die Zahl soll zum zuletzt Gewählten gehören.

Effekt. Entschieden vom Operator am 2026-11-29.

### ADR-015 Die gemeinsame Person steht im Briefwechselvergleich oben

Kontext. Allein zeigte Gauß–Bessel Gauß oben, im Vergleich mit Humboldt–Bessel stand Bessel oben, ohne Hinweis.

Wahl. Haben zwei verglichene Briefwechsel eine Person gemeinsam, steht sie in beiden Reihen oben, ein kurzer Satz sagt das. Ohne gemeinsame Person bleibt die Reihenfolge der Auswahl.

Begründung. Gleiche Richtung in beiden Reihen macht die Schreibrichtungen vergleichbar.

Effekt. Entschieden vom Operator am 2026-11-29.
