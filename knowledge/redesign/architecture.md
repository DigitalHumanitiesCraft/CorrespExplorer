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
related: [project, specification, data, design, evaluation, plan]
---

# Architecture

This document describes the technical approach of the redesign. The first slice is built and described as it stands. What belongs to later parts is written as a plan.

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

The first slice lies in `docs/app/`. Each file has one task. `copies.js` was added after it and is used by no view yet.

| File in `docs/app/js/` | Task |
|---|---|
| `archive.js` | turns the compact file back into letters |
| `holding.js` | identities, exchanges, choice, counts, pauses, neighbours, without the page or a language |
| `layout.js` | order of the rows, position of every mark, the days around a letter |
| `figure.js` | year band, axis, rows and strip, with pointer and keyboard |
| `panel.js` | the list of chosen letters and the single letter |
| `search.js` | persons, places, topics, languages and dates in one field |
| `address.js` | state to address and back |
| `places.js` | adds coordinates from the place table, none for countries and regions |
| `copies.js` | opens the packed copy of an edition through the import of the published application |
| `dom.js` | builds elements of the page |
| `language.js`, `de.js`, `en.js` | formats and the two catalogues |
| `main.js` | state, history, the sentence above the figure and its reservations |

The source of the holding and its name are still fixed in `main.js`. They move into the import layer when other holdings can be opened.

## Drawing

Marks are drawn on a canvas and found again by geometry. Names, numbers, the sentence and the controls are HTML, so that they can be read, searched and enlarged. Rows outside the window are not drawn. In this project a removed figure ran at 17 frames per second in SVG and at 60 after its marks moved to a canvas. D3 supplies scales and map projections, and MapLibre loads when the map is first shown.

## Data on the way to the browser

The shipped letter file has 18.8 MB, 1.63 MB after compression, and is about 70 percent of the first load. The new interface reads `docs/data/hsa-compact.json` instead, a columnar form with shared persons, places and topics of 0.94 MB, 271 KB after compression. `preprocessing/build_compact_archive.mjs` produces it and stops when a letter expanded from it differs from the original in any field. The present file stays for old addresses and as the reference of the tests.

Coordinates come from the table `docs/app/data/places.json`, built in advance by `preprocessing/build_place_table.py` from the GeoNames export of 24 December 2026 and loaded through `docs/app/js/places.js`, so that no place of a user's file is asked for elsewhere. It holds all places of dispatch and receipt that the files listed by correspSearch name with a number, about 200 KB and 77 KB compressed. A place that occurs only in a user's own file stays without coordinates and is listed. The export itself lies outside the repository. GeoNames is licensed CC BY 4.0, so the page on sources has to name it before the release.

Copies of editions lie compressed in `docs/app/data/editions/`, about 10 MB for 227 files, and are unpacked in the browser. The largest were read within three seconds while five ran at once. `copies.js` adds the coordinates, and the rule that joins the numbers of Vienna works on them.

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
- No analytics, no keys, no fonts or libraries from other sites. Two external requests happen without a click. The base map loads when a map is shown, and a shared link with a correspSearch query loads that query on opening.
- The identity of a local file is a hash of its bytes, so that a collection never mixes two sources.

## Tests

Module tests in `verification/app/` run with `node --test`, import the production functions and use the real archive. The expected numbers come from the script that reads the source file without application code. A layout test asserts that every letter of the Schuchardt archive is either drawn once in its row or named in a remainder, and that both add up to the holding. Other holdings, pairs without a central person and places without coordinates have no module test yet. `mutations.mjs` breaks one rule after the other in a copy and expects a test to fail each time. `browser_test.py` uses Playwright and runs every path in both languages with mouse and keyboard, in five desktop sizes including 200 percent zoom and two phone sizes. Both take parts as arguments, so that they can run side by side.

## Risks

| Risk | Answer |
|---|---|
| The rows do not suit holdings without a central person | Tried in Phase 4 with Gauss and Bessel, Brentano and Goethe. The rows work, and design.md names what these holdings still need |
| Historians read rows more slowly than a sorted table | The public version, whose lists can be sorted, is the baseline of the task set. A sortable table of exchanges alone was never tried as an alternative, and the list in `docs/app/` cannot be sorted yet |
| The figure is beautiful and still not understood | Fresh readers without any explaining text before every presentation, researchers in Phase 6 |
| A new start page solves tasks and convinces less than the old one | The comparison described in evaluation.md before anyone builds further |
| Marks of three pixels are hard to hit | The target is the row in a year, and single letters are chosen close up or in the list |
| Two languages double the text work | The text budget is small, and a test finds missing and unused entries |
