---
title: Plan
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
language: de
created: 2026-10-28
updated: 2026-12-24
authors: [Christopher Pollin]
template:
  name: Vorlage Plan
  version: 0.3
  url: https://dhcraft.org/Promptotyping/promptotyping-document/plan
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-plan
related: [specification, research-situations, testing, journal]
---

# Plan

Der Plan führt, was an CorrespExplorer offen ist: was als Nächstes gebaut wird, was der Operator entscheidet, was angenommen und nicht gebaut ist, und offene Befunde. Er wird fortgeschrieben und nicht angesammelt. Erledigtes steht im [Journal](journal.md), Entscheidungen stehen als ADR in der [Specification](specification.md#entscheidungen), geprüfte Zustände in [testing.md](testing.md). Die Fassung vor der Verdichtung vom 22. Dezember 2026 liegt in Git unter `23c6374`.

Die Herkunft eines Punkts steht in Klammern. Operator meint seine Aussage oder Entscheidung, Prüfung einen Agenten ohne Kenntnis der Bauenden, Bauende die Session oder den Agenten, die gebaut haben, Durchsicht die Runde mit 30 Prüfern vom 29. November 2026.

## Richtung

CorrespExplorer soll ein Werkzeug werden, „das man wirklich verwenden kann“ (Operator, 29. November 2026). Hauptaufgabe ist die Erkundung eines Bestands ([ADR-013](specification.md#adr-013-erkundung-eines-bestands-vor-dem-editionsvergleich)). Maßstab für jeden weiteren Schritt sind die [Forschungssituationen](research-situations.md) und die daraus abgeleiteten [Stories](specification.md#arbeit-in-einer-forschungssituation). Die Ansichten, die der Operator entwickelt hat, sollen erhalten bleiben (Operator, 13. Dezember 2026, [Wortlaut](design.md#2026-12-13-zugang-zu-den-ansichten)). Seit dem 17. Dezember 2026 ist CorrespExplorer auch der einzige Ort für den Vergleich mehrerer Briefeditionen, weil die Meta-Edition, ein eigenes Vorhaben zum Vergleich von Editionen, beendet ist ([project.md](project.md#vorschlag-editionsvergleich)).

Am 24. Dezember 2026 abends hielt der Operator das Werkzeug für überladen und will es neu bauen lassen, nachdem die Wissensbasis kuratiert ist ([Wortlaut](design.md#2026-12-24-abends-das-ganze-werkzeug-neu)). Die Oberfläche soll dann deutsch und englisch sein. Der Neubau ist nicht begonnen, sein Auftrag war beim Schreiben dieses Absatzes in Arbeit, und eine Leitidee ist nicht gewählt. Daraus folgt für diesen Plan, als Ableitung der kuratierenden Session: Befunde zu Daten, Parser und Zählung gelten weiter, Befunde zu einzelnen Ansichten nur, soweit der Neubau die Ansicht behält. Die Reihenfolge unter „Nächste Schritte“ und „Angenommen, nicht gebaut“ ruht bis zu seiner Entscheidung.

## Nächste Schritte

1. Öffentlicher Einstieg ist seit dem 24. Dezember 2026 die [Übersicht](design.md#startseite). Die frühere Startseite ist entfernt, der [Entwurf eines Einstiegs über die Person](../research-artefacts/entry-person-first/README.md) damit abgelöst und nur als Beleg erhalten.
2. Rückmeldungen aus der Arbeit mit der veröffentlichten Seite gehen den folgenden Punkten vor.
3. Die Navigation wird neu geordnet, sobald er die Grundlage bestimmt hat. Gebaut wird zuerst ein Weg durch eine Situation, von der Suche bis zum Brief in der Edition, neben dem bestehenden Stand. Maßstab dabei ist auch die Textmenge: Über der Figur des Personenprofils stehen heute vier Zeilen Bedienung und Titel, der Briefdialog reiht viele gleich starke Blöcke ([design.md](design.md#2026-12-22-textmenge)).
4. Zwei bis drei Forschende erproben den Weg an eigenen Fragen, ihre Urteile stehen wörtlich im Journal. Zu beobachten ist dabei, woran sie in der Briefliste einen gesuchten Brief erkennen, ob die Herkunft bei mehreren geladenen Editionen verständlich bleibt und ob die beiden Datierungen bei Schönbach ohne Erläuterung nachvollziehbar sind. Die Abnahme verlangt, dass mindestens eine Person eine eigene Frage beantwortet und den Weg zu den Briefen nachvollzieht.

Sollen dabei zwei Ansichten verglichen werden, bearbeitet jede Person dieselbe Aufgabenform in beiden, mit einem anderen Ortspaar oder Zeitfenster und wechselnder Reihenfolge, damit der Lerneffekt nicht der zweiten Ansicht zugutekommt. Festgehalten werden die genannten Jahre und Zahlen gegen eine vorab berechnete Lösung, der geöffnete Brief und die Zeit bis zur belegten Antwort.

## Warten auf den Operator

- Werden die Korrekturen aus der Durchsicht vom 24. Dezember 2026 veröffentlicht? Sie liegen als `d70b699` auf dem Zweig `review-fixes-2026-12-24`, die Session, die sie gebaut hat, empfiehlt es.
- Welche früheren Darstellungen meint er, die zielführender waren?

Diese Entscheidungen bestimmen die Richtung:

- Ist die [Übersicht ohne Filterspalte](design.md#2026-12-22-übersicht-mit-gelben-markierungen) so gemeint, wie er sie markiert hat?
- Wird eine der [Aufgaben, die mit dem Atlas entfallen sind](specification.md#mit-dem-atlas-entfallen), im Explorer gebaut? Die Session empfiehlt, erst eine Forschungssituation dafür abzuwarten.
- Wird der Explorer eine eigene Gattung neben den Craftern, den Werkzeugen des Hauses, die Daten erzeugen, mit einem gemeinsamen Kern für mehrere Explorer ([Wortlaut](design.md#2026-12-22-personenansicht-und-explorer-als-gattung))? Die Session schlägt vor, den Kern erst mit einem zweiten Explorer und dessen echten Daten herauszulösen.

Diese Fragen betreffen Gestaltung und Daten und blockieren keinen der nächsten Schritte:

- Ob an den [sechs Stellen, an denen die Oberfläche von den gemeinsamen Regeln abweicht](design.md#abweichungen-am-2026-12-22), die Regel oder die Ansicht gilt. Dazu gehört die schmale Schiene, die er gutgeheißen hatte und die am 29. November 2026 durch die beschriftete Filterleiste ersetzt wurde.
- Ob die Sprachlegende auf dem Telefon kompakt wird, ob die flache Zeichnung kleiner Ausschnitte vor dem ganzen Bestand in der Zeitansicht bleibt und ob die Sprachen unter den Themen einen sichtbaren Gruppennamen erhalten.
- Form des Netzwerks, ruht bis Ende Januar 2027, bis dahin bleibt der Korrespondenzkreis ([Festlegung der Koordination](journal.md#2026-12-23-zwei-offene-fragen-geregelt-namen-in-der-linkfarbe)). Fünf Fragen in [network-figures.md](network-figures.md).
- Raum–Zeit als Messinstrument: Sprachfarben ohne Legende, Jahresachse neben der Säule, Breite als unerklärte Wurzelskala, Draufsicht als eigene Ansicht ohne Jahr, die Grafik fängt Mausrad und Wischgeste ab (Durchsicht).
- Ob der Dialog „Bestand öffnen“ nach dem Laden eigener Daten entfällt. Er fragt vor dem ersten Blick nach der Anreicherung, und sein Schließen verwirft den Bestand.
- Ob eine fünfte Tönungsstufe im Themenraster und die Anteile hinter einem Schalter seiner Vorstellung entsprechen, wo er „daneben“ sagte.
- Ob ein geklicktes Jahr in der Zeitansicht wie in Raum–Zeit neben dem Zeitraum gilt, und ob der Zeitraum feiner als ein Jahr wählbar wird.
- Signatur in der Briefzeile, Standardhöhe des Briefauszugs, Reiter „Briefe“ auf dem Telefon, Fuß der Startseite unter dem ersten Bildschirm.
- Ob mitgezählte Erwähnungen auf der Startseite sichtbar werden. Gezählt werden sie seit dem 22. Dezember 2026 als Briefe, sichtbar sind sie nur im Alternativtext.
- Die Annahme der Story-Vorschläge US-40 bis US-55 außer US-49, das sein Auftrag war, die Streichung von US-17 und US-33 und eine Story für die Darstellung „Erwähnungen“ oder deren Wegfall ([Funktionsumfang](specification.md#funktionsumfang)).
- Ob Tests kleine gebaute Briefobjekte verwenden dürfen, wo kein Bestand den Grenzfall enthält. Heute tun es mehrere Suites entgegen der Regel in `CLAUDE.md`.
- Ob der weitergereichte Brief ein Brief mit weiterer Station bleibt oder ein zweiter Brief entsteht. Die Frage ist auch im Modell von GOSSIP offen.
- Ob die Daten von Stefan Zweig Digital mit dem Werkzeug ausgeliefert werden dürfen und ob die Datenbefunde dorthin zurückgemeldet werden. Bis dahin erscheinen sie nur lokal.
- Ob die beiden GeoNames-Kennungen für Wien (2761368 und 2761369) an das Hugo Schuchardt Archiv gemeldet werden. Das Werkzeug korrigiert sie nicht.
- Ob das Werkzeuglogo wieder in den Titel des Einstiegs kommt. Er hatte es am 29. November 2026 verlangt, ein späterer Umbau hat es entfernt, und seit dem 24. Dezember 2026 zeigt keine Seite mehr das Logo ([Wortlaut](design.md#2026-11-29-werkzeuglogo-im-atlas-einstieg)). Davor zu klären sind Urheber und Lizenz, nachzutragen in `docs/assets/correspexplorer/PROVENANCE.md`.
- Löschen des entfernten Branches `ccr-f46308ce-94rr1t`. Sein Inhalt ist vollständig in `main` enthalten (geprüft am 22. Dezember 2026).

## Angenommen, nicht gebaut

Der Operator hat den Ausbau bis 0.12.0 am 29. November 2026 angenommen („ja, alle vier, trag den plan ein und leg los“). Seine Rückmeldung vom 22. Dezember stellt die Neuordnung hinter die Forschungssituationen. Die Punkte gelten weiter, ihre Reihenfolge folgt der Entscheidung über die Situationen.

### Abschluss von 0.10.0

- Briefzahl je Person im Register der [Suche nach veröffentlichten Briefen](design.md#suche-nach-veröffentlichten-briefen), damit die Rangfolge nicht von einer Heuristik abhängt. `preprocessing/build_correspsearch_counts.py` fragt je Person einmal bei correspSearch an und braucht mehrere Stunden. Danach ist zu prüfen, ob „Hugo“ auch Hofmannsthal unter den Personen zeigt und ob der Smoke-Test die vierte Spalte liest. Ein Stand mit 500 Personen vom 29. November 2026 liegt nur am Stand-PC im älteren Klon `Documents/GitHub/ResearchTools/CorrespExplorer/.claude/counts-cache.json` und ist vor der Fortsetzung in diesen Klon zu kopieren. Das Register `docs/data/atlas/correspsearch-persons.json` enthält noch keine Zahlen.
- Eine neue Prüferrunde für Einstieg und Suche, danach der Abschnitt 0.10.0 im Changelog. Tag und Release setzt der Operator.

### Eine Arbeitsfläche

- Ein fester Kopf mit Bestand, Auswahl und den Darstellungen des Gegenstands, der beim Wechsel seine Lage behält. Jede Funktion steht nur an einer Stelle. „Netzwerk“ war unter Personen zweimal erreichbar (Operator, 28. November 2026).
- Nach dem Laden eines Bestands eine ruhige Übersicht statt aller Ansichten zugleich. Eine Fachleserin nannte den Einstieg am 20. November 2026 „fast ein bisschen überfordernd“.
- Jeder Schritt der Auswahl steht im Verlauf, und geöffneter Brief, Suche und Sortierung der Briefliste stehen in der Adresse. Davon fehlt noch die Sortierung.
- Eine alte Adresse führt in die Ansicht, die ihre Aufgabe übernimmt. Eine Seite entfällt erst, wenn Schreibrichtung, Filter, Belege und Direktlinks in der neuen Ansicht geprüft sind. Das betrifft `briefwechsel.html`, `edition-cube.html`, das noch englisch ist, und `wissenskorb.html`.
- Native `<dialog>`-Elemente statt der vier Dialoge mit eigener Fokusfalle im Explorer und des einen auf der Startseite.
- Abnahme: Der feste Aufgabensatz und der Weg von der Auswahl eines Vergleichsfalls über einen einzelnen Brief (HSA 654) zur Edition laufen ohne die alten Seiten, und die [Dichtemessung](testing.md#dichtemessung-2026-11-16) hält ihre Grenzen in allen Ansichten.

- Fachliche Grenzen, die der Umbau erhält: Erwähnungen bleiben von nachgewiesener Korrespondenz unterscheidbar, Absendeorte von erwähnten Orten, Korrespondenten von erwähnten Personen. „Nach Jahren“ behält die Frage der Raum-Zeit-Ansicht nach Orten und Jahren.
- Öffentliche Links in Folien und Skripten werden erst nach der Prüfung der neuen Adressen ausgetauscht.
- Brieftexte, Faksimiles, Anmerkungen am Text und ein TEI-Export je Brief gehören nicht zum Umfang, das Werkzeug führt zur Edition.

### Datenlage und Vergleich

- Datenlage eines Bestands. Je Angabe zu Datum, Ort, Person und Sprache steht, wie viele Briefe sie enthalten, wie viele eine Kennung haben, wie viele nur einen Namen nennen und wo sie fehlt. Jede Zahl nennt ihre Grundmenge und führt zu ihren Briefen. Fehlende Koordinaten, unsichere Datierungen und Personen ohne Normdaten werden zugleich Filter. Das schließt an Situation 3 und den Abschnitt „Muster oder Überlieferung“ an.
- Merkmale mit wenigen Ausprägungen werden Filter, eines davon färbt die Grafiken (Operator).
- Zwei Suchtreffer aus correspSearch nebeneinander laden, die Herkunft jedes Briefs bleibt bis in den Export sichtbar ([Editionsvergleich](project.md#vorschlag-editionsvergleich)).
- Briefe über mehrere Jahre, unplausible und undatierte Briefe bleiben neben der Zeitachse eines Vergleichs erreichbar.
- Der Wissenskorb lässt sich als lokale Datei speichern und wieder laden ([US-55](specification.md#us-55-funde-sammeln-und-der-reihe-nach-in-der-edition-lesen)).

### Zurückgestellt

- Aussagen über Dritte aus GOSSIP, bis die [Lieferform](#gemeinsames-briefmodell) feststeht.
- Briefe, Personen und Orte als ein Register mit Facetten ([US-47](specification.md#us-47-briefe-personen-und-orte-in-einem-register)), bis der Operator die Ansichten abgenommen hat. Es entsteht als benannte Fassung neben den bestehenden Ansichten und führt Liste und Vergleich zusammen.

## Offene Befunde

Der neue Einstieg stürzte am 22. Dezember 2026 in der schmalen Ansicht dreimal mit „Page crashed“ ab, während der Rechner voll ausgelastet war. In 42 weiteren Ladevorgängen kam es nicht mehr vor, die Ursache ist nicht belegt. Nächster Schritt vor einer Übernahme ist derselbe Ladetest auf einem unbelasteten Rechner mit Aufzeichnung des Speichers.

Ein Befund ohne Datum stammt aus den Prüfungen vom 14. bis 29. November 2026 und ist seither nicht nachgestellt.

### Daten und Parser

- Ein Intervall mit nur einem Anfangsdatum steht im Stil eines unbekannten Datums, ohne Hinweis auf das fehlende Ende, und ein von der Edition erschlossener Tag zählt als tagesgenau (Prüfung, 22. Dezember 2026).
- Die Schlüssel für Personen mit HSA-interner Kennung unterscheiden sich zwischen der JSON-Datei und dem Browserparser. Ein geteilter Filterlink auf eine solche Person gilt nur für die Form, aus der er stammt.
- Beim Explorer-Link mit `cs=` blieb der Ladezustand in einem frischen Browser länger als 30 Sekunden stehen.
- Für Briefsätze fehlt ein Link vom Brief in die Edition, weil die PID nur mit Wissen über das Repositorium eine Adresse ergibt.
- Personen ohne Kennung fallen über den Namen zusammen, Platzhalter wie „Unbekannt“ zählen als eine Person. Registerkennungen aus Fragmenten können über Editionen hinweg zusammenfallen.
- Ungetypte Notizen zu weiteren Beteiligten und die Zuordnung mehrerer Empfangsorte zur jeweiligen Handlung sind offen. Für ein Ortsnetz braucht es einen Bestand mit dokumentierten Empfangsorten.
- Eine Sprache „None“ im Filter meldete ein Leser, sie ließ sich nicht nachstellen.

### Personen und Netzwerk

- Im Netzwerk des Archivs stehen 79 Namen zugleich als Briefpartner und als Erwähnte im Außenring, weil es anders als Filter und Profil nur nach der Kennung zählt ([data.md](data.md#namensvorschläge-für-die-personensuche)). Die Zahl hinter „Mit Erwähnten“ ist dadurch vermutlich zu hoch (Prüfung, 24. Dezember 2026). Ob gleiche Namen dieselbe Person meinen, entscheiden Fachleute.
- Ob die Zahlzeile „24 von 282 im Briefwechsel“ mit dem Stufenschalter so verbunden ist, wie der Operator es verlangte.
- Nach einem Klick auf einen Knoten erhielt am 22. Dezember 2026 der Knoten den Fokus. Andere Handlungen, nach denen der Fokus auf das Dokument fiel, sind nicht nachgeprüft.

### Orte und Raum-Zeit

- „Nach Jahren“, die Empfangsorte und der Ausschnitt der Karte sind gebaut und vom Operator nicht gesehen.
- Erwähnte Orte ließen sich am Hugo Schuchardt Archiv als zweite Schicht in Karte und „Nach Jahren“ zeigen (Vorschlag der Bauenden).
- Für Bestände ohne Koordinaten ergänzt entweder die Quelle Ortskennungen, oder der Bestand bekommt eine geprüfte Ortstabelle.

### Zeit

- Das Zeitband des Filters mit den Briefen je Jahr nach dem freigegebenen Entwurf fehlt außerhalb der Übersicht.
- „Ohne Datum“ und „ohne Jahr“ sind zwei Filter für fast dieselbe Menge und zählen Verschiedenes.
- Die Sprachsegmente eines Jahrs sind mit der Tastatur nur über die Legende erreichbar.

### Auswahl und Briefe

- Ist ein Zeitraum gewählt, sagt der Vergleich nicht, dass Briefe ohne eindeutiges Jahr fehlen. Dieselbe Person hat deshalb in der Suche 447 und im Vergleich 438 Briefe (Benchmark).
- Im Jahresvergleich steht die Jahreszahl nur unter der untersten der schräg versetzten Reihen, und die Kästchen unter der Figur nennen ihr Jahr nicht (Benchmark, fünf Prüfer nacheinander).
- Der Vergleich dreier Personen zeigt Themen, Orte und Sprachen nur für die ersten beiden.
- Ein Klick auf eine Zelle des Themenrasters setzt nur das Thema und lässt das Jahr der Zelle außer Acht, obwohl der Hinweis beim Zeigen beide nennt (Operator, 24. Dezember 2026).
- In den Themen steht nirgends, dass die Farbleiste die Sprache der Briefe meint und die Zeile den Gegenstand. „Anteile“ zeigt nach einer Suche eine einzige Fläche ohne Hinweis, dass man sie anklicken kann.
- Zwei Briefe mit derselben Kennung in einer Datei: Der Sprung aus dem Briefdialog in die Liste kann beim ersten statt beim gemeinten landen (Codeprüfung, nicht nachgestellt).
- Bei einer nur erwähnten Person ersetzt der Klick auf eine Zahl im Themenstreifen oder in der Übersicht die gewählte Person und öffnet mehr Briefe, als sie nennen.
- Für Tagesgenauigkeit, Normdaten und Körperschaften stehen je mehrere Wörter in der Oberfläche. „Koordinaten nachladen“ benennt die Technik.

### Durchsicht der veröffentlichten Seite, 24. Dezember 2026

Aus der [Durchsicht mit dem Hugo Schuchardt Archiv](../research-artefacts/review-2026-12-24/README.md). Was behoben ist, steht im [Journal](journal.md#2026-12-24-befunde-der-durchsicht-behoben). Offen sind:

- „Nach Jahren“ lässt Orts- und Jahresfilter außer Acht, damit der Vergleich sichtbar bleibt. Die Überschrift sagt das nicht (Nummer 19).
- Die Grundkarte beschriftet Länder und Städte englisch und in heutigen Grenzen (Nummer 20).
- Der Wissenskorb hat eine andere Navigation als der Explorer und englische Wörter (Nummer 21).
- Die Personenliste baut alle Zeilen auf einmal und braucht auf einem langsamen Rechner knapp drei Sekunden. Die Briefliste lädt schrittweise nach (Nummer 22).
- Wer das Ende eines Zeitraums vor den Anfang setzt, erhält das eine zuletzt eingegebene Jahr. Das ist so gebaut, gesagt wird es nicht (Nummer 9).
- Lacombe und Urquijo sind im Netzwerk sichtbar, aber ohne Namen. Der Winkel verschobener Punkte weicht vom Jahr ab, bei Urquijo am Bildschirm um rund drei Jahre (Nummer 3).
- Die Karte einer Auswahl ohne kartierbaren Ort bleibt leer, nur die Überschrift sagt „0 von 635“ (Nummer 12).
- Die Briefsuche findet die Wörter auch bei verschiedenen Personen desselben Briefs. „Hugo Meyer“ trifft Briefe zwischen Hugo Schuchardt und jemandem namens Meyer.
- Ein unbekannter Ort im Parameter `placeDetail` bleibt ohne Hinweis (Nummer 8).
- Die Knöpfe der Personen und Themen in der Übersicht heißen für Hilfsmittel anders, als sie aussehen (Nummer 18).
- Der Fuß mit der Auswahlzeile liegt im Hauptbereich der Seite, und die Hauptüberschrift steht außerhalb aller Bereiche, was axe-core meldet (Nummer 18).

### Listen und Vergleich

- Die [Dichtemessung](testing.md#dichte-der-ansichten-am-2026-12-22) meldet für Briefliste und Personenliste mehr Elemente, als das Arbeitsprofil erlaubt, und auf dem Telefon für alle Ansichten außer der Übersicht.
- Für dieselbe Einheit stehen Brief, Nachweis, Briefnachweis und Beleg nebeneinander, so auf der Projektseite. Angenommen war „Briefe“ als eine Zähleinheit.
- Der Reiter „Karte“ der Korbseite steht auch bei Beständen ohne Koordinaten.
- „Person zum Korb“ im Personen-Dialog zieht den Stern der Zeile nicht nach. „Zum Wissenskorb“ legt ohne Hinweis die ganze Auswahl in den Korb. Die Korbseite zeigt unter „Jahre aktiv“ ein Jahr statt einer Anzahl.
- Aktive Filter sollen in allen Darstellungen gleich benannt sein, die Singularformen im allgemeinen Vergleich sind nicht geprüft.

### Barrierefreiheit und Telefon

- Mehrere Sprachfarben erreichen den Kontrast für Grafikteile nicht, das Werkzeug stützt sich auf die Tabellen.
- Weitere Gruppen der Durchsicht mit der Zahl der Prüfer, darunter auch schwere, führt die [Liste aller Befundgruppen](../research-artefacts/review-2026-11-29/README.md).

### Falsche oder irreführende Aussagen der Oberflächen

Aus der [Analyse vom 22. Dezember 2026](../research-artefacts/ui-analysis-2026-12-22/README.md). Behoben sind die Breiten im Sprachbalken, die verdeckten Säulen, die Kopfsuche, die Eingabetaste der Startseite und der Widerspruch zwischen Auswahl und Grafik im Briefwechsel. Offen sind:

- „N andere Briefe nennen X“ zählt Fußnoten der heutigen Edition mit. Die Zeile sagt das jetzt selbst, trennen lässt sich beides nur mit dem TEI der Edition, die CMIF-Datei unterscheidet es nicht. Der Abruf aller Briefe braucht das Ja des Operators.
- Eine Suche in correspSearch lädt bei vielen Briefen lange, 499 Briefe zu Bessel brauchten am 24. Dezember 2026 in einem Lauf 99 Sekunden, nachdem die Suche schon mehrere Zählabfragen gestellt hatte. Der Dialog nennt den Fortschritt.
- Im Dialog „Briefdaten öffnen“ steht dieselbe Person mit gleicher Briefzahl in zwei Gruppen, ohne Hinweis, ob es dieselben Briefe sind. Dass geladene Briefe den geöffneten Bestand ersetzen, steht nirgends (zwei Leser, 24. Dezember 2026).
- Keine Ansicht sagt, wer Personen und Themen zugeordnet und wer sie geprüft hat.

### Erklärende Sätze in den übrigen Ansichten

Der Operator will Erklärungen aus der Fläche haben, in ein Zeichen, einen Tooltip oder das Element selbst ([Wortlaut](design.md#2026-12-22-übersicht-mit-gelben-markierungen)). Übersicht, Personenprofil, Ortsliste, Karte und Zeit sind umgebaut. Die folgenden Stellen bleiben, bis sie jemanden bei der Arbeit stören:

- Vergleich: Summen in Kästen, an den Säulen und darunter. Sie kamen dazu, weil Testleser die Summen sonst einzeln zusammensuchen mussten.
- Personenliste: zwei Zeilen und drei Bedienelemente je Person. Eine einzige Zeile machte Merken und Vergleichen schwerer auffindbar.
- Briefe: was „von“ und „an“ bedeuten.
- Themen: Länge der Legende.
- Netzwerk: Lesart von Winkel und Abstand.
- Kalender: Bedeutung der untersten Zeile.

Angaben, die einen Fehlschluss verhindern, bleiben auf jedem dieser Wege erreichbar.

### Lesbarkeit der Übersicht und der Personenansicht

Ein Leser ohne Vorwissen verstand am 22. Dezember 2026 beide Ansichten, stockte aber an diesen Stellen. Sie gehören zur Neuordnung.

- Themen heißen wie Sprachen.
- Winkel und Abstand im Kreis der Übersicht erklärt nur das Infozeichen, Jahre und Ringe zeigt erst die Personenansicht.
- Bei einer seltenen Sprache markiert die Legende „Übrige Sprachen“, und die Punkte behalten die Farbe der häufigsten Sprache. Nach einem Klick in der Legende auf eine Sprache addiert die Liste im Menü, statt zu wechseln (dritter Leser, 2026-12-22).
- Nach der Wahl eines Orts bleiben die Punkte der Karte farbig, während die Personen ausgrauen (dritter Leser).
- Dass Brieftexte nur in der Edition stehen, sagt die Oberfläche nicht (dritter Leser).
- Der Bearbeitungshinweis zum Bestand ist englisch und nennt einen Skriptnamen (dritter Leser).
- „Filter aufheben“ steht auf dem Telefon doppelt.
- Wer die Person im Mittelpunkt war, sagt nur die Startseite, nicht die Übersicht. Der Pfeil neben den Überschriften, „CMIF öffnen“ und die Größe der Kartenpunkte bleiben unerklärt (zweiter Leser, 2026-12-22).
- Die Startseite bietet viele gleichrangige Links mit ähnlichen Namen (Netzwerk, Verflechtungen, Ortsnetz, Ortsverbindungen), und kein Hinweis sagt, womit man beginnt. Zwei Leser nannten das unabhängig voneinander als größte Hürde.
- „Datenlage“ und „Bestand und Datenlage“ erklären sich nicht.

## Ausstehende Prüfungen

- Ein Lauf mit Screenreader und prüfbarer Sprachausgabe, 200 Prozent Zoom über alle Ansichten, physische Touchgeräte.
- Aufgaben für US-49 bis US-55 im Skript `verification/task_set.py`. Die Antworten stehen als Rechenweg in den Stories.
- Dichtemessung des Einstiegs, der am 29. November 2026 über den Grenzwerten für Textstile lag.
- Die als „von Hand“ markierten Aufgaben des [festen Aufgabensatzes](testing.md#feste-aufgaben).
- Wissenskorb mit Einträgen, dunkle Grundkarte und Exportdialog im neuen Farbschema.
- Die Abnahme der Ansichten am Bildschirm durch den Operator, der die meisten seit ihrem Umbau im November 2026 nicht gesehen hat. Sie folgt sinnvoll auf die Neuordnung. Die fachliche Abnahme durch Forschende steht ebenfalls für alle Ansichten aus.
- Der Kopf vor und nach einem Wechsel der Darstellung in breitem und schmalem Fenster: gleiche Lage, sichtbarer aktiver Zustand, Rückkehr des Fokus.

## Aufräumen

Jeder Umbau erhält einen Vergleich gegen den bisherigen Stand. Briefnachweise, Datierungsgenauigkeit, Quellenangaben und veröffentlichte Direktlinks sind die Prüfgrößen.

- Die Modulnamen `knowledge-path.js` und `research-paths.js` passen nicht mehr zu ihrem Inhalt. `places-view.js` schreibt `style.display` direkt.
- Helfer für Hinweisfelder, Trefferprüfung und die zentrale Person bestehen mehrfach ([architecture.md](architecture.md#ungenutzt)).
- Testdateien lassen sich aus `docs/` verlagern, sobald der Testserver des Browsertests angepasst ist. Favicon, `schoenbach.xml` und `hsa.xml` werden verwendet.

## Gemeinsames Briefmodell

Was das Werkzeug vom gekürzten Modell liest, steht in [data.md](data.md#gemeinsames-brief--und-aussagemodell). Offen ist:

- Die Lieferform. CMIF enthält weder Stimme und Stand einer Aussage noch die Funktion einer Stelle. Naheliegend ist, dass das Werkzeug das JSON von GOSSIP neben CMIF und TEI liest. Zu entscheiden im Projekt GOSSIP.
- Der kleinste Schritt im Parser: Ziel und Familie eines `ref` erhalten, statt die Stelle als Kennung einer Person zu deuten. Heute zählt jede Stelle als eigene erwähnte Person.
- Welche Figuren die Aussagen zeigen ([US-45](specification.md#us-45-aussagen-über-dritte-mit-ihrem-prüfstand-sehen)). Die textlastigen Ansichten von GOSSIP hat der Operator abgelehnt. Naheliegend sind eine weitere Stufe des Korrespondenzkreises und der Beleg mit Zitat und Prüfstand im Briefauszug.
- Die Unterscheidung von Brieftext und Kommentar an jeder Erwähnung. Für das Hugo Schuchardt Archiv verlangt sie den Abruf aller Briefseiten mit Erwähnungen und damit die Zustimmung des Operators.
- Ein Schalter zwischen dem, was der Nachweis nennt, und dem, was erwähnt wird, in jeder Ansicht, und der Bestand als Filter und Farbe bei mehreren Dateien (Vorschlag der Bauenden).
- Die Gleichsetzung zweier Nachweise als ein Brief ([ADR-011](specification.md#adr-011-übereinstimmung-über-bestände-benennen-nicht-zusammenführen)).

## Veröffentlichung

GitHub Pages liefert den gepushten Stand von `main` aus `docs/`. Die jüngste markierte Version ist `v0.9.0`, ein [Pre-release](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/releases/tag/v0.9.0) am Commit `16eb8d5` mit dem Prüfstand `reviewed`. Alles danach steht im Changelog unter „Unreleased“. Ob ein lokaler Stand öffentlich ist, zeigt der Vergleich von `main` und `origin/main`.

Der Abschnitt des Aufsatzes zur Promptotyping-Methode, der das Werkzeug beschreibt, ändert mit der Richtung seinen Gegenstand und ist nicht nachgezogen.
