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
updated: 2026-12-25
authors: [Christopher Pollin]
related: [project, specification, data, design, evaluation, plan]
---

# Architecture

This document describes the technical approach of the redesign. The entry and the page of a holding are built in `docs/app/` and described as they stand. What takes effect with the release is named as such.

## Approach

The application stays a static site of ES modules without a build step, served by GitHub Pages. A toolchain would buy type checks and bundling at the price of a second runtime for a tool that has to stay maintainable for years. The threshold is reviewed if the first load misses its target because of the number of modules.

The new interface grows in its own folder beside the present one. The present application stays runnable until the release, because it is the baseline of the evaluation and the source of the reused modules.

| Layer | Content | Rule |
|---|---|---|
| Import | CMIF, TEI, correspSearch, bundled files | returns letters and coded messages. The German sentences beside the codes serve the published application |
| Domain | identity, counting, dates, exchanges, topics, places | pure functions without access to the page |
| State | the address is the state, read and written in one place | every view reads it, no view keeps a copy |
| Layout | turns letters and selection into positions | pure functions, testable with real data |
| Drawing | canvas for marks, HTML for names, numbers and controls | draws only the visible rows |
| Language | one catalogue per page in German and English, functions for date, number, plural and sorting | no visible word outside the catalogues |

The application is one document, `docs/app/index.html`, with two pages. An address without `source` shows the entry with all editions, an address with one shows its letters. `app.js` puts one of the two into the document and removes the other with its listeners. The code of a page is fetched when it is first needed.

| File in `docs/app/js/` | Task |
|---|---|
| `app.js` | mounts a page, opens sources, shows loading and errors, header and footer |
| `route.js` | the address as state, steps forward and back, links that work inside the page |
| `sources.js` | opens the archive, a web address, a packed copy or one or several files of the reader through the import of the published application |
| `joined.js` | reads the editions that hold letters of one person and joins these letters into one holding. Every letter keeps its edition, its licence and its key there, and its address in the joined holding is made of both |
| `archive.js`, `copies.js`, `places.js` | the compact archive, the packed copies, coordinates from the place table |
| `holding.js` | identities, exchanges, choice, counts, neighbours, without the page or a language |
| `entry*.js` | the entry: data and search, arrangement and drawing of the persons along time, the panels on the left |
| `explorer*.js` | the page of a holding: model on top of `holding.js`, state, figure of the years, rows, map, single letter, search |
| `collection.js`, `collected.js` | the kept letters and their panel |
| `save.js`, `cmif-writer.js` | files from letters. CMIF is written so that the import reads the same letters again. Fields without a place in CMIF are named beside the button, and what the import normalizes is listed in `collected_check.py` |
| `over.js`, `about.js`, `help.js` | panels over either page, the sources of the open holding, the help with its signs |
| `old-links.js` | translates addresses of the published application |
| `dom.js` | builds elements, text never becomes markup |
| `language.js`, `de.js`, `en.js`, `text-entry.js`, `text-explorer.js`, `text-collected.js`, `text-help.js` | formats and the catalogues |

An error of the import carries a code beside its German text (`failure` in `docs/js/utils.js`), and `de.js` and `en.js` hold the words for each code.

## Drawing

Marks are drawn on a canvas and found again by geometry. Names, numbers, the sentence and the controls are HTML, so that they can be read, searched and enlarged. Rows outside the window are not drawn. In this project a removed figure ran at 17 frames per second in SVG and at 60 after its marks moved to a canvas. D3 supplies scales and map projections. The map is drawn from the Natural Earth outlines that ship with the application, so it needs no map server.

## Data on the way to the browser

The shipped letter file has 18.8 MB, 1.63 MB after compression, and is about 70 percent of the first load. The new interface reads `docs/data/hsa-compact.json` instead, a columnar form with shared persons, places and topics of 0.94 MB, 271 KB after compression. `preprocessing/build_compact_archive.mjs` produces it and stops when a letter expanded from it differs from the original in any field. The archive takes its coordinates from the same table as every other holding. The present file stays for old addresses and as the reference of the tests.

Coordinates come from the table `docs/app/data/places.json`, built in advance by `preprocessing/build_place_table.py` from the GeoNames export of 24 December 2026 and loaded through `docs/app/js/places.js`, so that no place of a user's file is asked for elsewhere. It holds all places of dispatch and receipt that the files listed by correspSearch name with a number, about 275 KB and 105 KB compressed. It also holds the names by which a place is found beside the one in the source, so that "Geneva" finds "Genf". Only names are kept that an edition writes for the number and GeoNames knows for it, because the list of names in GeoNames has "Genua" for Geneva. A third list, `byName`, gives the number for names that files write without one ([data.md](data.md#coordinates)). A place that occurs only in a user's own file stays without coordinates and is listed. The export itself lies outside the repository. GeoNames is licensed CC BY 4.0 and named on the page of sources.

Copies of editions lie compressed in `docs/app/data/editions/`, about 11 MB for 232 files, and are unpacked in the browser. The largest were read within three seconds while five ran at once. `copies.js` adds the coordinates, and the rule that joins the numbers of Vienna works on them.

The entry reads three files in `docs/app/data/entry/`, which `preprocessing/build_entry.py` derives from the fetched CMIF files with the counting of `count_cmif_directory.py`. Editions are identified by the address of their file. The register of persons, 2.8 MB, loads only for a search. An edition is offered for opening when its server lets a browser read the file or a copy lies here, so an application shipped without copies tells the truth by itself.

Letters expanded from this form share their person and place objects. `withPlaces` in `places.js` writes the coordinates once into the shared places when a holding is opened. Nothing else may write into shared objects.

## Reuse

| Decision | Modules |
|---|---|
| Imported from `docs/js/` | `cmif-parser.js`, `utils.js`, `network-model.js` (central person) and `export.js` |
| Needed by these four | `correspsearch-api.js`, `constants.js`, `language-codes.js` and `research-paths.js` |
| Used by tests of the new application only | `letter-filters.js`, for comparing both counts |
| Served to the published application only, removed with it at the release | every other module of `docs/js/`, unless the page on five letters stays |
| Outside the redesign | the page on five letters in two Schönbach editions, until the operator decides |

Two faults were repaired on the way. The key that joins mentions with correspondents is the default, so that 79 persons are no longer listed twice. Letters from correspSearch pass through the same checks as letters from files.

## Addresses

A link holds the source of the holding, the choice, the enlarged part, the open letter and the language. Persons, places and topics stand in it by their authority or name, never by a position in the data. A value the holding does not know is named in a message, and the rest is shown. `route` holds a way as two places joined by `~`, without the first it means every letter to the second. `source=person:` with an authority record opens the letters of a person from all editions. `with` names the second person of an exchange where no central person exists, `order=share` the order by the share of a topic, `without` the letters that lack a sender, a recipient, mentions or an authority record. A file of the reader stands in the address only as `source=file`, because no link can carry it. Every choice is one step back. The language chosen last stays on the way back.

Old addresses are translated by one tested function, `fromOldAddress` in `old-links.js`. No page calls it before the release, when the old pages become redirects. `person` and `partner` lead to the exchange, `subject`, `place`, `receiving`, `langs` and the year parameters to the corresponding choice, `letter` to the open letter, `view=map` and the place views to the map, `view=topics` to rows by topic, the comparison to its persons as rows, and removed views to the whole holding with the same choice. The pages `compare.html`, `briefwechsel.html`, `wissenskorb.html`, `atlas.html` and `start.html` lead to their successors. The function names every parameter that decided about letters and has no counterpart, and the page that calls it still has to show them.

Links of the retired atlas regain their choice. The public version leads them to the overview and drops `from`, `to`, `place`, `day` and `year`, which have direct equivalents. The full list of parameters and redirects stands in `research-artefacts/redesign-2026-12/earlier-views/notes-late.md`. It comes from reading the code, and only the main redirects were followed in the browser.

## Security and privacy

- Every value from data or from a service is escaped before it reaches the page, and links are limited to `http` and `https`.
- `json` loads only files below `data/`, a list of files only names in its own folder.
- No analytics, no keys, no fonts or libraries from other sites. The archive and the entry ask no other host. A web address as source is fetched from its server when the link is opened.
- Letters of a local file are never stored. Name, size and date of the file tell two of them apart while the page is open, so that a collection never mixes two sources.

## Tests

Module tests in `verification/app/` run with `node --test`, import the production functions and use real letters. `mutations.mjs` breaks one rule after the other in a copy and expects a test to fail each time. `entry_check.py`, `explorer_check.py` and `collected_check.py` use Playwright with a server of their own. The second counts the letters of holdings of every kind from their CMIF files without application code and compares them with what the page shows. For unnamed persons that count repeats the rule of the application and does not test it. `check_edition_copies.py` opens every copy and compares letters, years and places with the independent count. All take parts as arguments or run them side by side.

What the checks missed once and now have to do:

- The published application shares the import. After a change in `docs/js/` every command of `.github/workflows/tests.yml` runs, because the tests of the new application do not notice what breaks in the published one.
- `explorer_check.py` chooses a person in every kind of holding. A stop of the page beside a central person went unnoticed as long as only the opening of these holdings was checked.
- A count that repeats a rule of the application proves nothing about the rule. The counting script and the import both took the address of unknown persons for one person, and no comparison of the two could show it.
- A planted fault first has to find its place in the code. `--mutations` names every fault whose place is gone and stops.
- The density of a view is measured with `check_ui_density.cjs --profile work --viewport wide` from the operator's repository `active-work-ui`, at 1280 by 800 pixels. It counts what the first screen shows, and its limits, among them 70 text elements, come from the operator's interface rules. The enlarged list of letters and the open help exceed that limit.
- It is measured in one browser at a time and also after a choice. Several browsers at once measured empty pages and passed them.
- Response times of two versions are measured alternately under the same load.

## Risks

| Risk | Answer |
|---|---|
| The page does not suit a kind of holding | `explorer_check.py` runs over holdings with one, two and no central person, without languages, places or years, and with 14 to 22,333 letters |
| Historians read rows more slowly than a sorted table | The public version, whose lists can be sorted, is the baseline of the task set. The list of letters can be sorted, and the rows of persons go by number or, for a topic, by share. A sortable table of exchanges alone was never tried as an alternative |
| The figure is beautiful and still not understood | Fresh readers without any explaining text before every presentation, researchers in Phase 6 |
| A new start page solves tasks and convinces less than the old one | The comparison described in evaluation.md before anyone builds further |
| Marks of three pixels are hard to hit | The target is the row in a year, and single letters are chosen close up or in the list |
| Two languages double the text work | The text budget is small, and a test finds missing and unused entries |
