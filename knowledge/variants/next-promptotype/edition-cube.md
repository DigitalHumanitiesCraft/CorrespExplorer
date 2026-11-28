---
title: Schönbach in zwei Editionen
project: CorrespExplorer
method: Promptotyping
status: implemented
updated: 2026-11-28
---

# Schönbach in zwei Editionen

Die Raum-Zeit-Ansicht verlinkt den fokussierten Editionsvergleich in `edition-cube.html`. Die Ansicht verbindet die als identisch nachgewiesenen Normkennungen für Schönbach als Absender oder Empfänger. [Der GND-Datensatz](https://lobid.org/gnd/116859989.json) verknüpft die GND-Kennung der Nachlassedition mit der VIAF-Kennung des HSA. Die Briefe behalten ihre Editionszugehörigkeit.

Die Grundfläche zeigt verknüpfte Absendeorte, die Höhe das Versandjahr und die Farbe die Edition. Ein Punkt mit mehreren Nachweisen erlaubt die Einzelauswahl. Die Gesamtausdehnung schließt Kairo ein. Ein Brief ohne kartierbaren Ort bleibt im Register erreichbar.

Der Editionsvergleich zeichnet die Karte mit demselben Renderer wie der Atlas. `edition-cube-map.js` reicht die regional oder vollständig gefilterten Nachweise an den Renderer. In der Karte teilen Nachweise desselben Absendeorts und Jahres eine Marke. Editionsfarben gliedern diese Marke nach der Zahl der Nachweise. Die Briefauswahl und der Ortskonflikt liegen weiter in der Editionsansicht. Der URL-Parameter `record` öffnet einen bestimmten Brief.

Der [Brief vom 3. Dezember 1898](https://schoenbach.acdh.oeaw.ac.at/schoenbach001.html) nennt Habrovan in Mähren. Die [CMIF-Ortskennung](https://www.geonames.org/3076059) führt über Wikidata P1566 und P625 zu [Habrovany u Řehlovic](https://www.wikidata.org/wiki/Q1566967) in Böhmen. Die Ansicht kennzeichnet den Konflikt an der kartierten Normdatenposition. Eine historische Ortsidentifikation bleibt offen.

`node verification/check-edition-cube.cjs http://127.0.0.1:60943/edition-cube.html` prüft den Kartenpunkt, Editions- und Ortslinks, die Jahresüberlagerung, den nicht kartierbaren Nachweis sowie Rotation und Ausdehnung in Chromium. Die Basis-URL kann auf einen anderen lokalen Server für `docs/` zeigen.
