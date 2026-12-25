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
updated: 2026-12-25
authors: [Christopher Pollin]
related: [plan]
---

# Journal of the redesign

## Open

Waiting for the operator:

- The changes to the global instructions, the interface skill and the interface rules in the vault. Another session passed on a yes, which this session does not treat as given until it is confirmed here.
- The consent to the deletions listed in `research-artefacts/redesign-2026-12/loss-list.md`. No old knowledge document is deleted until it is given.
- Whether small built letters may be used in tests, although the project rule forbids them. Until a decision only real files are used.
- The rule that equal letters in different files are named and never merged. A session decided it, and nobody confirmed it.
- Whether the page on five letters in two Schönbach editions stays.
- The stories in specification.md, which need researchers, and the published stories proposed there for dropping, of which the operator had accepted or commissioned US-01 to US-39, US-41, US-49 and the direction of the search for published letters.
- Whether the copies of the CMIF files that a browser cannot read may be published with the application. The operator allowed them for local use ("Ja, lokal aufnehmen"), and `docs/app/data/editions/` stays out of Git until the release (data.md, Holdings listed by correspSearch).

Known weaknesses of the built pages:

- The start view shows more than the published one and is less calm, which all eighteen viewers of the last comparisons said. Sixteen of them also understood the published one faster. The calmer page has not changed this.
- "erhielt" and "schrieb" in the rows mean the person of the row, "von" and "an" beside the figure the central person. Viewers read the rows rightly at once and have to infer that they mean the central person. The opposite wording was tried and was worse.
- Colour means language in one holding and place of writing in another, and only the word before the key says so.
- Names, numbers in the rows and words of the key lead to letters. Viewers point at the right one and hesitate, because they have no line until the pointer is on their row or key. The large numbers beside the figure are not taken for links.
- The direction of a way is read from its width with little certainty.
- In a holding with ways between hundreds of places, such as Lavater, single ways can only be followed after a choice.
- Where most letters have no year, as in "Leibniz 1889", the rows of persons are nearly empty although their numbers are large.
- The large list has 76 text elements, and the open help beside the page more, both above the limit of 70.
- A row of the page does not say whether the place of a letter comes from a number or from its name. Only the panel of sources gives their number.
- With few located letters the map takes much space for little (Munch).
- "ohne Koordinaten" remains after a choice where it is not joined with regions, and viewers did not understand it. "ohne genauen Ort" beside "ohne Ort" is not explained on the page.
- One letter in the edition of Goethe is dated 1972 to 1792. It counts as a letter without a definite year.
- Whether a letter whose place name contradicts its number is marked for the reader (data.md, Coordinates).
- For unnamed persons the independent count in `explorer_check.py` repeats the rule of the application.
- `fromOldAddress` in `docs/app/js/old-links.js` translates the old addresses, but no page calls it until the release.

Found on the published page, not repaired: with the letters to Goethe the small map writes "Jena" beside the large circle of Weimar, the language code "vls" appears without a name, and Leipzig is missing from the map without being named.

Not yet asked of the sources:

- Whether the edition converted Julian dates in letters from Russia.
- In which exchanges the gaps are so large that a comparison misleads.
- How the CMIF file of the archive relates to the surviving papers. The correspondence of Theodor Linschmann is missing.
- What a researcher should see when a letter stands in several editions.
- Whether the ways between places, now built, answer a question of researchers.
- The final criteria on steps and on unknown tasks, and loading, response and frame rate of the built page, are checked in Phase 6.

Open in the new application itself:

- Persons who are only mentioned in letters on a topic are not listed (US-62).
- Some editions mark every value of every letter as inferred, so brackets stand everywhere in their lists.

Candidates for removal, not removed:

- "Results so far" in evaluation.md, because design.md says the same in "Why this idea".
- Phases 1 to 3 in plan.md, because they are done and the journal records them.
- "Guiding idea" to "The first slice" in design.md, once the operator has judged the built pages.

Not read: the chapter "Chronologies of the Republic of Letters" in Hotson and Wallnig (2019), which probably uses rows on a shared time axis.

## Entries

### 2026-12-25 Missing details gathered, words above the rows tried and taken back

- Trigger: the operator's answer "Ja, beides" to the proposal to use "von" and "an" above the rows and to gather the small lines of remainders, and then to begin Phase 6.
- Found: all four viewers read "von" and "an" beside a name the wrong way round at first, and all found the gathered line calmer. In the holding "Alexander v. Humboldt und die USA" more than a quarter of the letters lay outside the map, among them Washington, which has a colour of its own.
- Decided: "erhielt" and "schrieb" stay. Two lines, one with the largest gaps and one for what no letter has. The second map appears also where a tenth of the letters come from beyond Europe.
- Rejected: naming each gap from one percent of the letters on, because nine items stood in one line.
- Changed: `docs/app/js/explorer.js`, `explorer-rows.js`, `explorer-figure.js`, `explorer-draw.js`, `text-explorer.js`, `docs/app/css/explorer.css`, `verification/app/`, design.md, evaluation.md, specification.md.
- Evidence: `check_missing_line` in `explorer_check.py` compares the lines with the panel in every test holding, and the new rules have planted faults in the mutation run.

### 2026-12-25 Lasting findings moved into the responsible documents

- Trigger: the operator's sentence "sorge dafür das alle sessiosn sauber alles fertig machen, alel skruatiern udn dann auch destillieren", passed on by the coordinating session.
- Found: several statements described the plan of 24 December or the published application as the present state, among them the table of reused modules, the exception for topics and three functions called "not built" that are built. Counts of persons and undated letters were a few below the entry data. Three letters of Otto Nicolai dated `--02-03` and alike, without words in the source, showed a German sentence in the English page.
- Corrected: these statements and numbers. A letter with a day but no year is written in the language of the page, and a saved CMIF file keeps the value of the source instead of the German sentence.
- Changed: all documents of this folder except research-questions.md, `docs/js/utils.js`, `docs/js/cmif-parser.js`, and in `docs/app/js/` the words, the languages and the CMIF writer.
- Evidence: an independent language-model agent read the documents against the code and named fifteen points, each checked in the files before it was corrected. Persons, mentions and one-sided files were counted again from the entry data and the fetched files. A new test and a planted fault cover the date without a year.
- Still open: how the page built since 24 December loads and responds was never measured.

### 2026-12-25 The calmer page compared and repaired

- Trigger: the operator's sentence "ja, beginn die Kurationsrunde mit den Verweisen und Journalen / fixe das alles", passed on by the coordinating session as an order for the old journal, the broken links and the weak points of the start page.
- Done: the older entries of `knowledge/journal.md` stand word for word in `knowledge/journal-archive.md` and with one line each in the journal, and no link in `knowledge/*.md` leads nowhere any more.
- Found: five viewers preferred the calmer page for every holding, found the published one calmer, and four understood it faster ([evaluation.md](evaluation.md#comparison-with-the-published-start-page)). All guessed that a lower form on the entry page has more letters. That was true for most pairs of named forms and wrong for 23 of 325.
- Decided: named forms stand in the order of their letters, with a tolerance of one line of text. A strict order cost three names, among them Leibniz with the number of letters without a year. The forms became flatter for it.
- Decided: one grey for all values without a colour of their own, and lines under the values of a row or key while the pointer is on it.
- Rejected: arrows before "erhielt" and "schrieb" and the words "übrige je Zeile", because three further viewers did not understand them better. Leaving the grey of the rows without words, because it would then be read as the remaining languages of the large figure.
- Corrected: the browser tests of the published application had not been run after the change of the addresses that name nobody, and one test still expected an address of VIAF without a number as the key of a person. The test and data.md now state the new rule. `collected_check.py` called a function by its former name.
- Changed: `docs/app/js/entry-layout.js`, `docs/app/js/entry-stage.js`, `docs/app/js/explorer-draw.js`, `docs/app/js/explorer-rows.js`, `docs/app/css/explorer.css`, the help, tests, design.md, evaluation.md, `knowledge/data.md`, `knowledge/uncertainty-specification.md`.
- Evidence: `entry.test.mjs` compares all pairs of named forms, the part `colours` of `explorer_check.py` reads the lines at rest and under the pointer, and both have a deliberate error in the mutation run.

### 2026-12-25 The gaps against the published version closed

- Trigger: the operator's order "Lücken zuerst schließen", given before Phase 6.
- Built: the letters between any two persons, the share of a topic with each person, several files and several editions as one holding, one line for what a holding does not record, the numbers of everything missing in the panel of sources, and what of a letter the edition inferred.
- Found: only 21 of the 512 fetched files record mentions, and all of them leave them out for a part of their letters (a first count gave 20). The import kept the origin of an inferred place and date, but not of a person. "anonym" and "Anonymus" counted as the name of a person, so all anonymous letters of an edition belonged to one writer. An empty box below the map took the clicks meant for the choices above it.
- Found: 38 editions give persons without a record the address `correspSearch.net/unknown`, and both the import and the counting script took it for one person. In the letters of Mathilde Franziska Anneke six people were one, in the edition of Wieland dozens. The published application has the same error until the release. The script for the entry data had stopped working when places by name were added.
- Decided: a part without data disappears and one line names it, which settles FR-03 against FR-06. The line is a link to the numbers, and the map of the earth names two places instead of three, because the start view stood at the density limit.
- Corrected: letters that mention only their own writer were counted as letters without mentions. The independent count of the check found it. An independent reviewer read the difference and found 22 faults, the worst of them a stop of the page when a person was chosen beside a central person, which no check had tried. A fresh viewer read the bars of a partner in the wrong direction, because they stood opposite to the figure above, and read "Sicheres Jahr 304" as the number of dated letters. All of this is corrected, and the checks now choose a person in every test holding.
- Rejected: licences of several own files in a saved CMIF file. They are named in the panel, and the saved file states one only where all share it.
- Changed: `docs/app/`, `docs/js/cmif-parser.js`, `docs/js/utils.js`, `preprocessing/build_entry.py`, `preprocessing/count_cmif_directory.py`, `verification/app/`, specification.md, data.md, architecture.md, design.md.
- Evidence: parts `pairs`, `shares`, `joined` and `gaps` of `explorer_check.py`, each compared with a count of its own in the files, and their deliberate errors in the mutation run.

### 2026-12-25 Epics and stories put in order

- Trigger: the operator's words, passed on by another session, "haben wir in allen projekten schoal r centred design epics und user stories? ich will dass das in jedem specification.md abgebildet ist. lass usn das mal sauber durchgehen überall".
- Found: the draft named epics in its heading and had none, and its numbers US-01 to US-08 meant other stories than in the published specification, whose numbers stand in tests, code and journal. Checking each story in the running page and in the code showed points at which the new application is behind the published one, listed under Open. architecture.md said that old place views lead to rows by place, and the code leads them to the map.
- Decided: epics after the research situations, numbers from US-56 on, an editor as a persona marked as assumption, and one table with the fate of every published story instead of a repair of the old document.
- Corrected: an independent reviewer found that several stories were called met although the page meets them only in part, that goals of the old stories were lost in the table without being named, and that reception had no epic. All of it is worked in.
- Changed: specification.md, research-questions.md, architecture.md.
- Evidence: `docs/app/` read in the browser with a topic, a person, mentions from a year on and an open letter of the Schuchardt archive.

### 2026-12-25 Ways of the letters, phone, help

- Trigger: the remaining parts of Phase 5.
- Found: 67 of 232 copies name a place of receipt on at least half of their letters, 118 on any. A number beside a destination that sums the drawn ways is too small, because letters written at a place without a point arrive there too, so arrivals are counted from the letters. The mutation run did not include the tests of the old addresses, so an error in them would have passed.
- Decided: curves that narrow towards the place of receipt instead of arrows, ways in the overview only where most letters have one, the help as a panel with the signs as pictures instead of a page.
- Rejected: one strength for all ways (dark patch with Lavater), two separate links for letters without and with an unlocated place of receipt beside other parts (two lines of links, density limit).
- Corrected: a link with an unknown value now says so. On the phone search hint, dates and last row were cut.
- Changed: `docs/app/`, `verification/app/`, design.md, specification.md, architecture.md, data.md, evaluation.md, plan.md.
- Evidence: part `ways` of `explorer_check.py` compares every pair of places with a count of its own in the files of Weber and of Sauer and Seuffert, part `help` of `collected_check.py`, both mutation runs, `check_edition_copies.py` without a difference, density of the views with ways within the limit of 70.

### 2026-12-25 A calmer page with one colour for each language

- Trigger: six points of the operator with fixed colours and fewer lines, passed on by another session (design.md, Rückmeldungen).
- Found: import counted `la` and `lat`, `de` and `deu`, `fr` and `fra` as different languages. In a list "Spitzer, Leo → Schuchardt, Leipzig" read as if Schuchardt were in Leipzig. The states after a choice had never been measured for density, and the choice of a language was over the limit before this step too.
- Decided: six fixed colours and two spare ones for languages, two colours for each small row, numbers below the figure instead of a column and boxes. Beside a list stand fewer persons, so that the choice stays within the limit.
- Rejected: a column of its own for the place in the small list, because it added one text to every row and broke the density limit.
- Changed: `docs/app/`, `docs/js/language-codes.js`, `docs/js/cmif-parser.js`, `docs/js/correspsearch-api.js`, `verification/app/`, design.md, data.md, evaluation.md.
- Evidence: `explorer_check.py` with three more holdings and the part `colours`, `mutations.mjs`, the tests of the published application, density of the start views and of two choices within the limit of 70.

### 2026-12-25 The tasks solved, the page compared again, places found by their name

- Trigger: the operator's consent to build on ("Ja, weiterbauen").
- Built: the course of topics over time, several persons, topics and places at once, handles and fields for the years, a list that can be sorted, collecting and export, the longest pause and the days around a letter, the sources over the letters.
- Found: the fifteen tasks took 196 steps in the first round and 104 in the second, against 171 on the published page. No answer drew a wrong conclusion. One is partly correct in the second round.
- Found: five of five viewers preferred the page to the published one, and all five found the published one calmer. Persons bore the name that mentions use most and not the one of their letters ("Schiller, Johann Christoph Friedrich" for "Schiller, Friedrich"). The halo of the names on the map never worked, because buttons do not inherit a shadow.
- Decided: a pause counts only between letters dated to the day with no less exactly dated letter possibly between them. A place without a number is found by its name where 99 percent of all other records mean one town by it.
- Rejected: taking the names of places from GeoNames alone, because its list has "Genua" for Geneva.
- Changed: `docs/app/`, `docs/js/utils.js`, `preprocessing/build_place_table.py`, `preprocessing/count_cmif_directory.py`, design.md, architecture.md, data.md, evaluation.md.
- Evidence: `verification/evaluation/results/`, `verification/app/`. No copy of an edition differs from the independent count.

### 2026-12-25 Entry and page of a holding built into one application

- Trigger: the operator's requirements of 24 December 2026 for one page, enlargeable parts, a small header and footer, and an entry with all editions.
- Found: import, entry and counting script gave some letters different years. In the letters of "unknown" places the single letter still showed the word as a place. The archive was the only holding that did not take its coordinates from the new table.
- Decided: one rule for the year of a letter. A span whose end lies before its beginning has no year. Colour by language or place only where at least half of the letters have one. Steps between letters are no steps of the history.
- Rejected: naming every region below the small map, because fourteen names for 22 letters broke the density limit.
- Changed: `docs/app/`, `docs/js/utils.js`, `preprocessing/build_entry.py`, `preprocessing/count_cmif_directory.py`, all documents of this core except project.md and research-questions.md. The files of the first slice are removed.
- Evidence: `check_edition_copies.py` finds no copy whose letters, years or places differ from the independent count. `entry_check.py`, `explorer_check.py` and the module tests pass, and `mutations.mjs` finds every planted fault. The browser tests of the published application pass. Two blind viewers preferred the new page (evaluation.md).

### 2026-12-24 Places of all listed editions have coordinates

- Trigger: the operator's consent to the download of the GeoNames export ("Ja, herunterladen").
- Found: the share of letters on the map rises from 49 to 85 percent. GeoNames had joined the number of Wittenberg with another. Countries had a point in the published application. Some files give a number that contradicts the name.
- Decided: countries and regions get no point, a canton written for its town gets the town, wrong numbers of a source are listed and not corrected.
- Changed: `preprocessing/build_place_table.py`, `docs/app/js/places.js`, `docs/app/js/copies.js`, the table `docs/app/data/places.json`, data.md, architecture.md.
- Evidence: `verification/app/check_edition_copies.py` compares places of dispatch and receipt on the map with the independent count in all 227 copies. No copy differs, and 107 differ when the places of receipt are left out on purpose. `verification/app/places.test.mjs` uses real letters of the archive.

### 2026-12-24 Knowledge base checked against all listed holdings, reviewed and corrected

- Trigger: the operator's call to curate.
- Found by the main session, against the project: the place of receipt stands on a third of all records in 266 files, while three documents said that it is missing almost everywhere. The figures of the archive can be recounted from the source. One VIAF number stands for two persons. Fifteen files have no central person. At least 5,490 letters stand in several files.
- Found by an independent reviewer with fresh context, a language-model agent: a check of the copies that could not fail on a wrong number, a mutation that did not test the rule it named, tests claimed and missing, module tests absent from the automatic run, contradictions between documents, judgements of agents without that label. Each finding was checked in the files. The one on criterion 4 was taken over in part, because the start view of draft A still shows the largest exchange.
- Corrected: data.md, research-questions.md, specification.md (FR-12, D-04), project.md, architecture.md, evaluation.md (conditions for the later requirements), plan.md, design.md. The counting script now gives the same file in every run, which it did not when two persons had equal numbers.
- Marked as doubted: the visual rules on red and on languages without permanent colours.
- Decided: draft 2 is the basis of the entry page.
- Not changed: the seven pass criteria, and everything the operator said.
- Evidence: `preprocessing/count_cmif_directory.py`, `verification/evaluation/holding_figures.py`, `verification/app/`. Kinds of curation: against the project, and review. Of grounding only this was done: the addresses of the four sources in design.md answer, and title, volume and pages of two of them agree. Whether the cited works support the statements was not checked again.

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
