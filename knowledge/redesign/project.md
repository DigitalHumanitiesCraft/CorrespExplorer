---
title: Project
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
related: [research-questions, specification, data, design, architecture, evaluation, plan]
---

# Project

CorrespExplorer lets researchers understand a body of letters from its metadata. They see with whom an exchange begins, intensifies, pauses and ends, choose letters in the figure, and follow each one to the edition that published it. The bundled holding is the correspondence of Hugo Schuchardt from the Hugo Schuchardt Archiv in Graz. Researchers can open their own CMIF and TEI files or search published letters through correspSearch.

## Who it is for

Researchers who work on or with letters, among them historians, linguists and editors. Teaching is a further use. The situations in which they come to the tool stand in [research-questions.md](research-questions.md). No researcher has yet confirmed them.

## Scope

The application shows metadata and leads to the edition for the text. It shows no letter texts, facsimiles or editorial notes. It corrects no data, identifies no unknown person, merges no letters across holdings and rates no edition. A gap in the data is shown with its count and without a judgement on the partner who delivered the data.

These rules hold for every version.

- Everything runs in the browser without a server of our own. A file that a user opens never leaves that browser, and its content does not appear in the address.
- There are no API keys in delivered code and no libraries loaded from other sites. The new application draws its map from outlines that ship with it and needs no map server. The published one loads its base map from OpenFreeMap when a map is shown.
- Requests to Wikidata, GeoNames and correspSearch start on an explicit action, because they pass an identifier or a query to a third party. A shared link with a correspSearch query loads that query on opening, which the operator decided on 29 October 2026. The bundled list of editions and the copies are loaded from our own site.
- Nothing is invented. Every number comes from the loaded data, and no placeholder data ship.
- Code is under MIT, text under CC BY 4.0. Data keep the licence of their source.

## Decisions that still hold

| Decision | Reason | Decided by |
|---|---|---|
| Exploring one holding comes before comparing editions | The comparison served few cases and shaped the whole interface | operator, 29 November 2026 |
| Who wrote to whom is the basic relation, and the time figure is never grouped by decade | Decades hide pauses and beginnings | operator, 5 November 2026 |
| The Atlas workspace and the old start page are gone. A new entry page serves only to choose a holding | "kann ganz weg", then the wish to choose among all holdings of correspSearch | operator, 24 December 2026 |
| The application is one page whose parts open large, and an entry page before it | "dass es nur eine single page applikation gibt" | operator, 24 December 2026 |
| Editions a browser cannot read are held as copies, for now only locally | "Ja, lokal aufnehmen" | operator, 24 December 2026 |
| Desktop comes first, the phone gets a reduced and useful view | Researchers work at a desk | operator, 23 December 2026 |
| The knowledge base is not served by the website | Only a curated build is meant for readers | operator |
| The redesign may rethink structure, navigation and every visualization | The current version is reliable and overloaded, and it lacks a guiding idea | operator, 24 December 2026 |

## What the history teaches

The tool began in October 2025 as a prototype on women in Goethe's correspondence and became a general CMIF explorer in November 2025. Views were then added almost daily and named by technique. No researcher's task preceded them. The operator's complaint about too many levels, too much text and too many links returned on at least eight dates, and each time single elements were trimmed. The start page was rebuilt about ten times and then deleted.

Three conclusions guide the redesign. A new view needs a question before it gets a form. An overloaded interface is answered by removing a level of structure and not by shortening its labels. A figure that is not understood is redrawn and gets no sentence beside it. The first slice repeated the old pattern in this last point.

## Relation to other work

The project GOSSIP develops a shared letter model, for which CorrespExplorer is meant to become the viewing tool. Statements about third persons with passage, speaker and state of verification belong to that model and wait for its delivery format.

## Abilities without a view

The following were removed with the Atlas and are candidates, without a commitment: a person's roles in two holdings, two readings of one date, several holdings as year series, two sending places compared in space and time, and a single source followed through its editions. Pairs of sending and receiving place came back as ways, and a joined holding names letters recorded in several editions.
