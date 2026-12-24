---
title: Journal of the redesign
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
related: [plan]
---

# Journal of the redesign

## Open

Waiting for the operator:

- The changes to the global instructions, the interface skill and the interface rules in the vault. Another session passed on a yes, which this session does not treat as given until it is confirmed here.
- The direction in plan.md, time, place and persons on the start page and the exchange as second step.
- The consent to the deletions listed in `research-artefacts/redesign-2026-12/loss-list.md`. No old knowledge document is deleted until it is given.
- Whether small built letters may be used in tests, although the project rule forbids them. Until a decision only real files are used.
- The rule that equal letters in different files are named and never merged. A session decided it, and nobody confirmed it.
- Whether the page on five letters in two Schönbach editions stays.
- The stories in specification.md, which need researchers.
- Whether the copies of the CMIF files that a browser cannot read may be published with the application. The operator allowed them for local use ("Ja, lokal aufnehmen"), and `docs/app/data/editions/` stays out of Git until the release (data.md, Holdings listed by correspSearch).

In progress:

- Draft A of the start page is revised outside the repository. Then density, counts and understanding are checked, and the operator sees it beside the published page.
- Two drafts of the entry page with all listed editions, outside the repository.
- The slice in `docs/app/` still contains the explanatory sentences.

Found on the published page during the comparison, not repaired: with the letters to Goethe the small map writes "Jena" beside the large circle of Weimar, the language code "vls" appears without a name, and Leipzig is missing from the map without being named.

For Phase 5:

- With two persons the one row has to fill the surface, and the strip has to go. An exchange has to be chosen as a pair, because the heading can count letters of a person that do not involve the central one (Marty 1,407 against 1,367 in the row). The name and source of the holding are still fixed.
- Places are not found by their English names ("Geneva"), the note on letters without a year does not say who wrote them, the two year fields apply one after the other, and four persons have to be looked up one by one.
- A table of coordinates for holdings other than Schuchardt.
- The Theologenbriefwechsel, a large holding with many central persons, is neither counted nor tried.
- The final criteria on steps and on unknown tasks can only be checked when all parts are built.

Candidates for removal, not removed:

- "Results so far" in evaluation.md, because design.md says the same in "Why this idea".
- Phases 1 to 3 in plan.md, because they are done and the journal records them.
- "Guiding idea" to "The first slice" in design.md, once the operator has decided on the start page. What the rows do well has to move into the description of the exchange first.

Not read: the chapter "Chronologies of the Republic of Letters" in Hotson and Wallnig (2019), which probably uses rows on a shared time axis.

## Entries

### 2026-12-24 One page, enlarged parts and an entry page

- Trigger: the operator's statement on draft A (verbatim in design.md).
- Found: by a sample of every host, about half of the 512 files listed by correspSearch open directly in a browser.
- Changed: FR-09 to FR-11 in specification.md, the decision on the start page in project.md.
- Decided by the operator: the listed files may be fetched and counted once ("Ja, herunterladen"). 483 of 512 hold letters, more than half of them readable by a browser directly.
- Evidence: data.md, Holdings listed by correspSearch, and the two scripts named there.

### 2026-12-24 Three drafts compared with the published start page

- Trigger: Phase 4b of the plan.
- Found: all five viewers ranked draft A first and preferred it to the published page. For Brentano all five ranked draft B first.
- Decided: draft A is revised with colour by place from B and more air from C. Ways to the letters, to other data and to export return, because every viewer missed them.
- Rejected: smoothed curves over years, lines from persons to places on the map.
- Evidence: `verification/evaluation/results/start-page-comparison-2026-12-24.json`, `research-artefacts/redesign-2026-12/start-page-drafts/`.

### 2026-12-24 Knowledge core curated and distilled after the operator's objection

- Trigger: the operator's call to curate and distill, after the objection to the first slice.
- Found: no document of the redesign said what the start page has to show or that the figure must do without sentences. Two passages in design.md even asked for them. The seven pass criteria did not ask whether the new page is better than the old one.
- Found: every one of seven holdings gives a GeoNames number for at least four fifths of its letters, while our table of coordinates covers between 39 and 89 percent of the letters.
- Decided: specification.md added after its template, with requirements, stories as proposals and decisions. The comparison with the published page is a further condition beside the fixed criteria.
- Corrected: the guiding idea is marked as doubted for the start page. The decision on decades now names the time figure, as the older specification does. The operator's statements of the evening are added verbatim.
- Evidence: the counts were made from the CMIF files without application code. Kind of curation: against the project. Not grounded against outside sources.

### 2026-12-24 First slice built and tested

- Trigger: Phase 4 of the plan.
- Decided: canvas for the marks, HTML for names and controls, a compact file of the archive, one address per state, two catalogues of texts. Reasons stand in architecture.md and design.md.
- Found: testers calculated the share of a topic by hand from decade to decade. With the base beside each number the task fell from 34 to 8 steps.
- Corrected: a density check started in several browsers at once measured pages that were still empty and reported them as passed. The check now runs in one browser, and the number of text elements is read before a result counts.
- Corrected: a measurement of response times ran beside the tests and beside other programs and doubled. Both versions are now measured alternately. Keeping the marks of rows without a chosen letter made the choice faster.
- Evidence: `verification/app/`, `verification/evaluation/results/`.

### 2026-12-24 Baseline measured, pass criteria fixed

- Trigger: Phase 3 of the plan.
- Found: nine testers answered 44 of 45 tasks correctly in the public version, without a wrong conclusion. Comparing two periods for one topic costs 34 steps. No first reader could say who wrote and who received.
- Decided: correctness has to be kept, and the gain is measured in steps, first look, loading time and six tasks unknown to the builders. The numbers stand in evaluation.md.
- Corrected: the solution on the Portuguese topic demanded a number the question does not ask for. It was widened before the criteria were fixed.
- Evidence: `verification/evaluation/results/`.

### 2026-12-24 Guiding idea chosen

- Trigger: asked at gate 1 to choose, the operator answered that this is the agent's task (verbatim in design.md).
- Decided: the rows of exchanges as the basis, the surroundings of one letter as their closest distance. By the agent's judgement it covers the core questions in one picture, while A loses letters without a topic and C has no first picture. Both critics recommended it independently.
- Rejected: asking again which earlier views were valued. What they did better stands in design.md and enters the new version.

### 2026-12-24 Knowledge core and concept

- Trigger: the operator's commission to redesign the whole tool.
- Found: the tool grew by views named after techniques, and complaints about crowding were answered by trimming single elements. Every larger holding studied is built around one person. The shipped letter file can shrink to a sixth of its compressed size without loss.
- Decided: rows of exchanges on one time axis as the proposed guiding idea, subject to the operator's choice at gate 1.
- Rejected: one surface on which every letter is a mark and rearranges, as a frame for the application. Letters with several topics would have to split, letters without one would vanish, and Graz covers its neighbours.
- Corrected: a first sketch cut stacks at seven letters and counted relatives named Schuchardt as the central person. Both critics or the recount found it, and the sketches were redrawn.
- Evidence: `research-artefacts/redesign-2026-12/`, commit `91a32d1` for the plan.
