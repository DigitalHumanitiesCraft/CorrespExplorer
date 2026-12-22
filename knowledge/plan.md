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
updated: 2026-12-13
authors: [Christopher Pollin]
template:
  name: Vorlage Plan
  version: 0.3
  url: https://dhcraft.org/Promptotyping/promptotyping-document/plan
  alias: https://dhcraft.org/Promptotyping/#promptotyping-document-plan
related: [specification, testing, journal]
---

# Plan

## Zugang zu den Ansichten

Am 13. Dezember 2026 hat der Operator die Umsetzung mit unabhängigen Prüfungen und anschließender Veröffentlichung auf dhcraft.org beauftragt. Die neuen Ansichten müssen mit den vertrauten Darstellungen an denselben Briefen vergleichbar bleiben. Die Ablösung einzelner Seiten im bisherigen Ausbauplan setzt voraus, dass ihre Funktionen und Direktlinks erhalten sind.

- Einstieg über Bestandssuche, CMIF-Import oder einen namentlich bezeichneten realen Bestand. Die Übersicht eines Bestands verbindet Zeit, Personen, Orte und Themen mit einer Auswahl und einem Weg zur Briefliste.
- Über den Gegenstand wechseln die Darstellungen. Bei Personen gehören Liste, Korrespondenzkreis, Erwähnungen und Briefwechsel zusammen, bei Orten Liste, Karte, Ortsnetz und Raum-Zeit-Ansicht. Themenliste und Treemap bleiben erreichbar. Vergleiche nach Personen, Orten und Zeiträumen sowie Verflechtungen und Zusammenhänge mehrerer Bestände bleiben getrennt prüfbar.
- Die frühere Kalender-Heatmap und die Chronik als Karten, Kompaktliste und zweispaltiger Verlauf sind in der Git-Fassung vor `c6185bc` nachweisbar. Die bisherigen Weiterleitungen sind durch eigene Darstellungen im Zeitbereich ersetzt. Briefe ohne genauen Tag bleiben separat verfügbar.
- Die eigenständigen Wege über `briefwechsel.html`, `edition-cube.html` und `wissenskorb.html` samt Belegen und Exporten weiter prüfen. Bei lokalen Importen dürfen keine Dateiinhalte über eine geteilte Adresse an andere Personen gelangen.

Erste Probe am Hugo Schuchardt Archiv. Über die Übersicht die Grazer Briefe des Jahres 1913 öffnen, eine ungenaue Datierung am Einzelbrief prüfen und mit unveränderter Jahresauswahl zurückkehren. Die abweichenden Grenzen von Atlas und Explorer sind beim Wechsel der Quelle und bei unvollständigen Daten zu prüfen.

## Übernahme des Bestandsvergleichs

Arbeitsstand vom 12. Dezember 2026. Die [Rollenansicht](specification.md#rollenvergleich-im-atlas) ist lokal erprobt. Der Import schützt vor konkurrierenden lokalen Fassungen mit gleicher Quellenadresse. Offen bleibt die Zuordnung von Fassungen mit abweichenden oder fehlenden Quellenadressen. Der bisherige Atlas und die kuratierte Edition wenden unterschiedliche Regeln für abgelehnte Personenverknüpfungen an. Eine Übereinstimmung der Paarzahlen in einer Stichprobe erlaubt keine Gleichsetzung der Verfahren. Die Übernahme von Texten, privaten Aussagen und Leserannotationen ist offen und nicht Teil dieser Ansicht.

Der Plan führt, was an CorrespExplorer offen ist: angenommene Vorhaben, die noch nicht gebaut sind, offene Befunde und Fragen, die der Operator entscheidet. Er wird fortgeschrieben und nicht angesammelt, Erledigtes geht ins [Journal](journal.md), Entscheidungen gehen als ADR in die [Specification](specification.md#entscheidungen). Was die nächste Session zuerst tut, steht im Abschnitt `## Open` des Journals. Die Abnahme jedes Schritts misst sich an den Kriterien und festen Aufgaben der Stories.

Herkunft der Punkte: Operator, unabhängige Prüfung (Agent ohne Kenntnis der Bauenden), Bauende (die Session oder der Agent, die gebaut haben), Durchsicht (Prüfung durch Agenten nach dem Bau). „Wartet auf den Operator“ heißt, dass ohne seine Entscheidung nicht weitergearbeitet wird.

## Ausbau bis 0.12.0

Angenommen vom Operator am 2026-11-29 („ja, alle vier, trag den plan ein und leg los“) auf seinen Auftrag, CorrespExplorer zu einem Werkzeug zu machen, „das man wirklich verwenden kann“. Leitbefund: Atlas und klassischer Explorer sind zwei Werkzeuge mit eigenen Zuständen, Menüs und Gestaltungen. Brauchbar wird CorrespExplorer mit einer Arbeitsfläche und einem Weg: Bestand finden, Auswahl treffen, Briefe prüfen, Ergebnis sichern oder teilen.

Entscheidungen des Operators vom 2026-11-29, ausgeführt in [specification.md](specification.md#entscheidungen) als ADR-012 bis ADR-015:

1. Der Atlas wird die einzige Arbeitsfläche, der klassische Explorer entfällt in 0.11.0. Alte Adressen leiten weiter.
2. Hauptaufgabe bis 0.12.0 ist die Erkundung eines Bestands, der Editionsvergleich kommt als Ausbau in 0.12.0.
3. Die Hauptaktion folgt der lokalen Wahl. Ist eine Jahresmarke gewählt, öffnet sie deren Briefe.
4. Im Briefwechselvergleich steht die gemeinsame Person oben, mit kurzem Hinweis.

### 0.10.0, Abschluss und Grundlagen

- Bestandssuche: Trefferliste in Gruppen „Personen“ und „Bestände“, ein Satz zu CMIF und correspSearch, Personenregister mit Briefzahl je Person, damit die Rangfolge nicht von einer Heuristik abhängt.
- Eine Zähleinheit „Briefe“ in allen Oberflächentexten.
- Export: eindeutige `id` über Bestände, Dateinamen mit Bestand und Zeitraum, Themen und Datierungswortlaut im CSV.
- Bestätigte kleinere Befunde: Tabfolge und Singular der Raum-Zeit-Marken, Worttrennung bei 360 px, Zeile „45 von 59 angezeigt“, Wien unter zwei GeoNames-Kennungen.
- Entscheidungen 3 und 4 umsetzen.
- Journal verdichten.
- Abnahme: alle Prüfungen grün, eine neue Prüferrunde findet auf Startseite und Bestandssuche keinen Bedienfehler.

### 0.11.0, eine Arbeitsfläche

- Fester Arbeitskopf mit Bestand, aktiver Auswahl und den Darstellungen des Gegenstands. Hauptnavigation nach Gegenständen: Übersicht, Briefe, Personen, Orte, Zeit, Themen.
- Personenliste und Korrespondenzkreis, Themenraster, Zeitansicht, Briefliste mit Suche und Wissenskorb ziehen in den Atlas. Danach entfallen klassischer Explorer, separate HSA-Vergleichsseite und doppelte Kopfzeilen, alte Adressen führen über eine Weiterleitung in die neue Ansicht. Die Baufolge unter [Neubau der gemeinsamen Arbeitsfläche](#neubau-der-gemeinsamen-arbeitsfläche) gilt weiter.
- Verlauf und Teilen: jede Auswahl ein Verlaufseintrag, geöffneter Brief, Briefliste, Filter und Vergleich in der URL.
- Nach dem Laden eines Bestands zuerst eine ruhige Übersicht mit einer Frage statt aller Ansichten zugleich (Rückmeldung der Fachleserin vom 2026-11-20).
- Barrierefreiheit: native `<dialog>`, Touchziele ab 24 px, Kontraste der Sprachfarben, Screenreader-Lauf auf einem Rechner mit NVDA.
- Abnahme: Aufgabensatz und der Weg Fallauswahl, Brief 654, GAMS laufen ohne die alten Seiten, die Dichtemessung hält die Grenzen in allen Ansichten.

### 0.12.0, Ausbau und Erprobung

- Bestände aus correspSearch kombinieren: zwei Suchtreffer nebeneinander laden, die Herkunft jedes Briefs bleibt bis in den Export sichtbar ([Editionsvergleich](project.md#vorschlag-editionsvergleich)).
- Datenlage als Filter: fehlende Koordinaten, unsichere Datierungen, Personen ohne Normdaten.
- Merkmale mit wenigen Ausprägungen werden Filter, eines färbt die Grafiken.
- Wissenskorb als Arbeitsstand, der sich als lokale Datei speichern und wieder laden lässt.
- Erprobung mit zwei bis drei Forschenden an eigenen Fragen, ihre Urteile wörtlich im Journal.
- Abnahme: Mindestens eine Forscherin beantwortet eine eigene Frage mit dem Werkzeug und vollzieht den Weg zu den Briefen nach.

Zurückgestellt: Aussagen über Dritte aus GOSSIP (Lieferform offen), Register aus Briefen, Personen und Orten (als eigene Fassung nach 0.11.0).

## Richtung

Der Operator hat am 2026-11-14 entschieden, dass CorrespExplorer das Sichtwerkzeug für das gemeinsame Briefmodell des Projekts GOSSIP wird, mit wenigen großen Ansichten über einer gemeinsamen Auswahl ([design.md](design.md#rückmeldungen-des-operators)). Seine Urteile vom Abend sind als [gemeinsame Regeln aller Ansichten](design.md#gemeinsame-regeln-aller-ansichten) zusammengefasst. Gebaut sind Startseite, Startansicht, Briefliste, Zeit als eine Ansicht, Themen als Raster und Anteile, die geteilten Teile der Auswahl und seit `7e04269` der Durchgang über alle Ansichten nach diesen Regeln. Die Promptotyping-Folge, die er am 2026-11-14 für alle Projekte verlangt hat, ist mit der Übergabe in `ce4dcf4` gelaufen. Am 2026-11-15 hat er über die koordinierende Session verlangt, alle Projekte auf eine fertige, stabile Version zu bringen. Für CorrespExplorer ist das `v0.9.0` ([Veröffentlichung](#veröffentlichung)).

### Offene Übernahmen aus der Meta-Edition

Der Operator hat am 2026-12-17 die eigenständige Korrespondenz-Meta-Edition beendet. CorrespExplorer ist seither der einzige Ort für den Vergleich mehrerer Briefeditionen. Gebaut und geprüft sind der Rollenvergleich über gemeinsame Normdaten und der Abgleich von VIAF und GND ([Übernahme des Bestandsvergleichs](#übernahme-des-bestandsvergleichs)). Für 0.12.0 bleiben zwei Übernahmen offen.

- Datenlage eines Bestands: Je Angabe (Datum, Ort, Person, Sprache) zeigt eine Übersicht, wie viele Nachweise sie enthalten, wie viele eine Kennung haben, wie viele nur einen Namen nennen und wo sie fehlt. Jede Zahl nennt ihre Grundmenge und führt zu genau diesen Nachweisen. Das schließt an den Punkt „Datenlage als Filter“ an.
- Datierungen im Zeitvergleich: Briefe über mehrere Jahre, unplausible und undatierte Nachweise bleiben neben der Zeitachse erreichbar. Beim Schuchardt-Brief 8307 stehen das angegebene Jahr 1919 und der Poststempel 1900 getrennt.

Brieftexte, Faksimiles, Anmerkungen am Text und der TEI-Export je Brief gehören nicht dazu, CorrespExplorer führt zur jeweiligen Edition.

## Durchgang nach den gemeinsamen Regeln

Beauftragt vom Operator („Können wir das jetzt auch noch mal vereinheitlichen mit dem anderen Feedback, das wir haben?“), gebaut in `7e04269` und `65ea4b8` ([Journal](journal.md)), von ihm nicht gesehen. Drei Fragen daraus liegen bei ihm ([Journal](journal.md#open)). Offen geblieben, Regelnummern in Klammern, Herkunft: Bauende, koordinierende Session:

- Start: Kreis und Karte ohne sichtbare Erklärung von Lage und Größe (5, 8). Die Themenfarbe ist seit der Abschlussrunde vereinheitlicht. Ob die vorhandene Legende für Forschende genügt, bleibt eine Frage der fachlichen Nutzung.
- Außerhalb der Startansicht steht neben der Sprachlegende weiter das Zeichen „Sprache“ der Schiene mit der vollen Sprachliste (`syncRail()` in `explore.js` blendet es nur auf der Startansicht aus), die Marke „Übrige Sprachen“ öffnet dieselbe Liste. Ob das die zweite Sprachliste ist, die Regel 2 ausschließt, ist nicht beurteilt (kuratierende Session, am Code).
- Ein Bild des Operators zeigte das Zeitdiagramm der Startansicht mit Balken in voller Höhe und einer Farbe. Der Zustand ließ sich nicht nachstellen, ein Codepfad, der ihn erzeugen konnte, ist behoben und hat eine Smoke-Prüfung ([testing.md](testing.md#browser-smoke-test)). Ob das Bild damit erklärt ist, ist offen.

Regel 9 sieht vor, dass ein Bestand, dem etwas fehlt, das einmal als ruhigen Satz sagt. Auf der Startseite hat der Operator diesen Satz entfernen lassen, er steht dort nur in der Textalternative. Herkunft: distillierende Session.

## Register aus Briefen, Personen und Orten

Briefe, Personen und Orte als ein Register mit Facetten, zurückgestellt, bis der Operator die Ansichten abgenommen hat, dann als benannte Fassung am Hugo Schuchardt Archiv neben den bestehenden Ansichten, auf die Frage des Operators („Können wir Briefe, Personen und Orte sinnvoll in eine Ansicht zusammenführen …?“). Nichts Bestehendes entfällt vor seinem Vergleich. Derselbe Schritt führt Liste und Vergleich zusammen. Vorgeschlagen als [US-47](specification.md#us-47-briefe-personen-und-orte-in-einem-register). Herkunft: Operator, Zurückstellung koordinierende Session. Nicht begonnen.

## Kopf und Fuß für den Explorer

Startseite, Atlas, klassischer Explorer und Projektseite verwenden dieselbe Wortmarke und dieselben Projektlinks. Export liegt in beiden Arbeitsbereichen bei der Auswahl. Die mobile Darstellung und der Fokus sind unter [Öffentliche Einstiege und Seitenrahmen](testing.md#öffentliche-einstiege-und-seitenrahmen) geprüft.

## Aufgabensatz und Prüfungen

- Die als „von Hand“ markierten Aufgaben bleiben offen. Der automatisierte Browserlauf vom 2026-11-16 ist in [testing.md](testing.md) dokumentiert. US-40 ist seit der Entscheidung des Operators vom 2026-11-16 gebaut und im Browserlauf bestanden.
- Die zwölf Aufgaben der Bedienprüfung der Raum-Zeit-Ansicht sind im Repository nicht festgehalten. `task_set.py` führt ihre Gegenstände als ST-a bis ST-l, aus den Skripten der Prüfung rekonstruiert. Herkunft: Bauende.
- Die unabhängige Durchsicht der Abschlussrunde ist erfolgt. Ein neuer axe-core-Lauf über alle Ansichten bleibt offen.
- Die weitere fachliche Prüfung des Korrespondenzkreises bleibt offen. Enter, Escape und Fokus wurden unabhängig geprüft.
- Screenreader und eine vollständige Prüfung aller Ansichten bei 200 Prozent Zoom bleiben offen.

## Aufräumen

Der Aufräumplan hält Briefnachweise, Datierungsgenauigkeit, Quellenangaben und veröffentlichte Direktlinks als Prüfgrößen fest. Jeder Umbau erhält einen eigenen Vergleich gegen den bisherigen Stand. Die technische Bereinigung der alten Seitenleiste, der Vergleichssteuerung und der zugehörigen CSS-Regeln steht im [Journal-Archiv](journal-archive.md#2026-11-29-bereinigung-des-klassischen-explorers).

Die gemeinsame [Briefwechselauswertung](architecture.md#briefwechsel-im-personenvergleich) ist umgesetzt. Ihre Quellenprüfung steht unter [Jahresvergleich der Briefwechsel](testing.md#jahresvergleich-der-briefwechsel).

Import, Filterauswertung und Briefbelege sind vereinheitlicht. [Datenfluss](architecture.md#datenfluss), [Importprüfung](testing.md#import-filter-und-verlauf) und [Belegprüfung](testing.md#gemeinsame-briefbelege)

Die [Kameramessung](testing.md#kamerabewegung-in-raum-und-zeit) schließt die Prüfung der wiederholten Zeichenarbeit ab. Im schmalen Atlas ohne Filter können sich dicht beieinanderliegende Marken überdecken. Graz 1913 lässt sich nach Orts- und Jahresfilter antippen.

Der [öffentliche Einstieg](architecture.md#seiten) ist zusammengeführt. Die [Browserprüfung](testing.md#öffentliche-einstiege-und-seitenrahmen) umfasst ältere Direktlinks, Dateiimport und Export. Favicon, `schoenbach.xml` und `hsa.xml` haben aktive Verbraucher. Testdateien lassen sich erst nach Anpassung des Browser-Testservers aus dem öffentlichen Ordner verlagern.

Offene kleinere Befunde bleiben die Modulnamen `knowledge-path.js` und `research-paths.js`, die direkten `style.display`-Schreibzugriffe in Erwähnungen und Orten und wiederholte Helfer für Hinweise und Trefferprüfung. Sie gehören zu dem jeweiligen Umbau, sobald dort ein gemeinsamer Verbraucher feststeht.

## Neubau der gemeinsamen Arbeitsfläche

Rückmeldung vom 2026-11-28. Unter „Personen“ ist das Netzwerk zweimal erreichbar. Das Menü der Hauptnavigation wird aus VIEW_GROUPS erzeugt. Gleichzeitig verschiebt syncViewVariants dieselbe Gruppe von Darstellungsschaltern in den Kopf der gerade aktiven Ansicht. Diese Köpfe liegen in unterschiedlich aufgebauten Containern. Netz, Liste und Vergleich verändern daher die Position der Bedienung beim Wechsel. Die Screenshots belegen die doppelte Navigation. Welche Anteile des sichtbaren Sprungs auf Layout, Fokus oder Scrollposition entfallen, bleibt bis zur Bildschirmprüfung offen.

### Sollzustand

Die Hauptnavigation wählt den Gegenstand der Untersuchung: Übersicht, Briefe, Personen, Orte, Zeit oder Themen. Ein dauerhaft montierter Arbeitskopf zeigt Bestand, aktive Auswahl und die Darstellungen des aktuellen Gegenstands. Bei Personen stehen Liste und Netzwerk an derselben Stelle. Erwähnungen erhalten eine klar benannte Beziehung zum untersuchten Gegenstand. „Briefwechsel vergleichen“ erscheint nach der Auswahl von zwei Personen. Der Vergleich behält denselben Arbeitskopf und bietet die Rückkehr zur Auswahl an. Filter, Dateiimport und Belegliste behalten ihre Position. Fachliche Einheiten wie Briefe, Personen, Absendeorte und Erwähnungen stehen an ihren Zahlen.

### Zwischenstand des Neubaus

Am 2026-11-28 entstand der feste Arbeitskopf neben den bisherigen Ansichten. Der Darstellungswechsel hängt keine Bedienelemente mehr zwischen Ansichtsköpfen um. Der unabhängige DOM-Test bestätigte die Personenstrecke einschließlich der beiden Korrespondenzen für 1913, des Editionslinks zu Brief 654, des Fokus beim Schließen und der wiederhergestellten Auswahl bei Zurück. Der vollständige Durchgang der Einzelansichten und die Sichtprüfung bleiben Aufgaben des Umbaus.

### Baufolge

1. Ausgangsstand sichern. Commit 911fa48 und die vorhandenen lokalen Änderungen sind getrennt. Die Arbeitsvariante entsteht neben dem veröffentlichten Stand. Alle öffentlichen Einstiege und der zugehörige Prüfstand bleiben nachvollziehbar.
2. Personen als erste vollständige Arbeitsstrecke neu aufbauen. Ein Arbeitskopf besitzt die Darstellungsschalter und verwaltet Fokus sowie Wechsel. Die Kopfmenüs für Personen und Orte sowie das Umhängen von view-variants entfallen in dieser Variante. Die Personenliste markiert zwei Partner, der Vergleich öffnet eine Belegliste, ein Brief öffnet den Editionsnachweis. Browser-Zurück und Direktlinks führen zur vorherigen Auswahl.
3. Das erprobte Grundlayout auf Übersicht, Briefe, Orte, Zeit und Themen anwenden. Pro Ansicht dieselben Zonen für Titel, Auswahl, Darstellung und Beleg. Vor dem Ersatz einer Ansicht ihre Aufgaben anhand von specification.md prüfen. Karte und Ortsliste betreffen dieselben Absendeorte. Erwähnungen sind von nachgewiesener Korrespondenz unterscheidbar. Raum-Zeit behält ihre eigene Frage nach Absendeorten und Jahren. Briefe ohne eindeutiges Jahr bleiben erreichbar.
4. Alte Oberflächen nach der Migration entfernen. Dazu zählen doppelte Kopfzeilen, Menühandler, unbenutzte Stile und die separate HSA-Vergleichsseite nach Abgleich von Schreibrichtung, Filtern und belegten Sonderfällen. Alte Demo-Adressen führen über eine Kompatibilitätsroute zur integrierten Ansicht. Parser, Datenquellen, Quellenverweise und fachlich verwendete Testdaten sind Teil des Ausgangsstands der neuen Oberfläche.
5. Prüfung vor der Veröffentlichung. Modultests und feste Forschungsaufgaben ausführen. Per DOM und HTTP Direktlinks, Importbestand, beide Schreibrichtungen und den Pfad Fallauswahl → Brief 654 → GAMS nachvollziehen. In Desktop- und Mobilbreite den Kopf vor und nach Darstellungswechsel prüfen. Das Bedienziel ist eine gleichbleibende Position der Navigation, ein sichtbarer aktiver Zustand und eine nachvollziehbare Fokus-Rückkehr. Die Bildschirmabnahme erfolgt anhand des gebauten Ergebnisses. Erst danach die geprüften öffentlichen Demo-Links in Folien und Skripte übernehmen.

## Nächster Promptotype für die Arbeit mit einem Bestand

Die Durchsicht vom 2026-11-28 umfasste die elf Arbeitsansichten im Explorer sowie Start, Projektinformation, Wissenskorb und den separaten HSA-Vergleich. Der Operator hat die Erkundung eines Bestands als Hauptaufgabe und den integrierten Briefwechselvergleich beauftragt. Der neue Arbeitsstand führt die Filterzeile oberhalb der Ansichten und nutzt die gemeinsame Briefleiste auch für Vergleich, Netzwerkbelege und Erwähnungen. Die ausgewählten Briefwechsel zeigen pro Jahr auch die Schreibrichtungen. Die visuelle Abnahme und die Prüfung aller Ansichten stehen aus.

- Auswahl und Navigation: Die aktive Auswahl steht oberhalb der Darstellung. Die Bestandsbezeichnung bleibt in der Kopfzeile. Darstellungswechsel wie Liste und Karte von Aktionen auf einer Auswahl wie Vergleichen unterscheiden. Direktlinks und Browser-Zurück anhand derselben Aufgaben prüfen.
- Briefbeleg: Kalender und Belegleiste verwenden die Zeilen der Briefliste. Beim Kalender bleibt die Liste direkt am Tag. Für die gemeinsame Belegleiste sind die Rückkehr zum auslösenden Element, der Wechsel des Filters und das Verhalten mit eigenen CMIF-Dateien am Bildschirm zu prüfen.
- Ansichten: Übersicht als Einstieg beibehalten. Absendeorte und erwähnte Orte, Korrespondenten und erwähnte Personen fachlich trennen. In der Zeitsicht Jahresverlauf und Einzelbriefe als Überblick und Detail zusammenführen. Die räumliche Ansicht der Orte und den Briefwechselvergleich an ihren verschiedenen Forschungsfragen prüfen.
- Alter HSA-Vergleich: Bevor die separate Seite entfällt, die beiden Schreibrichtungen, Filter und Altlinks gegen die integrierte Ansicht testen. Der Jahresvergleich zeigt zunächst den Umfang je Briefwechsel. Eine kleinere Navigation allein ersetzt die Richtungsinformation nicht.
- Der [räumliche Arbeitsbereich des Atlas](atlas.md#ortsvergleich-in-raum-und-zeit) steht zur Bildschirmabnahme. Die Aufgaben prüfen die räumliche und zeitliche Vergleichbarkeit zweier Absendeorte, den Perspektivwechsel und den Briefbeleg.

## Bestandsfindung und Briefwechsel im Atlas

Die [Bestandssuche und die weiteren Ansichten](atlas.md#bestandssuche-und-weitere-ansichten) sind im Atlas umgesetzt. Die fachliche Prüfung folgt einer Aufgabe vom Auffinden eines Bestands über ein ausgewähltes Briefpaar bis zum Editionsbeleg. Die korpusübergreifende Namensauflösung beruht auf expliziten Normdaten. Entscheidungen über weitere Standardansichten stehen aus.

## Warten auf den Operator

- Explorer als eigene Gattung neben den Craftern, mit gemeinsamem Kern und weiteren Explorern, etwa für TEI (Idee des Operators, 2026-12-22, [Wortlaut](design.md#2026-12-22-personenansicht-und-explorer-als-gattung)). Vorschlag der Session: erst mit einem zweiten Explorer und dessen echten Daten herauslösen.

- Die Abnahme aller Ansichten am Bildschirm, die er seit ihrem Umbau nicht gesehen hat.
- Die verbleibenden Fragen aus dem Durchgang über die Ansichten, im Wortlaut im [Journal](journal.md#open).
- Herkunft und Rechteinhaber des Logos des Werkzeugs ([data.md](data.md#rechte-und-lizenzen)). Seit 2026-11-29 zeigt der Atlas-Einstieg das Logo auf seine Anweisung, Urheber und Lizenz sind in `docs/assets/correspexplorer/PROVENANCE.md` nachzutragen.
- Datierungswahl im Export. Bei Brief 8307 tragen `date` und `year` in CSV und JSON die CMIF-Werte (1919), die angewandte Lesart steht in `atlas_date_applied` und `atlas.dateDecision`. Ein Export für 1900 enthält damit einen Brief mit `year` 1919. Ob die Hauptspalten der angewandten Lesart folgen, ist eine fachliche Entscheidung. Herkunft: unabhängiger Leser.
- Die Form des Netzwerks, fünf Fragen in [network-figures.md](network-figures.md).
- Beim Favicon und bei den lokalen Korpusdateien sind vor einer Löschentscheidung die aktuellen Verbraucher zu berücksichtigen ([Aufräumen](#aufräumen)).
- Ob der Dialog „Datensatz konfigurieren“ nach dem Laden eigener Daten entfällt. Er fragt vor dem ersten Blick nach der Anreicherung, setzt sie als Vorgabe, und sein Schließen-Kreuz verwirft den Bestand.
- Ob der Fuß der Startseite unter dem ersten Bildschirm bleibt.
- Ob das Raster eine fünfte Tönungsstufe bekommt und ob die Anteile, wie gebaut, hinter einem Schalter stehen dürfen, wo er „daneben“ sagte.
- Was von der Chronik endgültig entfällt, und ob der Zeitraum feiner als ein Jahr wählbar wird.
- Die Signatur in der Briefzeile.
- Die Story-Vorschläge US-40 bis US-48 und die Streichung von US-17, US-32 und US-33 ([specification.md](specification.md#funktionsumfang)) und die Darstellung „Erwähnungen“ ohne Story. Offen ist nach der Entscheidung zu US-40, ob auch erwähnte Orte und Themen auf der Startseite Briefe zählen sollen.
- Die älteren Fragen in den Abschnitten unten, je mit dem Vermerk.

## Kritische Durchsicht mit 30 Prüfern, 2026-11-29

Dreißig unabhängige Prüfer bedienten die öffentliche Fassung mit je eigener Rolle, ein weiterer Agent fasste ihre Befunde zu 146 Gruppen zusammen. Zwanzig Gruppen wurden einzeln nachgestellt und im Code verortet, dreizehn davon als Fehler behoben ([testing.md](testing.md#kritische-durchsicht-mit-30-prüfern-2026-11-29)). Die Zahl in Klammern nennt, wie viele Prüfer unabhängig auf denselben Punkt stießen. Herkunft aller Punkte: Durchsicht.

Warten auf den Operator, weil sie Richtung oder Gestaltung betreffen:

- Verlauf und Teilen (7 und 7): Auswahlschritte legen keinen Verlaufseintrag an, Browser-Zurück verlässt das Werkzeug. Geöffneter Brief, Kante, Briefliste, Sprachmodus und einzelne Filter fehlen in URL und Ansichtslink.
- Benennung der Zähleinheit (4): Briefe, Nachweise, Briefnachweise und Belege stehen nebeneinander für dasselbe.
- Schönbach-Vergleich: Rot steht zugleich für einen Bestand und für das Vergleichsjahr (5). „gesamt“ zählt nur das Vergleichsfenster 1888 bis 1905 (4). Die Datierungswahl ist ohne Öffnen unsichtbar und die Voreinstellung 1919 lässt den strittigen Brief still aus dem Jahr fallen (3 und 3).
- Raum–Zeit als Messinstrument: Sprachfarben ohne Legende (3), Jahresachse nicht auf Höhe der Säule (3), Breite als unerklärte Wurzelskala (2), Draufsicht wechselt in eine andere Ansicht ohne Jahr (2), die Grafik fängt Mausrad und Wischgeste ab (2).
- Briefwechsel: Die Auswahl im Feld und die gezeigte Grafik widersprechen sich bis „Anzeigen“ (3). „Anzeigen“ und „Vergleichen“ wirken nicht wie Knöpfe (5).
- Einstiege und Seitensystem: edition-cube.html ist englisch (5), vier Gestaltungssysteme auf den öffentlichen Seiten (2), Katalogseite nur über Parameter erreichbar (1), die Startseite erklärt weder Zweck noch CMIF (1).
- Aus der Nachprüfung als Gestaltungsfragen erkannt: Die Briefliste am Handy behält bewusst einen eigenen Scrollkasten (60dvh), den zwei Prüfer als doppeltes Scrollen erlebten. Die Liste der undatierten Briefe öffnet unter dem Titel der Jahresauswahl, etwa „Graz 1913“. Die Meldung eines Teilimports steht unter der Arbeitsfläche statt am Bestandsnamen. Lange Bestandsnamen werden im Kopf am Handy gekürzt. `start.html` mit Parametern führt auf den Katalog, weil die Startfigur nur HSA und eigene Daten kennt.
- Personennetz: Schuchardt als zwei Knoten, Richtung und Spalten unbeschriftet, Knoten ohne Kennzahl (1 und 1). Hängt an der offenen Form des Netzwerks.
- Exportschema: `id` nicht eindeutig über Bestände (3), Themen und Datierungswortlaut fehlen im CSV (2 und 2), Dateinamen ohne Bestand und Zeitraum (6).

Offen ohne Entscheidung:

- Atlas-Import erkennt Parallelüberlieferungen nicht, anders als der Explorer (3). Wien steht unter zwei GeoNames-Kennungen (2).
- Querformat zeigt Grafik und Hauptaktion nie zugleich (2).
- Ansichtswähler zeigt in der Karte „Raum–Zeit“ (4). Laut Nachprüfung gewollt, weil Karte und Raum–Zeit für diesen Bestand eine Ansicht bilden, für Leser aber verwirrend.
- Die übrigen kleineren Gruppen (Texte, Kontrastreste, Touchziele, Nebenseiten, Katalogsuche) führt die [Liste aller Befundgruppen](../research-artefacts/review-2026-11-29/README.md), nicht einzeln übernommen.

## Daten und Parser

- Die Rückmeldung der Datenbefunde an Stefan Zweig Digital (Normdatennummern anderer Personen, wechselnde Namensformen, Jahr im falschen Jahrhundert, Sprachcodes gegen Sprachnamen). Herkunft: unabhängige Prüfung. Wartet auf den Operator.
- Ob die Daten von Stefan Zweig Digital mit dem Werkzeug ausgeliefert werden dürfen. Bis dahin erscheinen sie nur lokal. Herkunft: Operator. Wartet auf den Operator.
- Ob der weitergereichte Brief ein Brief mit weiterer Station bleibt oder mit der Weiterleitung ein zweiter Brief entsteht. Die Entscheidung greift in `buildIndices()`, in den Kanten von `network-view.js` und in `extractFurtherActions()`. Herkunft: Bauende. Wartet auf den Operator, zugleich offen im Modell von GOSSIP.
- Datierungen nur als Text und Daten im Titel eines Eintrags stehen nicht auf der Zeitachse, ein Jahr daraus zu lesen wäre eine Deutung. Herkunft: Durchsicht. Wartet auf den Operator.
- Für Briefsätze fehlt ein Link vom Brief in die Edition, die PID ergibt nur mit Wissen über das Repositorium eine URL. Herkunft: Durchsicht.
- Personen ohne Kennung fallen über den Namen zusammen, Platzhalter wie „Unbekannt“ zählen als eine Person. Registerkennungen aus Fragmenten können über Editionen hinweg zusammenfallen. Herkunft: Bauende.
- Der [XML-Import](data.md#was-der-parser-liest) erhält inzwischen Sicherheitsangaben zu Personen und Orten sowie Empfangsdaten. Offen bleiben ungetypte Notizen zu weiteren Beteiligten und die Zuordnung mehrerer Empfangsorte zur jeweiligen Handlung.
- Wien steht im HSA unter zwei GeoNames-IDs und erscheint als zwei Orte. Ob die Quelle das so meint, ist ungeprüft. Herkunft: unabhängige Prüfung.
- Vorschläge aus der Datensatzanalyse vom November 2025, Stand ungeprüft: französische und deutsche Datumsnotationen, Leerzustände für kleine Datensätze, asymmetrische Beziehungen im Netzwerk. Herkunft: Bauende.

## Startfigur

- Ein Link auf einen lokal eingebundenen Bestand führt in einem neuen Tab auf die Startseite mit einer Begründung, die nicht zutrifft. Herkunft: Durchsicht.

## Netzwerk

- Ob die Zahlzeile („24 von 282 im Briefwechsel“) mit dem Stufenschalter integriert ist, wie der Operator es verlangte. Herkunft: Operator.
- Am früheren ganzen Netzwerk gemessen und am Kreis nicht nachgeprüft: fünf Schichten vor dem Graphen, Satz zur zentralen Person und Streifen „Sichtbar“ mit denselben Zahlen, die Art wird mit einer Auswahlliste gewählt. Herkunft: Durchsicht.

## Orte und Raum-Zeit

- Ein Klick ins Leere der Raum-Zeit-Figur löste die Wahl im Nachspiel nicht. Nicht gesichert. Herkunft: Bauende.
- Die Kontraste der stärkeren Abblendung sind nicht nachgemessen. Herkunft: Bauende.
- Karte für Bestände ohne Koordinaten: entweder ergänzt die Quelle Ortskennungen, oder der Bestand bekommt eine geprüfte Ortstabelle. Herkunft: Operator. Wartet auf den Operator.
- Erwähnte Orte als zweite Schicht in Karte und Raum-Zeit, am HSA baubar. Herkunft: Bauende, Vorschlag.

Für die Netzwerkkarte mit Ortsverbindungen ist ein CMIF-Bestand mit dokumentierten Empfangsorten als Prüffall zu wählen. Der einzelne Schönbach-Nachweis mit beiden Orten eignet sich als kleinster Datenbeleg. Für die Prüfung dichter Ortsnetze braucht es weitere Nachweise. Bei mehreren Empfangsaktionen muss das Modell beim Import die Zuordnung von Empfänger und Ort innerhalb der jeweiligen Aktion erhalten. Der [Parserstand](data.md#grenzen) und der [lokale Ortsvergleich](research-workspace.md#graz-und-wien-1913) dokumentieren die gegenwärtige Grenze.

Die Bildstudien lassen eine gemeinsame Gestaltung von Orts- und Datierungsvergleich erkennen. Ob die zwei Ortsauswahlen zusätzlich zu den wechselbaren Netzen gleichzeitig auf einer gemeinsamen Skala erscheinen sollen, bleibt offen. Die visuelle Hervorhebung des fünften Briefs in einer neuen Schönbach-Grafik liegt als [Entwurf](design.md#visuelle-studien-zum-vergleich) vor.

## Zeit

- Ob die Zeitansicht ein geklicktes Jahr wie die Raum-Zeit-Ansicht als gewähltes Jahr neben dem Zeitraum behandelt statt als Zeitraum eines Jahres. Herkunft: Bauende. Wartet auf den Operator.
- Das Zeitband der Seitenleiste mit den Briefen je Jahr nach dem freigegebenen Entwurf. Außerhalb der Startansicht ist der Zeitraum weiter ein Regler. Herkunft: Operator (Entwurf).
- Der Balken ohne Jahr und das Merkmal „Ohne Datum“ sind zwei Filter für fast dieselbe Menge, „Ohne Datum“ und „ohne Jahr“ zählen Verschiedenes. Herkunft: Durchsicht.
- Bei 360px zeigt das Profil nur die ersten Jahrzehnte und scrollt. Die Sprachsegmente eines Jahrs sind per Tastatur nur über die Legende erreichbar. Am früheren Zeitstrahl festgestellt, an der neuen Ansicht nicht nachgeprüft. Herkunft: Durchsicht.

## Auswahl und Briefe

- Die Standardhöhe des offenen Briefauszugs. Herkunft: Bauende. Wartet auf den Operator.
- Ob die Kopfzeile auf dem Telefon ohne den Reiter „Briefe“ auskommt, weil der Briefauszug unter jeder Ansicht steht. Herkunft: Bauende. Wartet auf den Operator.
- Die Seitenleiste bietet als Kategorie nur die Sprache an, und nur sie färbt. Naheliegend ist, Kategorien aus den Daten abzuleiten: jedes Merkmal mit wenigen Ausprägungen wird ein Filter, eines färbt die Grafiken. Herkunft: Operator. Wartet auf den Operator.
- Suche und Sortierung der Briefliste stehen nicht in der URL. Browser-Zurück aus der Briefliste und nach einem Klick auf ein Jahr behält den Filter. Die Briefsuche findet keine Jahre. Herkunft: Durchsicht.
- Ein Direktlink auf eine Darstellung, die der Bestand nicht füllt, landet ohne Satz in einer anderen. Herkunft: Durchsicht.
- Der Fokus fällt nach mehreren Handlungen auf das Dokument, etwa nach einem Klick auf einen Netzknoten. Herkunft: Durchsicht.
- Für Tagesgenauigkeit, Normdaten, Körperschaften stehen je mehrere Wörter in der Oberfläche. „Experimentell“, „Mit Wikidata anreichern“ und „Koordinaten nachladen“ benennen Technik. Die Ortsliste führt eine Zeile mehr, als ihr Titel zählt. Herkunft: Durchsicht.

## Listen und Vergleich

- Listen und Vergleich zusammenlegen, im Schritt des [Registers](#register-aus-briefen-personen-und-orten). Herkunft: Operator.
- Der Personenvergleich übernimmt die gemeinsame Auswahl; die beiden Personen und das Vergleichsjahr sind adressierbar. Offen bleibt, aktive Filter in allen Darstellungen gleich lesbar zu benennen und die Singularformen im allgemeinen Vergleich zu prüfen.
- Listenzeilen haben zwei, bei 360px drei bis vier Textzeilen. Die Dichtemessung meldet für die Listenansichten mehr Elemente, als das Arbeitsprofil erlaubt. Herkunft: Durchsicht.
- „Person zum Korb“ im Personen-Dialog zieht den Stern der Zeile nicht nach. „Zum Wissenskorb“ legt ohne Hinweis die ganze Auswahl in den Korb. Die Korbseite zeigt unter „Jahre aktiv“ ein Jahr statt einer Anzahl und einen Reiter „Karte“ für Bestände ohne Koordinaten. Herkunft: Durchsicht.

## Barrierefreiheit und Telefon

- Bei 360px zeigen die Kopfknöpfe und die nicht aktiven Reiter nur Symbole. Mehrere Ziele sind niedriger als 24px. Herkunft: Durchsicht.
- Mehrere Sprachfarben erreichen den Kontrast für Grafikteile nicht, das Werkzeug stützt sich auf die Tabellen. Herkunft: Durchsicht.
- Die Dialoge sind `div role="dialog"` mit eigener Fokusfalle statt `<dialog>`. Herkunft: Durchsicht.
- Nicht geprüft: Wissenskorb mit Einträgen, dunkle Grundkarte und Exportdialog im neuen Farbschema. Herkunft: Bauende.
- Atlas-Zeitprofil bei 360 px: Ein Jahresbalken ist rund 3 px breit, ein Tippversatz von 4 px traf das Nachbarjahr. Die Achse nennt dort nur vier Jahre. Der Weg über die Jahresgrenzen im Filter bleibt. Herkunft: unabhängiger Leser 2026-11-29.
- Atlas-Briefliste: Die Kontextzeile nennt Ort und Edition, aber weder Jahr noch Vergleich, bei Graz und Wien nur die Edition. „45 von 59 Briefnachweisen angezeigt“ liest sich wie ein Filterverlust, gemeint ist die Seitenlänge. Herkunft: unabhängige Leser 2026-11-29.
- Atlas bei 360 px: „Editionsanmerkung“ bricht im Schönbach-Beleg mitten im Wort, weil die Liste `overflow-wrap: anywhere` setzt. Herkunft: unabhängiger Leser 2026-11-29.
- Eigener Import von `test-parallel-a.xml` und `test-parallel-b.xml`: zwei getrennte Briefe trotz gleicher Empfänger-GND. Die Absender-URI in B weicht ab. Ob der Parser hier zusammenführen soll, ist eine Datenfrage. Herkunft: unabhängiger Leser 2026-11-29, nicht nachgestellt.
- Eine Sprache „None“ im Filter und ein doppeltes Leerzeichen in der Kontextzeile Humboldt–Bessel meldete ein Leser, in den nachgestellten Zuständen nicht reproduziert. Herkunft: unabhängiger Leser 2026-11-29.
- Raum–Zeit: Die Marken folgen in der Tab-Folge Ort und Jahr, eine aktive Marke steht aber zuletzt, weil sie obenauf gezeichnet wird. Tab von ihr verlässt die Szene. Ohne `place` hat die Szene 580 Tab-Stopps, die Marken lauten bei einem Brief „1 Nachweise“. Herkunft: unabhängiger Gegenprüfer 2026-11-29.
- Das Export-Menü der Werkzeugleiste schließt nur über Escape oder sein Symbol und liegt bei 360 px über Suchfeld, Briefwechselwahl oder Vergleichsjahr. Herkunft: unabhängiger Gegenprüfer 2026-11-29.
- Ein Lauf mit Screenreader steht für den Atlas aus. Auf dem Prüfrechner ist kein Screenreader mit prüfbarer Sprachausgabe installiert (kein NVDA, kein Orca in WSL), nur die Windows-Sprachausgabe ohne Mitschrift. Herkunft: Prüfrunde 2026-11-29.

## Veröffentlichung

- Version `v0.9.0` ist als [GitHub Pre-release](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/releases/tag/v0.9.0) veröffentlicht. Tag und Release wurden am 2026-11-16 auf ausdrücklichen Auftrag des Operators am geprüften Commit `16eb8d5c4897b56c9595d29f950d4365d65a7fb5` angelegt. Prüfstand bleibt `reviewed`.
- Auf einer Folie für den 2026-11-16 steht ein Bildschirmfoto der Kartenansicht der öffentlichen Demo. Herkunft: Operator.
- Das Aufräumen der Branches neben main. Wartet auf den Operator.
- Der Abschnitt des Aufsatzes zur Promptotyping-Methode, der das Werkzeug als Explorer für CMIF beschreibt, ändert mit der Richtung seinen Gegenstand. Der Aufsatz ist bis zur Wiederaufnahme der Schreibarbeit nicht angefasst. Herkunft: Bauende.

## Gemeinsames Briefmodell

Was das Werkzeug vom gekürzten Modell liest, steht in [data.md](data.md#gemeinsames-brief--und-aussagemodell). Offen ist:

- Die Lieferform. CMIF enthält weder Stimme und Stand einer Aussage noch die Funktion einer Stelle. Naheliegend ist, dass das Werkzeug das JSON von GOSSIP neben CMIF und TEI liest. Zu entscheiden im Projekt GOSSIP. Herkunft: Bauende. Wartet auf den Operator.
- Der kleinste Schritt im Parser: Ziel und Familie eines `ref` erhalten, statt die Stelle als Kennung einer Person zu deuten und den Subtyp zu verwerfen. Heute zählt jede Stelle als eigene erwähnte Person. Herkunft: Bauende, distillierende Session.
- Welche Figuren die Aussagen zeigen ([US-45](specification.md#us-45-aussagen-über-dritte-mit-ihrem-prüfstand-sehen)). Der Operator hat die textlastigen Ansichten von GOSSIP am 2026-11-14 abgelehnt, ein Visualisierungskonzept steht dort aus. Naheliegend sind die Aussagen als weitere Stufe des Korrespondenzkreises und der Beleg mit Zitat und Prüfstand im Briefauszug. Herkunft: Operator. Wartet auf den Operator.
- Die Unterscheidung von Brieftext und Kommentar an jeder Erwähnung, der Schalter zwischen dem, was der Nachweis nennt, und dem, was erwähnt wird, in jeder Ansicht, der Bestand als Filter und Farbe bei mehreren Dateien. Herkunft: Bauende, Vorschlag.
- Die Gleichsetzung zweier Nachweise als ein Brief ([ADR-011](specification.md#adr-011-übereinstimmung-über-bestände-benennen-nicht-zusammenführen)). Herkunft: Bauende. Wartet auf den Operator.

## Abweichungen

Neu priorisiert wird nach Absprache mit dem Operator, die Abweichung steht im Journal. Unabhängig von der Reihenfolge läuft vor jedem Commit der Test-Runner ohne Fehlschlag.
