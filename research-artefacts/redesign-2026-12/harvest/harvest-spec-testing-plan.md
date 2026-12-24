# Harvest of specification, testing and plan

Read on 24 December 2026 at commit `d70b699` in the redesign working folder.

Sources and short names used below:

- spec: `knowledge/specification.md`
- testing: `knowledge/testing.md`
- plan: `knowledge/plan.md`
- tests-map: `knowledge/context-maps/tests.md`
- review: `research-artefacts/review-2026-12-24/README.md`
- task_set: `verification/task_set.py`
- research_tasks: `verification/benchmark/research_tasks.py`

A source is given as document and section heading or story number. Figures marked "recounted" were recomputed today from `docs/data/hsa-letters.json` with `check_numbers.py` beside this file, which imports the counting rules of task_set. "HSA" is the Hugo Schuchardt Archiv dataset. "Owner" is the operator of the project.

## 1. Durable user stories and requirements

Status key, after spec, Epics und User Stories:

- owner: adopted or decided by the owner in the course of development (US-01 to US-39)
- commissioned: ordered by the owner (US-49)
- proposal: written by an agent, not adopted, even where it is built (US-40 to US-48, US-50 to US-55, the search for published letters)

No story has been validated with researchers. Spec says all are derived from development practice. The question groups below are my arrangement, following the six research situations.

### What does the holding contain about a person?

- Find a person by name and see their letters, sent and received counted separately, sortable by number of letters, name and mentions by others (spec, US-09, owner).
- The same search also finds persons who are only mentioned, and says so. Selecting one selects the letters that name them (spec, US-09, owner story, criterion built 22 December 2026).
- Filter by one person, and by a second person to get the letters between the two (spec, US-10, owner).
- See for one person on one time axis when they wrote, when they were written to and when others named them. Missing directions, inexact dates and the limits of mentions stand as a sentence without interpretation (spec, US-49, commissioned).
- Select, search and export the letters that name a person like that person's own letters. Own letters and mentions can be chosen separately and together. A sentence says how many letters of the holding record mentions at all (spec, US-51, proposal, "together" is only half built).
- See a person with their correspondents and the persons named in those letters, to find third parties who neither write nor receive (spec, US-42, proposal).
- Go from a person to their search in correspSearch (spec, US-23, owner).
- Fetch biographical data from Wikidata only on an explicit action (spec, US-29, owner), and see an approximate age at the time of a letter where the birth year is known (spec, US-30, owner).

### With whom does an exchange begin, intensify, pause and end?

- See who corresponded with whom. An exchange joins two persons who wrote to each other, its strength follows the number of letters in both directions (spec, US-11, owner).
- See the letters per year, stacked by language, with undated letters and spans over several years counted beside the axis, and a table as text alternative (spec, US-05, owner).
- Restrict everything to a period, with all views following (spec, US-15, owner).
- See each letter's place in its exchange, its first letter and gaps of two years or more (spec, US-31, owner).
- Compare two persons, periods or places by letters, period, places, topics, languages, overlaps and shared letters. Mentions do not count as shared correspondents (spec, US-37, owner).
- Compare two exchanges of one person in a common year by direction and open the letters of each side. A letter with several parties can belong to both rows and counts once in each. A letter with both directions documented gets a category of its own (spec, US-37 im HSA-Briefwechselvergleich and Vergleich zweier Briefwechsel im Arbeitsbereich Personen).
- See many exchanges as rows on one time axis, both directions apart, sortable by beginning, size and longest pause. A direction the holding does not contain looks different from a year without letters (spec, US-52, proposal, not built).

### In which surroundings does a letter stand?

- See all metadata of a letter with authority links (spec, US-13, owner) and go to the edition for the text (spec, US-14, owner).
- Step from an open letter to the previous and next letter of the same two persons, with date and direction. A filter hides no neighbour (spec, US-50, proposal).
- See which letters went to or came from others within a few days, day-dated letters only, with the period stated (spec, US-53, proposal, not built).
- Read letters in chronological order, oldest first, undated last, grouped by year (spec, US-28, owner). The switch between three chronicle layouts (US-32, owner) is a feature of the old interface.
- See activity per day in a calendar and open the letters of a day. The busiest day is computed from day-dated letters only (spec, US-34, owner).

### Which topics arise when, and with whom?

- Search all topics with their number of letters (spec, US-24, owner).
- See for one topic who wrote about it, when, and which topics share letters with it (spec, US-25, owner).
- Filter every view by a topic (spec, US-26, owner). US-17, the same filter in a sidebar, is a candidate for deletion.
- See when topics emerge, each on a common time axis, ordered by size or peak, with languages as topics kept apart from other topics (spec, US-44, proposal).
- See for a chosen topic and each person three numbers: letters with the topic, all letters, letters with any topic recorded. A small exchange with a high share stays recognizable as small (spec, US-54, proposal).

### From where and to where were letters sent, and when?

- See sending places on a map, or receiving places where the holding records them. The first frame fits the holding, one remote place does not shrink it, and the map says how many letters it omits and why (spec, US-06, owner).
- Open a place with its number of letters and its five most frequent senders (spec, US-07, owner).
- List the places without coordinates (spec, US-08, owner).
- Read each place's letters over the years on a common axis. Letters without a year stand as a number at their place, letters without a known place beside the heading (spec, US-41, commissioned in its version of 24 December 2026).

### What is missing or uncertain?

- On loading a dataset, see its size, period, source, publisher, licence and three neutral shares: letters with date, persons identified, places georeferenced. No traffic-light colours (spec, US-04 and US-27, owner).
- See what the edition inferred and what stands on the letter. Inferred values in square brackets, postmark, address and shelfmark named and never treated as a sending place, all recipients counted. One filter per feature that occurs (spec, US-39, owner).
- See which kinds of information a holding contains and in how many letters, before opening a view (spec, US-40, proposal, no longer served since the start page was removed). Show no figure the holding cannot fill (spec, US-46, proposal, no longer served).
- For each of date, place, person and language: how many letters have it, how many have an identifier, how many only a name, and where it is missing. Each number states its base and leads to its letters (plan, Datenlage und Vergleich, part of the extension the owner accepted on 29 November 2026).
- See what letters say about third persons with passage, voice and state of verification (spec, US-45, proposal, blocked by the delivery format of GOSSIP).

### How do I collect, carry away and share?

- Export exactly the current selection as CSV and JSON, search term included, disabled at zero letters (spec, US-21 and US-22, owner).
- Share a link that restores view, all filters, search and open letter. A link that names something the holding does not contain says so (spec, US-20, owner).
- With an uploaded file, search term and open letter stay out of the visible address, because they can name persons (spec, US-20).
- Collect letters, persons and places from any detail (spec, US-35 and US-36, owner). The guidance by a research question in US-35 and US-33 was removed on the owner's decision of 14 November 2026.
- Join letters from several searches into a named collection, keep it as a local file, add a sentence to each letter, and read them one after another in the edition (spec, US-55, proposal, partly built).

### How do I get my letters in?

- Open a local CMIF or TEI file by dialog or drop, with a message on invalid files (spec, US-01, owner), or a web address with a hint on CORS errors (spec, US-02, owner).
- Open an edition of many files as one dataset. Skipped files are counted, records with the same shelfmark merged (spec, US-38, owner).
- Explore an example dataset with one click (spec, US-03, owner). The tutorial was removed on the owner's order, his words are quoted in design.md.
- Find a person or an edition in correspSearch by name and see number of letters, decades and role before loading. A failed count appears as open and never as zero. If the decades sum to more than the total, the dialog names the multiple counting of date spans (spec, Suche nach veröffentlichten Briefen, proposal, direction commissioned by the owner).

### Across all questions

- All filters combine with AND (spec, US-18, owner) and can be cleared in one step (spec, US-19, owner).
- The letters of the selection open from every view without leaving it, and the open state is part of the address (spec, US-43, proposal).
- Number of letters and active filters stand in one place that is the same in every view, in the form "x of y letters" (spec, US-48, proposal, first criterion not met by the old interface).
- Letters, persons and places in one register with facets (spec, US-47, proposal, not built, postponed in plan, Zurückgestellt).
- NFR-01: runs entirely in the browser without a backend. Uploaded files never leave the computer, addresses load straight from their source.
- NFR-02: no build step, `docs/` runs without a toolchain.
- NFR-03: every value from data or Wikidata is escaped before it reaches HTML, links only with `http` or `https`.
- NFR-04: uncertainty and gaps stay visible and are not covered by false precision.
- NFR-05: everything interactive works by keyboard with visible focus, and every figure has a keyboard route to the same data.
- Letter texts, facsimiles, notes on the text and a TEI export per letter are out of scope. The tool leads to the edition (plan, Eine Arbeitsfläche).
- Distinctions any redesign keeps: mentioned from documented correspondence, sending place from mentioned place, correspondent from mentioned person (plan, Eine Arbeitsfläche).

## 2. Decisions

### Still binding for a redesign

| Decision | Rule and reason | Source |
|---|---|---|
| ADR-001 | Authority URI is the key, then the register id of the edition, then the name. Editions spell the same name differently. | spec, ADR-001 |
| ADR-002 | Uncertainty is detected, marked and explained, never corrected or hidden. Exact values stay unmarked, which keeps the picture calm. | spec, ADR-002 |
| ADR-003 | One central filter state, no view keeps a copy. Duplicate state drifts apart. A figure draws the letters of all filters except its own, so that a choice stands out among the rest. | spec, ADR-003 |
| ADR-005 | No judging words for gaps in partner data. The word "Anreicherungspotential" appears nowhere in the interface, which says "Datenlage" or "ohne Koordinaten". | spec, ADR-005 |
| ADR-006 | Requests to Wikidata or GeoNames start only on an explicit action, because they send an identifier to a third party. A link with `cs=` loads its correspSearch query on opening. The base map loads only when the map first appears. Owner, 29 October 2026. | spec, ADR-006 |
| ADR-007 | "Who wrote to whom" is the basic question of a correspondence network, and the JSON export carries the full data. No grouping of time by decade. Owner, 5 November 2026. | spec, ADR-007 |
| ADR-008 | The knowledge base is not served by the website. `docs/` is checked before every push. | spec, ADR-008 |
| ADR-009 | Records with the same shelfmark and the same machine-readable date are one letter. Differing dates give one letter per date. The first dated record leads, the others fill gaps, all records are kept. The per-date rule was decided by a session. | spec, ADR-009 |
| ADR-010 | Implausible years are marked and never corrected. The rule is a heuristic and can hit a genuine late letter. | spec, ADR-010 |
| ADR-011 | Matching letters in different files are named as possible equivalents and never merged, so counts over several holdings contain them twice. Decided by a session, not confirmed by the owner. | spec, ADR-011 |
| ADR-013 | Exploring one holding comes before comparing editions. Owner, 29 November 2026. | spec, ADR-013 |
| ADR-014 | The main action opens the letters of the most recent local choice and names their number. An action must do what its number promises. Owner, 29 November 2026. | spec, ADR-014 |
| ADR-015 | A person common to two compared exchanges stands at the top in both rows, so that directions are comparable, and a short sentence says so. Owner, 29 November 2026. | spec, ADR-015 |
| E3 | `cs=` in the address holds a correspSearch query. | spec, US-20 |
| E4 | CSV carries a UTF-8 BOM for Excel, which was never tested in Excel. | spec, US-21 |
| E5 | A bar "Spanne" holds letters dated to several years. | spec, US-05 |
| E8 | JSON export with indices counted like the lists. | spec, US-22 |
| E10 | Load limit of five seconds in the smoke test, meant to catch a regression by an order of magnitude. | testing, Browser-Smoke-Test |
| Real data in tests | Tests use real data files and no mock data. Owner, 30 October 2026. Several suites break the rule with small built letters. | testing, Teststrategie |
| History | Every filter and view change is one step back. Changes within 800 ms are one step, search replaces its entry. This replaced decision E1 on 24 December 2026. | spec, US-20 |

### Tied to the old interface or closed

- ADR-004, epistemic categories for research questions. Its function and tests were removed on 15 November 2026.
- ADR-012, the Atlas as only workspace. Withdrawn by the owner on 24 December 2026 ("kann ganz weg").
- E1, filter changes replace the history entry. Superseded on 24 December 2026.
- E2, the list of places that carry a basket star.
- US-27, graphics that filter one another instead of entry tiles, and "the four large views" network, map, space-time and topics (owner, 14 November 2026). The redesign brief allows both to be reopened.
- The network opens as a circle around one person. The owner let the question of its form rest until the end of January 2027 (plan, Warten auf den Operator). The redesign brief is later and allows every visualization to be rethought.

## 3. Rules, thresholds and data facts stated only here

Method: the values were searched with grep in all other files of `knowledge/`. Listed are those found in none of them. Exceptions are marked in the table. The figures 698, 1,456, 6,551, 10,333 and Graz 1913 with 59 also stand in the journal files, but in no declarative document.

### Rules and thresholds

- `verification/task_set.py` breaks a tie between years in favour of the earlier year and a tie between days in favour of the earlier day (task_set, `peak`, `busiest_day`).
- The Atlas offered a map from ten mappable letters at two sending places, and space-time from ten letters with place and year at two places that occur in more than one year. The thresholds were set and never tested on holdings (spec, Mit dem Atlas entfallen).
- Requests to correspSearch: six at once, then one every 0.6 seconds. About 20 fast requests led to status 429 without a CORS header, which the browser sees only as a network error. Series of 25 requests at one, two and three per second all returned 200 (testing, Bestandssuche und zweite Fehlerrunde). The code still has 600 ms.
- Changes within 800 ms count as one history step (spec, US-20).
- For a letter with several recipients, "previous and next" follows the chosen pair, otherwise the first recipient (spec, US-50).
- A search joins all words in any order, across persons of one letter. "Hugo Meyer" finds letters between Hugo Schuchardt and someone named Meyer (plan, Durchsicht der veröffentlichten Seite).
- The time filter follows the first machine-readable date. The search also finds the wording and further dates (spec, US-12 and US-21).
- For an exchange, a year with zero letters under a filter and a letter without an assignable year are two different cases (testing, Briefwechselvergleich im HSA).

### Facts about the HSA, recounted

| Fact | Value | Source |
|---|---|---|
| Date precision | 10,991 day, 115 month, 166 year, 304 none | testing, Feste Aufgaben. Month and year also in uncertainty-specification.md |
| Letters with coordinates and year | 10,137 at 630 places | testing, Direktlinks |
| Letters with year, without usable coordinates | 1,135 | testing, Direktlinks |
| Letters with at least one topic | 6,635 of 11,576, exactly one topic 2,051, 23,020 assignments | testing, Direktlinks. Assignments only in review |
| Letters that name persons, places | 6,551 and 3,435 | testing for persons. Places counted today |
| Distinct persons mentioned | 2,080, of whom 1,456 keys are no correspondents | testing, Abschlussrunde and Direktlinks |
| Topic pairs in common letters | 34,652 pairs among 1,609 topics | testing, Direktlinks |
| "Baskisch" as topic | 698 letters, 119 with no other topic, 109 also with "Spanisch" | testing, Direktlinks |
| Letters by and to Schuchardt | 2,446 and 9,130, which is every letter of the file | counted today |
| Recipients per letter | never more than one, and no receiving place | counted today |
| French, Italian, Spanish letters | 1,393, 980, 708. Of the Spanish letters 277 have a topic | testing, Feste Aufgaben and review, finding 5 |
| 1913 | 333 letters, 328 day, 3 month, 2 year | testing, several sections. Also in the journals |
| Graz per year | 1910 60, 1912 132, 1913 59 of which 48 by Schuchardt | testing, Atlas protocols |
| 1887 and German, no year and German | 160 and 206 | testing, Prüffälle am Material |
| Mentions of Meyer-Lübke, Urquijo, Spitzer | 389, 313, 148 | testing, Umbau. Spitzer from the benchmark logs |
| Schönbach in the HSA | 32 letters, 22 from 1888 to 1905 of which 21 by him | testing, Schönbach sections |

Directions, by Schuchardt and to Schuchardt (testing, Briefwechselvergleich im HSA, recounted):

| Year | Lacombe | Urquijo |
|---|---|---|
| 1912 | 45 and 50 | 43 and 35 |
| 1913 | 18 and 28 | 21 and 24 |

Letters without a year: Lacombe 9, Urquijo 6, Spitzer 9. This explains 447 against 438 letters for Spitzer in search and comparison (plan, Auswahl und Briefe).

### New facts found while checking

- Geneva has no coordinates in the bundled letters file, so a map drawn from it leaves the place out. The bundled coordinate table holds coordinates for GeoNames 2660646, but `hsa-letters.json` has none for its 41 letters. With them, 10,333 letters would be mappable instead of 10,292, and 138 instead of 139 places would lack coordinates. The figure of 10,333 mapped and 1,243 unmapped letters in testing (Kritische Durchsicht) fits an import that used the table.
- 25 topic keys occur under several labels. `S.3966` is "Revue internationale des études basques" in 267 assignments and "Revista Internacional de los Estudios Vascos" in 31. Counted by key, Urquijo has 141 letters with this topic, counted by label 125. Two labels, "Petermanns Geographische Mitteilungen" and "Sprachen in Afrika", stand under two keys each. The journal notes the case of 141 and 125, no document states the rule for data.md.

### Facts about other holdings

- Nine foreign CMIF files, opened on 24 December 2026 without error (testing, Umbau von Personen, Briefen und Netzwerk). Without central person: Theologenbriefwechsel 18,993 letters, Exilbriefe 1,481. With central person and mentions: Weber 10,623, Humboldt 559, Buber 222. With central person, without mentions: Henze 772, Wedekind 5,871 without coordinates, Hainhofer 5, Schmid zum Schwarzenhorn 26, all from 1649. None of them contains topics, so only the HSA tests topics.
- correspSearch, Bessel: 499 letters, 297 as sender, 123 in the 1820s (spec, Suche nach veröffentlichten Briefen, 24 December 2026).
- "Briefe an Johann Wolfgang Goethe": the decades sum to 15,347 for 15,312 letters, because date spans count in each decade (testing, Bestandssuche).
- Person register of correspSearch, built 29 November 2026: 15,623 GND ids, 15,141 with a name, 482 unknown to lobid (testing, Bestandssuche).
- Difficult dates in real CMIF (testing, Datumswortlaut und Importreihenfolge): `I_1-fb` reads "12. (?) Mai 1781" with `cert="medium"`. `H0016727` has a second wording that adds 1838 to 1834. `H0020421` names 25 and 28 July 1848, both with high certainty.
- Schnitzler main file (testing, Suche nach abweichenden Tagesdaten and Empfangsdatum): eleven letters whose attribute and wording disagree. L00206 has the wording 1893 against 2 May 1895. L03266 has a conjectural date of forwarding, L00229 a conjectural place, L04323 a receipt across the turn of the year.
- Schönbach edition file: five letters, 1911 one letter, `key="5"` of 1 September 1911 from Zdislavice to Graz (testing, Prüffälle am Material).
- VIAF 7520092 and GND 116859989 are the same person by `sameAs` in the GND record. Matching by surname would confuse a second Schönbach entry (testing, Erster editionsübergreifender Sollbefund). The two identifiers also stand in data.md.
- Held-out holding for a transfer test: Corpus of Berlin Intellectuals, CMIF at commit `6272fa2d8140c0b1aecf737d93bd3b66c6767d09` of `DiScholEd/berlin-intellectuals`, 182 letter descriptions. No import has been tried (testing, Transferprüfung).

## 4. Evaluation knowledge

### How the benchmark with agents worked

Source: testing, Benchmark mit Forschungsaufgaben, with `drive.cjs`, `collect_runs.py` and the six files in `verification/benchmark/runs/`.

- Each tester was an agent with a fresh context that received only the questions. Source code, data, documentation and the address bar were withheld.
- The browser driver showed a screenshot at 1280 × 800 and a numbered list of the controls in view. A mark without visible text appeared as "ohne Text", so that nothing reached the tester which a sighted person would learn only by pointing.
- Every step went to a log. `look` and `answer` do not count as steps, scrolling does.
- Two testers solved each task separately in rounds 1 to 4. Rounds 5 and 6 had one tester per task.
- The building session compared answers with the expected facts and counted detours from the reports. This is a weakness, since the builders scored their own work.
- Tasks a and b guided the repairs. Tasks c were written afterwards with other persons and topics, against fitting the tool to its test.
- Some tasks are traps whose right answer is "cannot be answered" or "nobody".

| Round | State | Runs | Solved | Detours | Median steps |
|---|---|---|---|---|---|
| 1 | `538d451`, tasks a and b | 24 | 23, one partly | 33 | 13.5 |
| 2 | after first repairs, same tasks | 24 | 24 | 14 | 7 |
| 3 | after second repairs, tasks c plus 3b and 5a | 16 | 16 | 18 | 7.5 |
| 4 | after code review, 3b, 5a, 5c | 6 | 6 | 12 | 11 |
| 5 | end state, 3b and 5a, one tester | 2 | 2 | 3 | 9 |
| 6 | start page variant, not adopted | 6 | 6 | 7 | 13.5 |

Rounds with different tasks can be compared only through the tasks they share. Rounds 1 and 2 share all twelve. The run files agree with the table in testing. The median of round 5, which testing leaves out, is 9.

### Research tasks with computed answers

Recomputed today with `research_tasks.py --answers`.

| Id | Question in short | Expected facts |
|---|---|---|
| 1a | What does the holding have on Ferdinand de Saussure? | No letter by or to him, 37 name him, first Sechehaye to Schuchardt, 7 November 1909, `o:hsa.letter.469` |
| 1b | Rudolf Meringer: by him, to him, naming him. Did Schuchardt never write? | 35 by him, 0 to him, 97 name him. The holding does not show that nothing was written |
| 1c | Nikolaus Rhodokanakis: who names him most, since when? | No own letter, 45 name him, Reinisch 33, Crum 4, Kirste 2, first Kirste, 23 December 1903, `o:hsa.letter.9507` |
| 2a | Who writes about Gabelentz in 1893 and 1894? | 10 letters by Dodgson, Giacomino, Marty, Misteli, Schuchardt, Schulenburg, Tobler |
| 2b | Find Tobler's letters on Gabelentz and open the older in the edition | `o:hsa.letter.4046` of 18 December 1893 and `4045` of 30 March 1894 |
| 2c | Who names Heinrich Winkler 1907 to 1909? | 6 letters: Lacombe 3, Schuchardt 2, Bork 1 |
| 3a | Did the exchange with D'Ovidio end in the First World War? | Pause from 10 January 1915 to 7 November 1919, then it continues. The cause is not in the data |
| 3b | Contact 1915 to 1918 with Spitzer, Urquijo, Menéndez Pidal | 149, 12, 0 |
| 3c | Longest interruption with Blumentritt, who stopped writing? | 20 July 1900 to 8 December 1908. Who stopped cannot be answered, all 144 letters are by Blumentritt |
| 4a | Neighbours of Urquijo's letter of 18 January 1912 | Before `o:hsa.letter.1002` of 17 January, after `617` of 21 January |
| 4b | To whom else did Schuchardt write from 3 to 9 January 1921? | Lacombe 7 and 8 January, Steiner 8 January |
| 4c | Letters on 4 February 1912, who wrote in Spanish? | 23, nobody |
| 5a | For whom was Basque the real subject? | Webster 55 of 55, Urquijo 142 of 521 (312 with a topic), Lacombe 96 of 524 (261 with a topic) |
| 5b | Did Linschmann and Schuchardt correspond? | No own letter, 88 name him, the holding does not answer it |
| 5c | In which exchange was Hungarian most the subject? | Simonyi 33 of 129 (81 with a topic), Asbóth 5 of 25 (21), Hasdeu 6 of 92 (63) |
| 6a | Who besides Schuchardt names Trebitsch 1919 to 1921? Take the letters along | 16 letters, Urquijo 4, Haberlandt 3, Bouchal 1, a file with 16 letters |
| 6b | Where did Haberlandt's letters reach Schuchardt? | Cannot be answered, no receiving places. Graz would be prior knowledge |
| 6c | Why did Schuchardt leave Riegler without an answer 1896 to 1909? | Cannot be answered, 74 letters by Riegler, none to him in the holding |

Two cautions for reuse. The script matches persons by name and topics by label, while the tool counts by key. For the topics in 5a and 5c both ways give the same numbers (checked today). In round 1 both testers of 6a exported only the 8 letters of the others and were scored as solved, so the wording of 6a is ambiguous.

### Fixed task set, answers recomputed today

Source: testing, Feste Aufgaben, and task_set. All answers equal those dated 14 November 2026.

- Size: 11,576 letters (US-01, 02, 03, 19). 1,031 persons, 852 with authority id, and 774 places (US-04, 22). 10,991 dated to the day (US-27). 6,551 letters with mentioned persons (US-40).
- Persons: Lacombe first beside Schuchardt with 524 letters (US-09, 11). 1,030 correspondents (US-42). Spitzer 447 letters, first on 3 February 1912, `o:hsa.letter.1426` (US-10, 31, 36), 270 from 1910 to 1920 (US-20), VIAF 71397982 (US-23). Spitzer and Lacombe share only Schuchardt (US-37).
- Places: Graz 2,371 letters (US-06, 35, 47), 1,851 of them by Schuchardt (US-07). 139 places with GeoNames id lack coordinates (US-08). Paris peaks in 1912 with 56 (US-41). Paris in French 1880 to 1900: 284 (US-18).
- Places by total and without a year: Paris 781 and 10, Graz 2,371 and 46, Leipzig 247 and 1, Rabat 2 and 0 (OJ-a to OJ-d).
- Topics: "Publikationsversand" 627 letters (US-24, 26), peak 1883 with 33 (US-44), most by Leite de Vasconcelos with 41 (US-25).
- Time: 1912 with 510 letters, 304 undated (US-05, 39). 1900 has 295 (US-43), 1900 to 1910 has 2,314 (US-15, 32). 4 February 1912 has 23 (US-34). First letter `o:hsa.letter.8720`, 12 January 1859, Felix von Brusselle to Schuchardt (US-12, 28).
- Letter `o:hsa.letter.654`: two persons, two places, two topics (US-13), link https://gams.uni-graz.at/o:hsa.letter.654 (US-14).
- Languages: French 1,393 (US-16, 48), Italian 980 rows in the CSV (US-21).

Tasks that spec describes and the script lacks, computed today for the first time in one place:

- US-49: 20 letters by others name Meringer in 1911.
- US-50: after Kuno Meyer's letter of 31 December 1912 (`o:hsa.letter.3219`) follows `o:hsa.letter.3220` of 6 January 1913.
- US-51: 33 letters name Gabelentz. His own 9 letters do not overlap with them.
- US-52: 29 exchanges have letters in 1910 to 1914 and from 1919 on, and none in 1915 to 1918. The journal has the same number.
- US-53: 9 day-dated letters lie between 28 December 1912 and 3 January 1913, `o:hsa.letter.3219` included.
- US-54: Urquijo, 142 of 521 letters with Basque, 312 with any topic.

### What went wrong for testers

Wrong or incomplete statements the interface caused:

- "Mentions" left out persons without an authority record, so one answer to 2a missed Schulenburg. This was the only run not fully solved (runs, round 1).
- Shares of a topic included letters without any topic. Urquijo appeared with 142 of 521 where 142 of 312 is the meaningful share. Testers repeated 27 percent in round 4 and gave 46 percent after the repair (testing, Benchmark, and runs, rounds 4 to 6).
- The comparison opened from a profile kept the person filter and showed zero letters for the other person (runs, round 6, two testers).
- The start search reported a failure of the service where a name was only absent there (round 1, two testers).
- Graz on the map looked like the place of receipt (round 1, two testers).
- The first bar of the letters that name Spitzer stood at 1874, before his birth, because the CMIF counts footnotes of today's edition as mentions (plan, Falsche oder irreführende Aussagen, and `research-artefacts/ui-analysis-2026-12-22/README.md`).

Detours that cost steps, by cause:

- Lists that count something other than the current period: number of mentions, suggestions and the busiest day ignored the chosen years (round 1).
- A year without letters disappeared from the axis, or a click on it did nothing. An empty year is information (rounds 1, 3, 4).
- Three exchanges over four years, task 3b, took 13 to 21 steps in rounds 1 to 4 and 8 in round 5, once the period could be chosen and sums were shown. Slanted rows with the year only under the last one remained a fault for five testers in a row.
- Opened letter lists covered the figure (round 4).
- Languages as topics stood in a second block below, so Hungarian and Basque seemed to be missing (rounds 3 and 6).
- "Anteile" showed a single box after a search, without a hint that it could be clicked (rounds 3 and 4).
- Marks named no numbers, so one tester filtered every person in turn and needed 35 steps for 5a (round 2).
- The dataset facts did not say whether receiving places are recorded or whether letters to a person are lost (round 2).
- The export offered all letters of the years beside a shorter list (round 1).
- "Two without a year, one without an exact date" read as a contradiction (round 3).

Reading tests with agents without prior knowledge (testing, sections of 22 to 24 December, and plan, Lesbarkeit):

- They understood centre and distance in the circle of persons, but not which year the angle means.
- They could not explain the size of map circles, the arrow beside headings, "CMIF öffnen", "Datenlage" or the difference between "Netzwerk" and "Gesamtnetz".
- Many links of equal rank were named by two readers independently as the greatest obstacle of the start page.
- Nowhere did the interface say that letter texts stand only in the edition, or that loaded letters replace the open dataset.

### What the protocol learned about such tests

- The benchmark measures whether a task can be solved. The start page the owner rejected had passed every round. A passed round is no reason to invite him to click through. It takes in addition a reader without prior knowledge who says before the first click what they see, would do and like, and then the owner's judgement (testing, Benchmark).
- Agents read more patiently than people and use labels that stand only in the source. They are no researchers (testing, Benchmark).
- A second agent that tries to refute repairs finds errors in them. This happened after the review with 30 testers, in the space-time work and in the search for holdings (testing, Durchsicht mit 30 Prüfern, Bestandssuche).
- Of 20 groups of suspected errors, 13 were confirmed, five were questions of design or data and two could not be confirmed (testing, Durchsicht mit 30 Prüfern). A finding is reproduced before it is repaired.
- An agent's finding about data is checked at the source file before anything is built on it (testing, Aufgabenprüfung).
- Space-time view, 14 November 2026, twelve tasks with real pointer and keyboard. Clicks hit another place in 30 percent of cases in the oblique view and 20 percent from the front. A year read from the axis was nine years off in the median. Faded columns had a contrast of 1.1 to 1.4 to 1. A place known by name could not be found. The way back was hard to find (testing, Bedienprüfung der Raum-Zeit-Ansicht). This is evidence against three-dimensional or oblique figures without snapping, search and reset.

For the session with researchers (plan, Nächste Schritte, and testing, Rollenvergleich und Quellenbelege):

- Two or three researchers work on their own questions. At least one must answer an own question and trace the way to the letters. Their judgements are recorded verbatim.
- To observe: by what they recognize a letter in the list, whether provenance stays clear with several editions, whether the two datings of the Schönbach letter are understood without explanation.
- When two views are compared: same form of task in both, another pair of places or period, alternating order, and equivalent holdings.
- Fix in advance what counts as correct find, help, abandonment and wrong relation. Keep abandoned tasks in the denominator. Report solutions without help per task and device, time and misreadings separately. 90 percent is a planning value without a basis. Number of participants and uncertainty need a reason.
- Any confusion of mention and correspondence requires a new check.

### Performance

The figure to beat (review, finding 22, German original: "Bei gedrosselter Leitung (4 Mbit/s) und vierfach gebremstem Prozessor erschien die Übersicht nach gut neun Sekunden, der Wechsel zu Personen und Netzwerk dauerte je knapp drei.").

Stated conditions:

- 24 December 2026, live page `https://dhcraft.org/CorrespExplorer/explore.html?json=data/hsa-letters.json`, main run at commit `2c8a903`
- connection throttled to 4 Mbit/s, processor slowed four times
- result: overview after just over nine seconds, change to persons and to network just under three seconds each, change to the letter list 0.7 seconds
- cause named for persons: all rows built at once, more than 25,000 elements. The letter list loads in steps

Not stated, and therefore open for a reproduction:

- latency, cache state, number of runs, window size, machine, and the event that counts as "appeared". The review tested widths of 1366, 390 and 320 pixels in Chrome but does not say which was used here
- finding 22 was not among those repeated at `b698490`. The review lists findings 1 to 8 and 13 as repeated

Proposed fixed conditions, so that old and new state are comparable:

- Chrome through the DevTools protocol, `Network.emulateNetworkConditions` with 500,000 bytes per second in both directions and a latency written down, `Emulation.setCPUThrottlingRate` with rate 4, empty cache, 1366 × 900, median of at least five runs, end point the first frame with the number 11,576 and the drawn figure
- Measure `b698490` and the new version on the same machine and server. The nine seconds came from an unknown machine
- Serve with gzip. `hsa-letters.json` has 18.8 MB raw and 1.53 MB compressed (measured today). At 4 Mbit/s that is about 3.1 seconds compressed and about 38 seconds raw. The nine seconds therefore imply a compressed transfer, and `python -m http.server`, which does not compress, cannot reproduce them

Consequence for the target of less than half, about 4.5 seconds: the present data file alone uses about 3.1 seconds of it. This suggests a smaller first file or a first figure drawn before all letters have arrived.

Other measurements:

| What | Value | Date and conditions | Source |
|---|---|---|---|
| Loading 499 Bessel letters from correspSearch | 99 seconds | 24 December 2026, one run, live service | testing, Dialog Briefdaten öffnen |
| Camera motion, classic space-time, zoom | 32 drawings, 71.4 ms, reduced to 8 and 18.6 ms | 29 November 2026, `d873156`, headless Chrome 158, 1280 × 900, median of three | testing, Kamerabewegung |
| Camera motion, Atlas, end of rotation | 7,397 new SVG elements, 31.8 ms, reduced to 108 and 6.5 ms | same | same |
| Frame rate, input latency | not measured | same | same |
| Load limit in the smoke test | 5 seconds, 20 in the GitHub workflow | unthrottled | testing and `.github/workflows/tests.yml` |

The start page crashed three times in the narrow view with "Page crashed" on 22 December 2026 while the machine was fully loaded, and never in 42 further loads. The cause is not known (plan, Offene Befunde). That page is gone.

### Accessibility

- axe-core on the live page, 24 December 2026, three rules: the accessible names of "Mehr" and of the language switches differ from their visible text, the footer lies inside main, and the main heading outside all landmarks (review, finding 18). The last two remain open (plan, Durchsicht der veröffentlichten Seite).
- 200 percent zoom in real Chrome, 29 November 2026: window 1280 × 800, Windows scaling 125 percent, 633 × 325 CSS pixels, `devicePixelRatio` 2.5. The zoom level came from a fresh profile, since shortcuts do not reach Chrome through Playwright, and screenshots came through CDP. Findings: marks were in data order instead of year order, and a low window made the list an inner scroll area of about 225 pixels (testing, Bildschirmprüfung bei 200 Prozent Zoom). That was the Atlas.
- Landscape under 768 pixels, or 1366 × 768 at 200 percent, overlapped header and heading (review, finding 4, repaired since).
- Several language colours miss the contrast for graphic parts, the tool relies on tables (plan, Barrierefreiheit und Telefon).
- Language segments of one year can be reached by keyboard only through the legend (plan, Zeit).
- In WebKit, a click on a button puts the focus on `main`, so closing a menu on loss of focus closed it before the download (testing, Durchsicht mit 30 Prüfern).
- Never tested: a running screen reader with speech output, physical phones, real Safari, Excel with the BOM.

Density of the first screen, 22 December 2026, `check_ui_density.cjs`, profile `work`: at 1280 pixels the person list had 49 controls against a limit of 45 and the letter list 138 text elements against 70. At 360 pixels only the overview met all limits (testing, Dichte der Ansichten).

### Review of 24 December 2026

A language model that had not taken part in building tested the live page. What it confirmed: filters for language, year, period, no year, exact day, located, person, mention, place and three combinations agree with its own count of the file, exports of the search "Spitzer" contain 472 letters each, broken files and addresses get understandable messages, and no view scrolled sideways at 1366, 390 or 320 pixels.

Findings a redesign should turn into tests, whether repaired or not:

- Every search finds a name in any word order and with umlaut variants (findings 1 and 2, repaired).
- No mark hides another. Lacombe with 524 letters covered Urquijo with 521, two pixels apart at a radius of nine (finding 3, repaired by a shift, both still without a name).
- A share names the right base. "23.020 Nennungen in 11.576 Briefen" should have named 6,635 (finding 5, repaired).
- A search for a date does not match inside another date. "4.2.1912" found 26 instead of 23 (finding 7, repaired).
- An unknown value in a link is reported (finding 8, repaired except for `placeDetail`).
- A year field accepts no impossible year, and a changed end before the start is explained (finding 9, partly open).
- A comparison opens at a meaningful year. 1927 had zero letters and one, 1912 is the strongest common year (finding 10).
- An empty selection says so in every view (finding 12, partly open).
- Singular and thousands separators are right everywhere (findings 13 and 14).
- Page titles name the view (finding 15, repaired).
- A view that ignores a filter says so. "517 von 774 Absendeorten" stood above "0 von 11.576 Briefen" (finding 19, open).
- The base map labels countries in English and in today's borders, for letters of 1859 to 1927 (finding 20, open).
- The basket has another navigation and English words (finding 21, open).

## 5. Test suites and scripts

Commands were read from the files. Run today: `node --test verification/test-runner.test.mjs` passed, task_set and research_tasks ran with plain `python`. `uv` is not on the path of the shell on this machine. The Python scripts need only Playwright, which is installed, so `python <script>` replaces `uv run <script>` here. `python tests/browser/smoke.py --load-limit 20` passed 48 of 48 checks in three and a half minutes, module suites included, at `d70b699`. This can serve as the regression baseline of the old interface. Not run today: the other browser tests, `task_set.py --browser`, the corpus checks, `--axe` and `--online`.

### Keep: data, parser, counting, export

All module suites run together in the browser at `test.html?test=true` on a server over `docs/` (`python -m http.server 8000 --directory docs`), registered in `docs/js/tests/run-all-tests.js`.

| Suite | What it secures | Data |
|---|---|---|
| test-cmif-parser | reading, uncertainty, letter records, further actions, bounds, merging, implausible years | `test-uncertainty`, `test-letter-records*`, `test-parser-cases`, `test-parallel-*`, `test-graz-cases` |
| test-counting | one counting rule per kind of information, against hand counts | `test-counting.xml` from the Theologenbriefwechsel |
| test-aggregation | indices, coverage, letters per place, year range | fixtures and HSA |
| test-security, test-formatters | escaping, URL schemes, display of uncertainty, name search | `test-hostile.xml`, HSA |
| test-correspsearch | API answers, partial results | `test-correspsearch.json` and `-empty.json` |
| test-research-paths | corpus summary, CSV and JSON export (the name is outdated) | fixtures, HSA |
| test-place-model, test-exchange-years, test-mentions, test-person-profile | years per place and role, directions per year, mentions, pauses | HSA |
| test-state-manager, test-selection | filters and round trip through the address | fixtures, HSA |
| pure parts of test-topics, test-network, test-letters, test-time | counts per topic and year, partners, neighbours in an exchange, letters off the axis | HSA |

Other scripts to keep:

- `node verification/check-corpus.mjs <path to jsdom> <folder of XML files>` compares every parsed record with its source. On 15 November 2026 it passed all 24 checks on Stefan Zweig Digital (2,135 records, 1,636 letters, 1,633 shelfmarks). Not in the workflow, needs jsdom.
- `uv run verification/check_local_corpus.py --channel msedge` checks file lists with space, umlaut and hash in the name.
- `uv run verification/task_set.py` and `--json` compute the fixed answers without code of the tool. The part that reads answers from the interface (`--browser`, server at port 8137) belongs to the old interface.
- `python verification/benchmark/research_tasks.py --answers`, `node drive.cjs serve <port> <log directory> <start address>` and `collect_runs.py` do not depend on the interface and can repeat the baseline. `drive.cjs` needs Playwright for Node.
- `node --test verification/test-runner.test.mjs` checks that the runner counts failures.

### Replace: tied to the old interface

- `tests/browser/smoke.py`, by far the largest. Keep its cases as a checklist: figures equal the data, export equals selection, history undoes one step, old links arrive, broken imports explain themselves, partial API import, person search with intercepted answers, axe over all pages with `--axe <path>`, live API with `--online`.
- `tests/browser/calendar_history.py <output folder>`, `explorer_rework.py <output folder>`, `network_rework.py`, `timeline_rework.py`, `briefwechsel.py [base address, default http://localhost:8137]`.
- `node verification/check-edition-cube.cjs <address of edition-cube.html>`.
- Module suites for drawing and layout: test-dashboard, test-demo, test-spacetime, test-view-address, test-dom-cache, test-basket and the geometry in test-network and test-topics. test-view-address and the case of retired links stay useful as the list of old addresses that must still arrive. The merging and formula protection in test-basket belong to the kept logic.

The workflow `.github/workflows/tests.yml` runs on every push: the runner test, `smoke.py --load-limit 20`, `calendar_history.py`, `explorer_rework.py`, `network_rework.py`, `timeline_rework.py`. It does not run `briefwechsel.py`, the corpus checks, the edition cube or the task set.

Lessons for the new test code: import the real functions, register a suite in one place, start a run from one trigger only (two parallel runs shared one state), check a file as a module, since `node --check` misses double declarations otherwise, and write tests that fail at the old state.

## 6. Loss lists

Searched against the other files in `knowledge/`. "Section" is the heading in the document.

### specification.md

Worth keeping:

- All 55 stories with criteria, and which the owner adopted. Target: project and research-questions, condensed as in part 1.
- NFR-01 to NFR-05 with their measures. No other knowledge document names them. Target: architecture, NFR-04 and NFR-05 in design.
- ADR-001 to ADR-015 with context, choice, reason and date. Other documents refer to some of them or give the rule without the reason. Target: architecture for ADR-001, 003, 006, 008, data for ADR-009 to 011, design for ADR-002, 005, 014, 015, project for ADR-007 and 013.
- The rule for the main action (ADR-014) and for the common person on top (ADR-015). Target: design.
- Definition of the export: `date_wording`, `date_elements`, `received_dates`, `further_actions_json` before `further_actions`, existing columns keep their position, `filters` and `search` in JSON (US-21, US-22). Target: data.
- Content of a shared link, the 800 ms rule and the privacy rule for uploaded files (US-20). Target: architecture.
- Task and calculation rule per story. The computed ones stand in task_set, those for US-49 to US-55 only here. Target: evaluation, with the answers from part 4.
- Search for published letters: criteria and Bessel figures of 24 December 2026. Target: research-questions and evaluation.
- "Mit dem Atlas entfallen": six abilities that have had no view since 24 December 2026. Roles of a person in two holdings with export and local assignment of VIAF and GND, choice between two readings of a date (letter 8307), several holdings as year series, two sending places compared in space and time, pairs of sending and receiving place, recognizing the same source in two versions. Target: project, as open candidates.
- US-45 and the statement that everything shown is the edition's claim. Target: data.

Only about an intermediate state:

- Every "Stand" paragraph (location of a function, module names, "gebaut in `c6185bc`", "vom Operator nicht gesehen").
- Table Funktionsumfang and the list of candidates for deletion.
- The history of the start page in US-40 and US-46, ADR-012, ADR-004, thresholds of the Atlas.
- "Bedienaufgaben zur lokalen Überarbeitung vom 2026-11-28".
- The finding on US-40 that the start page counted persons instead of letters. The decision of 16 November 2026 stands in design.md.

### testing.md

Worth keeping:

- Method of the benchmark, results, limits and the sentence that solvability is no proof of liking. Target: evaluation. Raw data stay in `verification/benchmark/runs/`.
- Test levels with the class of error only each of them sees, and the table "Was garantiert ist" with its three questions (does it run against the code in use, does it cover real data, can it fail). Target: evaluation.
- Material test cases (Prüffälle am Material and Briefwechselvergleich im HSA). 1913 with 333, 328, 3 and 2. 30 December 1913 with four letters, three to and one by Schuchardt. `schoenbach.xml` `key="5"`. 1887 German 160, off the axis 206. `test-uncertainty.xml` cases 006 and 025. Letter `o:hsa.letter.654` names Lacombe only in a register reference and belongs to Urquijo alone. `o:hsa.letter.5357` of 2 January 1912 shows the opposite direction for Lacombe. Target: evaluation, facts in data.
- Letters for precision tests: `o:hsa.letter.654` day, `o:hsa.letter.975` month, `o:hsa.letter.2835` year only (Graz, 1913, German), `o:hsa.letter.646` and `o:hsa.letter.6465` undated. Target: evaluation.
- Counts of topics, pairs and mentions of 13 December 2026, confirmed independently against the HSA XML. Target: data.
- Nine foreign CMIF files with their properties, plus 77 letters between Henze and Weil and 1,604 letters by others that name Weber. Target: data.
- Difficult dates: `I_1-fb`, `H0016727`, `H0020421`, L00206, L03266, L00229, L04323, and the import test with 6,079 unique ids, in which 5,699 wordings were missing from the CSV before the repair. Target: data.
- Import order and identity: the same file under another name gives the same selection, another file under the same name must not. A letter without a key counted twice before the repair (55 instead of 54). Two entries numbered 651 stay apart as `#row=651` and `#row=657`. Target: data.
- One GND on both sides of an exchange: letter 618 names GND 118757709 twice under different names, so 31 and not 32 letters count. 352 of 356 records in the triangle Humboldt, Gauß, Bessel satisfy the pair condition, the exceptions are "Anlage zu 30", "(41a)", "91" and the entry without key. Target: data.
- Expected finding across two editions: Schönbach 32 letters in `data/hsa/CMIF.xml`, 4 in `docs/data/schoenbach.xml`. 1888 to 1905 gives 22 and 4, with the date of the edition note 23 and 4. Target: data.
- Rate limit of correspSearch, size of the person register, Goethe 15,347 against 15,312. Target: data.
- Held-out holding with commit. Target: evaluation. It must stay unused until the final test.
- Findings on the space-time view (30 and 20 percent, nine years, contrast). Target: design, as reason against oblique figures.
- Procedure for 200 percent zoom, camera measurements and their limits, the WebKit focus rule. Target: evaluation.
- Rules for the study with researchers. Target: evaluation.
- "Was nicht geprüft ist": screen reader, physical devices, Firefox and WebKit at real zoom, Excel, scholarly correctness of merging, equivalents and implausible years. Target: evaluation.
- The open question whether small built letters in tests are allowed. Also in plan. Target: evaluation.
- The website build by Jekyll leaves out `test.html`, `js/tests/` and `data/test-*`, and these paths must return 404 on the published site. Target: architecture.

Only about an intermediate state:

- Counts of passed tests per commit (Stand, Läufe, README-Prüfung, Abschlussrunde): 160, 181, 192, 193, 199, 213 module tests, 16 to 45 smoke checks, 34, 35, 37 or 39 confirmed tasks.
- Density tables of 16 November and the text on 23 and 24 December, once the target values are kept.
- Protocols of the removed Atlas apart from the data facts named above.
- Repairs of single layouts: place detail at 360 pixels, basket button at 1280 × 720, header menu, export menu at 320 pixels, mobile time view with 15 instead of 21 controls, filter sidebar.
- Private test paths in GOSSIP (`reports/data/atlas-handoff-2026-12-12/check_receipt.py`, `check_actions.py`). The paths are worth one line in evaluation if the Schnitzler file is tested again.
- Statement that task_set holds ST-a to ST-l, which is no longer true.

### plan.md

Worth keeping:

- Direction: a tool "das man wirklich verwenden kann" (owner, 29 November 2026), the views he developed are to be preserved (13 December 2026), and since 17 December 2026 the only place for comparing editions. The first quotation also stands in the journal. The redesign brief now overrides the preservation of views. Target: project.
- A specialist reader on 20 November 2026 called the entry "fast ein bisschen überfordernd". Found nowhere else. Target: design or evaluation.
- Next steps for the trial with researchers and its acceptance condition. Target: evaluation.
- "Datenlage eines Bestands" as described in part 1. Target: research-questions.
- Scope: no letter texts, facsimiles, notes or TEI export. Target: project.
- Open questions to the owner that outlast the interface. Target: journal, section Open:
  - whether Stefan Zweig Digital data may ship and its data findings be reported back
  - whether the two GeoNames ids for Vienna, 2761368 and 2761369, are reported to the HSA
  - whether a forwarded letter is one letter or two, open in GOSSIP too
  - author and licence of the tool logo, and whether it returns
  - whether the Explorer becomes a kind of its own with a shared core
  - deletion of branch `ccr-f46308ce-94rr1t`, whose content is in `main` (checked 22 December 2026)
- Data and parser findings. Target: data:
  - an interval with only a start date appears unmarked like an exact date, and a day inferred by the edition counts as exact
  - keys of persons with an HSA-internal id differ between JSON and browser parser
  - letter records get no link to the edition, because the PID needs knowledge of the repository
  - untyped notes on further parties, and which receiving place belongs to which action
  - footnotes counted as mentions. Separating them needs the TEI of all letters and the owner's yes
  - no view says who assigned persons and topics and who checked them
- Shared letter model: delivery format open, keep target and family of a `ref`, figures for statements, text against commentary. Target: data, partly there already.
- Count of letters per person in the correspSearch register: script exists, several hours, a cache with 500 persons lies only on the desktop machine in an older clone. Also in the journal. Target: journal, Open.
- Old addresses lead to the view that takes over their task. A page is dropped only after direction, filters, evidence and direct links have been checked in the new view. Links in slides and scripts change only then. Target: architecture.
- Release: `v0.9.0` is the latest tag, a pre-release at `16eb8d5`, and the section of the Promptotyping paper on the tool is not updated. Target: journal.

Only about an intermediate state:

- Questions on the old views: rail or filter bar, tint steps, height of the letter drawer, dataset configuration dialog, space-time as measuring instrument (the view no longer exists), year click behaviour.
- "Eine Arbeitsfläche", "Listen und Vergleich", "Erklärende Sätze in den übrigen Ansichten", "Lesbarkeit" as lists of places in the old interface. Their causes are kept in part 4.
- Page crash of the old start page, module names under Aufräumen.

### context-maps/tests.md

Worth keeping: the list of what each kept suite asserts, which is the only complete one (testing groups them). Target: comments in the suites themselves or architecture. The code outranks the document, since `run-all-tests.js` registers all 23 suites named there.

Only about an intermediate state: everything on place detail and the views of the old interface.

## 7. Contradictions

- testing, Feste Aufgaben, says task_set holds ST-a to ST-l. The script holds OJ-a to OJ-d. Its own comment says the older tasks went with the space-time view.
- testing dates the answers to a file generated on 29 October 2026. The bundled file was generated on 28 November 2026. The answers are the same.
- testing gives 10,333 letters as mapped, the bundled JSON has 10,292. The difference is Geneva (part 3).
- plan says the numbers of letters with mentions stand only in the text alternative of the preview, while spec and task_set say no view states them since the start page was removed.
- plan still asks about the space-time view as a measuring instrument. Spec says "Nach Jahren" replaced it on 24 December 2026.
- spec still speaks of "beide Arbeitsbereiche", "klassischer Explorer" and "klassische Startseite" (US-19, US-15, US-39), which no longer exist as a pair.
- spec, US-11, serves its first criterion as a filter, while US-42 describes a click that moves the person to the centre and selects all their letters. The state is noted in the story and the criterion was not changed.
- The placeholders in task_set (`Unbekannt`, `Unknown`, `ohne Ort`, `?`) are fewer than those of the tool in data.md (also "s. l." and "o. O."), and task_set does not leave out unnamed persons. Both have no effect at the HSA (no unnamed correspondent found today), but they matter once the script is used on other holdings.
- The project instructions forbid built test data, several suites contain it. The question waits for the owner.
- testing shows `briefwechsel.py` with port 8000, the script defaults to 8137. Both work when the address is given.
