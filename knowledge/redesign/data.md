---
title: Data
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
related: [project, research-questions, specification, design, architecture, evaluation]
---

# Data

This document says what the letters can show, what they cannot, and how they are counted. The unit is always the letter. Figures for the Hugo Schuchardt Archiv were counted on 24 December 2026. `verification/evaluation/holding_figures.py` recounts them from the CMIF source without code of the application and finds the same dates in the prepared file `docs/data/hsa-letters.json`. The numbers of mapped places and of letters by decade are not part of that script.

## The bundled holding

The Hugo Schuchardt Archiv (University of Graz, CC BY 4.0) is the only bundled holding that has topics, mentions, languages and coordinates together.

| Fact | Value |
|---|---|
| Letters | 11,576, dated 1859 to 1927 |
| Direction | 9,130 to Schuchardt, 2,446 by him, none without him |
| Correspondents | 1,030, of them 918 with letters to him only, 6 with letters by him only, 106 in both directions |
| Weight of the two-sided exchanges | 5,750 letters, half of the holding |
| Size of an exchange | median 2 letters, 411 with one letter, the thirty largest hold 46 percent of all letters |
| Dates | 10,991 to the day, 115 to the month, 166 to the year, 304 without a date |
| Places of dispatch | 774 known places. The published application maps 10,292 letters. The new one maps 10,977, 23 stand at a region or a place without coordinates, and 576 have no known place |
| Topics | 1,622 on 6,635 letters, with 23,020 assignments; 4,584 letters have several |
| Persons mentioned | 2,080 on 6,551 letters. 1,377 of them neither write nor receive |
| Languages | 18, German on 7,896 letters |
| Busiest year and day | 1912 with 510 letters, 4 February 1912 with 23 |

## What the data cannot show

- Silence. Schuchardt kept no copies of his letters, and private letters were destroyed at his wish (Hurch, 2018, as reported in the research situations). A missing side or a pause shows what survives.
- The place of receipt. The archive names none, so neither route nor distance can be drawn for it. This does not hold for CMIF in general ([Holdings listed by correspSearch](#holdings-listed-by-correspsearch)).
- Relations between correspondents. Every letter has the central person on one side, so a network would show how the holding was cut.
- Whether a topic was absent. A letter without a topic was not described. The share of described letters falls from about 68 percent in the 1870s to about 51 percent between 1900 and 1919, so a declining topic can reflect cataloguing.
- Who speaks about whom. A mention may stand in the letter or in the editor's commentary. Leo Spitzer, born in 1887, is mentioned with a letter of 1874.
- Inferred dates. The file marks no date as inferred, although the edition inferred some.
- Its own completeness. The correspondence of Theodor Linschmann, whom a study counts among the Basque network, is missing from the file. How the file relates to the surviving papers has not been asked.
- How uneven the gaps are. Missing years and places gather in single exchanges. 36 of the 40 letters by Elise Richter have no place, so a comparison of places or years between two exchanges can compare gaps.
- The calendar. The source names none, although letters come from Russia, where the Julian calendar was in use until 1918. Whether the edition converted the dates is unknown, and an unconverted date shifts neighbours and pauses by twelve or thirteen days.
- The end of a relationship. The last letter is the last that survives. For some persons late letters may concern a successor or an institution.

## Counting rules

Every figure, list, export and collection uses the same functions.

1. A person is identified by the authority number, then by the register number of the edition, then by the name. Persons with a name only are compared with mentions by a joined key, because 79 correspondents carry an identifier only where they are mentioned. A person bears the name that the letters they wrote or received use most. Mentions decide only for persons who are no party of any letter.
2. A person counts once per letter and role. An exchange joins every named sender with every named recipient, once per letter.
3. Placeholders such as "Unbekannt", "Anonymus", "N. N.", "?" or "s. l." are no persons and no places. Their letters count, and their number is stated.
4. A person counts as mentioned only on letters of which they are no party. "Only mentioned" means neither writing nor receiving anywhere in the holding.
5. A place is identified by its GeoNames number, then by its name. Vienna has two numbers in the archive, 2761368 with 761 letters and 2761369 with 94. Both are counted for any question about Vienna. The code joins two numbers when the names are equal and the coordinates lie less than 0.3 degrees apart, so without coordinates they stay apart. The interface does not yet explain the sum.
6. A topic is identified by its address. The same topic occurs under several spellings, and counting by label gives other numbers (Urquijo 141 by key and 125 by label for the Revue internationale des études basques).
7. A share of a topic uses the letters with any topic as its base and names both numbers.
8. A date counts in a unit of time only when it lies wholly inside it. A letter dated to a year counts in the year and in no month. Spans over several years, spans whose end lies before their beginning, single bounds and implausible years stand beside the axis with their number. The import, the entry and the counting script use one rule for this, and `check_edition_copies.py` compares them on every copy.
9. A pause is never longer than the dates allow. A letter dated to a year fills the whole year.
10. A central person is someone involved in at least half of the letters. Without one there is no "from" and "to".
11. A letter with several places of receipt belongs to the way to each of them and counts once in every sum. A letter that arrived where it was written has no way. Letters without a place of receipt and those whose place has no point are counted apart. The arrivals at a place are counted from the letters, because letters written at a place without a point arrive too and have no way on the map.
12. Totals are counted from the letters and never read from the statistics in a file.
13. Where the letters of a person or several files are opened together, a letter recorded in several editions counts once for each, and the number of such letters is named. Nothing is merged. Persons with numbers of different authority files stay apart, even with one name. Persons without any number are joined by an equal name, as rule 1 says for one holding, so two people of one name in two editions become one. A short number of an edition (`#p7`) is read together with its edition.
14. A person has an authority record if any of their letters gives a number of GND, VIAF, Library of Congress, BnF, Wikidata or Kalliope. The register of an edition is none. The address `correspSearch.net/unknown` and an authority file without a number name nobody, and the people behind them are told apart by their names.
15. Letters without recorded mentions are those whose entry names no mentioned person at all. An entry that names only the writer counts as recorded, although rule 4 lists nobody for it.

## Uncertainty

The application shows the uncertainty the source states and adds none. Resolution (day, month, year, span), certainty (`@cert`) and origin (inferred by the edition) are separate facts. Exact values stay unmarked. Inferred dates and places stand in square brackets, and the open letter names every inferred or uncertain value. `@evidence` of any kind counts as inferred, every `@cert` other than `high` as uncertain. A year is called implausible when a gap of forty years or more separates less than a twentieth of the dated letters; it leaves the axis and is never corrected. Postmark, address and shelfmark are never treated as a sending place.

An interval with only a start date can still look like an exact date, which is a known fault of the parser.

## What the holdings contain

Counted on 24 December 2026 from the CMIF files, as shares of all letters. A place counts when the file gives a GeoNames number. CMIF holds no coordinates. The column on coordinates describes the table `docs/data/geonames_coordinates.json` of the published application, which was made for the Schuchardt archive. The new application has its own table ([Coordinates](#coordinates)).

| Holding | Letters | Written by the central person | Exact day | GeoNames number | Coordinates in the table | Language |
|---|---|---|---|---|---|---|
| Letters to Goethe | 15,312 | 0 % | 88 % | 92 % | 78 % | 100 % |
| Schuchardt | 11,576 | 21 % | 95 % | 95 % | 89 % | 100 % |
| Hammer-Purgstall | 6,075 | 22 % | 97 % | 93 % | 66 % | 63 % |
| Brentano | 3,087 | 55 % | 90 % | 81 % | 39 % | none |
| Rollett | 2,814 | 14 % | four letters | 97 % | 83 % | none |
| Boltzmann | 687 | 56 % | 66 % | 98 % | 79 % | none |
| Gauss and Bessel | 193 | two persons | 98 % | 99 % | 50 % | 100 % |

What follows for the application:

- Time, persons and places can be shown for every one of these holdings. Languages and topics cannot be counted on. Stefan Zweig Digital, which is not in the table, has no GeoNames numbers, so the map too can be missing.
- The missing coordinates were a gap of our table and not of the holdings. The new application ships a larger one, because a request to a service for every place would pass on what a user has loaded.
- Direction separates nothing where all letters go to one person.
- The figures describe seven holdings. For CMIF in general the count of all listed files below decides.

## Other holdings used for testing

| Holding | Why it is used |
|---|---|
| Letters to Goethe | about 2,666 persons, date spans, mentions, no topics |
| Hammer-Purgstall, Brentano, Boltzmann | medium size around one person, undated letters or spans |
| Rollett | dates almost only to the month, a year 9999 in the source |
| Schönbach | small, one letter with a place of receipt |
| Humboldt, Gauß and Bessel | exchanges of two persons, dates with one bound |
| Stefan Zweig Digital | no GeoNames numbers, 35 letters in a wrong century. Its licence is unsettled, so it stays outside the repository |

Of the holdings studied, each with 600 letters or more has at least 97 percent of its letters around one person. Among all listed files this is not so general, and topics occur only in the Schuchardt archive.

## Coordinates

`preprocessing/build_place_table.py` looks up every GeoNames number of a place of dispatch or receipt in the listed files. With the files of holdings that correspSearch does not list, such as Brentano, these are 7,464 numbers, and 7,461 have coordinates.

- Nine numbers were joined with others by GeoNames and are missing from the export, among them the one for Wittenberg with 7,913 mentions. Their successors come from the redirects of GeoNames.
- Three numbers are unknown to GeoNames, for Brijuni, Unterhittnau and Basel, together 30 mentions.
- 88 numbers stand for a country, a region or a sea, for example Denmark or Palestine. They get no point, because their middle is no place where a letter was written.
- 62 numbers mean a canton, a province or a city state while the file writes the name of the town, for example Basel, Bremen or Zürich. The town is taken.
- 683 numbers are also in the table of the published application, which comes from Wikidata. 659 agree within ten kilometres, and 21 of the other 24 are countries and regions.

Many files name a place without a GeoNames number, with another number or none, for example Leipzig in the letters to Goethe and München in 2,400 records with a number of the German National Library. Since 25 December 2026 such a place is found by its name when at least 20 records of all files give this name a GeoNames number and at least 99 percent of them mean the same town (788 names). "Frankfurt", "Freiburg" and "Karlsbad" fail this test and stay without a point, and so does every name with a question mark. This is an inference of the application and no statement of the edition. The panel of sources gives the number of these letters for each holding. "Ort n. e." in the letters to Goethe is read as a place not found out and counts as no place.

About 178 numbers contradict the name written beside them, on about 1,200 mentions. In one group "Berlin" stands 152 times with the number of Sztynort in Masuria, in another "Detmold" 85 times with that of Dessau. The list comes from comparing names, so it also holds harmless cases such as "St. Cloud". The application follows the number and corrects nothing, so a wrong number puts the letter at a wrong place. Whether it should warn the reader is open.

## Holdings listed by correspSearch

The bundled directory `docs/data/atlas/catalog.json`, retrieved on 28 November 2026, lists 512 CMIF files with title, provider and address. With the operator's consent they were fetched once on 24 December 2026 into a folder outside the repository (`preprocessing/fetch_cmif_directory.py`) and counted (`preprocessing/count_cmif_directory.py`).

| Fact | Value |
|---|---|
| Files with letters | 483 of 512. 25 could not be fetched, 4 gave no letters because their XML is broken or is no CMIF |
| Records of letters | 400,616, dated 1417 to 2010. One file breaks off in the middle and is counted up to there. The listed Schuchardt file has 11,648 letters, 72 more than the bundled one |
| Size | 91 files with 500 letters or more, 12 with 10,000 or more, 35 with fewer than ten |
| Persons | 46,445, of whom 5,082 occur in more than one file. Names without an authority number are kept apart per file |
| Around one person | 468 files have a person involved in at least half of the letters, 108 have exactly two persons. 15 files have no such person, among them the Theologenbriefwechsel (18,993 letters, 3,393 persons, nobody on more than nine percent) and the Briefsammlung Trew |
| One side only | in 109 of the 375 files with more than two persons the main person wrote either all letters or none |
| Exact day | 85 percent of the records. 8 percent have no year, in 307 files |
| Place of dispatch | 88 percent of the records, with a GeoNames number 85 percent. 10 files have no number at all |
| Coordinates | 87 percent of the records, of which 2 percent are found by the name of the place. The table of the published application reaches 49 percent. In 40 files fewer than half of the letters stand on the map |
| Place of receipt | 32 percent of the records in 266 files, in 148 of them on at least half. Nearly complete with Lavater, Wieland, Spohr and Schnitzler, absent or rare with Schuchardt, both Goethe files, Trew and Leibniz |
| Languages | 23 percent of the records, in 155 files |
| Topics | the Schuchardt archive only |
| Mentioned persons | 21 of the readable files, and in each of them only a part of the letters |
| Calendar | named for one letter in one file |
| In several files | at least 5,490 letters, found by equal day and equal authority numbers on both sides. Letters without these numbers were not compared |
| Readable by a page on another site | 249 files with 112,997 letters. The header of the answer allows it for 254, but four have an `http` address, and the server of the Carl-Maria-von-Weber-Gesamtausgabe asks browsers for a check that a script cannot pass. The largest, among them Haeckel, Lavater, the Theologenbriefwechsel and Goethe, are not |
| Licences | CC0 or CC BY in almost every file, one CC BY-SA. 23 files name an address that does not exist (`by/null`) |

For the files a browser cannot read, the interface of correspSearch delivers ten letters per request, which suits small editions only. For the others the new application holds copies, which the operator allowed on 24 December 2026 for local use. `preprocessing/build_edition_copies.py` packs the fetched files unchanged and compressed into `docs/app/data/editions/`, a folder Git ignores, so that no push publishes them. Its index names title, provider, source, licence and the day of the copy. Of the 234 files with letters that a browser cannot read, two have no copy, the Briefsammlung Trew because its licence address does not exist (`by/null`) and one edition because its XML is broken. A copy is outdated until it is prepared again. `verification/app/check_edition_copies.py` opens every copy with the application's own import and compares the letters with the counted number.

What follows for the application:

- Routes and distances can be shown for the files that name places of receipt. The assumption that this is impossible came from seven holdings and is withdrawn.
- Where a letter is missing from the map, the file gives no number or names a country or region, with very few exceptions.
- A holding without a central person is rare and belongs to the largest, so its view needs its own trial.
- A letter that stands in several editions is named as such and never merged, if the operator confirms the rule.

## Known traps

- Two letters on one day by the same person are two letters (424 and 425 of 10 June 1883).
- Two correspondents have an authority without a number (letters 12206 and 11658), so the number is tested and never the authority.
- One VIAF number (10370821) stands for two persons in the archive, Jacob Stürzinger and Eva Seifert. They count as one correspondent, and the application does not correct it.
- Ladin is coded as `None` in the source and is a language.
- Files write one language in several ways, `la` and `lat`, `de`, `deu` and `ger`, `de-AT`, or as a web address. `docs/js/language-codes.js` makes one code of them. A field with several languages ("la, de" in the letters of Leibniz) counts by the first, and the letter names them all. "en|de" and "de/fr" leave open which language it is and count as none, as one edition writes so on all its letters (Tieck 1937).
- In "Leibniz 1889" the authority number of Leibniz rises by one from record to record in some thirty letters (118571250, 118571251 and on), which looks like a column filled in a spreadsheet. The application follows the numbers, so these letters count as letters between other people.
- 38 files give persons without an authority record the address `correspSearch.net/unknown`. Taken as a number it makes one person of many, six of them in the letters of Mathilde Franziska Anneke and dozens in the edition of Wieland. The published application had this fault, and the repair in `docs/js/` reaches it with the release.
- Geneva has coordinates in both coordinate tables and none in the letter file. The published application therefore leaves 41 letters off the map. The new one takes all coordinates from its own table.
- The import writes German words into the data, as labels of languages, in the title of a joined holding and for a date without a year. The new application names languages by their codes and dates without a year in the language of the page.
- Three files name a day or month without a year (`--04-14`), 13 times in all. Such a letter has no place on the axis. It shows the words of the source, and where the source has none, in three letters, the page writes day and month itself.
- Zero is a valid coordinate. Weekdays are not named before 1700, because sources seldom state the calendar.
- correspSearch delivers ten letters per page and refuses fast series of requests with status 429, which a browser sees as a network error.
