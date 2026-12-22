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
updated: 2026-12-22
related: [../architecture, ../testing, ../design]
---

# CSS Context Map

Border-basiertes Design mit Design-Tokens. Werte und Begründungen stehen in [design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md), `tokens.css` ist für Farben, Abstände und Schrift maßgeblich.

## Ladereihenfolge

Die Seiten laden zuerst die Bibliotheks-Stylesheets aus `../vendor/`. `explore.html`, `index.html`, `wissenskorb.html` und `test.html` laden danach die Schritte 1 bis 5 vollständig und ihre Seiten-Stylesheets. `atlas.html`, `about.html`, `briefwechsel.html` und `edition-cube.html` laden nur `tokens.css` und eigene Dateien. Die Reihenfolge je Seite steht in deren `<head>`:

1. tokens.css - Design-Tokens (`--color-*` mit Tönungen, Zählskala und Backdrops, `--space-*`, `--font-*`, `--radius-*`, `--shadow-*`, Layoutmaße, Übergänge)
2. base.css - Reset, globale Elemente, `:focus-visible`, `.hidden`, `.visually-hidden`, `.skip-link`, Farbklassen der Präzisionssymbole
3. components.css - wiederverwendbare Komponenten, einzige Quelle für `.btn`, `.btn-primary`, `.btn-secondary`, die Dialoggrundform und den Ansichtskopf `.view-header`, dazu Karten, Toast aller Seiten, Sidebar-Abschnitte, Textalternative `.chart-table`, Zoom-Steuerung des Sankey
4. shadows.css - alle Schatten, nur für schwebende Elemente
5. style.css - Navigation, Sidebar, Layout, Responsive-Regeln, importiert nur `../vendor/fonts/fonts.css`
6. Seiten-CSS

Kein Stylesheet importiert `tokens.css` oder `components.css` erneut, sonst würden Komponentenregeln nach `shadows.css` wiederholt und dessen Regeln überschreiben.

## Seiten-CSS

- explore.css - Grundregeln aller Ansichten des Explorers, Kartenfläche `.map-stage`, Wissenskorb in der Sidebar, Kartensteuerung, die Art „Gesamt“ des Netzwerks
- dashboard.css - Startansicht: Block des Datensatzes in der Sidebar und das Dashboard kleiner Ansichten über der Briefleiste, auf dem Telefon untereinander
- network.css - Korrespondenzkreis der Netzwerkansicht, nach explore.css geladen, damit er bei gleicher Spezifität gewinnt
- spacetime.css - Raum-Zeit-Figur mit ihrer Steuerung
- topics.css - Themenansicht: Raster der Themen nach Jahren und Treemap der Anteile
- drawer.css - Briefleiste am unteren Rand des Hauptbereichs und der Auswahlsatz der Sidebar
- letters.css - Briefliste und die Liste der Briefleiste mit denselben Gruppen und Zeilen
- filter-sidebar.css - gemeinsame Filterseitenleiste in Atlas und klassischem Explorer, mit Eingabefeldern und mobilem Overlay
- rail.css - Filtersatz, Sprachlegende und Filtergruppen des klassischen Explorers
- time.css - Zeitansicht: Jahresprofil und der gewählte Zeitraum in seiner feinsten lesbaren Auflösung
- upload.css - Startseite, Upload-Zone, Datensatzkarten, Konfigurationsdialog
- site-frame.css - Kopf und Fuß in der gemeinsamen Form der DHCraft-Projektseiten. Geladen von Einstieg, Explorer, Atlas und Projektseite. Die kopierten Bausteine `assets/dhcraft/dhcraft-tokens.css` und `dhcraft-components.css` bindet keine Seite mehr ein
- person-profile.css - Profil einer Person auf der Zeitachse
- calendar-history.css - Kalender und Chronik
- exchange-year-chart.css - Jahresvergleich zweier Briefwechsel
- letter-evidence.css - gemeinsame Belegfelder eines Briefs
- wissenskorb.css - Analyseseite des Wissenskorbs
- test.css - Test-Runner
- briefwechsel.css und edition-cube.css - je die gleichnamige eigenständige Seite
- start-catalogue.css und workbench-home.css - Aufbau von Einstieg, klassischer Startseite und Projektseite
- import-dialog.css - Konfigurationsdialog nach dem Laden eigener Daten in `index.html` und `explore.html`
- spacetime-preview.css - Raum-Zeit-Vorschau im Atlas
- atlas.css und die Dateien `atlas-*.css` - nur `atlas.html`, je Datei der Teil, den ihr Name nennt

## Atlas mit Personennetz

`atlas-overlap.css` ordnet die Paarwahl, den Kreis und die Rollen mit ihren Belegen an. `collection-search.css` gestaltet die Bestandssuche des Atlas-Einstiegs und wird nur von `atlas.html` geladen. `project-workspace.css` ordnet Karte und Netz bei aktivem Ortsvergleich an. `atlas-person-network.css` wird von `atlas.html` nach den Regeln für den Arbeitsbereich geladen und gestaltet Grafik und Verbindungsliste.

## Muster

Diese Regeln gelten für den klassischen Explorer und seine Seiten. Atlas, klassische Katalogseite und Briefwechselseite weichen davon ab, etwa mit eigenen Ebenenwerten, Farben und Schatten.

- Reguläre Elemente (Karten, Buttons, Eingaben, Leisten) haben Rahmen. Schatten trennen Dialoge, Toasts, Dropdowns, Tooltips, Karten-Popups, Kartensteuerung und die mobile Filterleiste von ihrer Unterlage. Die übrigen Stylesheets setzen `box-shadow` nur als `none` oder als eingesetzte Markierungslinie gewählter Einträge (`inset 3px 0 0 var(--color-primary)`).
- Farben, Abstände und Schrift verweisen ohne Ersatzwert auf Tokens aus tokens.css. Farben stehen als Token, Ausnahmen sind halbtransparentes Weiß auf farbigen Flächen und die Schraffurmuster der Timeline. Eigene Custom Properties haben nur Maße und Werte, die ein Stylesheet für seine Ansicht festlegt oder ein Skript am Element setzt (`--lv-*`, `--tp-*`, `--rows`, `--drawer-height`, `--language`, `--ego-language`).
- z-index nur über die Skala `--z-*` aus tokens.css, Übergänge mit `--transition-properties` statt `all` und Dauern nur über `--transition-fast`, `--transition-base`, `--transition-slow`, Ränder von Bedienelementen mit `--color-border-control` (Werte und Gründe in [design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md#typografie-abstände-bewegung)).
- Textalternativen der Grafiken stehen als `.chart-table` in components.css: ein unauffälliger Schalter `.chart-table__switch` blendet die Tabelle ohne umgebenden Kasten ein, der Scrollbereich `.chart-table__scroll` ist fokussierbar.
- Dialoge haben eine Form in components.css: `.modal` als Hintergrund, `.modal-content` als Kasten, `.modal-lg` für Listen.
- Eine Komponente mit eigenen Breakpoints führt sie direkt hinter ihren Grundregeln (Umschaltung der Darstellungen in style.css, Netzwerksteuerung in explore.css), sonst überschreibt eine spätere Grundregel die Media Query.
- `prefers-reduced-motion` behandelt base.css für alle Seiten.
- Media Queries für Telefone lauten `max-width: 767px`, so erhält genau 768px das Tablet-Layout. Unter 768px liegt die Sidebar außerhalb des Bildschirms (`.sidebar.open` blendet sie ein, Breite höchstens 85vw), die Gegenstände der Ansichten stehen in einer zweiten Zeile unter Titel und Aktionen, und die Umschaltung der Darstellungen bricht um.
- Jede Ansicht von `explore.html` beginnt mit `.view-header` (BEM: `__title` als `h2`, `__description`, `__actions`, Modifikator `--inset` für Ansichten ohne gepolsterten Container). Die Seiten-CSS ändern Ansichtsköpfe nur, wo eine Ansicht es braucht: explore.css blendet den Titel von Briefliste, Netzwerk, Erwähnungsfluss und Startansicht visuell aus, für Screenreader bleibt er, time.css und network.css passen Abstand und Aktionen an. Dazu kommen Regeln für die Elemente in den Aktionen (`.mentions-autocomplete`). Werte und Verhalten in [design.md](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/blob/main/knowledge/design.md#aufbau).
- Knöpfe, die als Text erscheinen (Namen in Listen, Themen in der Sidebar), setzen Rahmen und Hintergrund zurück und übernehmen Schrift und Farbe (`font: inherit`, `color: inherit`).
- `.hidden` in base.css blendet mit `!important` aus und überstimmt Anzeigeregeln der Seiten-CSS. Sie schaltet Ansichten, Dialoge und Hinweise. Filterseitenleiste, ihr Knopf und die Netzwerkoptionen verwenden das Attribut `hidden`. Dialoge öffnen und schließen deshalb nur über diese Klasse (`openModal`, `closeModal` in utils.js), nie über `style.display`.
