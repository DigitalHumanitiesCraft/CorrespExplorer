---
title: Design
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
related: [project, research-questions, specification, data, architecture, evaluation, plan]
---

# Design

This document describes the interface as it is built in `docs/app/`, the reasons for its form, what readers understood, and the operator's feedback in their own words. The design was chosen by the agent. The operator has seen both built pages and agreed on 25 December 2026 to build on them. The finished application is not yet accepted. What the application has to do stands in [specification.md](specification.md).

The application has two places. The entry page shows all editions, the page of a holding shows its letters. Both are one document with a header and a footer of one line each.

## Entry page

Question: which published letters are there, and when were they written?

| Part | What it does |
|---|---|
| Figure | Each edition is a form along time, as thick as its letters of the year. Editions around one person carry the name of that person. The largest have ink blue and a name, the others are pale and speak when pointed at |
| Left column | number of letters and editions, the letters without a definite year, one search field for persons, editions, years and web addresses, opening of an own file, one example |
| An edition | title, persons, provider, licence and one button. Where neither the server nor a copy lets a browser read the file, the page says so in place of the button |

The form comes from the second of two drafts, scale, title, search field and note on files from the first. Of three fresh readers two had preferred the second.

Of two named forms the one with more letters of a definite year stands nearer to the time axis, or less than a line of text (20 px) farther from it. The help says so. Viewers read the height as a rank before it was one, so the page now keeps to that reading. Without the tolerance three names would not fit, among them Leibniz with the number of letters without a year. The pale forms fill the space above the named ones, and their height means nothing.

## Page of a holding

Question: when, from where, with whom and in which languages was written, and by which side?

| Part | What it does |
|---|---|
| Figure of the years | letters from the central person above the line, letters to them below, divided by language, with the numbers of both sides beside the line at its end, marked by arrows up and down. What it cannot show is one line of numbers below it after a choice, letters without a year, letters between other people, letters without sender or recipient, and the few before or after the axis. On the undivided page the letters without a year stand in the lines on missing details instead, unless most letters lack one. When few letters are shown each is a tile of its own that opens the letter. Two handles with typed years stand at the ends of the axis. In an exchange of two a bracket names the longest pause and its two days |
| Rows of persons | the same figure in small for the persons with most letters, on the same axis, with both numbers, ordered by their sum. Beside an open list fewer persons with one number, and for a chosen person the number of letters that mention them |
| Map | places of writing as circles by number, divided by the same colours, with a second map for the rest of the world where more than 25 places or a tenth of the letters lie there. Where the holding names places of receipt, the ways of the letters as curves, and rings for places that only received. Below it stand the letters outside the frame and two lines on missing details, and after a choice the letters without a point or a place of receipt |
| Languages, topics | a bar with numbers, the most frequent topics as rows on the same axis, and the number of letters without a topic |
| List and letter | appear in the lower left after a choice. The large list can be sorted by date, person, place and language. A letter shows date, places, topics, the letters before and after, the way to all letters of the days around it, and a button to the edition |
| Help | a panel over both pages with every sign as a small picture, the counting rules, what happens with own files, and the links to imprint, feedback and source code |
| Sources | a panel over both pages with origin, licence and date of the copy, the numbers of letters that lack something, each leading to them, and the ways of saving |
| Collected letters | a panel over both pages. Letters of several holdings are kept in the browser and saved as CSV, JSON or CMIF, letters of an own file only until the page is closed |

Rules that hold on it:

- A link that stands alone is underlined. Values in lists, keys and rows have no line at rest, because a line under every value was a pattern of its own (operator, 25 December 2026). Under the pointer or the keyboard the row gets a light ground or the line. On the phone, where nothing answers a pointer, the names of persons and topics keep their line.
- One number leads the page. After a choice it reads "447 von 11.576 Briefen" above the map, and the second number leads back to the whole holding.
- In the small list date and place stand together before the names, as in the head of a letter. Behind the names a place would read as that of the recipient. The large list has a column for each. A column for the place in the small list would add one text to every row and exceed the limit of 70 texts.
- A click chooses, and all parts follow at once. The chosen values stand as chips that take them away. Choosing the same again, Escape and the back button undo it. Steps from letter to letter are not steps of the history, so one step leads from any letter to the list.
- Every part opens large in place and closes again with the choice kept.
- The word "Farbe" before the bar says what colour stands for. Colour means language. Where one language has nearly all letters or fewer than half name one, colour means the place of writing, from a palette of its own. Where fewer than half have a place either, everything has one colour and the bar is absent.
- Persons, places and languages stand by number, largest first. The remaining and the missing ones come last.
- In the start view the height of a row grows with the root of its largest year, so that small exchanges stay readable. Within a row all years have one scale. Heights of two rows cannot be compared there, so no scale is written beside them. The enlarged rows and the phone have one common scale.
- A row of the start view keeps the two most frequent colours of its letters, and all others are grey, named above the rows as the remaining languages or places, with the word of the key. It is the same grey as that of the remaining values in the large figure, because two greys were not told apart. The words above the rows are needed, since the grey of a row also holds values that have a colour in the large figure. Among chosen letters and in enlarged rows every colour is shown, because a colour left out could then be that of most letters.
- Letters without the central person are in no bar and are counted below the figure. Chosen there, the figure and the rows show exactly these letters, without sides.
- A year typed in full takes effect at once. An open letter always fits the choice above it, and a step to a letter outside gives up the part of the choice that does not fit. With one direction chosen no pause is named.
- On the enlarged map every name has its number.
- Without a central person the figure has no lower side until a person is chosen. With two persons their exchange fills the page.
- Several persons, places, topics or languages are joined with a plus at the other values once one is chosen. Values of one kind widen the choice, values of different kinds narrow it.
- A hit of the search acts like a click. It replaces its own kind and keeps the rest, and its number is what the click opens within the present choice, zero included.
- A pause lies between two letters dated to the day, and no less exactly dated letter may possibly lie between them. It is named from half a year on. Letters without a year stay visible beside it.
- A part without data does not appear. Two testers could not tell a holding without topics from one that hides them, so the undivided page names in one place below the map what is missing. The first line has the letters without a year and the largest other gaps, three at most, and says when there are more. The second names what no letter of the holding has. Both lead to all numbers in the panel of sources. Letters without a year come first, because the figure of the years leaves them out without a mark.
- Above two columns of a row stand "erhielt" and "schrieb", said from the person of the row. "von" and "an" with arrows, the words beside the large figure, were built and taken back, because all four viewers first read "von 289" beside a name as letters from that person. A single column has the name of the central person, "an Goethe", which nobody misread.
- Where one side of the figure is too low for the first step of the scale, its smaller number stands on both sides, so that one scale is seen.
- What stands over a page, the collected letters and the sources, leaves the choice under it untouched.
- Years far from nearly all letters stand as a number beside the axis, so that a few letters do not press the others together.
- Countries and regions get no point. Their letters are counted below the map. Many small regions are one number there, because naming each gave fourteen names for 22 letters. Few or large ones, and all on the enlarged map, are named.
- A way is wide at the place of writing and narrow at the place of receipt, has the colour of most of its letters and bends to the right of its direction, so both directions between two places stay apart. Its width and its strength grow with the root of its letters. The first drawing gave all ways one strength, and Lavater with more than 20,000 letters was one dark patch.
- The overview shows ways only where at least half of the letters name a place of receipt. Below that a few lines would look like the whole. The enlarged map shows them in every holding that has any.
- Beside a chosen place its destinations bear their names and the number of letters that arrived there, and the name leads to these letters. A chosen way brings both its ends into the frame.

### What viewers said

Two fresh viewers, both language-model agents, compared the built page for Schuchardt with the published overview on 25 December 2026, in changing order and without knowing which was which. Both preferred the new page, for the direction of letters, the languages on the map and the names for what is missing. Both named the same weak points. What was changed because of them stands in the second column.

| Criticised | Answer |
|---|---|
| No visible way to the list of letters | a link word beside the number of letters |
| Names of persons do not look clickable | underlined like every other link, taken back on the desktop the same day at the operator's word |
| "Regionen" and "ohne Koordinaten" are not understood | one plain label for letters without an exact place |
| "Baskisch" as a topic is read as the language of letters | marked as a language that is written about |

The viewers also found that the published page did better with a menu that names persons, places, time and topics, with eight persons, a course over time for each topic, visible handles for the years, and export. All but the menu were added afterwards, at the price of a denser start view with eleven small figures instead of four. The stacked chart without direction is still understood faster.

Five further viewers compared the denser page the same day for three holdings ([evaluation.md](evaluation.md#comparison-with-the-published-start-page)). All preferred it and all found the published page calmer.

| Criticised by all or most | Answer |
|---|---|
| colours of the places heavy and ugly | new palette of violet, orange, turquoise, wine red and lime |
| order does not follow the numbers shown | ordered by number |
| "25 andere" in the rows | left out, the letters stand beside the figure |
| the block without a year looks like a stray piece | a column on the axis, later a number below it |
| one empty box for two meanings | two marks, later two numbers below the figure |
| "Sprachen" above the bar of places | after the bar, as a line of its own |
| colour means language in one holding and place in another, and nothing says so | only the word before the bar says it, named again in every later round |
| names cut off | not named in the three later rounds |
| Leipzig coloured but not on the map | found by its name ([data.md](data.md#coordinates)) |
| up and down understood late | the words stand at the line with arrows |

### Drafts before it

Three drafts were made by designers who did not know of each other's work, with the letters of Schuchardt, Goethe, Brentano, and Gauss and Bessel. Draft A, one time axis with the map beside it and one colour per language, was first in all five rankings in sum and is what was built. From draft B, in which the map fills the page and lines lead from persons to places, came colour by place where languages are missing. Draft C, smooth silhouettes, suggested values between years.

## Guiding idea

The idea of the first concept lives on in the figure of the years and in the rows. This section and the next record it, because the reasons against other forms still hold.

The application is one picture, the score of the correspondences. Time runs from left to right, always. Every exchange is a line. Letters from the central person stand above the line, letters to them below it. Every letter is one mark. A reader sees at once who wrote for decades, who for one summer, where an exchange pauses and which side has survived.

The same picture serves three distances. From afar it shows the whole holding as years and the largest exchanges. After a choice it shows the exchanges in which the chosen letters lie. Close up it shows the days around one letter. Nobody changes to another view with other rules, because only the period and the rows change.

| Distance | Sketch | Question of the view |
|---|---|---|
| Whole holding | `idea-2-revised-start.png` | With whom did this person write, and when? |
| Choice, here the topic Basque | `idea-2-revised-topic.png` | In which exchanges and when does this appear? |
| One letter | `idea-2-revised-letter.png` | What surrounds this letter? |
| Rows by place, with the map | `idea-2-revised-places.png` | From where was written, and when? |

### Why this idea

Two critics and a reader without prior knowledge, all language-model agents, judged three ideas on 24 December 2026. Both critics recommended the rows, and both rejected the first idea as a frame.

- The field of letters, one surface on which every letter is a mark and rearranges by time, place, person or topic, was the hypothesis of the brief. It fails on this material. In the archive 4,584 letters have several topics, so one mark would have to split, and 4,941 have none, so marks would vanish. Graz covers its neighbours on the map. Published studies of animated transitions tested the following of single marks or one group among at most about 600 marks (Heer & Robertson, 2007; Rodrigues et al., 2024). What survives of the idea is that a letter keeps its identity and that the chosen letters always stand beside the figure.
- The rows show beginning, pause, end and one-sidedness together. The shared gap of Lacombe and Urquijo during the First World War is visible without a click.
- The circles around one letter have no first picture, because someone has to choose a letter first. As the closest distance of the rows they work.

The form has precedents. CoCo shows the ten largest correspondences as rows of letter dots coloured by direction (Tuominen et al., 2022), and LetterSampo gives a pair two lanes (Hyvönen et al., 2022). A probable further precedent, the chapter "Chronologies of the Republic of Letters" in Hotson and Wallnig (2019), has not been read, so nothing is claimed as new. The sources read do not show the use of the rows as the whole application, one size for every letter, the marked missing side and the passage into the days around a letter. No source tests such a figure with historians, so Phase 3 and Phase 6 have to.

### Objections and answers

| Objection of the critics | Answer in the concept |
|---|---|
| A thousand rows on one screen are texture | Rows stay readable and scroll. A narrow strip at the edge shows all exchanges and the position within them |
| Stacks were cut at seven letters, which invented a plateau for Spitzer | One letter has the same size in every row of a view. The row grows with its busiest quarter, and nothing is cut |
| Choosing rows by size hides 105 of 125 correspondents with the topic Basque | A choice orders the rows by the number of chosen letters and says how many rows there are |
| Letters without a topic look like letters on other topics | Three tones: chosen, other topic, no topic recorded |
| An empty half reads as silence | The row says "only letters to Schuchardt", and the help says that the holding records no others |
| Letters dated to a year stood in July like exact ones | They are hollow marks as wide as the month or year. Letters without a year are a number at the end of the row |
| Persons only mentioned have no row | Search finds them. Choosing one marks the letters that mention them in the rows of those who wrote them |
| Finding one person means scrolling | The search field is always there and pins the row on top |
| Two zoom directions with one wheel confuse | The wheel scrolls the rows. The period changes only by dragging in the year band, by typing two years or by opening a letter |

### What a first reader understood and what not

A reader without prior knowledge saw the four revised sketches on 24 December 2026. The reader found the wartime pause, concluded nothing from it that the data do not show, stated that Spitzer's empty side proves no silence, and read pale marks as letters without a topic. These points remained and are requirements for the first slice.

- Nothing looked clickable. Names, bars, marks and circles need a visible sign that they can be chosen.
- The empty side still tempts a hasty reader to conclude "never replied". The reservation has to stand at the row.
- The share and the number of a topic lead to different persons, Webster with 55 of 55 letters and Urquijo with 142 of 521. The order by share has to be available, and both numbers have to be seen together.
- The map was the weakest part. Large circles cover small ones, and names collide. It needs its own solution before it is built.
- The words that explain above and below the line looked like a remark on the first person.
- A list entry with the addressee and the place side by side reads as if the addressee lived there.
- The most inviting picture was the one around a single letter, because it leads to a text. The first screen should make that path visible.

The last sketches already answer the points on wording, map labels and the sign for names. They have not been shown to another reader.

## The first slice

Built on 24 December 2026 for the Schuchardt archive alone and replaced on the next day. It showed rows of exchanges, a year band and a list. It lost against the published overview at first sight, because map, languages and a clear centre were missing, and its sentences explained what the figure should have shown. The last state is commit `03ff18f`.

### What readers and testers showed

Three fresh readers saw only a picture of the first screen, first in one version, then three others in the revised one. All six named the central person, the meaning of a box, who wrote and who received, and the beginning, longest pause and end of the exchange with Lacombe within two years. Two testers solved eleven tasks, two others repeated seven of them after the changes. The answers stand in `verification/evaluation/results/tasks-slice-2026-12-24.json`.

Changed because of them:

- "289 von, 235 an Schuchardt" became "Schuchardt schrieb 289, erhielt 235", and "erhalten" became "überliefert", because it can also mean received.
- The strip on the right was the least understood part. Its caption now names the exchanges and the meaning of the frame. The new wording has not been shown to a reader.
- A topic is found by its name in the interface, so that "Portuguese" leads to "Portugiesisch". Places are not yet found by their English names.
- The numbers by decade stand beside the letters with a recorded topic, and the line above says so. Two testers had worked these shares out by clicking every decade.
- A chosen person whose exchange survives from one side only is named as such above the figure.
- The letters before and after an open letter name their writer.
- The search reads periods such as "1915 bis 1918" and "10 to 16 July 1884".
- With an open letter the year band gives way, because readers took its bars for the days below it.

Kept although readers asked about it: the years stand to the right of their line, the frame around a letter without an exact day is wider than a box, and the name of the application is not explained on the screen. These belong in the help of Phase 5.

### What viewers said of the page of 25 December 2026

Three further viewers, again language-model agents, saw only pictures of the calmer page, two for the desktop and two for the phone ([evaluation.md](evaluation.md#what-looks-clickable-without-lines)).

| Criticised | Answer |
|---|---|
| the light grey of the rows is explained nowhere (all three) | named above the rows |
| names give no sign on the phone (two of three) | underlined on the phone |
| no way back to all letters seen beside "447 von 11.576 Briefen" (all three) | the second number is underlined |

Two viewers of the corrected page and one of the ways followed on 25 December 2026, again language-model agents with pictures only.

| Seen | Answer |
|---|---|
| the way back is found by both, and both read the light grey as further places or languages | kept |
| on the desktop names, words of the key and numbers are still not read as clickable | under the pointer the whole key and the numbers of a row get their lines. Without the pointer the doubt remains |
| light grey ("weitere") and dark grey ("übrige") are not told apart | one grey for both |
| the curves are read as letters between places, width as number, colour as place of writing. The direction is read from the width with little certainty | the help names it, the tooltip writes it with an arrow |
| the rings are a guess | in the help |
| most destinations of a chosen place have no name | named with their numbers |
| the net behind a chosen way distracts | paler |
| search hint, last row and dates are cut on the phone | repaired, see [Phone](#phone) |

## Visual rules

- Position carries meaning first. Direction is above or below the line, colour is language or place and never both.
- Ink blue is text and links. The hues of languages and of places differ, so that no colour stands for a language in one holding and for a place in another.
- Six languages have one colour in every holding, German blue, French red, Italian green, Spanish yellow, English light blue, Latin brown. Another language with a twentieth of the letters or more takes one of two spare colours, violet or pale green, which belong to no language. The rest is dark grey and "ohne Angabe" sand everywhere. Places are too many for fixed colours and take theirs by number. No choice changes a colour. `explorer_check.py colours` tests this on five holdings.
- Brown is at least 13 from every other colour of the languages (OKLab, times 100, the three kinds of colour blindness included) and 8 from those of places, the spare colours 9 and 7.
- The five hues of places are at least 9 apart (OKLab, times 100) for people with red or green blindness, and 7 or more from every hue of a language. The smallest distance among the languages is that of green and blue for blue-yellow blindness, about 6.
- A position that encodes a value is never moved for legibility without a sign.
- The axis is unbroken. A year without letters stays.
- No line may be read as continuous contact. The base line of a row runs across the whole period, in the same pale tone in every row.
- No sentence calls a gap a deficit of the partner's data. The interface says "ohne Jahr" or "keine verzeichnet".
- Oblique and three-dimensional figures are excluded. In the space-time view 30 percent of clicks hit another place, and years were misread by nine years in the median.
- Type is Merriweather for titles and large numbers and Inter for everything else, in few sizes from 14 pixels, on white. The earlier versions used Lato on a cream ground.

## Motion

Motion shows where the chosen letters go when rows or period change. It takes less than a second, moves the chosen group and fades the rest, and never carries information that the still picture lacks. With reduced motion requested, the picture changes at once.

## Two languages

German and English have the same standing. The first visit follows the browser, and a visible switch keeps view and selection. Names of persons, places and topics, titles and quotations stay as the source gives them. Sentences are written for each language and use the correct plural, date and number forms. Lists sort by the rules of the chosen language.

## Phone

The parts stand below each other in one direction of scrolling. After a choice the list comes first, then figure, map, persons and topics. The search has a line of its own. Names stand above their bars, so the figure starts at the left edge and has the width to itself. The rows of persons end with a whole row, and the word above them leads to all.

## Accessibility

All links, tiles and circles can be reached with the keyboard, and each speaks its name and number. The list is the text alternative of every selection. Text reaches a contrast of 4.5 to 1 and graphic parts 3 to 1, except the deliberately pale rest, whose content the list and the numbers repeat. Targets are at least 24 by 24 pixels or have an equivalent of that size.

## What earlier versions did better

The right column is the concept of 24 December 2026. Not built are the lane for mentions, the order of places by longitude and the strip of all exchanges.

| Earlier view | Worth taking over | How it returns |
|---|---|---|
| Overview of v0.9.0, where year, circle, map and topics filtered one another | A choice in one part answered in all parts at once | the year band, rows, map and list share one selection |
| Two exchanges on one axis | The comparison is seen without reading | every pair of rows is this comparison |
| Single letters above and below the line in v0.9.0 | Each letter visible with its direction | the basic form of the whole application |
| Person profile | Letters from, to and about a person on one axis | an opened row with a third lane for mentions |
| Topic grid and places by years | Many rows on one time axis | rows by topic and by place |
| Start figure of v0.9.0 with one letter numbered through all figures | It shows what a single letter contributes to each part | an open letter is marked in every visible part at once |
| The label of a single letter in `d38b4c8` | Its place in the exchange, "66. von 174 Briefen zwischen beiden" | the open letter names its position in the exchange |
| Topics as ridgelines in `34fedd9` | A chosen topic also marked the letters it shares with other topics | with rows by topic, the chosen letters are marked in every row they belong to |
| Space and time seen from the front | Places in geographic order, each with its years | rows by place can be ordered by longitude |
| Letter calendar with a row for letters without an exact day | Missing dates can be chosen like dates | the number at the end of a row opens the undated letters |
| Circle around the central person | One picture of the whole holding | the strip of all exchanges, to be tested against the circle |

The images and the notes on every view stand in `research-artefacts/redesign-2026-12/earlier-views/`. Two faults seen there must not return. The basket stacked groups that overlap, so that 1912 showed almost 700 letters where the archive has 510. The comparison in the explorer shifted its rows against each other, so that equal years did not stand below each other.

The operator was asked which of these they valued and left the judgement to the agent.

## Sources

Read in full by research agents on 24 December 2026 according to their own statement. The main session has not reread them.

- Heer, J., & Robertson, G. (2007). Animated Transitions in Statistical Data Graphics. IEEE TVCG, 13(6), 1240–1247. https://doi.org/10.1109/TVCG.2007.70539
- Hyvönen, E., Leskinen, P., & Tuominen, J. (2022). LetterSampo. ACM Journal on Computing and Cultural Heritage, read as author's manuscript. https://seco.cs.aalto.fi/publications/2023/hyvonen-et-al-lettersampo-2023.pdf
- Rodrigues, N., Dennig, F. L., Brandt, V., Keim, D. A., & Weiskopf, D. (2024). Comparative Evaluation of Animated Scatter Plot Transitions. https://arxiv.org/abs/2401.04692
- Tuominen, J., et al. (2022). CoCo. CEUR-WS, 3232, 415–423. https://ceur-ws.org/Vol-3232/paper41.pdf

Four viewers of the gathered lines and of "von" and "an" above the rows, the same day, again language-model agents with pictures only, each with the version before beside it.

| Seen | Answer |
|---|---|
| "von" and "an" beside a name are read the wrong way round at first (all four) | "erhielt" and "schrieb" again |
| the gathered line is calmer (all four) | kept |
| letters without a year of Goethe and without a place of Brentano no longer named | the letters without a year and the largest gaps are always named |
| what no letter has stands among numbers | a line of its own |
| "…" does not say what follows | "weitere Lücken" |
| "weitere Sprachen" beside "übrige" for the same grey | one word |
| 50 above seems as high as 200 below | the same first number on both sides |

## Rückmeldungen des Operators

Verweise auf Dokumente, die es in diesem Ordner nicht gibt, etwa `atlas.md` und `testing.md`, meinen die älteren Dokumente unter `knowledge/`.

Rückmeldungen und Antworten zum Atlas bis zum 24. Dezember 2026 gelten einer Seite, die es nicht mehr gibt. Sie bleiben im Wortlaut stehen.

Die Sätze des Operators stehen hier wörtlich und vollständig, in der Folge, in der er sie gab, damit sie jeden Umbau überleben. Die Sätze vom 2026-11-14 stammen aus diktierten Eingaben, „Fuse“ ist als „Views“ zu lesen, „Staat“ als „Start“, Namen in eckigen Klammern sind ergänzt. Jeder Satz hat eine Zeile dazu, was daraus folgte und ob es am Bildschirm steht. „Am Bildschirm“ heißt bei den Einträgen vom November im Code am Stand `65ea4b8` vorhanden. Abgenommen hat der Operator nichts davon, seine Zustimmungen sind als solche genannt.

### 2026-12-25, zu zwei Änderungen der Startansicht

> Ja, beides

Antwort auf die Frage, ob zuerst „von“ und „an“ über die Zeilen kommen und die kleinen Restzeilen zusammengefasst werden und danach Phase 6 folgt. Maßstab: none. Folge: Die Restzeilen sind zusammengefasst. „von“ und „an“ standen über den Zeilen und wurden zurückgenommen, weil vier von vier Betrachtern sie zuerst falsch herum lasen. Am Bildschirm noch nicht gesehen.

### 2026-12-25, beim Schließen der Lücken

> Lücken zuerst schließen

> jetzt fidne ich schaut es wirklich gut aus

Der erste Satz legte die Reihenfolge vor Phase 6 fest, der zweite galt der Seite während dieser Arbeit und ist keine Abnahme. Maßstab: none. Folge: Die Lücken sind geschlossen, ohne dass die Startseite dichter wurde. Was ein Bestand nicht verzeichnet, steht in einer Zeile unter der Karte, alle Zahlen dazu in „Quellen und Lizenzen“. Am Bildschirm noch nicht gesehen.

### 2026-12-25, zur ruhigeren Seite

Diese Sätze schrieb der Operator in einer anderen Session. Sie wurden von dort weitergegeben, und der letzte wurde in deren Verlauf nachgelesen:

> ich finde die neue seite ganz gut. welche optimierungen siehst du?

> sprachen sind zu viel unterstrichen? was ist wenn es keine sprach info gibt?

> einheitliche und durchdachtw peojekt übergreifende farben sinnvill

> sonst gut odee?

> ich meinte farben nur innerhalb correspexplorere

> ja, gib der CorrespExplorer-Session den Auftrag

Folge: Der Auftrag umfasste sechs Punkte und dazu feste Farben und weniger Striche. Umgesetzt sind der Schreibort beim Datum, zwei Farben je Zeile, eine Zeile mit Zahlen statt Säule und Kästen, eine führende Zahl nach einer Wahl, das Wort „Farbe“ vor dem Balken, feste Farben für sechs Sprachen und Werte ohne Strich in Listen und Legenden. Die Namen der blassen Linien auf der Startseite erschienen schon vorher unter Zeiger und Pfeiltasten. Ohne Angaben zur Sprache steht die Farbe für den Schreibort. Eine Abnahme oder Freigabe ist das nicht.

### 2026-12-25, zu den beiden eingebauten Seiten

Vorgelegt waren die Startseite, das Hugo Schuchardt Archiv neben der veröffentlichten Übersicht und ein geöffneter Brief, dazu die Liste dessen, was noch schlechter ist, mit der Frage, ob auf der neuen Gestaltung weitergebaut werden soll:

> Ja, weiterbauen

Folge: Die Gestaltung ist die Grundlage der weiteren Teile. Zuerst kommen Themen im Zeitverlauf, mehr Personen und die Wahl der Jahre, danach Sammeln, Export und alte Links. Eine Abnahme der fertigen Anwendung oder eine Freigabe zur Veröffentlichung ist das nicht.

### 2026-12-24, zur Ortstabelle

Auf die Frage, ob die Datei allCountries.zip von GeoNames heruntergeladen und daraus die Ortstabelle gebaut werden darf:

> Ja, herunterladen

Folge: Die Tabelle liegt in `docs/app/data/places.json` (data.md, Coordinates).

### 2026-12-24, zu Kopien der Editionen und zu den Entwürfen der Startseite

Auf die Frage, ob die 512 gelisteten Dateien einmal heruntergeladen und ausgezählt werden dürfen:

> Ja, herunterladen

Auf die Frage, ob für die gesperrten Editionen mit freier Lizenz fertige Kopien in die neue Anwendung dürfen, vorerst nur lokal:

> Ja, lokal aufnehmen

Danach:

> zeig mir die startseiten entwürfe wenn sie fertig sind

Folge: Die Kopien liegen in `docs/app/data/editions/` und bleiben außerhalb von Git (D-04 in specification.md). Die beiden Entwürfe stehen unter Entry page.

### 2026-12-24, zum besten Entwurf neben der alten Startseite

> zeig mir den besten entwurf neben der alten startseite

Vorgelegt waren die veröffentlichte Startseite, Entwurf A vor seiner Überarbeitung und Entwurf A nach der Wahl von Lacombe, mit der Frage, ob es in diese Richtung gehen soll:

> kann man das so machen dass man jeder view auch groß machen kann? also dass es nur eine single page applikation gibt.
>
> und einen header und footer small. udn dass man dann wieder zru start seit ekommt. weil man mussj aander cmif daten laden könne udn das man auch über corresp searck alle bestände explorern kann auswähöen und dann kommt man ins corresexplorer ui

Folge: FR-09 bis FR-11 in specification.md. Entwurf A wird darum erweitert. Die Startseite, die er am selben Tag streichen ließ („kann ganz weg“), kommt damit in anderer Form zurück, als Ort der Auswahl eines Bestands. Eine ausdrückliche Zustimmung zur Gestaltung von Entwurf A ist das nicht.

### 2026-12-24, zum ersten fertigen Ausschnitt

Vorgelegt waren fünf Bilder (Start, Thema, einzelner Brief, Start auf Englisch, Handy) und die lokale Adresse, mit der Frage, ob der Rest nach dieser Darstellung gebaut werden soll:

> Ja, so weiterbauen

Kurz danach, noch bevor weitergebaut war:

> also in einem prof ui ist so viel text udn es muss erklärt werdne was die seit emacht?

> aber warum ist das immer der fall? ich sag das die ganze zeit. hast du nicht den ui skill verwendet?

> aber wi ekönne wir das in den skilsl udn claude.md und global wirklich verbessern. udn das ziel sidn wirklichs exzellente ui und design

Stand: offen. Die Zustimmung gilt seit dem Einwand nicht mehr für die Texte der Oberfläche. Der Erklärsatz unter dem Titel, die Zeile „Schuchardt schrieb 289, erhielt 235“ an jedem Namen, „Alle Briefe je Jahr“, „Sortiert nach“ und die Beschriftung der schmalen Übersicht stehen noch am Bildschirm.

Auf den Vorschlag, die Regeln zu ändern und den CorrespExplorer danach neu zu gestalten, und in den Fragen dazu:

> wieso gibt es so viel eregelnP

> dann alle regelnkuratiern udn beim ui das schärfen damit zukünftig besser ui erzeugen udn dann corresp explorer DEUTLICH besser machen!

> zeig mri nochmald as aktuelle ui

> und das ist besser al das was wir hatten?

Auf die Antwort, dass die neue Startseite schwächer ist als die veröffentlichte und dieser Vergleich vorher nicht gemacht wurde:

> warum nicht?

> udn damit könen allem CMIF daten sinnvoll visualisiert werden?

> das nheißt du hast nie die mif daten angescahut ?

> als erzeuge nun einen plan wo du den correspexpolorer deutlich ingesamt verbesserst

Folge: Der Plan steht in plan.md, die Auszählung der Bestände in data.md, die Anforderungen stehen in specification.md. Drei Entwürfe für die Startseite sind danach entstanden und verglichen (Start page under revision). Dem Plan hat er in dieser Session nicht ausdrücklich zugestimmt. Eine andere Session gab ein Ja zu den Regeländerungen und zur Neugestaltung weiter.

### 2026-12-24, Antwort am ersten Halt

Auf die Fragen, welche der früheren Darstellungen etwas wert waren und ob B mit C die Grundlage wird:

> aber wieso muss ich das entscheiden. hast du nicht das exzellent begrpndete ui und tool geplabnt?

Daraus folgte die Entscheidung des Agenten für die Zeilen je Briefwechsel mit der Umgebung des einzelnen Briefs als nächster Stufe. Eine Abnahme der Entwürfe ist das nicht.

### 2026-12-24 abends, das ganze Werkzeug neu

Nach der Durchsicht der veröffentlichten Seite, zu Bildern einzelner Ansichten. Zum Kalender, der auf halber Höhe endete:

> das kann die flcöe besser nutzen!

Zur Zeitansicht mit zwei Figuren übereinander und den Links „Schreibrichtung je Quartal als Tabelle“ und „Briefe je Jahr als Tabelle“:

> warum is theri text
>
> warm gitb es heir oben udn unten eine visualisierung wie gehören die zusammen?

Zu einem Klick im Themenraster:

> was bringt es heier etwas anzu klicken:

Danach zum ganzen Werkzeug:

> ehrlkich gesagt. ich finde corresexplorer gut. aber ist das wirklichd as beste tool! ich denken die alten visaulisierungen waren schon viel ziel führern. ich habe das gefühl, das wir das ganze tool komplett neu machen müssen und es viel innovativer udn besser gestalten sollten. es ist immer sehr überladen. benauftrage eien neuen ai operator in eien eigene session der wirklich eine exzellente aopplikation machen soll. am besten ALLES in die wissensdokuemtn ekruatieten,. dann dei wissensdokuemtne üpberarbeitne udn verbessern udn dann wirklich den echten sinnvollen schönen und extrem coolen correspexplkirer usmetzen!

Zum Entwurf des Auftrags für diese Session:

> ist der promtp perfekt? also wir wollebn wirklich das er das neu polan und wirklich professionell macht udn alles sauber testen udn evaluiert. udn dne promtop auf english weild as toiol auch en/de sein soll.

Folge: Der Umbau des Kalenders ist abgebrochen und liegt ungetestet auf dem Zweig `wip/calendar-fill`. Ein Klick auf eine Zelle des Themenrasters setzt nur das Thema, das Jahr der Zelle bleibt ohne Wirkung. Welche früheren Darstellungen er meint, hat er nicht gesagt. Die Folgen für die Arbeit stehen im Plan.

### 2026-12-24, Textmenge im Personenprofil

> heir sit zu viel text? wo noch überall? wi elegeant udn sehr gut in das UI integrieren diese informationen oder funktionalitätenß wie macht man das professionell?

Dazu ein Bild des Personenprofils, gelb markiert waren die Filterzeile, die Lesehilfe über den Säulen, der Zusatz zu den Fußnoten, „höchste Säule 510“, der Satz zur Pause, die Themenzeile und die Briefzahl im Fuß. Dem Vorschlag, das Profil als Muster umzubauen, stimmte er am selben Tag zu.

Folge: Sichtbar bleibt, was man zum Lesen der Figur braucht. Vorbehalte, die vor einem Fehlschluss schützen, stehen einen Klick entfernt an der Stelle, die sie betreffen, auch per Tastatur und am Handy. Gebaut ist das im Personenprofil und danach in Ortsliste, Karte und Zeit. Das Zeichen und sein Hinweis heißen im Code `.info-sign` und `.info-note` und stehen in `style.css`.

Zu den übrigen Ansichten schrieb er am selben Tag:

> ja, die anderen Ansichten genauso umbauen wenn es verbesserugne siodn die gut begründet sind

> oder ist das unnötig jetzt? was dnekst du?

Der Empfehlung, nur Ortsliste, Karte und Zeit zu ändern und dann zu veröffentlichen, stimmte er mit „Ja, veröffentlichen“ zu. Was bleibt und warum, nennt plan.md.

### 2026-12-24, Erwähnungen, Chronik und Gesamtnetz

Vorgelegt war der Vorschlag, die Ansicht „Erwähnungen“ im Personenprofil aufgehen zu lassen, die Chronik als Darstellung in „Briefe“ zu führen, das Gesamtnetz nur ohne zentrale Person anzubieten und Themen und Erwähnungen nur bei vorhandenen Daten zu zeigen. Seine Antwort, übermittelt von der koordinierenden Session:

> Ja, so umbauen

Folge: gebaut, vom Operator am Bildschirm nicht gesehen. Das Ergebnis steht unter Eine Person auf der Zeitachse und Zeit.

### 2026-12-24, Übersicht und Atlas-Seite

Zu einem Bild der vereinfachten Übersicht, markiert die leere Fläche zwischen Karte und Personen, und zu einem Bild der Startseite `atlas.html`:

> warum ist hero etwas frei. und kann man personen udn themen vl kompakter machen udn elegant zsuammen führen?

> https://dhcraft.org/CorrespExplorer/atlas.html  --> kann ganz weg. das gefällt mri gar nicht

Die Karte behielt ihre alte Breite, wenn sich nur ihr Anteil an der Zeile änderte, sie zeichnet sich jetzt dann neu. Personen und Themen sind eine Spalte mit gleichen Zeilen. `index.html` und `atlas.html` ohne Angaben führen in die Übersicht. Am selben Tag wurde der Umbau freigegeben, übermittelt von der koordinierenden Session: Die Seite entfällt ganz, ihre Suche nach veröffentlichten Briefen steht im Dialog „Briefdaten öffnen“ (Suche nach veröffentlichten Briefen). Was damit nicht mehr möglich ist, nennt specification.md. Zum Bild der neuen Jahresprofile fragte er:

> aber was zeigt das an?

Ein unabhängiger Leser verstand die Zahlen ebenfalls nicht. Seitdem stehen „Briefe je Jahr“ und „gesamt“ über den Spalten.

### 2026-12-24, Importdialog

Zu einem Bild des Dialogs „Datensatz konfigurieren“ mit „Semantische Anreicherung“:

> ^kann bei großen daten länger dauern. darum auch als info ?

Der Dialog heißt „Bestand öffnen“, nennt vor dem Start die Dauer der gewählten Ergänzung und beim Laden den Fortschritt und die Restzeit. Der Bestand lässt sich auch währenddessen ohne Ergänzung öffnen. Die Lebensdaten aller Personen sind nicht vorgewählt, weil jede Person eine eigene Anfrage braucht und ihr Eintrag sie auf Klick lädt.

### 2026-12-22, Übersicht mit gelben Markierungen

Zur Häuser-Ansicht des Kulturpools, von Research Mission Control weitergegeben und danach mit einem eigenen markierten Bild auf die Übersicht des klassischen Explorers übertragen:

> alles was gelb markiert ist kann weg oder in icon ode rtool tips! udn inegsamt besser ind das ui integriert werden. wo sit das bei andern auch so? udn warum?

> vertsehts du?

Gelb markiert waren der Bestandsname unter dem Logo, „Versandjahre“, „Von“, „Bis“, „Briefsprachen“, der Satz über das Ziehen der Jahre, der Absatz über dem Personenkreis und „11.576 Briefe“ am unteren Rand. Ein grünes Fragezeichen stand in der leeren Fläche unter dem Filter.

Folge: Die Filterspalte ist aufgelöst, Näheres unter Startansicht des Explorers. Verloren ging dabei nichts: Bestandsname und Briefzahl stehen über der Zeitfigur, die Jahre an ihren Griffen, einzelne Sprachen in der Legende und mehrere zusammen im Menü „Filter“, alle übrigen Filter und der Wissenskorb ebenfalls dort, die Briefliste hinter der Briefzahl. Die Deutung der Markierungen stammt von den Sessions, abgenommen hat er den Umbau nicht. Dieselbe Art Sätze steht noch in anderen Ansichten (plan.md).

### 2026-12-22, Startseite

Zu einer Bildschirmaufnahme der Startseite `atlas.html`, von Research Mission Control weitergegeben:

> das fidne ich kein gutes ui oder ?

Zum Vorgehen, ebenfalls weitergegeben und an alle laufenden Projekte gerichtet:

> du kansnt alle ai oepratoren beauftragen das sie mti subagents alle ui frotnen analysiern kritisch udn kosntruktiv. udn dann brauch ich einen gesamt beruicht üpber alel ui udn design! dann könen wir es kontroliert überall verbessern

Folge: Die Einladung zum Durchklicken ist zurückgezogen. Die Analyse der drei Oberflächen nennt die Mängel, einen Vorschlag für den Einstieg über die Person und den Verbleib der 22 Links. Umgebaut wird erst nach dem Gesamtbericht und seiner Entscheidung. Eine zuvor gebaute Variante liegt dort als Patch und ist nicht übernommen. Der neue Einstieg ist seither neben der jetzigen Startseite gebaut und anklickbar, damit er vergleichen kann. Übernommen wird er erst nach seinem Ja.

### 2026-12-22, Einstieg der Forschenden

Eine andere Session fragte ihn: „Was wollen Forschende dort zuerst tun, eine Person finden oder einen ganzen Briefbestand überblicken? Davon hängt ab, wie wir ihn weiterbauen.“ Seine Antwort, von ihr weitergegeben und in ihrem Verlauf nachgelesen:

> Ja, ist das nicht eine Frage, die du beantworten kannst und ausarbeiten kannst?

Folge: Die Frage ist an die Sessions übergeben, bestätigt hat er keine Antwort. Ausgearbeitet ist: Forschende beginnen mit der Suche nach etwas Bestimmtem, meist einer Person, der Überblick über den Bestand liegt als deutlich sichtbarer zweiter Weg daneben (research-situations.md). Der Umbau der Startseite danach steht in plan.md.

### 2026-12-22, Maßstab für das Durchklicken

> ist es perfekt damit ich es durchklicken kann? haben suabegtns es schon durchgeklcihjt auf grudnalge echter schoalr centred user stroeis wo sie aufgaben smulieren? udn wior habe eien benchamrk umd as zu evaluieren?

> aber dann klicke ich es druch wenn du sagst wir sidn wirklicha uf einem ausgezeichenten stand!

Folge: Der Benchmark mit Forschungsaufgaben und die Nachbesserungen daraus.

### 2026-12-22, Textmenge

Zur ersten Liste des entstehenden TEI-Explorers, in einer anderen Session gesagt und von ihr weitergegeben:

> hier sit zu viel los udn zu viel text oder ?

Die weitergebende Session versteht den Satz als Maßstab auch für den CorrespExplorer, einen Auftrag dazu gab der Operator nicht. Befund am Bildschirm bei 1280 × 800 (Session, 2026-12-22): Über der Figur des Personenprofils stehen Kopfzeile, Filterzeile, Darstellungen und Titel, daneben die offene Filterleiste, dazu drei erklärende Sätze. Der Briefdialog reiht viele gleich starke Blöcke. Offen, die Kürzung gehört zur Neuordnung und steht in plan.md.

### 2026-12-23, Desktop vor Telefon

Zu einem Handybild aus einem anderen Projekt gesagt, von der koordinierenden Session weitergegeben und als Arbeitsreihenfolge auf den CorrespExplorer übertragen:

> mobiel si tnicht so wirhcti! dfaass kann gerne reduziert sein udn wir fokussieren uns auf desktop!

Danach, als Bestätigung für alle Oberflächen:

> ja schon! wobnei wir schon eine sinnvole handy anscith brauchen. aber eben reduziert

Folge: Neue Fassungen werden am Desktop fertiggestellt, gemessen und beurteilt. Auf dem Telefon genügt eine reduzierte, aber sinnvolle Fassung, in der nichts abgeschnitten ist. Die Übersicht erfüllt das, Zeit, Karte, Personen und Themen stehen dort untereinander. Die Karte dürfte dort auf einen Link zu den Orten schrumpfen, die Session hat sie behalten, weil sie bedienbar ist.

### 2026-12-23, Übersicht zu voll

Zum Bild der Übersicht mit Zeit, Kreis, Karte und Themen, von der koordinierenden Session weitergegeben:

> fast zu voll oder ?

Auf ihren Vorschlag, die Ansicht zu vereinfachen, antwortete er mit „ja“. Der Vorschlag im Einzelnen stammt von ihr: Zeit und Karte bleiben groß, Personen als Liste der zehn häufigsten mit Balken statt des Kreises, Farbe nur in der Zeitleiste und bei gewählter Sprache überall, fünf Themen ohne Sprachnamen, die Anteile in der Legende statt im Balken, die gegenseitige Filterung bleibt vollständig.

Entschieden von der bauenden Session, umkehrbar: die zentrale Person als erste Zeile ohne Balken, die Namen der vier häufigsten Orte auf der Karte, das Fehlen der Sprachnamen unter den Themen mit Hinweis im Infozeichen, der Wegfall von Sprachlegende und Sprachfarben in der Ansicht Themen. In Briefe, Personen, Orte und Zeit bleibt der Balken, weil die Farbe dort Sprachen zeigt. Gebaut auf dem Zweig `work/2026-12-22`, vom Operator nicht gesehen (Aufbau).

### 2026-12-23, Menü und eine Zeile im Netzwerk

Zu einem Bildschirmfoto der Ansicht Personen, Netzwerk, grün markiert die Zeile „Liste, Netzwerk, Erwähnungen, Vergleichen“ mit einem Pfeil zu „Personen“ im Hauptmenü, gelb die beiden Zeilen darunter vom Umfang bis zur Personensuche:

> Hier mit einem Dropdown arbeiten, und alles, was gelb hinterlegt ist, das kann man irgendwie kompakter im User Interface zusammenführen, oder?

Folge: Die Darstellungen öffnen sich als Menü unter ihrem Gegenstand, die zwei Zeilen des Netzwerks sind eine, die Figur nutzt die gewonnene Höhe (Aufbau). Dass Orte und Zeit ebenso funktionieren und wie sich die gelben Elemente verteilen, schlug die koordinierende Session vor. Die Beschriftungen „1 Brief“ und „erster Brief“ in der Figur ersetzen den erklärenden Satz. Gebaut auf dem Zweig `work/2026-12-22`, vom Operator nicht gesehen.

### 2026-12-22, Ordnung der ganzen Anwendung

Nach dem Blick auf die Personenansicht:

> dasist die echte startseite dei dann auf github pages ist? hatten wir da nicht deutlich bessere ?

Zu zwei Bildern des Bereichs Zeit mit Jahre, Kalender, Chronik und Vergleichen:

> Das ist ein bisschen schwierig, wenn man hier Unternavigationen hat und auch den Vergleichbereich. Das verstehe ich nicht ganz.

> Ich glaube, wir müssen im Grundsätzlichen noch mal überlegen, wie wir das besser anordnen können für die Gesamtablikation, oder?

Zum Schritt „Briefe lesen“ im gezeichneten Vorschlag:

> Ich glaube, Briefe lesen. Was meinst du damit? Also ist das jetzt wirklich korrekt?

Danach die Richtung:

> vl müssen wir auch noch besser verstehen wie gewis mit korrespondenzen forschen? udn dann könen wir das ui besser ausabreitne wenn wir das schoal centred design besser ausgeabreitet udn spezfiiscier haben oder ?

> was kannst du in der wzsichen zeit tun=? mach das !

Offen. Der Umbau der Navigation und der Startseite ruht, bis Forschungssituationen aus Studien beschrieben und am Werkzeug durchgespielt sind. Der Vorschlag der Session bleibt bis dahin eine Hypothese: eine Navigationszeile ohne zweite Ebene, Zeit, Person, Ort und Thema als gleich aufgebaute Seiten, Vergleichen als Handlung am geöffneten Gegenstand, die Briefzahl der Auswahl rechts im Kopf als Weg zur Briefliste und von dort in die Edition. Der Vorschlag widerspricht ADR-012, weil er die Übersicht des klassischen Explorers zur Grundlage nimmt. Entschieden ist darüber nicht. Gegen die Übersicht als ersten Schritt spricht die Rückmeldung der Fachleserin vom 2026-11-20 im Journal.

Zum Bau der ersten drei Folgerungen aus den Forschungssituationen, Personensuche, Nachbarbriefe und Hinweis zur Überlieferung:

> ja! ich willd ass wir am corresexpolrer deutlich weiterabeiten

Gebaut, lokal, vom Operator am Bildschirm nicht gesehen.

### 2026-12-22, Personenansicht und Explorer als Gattung

Auftrag, unabhängig vom vorhandenen Stand eine Oberfläche für Korrespondenzdaten zu denken:

> was wäör eine xzellentes  udn ivvoatives dunw sisenscahftlicehs wertvolles UI um auf CMKIF oder andern komplexeren korrespondenz daten aufegsetzt zu werden! und was will man wie dann anaylsieren!

Antwort auf das Bild zu Rudolf Meringer, mit dem die Personenansicht vorgeschlagen wurde:

> ja! das sit interessant! aber sit es perfekt? also will man damit arbeiten. und sit es generisch so für viele dante? also es ist vom stil her gut1 UND VON DER GRUND DESIGN1 WIR BRACUEHN ABER AUCH MEHR PRAGAMTISMUS UDN HABEN SCIEHR MEHRER FEATURES IM ui ZU INTERGIREN

Gebaut als Profil einer Person in der vorhandenen Personenansicht, mit Suche, Filtern, Briefleiste, Korb, Export und geteiltem Link des Werkzeugs. Lokal, vom Operator am Bildschirm nicht gesehen.

Zur Einordnung des Werkzeugs, noch keine Entscheidung:

> CorrespExporer kann auch in ein explorer repo generalisiert werdne oder? weil crafter erzeugt daten und explorer analysier explroativ daten. also man könnte auch einen tei explorer machen oder ?

Vorschlag der Session: Der gemeinsame Kern wird herausgelöst, wenn ein zweiter Explorer mit echten Daten ansteht. Steht als offener Punkt in plan.md.

### 2026-12-13, Zugang zu den Ansichten

> mach ein komplettes rework vom corresp explorer! udn schau das wirklich eien exzellente version onlien ist. udn es soll aber auch dei ganzen views die ich entwickelt habe beinahleten !

Teilweise gebaut. Der öffentliche Einstieg nennt seither die Ansichten des Hugo Schuchardt Archivs in einem Verzeichnis, Kalender und Chronik sind neu gebaut. Der Umbau der ganzen Anwendung ist offen.

Für das Ortsdetail gilt Regel 8. Beim Öffnen und bei der Rückkehr sollen Name, Briefzahl und Aktionen sichtbar und mit der Tastatur erreichbar sein. Das Öffnen eines Orts setzt noch keinen Filter.

### 2026-12-12, Orientierung im Bestandsvergleich

> Es muss irgendwie nicht so verschachtelt sein.

> Die Anzahl der Briefe und die Anzahl der Bestände, das hängt irgendwie in der Luft

Im lokalen Atlas entfällt das Untermenü „Weitere Ansichten“. Die Briefzahl steht beim Bestand. Die Wahl des Paars und die Zahl gemeinsamer Kennungen gehören zur selben Abbildung. Der markierte Bogen öffnet dasselbe Paar wie die Tastaturauswahl. Wer die Rollen aufklappt, erreicht die Belege beider Quellen. Die Gestaltung wurde im Browser geprüft. Die Abnahme dieser Integration steht aus.

### 2026-11-29 abends, Startseite, Übersicht und Ladezustand

> Die Seite kann aber den Footer ganz unten haben, und wir können das stärker zentrieren und damit einbauen. Es kann ein bisschen schöner ausschauen. Wir können ein bisschen mehr von der Fläche nutzen, und ich glaube schon, dass wir einen einheitlichen Header brauchen, zumindest später. Den sollten wir schon mit einberücksichtigen, oder? Oder was denkst du? Setze die verbesserte Startseite um.
>
> Wenn ich in den Personen hineinklicke, soll schon das aufgehen, und ich soll eine Übersicht haben, was ich dort überhaupt suchen kann. Ich glaube, ich brauche noch einen Ladebildschirm für die Autosuche, weil es jetzt nicht ganz klar war, dass das jetzt aufgeht. Das braucht also noch etwas. Das müssen wir also noch mal optimieren und verbessern. Das muss irgendwie geschmeidiger und besser funktionieren.

Dazu zeigten seine Bildschirmfotos eine Suche nach „Hugo“, die nur Personen mit dem Nachnamen Hugo fand. Maßstab: Seitenprinzip und Rückmeldung bei Wartezeit (Regeln zu Ladezuständen der UI-Praxis). Folge: Der Fuß steht unten, die Suche sitzt zentriert im oberen Drittel mit 72rem Breite, der gemeinsame Kopf erscheint auch auf der Startseite mit der Marke allein. Der Fokus im leeren Feld öffnet eine Übersicht mit den Größen beider Suchräume und je drei Beispielen. Treffer erscheinen sofort mit „zählt …“, ein Ring im Feld zeigt die laufende Zählung. Personen aus dem mitgelieferten HSA-Verzeichnis zählen zuerst, so steht Hugo Schuchardt bei „Hugo“ oben.

### 2026-11-29, Bestandssuche statt Beispiele

> Ich glaube, das sollte man weggeben, einfach. Wir brauchen hier für eine viel bessere Art und Weise, wie wir. Also, das kommt weg.
>
> Hier kommt das „Briefbestände suchen“ hin, mit einem eigenen UI-Element, das ein „Briefbestände suchen“ ist: eine Volltextsuche, mit der man direkt mit der Koris Search API kommunizieren kann, aber auch gleich sieht, wie man sie auch explorieren kann. Quasi eine Darstellung, eine Art Eröffnung über die API. Und das mal ausarbeiten.

Nach der ersten Skizze:

> Das geht auf jeden Fall in die richtige Richtung. Hier passiert mir aber ein bisschen zu viel. Lass uns das optimieren.

Zur vereinfachten Skizze:

> setze das alles um!

„Koris Search“ meint correspSearch (Spracheingabe). Folge: Bestandssuche im Einstieg. Die vereinfachte Skizze verzichtet auf Jahresfelder, Optionsfelder mit Zahlen, den Kasten der API-Abfrage und Gruppenüberschriften. Eine erste Fassung fragte lobid live ab und fand bekannte Personen nicht, weil lobid nach Namensähnlichkeit sortiert. Auf seine Freigabe („ja, push und lobid-index bauen“) ersetzt seither ein mitgeliefertes Register den Live-Abruf.

### 2026-11-29, Werkzeuglogo im Atlas-Einstieg

> Hier muss eigentlich das CorrespExplorer-Logo sein und nicht das Digital Humanities Craft-Logo.

Bezug war der Titel des Atlas-Einstiegs. Folge: Der Titel zeigte eine verkleinerte Kopie des archivierten Werkzeuglogos (`docs/assets/correspexplorer/`), bis der Umbau `e39ae64` sie wieder entfernte, ohne dass ein Wort von ihm dazu festgehalten ist. Heute bindet keine Seite das Logo ein, die Kopie liegt noch im ausgelieferten Ordner. Urheber und Lizenz des Logos sind weiterhin nicht belegt und vor einer Veröffentlichung zu bestätigen (plan.md).

### 2026-11-29, Symbolaktionen im Atlas

> Ja, zieh das jetzt durchs ganze Projekt. Schau bei Zeit, Raum-Zeit und Briefwechsel, wo Icons mit Tooltips Text ersetzen können, räum die doppelten Bedienelemente weg und zeig mir die lokale Vorschau.

Folge: Die drei Atlas-Ansichten nutzen dieselben Symbolaktionen. Die doppelte Jahreswahl im Zeitprofil und die zusätzlichen Hauptüberschriften sind entfernt. Die Belegaktionen bleiben lesbar. Die Prüfung bezieht sich auf den gerenderten Stand.

### 2026-11-29, Platz und Beschriftungen in der Raum-Zeit-Ansicht

> Alles, was ich hier jetzt gelb markiert habe, sind mir zu viele Strukturen, zu viel Text.
>
> - Besser mit Icons arbeiten, Dinge zusammenführen.
> - Das User Interface noch mal auf Redundanzen checken.
> - Mehr Platz für die Visualisierung nehmen.
> - Sich besser überlegen, wie wir die Briefdaten anzeigen, wahrscheinlich besser über Tooltips.
> - Die Grafik braucht mehr Platz und soll wirklich einen großen Teil auch einnehmen, also den Hauptteil.
> - Vielleicht müssen wir diese 3D-Karten-Zeitgrafik auch mit einer besseren Technologie machen, wo wir die Dinge noch besser dynamischer anpassen können.

Folge: Der Operator gab den Entwurf für die lokale Graz-Ansicht frei. Die Briefnachweise öffnen unter der Grafik, die Jahresauswahl zeigt zunächst eine Vorschau. Die Projektion bleibt im vorhandenen SVG- und Canvas-Renderer.

„Ich will 1913 bei beiden Briefwechseln gezielt öffnen können, ohne dass wieder eine Menüebene dazukommt.“

„wobei hadny version nciht der schwerpuntk ist sondenr wirklich den promptotpying prozess zum näcshtne proptoype abzubilden und der soll wirklich konzeptuell einen mehrwert haben!“

Im Briefwechselvergleich ist das Jahr die gemeinsame Auswahl. Beide Reihen sollen im gewählten Jahr die Briefe von und an Schuchardt ausweisen, mit einem direkten Zugang zu den Belegen je Partner. Der Jahreslink hält diese Fragestellung für die Vorführung fest. Die Forschungsaufgabe dokumentiert, wie die Auswahl aus der Arbeit am ersten Vergleich entstand.

„Ein Brief, daneben zuerst die Karte, und dann kann ich bei demselben Brief zwischen Orten, Personen und Zeit wechseln.“

Umgesetzt auf der Startseite. Der Ansichtswechsel erhält die Brief-ID.

2026-11-28, zum Kopf der Netzwerkansicht: „hier sidn zu viele ebenen und zu viel unruhe!“

Folge: Die Personennavigation erhält Textreiter. Netzwerkstufen und Sprachfilter öffnen sich gemeinsam auf Wunsch.

2026-11-28, zur Briefansicht: „Und hier ist ja eigentlich nur eine Liste. Das ist keine Informationsvisualisierung.“ Zur Oberfläche: „Mir kommt es ein bisschen zu überladen vor.“

Folge: Die Jahresauswahl erhält einen Briefkalender mit Zugang zu den Belegen. In den Registern stehen Suche und Sortierung nebeneinander, soweit der Platz reicht. Die Suche bekommt eine begrenzte Breite, Kopf und Seitenleiste eine feine Trennlinie. Die Abnahme erfolgt an der lokalen Fassung.

2026-11-28, zum Personenkreis: „Zeit und die Anzahl: Diese Achsen müssen noch irgendwie klarer formuliert werden“. Zu den Themen: „Bei der Tree Map bin ich mir noch nicht ganz sicher.“

Folge: Der Kreis soll in den verfügbaren Ausschnitt passen und dort vergrößerbar sein. Die Themenanteile sollen auch die kleinen Themen einzeln zeigen.

### 2026-11-13 und 2026-11-14, Iteration an den Briefen von Stefan Zweig Digital

> Wir können den CorrespExplorer in dieser Phase jetzt nochmal extra optimieren und genau anpassen und customizen, sodass er mit diesen Zweigdaten auch wirklich sehr gut umgehen kann. Das heißt: wirklich die Views nochmal durchdenken, anpassen, implementieren und umsetzen

Folge: Parser für Briefsätze, Zusammenführung nach Signatur, Merkmale der Überlieferung in allen Ansichten. Am Bildschirm.

> Ich möchte das, was wir haben, auch am Design und dem User Interface verbessern und optimieren und auch refactorn an dieser Stelle. Wir sollten uns dann wirklich überlegen: Wie können wir das evolvieren?

Folge: Refactoring in Ansichtsmodule, Umbau von Farbrollen und Listen. Am Bildschirm.

> Ich möchte bei den Zweigbriefen, die wir hier alle verarbeiten möchten, das in allen Views durchgehen. Das heißt, du sollst Software und Subagents da hinschicken, die wirklich den Browser mit konkreten Aufgaben bedienen. Die sollten uns dann immer wieder Feedback geben, ob das jetzt wirklich besser geworden ist.

Folge: zwei Runden Aufgabenprüfung durch Browser-Agenten, seit 2026-11-14 der feste Aufgabensatz (testing.md). Arbeitsweise, kein Bildschirmelement.

Festgehaltene Vorlieben aus dem Auftrag: wenige Ebenen, nichts hinter Aufklappern, was man braucht, ist sichtbar oder über einen Filter erreichbar. Folge: Regeln für Briefsätze (Normalfall unmarkiert, Merkmale als Filter). Am Bildschirm.

### 2026-11-14, Gliederung, Startseite, Datenprüfung und Arbeitsfläche

> Warum sind hier zwei Ebenen, und es sind ein bisschen viele Strukturen, oder? Auch hier haben wir das Problem, dass wir zu viele Ebenen haben. Warum wird so viel Fläche nicht verwendet? Sind es nicht ein bisschen zu viele Fuse? Es sind sehr viele Fenster. Das heißt: Was würde man sinnvoll zusammenführen können, und wo kann man jetzt etwas lernen?

Folge: Kopfzeile nach Gegenständen statt zwölf Ansichten nach Technik, Schalter im Kopf der Ansicht. Am Bildschirm.

> Also hier fallen mir auch wieder zu viele Ebenen ein. Also, ich finde, wir haben zu viele Strukturen, auch in der Sidebar, und auch zu viele Ebenen. Die Cards oben (Datensatz, Briefe, Personenorte) sind ein bisschen sehr mächtig. Brauchen wir hier wirklich Untertitel, also Datensatz, Filter, Zeitraum? Wir wollen das User-Interface mehr sprechen lassen.

Folge: Seitenleiste ohne sichtbare Überschriften, Kacheln ausgeblendet. Seit 2026-11-29 durch die beschriftete Filterseitenleiste ersetzt.

> Ich glaube, wir können die Startseite insgesamt ein bisschen innovativer machen und so, dass alles auf einer Seite sichtbar ist, oder?

Folge: Startseite auf einem Bildschirm, später durch die Startfigur ersetzt. Am Bildschirm als Startseite aus dem Bestand zusammengesetzt.

> Ich würde den Feature-Demosatz weggeben und da eben den Stefan-Zweig-Datensatz nehmen, damit wir den quasi nochmal ausarbeiten, statt dem Tutorial oder zusätzlich zum Tutorial. […] Also, wir arbeiten das Tutorial nochmal sauber aus, und wir fügen quasi Stefan Zweig als Beispiel hinzu.

Folge: Stefan Zweig Digital als drittes Beispiel, nur wo lokal eingebunden, weil die Daten keine Lizenz nennen (Entscheidung der bauenden Session). Das Tutorial ist nicht neu ausgearbeitet und hat die Startseite auf seinen späteren Auftrag hin verlassen. Teilweise am Bildschirm.

> Warum ist 3 + 3 > 7? Was kann man hier noch optimieren und klarer machen? Ist es klar, nach welchen Kriterien ich sortieren kann? Sind das alles Sprachen? Wird das Aufklappen der weiteren Sprachen wirklich sehr gut umgesetzt? Warum haben manche dann nur Grau? Wie kann man das lösen, grundsätzlich, weil wir unterschiedliche Daten hier reinbekommen? Ein bisschen generalisierter: Warum nur die Kategorien, warum nicht andere?

Folge: Cluster der Karte zählen Briefe, die Sprachliste klappt, wo die Farben enden. Kategorien aus den Daten abzuleiten ist nicht gebaut (plan.md). Teilweise am Bildschirm.

> Ich bin der Meinung, dass hier viel mehr von der Seite genutzt werden kann. Ich könnte mir vorstellen, alles an Informationen in eine seitliche Sidebar zu legen, schon wie wir das gehabt hatten. Der Staat erschlägt einen ja ein bisschen. Wieso kann im Staat nicht auch eine Übersicht über die Fuse sein, quasi kleine Bereiche? Wir haben jetzt Briefe, Personenorte und Zeit als Bereiche. Diese vier Bereiche sollten quasi vier Quadranten sein, wo ich auch schon sehe: Das sind die Visualisierungen. Dort kann ich dann tiefer hineingehen, und ich sehe schon mal eine Art aggregierte Form des Wissens von dort. […] Wo gibt es einen Bereich, wo alle Metadaten zu dem Datenbestand genannt sind […]? Quasi die aggregierten Metadaten.

Folge: Startansicht als Arbeitsfläche aus Grafiken, die einander filtern, die Metadaten des Bestands in einer Spalte. Seither durch das Dashboard ersetzt, die Metadaten stehen unter „Bestand und Datenlage“ in der Filterseitenleiste.

> Also, ich hatte schon erwartet, dass wir viel mehr mit Informationsvisualisierungen arbeiten, die die Daten aggregieren und dann sozusagen in die Teilansichten kommen. Hier erscheinen mir Briefe und Personen so klassische Katalogansichten. […] Ich komme zu den Daten und den Metadaten, und dann möchte ich aber eigentlich eher mit Informationsvisualisierungen arbeiten, die wirklich einen großen Teil dieses Tools einnehmen.

Folge: Arbeitsfläche, später die vier großen Ansichten mit dem Briefauszug. Briefe und Personenliste stehen weiter als Darstellungen. Teilweise am Bildschirm.

> Es ist sehr viel blau. Können wir hier nicht einen Stacked Bar Chart machen? Was kann man im User Interface noch verbessern? Ich würde eher erwarten, dass ich hier auf der Sidebar diese Ansicht filtern kann. Die Forschungspfade finde ich eigentlich gar keine gute Idee. Das schaut mir, das versteht keiner. Warum nicht gleich direkt in die Daten gehen? Und alle Forschungspfade waren quasi nur der Gedanke, dass wir alle Forschungs-User-Stories entwickeln. Alle diese wollen wir mit diesen Views, die wir haben, umsetzen. Vielleicht müssen wir alle Views nochmal evoluieren und deutlich ausbauen und vielleicht noch einen weiteren View hinzusetzen, damit alle Forschungspfade mit diesen Views bearbeitbar sind.

Folge: Zeitleiste der Startansicht nach Sprache gestapelt, Seitenleiste auf der Startansicht, Forschungspfade aus der Oberfläche genommen, ein Feld Themen. Die Zuordnung jeder Story zu einer Ansicht steht seit 2026-11-14 in specification.md. Die Maschinerie der Pfade hat das Refactoring vom 2026-11-15 aus dem Code entfernt. Am Bildschirm.

> Und wo ist die Kartenansicht? Die war eigentlich eine Kernkomponente des ganzen Projektes.

Folge: Die Karte steht unter Orte, für Bestände mit Koordinaten. Für Stefan Zweig Digital fehlt sie, weil die Quelle keine Ortskennungen enthält (plan.md). Am Bildschirm für das HSA.

> Auch die Chronik […] Das gefällt mir jetzt noch nicht. Da müssen wir noch einiges überarbeiten und verbessern. Einige Dinge waren früher besser. Also, ich glaube, wir haben das ein bisschen sehr krass eingedampft. Und diese Unterviews, Zeit, Chronik oder so, das ist ein bisschen schwer zu finden. Das muss irgendwie oben schon ein Dropdown sein, damit ich das wirklich gleich da sehe, also dass ich das immer sehen muss.

Folge: Menü unter jedem Reiter, zwischenzeitlich durch eine zweite Zeile ersetzt, seit dem 23. Dezember 2026 wieder ein Menü. Die Chronik ging in die Zeitansicht auf und ist seit dem 13. Dezember 2026 wieder eine eigene Darstellung, ohne Porträts und Lebensbalken. Was ihm früher besser gefiel, hat er nicht benannt.

> Wir wollen wirklich ein innovatives, sehr spannendes User-Interface haben, das wirklich alle Dimensionen abbildet. Wir wollen das wirklich professionell umsetzen.

Folge: Entwurf der vier großen Ansichten über einer Auswahl. Am Bildschirm, nicht abgenommen.

### 2026-11-14, nach der Arbeit am Parser

> aber können wir das nicht professionalisieren. wir haben doch beim gossip schon viel gelernt. also was waren die guten views. Wir brauchen auf jeden Fall etwas mit Netzwerk, mit Karte, Space-Time, die Themen. Irgendwie kommt mir vor, dass wir den [CorrespExplorer] vielleicht noch besser denken können. Ich glaube, dass wir den innovativer denken können.

Folge: die vier großen Ansichten Netzwerk, Karte, Raum-Zeit und Themen (plan.md). Alle vier am Bildschirm, nicht abgenommen. Die Form des Netzwerks bezweifelt der Operator.

Auf den Vorschlag, den Entwurf auf vier große Ansichten umzuschreiben und die Raum-Zeit-Ansicht zuerst zu bauen: „ja. oder besser mit subagents!“

Folge: Bau von Raum-Zeit und Korrespondenzkreis durch je einen Subagenten. Arbeitsweise.

> Das finde ich jetzt wirklich sehr gut, aber vielleicht können wir das noch optimieren und verbessern. Und vielleicht könntet ihr es auch noch irgendwie performanter machen.

Folge: Raum-Zeit auf einer Zeichenfläche. Am Bildschirm.

> hier wäre es gut, wenn ich die Karte darunter sehe, und es sind ein bisschen viele Kugeln, die sich überschneiden.

Folge: Länderumrisse auf der Grundfläche, Profile je Jahr statt Kugeln. Am Bildschirm.

> Bei den Orten: Das ist eigentlich ganz cool, aber es sollte klar sein, dass man vielleicht einen Button braucht, damit man gleich die Ansicht von oben auf die Karte wieder hat. Man sollte irgendwie genau wissen, dass die Visualisierung dann sagt, dass man sie dann auch drehen kann. Es muss auch irgendwie klar sein, was diese Achse dann ausdrückt. Und können wir mit Farben auch noch arbeiten? Jetzt ist einfach alles nur immer blau.

Folge: Knopf „Karte von oben“ unter drei festen Blickrichtungen, Drehhinweis, Achsentitel, Sprachfarben. Am Bildschirm.

Auf die ausgezählten Möglichkeiten: „ja, färbe die Säulen nach der Sprache“.

Folge: Profile in der Farbe der häufigsten Sprache je Jahr. Am Bildschirm.

> Ja, diese Netzwerke, die schauen immer so aus. Ich bin mir nicht sicher, ob das wirklich die beste Netzwerkvisualisierung ist. Das können wir hier noch optimieren und verbessern. Und diese Auswahl zwischen Liste, Netzwerk und Vergleichen sollte irgendwie präsenter sein. Ich glaube, dass wir hier wieder zu viele Ebenen auch haben. Also im Bild 24 von 282 im Briefwechsel: Das sollte noch besser irgendwie integriert werden.

Folge: Korrespondenzkreis statt zweier Bögen, der Schalter der Darstellungen neben dem Titel, die Zahlen der Stufen im Stufenschalter, seit `7e04269` mit den übrigen Bedienelementen des Kreises in einer Zeile über der Figur. Am Bildschirm, ob die Zahlzeile damit integriert ist, hat niemand geprüft.

> Vielleicht könnten wir hier mit einer sehr innovativen, kreativen und ästhetisch anspruchenden Visualisierung die Funktion oder eine besondere Funktion des [CorrespExplorer] darstellen. Wir überlegen uns, was das Coolste wäre: dass wir alles, was wir hier im Screenshot haben, zusammenführen in eine ästhetisch anspruchende Informationsvisualisierung. Die vermittelt, was der [CorrespExplorer] alles kann und welche Art von Daten man damit darstellen kann. Sie berücksichtigt wirklich das Datenmodell von [correspSearch] auch gleich direkt und die dementsprechenden Erweiterungen, weil Hugo [Schuchardt] ja einen weiteren Datenbestand hat.

Folge: die Startfigur in drei Bändern, seither aus dem Bestand zusammengesetzt und ohne sichtbare Bandnamen (Startseite). Am Bildschirm.

Auf die Frage, ob CorrespExplorer das Sichtwerkzeug für das gemeinsame Briefmodell von GOSSIP werden soll: „ja das sollten wir auch gleich zusammen denken! da wollte ich hin“.

Folge: neue Ausrichtung des Projekts (project.md). Das Werkzeug liest noch keine Aussagen, nichts davon steht am Bildschirm.

### 2026-11-14, zum Korrespondenzkreis

Der Satz ist so überliefert, wie die koordinierende Session ihn weitergab, mit ihren Auslassungen:

> Ich glaube, die Form von Netzwerk passt noch nicht ganz … was hier überhaupt in Beziehung gestellt wird

Folge: Ein recherchierender Agent untersucht, welche Netzwerkvisualisierungen zu Briefdaten passen. Ergebnis in network-figures.md, am Bildschirm unverändert der Korrespondenzkreis.

### 2026-11-14, spät: Raum-Zeit, Filter, Zeit, Briefliste, Startseite

Der vollständige Satz zum Korrespondenzkreis, wie der Operator ihn gab:

> Ich glaube, die Form von Netzwerk passt noch nicht ganz. Also, wir müssen uns noch mal überlegen, was hier überhaupt in Beziehung gestellt wird. Wir haben ja dann auch dieses GOSSIP-Projekt. Dort gibt es sicher irgendwelche Netzwerkinformationen. Also, wir müssen da noch mal genauer verstehen, welche Arten von Netzwerk-Visualisierungen für die Art von Daten wirklich Sinn machen und was man dafür für Daten braucht. Mache auch Web-Suchen dazu. Ich glaube, das ist eine Forschungsfrage, sozusagen, damit wir wirklich sinnvolle Netzwerk-Visualisierungen erzeugen können.

Folge: die Recherche in network-figures.md. Am Bildschirm unverändert der Korrespondenzkreis, die Entscheidung liegt bei ihm.

> Ich glaube, die Visualisierung müssen wir noch ordentlich durchtesten: diese Space-Cube-Visualisierung, auch mit Tipps, und uns sozusagen in ihrer Bedienung evaluieren. Die Idee ist sehr gut, aber es ist ein bisschen schwierig zu bedienen

Folge: unabhängige Bedienprüfung an zwölf Aufgaben und die Korrekturen daraus. Am Bildschirm, der Aufgabensatz lief danach nicht erneut.

> Ich glaube, diese Buttons sollen irgendwie besser positioniert werden. Das ist irgendwie wichtig.

Folge: die drei Blickrichtungen der Raum-Zeit-Figur stehen in der Figur oben links. Am Bildschirm.

> Das mit den Filtern ist eh gut, aber es ist sehr streng, und man vergisst das ab und zu. Also, das muss auch irgendwie noch klarer sein, damit man weiß, dass in der Visualisierung etwas eben eingefiltert ist.

Folge: Titel in der Auswahlfarbe, Linie am oberen Rand der Hauptfläche, getönter Block „Gefiltert nach“ in der Seitenleiste. Heute stehen die Filter als Marken im Arbeitskopf und die Zahl am unteren Rand (Auswahlzeile).

> Und können Liste und Vergleich nicht irgendwie zusammengeführt werden? Das ist ein bisschen zu viel Funktionalität.

Folge: nicht begonnen (plan.md).

Zur Themenansicht: „braucht man das? Kann man das nicht irgendwie besser visualisieren? Das ist ein sehr behäbiges Interface.“

Folge: die Themen als eine Figur über die Zeit, später durch Raster und Anteile ersetzt.

Zum Block des Bestands, zur Arbeitsfläche und zur Briefliste, je auf einem Bildschirmfoto: „das kann man optimieren oder?“, „das kann man auch optimieren oder?“, „und das?“

Folge: knapper Block, Startansicht als Dashboard kleiner echter Ansichten, Briefliste mit Jahresgruppen und Jahresprofil. Am Bildschirm.

> Es gibt ja viele Untermenüs, also muss man ja ein bisschen durchklicken. Das finde ich fast ein bisschen zu aufwendig. Und die Chronik kann sicher auch noch optimiert werden. Da gibt es sicher noch, dass man das irgendwie übersichtlicher macht und damit Datenbestände besser abbilden kann. Und wieder haben wir zu viele Ebenen drin, oder?

Folge: Zeit als eine Ansicht ohne Untermenü. Seit dem 13. Dezember 2026 stehen Jahre, Kalender und Chronik wieder nebeneinander (Zeit), am 2026-12-22 nannte er diese Unternavigation schwierig.

Zur Startseite als Figur, erste Fassung: „Also, da sind keine Bilder, das sind schon die echten Visualisierungen. Das ist eine sehr gute Idee. Da haben wir quasi so eine Art Dashboard der Visualisierungen.“

Zur Startseite nach der Schärfung, über die koordinierende Session weitergegeben, „Übersichtszeiten“ ist als „Übersichtsseiten“ zu lesen:

> Das ist schon gut, das ist wirklich kreativ, aber ich glaube, wir können es nach wie vor verbessern. Zum Beispiel: Die Linien müssen noch irgendwie klarer sein, das Bar-Chart könnte irgendwie interessanter ausschauen. Es ist ein bisschen sehr dicht, und es ist wirklich sehr voll, das Ganze. Es ist nicht ganz klar, dass ich bei Hugo [Schuchardt] da was auswählen kann. Das sind so meine Wahrnehmungen gerade. Bei Hugo [Schuchardt] haben wir schon interessante Visualisierungen, aber auch das ist ein bisschen zu überladen. Es gefällt mir schon ganz gut. Wenn wir das, was wir hier haben, noch optimieren können, wäre es super. Und vielleicht sollten wir auch diese Übersichtszeiten an die jeweiligen Daten anpassen, denn wenn ein bestimmter Aspekt der Daten nicht vorhanden ist, funktionieren bestimmte Visualisierungen nicht. Das heißt, sie sollten von ihrem Wissen auch dynamisch sein. Weißt du, was ich damit meine?

Folge: gebaut. Die Startfigur wird aus dem zusammengesetzt, was ein Bestand enthält, statt ein festes Raster zu füllen (`start-compose.js`).

Zur Startansicht des Explorers als Dashboard, über die koordinierende Session weitergegeben, „BASC, Geschrieben“ steht für die Themenzeilen Baskisch und eine weitere:

> Also, das geht auf jeden Fall in die richtige Richtung. Auch jetzt ist es noch ein bisschen zu voll. Wo können wir das, was wir hier haben, noch mal optimieren und verbessern? In User Interfaces, im Design. Ich könnte mir vorstellen, dass die Sidebar noch kompakter ist, mit mehr Icons und Tooltips arbeitet und damit ein bisschen schmäler wird. Dann haben die Visualisierungen ein bisschen mehr Platz. Den mittleren Teil mit den Legenden können wir vielleicht besser zusammenführen. Vielleicht kann sie eine bestimmte Funktion beim Filtern von der Zeit übernehmen. Dieses Selektieren ist natürlich wirklich sehr gut. Das muss ja bei den Userinnen und Usern gleich beim Start klar sein, dass sie das tun können. Bei BASC, Geschrieben, Spanisch, Französisch, Biografisch usw.: Warum ist sonst immer alles nur blau? Kann man bei der Grafik, beim Netzwerk und bei den Themen das noch verbessern? Dann kann man die Anzahlen, also die Briefpartner, die Orte (286 von 774), noch irgendwie besser machen. Nochmal schauen, wo es vielleicht Redundanzen gibt. Zum Beispiel die Briefe links unten, die Anzahl: Vielleicht kann man das dort, wo die Filter sind, irgendwie zusammenführen, sodass man bei den Filterinformationen das noch besser hat, damit das noch besser zusammenspricht. Aber das geht auf jeden Fall in die richtige Richtung. So ist das wirklich cool.

Folge: gebaut in `b189cb5` und danach. Legende als Sprachfilter, schmale Schiene, Farbe in Kreis, Karte und Themen, einheitliche Zählangaben. Der eine Ort für Filterzustand und Briefzahl besteht heute nicht mehr (Abweichungen).

Zur Startansicht des Explorers nach dem Straffen (schmale Schiene links, Zeitdiagramm mit Griffen an beiden Enden, der Sprachbalken mit seinen Namen als Legende, die Zahlen von Personen, Orten und Themen als Überschriften, Kreis und Karte nach Sprache gefärbt), über die koordinierende Session weitergegeben: „Ja, das finde ich gut.“

Folge: Zustimmung zu diesem Stand der Startansicht, festgehalten mit dem Commit, der auf diesen Eintrag folgt. Sie gilt dem, was das Bild zeigte, am Hugo Schuchardt Archiv bei rund 1840 Pixel Breite. Sie gilt keiner anderen Ansicht und ist keine Freigabe zum Push. Schmale Schiene, Legende als Sprachbalken, Farbe nach Sprache in Kreis, Karte und Themen und die Zahlen als Überschriften entfallen von hier an nur auf sein Wort. Offen aus demselben Bild, als Befund der koordinierenden Session: Die Themenzeilen zeigen drei Farbfamilien, und nichts sagt, was Grau und Violett bedeuten. Die Zahl der Briefe steht allein in der Fußzeile, die drei anderen Zahlen als Überschriften.

Zur Zeitansicht, gefiltert auf einen Ort und einen Zeitraum, über die koordinierende Session weitergegeben:

> Auch das geht definitiv in die richtige Richtung, aber auch hier sind gerade viel zu viele Ebenen. Es ist zu viel Struktur, und Sachen mit Ausklappen sind irgendwie unpraktisch. Können wir das jetzt auch noch mal vereinheitlichen mit dem anderen Feedback, das wir haben?

Folge: die gemeinsamen Regeln aller Ansichten und ein Durchgang über Start, Briefe, Zeit, Themen, Personen und Orte. Die geteilten Teile (`selection-ui.js`, Auswahlzeile, `revealLetters()`, `renderDataTable()`) und der Durchgang über die Ansichten sind gebaut (`7e04269`, `65ea4b8`), vom Operator nicht gesehen. Fragen daraus stehen in plan.md.

Zur Themenansicht, gefiltert auf einen Ort und einen Zeitraum, über die koordinierende Session weitergegeben, „Verhandeltliche“ ist ein Diktatfehler, vermutlich für „Vorhandene“:

> Auch die Themenseite geht in die richtige Richtung, aber es scheint mir auch hier noch ein bisschen zu viele Strukturen zu geben. Wie können wir das Verhandeltliche verbessern? Und wäre es nicht sinnvoll, wenn diese Bereiche, diese Polygone, die hier gefunden werden, in Relation zu allen sind? Vielleicht ist hier eine Tree Map oder so etwas besser?

Zur Startseite nach dem Zusammensetzen aus dem Bestand, Tutorial gewählt, über die koordinierende Session weitergegeben. Der erste Satz ist die erste ausdrückliche Zustimmung zu dieser Seite, der Rest sind Aufträge:

> Das finde ich ehrlich gesagt jetzt schon sehr gut. Was jetzt aber ist, ist, dass der Tutorial-Bestand irrsinnig langweilig ist im Vergleich zum Hugo-[Schuchardt]-Archiv. Ich würde sagen, das Hugo-[Schuchardt]-Archiv ist der Default-Eintrag, und das Tutorial wird komplett entfernt.
> weg:
> * Dieser Bestand trägt keine Angaben aus TEI-Briefsätzen wie Poststempel, Anschrift und Signatur. .. diese zeile
> * "Kern des CMIF"
> * Kern des CMIF --> das muss anders gelöst werden und und die beiden Beispiele Hugo [Schuchardt] und Stefan Zweig werden zusammengeführt, quasi in ein Element mit eigenen Daten geladen. Irgendwie muss das besser noch integriert werden mit dem Bestand.
> * Wer schrieb wem, wann und von wo: CorrespExplorer zeigt die Metadaten einer Korrespondenz als Liste, Karte, Zeitleiste und Netzwerk. --> Diesen Text vielleicht noch optimieren und verbessern? So haben wir mit dem Icon jetzt zweimal CorrespExplorer oben. Das ist also Redundanz, das heißt, wir können das besser machen.
> Experiment: ein Forschungsprototyp, mit Coding-Agenten nach Promptotyping entwickelt, kein betreutes Produkt. Ergebnisse vor der Weiterverwendung prüfen, Rückmeldungen in die Issues. --> Das kommt in einen sauberen Header und in einen sauberen Footer, einen, der sozusagen meinen Projekten entspricht. Damit das wirklich tip top passt

Folge: gebaut in `d38b4c8`, von ihm nicht gesehen. Das Hugo Schuchardt Archiv als erster Bestand, das Tutorial aus der Startseite, die Bandnamen und die Zeile über Fehlendes entfallen, die Wahl des Bestands und das Laden eigener Daten in einem Element, der Satz ohne den Namen, Kopf und Fuß nach der Form seiner Projektseiten. Tour und Einstieg des Tutorials hat das Refactoring vom 2026-11-15 entfernt, die Datei des Tutorials bleibt als Testdatei.

Zum Aufbau des Explorers, über die koordinierende Session weitergegeben, eine Frage mit klarer Neigung und noch kein Auftrag zum Umbau:

> Ich finde, beim CorrespExplorer könnten Briefe und Personen viel mehr aufgebaut sein. Ähnlich also, ich finde, so wie das bei Briefen oben die Top-Navigation ist, soll es ja auch bei Personen und Orten einheitlicher sein. Jetzt finde ich, dass wir diese Indexinformationen vielleicht irgendwie zusammenführen können. Können wir Briefe, Personen und Orte sinnvoll in eine Ansicht zusammenführen, weil wir sozusagen nach Personen und Orten dort gleich filtern könnten oder so, damit wir keine Redundanzen haben?

Folge: Antwort im Chat und eine kleine echte Fassung am Hugo Schuchardt Archiv neben den bestehenden Ansichten, im selben Durchgang wie die gemeinsamen Regeln. Nichts Bestehendes entfällt vor seinem Vergleich. Derselbe Schritt löst seinen früheren Wunsch, Liste und Vergleich zusammenzuführen. Nicht gebaut.

An alle laufenden Projekte, über die koordinierende Session weitergegeben: „wir wollen nun überall dafür sorgen dass die promptotyping skills durchgeführt werden. überall: kuratieren, destillieren, refactoren, handoff“.

Folge: am nächsten stabilen Stand in dieser Folge, jeder Schritt mit eigenem Commit: distillieren, kuratieren, refactoren, übergeben. Die Distillation lief am 2026-11-15 als erster Schritt.

Zu den drei Fassungen der Themenansicht, nach dem Vergleich am Bildschirm: „Raster als Hauptfigur, Treemap als Anteile daneben“.

Folge: Entscheidung des Operators. Das Raster aus Themen und Jahren ist die Themenansicht, die Treemap steht als „Anteile“ daneben, der Verlauf als Kammlinie entfällt. Gebaut in `7cbe3c3`, die Anteile als zweite Figur hinter einem Schalter, den Endstand hat er nicht gesehen.

Folge zur Themenansicht davor: Zwei kleine echte Fassungen am selben gefilterten Bestand, eine Treemap und ein Raster aus Themen und Jahren auf gemeinsamer Skala, zur Wahl nebeneinander. Die bestehende Ansicht bleibt bis zu seiner Entscheidung.

### 2026-11-16, Zählgröße bei den erwähnten Personen

Auf die Frage der Research Coordination „Soll die Startseite die Zahl der erwähnten Personen behalten?“ antwortete der Operator im Chat:

> nein

Folge: Die Startseite nennt bei „Erwähnte Personen“ die Zahl der Briefe, die mindestens eine Person erwähnen, wie US-40 es verlangt. Gebaut, vom Operator nicht gesehen.

### 2026-12-22, Zählgröße bei erwähnten Orten und Themen

Der Alternativtext der Bestandsvorschau (`#model-text`) nennt bei „Erwähnte Orte“ und „Themen“ die Zahl der Briefe mit mindestens einem solchen Eintrag, damit alle drei Erwähnungen dasselbe zählen. Der Operator hatte am 2026-12-22 allgemein freigegeben, aus einer vorgelegten Fragenliste umzusetzen, was sicher mit Ja zu beantworten ist. Die Session wählte diesen Punkt aus, einzeln bestätigt hat er ihn nicht. Die sichtbare Figur zeigt nur Orte, Personen und Zeit, die Erwähnungen erscheinen dort seit der Umstellung auf diese drei Reiter nicht, auch „Erwähnte Personen“ nicht. Ob sie sichtbar werden sollen, ist offen.

### 2026-11-28, Zusammenspiel der Explorer-Übersicht

> Das ist schon auch interessant, dass wir das jetzt vielleicht nicht einbauen sollten, aber nicht vergessen, wie hier diese Visualisierung zusammenspielt. Das war schon cool auch.

Die Startansicht des Explorers dokumentiert das Zusammenspiel als Entwurfsreferenz für spätere Fassungen.

### 2026-11-28, Kartenfläche und Grundkarten im Atlas

> Ich glaube, mit der Karte können wir noch mehr Platz nutzen. Vielleicht sollten wir noch eine optimierte und verbesserte Bibliothek nutzen, damit das auch besser ausschaut und damit wir unterschiedliche Karten hineinschalten können.

Die lokale 2D-Karte (`atlas.md`) füllt den Arbeitsbereich und bietet die detaillierte Grundkarte und Briefbelege direkt an der Karte. Die Bildschirmabnahme durch den Operator ist offen.

### 2026-11-28, Raum–Zeit als räumlicher Arbeitsbereich

> Wichtig ist auch die 3D-Ansicht, die wir dann eher haben, oder? Diese Karte alleine finde ich jetzt noch nicht so spektakulär.

Der lokale Atlas führte Schrägansicht und Draufsicht im selben räumlichen Arbeitsbereich. Die Auswahl und der Briefbeleg blieben beim Wechsel erhalten. Der Ortsvergleich (`atlas.md`) gab der Ansicht eine Aufgabe, an der sich der Entwurf prüfen ließ.

### Entscheidungen des Operators ohne wörtlichen Satz

Diese Entscheidungen stehen im Journal mit ihrem Tag und sind hier nur mit ihrer Wirkung genannt: die Palette aus dem Logo bleibt (2026-11-14), die Einstiegskacheln der Übersicht entfallen (2026-11-14), der Brief-Dialog bleibt vollständig (2026-11-14), die Forschungspfade verlassen die Oberfläche, die Startansicht wird über die Seitenleiste gefiltert, die Unteransichten sind oben zu finden (2026-11-14), keine Ampel für die Datenlage (2026-10-29), die Ausnahme für die Zellen der Heatmap (E6, 2026-11-05).

### Aussagen, die bisher nur im Journal standen

2026-11-13 und 2026-11-14, Briefsätze:

> alles refactoren und kuratieren

2026-11-15 bis 2026-11-16, Version 0.9.0:

> wir wollen in allen deisne projekt alels weiter msetzen udn alles auf eien fertige stabiel version brignen udn auch alles evaluieren udn optimier udn kuratiern udn refacotren

> ja, v0.9.0 passt

2026-11-29, Ausbauplan:

> ich will den corresexplroer deutlich verbessern udn optimieren udnauch ausbauen udn eine chtes tool machen! das man wirklich verwenden kann!

> ja, alle vier, trag den plan ein und leg los

2026-11-29, Veröffentlichung und Sessionende:

> curate & distil

> push udn lass usn die session kontolliert beenden
