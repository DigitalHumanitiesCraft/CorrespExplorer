# Durchsicht der veröffentlichten Seite am 24. Dezember 2026

Geprüft wurde die Live-Seite mit dem Hugo Schuchardt Archiv (`explore.html?json=data/hsa-letters.json`) am Tag der Veröffentlichung. Der Hauptlauf fand am Stand `2c8a903` statt. Die Befunde 1 bis 8 sowie 13 wurden danach am Stand `b698490` wiederholt und bestehen dort weiter. Der Prüfer ist ein Sprachmodell, das an der Seite nicht mitgebaut hat. Forschende haben nichts davon erprobt.

## Ergebnis

Die Seite läuft stabil und zählt richtig. In allen Ansichten traten bei 1366, 390 und 320 Pixeln Breite weder Konsolenfehler noch fehlgeschlagene Abrufe noch seitliches Scrollen auf. Sechs Fehler sollten zuerst behoben werden, weil sie Briefe oder Personen verbergen, etwas Falsches sagen oder die Seite im Querformat stören. Die übrigen Punkte sind kleiner.

## Zuerst beheben

1. Die Briefsuche findet „Leo Spitzer“ nicht. „Spitzer“ ergibt 472 Briefe, „Leo Spitzer“, „spitzer leo“ und „Meyer Lübke“ ergeben keinen, ebenso „Paris Meyer“ aus Ort und Person. Die Personenliste und das Netzwerk finden „Leo Spitzer“. Ursache: `letters-view.js` vergleicht den ganzen Suchtext als eine Zeichenfolge. Vorschlag: jedes Wort einzeln verlangen, wie `nameMatches()` in `utils.js` es für Namen schon tut.
2. Die Suchfelder im Vergleich haben denselben Fehler und kennen keine Umlautvarianten. „Leo Spitzer“ und „Meyer-Lubke“ ergeben „Keine Treffer“, „Meyer-Lübke“ einen. Ursache: `comparison-view.js`, Zeile 807, nutzt `toLowerCase().includes()` statt der gemeinsamen Funktion.
3. Im Netzwerk verdeckt der Punkt von Georges Lacombe (524 Briefe) den von Julio de Urquijo Ybarra (521 Briefe) fast vollständig. Die Mittelpunkte liegen bei 1366 × 850 Pixeln etwa zwei Pixel auseinander, bei je neun Pixeln Radius. Der zweitwichtigste Briefpartner fehlt damit im Bild, und auch Lacombe ist nicht beschriftet ([Bild](netzwerk-verdeckter-punkt.png)). Ähnlich nah liegen Graziadio Isaia Ascoli und Gaston Paris. Ursache: `egoLayout()` in `network-model.js` setzt einen Punkt, für den es auf seinem Strahl keinen freien Platz findet, trotzdem an die alte Stelle. Vorschlag: in diesem Fall leicht im Winkel ausweichen.
4. Im Querformat unter 768 Pixeln Breite ragt die Navigation aus dem Kopf. Die Unterstreichung und das Wort „Liste“ liegen dann über der Überschrift ([Bild](kopf-querformat.png)). Das betrifft kleine Telefone im Querformat (667 × 375) und einen Laptop mit 1366 × 768 Pixeln bei 200 Prozent Zoom. Ursache: `style.css` setzt den Kopf dort auf 50 Pixel, die Navigation reicht bis 69.
5. Unter Themen, Darstellung „Anteile“, steht „23.020 Nennungen in 11.576 Briefen“. Themen haben nur 6.635 Briefe. Mit dem Filter Spanisch steht dort 708, richtig sind 277. Ursache: `topics-view.js`, Zeile 535, nimmt die ganze Auswahl als Bezug.
6. Die Seite „Über CorrespExplorer“ beschreibt eine drehbare 3D-Ansicht. Sie ist seit dem Umbau durch „Nach Jahren“ ersetzt.

## Kleinere Fehler

7. Die Suche nach „4.2.1912“ liefert auch Briefe vom 14. und 24. Februar, 26 statt 23.
8. Unbekannte Angaben in einem Link werden still übergangen. `compareB=999999` zeigt ohne Hinweis Lacombe, `letter=nix` öffnet nur die Liste, `placeRole=received` zeigt weiter Absendeorte. Ein veralteter oder falsch abgeschriebener Link führt so unbemerkt zu einer anderen Aussage. `person=999` ergibt „Gefiltert nach 999“.
9. Die Jahresfelder der Übersicht nehmen 3000 an und zeigen dann null Briefe. Wer bei „1900 bis 1927“ das Ende auf 1890 setzt, erhält ohne Hinweis 1890 bis 1890.
10. Der Vergleich öffnet mit dem Vergleichsjahr 1927. Für Lacombe und Urquijo sind das null Briefe und ein Brief. Das stärkste gemeinsame Jahr, hier 1912, wäre ein brauchbarer Anfang.
11. Wer in der Personenliste zwei Personen ankreuzt, findet den Knopf „Zwei Briefwechsel vergleichen“ am linken Rand unter der zweiten Zeile, die Kästchen stehen ganz rechts.
12. Bei leerer Auswahl zeigt die Karte eine leere Europakarte ohne Satz. Die Briefliste verweist auf die „Seitenleiste“, die es nicht mehr gibt. „Filter aufheben“ steht direkt darüber.
13. „1 Briefe nicht auf der Karte“ in der Übersicht, etwa bei Deutsch, 1859 und Graz.
14. Zahlen ab 1.000 stehen im Ortsdetail, im Vergleich und auf der Karte ohne Tausenderpunkt (1851, 2098, 3695), überall sonst mit.
15. Der Titel des Browser-Tabs heißt in jeder Ansicht „CorrespExplorer - Visualisierung“. Mehrere Tabs, Lesezeichen und Verlaufseinträge sind nicht zu unterscheiden. Geladene Dateien setzen einen eigenen Titel.
16. Auf der dunklen Karte sind die Zahlen in den Kreisen schlecht lesbar. Schaltet man die Sprachfarben der Kreise aus, bleibt die Sprachlegende farbig stehen. Sie dient zugleich als Filter, erklärt dann aber keine Farbe der Karte mehr.
17. Im Dialog „Briefdaten öffnen“ bleibt die Fehlermeldung einer Webadresse stehen, während man darunter schon eine Person sucht.
18. axe-core meldet drei Regeln. „Mehr“ heißt für Hilfsmittel „Weitere Werkzeuge“ und ist per Sprachbefehl nicht ansprechbar. Auch die Sprachschalter der Legende heißen anders, als sie aussehen. Der Fuß liegt innerhalb des Hauptbereichs, und die Hauptüberschrift steht außerhalb aller Bereiche.

## Zu entscheiden

19. „Nach Jahren“ überschreibt bei Deutsch, 1859 und Graz „517 von 774 Absendeorten“, während unten „0 von 11.576 Briefen“ steht. Die Ansicht lässt Orts- und Jahresfilter vermutlich absichtlich außer Acht, damit der Vergleich sichtbar bleibt. Die Überschrift sagt das nicht.
20. Die Karte beschriftet Länder und Städte englisch und in heutigen Grenzen, die Oberfläche ist deutsch und der Bestand reicht von 1859 bis 1927.
21. Der Wissenskorb hat eine andere Navigation als der Explorer und englische Wörter („About“, „Timeline“).
22. Bei gedrosselter Leitung (4 Mbit/s) und vierfach gebremstem Prozessor erschien die Übersicht nach gut neun Sekunden, der Wechsel zu Personen und Netzwerk dauerte je knapp drei. Die Personenliste baut alle Zeilen auf einmal, über 25.000 Elemente. Die Briefliste lädt schrittweise nach und wechselte in 0,7 Sekunden.

## Was geprüft wurde und stimmt

- Filter: Sprache, Jahr, Zeitraum, ohne Jahr, tagesgenau, lokalisiert, Person, Erwähnung, Ort und drei Kombinationen ergeben dieselben Zahlen wie eine eigene Auszählung von `hsa-letters.json`.
- Zahlen in den Ansichten: Personen, Orte, Graz mit 107 Absendern, die Wochen von Jänner bis März 1912 im Kalender, 918 Briefpartner mit Briefen nur an Schuchardt, der Vergleich zweier Zeiträume.
- Export der Suche „Spitzer“: CSV und JSON enthalten je 472 Briefe, wie angekündigt.
- Zurück und Vorwärts nehmen Filter einzeln zurück. Der Briefdialog lässt sich mit der Tastatur öffnen, hält den Fokus und gibt ihn beim Schließen zurück. Jedes der ersten 40 Tastaturziele der Übersicht hat einen sichtbaren Fokus.
- Kaputtes XML, falscher Dateityp, TEI ohne Briefe, unerreichbare und unzulässige Adressen erhalten verständliche Meldungen. Die Schönbach-Datei öffnet sich, und ihre Inhalte stehen nicht in der Adresse.
- Alte Adressen (`atlas.html`, `start.html`, `spacetime`, `mentions-flow`) führen in die neuen Ansichten. Interne und externe Links antworten, `knowledge/` ist nicht öffentlich.

## Zum Wissensstand des Projekts

- In `knowledge/plan.md` steht „Die Briefsuche findet keine Jahre“. „1912“ ergibt inzwischen 512 Treffer, der Punkt ist überholt.
- Der GitHub-Testlauf zu `2c8a903` ist fehlgeschlagen, der zu `b698490` bestanden.
- Befund 8 entspricht Nummer 10 der [Durchsicht vom 29. November](../review-2026-11-29/README.md).

## Nicht geprüft

Firefox und Safari, wirkliche Telefone, Screenreader, das Laden eines Bestands aus correspSearch, das Nachladen von Lebensdaten und Koordinaten sowie das Ziehen von Dateien auf die Seite. Telefonbreiten wurden in Chrome nachgestellt.
