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
updated: 2026-12-24
authors: [Christopher Pollin]
related: [project, research-questions, specification, design, architecture, evaluation]
---

# Data

This document says what the letters can show, what they cannot, and how they are counted. The unit is always the letter. Figures for the Hugo Schuchardt Archiv were counted on 24 December 2026 from `docs/data/hsa-letters.json`, generated on 28 November 2026.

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
| Places of dispatch | 774 known places. 10,292 letters can be mapped, 708 stand at places without coordinates, 576 have no known place |
| Topics | 1,622 on 6,635 letters, with 23,020 assignments; 4,584 letters have several |
| Persons mentioned | 2,080 on 6,551 letters. 1,377 of them neither write nor receive |
| Languages | 18, German on 7,896 letters |
| Busiest year and day | 1912 with 510 letters, 4 February 1912 with 23 |

## What the data cannot show

- Silence. Schuchardt kept no copies of his letters, and private letters were destroyed at his wish (Hurch, 2018, as reported in the research situations). A missing side or a pause shows what survives.
- The place of receipt. The archive names none, and in the other holdings studied it is present on 55 of 39,912 letters. No route and no distance can be drawn.
- Relations between correspondents. Every letter has the central person on one side, so a network would show how the holding was cut.
- Whether a topic was absent. A letter without a topic was not described. The share of described letters falls from about 68 percent in the 1870s to about 51 percent between 1900 and 1919, so a declining topic can reflect cataloguing.
- Who speaks about whom. A mention may stand in the letter or in the editor's commentary. Leo Spitzer, born in 1887, is mentioned with a letter of 1874.
- Inferred dates. The file marks no date as inferred, although the edition inferred some.
- The end of a relationship. The last letter is the last that survives. For some persons late letters may concern a successor or an institution.

## Counting rules

Every figure, list, export and collection uses the same functions.

1. A person is identified by the authority number, then by the register number of the edition, then by the name. Persons with a name only are compared with mentions by a joined key, because 79 correspondents carry an identifier only where they are mentioned.
2. A person counts once per letter and role. An exchange joins every named sender with every named recipient, once per letter.
3. Placeholders such as "Unbekannt", "N. N.", "?" or "s. l." are no persons and no places. Their letters count, and their number is stated.
4. A person counts as mentioned only on letters of which they are no party. "Only mentioned" means neither writing nor receiving anywhere in the holding.
5. A place is identified by its GeoNames number, then by its name. Vienna has two numbers in the archive, 2761368 with 761 letters and 2761369 with 94. Both are counted for any question about Vienna, and the sum is explained.
6. A topic is identified by its address. The same topic occurs under several spellings, and counting by label gives other numbers (Urquijo 141 by key and 125 by label for the Revue internationale des études basques).
7. A share of a topic uses the letters with any topic as its base and names both numbers.
8. A date counts in a unit of time only when it lies wholly inside it. A letter dated to a year counts in the year and in no month. Spans over several years, single bounds and implausible years stand beside the axis with their number.
9. A pause is never longer than the dates allow. A letter dated to a year fills the whole year.
10. A central person is someone involved in at least half of the letters. Without one there is no "from" and "to".
11. Totals are counted from the letters and never read from the statistics in a file.

## Uncertainty

The application shows the uncertainty the source states and adds none. Resolution (day, month, year, span), certainty (`@cert`) and origin (inferred by the edition) are separate facts. Exact values stay unmarked. Inferred values stand in square brackets. A year is called implausible when a gap of forty years or more separates less than a twentieth of the dated letters; it leaves the axis and is never corrected. Postmark, address and shelfmark are never treated as a sending place.

An interval with only a start date can still look like an exact date, which is a known fault of the parser.

## What the holdings contain

Counted on 24 December 2026 from the CMIF files, as shares of all letters. A place counts when the file gives a GeoNames number. CMIF holds no coordinates, so the map depends on the table `docs/data/geonames_coordinates.json`, which was made for the Schuchardt archive.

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
- The missing coordinates are a gap of our table and not of the holdings. A larger table has to ship with the application, because a request to a service for every place would pass on what a user has loaded.
- Direction separates nothing where all letters go to one person.
- The figures describe seven holdings and no CMIF in general. Holdings with many central persons are missing from the count.

## Other holdings used for testing

| Holding | Why it is used |
|---|---|
| Letters to Goethe | about 2,666 persons, date spans, mentions, no topics |
| Hammer-Purgstall, Brentano, Boltzmann | medium size around one person, undated letters or spans |
| Rollett | dates almost only to the month, a year 9999 in the source |
| Schönbach | small, one letter with a place of receipt |
| Humboldt, Gauß and Bessel | exchanges of two persons, dates with one bound |
| Stefan Zweig Digital | no GeoNames numbers, 35 letters in a wrong century. Its licence is unsettled, so it stays outside the repository |

Of the holdings studied, each with 600 letters or more has at least 97 percent of its letters around one person. Topics occur only in the Schuchardt archive. A holding with many central persons, such as the Theologenbriefwechsel with 18,993 letters, must work as well.

## Holdings listed by correspSearch

The bundled directory `docs/data/atlas/catalog.json`, retrieved on 28 November 2026, lists 512 CMIF files with title, provider and address. With the operator's consent they were fetched once on 24 December 2026 into a folder outside the repository (`preprocessing/fetch_cmif_directory.py`) and counted (`preprocessing/count_cmif_directory.py`).

| Fact | Value |
|---|---|
| Files with letters | 483 of 512. 25 could not be fetched, 4 gave no letters because their XML is broken or is no CMIF |
| Records of letters | 400,616, dated 1417 to 2010. The same letter can stand in several editions |
| Size | 91 files with 500 letters or more, 12 with 10,000 or more, 35 with fewer than ten |
| Persons | 46,332, of whom 5,085 occur in more than one file. Names without an authority number are kept apart per file |
| Around one person | 468 files have a person involved in at least half of the letters, 108 have exactly two persons |
| Readable by a page on another site | 254 files with 124,672 letters. The largest, among them Haeckel, Lavater, the Theologenbriefwechsel and Goethe, are not |
| Licences | CC0 or CC BY in almost every file, one CC BY-SA. 23 files name an address that does not exist (`by/null`) |

For the files a browser cannot read, the interface of correspSearch delivers ten letters per request, which suits small editions only. For the others the new application holds copies, which the operator allowed on 24 December 2026 for local use. `preprocessing/build_edition_copies.py` packs the fetched files unchanged and compressed into `docs/app/data/editions/`, a folder Git ignores, so that no push publishes them. Its index names title, provider, source, licence and the day of the copy. Of the 229 files with letters that a browser cannot read, two have no copy, the Briefsammlung Trew because its licence address does not exist (`by/null`) and one edition because its XML is broken. A copy is outdated until it is prepared again. `verification/app/check_edition_copies.py` opens every copy with the application's own import and compares the letters with the counted number.

## Known traps

- Two letters on one day by the same person are two letters (424 and 425 of 10 June 1883).
- Two correspondents have an authority without a number (letters 12206 and 11658), so the number is tested and never the authority.
- Ladin is coded as `None` in the source and is a language.
- Geneva has coordinates in the coordinate table and none in the letter file, which leaves 41 letters off the map.
- Letters loaded through correspSearch are not checked for implausible years, and their persons and places carry no precision. The redesign treats both ways of loading alike.
- German words reach the data layer today, as labels of languages, partial dates and titles. They move to the interface before a second language is added.
- Zero is a valid coordinate. Weekdays are not named before 1700, because sources seldom state the calendar.
- correspSearch delivers ten letters per page and refuses fast series of requests with status 429, which a browser sees as a network error.
