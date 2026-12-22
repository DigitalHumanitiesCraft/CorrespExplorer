# Analyse der Oberflächen von CorrespExplorer am 22. Dezember 2026

Drei Oberflächen am Stand `29eb842`, geprüft mit derselben Aufgabe: Wann schrieb Leo Spitzer an Hugo Schuchardt, wie dicht war der Kontakt, und wo ist ein Brief aus dem stärksten Jahr? Zwei Agenten ohne Kenntnis der Bauenden haben die Seiten bedient, einer ohne jedes Vorwissen, einer gegen den Maßstab für Oberflächen. Die koordinierende Session hat die schweren Befunde nachgeprüft. Beide Prüfer sind Sprachmodelle, Forschende haben nichts davon erprobt.

Bildnamen mit `-w` sind 1280 × 800, mit `-n` 360 × 740 Pixel. „Nachgeprüft“ heißt von der Session selbst am laufenden Stand oder an der Quelle gesehen.

## Startseite

Adresse `atlas.html`, Bilder `start-w.png` und `start-n.png`.

1. Für wen, welche Frage: vermutlich Forschende mit einem Namen im Kopf, „Wo finde ich diese Person?“. Die Seite beantwortet zugleich, welche Ansichten es gibt und wie man eigene Dateien öffnet.
2. In zehn Sekunden verstanden: ja, mit Lücken. Wörtlich: „Eine Startseite, auf der man in alten Briefen stöbern und suchen kann, zuerst in denen des Sprachwissenschaftlers Hugo Schuchardt aus Graz. Für wen es ist, steht nicht da […].“ Der Leser kannte die beiden anderen Seiten schon.
3. Zuerst sichtbar: Titel und Suchfeld, und das ist das Wichtigste. Die Grafik darunter zeigt vor allem das Spitzenjahr 1912.
4. Zu viel: 22 gleich aussehende Links, Sonderfälle wie „Graz 1913“ gleichrangig mit „Karte“. Bei der Hälfte konnte der Leser nicht sagen, was ihn erwartet. Unverstanden: CMIF, correspSearch, Verflechtungen, Ortsnetz, Raum-Zeit-Würfel, Wissenskorb, Zeitstrahl neben Kalender und Chronik. Die Dichteprüfung ist breit und schmal nicht bestanden.
5. Wichtigster Weg: vollständig, vier Schritte bis zum Brief, auch mit der Tastatur. Hürden: Enter ohne vorherigen Pfeil bewirkt nichts (nachgeprüft), zwei fast gleiche Treffer „Spitzer, Leo, 447 Briefe“ führen in verschiedene Oberflächen, der zweite lädt danach gut eine Minute (nachgeprüft, 66 Sekunden).
6. Herkunft: Archiv und Suchraum sind genannt, „304 ohne Jahr“ steht da. Wer die Daten erfasst hat, steht nicht da. In der Personenkarte aus correspSearch erscheint eine technische Abfrageadresse.
7. Bleiben soll: Suchfeld mit wirklichem Beispiel, Treffer beim Tippen, der Satz zu Schuchardt. Verbessern: Linkverzeichnis auflösen, ein Treffer mit einem Ziel je Person, Enter öffnet ihn.

## Ältere Oberfläche

Adresse `explore.html?json=data/hsa-letters.json&view=overview` und `view=persons&person=71397982`, Bilder `alt-*`.

1. Für wen, welche Frage: Forschende, die einen Bestand länger erkunden. Übersicht: „Wie verteilt sich der Bestand?“ Person: „Wann schrieb Spitzer, und wer spricht über ihn?“
2. In zehn Sekunden verstanden: teilweise. Wörtlich: „Ein ganzes Armaturenbrett über die Briefe an und von Hugo Schuchardt […] für mich ist es erst einmal sehr viel auf einmal. Ich würde als Erstes auf ‚Personen‘ gehen […].“
3. Zuerst sichtbar: in der Übersicht zu Recht die Jahresgrafik. In der Personenansicht stehen die Briefe über Spitzer über seinen eigenen, die Achse beginnt deshalb 1874 und bleibt zu zwei Dritteln leer.
4. Zu viel: sechs Zeilen vor der Grafik der Person, der Name doppelt, vier Wege zurück. Auf dem Telefon über der Dichtegrenze.
5. Wichtigster Weg: vollständig, auch schmal und nur mit der Tastatur bis zum Link in die Edition (nachgeprüft), dort aber mit 24 Tabschritten bis zur Grafik. Die geöffnete Briefliste verdeckt niedrige Säulen, sodass Jahre mit Briefen leer aussehen (nachgeprüft, `alt-1917-w.png`).
6. Herkunft: am stärksten von allen dreien („Dass hier keine Briefe an Spitzer liegen, heißt nicht, dass es keine gab“). Zwei Mängel führen zu falschen Schlüssen:
   - Unter „148 andere Briefe nennen Spitzer“ zählen Fußnoten der heutigen Edition mit. Spitzer ist 1887 geboren, die erste Säule steht bei 1874. In den drei an der Quelle gelesenen Briefen (4458, 6353, 340) steht sein Name nur im Kommentar der Edition. Der Hinweis darauf erscheint erst nach dem Scrollen.
   - Das Sprachband sieht wie ein Anteilsbalken aus, ist es aber nicht. Deutsch nimmt etwa 35 Prozent des farbigen Bandes ein, tatsächlich sind 68 Prozent der Briefe deutsch. (Nachgemessen am Stand `531de2b` bei 1280 Pixeln: 30 Prozent der Zeile, 35 Prozent des farbigen Bandes, auf breiteren Fenstern mehr. Behoben in `79d76b9`, Bilder vom Abend des 22. Dezember zeigen schon die berichtigte Fassung.) Bei Spitzer belegt ein einziger lateinischer Brief von 447 etwa 9 Prozent (nachgeprüft).
7. Bleiben soll: die verknüpfte Übersicht, die eigene Ansicht je Person, die Sätze zu Lücken, „Voriger“ und „Nächster Brief“. Verbessern: Briefliste neben die Grafik statt darüber, Erwähnungen im Brieftext und im Kommentar trennen oder kennzeichnen, Sprachband berichtigen.

## Neuere Oberfläche

Adresse `atlas.html?dataset=hsa` und `view=exchanges`, Bilder `neu-*`.

1. Für wen, welche Frage: „Wie viele Briefe je Jahr?“ und „Wer schrieb wem in welchem Jahr?“, für Forschende mit einem bestimmten Paar.
2. In zehn Sekunden verstanden: teilweise. Wörtlich: „Eine Statistik, wie viele Briefe pro Jahr zwischen 1859 und 1927 verschickt wurden, offenbar aus dem Archiv eines Hugo Schuchardt, den ich nicht kenne. Für wen das ist, steht nirgends […].“
3. Zuerst sichtbar: im Einstieg eine ruhige Jahresgrafik, richtig so. Im Briefwechsel stehen vier Bedienelemente vor einer flachen Grafik, auf dem Telefon beginnt sie erst im unteren Fünftel.
4. Zu viel: wenig Text und innerhalb der Dichtegrenzen. Dafür Symbole ohne Wort, zwei Suchfelder und dieselbe Handlung zweimal.
5. Wichtigster Weg: im Briefwechsel vollständig, auch mit der Tastatur. Drei schwere Brüche (nachgeprüft): Die Suche in der Kopfzeile meldet zu „Leo Spitzer“ „Keine Bestände gefunden“ (`neu-kopfsuche-w.png`). Nach der Eingabe im Briefwechsel zeigt die Auswahl Spitzer, die Grafik weiter Lacombe (`neu-widerspruch-w.png`). Der ganze Briefwechsel lässt sich nicht auf einmal öffnen, weil ein Jahr Pflicht ist (nur vom Prüfer bedient).
6. Herkunft: undatierte Briefe direkt an der Grafik, Koordinatenquelle am Brief, eine prüfbare Datenlage, die aber hinter einem Symbol liegt. „Hugo Schuchardt → Leo Spitzer 0“ sagt nicht, dass nur der Bestand keine Gegenbriefe enthält.
7. Bleiben soll: Briefliste neben der Grafik mit markiertem Jahr, Schreibrichtung nach oben und unten, Datenlage, Export. Verbessern: Kopfsuche muss Personen finden, Auswahl sofort zeigen, Grafik größer und mit einem Satz zu fehlenden Gegenbriefen.

## Vergleich

Welche Oberfläche die Grundlage wird, entscheidet der Operator. Für dieselbe Aufgabe kam der Leser ohne Vorwissen mit der älteren leichter zurecht, sah sie aber als zweite. Die ältere verbindet Zeit, Personen, Orte und Themen und sagt klarer, was fehlende Briefe bedeuten. Die neuere zeigt den einzelnen Briefwechsel ruhiger und verdeckt die Grafik nicht. Keine der beiden sagt, wer Personen und Themen zugeordnet und wer sie geprüft hat. Inhalte von Sprachmodellen enthalten die Briefdaten nach heutigem Wissen nicht, deshalb kennzeichnet auch keine Ansicht solche.

## Vorschlag für den Einstieg

Nicht beschlossen. Umgebaut wird erst nach der Entscheidung des Operators.

Die Startseite hat ein Suchfeld für eine Person und daneben einen einzigen zweiten Weg, den Überblick über das Archiv. Ein Treffer öffnet die Person: ihre Briefe Jahr für Jahr als Hauptfigur, die Briefe über sie als zweite Reihe darunter. Von dort führen drei Wege weiter, zu ihren Orten, zu einem Jahr und seinen Briefen, zu ihren Themen. Der Weg endet beim Brief in der Edition.

Von den 22 Links der Startseite

- gehen drei in der Personenansicht auf: Erwähnungen, Briefwechsel, Vergleichen,
- bleiben elf als Ansichten des ganzen Archivs in dessen Navigation: Register und Netzwerk unter Personen, Karte und Ortsregister unter Orte, Zeitstrahl, Kalender, Chronik und Raum und Zeit unter Zeit, Themen und Themenanteile unter Themen, dazu die Briefliste,
- bleiben zwei an anderer Stelle: der Editionsvergleich als ein Link für mehrere Bestände, der Wissenskorb im Kopf, sobald etwas darin liegt,
- entfallen sechs als Einstieg: Graz 1913, Ortsnetz Graz und Wien, Bestände nach Versandjahr, Verflechtungen, Ortsverbindungen, Schönbach im Raum-Zeit-Würfel. Ihre Adressen bleiben erreichbar, gelöscht wird keine Ansicht.

## Gebaute Variante

`entry-variant.patch` enthält eine erste Fassung mit Themensuche, einem deutlichen Überblick und zwölf statt 22 Links, Bilder `variante-start-w.png` und `variante-start-n.png`. Sie ist nicht übernommen und geht weniger weit als der Vorschlag. Ein Leser ohne Vorwissen nannte auch darin die zwölf gleich aussehenden Links als größte Ablenkung, und die Dichtegrenze ist weiter überschritten. Nach dem Anwenden erzeugt `node preprocessing/build_archive_index.mjs` das Verzeichnis der Themen.

## Grenzen

Der [Benchmark mit Forschungsaufgaben](../../knowledge/testing.md#benchmark-mit-forschungsaufgaben) zeigt, dass Aufgaben lösbar sind. Ob jemand die Seite gern benutzt und auf Anhieb versteht, misst er nicht. Nicht geprüft sind Vorleseprogramm, 200 Prozent Vergrößerung, Berührung und Kontraste.
