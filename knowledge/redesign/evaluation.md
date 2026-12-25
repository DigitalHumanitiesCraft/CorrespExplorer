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
updated: 2026-12-25
authors: [Christopher Pollin]
related: [research-questions, specification, data, design, architecture, plan]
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
- Four tasks use other holdings. The letters to Goethe have no topics, Rollett is dated almost only to the month, Gauß and Bessel is an exchange of two persons, and Brentano has 594 letters without a GeoNames number. A holding without any coordinates is missing, because the only one at hand when the tasks were written has an unsettled licence. `explorer_check.py` opens such holdings from the files of correspSearch.
- In nine tasks a part of the right answer is that the data cannot tell.
- The question never hints that an answer may be impossible.

### Conditions of a run

A fresh agent receives only the questions and the browser. It has no source code, data, documentation or address bar. The window is 1280 by 800 pixels, and a control without a visible label is reported as such. Every step is logged. The full instruction stands in `verification/evaluation/tester-brief.md`.

Nine testers solve five tasks each, so that every task is solved by three testers. The three who share a set receive it in different orders, because a tester learns the tool while working. Holdings other than the Schuchardt archive open from a file list. In the public version this first shows a dialog about adding data, whose click counts as a step.

A separate scorer sees question, solution and answer without the version. Recorded are the answer (correct, partly correct, wrong), any wrong conclusion of the kind named in the task, abandonment and the number of steps. Abandoned runs stay in the denominator.

### Result of the public version

The runs, verdicts and measurements stand in `verification/evaluation/results/`.

- 44 of 45 answers are correct and one is partly correct. No tester drew a wrong conclusion and none gave up.
- The scorer first rated two more answers to the Portuguese topic as partly correct, because the solution demanded the number for the 1890s alone, which the question does not ask for. The solution now accepts the sum from 1890 as well. The correction was made before the criteria and before anything was built, and it raises the result of the public version.
- The medians of the fifteen tasks add up to 171 steps. The comparison of two periods for one topic costs 34, the other tasks between 4 and 19.
- Three readers who saw only a picture of the overview recognised the holding, the years and the languages. None could say who wrote and who received, and all three only guessed the dates of the largest exchange from a tiny figure. All three expected the coloured languages to be less prominent than the persons.
- The overview appears after 9.9 seconds under the conditions below. Choosing a person in it takes 0.28 seconds and opening the list of letters 0.72 seconds with the processor slowed four times.

Correctness is therefore close to its ceiling. The tasks can show that the new version loses nothing, while the gain has to appear in steps, in the first look and in time.

### Pass criteria

Fixed on 24 December 2026, before the first line of the new application. The new version passes when all of them hold.

1. Correctness. At least 44 of 45 answers are correct, none is wrong, none is abandoned, and no answer contains a wrong conclusion.
2. Steps. The medians of the fifteen tasks add up to at most 114, two thirds of the public version. No task needs more than two steps above its present median, and the task on the Portuguese topic needs at most 12.
3. Unknown tasks. Six further tasks were written by an agent that reported neither their subject nor their answers to the builders. Their checksums stand in `verification/evaluation/results/holdout.sha256`, and the files join the repository after the final run. Three fresh testers per version solve all six. The new version has at least as many correct answers, no more wrong conclusions on any task and fewer steps in sum.
4. First look. Three fresh readers see one picture of the first screen and answer the five questions put to the public version. All three name the central person, the meaning of a mark, who wrote and who received, and beginning, longest pause and end of the largest exchange within two years. All three name a click that leads to a letter.
5. Loading. The first screen with all letters appears in less than 4.9 seconds, half of the public version, under the same conditions.
6. Response. Choosing a person shows figure and list within 0.28 seconds with the processor slowed four times. Scrolling and dragging keep at least 50 frames per second without slowing.
7. Both languages. Each task is solved by at least one tester in English with a correct answer.

The order of the tasks and the instruction to the testers stay the same. The same scorer instruction is used, and the scorer does not learn the version. If a criterion fails, the report says so and names the cause. The criteria are not adapted afterwards.

The testers, readers and scorers are language-model agents. Passing shows that the interface can be understood and operated by them, and nothing about its value for research.

### Comparison with the published start page

Added on 24 December 2026 after the first slice. The seven criteria above ask whether tasks are solved, a figure is understood and pages are fast. None asks whether the new start page is better than the old one, and the slice was shown to the operator without that question being answered. The criteria stay as they were fixed, and this condition is added to them. It can only make passing harder.

- Fresh viewers see the pictures of the published page and of the drafts in the same size and with the same holding, under neutral names and in changing order. They are not told which is which or that one is new.
- Each says which one they would want to work with and why, what they learn from each at first sight, and what is weak in each. They judge before they read any task.
- A draft goes to the operator only when most viewers prefer it to the published page. The operator sees both beside each other, with what became worse.
- The viewers are language-model agents. Their preference sorts out weak drafts and does not stand for the judgement of the operator or of researchers.

Result of 24 December 2026. Five viewers in different roles saw the published page and three drafts with the letters of Schuchardt, Goethe and Brentano. All five ranked draft A first in sum, before the published page. Four of five also preferred drafts B and C to the published page. For Brentano all five ranked draft B first, because its colours show the places of writing where languages are missing. The rankings stand in `verification/evaluation/results/start-page-comparison-2026-12-24.json`, the pictures in `research-artefacts/redesign-2026-12/start-page-drafts/`. The comparison judges pictures and says nothing about use.

Result of 25 December 2026. Two further viewers compared the built page for Schuchardt with the published overview, each in another order. Both preferred the built page, and both would miss the menu, the handles for the years and the longer lists of the published one ([design.md](design.md#what-viewers-said), `verification/evaluation/results/start-page-comparison-2026-12-25.json`). A third saw only the entry page and named its purpose, the meaning of a form and of its thickness, and was unsure about the pale forms and the height.

Second result of 25 December 2026, on state 5b063ca. The page had become denser, so five fresh viewers in different roles compared it with the published page for Schuchardt, Goethe and Brentano, in changing order. All five preferred the built page, for every holding and clearly in sum, because it shows who wrote and who received, joins language, place and time, and names its gaps. All five also found the published page calmer and faster to understand. Their common objections were the colours of the places, the order of persons and places, unexplained words in the rows, the missing Leipzig, names that are cut off, and that nothing says when colour changes its meaning between two holdings. All but the last were repaired or not named again. The change of meaning was named in every later round (`verification/evaluation/results/start-page-comparison-2026-12-25-b.json`).

Third result of 25 December 2026, on state 1b51557. Five other viewers answered the same questions. All five again preferred the built page for every holding and clearly in sum, and none named the repaired faults. All five again found the published page calmer and faster to understand. What remains weak is the amount shown at once, the small rows in many colours, the two boxes and the column of letters without a year (`verification/evaluation/results/start-page-comparison-2026-12-25-c.json`).

Fourth result of 25 December 2026, on state 91b67af, the calmer page. Five other viewers all preferred the built page for every holding and in sum, four of them for Schuchardt clearly and one narrowly. All five found the built page more beautiful and the published one calmer, and four understood the published one faster. Asked where they would click, all five pointed at the right place and hesitated, because values have no line while other links have one. They read the entry page rightly and all guessed that a lower form has more letters, which was not always so (`verification/evaluation/results/start-page-comparison-2026-12-25-d.json`).

Three more viewers saw the page after the first repairs. They preferred it for every holding too, found the published one calmer, and two of three understood the published one faster. Two of the repairs had no effect and were taken back, arrows before "erhielt" and "schrieb" and the words "übrige je Zeile" (`verification/evaluation/results/start-page-comparison-2026-12-25-e.json`). In calm the page has therefore not come closer to the published one. Two of the eight viewers understood it faster, against none of the ten before. How researchers judge this is open.

### Conditions for the later requirements

Added on 24 December 2026 after a review found that no criterion covers them. They stand beside the seven criteria and replace none. Criterion 4 keeps its place, because the start view shows the rows of the largest persons.

- FR-01. Fresh readers name period, main places, main correspondents and, where recorded, languages from the picture of the start view.
- FR-06. For each holding in the table of specification.md the start view has no empty part, and the numbers shown add up to its letters.
- FR-09. Enlarging and closing every part gives exactly the page from before, by button, Escape and the back button, checked by script on all these holdings.
- FR-10 and FR-11. From every state one click leads to the entry page. A tester without help opens an edition named by a person, one named by its title, and a file of their own.

### The first slice, an interim check

This is no final result. One tester solved each of the eleven tasks the slice covers, tasks t02, t04, t08, t09 and t12 in both languages, t01, t03 and t06 in German only and t05, t07 and t11 in English only, and the main session, which knows the solutions, compared the answers. All were correct and none contained a wrong conclusion. Ten of eleven tasks took at most as many steps as the present median, in the last run of each language. Finding the letters of four persons in four years took 15 steps in German and 9 in English against 19, the Portuguese topic 8 and 6 against 34. Tasks t10, t13, t14 and t15 need parts of Phase 5. The readers of the first look saw the explanatory sentences that the operator then rejected, so criterion 4 has to be tested again without them.

The first screen appears within the limit for loading, and scrolling and dragging keep the full frame rate. The response to choosing a person depends on what else the machine does. Measured alternately under the same load, the new version answered in less than a third of the time of the public one. The files with `slice` in their name in `verification/evaluation/results/` hold the numbers.

## Traps from earlier versions

Each of these faults once reached the interface or the public page. The new version gets a test for each before it is released. In `verification/app/` tests are still missing for the 79 joined names, the date inside another date, the topic with two labels and the mention before a birth.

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

The review of 24 December 2026 measured just over nine seconds until the overview of the public page appeared, with 4 Mbit/s and the processor slowed four times. Latency, cache, window and end point were not recorded. Phase 3 therefore measured the public version again under conditions written down in advance: Chromium through the DevTools protocol, 500,000 bytes per second in both directions with a stated latency, processor rate 4, empty cache, compressed transfer, median of at least five runs, ending at the first frame that shows the figure with all letters. The new version is measured on the same machine in the same way and has to need less than half the time.

The bundled data file of the public version takes about three seconds of transfer alone at this speed, so the new one loads a smaller one ([architecture.md](architecture.md)). Loading, response and frame rate were measured for the slice of 24 December 2026. The page built since then has not been measured, and this belongs to Phase 6.

## Browsers, devices, assistive technology

Both languages are tested with mouse and keyboard at 1280 by 800, 1440 by 900 and 1920 by 1080 pixels and at 390 by 844 pixels. Contrast, visible focus, 200 percent zoom and accessible names are checked in every view. A running screen reader with speech, physical phones and Safari have never been tested in this project and are reported as open unless that changes.

## Session with researchers

Two or three researchers work first on a question of their own and then on three tasks of the set. An observer notes where they look first, what they click in vain, every conclusion they state and how they get to a letter. Their judgement is recorded in their own words. The task sheets in German and English and the guide with solutions and observation sheet stand in `research-artefacts/redesign-2026-12/research-session/`. No session has taken place.

## Interim checks of the built pages

### The whole explorer

On 25 December 2026 three fresh testers solved the fifteen tasks once on state 42d7c93, ten in German and five in English, and a separate scorer judged the answers without knowing the version. 13 answers are correct, two are partly correct, and none contains a wrong conclusion. The runs took 196 steps in sum, more than the 171 of the public version and far from the limit of 114, so criterion 2 fails on this state.

Four tasks need more than two steps above their present median, and the logs show why.

- Leo Spitzer's first mention took 40 steps. The search offered mentions only for persons who wrote no letters, so the tester found them by chance in a single letter.
- The longest pause between Gauß and Bessel took 29 steps. The public version names the longest pause and the new one had dropped it.
- The four correspondents in four years took 22 steps. Choosing a hit of the search discarded the years without notice, which a second tester met as well.
- The week around the letter to Cuervo took 15 steps, because a letter offered no way to the letters of the same days.

The answer on the Portuguese topic is only partly correct because the page did not say how many letters have no topic. That is a fault of the page. The other partly correct answer leaves out the third most frequent correspondent on Georgian, which the question does not ask for.

The results stand in `verification/evaluation/results/tasks-app-42d7c93.json`.

After the faults were repaired, three other fresh testers solved the tasks on state c537bbe the same day, ten in English and five in German. 14 answers are correct, one is partly correct, and none contains a wrong conclusion. The runs took 104 steps in sum, and no task needs more than two steps above its present median. The task on the Portuguese topic took 13 steps against its limit of 12. The partly correct answer sets the beginning of the mentions of Leo Spitzer at 1912, although the data do not say when it was (`verification/evaluation/results/tasks-app-c537bbe.json`).

Each task was solved by one tester per round, so both sums are single runs and no medians. The testers of the second round were told to do one action at a time, those of the first bundled some. Since the builders now know these tasks, the six unknown tasks weigh more in the final judgement.

### What looks clickable without lines

On 25 December 2026 three fresh language-model agents, as historian, student with a phone and interaction designer, saw four pictures of the page after the lines under values had been taken away, Brentano and a chosen person of the Schuchardt archive on the desktop and the Schuchardt archive on the phone. All three were sure of the underlined links. Names of persons, topics and the words of the key they would "probably" try on the desktop and less so on the phone. The numbers in the rows and the large numbers beside the figure they would not have tried. All three read the first letter of the list rightly as written by Spitzer in Leipzig to Schuchardt, and all three took "447 von 11.576" rightly. The numbers in rows lead to one side of an exchange, which a click on the name and the numbers beside the figure reach as well. What was changed because of the answers stands in [design.md](design.md#what-viewers-said), and two further viewers saw the corrected page the same day. Both found the way back to all letters and read the light grey rightly. On the desktop names were still only a "might try", legend and numbers were not tried at all. The judgements of the first three stand in `verification/evaluation/results/clickable-2026-12-25.json`, those of the two later viewers were not saved.

### Whether the ways are read

On 25 December 2026 one fresh language-model agent, as literary scholar, saw three pictures of the letters of Frank Wedekind, the enlarged map, the way from München to Berlin and the letters from Paris. It read the curves as letters between two places, width as number and colour as place of writing, and named Berlin as the main destination of München. The direction it inferred from the width with moderate to low certainty, and the meaning of the rings was a guess. For Paris it missed the names of the destinations, which were added afterwards. Another agent, as historian, answered six questions with the help and missed the words on collecting, the file formats and the handles, which were added too. Both are single runs without a comparison, and their answers are recorded only here.

### The gathered lines on missing details

On 25 December 2026 four fresh language-model agents, as historian, interaction designer, librarian and student, compared pictures of three holdings before and after two changes, the words "von" and "an" above the rows and one line for all that is missing. The order changed, and nobody told them which was which. All four preferred the earlier page for the two holdings with both directions and gave the words above the rows as the reason. Three preferred the changed page for Goethe, where a single column reads "an Goethe". All four found the gathered line calmer. What followed stands in [design.md](design.md#what-viewers-said-of-the-page-of-25-december-2026). The corrected page was not shown to further viewers for this question.

### What the checks with viewers taught

- A page can solve all tasks and still convince less than the one before it. The comparison with the published page therefore comes before the operator sees anything.
- A repair counts only after other viewers have seen it. Of the repairs made on 25 December 2026, arrows at the columns and a longer word for the grey changed nothing and were taken back.
- What viewers guess about a figure is a requirement. They read the height on the entry page as a rank, and it was easier to make this true than to prevent it.
- Smaller changes to colours, lines and words did not make the page calmer in the eyes of the viewers. This suggests that only fewer parts would.

## Results so far

Three sketched ideas were judged on 24 December 2026 by two critics with separate roles and a reader without prior knowledge, all of them language-model agents. Both critics recommended the rows by person independently and rejected the field of letters as a frame. Their objections and the answers to them stand in [design.md](design.md).
