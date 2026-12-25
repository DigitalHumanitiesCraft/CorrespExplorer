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
- FR-06 The page follows the holding. A part without data does not appear, and the others use its space. Two lines name the largest gaps and what the holding does not record and lead to the numbers, so that this does not contradict FR-03. Criterion: the holdings in the table below each open to a filled page without an empty part.
- FR-07 An open letter shows the letters of the days around it and leads to the edition with one click.
- FR-08 Own files, web addresses and published letters can be opened, letters can be kept and exported, and every state has a link. Old addresses lead to their successor.
- FR-09 The application is one page. Each part can be opened large and closed again, with the selection kept and more of the data visible. Criterion: enlarging, closing and the browser's back button work without a reload, and the address holds the state. Operator, 24 December 2026.
- FR-10 A small header and a small footer stand in every state. The name of the application leads to the entry page. Criterion: from every state one click reaches the entry page. Operator, 24 December 2026.
- FR-11 The entry page offers a file of one's own, an address, and every edition listed by correspSearch to browse, search and open. Opening one leads into the application. Criterion: any listed edition can be found, and where it cannot be loaded the entry says so before the click. Operator, 24 December 2026. With the local copies 481 of the 483 listed files with letters can be opened ([data.md](data.md#holdings-listed-by-correspsearch)).
- FR-12 Where a holding names places of receipt, the application can show from where to where letters went. Criterion: a letter with both places appears with both, and the number of letters without a place of receipt stands beside them. Proposal of the agent, 24 December 2026, because the assumption that no holding allows this was wrong.
- FR-13 Persons, places, topics and dates of a holding are found by a search, and the list of letters can be sorted. Criterion: the number beside a hit is the number of letters it opens. Proposal of the agent, 25 December 2026, for functions already built.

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

The first six epics follow the six situations in which people work with letters ([research-questions.md](research-questions.md#situations)). Four more concern what happens with the letters found, what has survived, the places, and the way to a holding. An agent wrote all stories on 24 and 25 December 2026, and none is confirmed by a researcher. Where the operator asked for the matter, the status says so, which is no adoption by researchers either. The occasion at which researchers decide on every story is the [session with researchers](evaluation.md#session-with-researchers), which has no date.

"Today" says what the new application in `docs/app/` does on 25 December 2026, read from code and running page. Whether it does so well for a researcher is open.

The numbers begin at US-56, because US-01 to US-55 belong to the published specification and appear in its tests, its code and its journal. From US-56 on each number stands for one story, and [What becomes of the published stories](#what-becomes-of-the-published-stories) says what happens to each old one.

Historian of a correspondence. They start from a person or an exchange, look for the letters that matter, and read them in the edition. The study of the pause with D'Ovidio and the usability test in [research-questions.md](research-questions.md) describe this way of working.

Historian of a discipline. They follow a topic, a claim or an object through the letters of many people and delimit who took part. The other three studies on Schuchardt's letters, on a reception, a circle and a trace, are of this kind.

Editor of letters. They prepare or maintain an edition and look at its metadata as a whole, to find what is missing or inconsistent before others rely on it. No source read so far describes this work, so the persona is an assumption of the agent, drawn from the readers named in [project.md](project.md#who-it-is-for).

### Everything about one person

What does a holding contain about a person, and what did others write about them? The work ends with a list of letters to read. A list that misses letters costs trust.

#### US-56 Letters from, to and about a person

*As a historian of a correspondence, I want to find all letters from, to and about one person, so that I can decide which of them to read.*

Acceptance criterion: for a person they know, the researcher reaches the letters they wrote, the letters they received and the letters of others that mention them, each group with its number, and can tell mentions from participation.

Status: proposal (agent), 2026-12-24. It takes up US-49, which the operator had commissioned for the published version.

Today: met. The letters of a person and those that mention them are two choices and cannot be opened as one list. Persons who are only mentioned are found by the search and named as such.

Derivation: FR-05, [page of a holding](design.md#page-of-a-holding), counting rules 2 and 4 in [data.md](data.md#counting-rules).

### The reception of a claim

How did a field receive a thesis or a book? The judgements stand in letters of third persons, and reviews in print complete them. The situation shows that mentions alone miss letters. The letter to Jespersen on Gabelentz is found through its topics only.

#### US-57 Judgements after an event

*As a historian of a discipline, I want to find what others wrote about a person or a subject from a certain date on, so that I can weigh their judgements against each other.*

Acceptance criterion: from a year on, the researcher reaches the letters by others that mention a person and those on a topic, both in the order of their dates, and learns that mentions are recorded incompletely.

Status: proposal (agent), 2026-12-25. It takes up US-51.

Today: met. A period combines with mentions and with topics. Beside the letters that mention a person stands the number of letters without any recorded mention, and the help says that most editions record mentions only in part or not at all.

Derivation: FR-03, FR-05, core questions 3 and 4.

### An exchange and its pauses

Did an exchange break off, did it rest, or are letters lost? The figure can show the pause, and only the letters can explain it.

#### US-58 The course of an exchange

*As a historian of a correspondence, I want to see how an exchange begins, thickens, pauses and ends, so that I can decide where in the letters to look for reasons.*

Acceptance criterion: the researcher names beginning, longest pause and end of an exchange and opens the last letter before the pause and the first one after it.

Status: proposal (agent), 2026-12-24.

Today: met. The pause is named with its two days from half a year on. In a holding without a central person the rows of a chosen person are those they exchanged letters with, and a click opens the letters between both.

Derivation: FR-04, FR-05, counting rule 9 in [data.md](data.md#counting-rules).

#### US-59 The side that survives

*As a historian of a correspondence, I want to know which side of an exchange the holding contains, so that I do not take a missing side for silence.*

Acceptance criterion: for an exchange with one recorded side, the researcher says which side the holding contains and that the letters of the other side are not in it.

Status: proposal (agent), 2026-12-24.

Today: met. The empty side of the figure reads "keine verzeichnet", in a row only "keine". Where all letters of a holding go in one direction, as with the letters to Goethe, the line below the map names the missing side.

Derivation: FR-03, FR-04, core question 2.

#### US-60 One pause among many exchanges

*As a historian of a correspondence, I want to compare a pause with other exchanges of the same years, so that I can judge whether it concerns these two people or many.*

Acceptance criterion: for a pause they have found, the researcher names other exchanges that rest in the same years and some that continue.

Status: proposal (agent), 2026-12-25. It takes up US-52.

Today: partly. All persons stand as rows on one time axis. Rows are ordered by number alone, a row does not name its pause, and in a large holding the comparison is by eye.

Derivation: FR-04, core question 1, [guiding idea](design.md#guiding-idea).

### A letter in its context

Why does a letter say something in this way? The letters around it help, those of the same exchange and those written to others in the same days.

#### US-61 The letters around one letter

*As a historian of a correspondence, I want to know what was written shortly before and after a letter, to the same person and to others, so that I can judge whether a statement depends on its addressee.*

Acceptance criterion: from an open letter the researcher reaches the letter before and after it in the same exchange, the letters to and from others in the same days, and the letter itself in the edition.

Status: proposal (agent), 2026-12-24.

Today: met where a letter is dated to the day and the source gives an address in the edition.

Derivation: FR-07, core question 5.

### A circle around a topic

Who belonged to a circle, who stood at its margin, and who is only mentioned? The researcher decides this from the letters. The numbers prepare the decision.

#### US-62 The share of a topic in an exchange

*As a historian of a discipline, I want to know for each correspondent how much of their exchange concerns a topic and in which years, so that I can delimit the core of a circle from its margin.*

Acceptance criterion: for a topic the researcher names the correspondents with most letters on it and those with the highest share, reads for each the number of all their letters and of those without a recorded topic, and says in which years the topic appears with them.

Status: proposal (agent), 2026-12-24.

Today: partly. With a topic chosen, persons stand with their letters on it by year and by side. The enlarged persons add the share, the letters without a topic and all letters of each, and order by number or by share. Persons who are only mentioned in letters on the topic are not listed.

Derivation: FR-03, FR-05, core question 4, counting rule 7 in [data.md](data.md#counting-rules).

#### US-72 When topics arise

*As a historian of a discipline, I want to see in which years the topics of a holding arise and fade, so that I can choose the circle and the years worth pursuing.*

Acceptance criterion: the researcher names a topic that appears late or fades early, with its years, and says how many letters have no topic.

Status: proposal (agent), 2026-12-25. It takes up US-44. No study read so far begins with this question.

Today: met where a holding records topics. They stand as rows on one time axis, ordered by number only.

Derivation: FR-01, FR-05, core question 4.

### A trace through many letters

Where did an object go, and who had it when? The letters that answer this belong to several persons and topics, sometimes to several holdings.

#### US-63 Letters from several searches kept together

*As a historian of a discipline, I want to keep letters from several searches together and return to them, so that I can follow one trace through the letters of different people.*

Acceptance criterion: the researcher collects letters from two searches, finds them again after closing and reopening the browser, ordered by date within each holding, and opens each in the edition.

Status: proposal (agent), 2026-12-24.

Today: met within one browser for up to 2,000 letters, with letters of an own file only until the page is closed. A collection saved as CMIF can be opened again as an own file. A note on a letter and a mark for letters already read do not exist.

Derivation: FR-08, [page of a holding](design.md#page-of-a-holding).

### Working on with the letters found

In every situation the work goes on outside the application. The researcher cites, counts, or shows someone what a conclusion rests on.

#### US-64 A selection for one's own analysis

*As a historian of a discipline, I want to take the letters I have chosen into my own tools with all their recorded data, so that I can count and compare them under my own definition.*

Acceptance criterion: the researcher saves a selection, opens it in a spreadsheet, finds as many rows as the application named letters, and can lead each row back to its source.

Status: proposal (agent), 2026-12-25. It takes up US-21 and US-22.

Today: CSV, JSON and CMIF are saved, and a script compares their letters with the selection. No spreadsheet program has been tried, so the criterion is open.

Derivation: FR-08.

#### US-65 A selection for someone else

*As a historian of a correspondence, I want to show colleagues exactly the letters I am looking at, so that they can check what I conclude from them.*

Acceptance criterion: a colleague opens the link in another browser and sees the same holding, the same selection and the same number.

Status: proposal (agent), 2026-12-25. It takes up US-20.

Today: met, except for an own file, which no link can contain. The copies of editions exist only locally until the release (D-04).

Derivation: FR-08, [addresses](architecture.md#addresses).

### What the record shows and what it lacks

Every number raises the question whether it shows what happened or what has survived and been recorded.

#### US-66 Gaps of a holding

*As an editor of letters, I want to know which letters of my holding lack a date, a place, a person or a topic, so that I can decide what to check before others rely on it.*

Acceptance criterion: the editor names the number of letters without year, without place, without coordinates, without sender or recipient and without topic, and opens the letters behind each number.

Status: proposal (agent), 2026-12-24.

Today: met. The panel of sources lists the letters without year, place, coordinates, place of receipt, sender, recipient, topic, language and mentions, and the persons without an authority number, each number with the way to its letters. What a holding lacks altogether also stands in one line below the map.

Derivation: FR-03, core question 7, [uncertainty](data.md#uncertainty).

#### US-73 How certain a date or a place is

*As a historian of a correspondence, I want to know whether a date or a place stands on the letter or was inferred by the edition, so that I can judge how far a conclusion may rest on it.*

Acceptance criterion: at an open letter with an inferred date or place, the researcher says which of the two is inferred.

Status: proposal (agent), 2026-12-25. It takes up US-39.

Today: met. An inferred date and place stand in brackets, and the open letter names what the edition inferred and what it marks as uncertain, sender and recipient included. Many files do not record the difference, and some mark every value of every letter as inferred.

Derivation: FR-03, [uncertainty](data.md#uncertainty).

### Where letters were written and where they went

From where did people write, how does that change, and where did the letters go? No situation in the sources begins with this question, so the two stories stand on a weaker basis than the others.

#### US-67 Places of writing over the years

*As a historian of a correspondence, I want to know from where a person wrote in which years, so that I can relate letters to stays and journeys.*

Acceptance criterion: the researcher names for a person in which years they wrote from which main places, and for how many letters no place is recorded.

Status: proposal (agent), 2026-12-25. It takes up US-41, which the operator had commissioned for the published version.

Today: partly. The map follows person and period, and a chosen place shows its years. Places as rows on one time axis exist only in holdings coloured by place.

Derivation: FR-01, FR-05, core question 6.

#### US-68 The ways between two places

*As a historian of a correspondence, I want to know between which places letters went, so that I can relate the letters to what else connected these places, such as travel, trade or war.*

Acceptance criterion: in a holding with places of receipt the researcher names the main destinations of one place with their numbers and the direction of the letters, opens the letters of one way, and says how many letters have no place of receipt.

Status: proposal (agent), 2026-12-24.

Today: partly. Holdings that name places of receipt show the ways, the Schuchardt archive names none. A test reader, a language-model agent, was unsure of the direction ([evaluation.md](evaluation.md#whether-the-ways-are-read)).

Derivation: FR-12, counting rule 11 in [data.md](data.md#counting-rules).

### The way to a holding

A researcher first has to find letters and to judge whether these can answer the question.

#### US-69 Editions with letters of a person

*As a historian of a correspondence, I want to know which published editions contain letters from or to a person, so that I can decide where to look.*

Acceptance criterion: for a person they work on, the researcher names the editions with the number of this person's letters in each, and opens one of them.

Status: proposal (agent), 2026-12-25. Operator, 24 December 2026, asked for all holdings of correspSearch to be open to choice (FR-11).

Today: met for the editions listed by correspSearch. The letters of one person from all of them can be opened together, each with its edition and licence.

Derivation: FR-11, [entry page](design.md#entry-page).

#### US-70 What a holding can answer

*As a historian of a correspondence new to a holding, I want to grasp its extent in time, space and persons, so that I can judge whether it can answer my question.*

Acceptance criterion: without a click the researcher names the period, the main places of writing and the main correspondents, and what the holding does not record.

Status: proposal (agent), 2026-12-24.

Today: built. A part without data disappears (FR-06), and two lines below the map name the largest gaps and what the holding does not record (FR-03). No test has put this criterion to a reader.

Derivation: FR-01, FR-03, FR-06.

#### US-71 One's own unpublished letters

*As an editor of letters, I want to explore a file of my own without giving it away, so that I can look at letters that are not yet published.*

Acceptance criterion: the editor opens a CMIF file from their computer, reaches the same parts as for a published holding, and finds stated that the file stays with them. That no request passes on its content is checked by script.

Status: proposal (agent), 2026-12-24. Operator, 24 December 2026, asked that other CMIF data can be loaded (FR-11).

Today: met, for one file and for several opened together.

Derivation: FR-06, FR-08, FR-11, NFR-04.

### What the epics leave out

Choosing, sorting, enlarging, going back and changing the language belong to every story and are requirements (FR-05, FR-09, FR-10, FR-13, NFR-01). Teaching is named as a use in [project.md](project.md#who-it-is-for), and no document says what teachers would want to do, so it has no story.

### What becomes of the published stories

`knowledge/specification.md` stays as it is until the release, because it describes the version that is online. When the redesign is merged, this document takes its place, the old one is deleted after the operator's yes ([loss-list.md](../../research-artefacts/redesign-2026-12/loss-list.md)), and this list stays as the key to the old numbers in tests, code and journal. The assignment is a proposal of the agent. US-01 to US-39, US-41, US-49 and the direction of the search for published letters were accepted or commissioned by the operator, so dropping one of them needs the operator's yes before the release.

| Published story | What becomes of it |
|---|---|
| US-01, US-38 | US-71 |
| US-02 | FR-08 without a story of its own |
| US-03, US-46 | dropped, their start page is gone. The archive stands on the entry page as example |
| US-04, US-05, US-27, US-40 | US-70. What a holding records is no longer visible before it is opened (US-40) |
| US-06, US-41 | US-67, for places of receipt US-68 |
| US-07 | FR-05, a chosen place shows who wrote from there |
| US-08 | US-66 |
| US-09, US-10, US-49 | US-56, for two persons who are not central US-58 |
| US-11, US-42 | dropped as a view. Around one person the network repeats the list of correspondents. Lost are the connections in holdings without a central person and the way from a person to the third persons their letters mention |
| US-12, US-15, US-16, US-18, US-19, US-26, US-43, US-47, US-48 | no story, they describe operation and are covered by FR-05 and FR-13 |
| US-13 | FR-07. Mentioned places are not shown |
| US-14, US-50, US-53 | US-61 |
| US-17, US-24, US-25, US-54 | US-62 |
| US-20 | US-65 |
| US-21, US-22 | US-64 |
| US-23, search for published letters (no number) | US-69. The link from a person to correspSearch is not built |
| US-28, US-32, US-34 | dropped. The list by date and the figure of the years remain, a calendar of single days does not |
| US-29, US-30 | dropped, the new application asks Wikidata nothing |
| US-31 | US-58, and the position of a letter within its exchange in US-61 |
| US-33 | dropped, the operator took the research paths out of the interface on 14 November 2026 |
| US-35, US-36, US-55 | US-63. Gone are the guidance by a research question, collecting persons and places, and sharing a collection by link. A note on a letter and a mark for letters already opened are not built |
| US-37 (elements), US-37 (exchanges in the archive), comparison of two exchanges (no number) | dropped as a view. Lost are the comparison of two persons by topics, languages and shared correspondents, of two places or periods, and of direction in one year. Rows on one axis remain (US-60) |
| US-39 | US-73. Filters by features such as postmark or address are dropped |
| US-44 | US-72 |
| US-45 | waits for the letter model of GOSSIP ([project.md](project.md#relation-to-other-work)) and is written anew when its format exists |
| US-51 | US-57 |
| US-52 | US-60 |

## Range of functions

Built in `docs/app/` and checked by script on 25 December 2026: the entry with all listed editions (FR-11), the page of a holding for every kind of holding in the table above (FR-01 to FR-07), enlarging and closing (FR-09), header and footer (FR-10). An own file, a web address and a copy can be opened, and every state has a link.

Added the same day: the choice of several persons, topics, places or languages, sorting of the list, collecting and export (FR-08).

Added the same day as well: the ways between places of writing and of receipt (FR-12), checked against an independent count of every pair of places in two holdings, and the help. The translation of old addresses exists and takes effect with the release.

Added last on that day, to close the gaps against the published version: the letters between any two persons, the share of a topic with each person, several files or the letters of one person from all editions as one holding, the numbers of everything missing in the panel of sources, and the values an edition inferred.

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
- Effect: five of five blind viewers, all language-model agents, preferred draft A to the published page ([evaluation.md](evaluation.md#comparison-with-the-published-start-page)). The operator has seen the draft beside the published page and answered with further requirements (FR-09 to FR-11). On 25 December 2026 the operator agreed to go on building on these pages, which is no acceptance of the design.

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
