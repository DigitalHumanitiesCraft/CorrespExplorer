---
title: Redesign plan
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
template:
  name: Vorlage Plan
  url: https://dhcraft.org/Promptotyping/templates/plan.md
related: [project, research-questions, specification, data, design, architecture, evaluation]
---

# Redesign plan

CorrespExplorer is rebuilt as an application that lets researchers understand a body of letters. This document holds the order of work, the gates at which the operator decides, and the evidence each phase has to leave behind. Phase 4b is done, and the operator agreed on 25 December 2026 to build on its pages. Phase 5 is built except for the removal of the old interface, which belongs to the release. Phase 6 has begun and is paused (see [State at the pause](#state-at-the-pause-of-25-december-2026)). The concept itself stands in [design.md](design.md), the tasks and pass criteria in [evaluation.md](evaluation.md).

## State at the pause of 25 December 2026

The coordinating session passed on the operator's sentence "wir wollen jetzt alles pausieren". All reviewers, test browsers and local servers of this session are stopped, and nothing is pushed.

Done:

- The start view gathers missing details in two lines, and the second map appears also where a tenth of the letters come from beyond Europe (commit `27d079f`). Module tests, all parts of `explorer_check.py` and all planted faults of both runs pass on this commit.
- "von" and "an" above the rows of persons were built, and four of four viewers read them the wrong way round at first, so "erhielt" and "schrieb" stand there again. The coordinating session names "von" and "an" as wanted by the operator. The operator has not yet decided with this finding in view.
- The material for the session with researchers is written (`research-artefacts/redesign-2026-12/research-session/`).

Not checked on this commit:

- No viewer has seen the corrected start view, neither beside the version before nor beside the published page.
- The density check, `entry_check.py`, `collected_check.py` and `check_edition_copies.py` were last run on earlier commits.
- Loading, response and frame rate of the built page have never been measured. `frame_rate.py` now drags the handle of the time axis and scrolls the enlarged persons, and this new version has not been run.
- Seven independent reviewers (data, visualization, usability, accessibility, code, German, English) were stopped before they reported. There are no findings of theirs.
- None of the pass criteria in [evaluation.md](evaluation.md#pass-criteria) has been tested on this commit. The six unknown tasks are unused.

Next step: show the corrected start view to fresh viewers, then start the seven reviewers again and repair what holds. Measurements and testers follow last, unlike the order in Phase 6 below, because the unknown tasks can be used only once and should meet the final state. After that come curation and distillation. Before any push of this branch, check whether its commits contain copies of editions or other files with unsettled rights, because the repository is public.

The unknown tasks, the addresses for the test browsers and the brief of the reviewers lie outside the repository in `C:/Users/chris/Backups/session-staende/2026-12-25/correspexplorer-phase-6/`. Whoever builds must not open its folder `holdout`.

## Working arrangement

- Branch `redesign/2026-12`, cut from `review-fixes-2026-12-24` (commit `d70b699`), in the separate working folder `CorrespExplorer-redesign`. The folder `CorrespExplorer` with `main` and the public site stay untouched.
- Commits are local. Pushing, merging, publishing and paid model calls need the operator's explicit yes.
- The new knowledge core grows in `knowledge/redesign/` beside the old documents. After the operator has agreed to the deletions, the old documents go and the core moves up to `knowledge/`.
- The old application under `docs/` stays runnable until the release, because it is the baseline of the evaluation and the source of the reused modules.
- One main session decides, integrates and commits. Subagents read, build bounded parts with separate write paths, test and review. No two agents write the same file.

## Phases and gates

### Phase 1, knowledge

1. Read the knowledge base, the Git history and `research-artefacts/`, divided among readers who each report what exists only in their documents.
2. Run the versions `8851720`, `34fedd9`, `d38b4c8`, `v0.9.0`, `439d8d2` and `b698490`, capture every visualization and record question, encoding, strength, weakness and reason for change.
3. Write the core in English: project, research questions, data, design, architecture, evaluation, plan. The operator's feedback is copied verbatim in German.
4. Compile the loss list per old document.

Evidence: images and notes in `research-artefacts/redesign-2026-12/`, the core documents, the loss list.

### Phase 2, concept

1. Derive the core research questions from the documented research situations.
2. Study comparable tools and the research on unit displays, transitions, collection interfaces and uncertain dates, with full texts read.
3. Develop three guiding ideas, sketch each with the real letters of the Hugo Schuchardt Archive, and let independent subagents argue against them.
4. Fix guiding idea, information architecture, interactions, module reuse, technical approach, build order and risks.

Gate 1, operator: which earlier visualizations they valued, choice of the guiding idea, consent to the deletions.

### Phase 3, evaluation before building

1. Write 12 to 15 research tasks that cover every core question, including tasks whose right answer is that the data cannot tell.
2. Compute the answers from the source XML with a script that imports nothing from the application, and have a second agent recompute a sample by another route.
3. Let fresh subagents solve the tasks in the public version through the interface only, each task by several agents, and record answers, wrong conclusions, detours and abandonment.
4. Measure loading and response times of the public version under the throttling of the review of 24 December 2026.
5. Fix the pass criteria and commit them. The commit hash is the proof that they were not changed later.

### Phase 4, one finished slice

1. Interface plan for the slice, then the data preparation, the shared selection, the main view, the letter list, the single letter and the way to the edition, in German and English, with the full archive.
2. Checks: module tests with real data, density and figure checks, a fresh reader, the tasks the slice covers, keyboard path, load time.

Gate 2, operator: confirms the pattern from images and the local address. The operator confirmed it on 24 December 2026 and then objected to the text and asked whether the result is better than before. The gate was open again until the operator agreed to the pages of Phase 4b on 25 December 2026.

### Phase 4b, start page redrawn

1. Three drafts by independent designers with real letters of Schuchardt, Goethe, Brentano, and Gauss and Bessel. Done.
2. The comparison with the published page as described in [evaluation.md](evaluation.md#comparison-with-the-published-start-page). If no draft wins, new drafts are made. Done, draft A won and is revised with what the viewers criticised.
3. The operator sees the best draft beside the published page. Done on 24 December 2026. The answer added the one page with enlarged parts, a small header and footer and the entry page.
4. The entry page with all editions listed by correspSearch. Two drafts are made and read by fresh readers. The stronger one is revised with what the other does better. Done.
5. Built into `docs/app/` with the counting, layout and tests of the slice, without explanatory sentences, for all holdings of [specification.md](specification.md#requirements). Done on 25 December 2026.

Beside it, and only with the operator's confirmation in this session, the general interface rules are shortened and sharpened. They live in the operator's vault and not in this repository.

### Phase 5, whole application

Order of parts, each ended by tests, a look in the browser and a commit:

1. What the comparison with the published page still misses: a course over time for topics, more persons at once, choice of several values, a visible way to choose years. Done on 25 December 2026.
2. From where to where letters went, for the holdings that name places of receipt. Done on 25 December 2026.
3. Collecting, export and shareable links, redirects of the old addresses. Collecting and export are done on 25 December 2026. The translation of the old addresses is built and tested and takes effect with the release.
4. Phone, help and project page. Done on 25 December 2026. The project page is part of the help.
5. Gaps against the published version (specification.md, Range of functions). Done on 25 December 2026.
6. With the release, removal of the old interface and its tests, update of the README and the project instructions.

Search, opening of files, addresses and published letters, and the views for every kind of holding were planned here and are built with Phase 4b.

Tests run against several real holdings: Schuchardt (topics, mentions, languages), letters to Goethe (over 15,000 records, mentions, date ranges, no topics), Hammer-Purgstall, Brentano, Rollett (almost all dates only to the month, a year 9999 in the source), Boltzmann, Gauß and Bessel (two persons), and Stefan Zweig Digital (no GeoNames identifiers, several files). Holdings without a settled licence stay outside the repository.

### Phase 6, evaluation

1. The Phase 3 tasks with new subagents, compared with the baseline against the fixed criteria.
2. Separate reviewers for data correctness, visualization, usability, accessibility, code, German and English. Findings are checked by the main session, causes fixed, tests repeated.
3. A test session for two or three researchers with tasks, observation sheet and questions.

Gate 3, operator: acceptance, and after it the decision on publishing.

## Quality evidence

| Claim | Evidence |
|---|---|
| Counts are right | answers computed from the XML without application code, compared with the rendered view |
| A test is worth something | a mutation run in which the logic is broken on purpose and the test fails |
| Nothing misleads | tasks on missing sides, uncertain dates and absent places, baseline against new version |
| Both languages are complete | a test that compares the keys and finds untranslated text in the rendered page |
| Fast enough | the same throttled measurement before and after, in milliseconds, with conditions |
| Usable without a mouse, at 200 percent zoom, with a screen reader | keyboard runs, axe-core, accessibility tree, screenshots at zoom |
| Good for scholarship | open until researchers have worked with it; agents can only find usability faults |

## Limits of this plan

Tests with language-model agents show whether tasks can be solved and where wording misleads. They do not show whether researchers find the tool valuable, and an earlier benchmark in this project was passed by a start page that the operator then judged to be a poor interface. First impression and beauty are therefore judged by the operator at each gate. The first slice showed that this is not enough, because the comparison with the published page has to come before the gate.
