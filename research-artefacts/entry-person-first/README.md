# Neuer Einstieg über die Person

Abgelöst am 24. Dezember 2026. Einstieg ist die [Übersicht](../../knowledge/design.md#startseite), und die Startseite, mit der dieser Entwurf verglichen wurde, gibt es nicht mehr. Der Ordner bleibt als Beleg des Vergleichs.

Vorschlag vom 22. Dezember 2026 neben der jetzigen Startseite. Der Operator hielt die jetzige für kein gutes UI ([Wortlaut](../../knowledge/design.md#2026-12-22-startseite)). Übernommen wird dieser Einstieg erst nach seinem Ja, sonst wird der Ordner gelöscht. Er liegt außerhalb von `docs/` und wird deshalb nicht veröffentlicht.

Starten mit `python research-artefacts/entry-person-first/serve.py`:

- neu: `http://127.0.0.1:18496/vorschlag/`
- jetzt: `http://127.0.0.1:18496/atlas.html`

Als Bild: neu [breit](start-neu-breit.png) und [schmal](start-neu-schmal.png), jetzt [breit](start-alt-breit.png) und [schmal](start-alt-schmal.png).

## Plan

- Frage der Startseite: Wen suche ich in diesen Briefen? Frage der Personenseite: Wann, von wo und worüber schrieb diese Person?
- Zuerst sichtbar ist die Überschrift als Frage, dann das Suchfeld, daneben Zeit, Personen, Orte und Themen als vier gleiche Wege in den ganzen Bestand. Darunter stehen alle Briefe je Jahr und auf derselben Achse und im selben Maßstab die fünf häufigsten Briefpartner.
- Hauptfigur der Person sind ihre Briefe je Jahr, von ihr nach oben, an sie nach unten, darunter die Briefe anderer, die sie nennen. Die Zeitachse umfasst nur die Jahre des Briefwechsels.
- Ein Klick auf Jahr, Ort oder Thema grenzt die Briefe ein und hebt sie in der Figur hervor. Jeder Brief öffnet in der Edition.
- Weggelassen gegenüber der jetzigen Startseite sind 18 der 22 Links auf Ansichten. Die Ansichten bleiben aus den vier Wegen über die Navigation erreichbar, ihr Verbleib steht in der [Analyse](../ui-analysis-2026-12-22/README.md#vorschlag-für-den-einstieg).

## Jetzige und neue Startseite im Vergleich

Gemessen am 22. Dezember 2026 mit `check_ui_density.cjs` (Profil Seite) bei 1280 × 800 und 360 × 740 Pixeln. Die jetzige Seite überschreitet die Grenzen für Überschriften, Überschriftenebenen, Schriftstile und Textelemente in beiden Breiten, schmal auch für Flächen. Die neue hält alle ein. Eine frühere Messung vom selben Abend gilt nicht, weil der Vorschauserver mit zu kurzer Warteschlange einen Teil der Dateien verweigerte und die jetzige Seite halb geladen war.

Drei Leser ohne Vorwissen und die Prüfung einer anderen Session sahen die Seiten nur als Bild:

- Jetzige Seite: Orte und Themen waren auffindbar. Die vielen gleichrangigen Links ließen den Leser ratlos, wo er anfangen soll.
- Neue Seite, erste Fassung: Frage und Namen waren sofort verständlich. Orte und Themen waren hinter einem Nebenlink verschwunden, zwischen Name und Balken lag eine große Lücke, und der Gesamtverlauf fehlte.
- Neue Seite, zweite Fassung mit Gesamtverlauf und vier Wegen: Der Leser fand alle vier Wege und las beide Grafiken richtig. Unklar war ihm die überladene Titelzeile der Grafik, und ihm fehlte die Zahl der Briefpartner. Beides ist danach geändert, diese dritte Fassung hat kein neuer Leser gesehen.

Der Name steht am Computer unmittelbar vor dem ersten Balken seiner Zeile und nicht in einer Spalte, weil die Balken je nach Person bis zu 750 Pixel weiter rechts beginnen. Der Leser fand den wechselnden Zeilenanfang zunächst zufällig. Auf dem Telefon steht der Name über den Balken.

Drei Abstürze der Browserseite in der schmalen Ansicht traten auf, während der Rechner voll ausgelastet war. In 42 weiteren Ladevorgängen kam keiner mehr vor. Die Ursache ist nicht belegt.

Verlust gegenüber einer verknüpften Übersicht: Orte, Themen und Sprachen sind genannt, aber nicht zu sehen. Regel 42 der UI-Praxis des Vaults verlangt, dass die Startansicht eines Erkundungswerkzeugs jede Dimension des Bestands als verknüpfte Übersicht zeigt. Die Session empfiehlt deshalb, das Suchfeld dieses Einstiegs über die [Übersicht](../../knowledge/design.md#startansicht-des-explorers) zu setzen und diese zur Startseite zu machen. Das ist nicht gebaut und nicht entschieden.

## Kurzer Fall zum Nachspielen

1. Auf der neuen Seite „Spitzer“ eingeben und die Eingabetaste drücken.
2. Die Säule 1917 anklicken. Die Liste heißt jetzt „67 Briefe aus 1917“.
3. Wien anklicken. Der Listentitel nennt jetzt auch den Ort, und die Figur zeigt, in welchen Jahren Spitzer von dort schrieb.
4. Einen Brief anklicken, er öffnet in der Edition.
5. Dasselbe auf der jetzigen Startseite versuchen.

## Was fehlt

Suche nach Themen und in anderen Beständen (dorthin führt „Anderen Bestand öffnen“), eine Karte statt der Ortsliste, die Sprachen der Briefe. `build.mjs` erzeugt `most-letters.json` aus dem Bestand.
