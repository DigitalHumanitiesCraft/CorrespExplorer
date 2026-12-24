# Late visualizations of CorrespExplorer, November and December 2026

Scope: v0.9.0 (16 November 2026), 439d8d2 (29 November 2026) and b698490 (24 December 2026, the public version). Every image was taken with headless Chromium at 1280 by 800 pixels from a local export of the version, with the bundled Hugo Schuchardt Archiv (11,576 letters, 304 of them without a year), unless the entry says otherwise. Every image was looked at after capture.

How to read the entries:

- Statements about what is visible come from the images. Sentences that begin with "Judgement" are the assessment of the agent who wrote these notes.
- The owner's words are quoted verbatim in German from `knowledge/design.md`. Reasons come from `knowledge/journal.md` and the Git history. Where no reason was found, the entry says "reason not recorded".
- The owner formally accepted none of these builds. The one recorded approval of a view concerns the overview at b189cb5.
- Read in full for this file: the relevant sections of `design.md` and the December entries of `journal.md` that are cited. `journal-archive.md` and `network-figures.md` were not read, so a reason may stand there that is marked here as not recorded.

## v0.9.0

### Start figure, one letter through all figures

- Image: v0.9.0-start.png
- Question: What does a single letter contribute to each view of the collection?
- Encoding: an envelope card holds one real letter (Urquijo to Schuchardt, Saint-Jean-de-Luz, 13 June 1913). The numbers 1 to 6 mark its sender, place, date, mentioned person, mentioned place and topic in the figures for persons, places, years, mentions and topics. Persons and places are dots, letters per year are bars stacked by language.
- Better than today: it explains the data model and the figures through an example. The public version has no picture that connects one letter with several figures.
- Weakness: seven small figures compete, the mentioned-person circle and the topic rows are hard to read, and the violet and grey of the topics are not explained.
- Why it went: the owner liked it and found it too full. „Das ist eine sehr gute Idee. Da haben wir quasi so eine Art Dashboard der Visualisierungen.“ Later: „Das ist schon gut, das ist wirklich kreativ, aber ich glaube, wir können es nach wie vor verbessern.“ and „Es ist ein bisschen sehr dicht, und es ist wirklich sehr voll, das Ganze.“ It disappeared with the start page when the import moved into the explorer (journal, 2026-12-24 "Import in den Explorer gezogen, frühere Startseite entfernt", commit 1bf1635). The journal lists it as dropped and gives no reason against the figure itself.
- Worth carrying over: when a letter is open, mark it in every visible figure at the same time.

### Overview with four linked figures

- Images: v0.9.0-overview.png, v0.9.0-overview-years-selected.png
- Question: Who wrote when, from where and about what, and how do these answers change together?
- Encoding: letters per year as bars stacked by language, persons as dots in a circle, sending places as dots on a map, seven topics as rows of year bars. Circle, map and topics take the colour of the majority language. Count unit is the letter in the bars and the size of the dots.
- Better than today: choosing 1911 to 1917 (2,163 letters) greys everything else in all four figures, and the headings change with it ("276 von 1.031 Personen"). The whole collection stays visible behind the selection. The group of persons has a picture of its own, which today is a list of names.
- Weakness: the language bar gave short segments a minimum width, so German took 35 instead of 68 per cent (journal, 2026-12-22, corrected in 79d76b9). A name label covers dots in the circle.
- Why it changed: the state at b189cb5 was approved, „Ja, das finde ich gut.“, and on 28 November the owner asked to remember the interplay: „nicht vergessen, wie hier diese Visualisierung zusammenspielt. Das war schon cool auch.“ On 23 December he said „fast zu voll oder ?“ and agreed to a simplification proposed by the coordinating session. Circle, language bar and language colour outside the time band were removed (commit 6455afb).
- Worth carrying over: one selection, visible in every figure at once, over a pale version of the whole.

### Map

- Image: v0.9.0-map.png
- Question: Where were the letters sent from?
- Encoding: clusters on a base map from an external tile service, number and size are letters, colour is the majority language.
- Better than today: smaller clusters keep more regions apart, and colour hints at language regions.
- Weakness: the first frame cuts off northern Germany and Britain, an explanation box lies on the map, clusters hide the places.
- Why it changed: clusters had counted something other than letters before, which the owner caught with „Warum ist 3 + 3 > 7?“. The first frame was corrected on 24 December (journal, "Orte nach Jahren statt Raum-Zeit, Empfangsorte auf der Karte"). On the map in general: „Und wo ist die Kartenansicht? Die war eigentlich eine Kernkomponente des ganzen Projektes.“
- Worth carrying over: numbers on a map must be letters and must add up when the map is zoomed.

### Letters beside the figure

- Image: v0.9.0-letters-drawer.png
- Question: Which letters stand behind the mark I have just chosen?
- Encoding: the map stays above, a list of the 59 letters from Graz in 1913 opens below it.
- Better than today: the behaviour is nearly the same in b698490. In the earlier image the map keeps more context.
- Weakness: the figure loses about half of its height, and both parts scroll.
- Why it changed: kept.
- Worth carrying over: figure and letters visible together. Judgement: a column at the side would cost the wide figures less than a panel below.

### Space-time

- Images: v0.9.0-space-time-tilted.png, v0.9.0-space-time-front.png, v0.9.0-space-time-top.png, v0.9.0-space-time-place-selected.png
- Question: When was each place active?
- Encoding: a base map with one column per place. Height is the year, width is letters per year, colour is the majority language of the year. Three fixed viewpoints: tilted, time from the front, map from above. Markers at the edge name 121 places outside the frame.
- Better than today: geography and time are in one picture. The view from above is a clean proportional map with place names, clearer than today's clusters. The front view reads as a set of year profiles ordered from west to east.
- Weakness: columns overlap in Central Europe. A click on a dense blue column selected Spital am Semmering with 2 letters. 1,439 letters without a year or without coordinates are missing, and the view says so.
- Why it changed: „Das finde ich jetzt wirklich sehr gut, aber vielleicht können wir das noch optimieren und verbessern.“, „hier wäre es gut, wenn ich die Karte darunter sehe, und es sind ein bisschen viele Kugeln, die sich überschneiden.“, „Jetzt ist einfach alles nur immer blau.“ and „Die Idee ist sehr gut, aber es ist ein bisschen schwierig zu bedienen“. The wide version of 29 November followed, see below.
- Worth carrying over: the front view, places ordered by longitude with time running upwards, needs no rotation and no overlap if each place gets its own lane. Judgement.

### Circle of correspondents

- Images: v0.9.0-network-circle.png, v0.9.0-network-mentions-ring.png, v0.9.0-network-spitzer.png
- Question: Who wrote with the central person, how much, and since when?
- Encoding: distance from the centre is the number of letters on a logarithmic scale, angle is the year of the first dated letter clockwise from 1860, size repeats the number of letters, colour is the majority language. The second image adds hollow dots for persons who are only mentioned.
- Better than today: nothing substantial, the figure is the same and today it fits the window.
- Weakness: the first image is cut at the bottom, with four rows of controls above it. Position on a circle has to be learned. With Spitzer in the centre one dot remains, because this archive holds the letters of one person.
- Why it changed: „Ich glaube, die Form von Netzwerk passt noch nicht ganz. Also, wir müssen uns noch mal überlegen, was hier überhaupt in Beziehung gestellt wird.“, 28 November „hier sidn zu viele ebenen und zu viel unruhe!“ and „Zeit und die Anzahl: Diese Achsen müssen noch irgendwie klarer formuliert werden“. The form was kept, the controls were reduced to one row on 23 December (commit 901a939).
- Worth carrying over: the first year of an exchange as an ordering of persons. Judgement: on a straight time axis it would need no explanation.

### Topics by years

- Images: v0.9.0-topics-grid.png, v0.9.0-topic-selected.png
- Question: Which topics come up when, and when do they peak?
- Encoding: one row per topic, one cell per year, tint is letters in four steps (1, 2 to 3, 4 to 9, 10 and more), an underline marks the peak year, a bar at the right gives the total. A chosen topic opens its correspondents, places and neighbouring topics.
- Better than today: nothing, b698490 shows the names in full and gives shares.
- Weakness: long names are cut, only the most frequent topics are in the first window, many letters have no topic (6,475 of the 11,272 dated letters have one, as the atlas of 439d8d2 states).
- Why it changed: the grid replaced an earlier form about which the owner had asked „braucht man das? Kann man das nicht irgendwie besser visualisieren? Das ist ein sehr behäbiges Interface.“ He chose the grid as main figure with the treemap beside it (commit 7cbe3c3).
- Worth carrying over: rows by years in which every cell is a selection of letters.

### Topic shares

- Image: v0.9.0-topics-treemap.png
- Question: How large is the share of each topic?
- Encoding: area is letters with the topic. Six topics are named, one block holds "1.268 weitere Themen".
- Better than today: the few names are readable.
- Weakness: the remainder takes most of the area. Letters with several topics count in several tiles, so the areas do not sum to the letters.
- Why it changed: every topic received its own tile (journal, 2026-11-28). „Bei der Tree Map bin ich mir noch nicht ganz sicher.“
- Worth carrying over: nothing beyond the total bar the grid already has. Judgement.

### Time

- Images: v0.9.0-time.png, v0.9.0-time-single-letters.png
- Question: How does the correspondence grow and fall, and which way do the letters go?
- Encoding: bars per year with a separate column for 304 letters without a date and hatching for imprecise dates. Below, letters per quarter mirrored by direction. For small selections (1859 to 1876, 577 letters) every letter is one dot, sent above the axis and received below, with open dots and range lines for imprecise dates.
- Better than today: the single-letter image fits the window. The figure itself still exists.
- Weakness: the change to single letters depends on the size of the selection and is not announced. Two time figures stand above each other with different units.
- Why it changed: „aber auch hier sind gerade viel zu viele Ebenen. Es ist zu viel Struktur, und Sachen mit Ausklappen sind irgendwie unpraktisch.“
- Worth carrying over: one dot per letter with direction and date precision in the mark. It is the only figure of all three versions in which each letter is visible.

### Flow of mentions

- Image: v0.9.0-mentions-flow.png
- Question: Who mentions a person, and whom does that person mention?
- Encoding: a Sankey figure with the person in the middle, band width is letters, colour is language.
- Better than today: both directions of mention are visible in one picture, today they are two lists in the person profile.
- Weakness: for Meyer-Lübke two sources fill the figure, almost all bands are blue, the lower edge is cut.
- Why it went: „Ja, so umbauen“ to the proposal of moving mentions into the person profile. Journal, 2026-12-24: „weil er höchstens 15 Personen je Seite zeigte und die Listen alle nennen“ (commit 0d4e0d6).
- Worth carrying over: mentions as a second kind of relation, kept apart from letters.

### Lists of letters, persons and places

- Images: v0.9.0-letters.png, v0.9.0-persons-list.png, v0.9.0-places-list.png
- Question: Which letters, persons and places are there, and where is the one I look for?
- Encoding: rows of text with counts, a year profile above the letters as navigation, a colour chip for the language.
- Better than today: the first letter stands higher in the window.
- Weakness: half of the place list is empty until a place is chosen.
- Why it changed: „Und hier ist ja eigentlich nur eine Liste. Das ist keine Informationsvisualisierung.“ and „Hier erscheinen mir Briefe und Personen so klassische Katalogansichten.“
- Worth carrying over: the wording relative to the central person, "von" and "an", which avoids naming the same person in every row.

### Comparison

- Images: v0.9.0-comparison.png, v0.9.0-comparison-filled.png
- Question: How do two correspondences differ?
- Encoding: two columns of numbers and ranked text lists.
- Better than today: nothing.
- Weakness: opens empty, and differences have to be found by reading. Topics were counted by spelling, 125 instead of 141 letters for the Revue internationale des études basques (journal, 2026-12-22 entries, corrected later).
- Why it changed: „Und können Liste und Vergleich nicht irgendwie zusammengeführt werden? Das ist ein bisschen zu viel Funktionalität.“ and „Ich will 1913 bei beiden Briefwechseln gezielt öffnen können, ohne dass wieder eine Menüebene dazukommt.“
- Worth carrying over: comparison as a state of an existing figure, without a view of its own. Judgement.

## 439d8d2

### Atlas entry page

- Images: 439d8d2-atlas.png, 439d8d2-atlas-collection-search.png
- Question: Which collection can I open, and what can I ask of it?
- Encoding: no figure. Four example collections, each with a question such as "Welche Briefe wurden 1913 aus Graz verschickt?". A dialog lists 512 published collections from correspSearch.
- Better than today: the entry through a question. Today the archive opens at once and the other collections are found in the import dialog.
- Weakness: a page without any picture of letters, file names as titles in the list of collections.
- Why it went: „https://dhcraft.org/CorrespExplorer/atlas.html  --> kann ganz weg. das gefällt mri gar nicht“ (commits ea009f5 and ab7d057). The search survived in the import dialog.
- Worth carrying over: example questions as links that open a filled view.

### Space-time map at full width

- Images: 439d8d2-atlas-space-time-tilted.png, 439d8d2-atlas-space-time-top.png, 439d8d2-atlas-space-time-graz-1913.png, 439d8d2-atlas-space-time-graz-wien.png, 439d8d2-atlas-space-time-letter-card.png, and inside the explorer 439d8d2-space-time-tilted.png, 439d8d2-space-time-top.png
- Question: When and from where were letters sent, and how do two places compare over time?
- Encoding: a tilted map with the year as height. Each mark is a block for one place and year, split by language. From above, rings with letter counts.
- Better than today: the figure takes the whole width. Choosing Graz 1913 leaves one marked block with a line down to the map, the title "Graz 1913" and the button "59 Briefe öffnen". Graz beside Wien (2,465 letters) puts two places on one time axis, with the map as orientation.
- Weakness: with all letters the columns still overlap in Central Europe. For Graz 1913 a large picture shows a single block. The count appears twice ("59 Briefe öffnen" and "Graz, 1913: 59 Briefe"). Inside the explorer, filter column and header bands leave the figure little room.
- Why it went: it answered „Alles, was ich hier jetzt gelb markiert habe, sind mir zu viele Strukturen, zu viel Text.“, „Mehr Platz für die Visualisierung nehmen.“ and the earlier „Wichtig ist auch die 3D-Ansicht, die wir dann eher haben, oder? Diese Karte alleine finde ich jetzt noch nicht so spektakulär.“ The journal of 2026-12-24 records an order of the owner to replace it with a readable form: „Auftrag des Operators, die Raum-Zeit-Ansicht durch eine lesbare Darstellung zu ersetzen“, and lists as dropped „drehbare Grundfläche, Blickrichtungen und die Sprachfarbe je Jahr“ (commit 7677bb2). The words of that order are not quoted in `design.md`.
- Worth carrying over: a few chosen places on a common time axis, with a line to their position on the map. Letters could also rise from the map into the time axis as a transition. Judgement.

### Year profile of a selection

- Images: 439d8d2-atlas-time.png, 439d8d2-atlas-time-graz-1913.png
- Question: How many letters were sent per year, and which ones in the year I choose?
- Encoding: large bars stacked by language. The chosen year keeps full colour, the other years turn pale.
- Better than today: the title states the selection as a sentence, "Briefe aus Graz im Jahr 1913", beside "59 Briefe öffnen". Letters without a year are a link beside the figure (46 for Graz).
- Weakness: filter column, topic field and day field surround one figure.
- Why it went: with the atlas, see above.
- Worth carrying over: the selection as a plain sentence in the title, and missing dates as a selectable group.

### Exchange of one pair

- Image: 439d8d2-atlas-exchanges-triangle.png
- Question: How did two persons write to each other over time?
- Encoding: letters per year mirrored by direction (Gauss and Bessel, 1804 to 1844).
- Better than today: works for a collection with several equal correspondents, a case the archive of one person cannot show.
- Weakness: doubled headings and four rows of controls above a small figure.
- Why it went: with the atlas.
- Worth carrying over: the mirrored profile for any pair of persons.

### Two editions of the same correspondence

- Image: 439d8d2-atlas-collections-schoenbach.png
- Question: Which letters does each edition record, and where do the editions differ?
- Encoding: two year profiles on one axis, one per edition, with a common line at 1900.
- Better than today: no counterpart in the explorer, only the edition cube.
- Weakness: few letters in much space, technical wording.
- Why it went: with the atlas. Reason for this figure not recorded.
- Worth carrying over: gaps as differences between sources.

### Connections

- Image: 439d8d2-atlas-connections.png
- Question: Which persons are mentioned in the selected letters?
- Encoding: a list with letter counts and links to the letters.
- Better than today: nothing, the persons list of b698490 can be sorted by mentions.
- Weakness: no figure.
- Why it went: with the atlas.
- Worth carrying over: nothing specific.

### Letter calendar

- Image: 439d8d2-letters-calendar.png
- Question: On which days of a year were letters written, and in which direction?
- Encoding: months as rows, days as columns, the number of letters in the cell, one short line for incoming and one for outgoing letters.
- Better than today: the calendar still exists in the letters view of b698490 when one year is chosen (b698490-letters-year-calendar.png). It shows direction and names letters without an exact day ("Ohne genauen Tag in 1913 (5)"), which the separate calendar under Zeit does less directly.
- Weakness: numbers dominate, the lines are too small to compare.
- Why it changed: kept in the list view, a second calendar was added. The reason for having two is not recorded.
- Worth carrying over: the row for letters without an exact day.

### Exchange comparison page

- Images: 439d8d2-exchange-comparison.png, 439d8d2-exchange-comparison-letters.png
- Question: How did the exchanges with Lacombe and Urquijo develop side by side?
- Encoding: letters per year, from Schuchardt above the line in blue, to Schuchardt below in red, both persons on one time axis with one scale. A frame marks 1913 in both.
- Better than today: the page is unchanged in b698490. It is clearer than the comparison inside the explorer, because direction, war years and the common year are visible without reading numbers.
- Weakness: fixed to two persons, a design of its own, not reached from the main menu.
- Why it changed: kept.
- Worth carrying over: stacked mirrored profiles on one axis, with the letters of the chosen year opening directly below.

### Comparison in the explorer

- Image: 439d8d2-comparison.png
- Question: as above, for freely chosen persons.
- Encoding: bars with drawn depth, one row per exchange.
- Better than today: nothing.
- Weakness: opened at 1927 with 0 and 1 letters. The rows are shifted against each other, so equal years do not stand below each other.
- Why it changed: extended to three persons. No reason recorded for the depth effect.
- Worth carrying over: nothing, the page above solves the same task better. Judgement.

### Edition cube

- Image: 439d8d2-edition-cube.png
- Question: When and where are Schönbach's letters recorded, and where do the records disagree?
- Encoding: 35 of 36 records as single marks over a map, time as height, a card with the disputed place (Habrovany or Habrovan).
- Better than today: unchanged in b698490.
- Weakness: in English while the rest is German, and separate from the explorer.
- Why it changed: kept.
- Worth carrying over: disagreement between sources shown at the letter itself. A cube works with few records. Judgement.

### Explorer views with filter column

- Images: 439d8d2-overview.png, 439d8d2-map.png, 439d8d2-time.png, 439d8d2-topics-grid.png, 439d8d2-network-circle.png, 439d8d2-mentions-flow.png
- Question and encoding: as in v0.9.0.
- Better than today: the filters are always visible. The circle has one sentence that explains it: "Nach innen: mehr Briefe. Im Uhrzeigersinn: Jahr des ersten datierten Briefs."
- Weakness: the column takes 256 pixels from every figure.
- Why it changed: the column replaced the narrow rail (commit 0aa1ab2) and a word of the owner on that is not recorded. On filters in general: „Das mit den Filtern ist eh gut, aber es ist sehr streng, und man vergisst das ab und zu.“ In b698490 it is a panel opened from the header.
- Worth carrying over: the active filter must be visible in the figure as well as in a panel.

## b698490, the public version

### Overview

- Images: b698490-overview.png, b698490-overview-years-selected.png, b698490-overview-person-selected.png, b698490-filter-menu.png
- Question: What is in this collection, and what belongs to my selection?
- Encoding: letters per year stacked by language with range handles, places as grey dots sized by letters, persons and topics as rows with a small year profile and a total.
- Does well: true shares in the legend (Deutsch 68 %), persons and topics comparable over time, the count of letters missing from the map, the whole stays pale behind the selection.
- Overloads or misleads: a chosen person leaves a thin coloured strip in the time band, because the scale stays that of the whole. The heading "1.031 Personen" does not change with a person. Each small profile has its own scale, so heights cannot be compared between rows. The open filter panel covers the last quarter of the time band.
- Why it changed: „fast zu voll oder ?“ (6455afb), then „warum ist hero etwas frei. und kann man personen udn themen vl kompakter machen udn elegant zsuammen führen?“ and „aber was zeigt das an?“ (5607613). Also 22 December: „alles was gelb markiert ist kann weg oder in icon ode rtool tips!“
- Worth carrying over: rows with a year profile for persons and topics on one common time axis.

### Letters as a list

- Images: b698490-letters-list.png, b698490-letters-year-calendar.png, b698490-letter-dialog.png
- Question: Which letters belong to the selection, and what does this letter say about itself?
- Encoding: text rows, year profile, language chip, calendar for one year. The dialog shows the data of one letter.
- Does well: previous and next letter in the same exchange, link to the edition, mentions.
- Overloads or misleads: an explaining sentence, calendar, language bar and legend push the first letter to about 320 pixels, with a year chosen to about 730. The dialog covers the figure, so the place of the letter in the whole is lost.
- Why it is so: „Und hier ist ja eigentlich nur eine Liste. Das ist keine Informationsvisualisierung.“
- Worth carrying over: stepping through an exchange letter by letter.

### Chronicle

- Images: b698490-letters-chronik.png, b698490-letters-chronik-urquijo.png, b698490-letters-chronik-two-columns.png
- Question: In what order did the letters of an exchange follow each other?
- Encoding: text entries by date with the position in the exchange ("2. von 521 Briefen zwischen beiden"). Three layouts.
- Does well: the position of a letter in its exchange.
- Overloads or misleads: equal spacing hides pauses, and most of the width is empty. The layout named two-column repeats one centred column.
- Why it is so: „Das gefällt mir jetzt noch nicht. Da müssen wir noch einiges überarbeiten und verbessern. Einige Dinge waren früher besser.“ `design.md` adds that he did not say which. Moved into the letters view by commit 0d4e0d6.
- Worth carrying over: spacing by time, so that a pause is visible as a gap. Judgement.

### Calendar

- Images: b698490-letters-calendar.png, b698490-calendar-day-selected.png
- Question: On which days and weeks were letters written?
- Encoding: weeks and weekdays of one year, tint is letters per day, totals per week.
- Does well: names the day with most letters (4 February 1912, 23 letters) and opens exactly these. Inference from the date, not from the data: this is Schuchardt's seventieth birthday, and the view gives no hint of a reason.
- Overloads or misleads: the year does not fit the window, printed day numbers compete with the counts. Choosing a day replaces the calendar by a list.
- Why it is so: „Das ist ein bisschen schwierig, wenn man hier Unternavigationen hat und auch den Vergleichbereich. Das verstehe ich nicht ganz.“ refers to the time area with years, calendar, chronicle and comparison.
- Worth carrying over: unusual days as an entry point.

### Persons as a list

- Images: b698490-persons-list.png, b698490-persons-list-by-mentions.png
- Question: Who wrote, who received, who is only mentioned?
- Encoding: text rows with counts for sent, received and mentioned, colour chip for the majority language.
- Does well: 1,377 persons who are only mentioned are included and can be sorted by mentions. Meyer-Lübke stands first with 389 mentions and 72 letters.
- Overloads or misleads: three unexplained controls per row, no comparison by eye.
- Why it is so: „Hier erscheinen mir Briefe und Personen so klassische Katalogansichten.“
- Worth carrying over: letters against mentions as two measures of presence. Judgement: a scatter of both would show talked-about persons who hardly wrote.

### Person profile

- Images: b698490-person-profile-urquijo.png, b698490-person-profile-dovidio.png, b698490-person-profile-saussure.png
- Question: How did this exchange begin, pause and end, and when was the person spoken of?
- Encoding: three bands on one time axis: mentions in letters of others, letters from the person above and to the person below the line, all letters of the collection in pale. A bracket marks the longest pause. With few letters each letter is a block.
- Does well: the strongest analytic figure of the public version. D'Ovidio pauses 4 years and 9 months in the war. Saussure has no letter and 37 mentions, and the view says so.
- Overloads or misleads: the scale of the blocks changes between persons without notice. The language bar repeats the legend. The lists below are cut off.
- Why it is so: „ja! das sit interessant! aber sit es perfekt? also will man damit arbeiten.“ and „heir sit zu viel text?“, after which notes moved into the figure (25e5f0d, 2c8a903).
- Worth carrying over: mentions, both directions and the pause on one axis.

### Circle of correspondents

- Images: b698490-network-circle.png, b698490-network-mentions-ring.png, b698490-network-spitzer.png
- Question: Who wrote with the central person, how much, and since when?
- Encoding: as in v0.9.0, with a list of persons at the right.
- Does well: fits the window, one row of controls.
- Overloads or misleads: only two names inside the figure. The dot of Urquijo, third in number of letters, lay hidden under that of Lacombe (journal, 2026-12-24 "Befunde der Durchsicht behoben", fixed after this version in d70b699). More than 900 focusable marks. The journal states that for collections around one person the network shows hardly more than the list.
- Why it is so: „Ja, diese Netzwerke, die schauen immer so aus. Ich bin mir nicht sicher, ob das wirklich die beste Netzwerkvisualisierung ist.“ and „Hier mit einem Dropdown arbeiten, und alles, was gelb hinterlegt ist, das kann man irgendwie kompakter im User Interface zusammenführen, oder?“ (901a939).
- Worth carrying over: see v0.9.0.

### Comparison of persons, places and periods

- Images: b698490-comparison.png, b698490-comparison-three-persons.png, b698490-comparison-places.png, b698490-comparison-periods.png
- Question: How do two or three exchanges, places or periods differ?
- Encoding: persons as bars with drawn depth and a number above each, one row per person. Places and periods as two columns of numbers and ranked lists.
- Does well: three persons in one frame. Lacombe stops and Spitzer rises in the war years. Periods show content: 1909 to 1913 is led by Baskisch, 1914 to 1918 by Erster Weltkrieg.
- Overloads or misleads: the rows are shifted, so the line for 1912 is slanted and the same year stands at three positions. Rows of zeros print numbers where a gap would do. It opened at 1927 with 0 and 1 letters, although `design.md` describes the best year of the weaker exchange. For places the list "Top-Orte" repeats the chosen place. Places and periods open empty.
- Why it is so: see the comparison in v0.9.0. The reason for the depth effect is not recorded.
- Worth carrying over: two periods compared by their topics, drawn as a difference and not as two lists. Judgement.

### Map

- Images: b698490-map.png, b698490-map-drawer-graz-1913.png
- Question: Where were the letters sent from, or received?
- Encoding: clusters with letter counts on a base map from an external tile service.
- Does well: the first frame holds Europe, the note names what is missing ("1.284 Briefe fehlen: 576 ohne bekannten Absendeort, 708 an Orten ohne Koordinaten").
- Overloads or misleads: large clusters (3,695 in the largest) hide Graz, the most important place. With Graz 1913 chosen, the map zooms in so far that the surroundings disappear.
- Why it is so: „Ich glaube, mit der Karte können wir noch mehr Platz nutzen.“
- Worth carrying over: the breakdown of missing letters. Judgement: the quiet proportional dots of the overview map are more readable than the clusters.

### Places by years

- Images: b698490-place-years.png, b698490-place-years-saint-jean-selected.png
- Question: From where did letters come in which year?
- Encoding: one row per place, one cell per year, tint is letters, with a column for letters without a year and a total.
- Does well: replaces the overlapping columns with something legible, and every cell opens its letters.
- Overloads or misleads: 774 rows ordered by number only, so geography is gone. The chosen row lies outside the visible part and the panel with the letters covers it.
- Why it is so: commit 7677bb2, see the space-time map. The journal adds „Vom Operator nicht gesehen.“
- Worth carrying over: the same grid for topics and places. Judgement: ordering the rows by longitude or distance from Graz would bring back geography.

### Places as a list

- Images: b698490-places-list.png, b698490-place-detail-graz.png
- Question: Who wrote from this place, when, and in which languages?
- Encoding: text rows, at the right the detail of one place with senders, year profile and languages.
- Does well: tells that 1,851 of 2,371 letters from Graz are by Schuchardt himself, which a map of senders does not say.
- Overloads or misleads: the right half is empty before a choice.
- Why it is so: reason not recorded.
- Worth carrying over: separating the letters of the central person from those of others at a place.

### Time

- Images: b698490-time.png, b698490-time-single-letters.png
- Question: How many letters per year, and in which direction?
- Encoding: as in v0.9.0. Title "Briefe je Jahr", peak labelled 1912 (510).
- Does well: names the imbalance of the archive in numbers, 2,328 from and 8,778 to Schuchardt.
- Overloads or misleads: repeats the time band of the overview at a larger size, the single-letter figure is cut at the bottom.
- Why it is so: „aber auch hier sind gerade viel zu viele Ebenen.“
- Worth carrying over: single letters as marks, extended to all letters. Judgement.

### Topics

- Images: b698490-topics-grid.png, b698490-topic-selected.png, b698490-topics-treemap.png
- Question: Which topics come up when, with whom and from where?
- Encoding: grid as in v0.9.0. The shares now give each topic its own tile.
- Does well: full names. The chosen topic lists its correspondents with share ("Kluge, Friedrich 13 von 70, 19 %").
- Overloads or misleads: most tiles of the shares view are unreadable, and more than 1,600 of them are focusable. Its reference number included letters without a topic (corrected after this version in d70b699).
- Why it is so: „Bei der Tree Map bin ich mir noch nicht ganz sicher.“
- Worth carrying over: the share of a correspondent's letters that touch a topic.

### Exchange comparison and edition cube

- Images: b698490-exchange-comparison.png, b698490-exchange-comparison-letters.png, b698490-edition-cube.png, b698490-edition-cube-all.png
- Question, encoding, strengths: as in 439d8d2. The comparison page gained the link "Andere Personen vergleichen".
- Overloads or misleads: both pages have their own typography and header, and the images show no link back to a selection in the explorer.
- Why it is so: „Ich will 1913 bei beiden Briefwechseln gezielt öffnen können, ohne dass wieder eine Menüebene dazukommt.“ for the comparison.
- Worth carrying over: see 439d8d2.

### Basket

- Images: b698490-basket.png (empty), b698490-basket-filled.png (the first five persons of the list)
- Question: What do the persons, letters and places I collected have in common?
- Encoding: letters per year stacked by person, four number tiles, further tabs for network, map and details.
- Does well: a personal selection that can be shared as a link.
- Overloads or misleads: the stack counts letters several times. A letter between Schuchardt and Lacombe is in both colours, so 1912 reaches almost 700 although the archive has 510 letters in that year. English and German labels are mixed.
- Why it is so: marked as unfinished in 2025 (journal: „weil die Visualisierungen unvollständig sind“). Reason for the stacked form not recorded.
- Worth carrying over: collecting letters and sharing the collection. Never stack groups that overlap.

### Import dialog

- Image: b698490-import-dialog.png
- Question: How do I open my own or published letters?
- Encoding: no figure. File, address and search for published letters.
- Does well: three ways in one dialog, with a statement on what is sent to other services.
- Overloads or misleads: nothing shown of what a file contains before it opens.
- Why it is so: journal, 2026-12-24 "Import in den Explorer gezogen, frühere Startseite entfernt".
- Worth carrying over: the function as it is.

## Inventory of b698490

### Views and pages

Counting rule: visible and enabled links, buttons, fields, disclosure headings and elements with a control role or tabindex 0 whose centre lies inside 1280 by 800 pixels and is not covered. "All" includes the header and footer, which hold 14 or 15 of them. SVG marks that can be focused are listed separately. Marks drawn on a canvas and map clusters are not counted. All addresses below use `json=data/hsa-letters.json`.

| View or page | Address | All controls | Focusable SVG marks |
| --- | --- | --- | --- |
| Overview | explore.html?view=overview | 45 | 0 |
| Letters, list | explore.html?view=letters | 127 | 0 |
| Letters, one year with calendar | explore.html?view=letters&yearMin=1913&yearMax=1913 | 232 | 0 |
| Letters, chronicle | explore.html?view=letters&variant=chronik | 26 | 0 |
| Persons, list | explore.html?view=persons | 56 | 0 |
| Person profile | explore.html?view=persons&person=18030027 | 39 | 62 |
| Network | explore.html?view=network | 47 | 937 |
| Network with mentions | explore.html?view=network&variant=mentions | 47 | 937 |
| Comparison, persons | explore.html?view=comparison | 24 | 0 |
| Comparison, places | explore.html?view=comparison&compareMode=places | 34 | 0 |
| Comparison, periods | explore.html?view=comparison&compareMode=periods | 28 | 0 |
| Map | explore.html?view=map | 36 | 0 |
| Places by years | explore.html?view=place-years | 38 | 0 |
| Places, list | explore.html?view=places | 28 | 0 |
| Time | explore.html?view=timeline | 96 | 0 |
| Calendar | explore.html?view=activity | 19 | 207 |
| Topics, grid | explore.html?view=topics | 43 | 0 |
| Topics, shares | explore.html?view=topics&variant=treemap | 1643 | 0 |
| Exchange comparison | briefwechsel.html | 47 | 0 |
| Edition cube | edition-cube.html?record=schoenbach001 | 13 | 15 |
| Basket, empty | wissenskorb.html | 6 | 0 |
| About | about.html | 4 | 0 |

`test.html` is a test page in the exported folder and was not opened.

### Addresses that redirect

Followed in the browser with the bundled archive:

- `index.html`, `start.html` and `explore.html` without parameters lead to the overview of the archive.
- `atlas.html` with any old selection leads to the overview of the archive and loses the selection. Tested with `atlas.html?dataset=hsa&view=time&place=2778067&from=1913&to=1913`. By the code in `entry-redirect.js` only `source` survives, and only when it starts with `https://correspsearch.net/api/`; it becomes `cs`.
- `index.html` and `start.html` drop `dataset`, `demo`, `tour` and `classic` and pass on every other parameter.
- `view=questions` leads to the overview, `view=spacetime` to `place-years`, `view=chronik` to `letters` with `variant=chronik`, `view=mentions-flow` to `persons` with `sort=mentions-desc` (with `mention`, that person becomes `person`).
- A view for which the collection has no data leads to a related view with a notice.

### Parameters of explore.html

Collection:

- `json`: a file below `data/`. `cs`: a query to the correspSearch interface. `files`: the file list of the import. `demo`: suppresses a notice. `notice`: `dataset-missing` is written by the explorer itself.

View:

- `view`: overview, letters, persons, network, places, map, place-years, timeline, activity, topics, comparison.
- `variant`: `mentions` or `whole` (network), `treemap` (topics), `chronik` (letters). `whole` is dropped with a notice when the collection has a central person.

Filters, valid in every view:

- `yearMin`, `yearMax`, `year`, `undated=1`, `langs` (list with commas), `person`, `partner`, `mention`, `subject`, `place`, `receiving`, `precise=1`, `known=1`, `located=1`.
- `feat`: undated, dateImplausible, dateInferred, dateText, dateBound, placeInferred, postmark, address, multiSenders, multiRecipients, records, recordsDiffer, parallels, forwarded.
- `drawer=1`: the letters below the figure are open.

Parameters of single views:

- letters: `day`, `dayDirection`, `search`, `layout` (cards, compact, timeline). `letter` opens the dialog over any view.
- persons: `sort`.
- places, map and place-years: `placeRole=received`. It is ignored and removed when the collection names no receiving places, as in the bundled archive. places: `placeDetail`.
- activity: `calendarYear`, `calendarDay`.
- comparison: `compareMode` (persons, places, periods), `compareA`, `compareB`, `compareC`, `compareYear`.

### Parameters of the other pages

- `briefwechsel.html`: `year`. Its filters for place and topic are not in the address.
- `edition-cube.html`: `record`, for example `schoenbach001`.
- `wissenskorb.html`: `json`, `basket_letters`, `basket_persons`, `basket_places`, `basket_dataset`, `basket_v` (value 2 for the current format, older links without it are still read).

### Parameters of the retired atlas

Version 439d8d2 read these from its address (`atlas.js`): `dataset`, `source`, `view` (map, time, space, spacetime, exchanges, collections, connections), `from`, `to`, `place`, `comparePlace`, `day`, `month`, `camera`, `series`, `collectionYear`, `dateReading`, `geo`, `year`, `record`, `open`, `detail`, `import`, `q`, `catalogSource`, `pair`, `comparePair`, `exchangeYear` and the filters `sender`, `recipient`, `mention`, `topic`, `receiving`, `language`. Judgement: the new version can do better than the public one here, since `from`, `to`, `place`, `day` and most of these filters have equivalents.
