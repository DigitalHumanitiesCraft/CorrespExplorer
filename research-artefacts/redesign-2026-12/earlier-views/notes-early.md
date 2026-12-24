# Earlier views, November 2025 to 14 November 2026

These notes cover the visualizations of four earlier versions: 3a958f0 (November 2025, the predecessor HerData), 8851720 (December 2025), 34fedd9 and d38b4c8 (both 14 November 2026). "Today" means the public version b698490. The images show the Hugo Schuchardt Archiv (11,576 letters, one central person in every letter), except the HerData ones and `34fedd9-start-figure.png`, which shows the tutorial dataset. All images are 1280 by 800 pixels, except `8851720-mentions-flow-wide.png` at 1840 by 1000.

Each entry has the same fields. "Better than today", "Weakness" and "Carry over" are the capturing agent's judgement from the pictures and from use, unless a source is named. "Dropped or changed" rests on the named commit or document. The owner's words are quoted in German from `knowledge/design.md` unless another source is named. An omission inside a quotation is marked [...].

The owner did not compare these versions side by side. On what was better in the earlier chronicle, `design.md` records: "Was ihm früher besser gefiel, hat er nicht benannt."

## Overview

### Dataset page with tiles and research paths (8851720)

- Images: `8851720-overview.png`
- Question: What is in this dataset, and where can I start?
- Encoding: No letters are drawn. Totals, three quality badges, six tiles that lead to views, and research questions listed as paths.
- Better than today: The questions a researcher might ask are written out.
- Weakness: The first screen shows no data. The badge "100% Datiert" is wrong, since 304 letters have no year.
- Dropped or changed: Tiles removed in `eb0501a`, paths removed from the interface in `00058d7`. Owner: "Die Forschungspfade finde ich eigentlich gar keine gute Idee. Das schaut mir, das versteht keiner. Warum nicht gleich direkt in die Daten gehen?"
- Carry over: Research questions as a check on the views, not as a menu.

### Years with ranked bars (34fedd9)

- Images: `34fedd9-overview.png`, `34fedd9-overview-filtered.png` (one correspondent selected)
- Question: When were the letters written, and which persons, places, topics and languages occur most?
- Encoding: Stacked columns per year, colour is language, unit is letters. Below, ranked bars with numbers, counted inclusively. Every bar is a filter. After a selection the whole holding stays pale behind it on the same scale.
- Better than today: The filtered picture shows at once how small and how late one exchange is within the whole.
- Weakness: The central person fills the first bar and flattens the others in the list. On its own the lower half reads as a table.
- Dropped or changed: Stacking answered the owner's "Es ist sehr viel blau. Können wir hier nicht einen Stacked Bar Chart machen?" (`00058d7`). Replaced the same day by the dashboard in `c6185bc`.
- Carry over: The whole always stays visible behind the selection, on one scale.

### Dashboard of small real views (d38b4c8)

- Images: `d38b4c8-overview.png`, `d38b4c8-overview-filtered.png` (1885 to 1893 dragged, 1,736 letters)
- Question: How do time, persons, places, languages and topics of a selection hang together?
- Encoding: Stacked years with two handles, a language bar that is legend and filter in one, a small correspondence circle, a small map, and topic profiles by year. Colour is language in all of them except the topics, which are violet unless they are languages.
- Better than today: Dragging a period changes every figure at once, and persons who began in that period light up as a sector of the circle. Today's overview shows fewer dimensions as figures.
- Weakness: Five figures compete, and nothing explains the axes of the circle.
- Dropped or changed: The owner first said "Aber das geht auf jeden Fall in die richtige Richtung. So ist das wirklich cool.", then "Ja, das finde ich gut.", and on 28 November "nicht vergessen, wie hier diese Visualisierung zusammenspielt. Das war schon cool auch." On 23 December: "fast zu voll oder ?" Simplified in `6455afb`. Persons and topics were joined in `5607613` after "kann man personen udn themen vl kompakter machen udn elegant zsuammen führen?".
- Carry over: The interplay, with fewer figures. This is the interaction the owner praised most consistently.

## Start figure

### One letter and the data it feeds (34fedd9, d38b4c8)

- Images: `34fedd9-start-figure.png` (tutorial), `34fedd9-start-figure-hsa.png`, `d38b4c8-start-figure.png`
- Question: What does one letter record contain, and where does it appear in the figures?
- Encoding: One real letter as a card, small figures of the whole holding around it. In 34fedd9 thin lines connect a field with its mark. In d38b4c8 the numbers 1 to 6 stand both on the card and in the figures.
- Better than today: Today has no explanation that uses a real letter. This figure explains both the data model and the marks.
- Weakness: The lines cross and are too pale. With ten small figures the page is dense. In 34fedd9 a third band mostly says "nicht im Bestand".
- Dropped or changed: Owner on the first version: "Das ist eine sehr gute Idee. Da haben wir quasi so eine Art Dashboard der Visualisierungen." Then: "Die Linien müssen noch irgendwie klarer sein" and "Es ist ein bisschen sehr dicht". The numbers replaced the lines in `d38b4c8`. On 28 November the owner found the figures shown together too complex (paraphrase in `journal.md`), and an Atlas entry page followed. The start page was removed in `1bf1635`, after the owner had rejected the Atlas page.
- Carry over: The same letter marked in every view. This also works as a permanent rule: a chosen letter stays marked wherever it appears.

## Time

### Letters per year (8851720, 34fedd9)

- Images: `8851720-timeline.png`, `8851720-timeline-hover.png`, `34fedd9-timeline.png`
- Question: How many letters survive per year, and in which languages?
- Encoding: Stacked columns, height is the number of letters, colour is language. The hover label lists the count per language. In 34fedd9 undated letters have their own column.
- Better than today: The hover label gives the full breakdown of a year. A click on a segment filters year and language together (seen in the hint text and code, not captured).
- Weakness: In December the caption counts 301 undated letters, but their column is missing. The strong blue against pastels makes German look more important than it is.
- Dropped or changed: The missing column was a fault, a class overruled the style (`journal-archive.md`, 2026-10-29). The palette changed on 2026-11-14 ("Farbrollen, Sprachpalette und Listen als Zeilen").
- Carry over: One click on a segment selects exactly year and language.

### One mark per letter, by direction (d38b4c8)

- Images: `d38b4c8-timeline.png` (whole period, counted in quarters), `d38b4c8-timeline-letters.png` (577 letters, 1859 to 1876), `d38b4c8-timeline-letters-hover.png`, `d38b4c8-timeline-person.png` (447 letters of one correspondent)
- Question: Who wrote when, and how does writing alternate between the two sides?
- Encoding: Each dot is one letter on a true time axis. Letters from the central person stand above the axis, letters to them below. Colour is language, a hollow dot marks an imprecise date. Up to 600 letters are drawn singly (`LETTER_LIMIT`), larger selections become mirrored columns.
- Better than today: Nothing essential was lost, today's time view still draws the dots below that limit (checked for the same period). The earlier view reached them for one person too, where today's profile showed columns in the captured case.
- Weakness: In the whole period the letters disappear into columns, so the best part is hidden until one filters. With one person who only wrote, the lower half is empty and nothing says why.
- Dropped or changed: Built in `c6185bc`. Owner: "Auch das geht definitiv in die richtige Richtung, aber auch hier sind gerade viel zu viele Ebenen. Es ist zu viel Struktur, und Sachen mit Ausklappen sind irgendwie unpraktisch."
- Carry over: The strongest evidence for the hypothesis that every letter is a visible mark. Position, direction, language and date precision are readable in one dot, and the label places it in the exchange ("66. von 174 Briefen zwischen beiden"). Open question: a form that keeps single letters at more than 11,000.

### Chronicle (8851720, 34fedd9)

- Images: `8851720-chronik.png`, `8851720-chronik-pairs.png`, `8851720-chronik-enriched.png`, `8851720-chronik-pairs-enriched.png`, `34fedd9-chronik.png`
- Question: In which order were the letters written, and which one opened an exchange?
- Encoding: One entry per letter on a vertical line, order is time, distance is not. A star or flag marks a first letter. The pairs layout puts sender and recipient left and right. After an explicit query to Wikidata it adds portraits, a life bar and the age at writing.
- Better than today: Portraits and ages turn names into people, for example a 23-year-old writing to a scholar of 35. Today's chronicle has no portraits.
- Weakness: Two or three letters per screen in the card layout, half the width empty. The position is unreliable in December: the same letter reads "2/136" without a filter and "2/17" with a period chosen, and 136 counts one direction only.
- Dropped or changed: Built in `7959a5c` and `f728c72`, folded into the time view in `c6185bc`, back in `e39ae64`, now a form of the letter list (`0d4e0d6`). Owner: "Einige Dinge waren früher besser. Also, ich glaube, wir haben das ein bisschen sehr krass eingedampft." Later: "Und wieder haben wir zu viele Ebenen drin, oder?"
- Carry over: Age and portrait at the selected letter, loaded only on request. "Erster Brief" as a mark in the time figure.

### Calendar of days (8851720, 34fedd9)

- Images: `8851720-activity.png` (all years), `8851720-activity-1912.png` (one day selected), `34fedd9-activity.png`
- Question: On which days were letters written, and which days stand out?
- Encoding: One cell per day, tint is the number of letters in four steps, one strip per year. A click on a day lists its letters.
- Better than today: 4 February 1912 is visibly dark, one click shows its 23 letters below. Today's calendar does the same with day numbers and also offers all years (`design.md`), so little was lost.
- Weakness: Cells are tiny, half the width is unused, "Aktivster Tag" is empty, and the year buttons skip years. Green has no meaning elsewhere in the tool.
- Dropped or changed: Built in `aa73072`, deleted in `7183cac` after the time views were merged. It returned as a letter calendar (`e39ae64`) after the owner said of a list: "Und hier ist ja eigentlich nur eine Liste. Das ist keine Informationsvisualisierung."
- Carry over: The outlier leads straight to its letters. A dense day is a question (a birthday, a death, a collective mailing) that only the letters answer.

## Persons and relations

### Contemporaries and topic network (8851720)

- Images: `8851720-network.png`, `8851720-network-entry-year.png`, `8851720-network-topics.png`
- Question: Which correspondents were active in the same years, and which topics occur in the same letters?
- Encoding: Force layout, dot size is letters, a line means shared years or shared letters. Position has no meaning. Fifty of 990 persons and 1,005 of 10,959 links are drawn. One option colours persons by the year they entered.
- Better than today: Colour by entry year shows generations of correspondents at a glance.
- Weakness: A knot in which almost everybody is linked to everybody. Shared years are not a relation, and the figure does not say so.
- Dropped or changed: Owner: "Ja, diese Netzwerke, die schauen immer so aus. Ich bin mir nicht sicher, ob das wirklich die beste Netzwerkvisualisierung ist." Replaced by the correspondence circle in `e9cd779`. `network-figures.md` calls such links projections.
- Carry over: Entry year as an ordering of persons, on an axis and not as a colour in a knot.

### Correspondence circle (34fedd9, d38b4c8)

- Images: `34fedd9-network.png`, `34fedd9-network-hover.png`, `34fedd9-network-selected.png`, `d38b4c8-network.png`, `d38b4c8-network-hover.png`, `d38b4c8-network-selected.png`, `d38b4c8-network-mentioned.png`, `d38b4c8-network-whole.png`
- Question: With whom did the central person exchange how many letters, and since when?
- Encoding: One dot per correspondent. Distance to the centre is the number of letters on a logarithmic scale, the angle is the year of the first letter, colour is language in d38b4c8. Mentioned persons form an outer ring. "Gesamt" is a second form with a star of fifty persons.
- Better than today: It shows all 1,030 correspondents in one picture. Today still has the circle, now with a list of persons beside it.
- Weakness: Two unusual axes have to be learned. Most dots crowd on the rim, because most persons have one letter. Choosing a correspondent leaves a nearly empty circle with one dot. The outer ring doubles the density. The star repeats that everybody wrote to one person.
- Dropped or changed: Owner: "Ich glaube, die Form von Netzwerk passt noch nicht ganz. Also, wir müssen uns noch mal überlegen, was hier überhaupt in Beziehung gestellt wird." and "Zeit und die Anzahl: Diese Achsen müssen noch irgendwie klarer formuliert werden" and "hier sidn zu viele ebenen und zu viel unruhe!". It left the overview in `6455afb`. The whole network exists only without a central person since `0d4e0d6`.
- Carry over: Start and volume of all exchanges in one figure, but on straight axes. `network-figures.md` proposes one row per correspondent over time with one mark per letter.

### Mentions as a flow (8851720, 34fedd9, d38b4c8)

- Images: `8851720-mentions-flow.png`, `8851720-mentions-flow-wide.png`, `34fedd9-mentions-flow.png`, `d38b4c8-mentions-flow.png`
- Question: Who writes about a person, and about whom does that person write?
- Encoding: Sankey figure, one person in the middle, ribbon width is the number of letters that mention someone, at most 15 persons per side.
- Better than today: Both directions of talking about someone are visible as one shape. Today they are two lists below the person's time axis.
- Weakness: In December the right side is missing. The code matches the sender's identifier with that of the mentioned person, and 11,653 of 17,413 mentions had no identifier. Names on the left and the central name are cut off. In November the lower ribbons run out of the picture. Time is absent.
- Dropped or changed: Built in `9a03db5`, removed in `0d4e0d6`. `journal.md`: "der Sankey-Fluss samt d3-sankey, weil er höchstens 15 Personen je Seite zeigte und die Listen alle nennen". The owner approved the proposal with "Ja, so umbauen". The journal also records that the flow counted letters to the person as mentions in other holdings.
- Carry over: Mentions as a relation of their own, separate from exchange. The time row of mentions in today's profile is the better base, the two-sided shape could join it.

### Persons as a list (8851720, 34fedd9, d38b4c8)

- Images: `8851720-persons.png`, `34fedd9-persons.png`, `d38b4c8-persons.png`
- Question: Who corresponded, and how many letters did each person send and receive?
- Encoding: Rows sorted by number of letters, with sent and received as numbers.
- Better than today: Sent and received stand at every name, so an exchange with one side missing is visible as "447 gesendet, 0 empfangen".
- Weakness: The imbalance has to be read, not seen. December spends a card and a circle of initials on each person.
- Dropped or changed: Cards became rows on 2026-11-14 because cards broke a house rule (`journal-archive.md`). Owner's judgement on the list itself not recorded.
- Carry over: Draw the balance of both directions as a small mirrored bar in each row.

### Comparison (8851720, 34fedd9, d38b4c8)

- Images: `8851720-comparison-persons-fault.png`, `8851720-comparison-periods.png`, `8851720-comparison-places.png`, `34fedd9-comparison-persons.png`, `d38b4c8-comparison-persons.png`
- Question: How do two persons, periods or places differ in volume, places, topics and partners?
- Encoding: Two columns of numbers and ranked lists. No marks, no common scale.
- Better than today: It also compared periods and places. Today compares exchanges on a common time axis.
- Weakness: The reader has to do the comparing. In December the comparison of persons finds 0 letters.
- Dropped or changed: The fault was fixed in `b32c420` (wrong keys). Owner: "Und können Liste und Vergleich nicht irgendwie zusammengeführt werden? Das ist ein bisschen zu viel Funktionalität."
- Carry over: Comparison as a second selection inside any figure, including two periods.

## Places

### Map (8851720, 34fedd9, d38b4c8)

- Images: `8851720-map.png`, `34fedd9-map.png`, `d38b4c8-map.png`
- Question: Where were the letters sent from?
- Encoding: Circle per place or cluster, colour is the most frequent language of a single place. Clusters are one colour. The number in a cluster counts places in December and letters in November.
- Better than today: Hardly anything. Today clusters are coloured by language as well, and missing letters are named with a link.
- Weakness: In December the dark tiles now read "API KEY REQUIRED", so the picture does not show the state of that time. Clusters hide the places people look for.
- Dropped or changed: Base map changed in `5cea2bf`. The journal states: "CARTO liefert nur noch einen API-Key-Platzhalter". The cluster count changed after the owner asked "Warum ist 3 + 3 > 7?". Owner on its rank: "Und wo ist die Kartenansicht? Die war eigentlich eine Kernkomponente des ganzen Projektes."
- Carry over: A number on a mark always counts letters.

### Space and time (34fedd9, d38b4c8)

- Images: `34fedd9-spacetime.png`, `34fedd9-spacetime-front.png`, `34fedd9-spacetime-top.png`, `d38b4c8-spacetime.png`, `d38b4c8-spacetime-front.png`, `d38b4c8-spacetime-top.png`, `d38b4c8-spacetime-selected.png`
- Question: From which places did letters come in which years?
- Encoding: Places on a ground plane with borders, years as height. The width of a column at a year is the number of letters, colour is the most frequent language of that year. Three fixed directions of view: oblique, time from the front, map from above.
- Better than today: The front view orders places from west to east and shows space, time, volume and language in one flat picture. French Paris, Portuguese Lisbon and the long German column of Graz are recognizable without a filter. Today's grid of places by years is easier to read off, but has neither geography nor language.
- Weakness: The oblique view is hard to aim at and to read off. A click meant for Graz selected Breslau (`d38b4c8-spacetime-selected.png`). In the front view neighbours overlap, and places outside the section pile up at the edge.
- Dropped or changed: Owner: "Das finde ich jetzt wirklich sehr gut, aber vielleicht können wir das noch optimieren und verbessern." Then: "Die Idee ist sehr gut, aber es ist ein bisschen schwierig zu bedienen". An independent test found that in the oblique view a click hit another place in almost a third of cases (`journal-archive.md`, fixes in `f24c8ae`). Replaced by places by years in `7677bb2`.
- Carry over: The front view as a flat figure in its own right, places sorted by longitude, language as colour. An animated change between map and time could keep the idea of the cube without the oblique view.

### Places as a list (8851720, 34fedd9, d38b4c8)

- Images: `8851720-places-selected.png`, `34fedd9-places.png`, `d38b4c8-places.png`
- Question: Which places have most letters, and who wrote from there?
- Encoding: Rows with number of letters, senders and span of years, detail beside or below.
- Better than today: "Unbekannt" stands in its rank, and the 139 places without coordinates are named.
- Weakness: The November versions leave half the screen empty until a place is chosen. In December the detail lies below the fold.
- Dropped or changed: Still in the tool, reworked in `65ea4b8` and later. Reason not recorded beyond the general rules for all views.
- Carry over: Unknown is a row like any other, with its number.

## Topics

### Topic list with detail (8851720)

- Images: `8851720-topics.png`, `8851720-topics-selected.png`
- Question: Which topics occur, and who, when and what else belongs to one of them?
- Encoding: Bars by number of letters, counted inclusively. The detail shows correspondents as bars, columns of five years, and related topics with numbers.
- Better than today: The chosen topic answers three questions on one screen: who, when, with what. Related topics carry their counts.
- Weakness: Five rows are visible, the detail starts below the fold. The dark track of the bars is stronger than the value.
- Dropped or changed: Owner: "braucht man das? Kann man das nicht irgendwie besser visualisieren? Das ist ein sehr behäbiges Interface." Replaced in `34fedd9`.
- Carry over: The three-part answer for a chosen topic.

### Ridgeline of topics (34fedd9)

- Images: `34fedd9-topics.png`, `34fedd9-topics-selected.png` (one topic selected)
- Question: When does each topic rise and fall?
- Encoding: One area per topic over the years, height is letters per year, ordered by peak. After a selection the dark areas in the other rows show the letters they share with it.
- Better than today: The shared letters appear inside every other topic, so one sees when two topics met. The grid that followed in d38b4c8 names related topics only in a line below.
- Weakness: Areas overlap, a height cannot be read off, and small topics vanish.
- Dropped or changed: Owner: "Auch die Themenseite geht in die richtige Richtung, aber es scheint mir auch hier noch ein bisschen zu viele Strukturen zu geben. [...] Vielleicht ist hier eine Tree Map oder so etwas besser?" Two variants were built in `beeff53`, the owner chose, the ridgeline was removed in `7cbe3c3`.
- Carry over: Show overlap in place, in the rows that share letters. This would work in the grid as well.

### Grid of topics by years (d38b4c8)

- Images: `d38b4c8-topics.png`, `d38b4c8-topics-selected.png`, `d38b4c8-letters-drawer.png` (letters of the chosen topic below the grid)
- Question: In which years does each topic occur, and when does it peak?
- Encoding: One row per topic, one cell per year, tint in four fixed steps of letters per year. Bar at the end for the total. Rows ordered by peak form a diagonal.
- Better than today: Nearly the same figure. The letters opened directly below the grid, so figure and evidence stood together.
- Weakness: The drawer covers half of the grid. The dash for the peak needs explaining.
- Dropped or changed: Chosen by the owner: "Raster als Hauptfigur, Treemap als Anteile daneben". Still the topics view today, now in the topics colour and with languages set apart (`7e04269`).
- Carry over: Fixed steps that mean the same number under every filter, and one cell as an exact selection of topic and year.

### Treemap of shares (d38b4c8)

- Images: `d38b4c8-topics-shares.png`
- Question: How large is each topic compared with all?
- Encoding: Area is the number of mentions of a topic (23,020 in 11,576 letters), grouped into languages and other topics.
- Better than today: A named remainder states its size in a sentence. Today every topic has its own area, which gives hundreds of unlabelled slivers.
- Weakness: The remainder of 1,268 topics fills most of the picture. The areas add up to mentions, not letters.
- Dropped or changed: The remainder was split up after the owner's feedback of 28 November (`design.md`). Owner: "Bei der Tree Map bin ich mir noch nicht ganz sicher."
- Carry over: None as a figure. The long tail of topics is a finding that one sentence states better.

## Letters and collection

### Letter list (8851720, 34fedd9, d38b4c8)

- Images: `8851720-letters.png`, `34fedd9-letters.png`, `d38b4c8-letters.png`
- Question: Which letters are these?
- Encoding: One row per letter. In d38b4c8 the central person is named once, each row says only "von" or "an" and the other person. Above it a small profile by year serves as navigation.
- Better than today: Nothing, the d38b4c8 form is still in use.
- Weakness: The earlier versions repeat the central person in every row. December shows seven letters per screen.
- Dropped or changed: Rebuilt in `c6185bc`.
- Carry over: The short row, as the form in which letters stand beside any figure.

### Collection basket (8851720)

- Images: `8851720-wissenskorb.png`
- Question: What do the items I collected have in common?
- Encoding: Lists of persons, letters and places, with tabs for time, network and map of the collection.
- Better than today: Not established, today's basket was not captured.
- Weakness: Marked "In Arbeit". With 100 letters and no persons collected, all numbers are 0 and the chart is empty.
- Dropped or changed: Unfinished from the start (`0b23da7`, `8afe41e`), later repaired (`journal.md`, 2026-12-12).
- Carry over: A collection is a selection like any other and should use the same figures.

## HerData (3a958f0 and 0744429, November 2025)

### Map of women with relations

- Images: `3a958f0-home.png`, `3a958f0-map-connections.png`
- Question: Where did the women around Goethe's correspondence live, and how were they related?
- Encoding: Clusters count women, not letters. Colour says whether they mostly wrote or were mentioned. Hovering draws lines for family, professional and social relations.
- Better than today: The lines are documented relations from a biographical database, not derived from shared years.
- Weakness: Lines appear only on hover and start at a cluster, so one does not see who is related to whom.
- Dropped or changed: Removed in `9a01c32`. `journal-archive.md`: "Alle HerData-Dateien werden entfernt, der Fokus liegt ausschließlich auf CorrespExplorer."
- Carry over: Relations from a source, with their kind, wherever a holding provides them.

### Occupations, places and generations

- Images: `3a958f0-stats.png`, `3a958f0-stats-lower.png`
- Question: Who were these women by occupation, place and birth decade?
- Encoding: Treemap of occupations, bars for places, columns for birth decades, unit is persons. A small curve of letters by year serves as the time filter.
- Better than today: It describes a group of people, which today's tool does not do. It names its gap: "207 von 448 Frauen (46%) haben Berufsangaben".
- Weakness: Three separate charts without a visible connection. Persons with several occupations may count more than once, which the picture does not say.
- Dropped or changed: Removed with HerData in `9a01c32`.
- Carry over: The coverage sentence directly under the figure.

### Persons table with detail

- Images: `0744429-synthesis.png`
- Question: Who is this person, and what is known about her?
- Encoding: Table of persons with dates, role and counts of letters and mentions. The chosen person opens beside it.
- Better than today: The table stays in place while one reads about a person, so moving to the next takes one click.
- Weakness: Abbreviations such as "86B 99E" need a legend at the foot.
- Dropped or changed: Restructured in `a2919a4`, removed with HerData in `9a01c32`.
- Carry over: List and detail side by side, without a dialog.

## What did not run or is not shown

- 8851720, map: the base map provider now answers with placeholder tiles.
- 8851720, links that contain a person: the page fails and returns to the start page. Period limits in the address are ignored.
- 8851720, chronicle with portraits: captured for 1859 to 1867 only, 12 persons queried at Wikidata. The full query would have covered several hundred persons.
- 3a958f0, persons table and person page: both fail, because `js/basket-manager.js` is loaded as a classic script but contains an export. The table is shown from 0744429 instead, the person page is not shown.
- 3a958f0, map: stayed black in the test browser and was captured in Chrome.
- d38b4c8: chronicle and calendar no longer exist in this version, their addresses lead to the time view.
