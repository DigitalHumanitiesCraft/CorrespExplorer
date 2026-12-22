# Neuer Einstieg über die Person

Vorschlag vom 22. Dezember 2026 neben der jetzigen Startseite. Der Operator hielt die jetzige für kein gutes UI ([Wortlaut](../../knowledge/design.md#2026-12-22-startseite)). Übernommen wird dieser Einstieg erst nach seinem Ja, sonst wird der Ordner gelöscht. Er liegt außerhalb von `docs/` und wird deshalb nicht veröffentlicht.

Starten mit `python research-artefacts/entry-person-first/serve.py`:

- neu: `http://127.0.0.1:18496/vorschlag/`
- jetzt: `http://127.0.0.1:18496/atlas.html`

## Plan

- Frage der Startseite: Wen suche ich in diesen Briefen? Frage der Personenseite: Wann, von wo und worüber schrieb diese Person?
- Zuerst sichtbar ist die Überschrift als Frage, dann das Suchfeld. Wer keinen Namen weiß, öffnet eine der häufigsten Personen aus der Grafik. Der Überblick über alle Briefe ist der einzige zweite Weg.
- Hauptfigur der Person sind ihre Briefe je Jahr, von ihr nach oben, an sie nach unten, darunter die Briefe anderer, die sie nennen. Die Zeitachse umfasst nur die Jahre des Briefwechsels.
- Ein Klick auf Jahr, Ort oder Thema grenzt die Briefe ein und hebt sie in der Figur hervor. Jeder Brief öffnet in der Edition.
- Weggelassen gegenüber der jetzigen Startseite sind die 22 Links auf Ansichten. Die Ansichten selbst bleiben über den Überblick erreichbar, ihr Verbleib steht in der [Analyse](../ui-analysis-2026-12-22/README.md#vorschlag-für-den-einstieg).

## Kurzer Fall zum Nachspielen

1. Auf der neuen Seite „Spitzer“ eingeben und die Eingabetaste drücken.
2. Die Säule 1917 anklicken. Rechts stehen die 67 Briefe dieses Jahres.
3. Wien anklicken. Die Figur zeigt, in welchen Jahren Spitzer von dort schrieb.
4. Einen Brief anklicken, er öffnet in der Edition.
5. Dasselbe auf der jetzigen Startseite versuchen.

## Was fehlt

Suche nach Themen und in anderen Beständen (dorthin führt „Andere Briefe öffnen“), eine Karte statt der Ortsliste, die Sprachen der Briefe. `build.mjs` erzeugt `most-letters.json` aus dem Bestand.
