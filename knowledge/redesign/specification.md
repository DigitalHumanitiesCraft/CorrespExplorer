---
title: Specification
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
template:
  name: Specification template
  version: 0.3
  url: https://dhcraft.org/Promptotyping/templates/specification.md
status: draft
language: en
created: 2026-12-24
updated: 2026-12-25
authors: [Christopher Pollin]
related: [project, research-questions, data, design, architecture, evaluation, plan]
---

# Specification

This document says what the redesigned application has to do, how a person can tell in front of the screen that it does, and which decisions stand behind it. Requirements and stories change rarely, the range of functions follows the build, and decisions are added and never overwritten. It was written after the first slice, because the requirement that the slice failed had stood in no document of the redesign. Unless an entry names the operator, it is a proposal of the agent.

## Requirements

### What a person sees and can do

- FR-01 The start page shows at first sight when, from where and with whom letters were written, and in which language and about what where the data say so. Criterion: a viewer without prior knowledge names these from the picture alone. It follows rule 42 of the interface rules in the operator's vault, by which the start view of an exploration tool shows every dimension its tasks need. The first slice broke this rule, and the agent did not say so when showing it.
- FR-02 The figure explains itself. No visible sentence says how to read or operate anything. What is not understood is answered by a change of the drawing. Names, numbers with their unit, axis labels and labels at the marks are allowed, and so is one sentence in an empty view or an error. Criterion: the visible text of every view contains no such sentence, and readers understand the figure without one. Demanded by the operator on 24 December 2026 and before (design.md).
- FR-03 A reservation that prevents a false conclusion stands one step away from what it concerns, reachable by pointer, touch and keyboard. Missing data are named as a short number where they are missing. Criterion: no letter leaves a figure without being counted there.
- FR-04 The exchange with a person shows who wrote when, sent above the line and received below. Criterion: beginning, longest pause, end and a missing side can be read from it.
- FR-05 A choice of a person, a place, a year or another value changes every part at once and leads to the letters. One step leads back. Criterion: the number in heading, figure and list is the same.
- FR-06 The page follows the holding. A part without data does not appear, and the others use its space. Criterion: the holdings in the table below each open to a filled page without an empty part.
- FR-07 An open letter shows the letters of the days around it and leads to the edition with one click.
- FR-08 Own files, web addresses and published letters can be opened, letters can be kept and exported, and every state has a link. Old addresses lead to their successor.
- FR-09 The application is one page. Each part can be opened large and closed again, with the selection kept and more of the data visible. Criterion: enlarging, closing and the browser's back button work without a reload, and the address holds the state. Operator, 24 December 2026.
- FR-10 A small header and a small footer stand in every state. The name of the application leads to the entry page. Criterion: from every state one click reaches the entry page. Operator, 24 December 2026.
- FR-11 The entry page offers a file of one's own, an address, and every edition listed by correspSearch to browse, search and open. Opening one leads into the application. Criterion: any listed edition can be found, and where it cannot be loaded the entry says so before the click. Operator, 24 December 2026. With the local copies 481 of the 483 listed files with letters can be opened ([data.md](data.md#holdings-listed-by-correspsearch)).
- FR-12 Where a holding names places of receipt, the application can show from where to where letters went. Criterion: a letter with both places appears with both, and the number of letters without a place of receipt stands beside them. Proposal of the agent, 24 December 2026, because the assumption that no holding allows this was wrong.

| Holding | What the start page has to handle |
|---|---|
| Schuchardt | everything at once, most exchanges surviving from one side |
| Letters to Goethe | letters in one direction only, no topics |
| Brentano | no languages, 594 letters without a GeoNames number |
| Rollett | hardly any exact day, a year 9999 |
| Gauss and Bessel | two persons, so the exchange is the page |
| Theologenbriefwechsel | nobody on more than nine percent of the letters, so the figure has no direction until a person is chosen |

### Qualities

- NFR-01 German and English are complete and equal, as [design.md](design.md#two-languages) describes.
- NFR-02 Loading and response stay within the criteria of [evaluation.md](evaluation.md#pass-criteria).
- NFR-03 Everything can be used by keyboard and read by a screen reader, with the contrast named in [design.md](design.md#accessibility).
- NFR-04 The rules on privacy, keys and external requests in [project.md](project.md#scope) hold.
- NFR-05 A new version of the start page is shown to the operator only after it has won the comparison with the published one described in [evaluation.md](evaluation.md#comparison-with-the-published-start-page), and what became worse is named with it.

## Epics and user stories

The stories follow from the situations and core questions in [research-questions.md](research-questions.md). No researcher has confirmed them. That is decided in the session with researchers.

Persona. A historian or linguist who works with the letters of one person and reads them in an edition.

| Story | Criterion in front of the application | Requirement |
|---|---|---|
| US-01 As a researcher new to a holding, I want to see its extent in time, space and persons, so that I can judge whether it can answer my question. | Names period, main places and main correspondents without a click | FR-01, FR-06 |
| US-02 As a historian, I want to see how an exchange begins, pauses and ends, so that I can decide where to look for reasons in the letters. | Finds the longest pause and reaches the letters on both sides of it | FR-04, FR-05 |
| US-03 As a historian, I want to see which side of an exchange survives, so that I do not take a gap for silence. | States that only one side is in the holding | FR-03, FR-04 |
| US-04 As a researcher on a person, I want everything from, to and about them, so that I miss no letter. | Reaches all three groups, with the mentions apart | FR-05 |
| US-05 As a linguist, I want to see with whom and when a topic appears, so that I can delimit a circle. | Names the correspondents and the share among letters with topics | FR-03, FR-05 |
| US-06 As a reader of one letter, I want the letters of the same days, so that I can place what it says. | Opens a neighbouring letter and the edition | FR-07 |
| US-07 As an editor, I want to see where dates, places or descriptions are missing, so that I can check my holding. | Reads the number at each part and reaches these letters | FR-03 |
| US-08 As a researcher with my own CMIF file, I want to open it without it leaving my computer, so that I can explore unpublished data. | Opens the file, and no request carries its content | FR-06, FR-08 |

## Range of functions

Built in `docs/app/` and checked by script on 25 December 2026: the entry with all listed editions (FR-11), the page of a holding for every kind of holding in the table above (FR-01 to FR-07), enlarging and closing (FR-09), header and footer (FR-10). An own file, a web address and a copy can be opened, and every state has a link.

Added the same day: the choice of several persons, topics, places or languages, sorting of the list, collecting and export (FR-08).

Added the same day as well: the ways between places of writing and of receipt (FR-12), checked against an independent count of every pair of places in two holdings, and the help. The translation of old addresses exists and takes effect with the release.

## Decisions

### D-01 Rows of exchanges as guiding idea

- Context: gate 1, the operator handed the choice to the agent.
- Choice: rows of exchanges for the whole application, the days around a letter as closest distance.
- Justification: [design.md](design.md#why-this-idea).
- Effect: the eleven tasks it covers took 57 to 66 steps in the last run of each, against 132 as the sum of the medians in the public version. As a start page the rows were weaker than the published overview at first sight. Revised by D-02.

### D-02 The rows leave the start page (proposal)

- Context: next to the published overview the slice shows no map, no languages, much empty surface and no clear centre. The agent had not made this comparison before showing the slice. The operator asked whether the new version was better.
- Choice: the start page shows time, place and persons together. The exchange opens large after a choice and keeps the form of the rows. The rows of the largest persons stay on it in small. Three independent drafts explored how, and the comparison with the published page decided which one the operator saw.
- Addition: the application has two places, the entry page where a holding is chosen, and the view of the holding. Start page means the second in this document.
- Justification: every larger holding studied records time, persons and places ([data.md](data.md#what-the-holdings-contain)). The strength of the rows lies in the single exchange.
- Effect: five of five blind viewers, all language-model agents, preferred draft A to the published page ([evaluation.md](evaluation.md#comparison-with-the-published-start-page)). The operator has seen the draft beside the published page and answered with further requirements (FR-09 to FR-11), without an explicit approval of its design.

### D-03 No explanatory sentence (operator, 24 December 2026)

- Context: every question of a test reader had been answered with a further sentence.
- Choice: FR-02.
- Justification: the operator's words in [design.md](design.md). The density check counts elements and lets a long sentence pass, so it cannot replace this rule.
- Effect: the built pages contain no such sentence.

### D-04 Copies of editions whose server refuses a browser (operator, 24 December 2026)

- Context: 234 files with letters, among them the largest, cannot be read by a page on another site.
- Choice: the application holds unchanged, compressed copies of those with a free licence. They stay out of Git until the release.
- Justification: the interface of correspSearch gives ten letters per request, and a server of our own is excluded ([project.md](project.md#scope)).
- Effect: 232 editions open from a copy. A copy ages until it is prepared again, so its date stands in the footer.
