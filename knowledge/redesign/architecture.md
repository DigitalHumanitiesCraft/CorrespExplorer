---
title: Architecture
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: en
created: 2026-12-24
updated: 2026-12-24
authors: [Christopher Pollin]
related: [project, data, design, evaluation, plan]
---

# Architecture

This document describes the technical approach proposed for the redesign. It turns into a description of the built application as the parts are finished.

## Approach

The application stays a static site of ES modules without a build step, served by GitHub Pages. A toolchain would buy type checks and bundling at the price of a second runtime for a tool that has to stay maintainable for years. The threshold is reviewed if the first load misses its target because of the number of modules.

The new interface grows in its own folder beside the present one. The present application stays runnable until Phase 5, because it is the baseline of the evaluation and the source of the reused modules.

| Layer | Content | Rule |
|---|---|---|
| Import | CMIF, TEI, correspSearch, bundled files | returns letters and coded messages, no sentences |
| Domain | identity, counting, dates, exchanges, topics, places | pure functions without access to the page |
| Selection | one object with period, persons, topics, places, languages, open letter, rows and order | every view reads it, no view keeps a copy |
| Layout | turns letters and selection into positions of rows and marks | pure functions, testable with real data |
| Drawing | canvas for marks, HTML for names, numbers and controls | draws only the visible rows |
| Language | one catalogue each for German and English, functions for date, number, plural and sorting | no visible sentence outside the catalogues |

## Drawing

Marks are drawn on a canvas and found again by geometry. Names, numbers, the sentence and the controls are HTML, so that they can be read, searched and enlarged. Rows outside the window are not drawn. In this project a removed figure ran at 17 frames per second in SVG and at 60 after its marks moved to a canvas. D3 supplies scales and map projections, and MapLibre loads when the map is first shown.

## Data on the way to the browser

The shipped letter file has 18.8 MB, 1.63 MB after compression, and is about 70 percent of the first load. A columnar form with shared persons, places and topics has 0.74 MB, 257 KB after compression. Expanded again, all 11,576 letters are identical to the originals. A script in `preprocessing/` will produce it, and a test will compare both files field by field. The present file stays for old addresses and as the reference of the tests.

Letters expanded from this form share their person and place objects. The functions that add coordinates write into these objects and have to be adapted.

## Reuse

| Decision | Modules |
|---|---|
| Unchanged | filter test, exchanges by year, export, storage of the loaded holding, totals, small land outlines |
| Reused after separating text and page code | parser, correspSearch, coordinates, Wikidata, `utils.js`, state, network model (pairs and central person), basket, evidence of a letter, search for published letters |
| Pure functions moved out of the old views | sorting and grouping letters, pauses, intervals and bins, topic profiles, place counts, neighbours of a letter |
| Replaced | all views, `explore.js`, filter column, import dialog, collection page, formatters |
| Outside the redesign | the page on five letters in two Schönbach editions, until the operator decides |

Two faults are repaired on the way. The key that joins mentions with correspondents becomes the default, so that 79 persons are no longer listed twice. Letters from correspSearch pass through the same checks as letters from files.

## Addresses

A shared link holds the source of the holding, the selection, the rows, their order, the open letter and the language. Search text and selections of a local file stay out of the address, because they can name persons. Every choice is one step back, search replaces its own step, and changes within 800 milliseconds count as one.

Old addresses keep working. One tested function translates them. `person` and `partner` lead to the exchange, `subject`, `place`, `langs` and the year parameters to the corresponding choice, `letter` to the open letter, `view=map` and the place views to rows by place, `view=topics` to rows by topic, the comparison to its persons as rows, and removed views to the whole holding with the same choice. The pages `compare.html`, `briefwechsel.html`, `wissenskorb.html`, `atlas.html` and `start.html` lead to their successors. An unknown value is reported.

Links of the retired atlas are to regain their choice. The public version leads them to the overview and drops `from`, `to`, `place`, `day` and `year`, which have direct equivalents. The full list of parameters and redirects stands in `research-artefacts/redesign-2026-12/earlier-views/notes-late.md`. It comes from reading the code, and only the main redirects were followed in the browser.

## Security and privacy

- Every value from data or from a service is escaped before it reaches the page, and links are limited to `http` and `https`.
- `json` loads only files below `data/`, a list of files only names in its own folder.
- No analytics, no keys, no fonts or libraries from other sites. The base map is the only external request the application makes without being asked, and only when a map is shown.
- The identity of a local file is a hash of its bytes, so that a collection never mixes two sources.

## Tests

Module tests run in the browser and import the production functions. They use real files. A layout test asserts that every letter of a holding is either drawn once in its row or named in a remainder, and that both add up to the holding. Each important test is run once against deliberately broken logic. Browser tests use Playwright for Python and run in both languages.

## Risks

| Risk | Answer |
|---|---|
| The rows do not suit holdings without a central person | Tested early in Phase 4 with a second holding, before the pattern is extended |
| Historians read rows more slowly than a sorted table | The task set compares both, and the list beside the figure stays sortable |
| The figure is beautiful and still not understood | Fresh readers before every presentation, researchers in Phase 6 |
| Marks of three pixels are hard to hit | The target is the row in a year, and single letters are chosen close up or in the list |
| Two languages double the text work | The text budget is small, and a test finds missing and unused entries |
