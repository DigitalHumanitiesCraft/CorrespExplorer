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

- The consent to the deletions listed in `research-artefacts/redesign-2026-12/loss-list.md` is not given. No old knowledge document is deleted until it is.
- The operator first confirmed the pattern of the first slice and then objected to the amount of explanatory text (design.md, Rückmeldungen des Operators). No further view is built before the texts are settled. The proposal to change the interface rules and to redesign the slice with them waits for their answer.
- The first readers saw pictures with the explanatory sentences. Whether the figure is understood without them is untested.
- Open since the harvest: whether small built letters may be used in tests, although the project rule forbids them. Until a decision only real files are used.
- Open since the harvest: the rule that equal letters in different files are named and never merged was decided by a session and never confirmed.
- Whether the page on five letters in two Schönbach editions stays.
- Not opened during the research: the chapter "Chronologies of the Republic of Letters" in Hotson and Wallnig (2019), which probably uses rows on a shared time axis.

- For Phase 5, found with other holdings: with two persons the one row has to fill the surface and the strip has to go. An exchange has to be chosen as a pair, because the heading can count letters of a person that do not involve the central one (Marty 1,407 against 1,367 in the row). The name and source of the holding are still fixed.
- For Phase 5, found by testers: places are not found by their English names ("Geneva"), the note on letters without a year does not say who wrote them, the two year fields apply one after the other, and four persons have to be looked up one by one.
- The final criteria on steps and on unknown tasks can only be checked when all parts are built.

## Entries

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
