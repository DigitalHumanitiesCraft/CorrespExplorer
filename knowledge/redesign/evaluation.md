---
title: Evaluation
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
related: [research-questions, data, design, architecture, plan]
---

# Evaluation

This document says how the redesign is judged. The tasks, their computed answers and the pass criteria are written and committed before the new application is built, and they stay unchanged afterwards.

## What each kind of check can show

| Check | Shows | Does not show |
|---|---|---|
| Module tests with real data | that import, counting and filters follow the rules | that the rules suit research |
| Answers computed from the source file without application code | that the rendered numbers are right | that people understand them |
| Tasks solved by fresh agents through the interface | whether tasks can be solved, where wording misleads, how many detours arise | whether researchers value the tool |
| A reader who sees one picture and has no other knowledge | whether a view explains itself | whether it carries a day's work |
| The operator at the screen | whether the result is clear and beautiful | scholarly validity |
| Researchers with their own question | whether the tool helps scholarship | open until it happens |

An earlier benchmark in this project was solved in 77 of 78 runs, while the operator rejected the start page that had passed it. A passed task set is therefore necessary and never sufficient.

## Task set

Fifteen tasks stand in `verification/evaluation/tasks.py`, in German and English. They cover all seven core questions. None repeats a person, topic or period of the earlier benchmark except Leo Spitzer, whose mention before his birth is a known trap.

- The answers are computed from the source XML by authority identifier and topic address, with no code of the application. A second agent recomputed them by its own route.
- Four tasks use other holdings. The letters to Goethe have no topics, Rollett is dated almost only to the month, Gauß and Bessel is an exchange of two persons, and Brentano has 594 letters without a GeoNames number. A holding without any coordinates is missing, because the only one at hand has an unsettled licence. The module tests cover that case.
- In nine tasks a part of the right answer is that the data cannot tell.
- The question never hints that an answer may be impossible.

### Conditions of a run

A fresh agent receives only the questions and the browser. It has no source code, data, documentation or address bar. The window is 1280 by 800 pixels, and a control without a visible label is reported as such. Every step is logged. The full instruction stands in `verification/evaluation/tester-brief.md`.

Nine testers solve five tasks each, so that every task is solved by three testers. The three who share a set receive it in different orders, because a tester learns the tool while working. Holdings other than the Schuchardt archive open from a file list. In the public version this first shows a dialog about adding data, whose click counts as a step.

A separate scorer sees question, solution and answer without the version. Recorded are the answer (correct, partly correct, wrong), any wrong conclusion of the kind named in the task, abandonment and the number of steps. Abandoned runs stay in the denominator.

### Pass criteria

Phase 3 sets the numbers after the baseline and commits them. Two conditions are already given by the brief. The new version is clearly better than the public one, and on no task does it cause more wrong conclusions.

## Traps from earlier versions

Each of these faults once reached the interface or the public page. The new version gets a test for each.

- A share uses the right base. A topic share counts letters with any recorded topic and names that number beside all letters.
- A list counts what the current selection contains, and a view that ignores a filter says so.
- A year without letters stays on the axis.
- An empty direction reads as "not in this holding".
- No mark hides another, and no number of marks is cut without a statement.
- A search for a date does not match inside another date. A name is found in any word order and with other spellings of umlauts.
- A mention dated before a person's birth can stem from an editor's footnote and is explained.
- A person counted as correspondent is not listed again as only mentioned. The current network does this for 79 names, because it compares two different keys.
- One topic key with two labels counts once.
- An unknown value in a link is reported.

## Performance

The review of 24 December 2026 measured just over nine seconds until the overview of the public page appeared, with 4 Mbit/s and the processor slowed four times. Latency, cache, window and end point were not recorded. Phase 3 therefore measures the public version again under conditions written down in advance: Chromium through the DevTools protocol, 500,000 bytes per second in both directions with a stated latency, processor rate 4, empty cache, compressed transfer, median of at least five runs, ending at the first frame that shows the figure with all letters. The new version is measured on the same machine in the same way and has to need less than half the time.

The bundled data file takes about three seconds of transfer alone at this speed. The target therefore needs a smaller first file.

## Browsers, devices, assistive technology

Both languages are tested with mouse and keyboard at 1280 by 800, 1440 by 900 and 1920 by 1080 pixels and at 390 by 844 pixels. Contrast, visible focus, 200 percent zoom and accessible names are checked in every view. A running screen reader with speech, physical phones and Safari have never been tested in this project and are reported as open unless that changes.

## Session with researchers

Two or three researchers work first on a question of their own and then on three tasks of the set. An observer notes where they look first, what they click in vain, every conclusion they state and how they get to a letter. Their judgement is recorded in their own words. The material for this session is written in Phase 6.

## Results so far

Three sketched ideas were judged on 24 December 2026 by two critics with separate roles and a reader without prior knowledge, all of them language-model agents. Both critics recommended the rows by person independently and rejected the field of letters as a frame. Their objections and the answers to them stand in [design.md](design.md).
