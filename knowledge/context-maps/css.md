---
title: CSS Context Map
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
created: 2026-11-16
updated: 2026-12-24
related: [../architecture, ../testing, ../design]
---

# CSS Context Map

Border-basiertes Design mit Design-Tokens. Werte und Begründungen stehen in [design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md), `tokens.css` ist für Farben, Abstände und Schrift maßgeblich.

## Ladereihenfolge

Die Seiten laden zuerst die Bibliotheks-Stylesheets aus `../vendor/`. `explore.html`, `wissenskorb.html` und `test.html` laden danach die Schritte 1 bis 5 vollständig und ihre Seiten-Stylesheets. `about.html`, `briefwechsel.html` und `edition-cube.html` laden nur `tokens.css` und eigene Dateien. Die Reihenfolge je Seite steht in deren `<head>`:

1. tokens.css - Design-Tokens (`--color-*` mit Tönungen, Zählskala und Backdrops, `--space-*`, `--font-*`, `--radius-*`, `--shadow-*`, Layoutmaße, Übergänge)
2. base.css - Reset, globale Elemente, `:focus-visible`, `.hidden`, `.visually-hidden`, `.skip-link`
3. components.css - wiederverwendbare Komponenten, einzige Quelle für `.btn`, `.btn-primary`, `.btn-secondary`, die Dialoggrundform und den Ansichtskopf `.view-header`, dazu Karten, Toast aller Seiten, Sidebar-Abschnitte, Textalternative `.chart-table`
4. shadows.css - Schatten, nur für schwebende Elemente (den des Filtermenüs setzen rail.css und filter-sidebar.css)
5. style.css - Navigation, Sidebar, Layout, Responsive-Regeln, importiert nur `../vendor/fonts/fonts.css`
6. Seiten-CSS

Eine Regel für eine einzelne Ansicht steht im Stylesheet dieser Ansicht. explore.css lädt vor ihnen, deshalb gewinnt bei gleicher Spezifität die Ansicht.

Kein Stylesheet importiert `tokens.css` oder `components.css` erneut, sonst würden Komponentenregeln nach `shadows.css` wiederholt und dessen Regeln überschreiben.

## Seiten-CSS

- explore.css - was mehrere Ansichten des Explorers teilen: Listenkopf und Liste, Abschnitte der Sidebar mit dem Wissenskorb, Datumszeichen, Export, Ladefehler, Hinweise und die Gegenstände der Kopfzeile
- enrichment.css - Dialog, der Lebensdaten aus Wikidata lädt. Seinen Fortschrittsbalken nutzt auch „Bestand öffnen“
- comparison.css - Vergleich von Personen, Orten und Zeiträumen
- map.css - Kartenfläche `.map-stage`, Kartensteuerung, Legende und Popup eines Orts
- persons.css - Personenliste und ihr Dialog
- places.css - Ortsliste mit dem Detail eines Orts
- dashboard.css - Startansicht: Block des Datensatzes in der Sidebar und das Dashboard kleiner Ansichten über der Briefleiste, auf dem Telefon untereinander
- network.css - Netzwerkansicht. Die gemeinsamen Regeln und die der Art „Gesamt“ stehen vor denen des Korrespondenzkreises, damit er bei gleicher Spezifität gewinnt
- place-years.css - Orte nach Jahren und die Wahl zwischen abgesandt und empfangen
- topics.css - Themenansicht: Raster der Themen nach Jahren und Treemap der Anteile
- drawer.css - Briefleiste am unteren Rand des Hauptbereichs und der Auswahlsatz der Sidebar
- letters.css - Briefliste und die Liste der Briefleiste mit denselben Gruppen und Zeilen, am Ende der Briefdialog
- filter-sidebar.css - Filterseitenleiste des Explorers mit Eingabefeldern
- rail.css - Filtersatz, Sprachlegende und Filtergruppen des klassischen Explorers
- time.css - Zeitansicht: Jahresprofil und der gewählte Zeitraum in seiner feinsten lesbaren Auflösung
- site-frame.css - Kopf und Fuß in der gemeinsamen Form der DHCraft-Projektseiten. Geladen vom Explorer (`.public-*`), von der Projektseite `about.html` und dem Quellennachweis `data/atlas/SOURCES.html`, für deren Aufbau die Datei ebenfalls zuständig ist (`.workbench-*`, `.project-*`, `.study-head`). Die kopierten Bausteine `assets/dhcraft/dhcraft-tokens.css` und `dhcraft-components.css` bindet keine Seite mehr ein
- person-profile.css - Profil einer Person auf der Zeitachse
- calendar-history.css - Kalender der Zeitansicht und Chronik der Briefansicht
- exchange-year-chart.css - Jahresvergleich zweier Briefwechsel
- letter-evidence.css - gemeinsame Belegfelder eines Briefs
- wissenskorb.css - Analyseseite des Wissenskorbs
- test.css - Test-Runner
- briefwechsel.css und edition-cube.css - je die gleichnamige eigenständige Seite
- import-dialog.css - die Dialoge „Briefdaten öffnen“ und „Bestand öffnen“ in `explore.html`
- collection-search.css - Suche nach veröffentlichten Briefen im Dialog „Briefdaten öffnen“

## Muster

Diese Regeln gelten für den Explorer und seine Seiten. Die Briefwechselseite weicht davon ab, etwa mit eigenen Ebenenwerten, Farben und Schatten.

- Reguläre Elemente (Karten, Buttons, Eingaben, Leisten) haben Rahmen. Schatten trennen Dialoge, Toasts, Dropdowns, Tooltips, Karten-Popups, Kartensteuerung und die mobile Filterleiste von ihrer Unterlage. Die übrigen Stylesheets setzen `box-shadow` als `none`, als eingesetzte Markierungslinie gewählter Einträge (`inset 3px 0 0 var(--color-primary)`) oder als eingesetzte Haarlinie (topics.css), rail.css und filter-sidebar.css dazu den Schatten des Filtermenüs.
- Farben, Abstände und Schrift verweisen ohne Ersatzwert auf Tokens aus tokens.css. Farben stehen als Token, Ausnahmen sind halbtransparentes Weiß auf farbigen Flächen und die Schraffurmuster der Timeline. Eigene Custom Properties haben nur Maße und Werte, die ein Stylesheet für seine Ansicht festlegt oder ein Skript am Element setzt (`--lv-*`, `--tp-*`, `--rows`, `--drawer-height`, `--language`, `--ego-language`).
- z-index über die Skala `--z-*` aus tokens.css (feste Werte stehen noch in dashboard.css, filter-sidebar.css, person-profile.css und site-frame.css), Übergänge mit `--transition-properties` statt `all` und Dauern nur über `--transition-fast`, `--transition-base`, `--transition-slow`, Ränder von Bedienelementen mit `--color-border-control` (Werte und Gründe in [design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md#typografie-abstände-bewegung)).
- Textalternativen der Grafiken stehen als `.chart-table` in components.css: ein unauffälliger Schalter `.chart-table__switch` blendet die Tabelle ohne umgebenden Kasten ein, der Scrollbereich `.chart-table__scroll` ist fokussierbar.
- Dialoge haben eine Form in components.css: `.modal` als Hintergrund, `.modal-content` als Kasten, `.modal-lg` für Listen.
- Eine Komponente mit eigenen Breakpoints führt sie direkt hinter ihren Grundregeln (Umschaltung der Darstellungen in style.css, Netzwerksteuerung in network.css), sonst überschreibt eine spätere Grundregel die Media Query.
- `prefers-reduced-motion` behandelt base.css für alle Seiten.
- Media Queries für Telefone lauten `max-width: 767px`, so erhält genau 768px das Tablet-Layout. Die Filterleiste des Explorers ist bei jeder Breite ein Menü unter ihrem Knopf (`#explore-sidebar` in rail.css). Unter 1180px stehen die Gegenstände der Ansichten in einer zweiten Zeile unter Titel und Aktionen.
- Jede Ansicht von `explore.html` beginnt mit `.view-header` (BEM: `__title` als `h2`, `__description`, `__actions`, Modifikator `--inset` für Ansichten ohne gepolsterten Container). Die Seiten-CSS ändern Ansichtsköpfe nur, wo eine Ansicht es braucht: explore.css blendet den Titel von Briefliste und Netzwerk visuell aus, für Screenreader bleibt er, time.css passt Abstand und Aktionen an. Werte und Verhalten in [design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md#aufbau).
- Knöpfe, die als Text erscheinen (Namen in Listen, Themen in der Sidebar), setzen Rahmen und Hintergrund zurück und übernehmen Schrift und Farbe (`font: inherit`, `color: inherit`).
- `.hidden` in base.css blendet mit `!important` aus und überstimmt Anzeigeregeln der Seiten-CSS. Sie schaltet Ansichten, Dialoge und Hinweise. Filterseitenleiste, ihr Knopf und die Netzwerkoptionen verwenden das Attribut `hidden`. Dialoge öffnen und schließen deshalb nur über diese Klasse (`openModal`, `closeModal` in utils.js), nie über `style.display`.
