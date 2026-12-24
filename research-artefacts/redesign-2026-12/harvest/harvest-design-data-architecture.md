# Harvest: design, data and architecture

Working material for the English core knowledge base, read from the worktree `CorrespExplorer-redesign` at commit `d70b699` on 24 December 2026. `91a32d1` has since added only the redesign plan. Read in full: `data.md`, `uncertainty-specification.md`, `design.md`, `architecture.md`, `network-figures.md`, `project.md`, `research-situations.md`, the context maps `js.md`, `views.md` and `css.md`, and every module in `docs/js` outside `views/`. Of the view modules, export lists and the data functions named in part 3 were read, not every rendering function.

Sources in brackets. "Counted" means counted for this harvest from `docs/data/hsa-letters.json`, with the production functions where one exists (scripts `check-counts.mjs`, `check-shape.mjs`, `joined.mjs`, `ego.mjs` in this folder). Target documents are the planned core: project, research-questions, data, design, architecture, evaluation, journal.

## 1. The material

### 1.1 What the Hugo Schuchardt Archive can show

The archive (HSA, CC BY 4.0, University of Graz) is the only bundled real holding with subjects, mentions, languages and coordinates together [data.md, Hugo Schuchardt Archiv].

| Fact | Value | Source |
|---|---|---|
| Letters | 11,576, dated 1859 to 1927 | counted, data.md |
| Persons who wrote or received | 1,031, of them 852 with an authority ID and 179 with a name only | counted, data.md |
| Direction | 9,130 letters to Schuchardt, 2,446 by him, every letter involves him | counted |
| Exchanges | 1,030, of them 918 with letters to him only, 6 with letters by him only, 106 in both directions | counted |
| Size of exchanges | median 2 letters, 411 with a single letter, 204 with at least 10, 20 with at least 100. The ten largest hold 27 percent of the letters | counted |
| Largest exchanges | Lacombe 524, Urquijo 521, Spitzer 447 (letters in both directions together) | data.md |
| Dates | 10,991 to the day, 115 to the month, 166 to the year, 304 undated | counted, data.md |
| Places of dispatch | 774 with GeoNames ID, 635 with coordinates. 10,292 letters can be mapped, 708 stand at places without coordinates, 576 have the place "Unbekannt" | counted, data.md |
| Subjects | 1,622 on 6,635 letters (57 percent), 3.5 per tagged letter on average, at most 33 | counted |
| Persons mentioned | 17,413 mentions on 6,551 letters (57 percent). 1,377 persons are only mentioned | counted |
| Places mentioned | on 3,435 letters (30 percent), shown today only in the letter dialog | counted, `letters-view.js` |
| Languages | 18 codes, German 7,896, French 1,393, Italian 980, Spanish 708, English 309, Portuguese 186 | counted |
| Peak years | 1912 with 510 letters, then 1883 with 360. The busiest day is 4 February 1912 with 23 letters | counted |

The day-level dating of 95 percent of the letters permits a figure with one mark per letter on a true time axis. The skewed exchange sizes mean that a ranking shows a few persons well and hides several hundred, which is an inference for the design from the counts above.

### 1.2 What it cannot show

- Relations among correspondents. No letter runs between two persons other than Schuchardt, so centrality, bridges and groups cannot be read. That he is central follows from how the holding was cut [counted, `buildEgoNetwork()` returns no chords; network-figures.md].
- Places of receipt. The CMIF names none, so no route and no distance can be drawn [data.md, Grenzen].
- Silence. Schuchardt kept no copies, and private letters were destroyed at his wish (Hurch, 2018, cited in research-situations.md). A missing side or a pause does not show that nothing was written.
- Editorial inference. No value is marked as inferred, no `@cert`, no `@evidence`, no range. This describes the markup. Egger and Pallestrang (2016) inferred the year of one Haberlandt letter from a journey to Rome, and the CMIF gives the full date without a note [research-situations.md].
- Who says what about whom. A mention may stand in the letter or only in the editor's commentary. Leo Spitzer, born 1887, is "mentioned" in a letter of 1874 [design.md, person profile].
- Mentions of the two parties. No letter lists its own sender or recipient as mentioned, and Schuchardt is never mentioned at all [counted]. A figure of "most mentioned persons" must say so.
- Complete mentions. The letter to Jespersen of 16 December 1893 discusses Gabelentz and does not list him [research-situations.md].
- Letter text, library shelfmarks, printed works except as subject terms [research-situations.md].
- What was discussed in the untagged letters. 4,941 letters have no subject. Coverage falls from about 68 percent in the 1870s to about 51 percent between 1900 and 1919 and is 61 percent in the 1920s [counted], so a subject's decline can reflect tagging.
- Correspondences outside the file. Theodor Linschmann belongs to the Basque circle in Hurch (2018) and is absent from the CMIF [research-situations.md].

### 1.3 Traps in the HSA, with exact values

| Trap | Exact value | Consequence | Source |
|---|---|---|---|
| Vienna under two GeoNames IDs | 2761368 with 761 letters (Wikidata: the river Wienfluss) and 2761369 with 94 (the city). 1913: 47 and 4. Peaks 86 in 1917 and 7 in 1915. No sender uses both, all mentions use 2761369 | count both for any question about Vienna, never merge silently | data.md, recounted for totals and 1913 |
| Persons with an ID only as mentioned | 79 persons write or receive without an ID and are mentioned with an HSA-internal ID, 304 mentions, for example Elisabeth Gröber and `hsa_person` 1648 | use `mentionKeyIn()`, otherwise they appear twice | counted |
| VIAF in two URI forms | mentions: 11,652 as `viaf.org/{id}`, 280 of these with a trailing space, 29 with a doubled address, 1 with a name, 5,731 with HSA-internal URIs | handled by `parseAuthorityRef()` | data.md |
| Authority without number | Luigi Pigorini (sender of o:hsa.letter.12206) and A. S. Kindrell (recipient of o:hsa.letter.11658) have `authority: "viaf"` and no `id` | test `id`, never `authority` | data.md, counted |
| Different keys in JSON and XML | HSA-internal persons are `hsa_person` plus number in the JSON, `unknown` plus full address when the XML is parsed | shared links and baskets do not transfer between the two forms | data.md |
| Ladin | `target="None"` with the label "Ladinisch", 2 letters. The tool's code for no language is `_none` | show the label of the source | data.md |
| `meta` counts | `unique_senders` 846 and `unique_recipients` 112 count only authority IDs | display counts come from the letters | data.md |
| Month precision without a mark | o:hsa.letter.10232 has `when="1887-04"` | show April 1887, not "inferred" | data.md |
| Two letters on one day | o:hsa.letter.424 and 425, both Blumentritt, Leitmeritz, 10 June 1883. 115 groups of same sender, recipient and day exist | never treat as duplicates | data.md, counted |
| Conflicting date | Letter 8307: CMIF 25 February 1919, edition note and postmark 25 February 1900 | the tool counts by CMIF | data.md |
| Subject and language | subject "Baskisch" says nothing about the language of the letter | keep the encodings apart | data.md |
| Glottolog category | 2 subjects are `unknown` in the JSON and `other` after XML parsing | do not show the raw category | data.md |
| One subject, several spellings | 1,649 combinations of URI, label and category for 1,622 subjects | key by URI | counted |

### 1.4 Other holdings

| Holding | What matters | Source |
|---|---|---|
| Stefan Zweig Digital | No CMIF, TEI per file, no licence element, therefore not bundled. 2,135 records in 301 files become 1,636 letters after merging by shelfmark. No GeoNames IDs. 35 letters in a wrong century (2008 to 2030), real span 1901 to 1947. 71 dates only as text, 39 records with two untyped sending places, 671 address lines | data.md, repository `chpollin/SZD` at `74e08d03` |
| Humboldt, Gauss, Bessel | 27 dates with bounds, 7 with one bound only. Humboldt and Gauss has places of receipt for almost every letter | data.md |
| Schönbach | 5 letters, one with a place of receipt. Letter of 3 December 1898 names Habrovan in Moravia, its GeoNames ID 3076059 leads to Bohemia. GND 116859989 equals VIAF 7520092 of the HSA | data.md |
| Schnitzler, Weber, Leibniz, Munch, csStorage | loadable sources with URL patterns. Reachability has to be checked at load time | data.md |
| Hebel, Rollett, Humboldt-Spiker, Humboldt-Duvinage | small test holdings with `cert="low"`, `[NN]`, `evidence="conjecture"`, a duplicated `key="4"` | data.md, Testdatensätze |
| correspSearch API v2.0 | returns 10 letters per page although the documentation says 100. Last pages of very large result sets are empty. Fast repeated requests are refused with 429 and without a CORS header. No search by name | data.md, architecture.md, `correspsearch-api.js` |

Inference for the redesign: only the HSA can fill every dimension, and a view on subjects or mentions has to disappear without trace for most uploads.

### 1.5 Counting rules

The unit is the letter. Every rule holds for figures, lists, export and basket alike [data.md, Zählregeln; verified in the code].

1. Person key. `personKey()`: authority number, else register ID of the edition (`localRef`), else name. It ignores the authority system, so equal VIAF and GND numbers would collide. That is an inference from the code, no case is known.
2. Parties. `letterParties()`: every sender and recipient, each person once per letter. Sent and received count per role (`letterSenders()`, `letterRecipients()`).
3. Placeholders. `isUnnamedPerson()` recognises "N. N.", "?", "Unbekannt", "Unknown", "Unidentified", "ukjent" and bilingual forms by name, even with an ID. "Unbekannt (Redakteur)" stays a person. `namedPersons()` leaves placeholders out of rankings and networks. Their letters still count, `lettersWithUnnamed()` gives the number.
4. Exchange. `letterPairs()`: every named sender with every named recipient, once per letter, never with oneself, two senders are not joined. `indexExchanges()` adds year and direction. A letter that runs both ways stands once in the group and has its own direction category.
5. Mention. `personCounts(letters, mentionKeyIn(allLetters))`: a person counts once per letter and only where they are not a party. The second argument is needed, see part 7.
6. Only mentioned. `onlyMentioned()`: mentioned and never sender or recipient in the holding.
7. Place. `isKnownPlace()` needs a GeoNames ID or a name that is no placeholder ("Unbekannt", "ohne Ort", "s. l.", "o. O.", "?"). `placeKey()` is the GeoNames ID, else the name. `letterPlaces(letter, role)` counts a letter at each of several places of receipt, so the sum over places can exceed the number of letters.
8. Coordinates. `placeCoordinates()`: from the letter, else from the place index. Zero is valid, values outside the globe are not. `lettersOffMap()` separates letters without a known place from letters at places without coordinates.
9. Year. `axisYear()` returns null for years below 1400 or above 2100, for single bounds, implausible years and spans over several years. `isMultiYearSpan()` separates spans from letters without a year (`isOffYearAxis()`). Views name the number they leave out.
10. Period filter. `matchesLetterFilters()`: a period of several years includes a multi-year span by its first year, a single year excludes it.
11. Interval. `axisInterval()` gives the days a date covers. `binLetters()` counts a letter in a bin only when its date lies wholly inside, the others are reported by precision. `monthCounts()` and `calendarBuckets()` apply the same principle to months and days.
12. Pause. `longestPause()`: a letter dated to a month or year fills that whole period, so a pause is never longer than the dates allow.
13. Subject. `subjectsByKey()`: once per letter by URI, else ID, else label. Shares use only letters with subject data as the denominator (`topicTotals()` in `persons-view.js`).
14. Central person. `findEgo()`: a person involved in at least half of the letters. Without one, no "from" and "to" perspective.
15. Totals. `summarizeCorpus()` and `datasetQuality()` count from the letters, because the indices of parser and HSA file differ.

### 1.6 Uncertainty model

The tool shows uncertainty the source states and adds none of its own [uncertainty-specification.md]. Resolution, certainty and origin of a date are three separate facts, a date exact to the day can be explicitly uncertain [project.md, Forschungsaufgaben].

| Aspect | Values and field | Rule |
|---|---|---|
| Date resolution | `datePrecision` day, month, year, range, unknown | `classifyDate()`. `from` equal to `to` is a day |
| Date certainty | `dateCertainty` | value of `@cert`, null when absent. Older exports may hold a meaningless "high" |
| Inferred | `dateInferred`, `place_sent.inferred` | `isInferred()`: `@evidence`, a `@type` or `@ana` token supplied, deduced, inferred, conjecture or erschlossen, or square brackets round the whole value |
| Supplied beside read date | `dateSupplied` | the read date stays unmarked |
| Text only | `dateText` | off the axis, never normalised |
| One bound | `dateBound` | "not after 1848", no year |
| Implausible year | `dateImplausible` | `flagImplausibleYears()`: a gap of 40 years or more cuts off less than a twentieth of the dated letters. The year is emptied, the date kept, nothing corrected |
| Place | `precision` exact, region, unknown | exact means a GeoNames ID, not coordinates |
| Person | `precision` identified, named, partial, unknown | |
| Several records | `records`, `recordsDiffer`, `sharedSignature`, `parallels` | merged by equal shelfmark and date (`mergeRecords()`). Letters of different files are only named as possible parallels (`markParallels()`) |
| Never a sending place | `postmark`, `address`, `placeText` | |

Display rules that survive the old interface: mark only what is uncertain, square brackets for inferred values, name letters that a figure cannot place and make them reachable, do not geocode regions, do not rate the quality of an edition.

## 2. Design knowledge

### 2.1 Principles independent of the old interface

- One figure takes most of the screen, controls do not repeat what they show [design.md, Haltung].
- Structure follows persons, letters, places, time and subjects, never the drawing technique [design.md, Haltung].
- Overview first, evidence one click away, following Shneiderman (1996) as cited in design.md.
- The selection stands in full colour before the pale whole [rule 6].
- Counts have one form, "x of y" with the noun [rule 7].
- What can be chosen looks so, one click chooses, the same click or Escape releases, in every figure [rule 8].
- A view shows only what the holding contains, a gap is stated once [rule 9].
- One colour meaning everywhere [rule 5], one order of languages by frequency in the whole holding [rule 11].
- The caveat stands where the reader needs it. Statements about absence rest on the whole holding and never on a filtered view. A missing side is named and not explained [design.md, person profile].
- An edition's own values are the default. Enrichment comes on request only [ADR-006, cited in data.md and architecture.md].
- When a holding has one year only, a view by years is pointless and months take its place [`overview-view.js`, `place-years-view.js`].
- Scale the shading of cells by fixed steps, so a shade means the same number under every filter [design.md, Themen and Nach Jahren].

The eleven common rules are a summary by the working sessions of statements of 14 November. The owner did not confirm them one by one [design.md, Gemeinsame Regeln].

### 2.2 What readers without prior knowledge stumbled over

- They missed a scale until the highest column named its number [design.md, person profile].
- They looked for the note on lost letters exactly beside "no letters to X" [same].
- They missed the frequent subject "Baskisch" at the top when languages formed a group of their own [design.md, Themen].
- "CMIF" was not understood, nor that loading replaces the open holding [design.md, Suche nach veröffentlichten Briefen].
- Checking years one by one in a comparison was slow, therefore open on the year in which the weaker exchange has the most letters (`openingYear()`) [design.md, Personen vergleichen].

These readers were LLM agents looking at screenshots or using a browser, so scholarly value remains untested.

### 2.3 Colour decisions and their literature

| Decision | Reason | Status |
|---|---|---|
| Paper, ink and rust from the logo | confirmed by the owner on 14 November 2026 | confirmed |
| Rust only for interaction and the chosen item | a target is harder to find the more elements share its colour (Wolfe & Horowitz, 2017) | the step from laboratory search to an interface is a transfer by the session |
| Six hues for the most frequent languages, warm grey for the rest | seven colours were the limit for rapid search (Healey, 1996), errors grow with palette size (Gramazio et al., 2017) | the number six is a choice of the session, no study on grouping the rest |
| Okabe-Ito hues without yellow and black | designed for colour vision deficiency (Okabe & Ito, 2008). Yellow disappears on paper, black is the text colour | in `constants.js`: #0072B2, #E69F00, #009E73, #CC79A7, #56B4E9, #D55E00, rest #8C8676, none #C9C4B4 |
| Neighbours differ in lightness | Szafir (2018) | |
| No series derived from the logo hue | hues of one family are harder to name and separate (Heer & Stone, 2012) | model metrics without a user test |
| Subjects in one colour of their own | a subject named after a language says nothing about the letter's language | since 23 December 2026 |
| Rows instead of cards | Laubheimer (2016), a practice recommendation without measurement | |

All cited colour experiments excluded people with colour vision deficiency. A research agent read the sources on 14 November 2026. They were not reopened for this harvest [design.md, Quellen der Farbentscheidungen].

### 2.4 Accessibility findings

- Contrast on paper: text 14.3, primary rust 5.1, data blue 7.2, secondary text 7.0, control border 3.9. Rust on the lighter ground reaches 4.45 and misses AA, the darker step 5.86 is used there [design.md, Kontraste].
- The link colour differs from text by 2.1 only, so links in prose are underlined (WCAG 1.4.1, technique G183).
- Several language colours miss 3:1 on paper. The current answer is a table below each figure (WCAG 1.4.11). A redesign with marks per letter needs outlines or another answer, which is an inference.
- Targets of at least 24 by 24 pixels, visible focus of 2 to 3 pixels, Escape closes and returns focus, a keyboard route to the same data for every figure.
- Large scenes: data on canvas, labels and controls as HTML or SVG above, hit testing by geometry, colours read from tokens, jumps under reduced motion. Measured on 14 November 2026 on the removed space-time figure: 17 frames per second with SVG, 60 with canvas, while rotating [design.md, Zeichenflächen].

### 2.5 Network figures

Letter metadata document one relation safely, a letter from A to B with date, direction and number. Mentions add a second directed relation. Shared mentions, shared years and shared subjects show proximity in the records and should not be drawn as a network of persons, a transfer by the research agent drawing on Warren et al. (2016), Weingart (2011) and van Vugt (2017) [network-figures.md]. An ego holding yields counts per correspondent and needs no network analysis (Ahnert & Ahnert, 2019, as reported there). The agent proposed one row per correspondent on a common time axis with one mark per letter, letters to the central person above the line and letters by that person below. Research situation 3 asks for the same figure independently. The building session did not check the attributions to the sources.

### 2.6 Recurring demands of the owner

Quotations are verbatim, including typing errors, from "Rückmeldungen des Operators" in `design.md` (each located by exact search).

1. Fewer levels. "Auch hier haben wir das Problem, dass wir zu viele Ebenen haben." (14 November 2026). "hier sidn zu viele ebenen und zu viel unruhe!" (28 November 2026)
2. Less text, less crowding. "heir sit zu viel text?" (24 December 2026). "hier sit zu viel los udn zu viel text oder ?" (22 December 2026)
3. The visualization fills the space. "Warum wird so viel Fläche nicht verwendet?" (14 November 2026). "Die Grafik braucht mehr Platz und soll wirklich einen großen Teil auch einnehmen, also den Hauptteil." (29 November 2026)
4. Visualization instead of catalogue lists. "Hier erscheinen mir Briefe und Personen so klassische Katalogansichten." (14 November 2026). "Und hier ist ja eigentlich nur eine Liste. Das ist keine Informationsvisualisierung." (28 November 2026)
5. Views that work together. "aber nicht vergessen, wie hier diese Visualisierung zusammenspielt. Das war schon cool auch." (28 November 2026). "Ein Brief, daneben zuerst die Karte, und dann kann ich bei demselben Brief zwischen Orten, Personen und Zeit wechseln." (undated, recorded in the section of 29 November 2026)
6. Selection obvious from the start and never forgotten. "Dieses Selektieren ist natürlich wirklich sehr gut." (14 November 2026). "man vergisst das ab und zu" (on active filters, 14 November 2026)
7. Figures that explain themselves. "Diese Achsen müssen noch irgendwie klarer formuliert werden" (28 November 2026). "aber was zeigt das an?" (24 December 2026)
8. Flat navigation without redundancy. "Können wir Briefe, Personen und Orte sinnvoll in eine Ansicht zusammenführen" (14 November 2026). "Das ist ein bisschen schwierig, wenn man hier Unternavigationen hat" (22 December 2026)
9. Inventive and pragmatic at once. "Wir wollen wirklich ein innovatives, sehr spannendes User-Interface haben, das wirklich alle Dimensionen abbildet." (14 November 2026). "WIR BRACUEHN ABER AUCH MEHR PRAGAMTISMUS" (22 December 2026)
10. Built from scholarly work and from what the data hold. "vl müssen wir auch noch besser verstehen wie gewis mit korrespondenzen forschen?" (22 December 2026). "Das heißt, sie sollten von ihrem Wissen auch dynamisch sein." (14 November 2026)

Single statements that also bind a plan: the map as a core component ("Und wo ist die Kartenansicht?", 14 November 2026), the open question what a network relates ("was hier überhaupt in Beziehung gestellt wird", 14 November 2026), and desktop before phone ("mobiel si tnicht so wirhcti!", 23 December 2026).

Approved by the owner: the palette, the overview at `b189cb5`, the start page as one figure, and the grid as main subject figure with the treemap for shares. He later found the overview too full (23 December). He has accepted no complete state [design.md, introduction].

## 3. Module reuse

"DOM" names use of page elements. "German" is the rough number of German string literals from part 4. Verdicts: keep (unchanged), split (reuse after separating interface text or DOM code), replace.

### 3.1 Import and search

| Module | Lines | Responsibility | DOM | German | Verdict and reason |
|---|---|---|---|---|---|
| cmif-parser.js | 1344 | CMIF and TEI to letters, merging, parallels, implausible years | `DOMParser` only | 23 | split. The most valuable module. Errors, notices, language labels, "unbenannt" and "n Dateien" need codes with parameters. `DOMParser` is missing in workers, so XML parsing stays on the main thread |
| correspsearch-api.js | 471 | paged API loading with rate limit | none | 5 | split. Also add `flagImplausibleYears()` and precision levels, see part 7 |
| corpus-list.js | 44 | list of files under `data/` | none | 2 | split |
| collection-search.js | 542 | search for published letters | yes, at import | 54 | split. Keep ranking, queries, decade profile and count logic, replace the rendering. The module cannot be imported without its page |
| catalogue-index.js | 50 | word index over editions | none | 1 | split, one sentence |
| upload.js | 539 | import dialog | yes | 35 | replace. Keep `digestHex()`, `fileIdentity()` (SHA-256 identity of files) and the cancel pattern of `runSourceImport()` |
| session-dataset.js | 34 | dataset in sessionStorage, gzip fallback | storage | 0 | keep |
| geonames-enrichment.js | 304 | coordinates from Wikidata and GeoNames | storage, `DOMParser` | 1 | split, language of labels as parameter |
| wikidata-enrichment.js | 341 | life dates, occupations, portrait | storage | 0 | split. Label order "de,en" and Wikipedia language are fixed in the query |

### 3.2 Domain logic

| Module | Lines | Responsibility | DOM | German | Verdict and reason |
|---|---|---|---|---|---|
| utils.js | 848 | keys, counting, dates, escaping, plus dialogs and toasts | partly | 11 | split into a pure domain module and page helpers. `classifyDate()` writes "29. Juli, Jahr unbekannt" into the letter, `sourceDates()` writes "von", "bis" |
| constants.js | 158 | features, languages, colours, limits | none | 21 | split labels from data. Language names could come from `Intl.DisplayNames` with the source label as fallback |
| letter-filters.js | 45 | one filter test for all views | none | 0 | keep |
| state-manager.js | 425 | dataset, filters, URL parameters | none | 0 | split. Keep the filter set and its URL form, drop fields for old views and map |
| research-paths.js | 86 | totals and data coverage | none | 0 | keep, rename. The name refers to a removed feature |
| exchange-analysis.js | 55 | exchanges by year and direction | none | 0 | keep. The base for a figure with one row per correspondent |
| network-model.js | 754 | pairs, central person, networks, circle geometry | none | 0 | split. Keep pairs and central person, fix the mention key, drop geometry unless the circle returns |
| place-model.js | 115 | places by role and year | none | 5 | split off `PLACE_ROLES` words and "ohne Kennung" |
| edition-cube-map.js, edition-cube.js | 126, 93 | English page on five Schönbach letters | yes | 1, 2 | outside the core. Leave untouched or retire by decision of the owner |

### 3.3 Output and state

| Module | Lines | Responsibility | DOM | German | Verdict and reason |
|---|---|---|---|---|---|
| export.js | 152 | CSV and JSON | none | 0 | keep. Column names are English already. An export "in both languages" would need a decision on headers, stable names are the safer default |
| basket.js | 420 | collection per dataset, sharing | localStorage | 14 | split. Functions return German sentences, should return a code and numbers |
| view-address.js | 90 | old addresses to current views | none | 21 | replace the targets, keep parameter names and the principle of one tested pure function |
| entry-redirect.js | 17 | index, start and atlas pages to the explorer | location | 0 | keep, adapt target |
| formatters.js | 225 | dates, persons, numbers, plurals | HTML strings | 29 | replace by locale-aware functions. The case distinctions are the specification. `dateSearchTerms()` must accept both languages |
| letter-evidence.js | 170 | all evidence of one letter | HTML strings | 39 | split. Keep `letterEvidenceSource()` and `conflictingDay()`, translate the renderer |

### 3.4 Interface modules

| Module | Lines | Verdict |
|---|---|---|
| explore.js | 1723 | replace. Carry over dataset loading, history rules for closed letters, and the rule that filters of local files stay out of the address |
| selection-ui.js | 199 | split. Language order, colour and dominant language are reusable, wording is German |
| mini-figures.js | 90 | keep. Land outlines, frame from the 3rd to 97th percentile of letters, projection |
| combobox.js, view-menu.js | 37, 53 | keep if the pattern is needed, no strings |
| filter-sidebar.js, knowledge-path.js, dom-cache.js, site-frame.js | 95, 105, 106, 27 | replace |
| spacetime-renderer.js | 241 | used only by the Schönbach page |
| briefwechsel.js | 212 | special German page for Lacombe and Urquijo. Its link must lead somewhere useful |
| wissenskorb.js | 1073 | replace. Keep the rule of `buildAnalysis()`: letters of the collection plus all letters of its persons and places |

### 3.5 Views

All views are replaced as interfaces. Their pure functions are tested and should move into modules without DOM imports before the views go.

| View module | Lines | Functions worth moving |
|---|---|---|
| views/letters-view.js | 1067 | `offAxisReason`, `compareByDate`, `letterDirection`, `sortLetters`, `groupLetters`, `selectionProfile`, `mentionedMatches`, `searchedLetters`, `exchangeOf` |
| views/person-profile.js | 828 | `lettersAround`, `profileGrid`, `namedBefore`, `longestPause`, `firstDated`, `mentionFlows`, `subjectsOf` |
| views/timeline-view.js | 1347 | `axisInterval`, `timeResolution`, `letterSide`, `periodLetters`, `binLetters` |
| views/topics-view.js | 981 | `subjectProfiles`, `orderSubjects`, `matchSubjects`, `exactFirst`, `topEntries`, `mapGroups` |
| views/overview-view.js | 1250 | `licenceName`, `placeCounts`, `yearLanguageCounts`, `personYearCounts`, `monthCounts`, the condition in `oneSidedNote` |
| views/comparison-view.js | 821 | `buildComparisonData` |
| views/exchange-year-chart.js | 262 | `lettersOfPeriod`, `openingYear` |
| views/letters-calendar.js | 195 | `calendarBuckets` |
| views/chronik-view.js | 285 | `buildCorrespondenceIndex`, `correspondenceContext`, `personAge` |
| views/places-view.js | 562 | `indexPlaces`, `coordinateCoverage`, `countLettersByPlace` |
| views/persons-view.js | 686 | `topicTotals` |
| views/view-support.js | 426 | `authorityUrl`, `buildCorrespSearchUrl`. `selectionMarks` for its order and keys, wording replaced |
| views/calendar-history.js, letters-drawer.js, map-view.js, network-view.js, place-years-view.js | 413, 219, 677, 1714, 316 | none beyond layout. `map-view.js` shows how to create the base map on first use |

### 3.6 Functions a new interface would call

- Load: `importCMIF`, `loadUrlDataset`, `datasetImportNotices`, `addTableCoordinates` (cmif-parser), `fetchFromCorrespSearchUrl`, `isCorrespSearchUrl`, `correspSearchShareUrl` (correspsearch-api), `fetchListedFiles` (corpus-list), `saveDataset`, `readDataset` (session-dataset).
- Count: `summarizeCorpus`, `datasetQuality` (research-paths), `personCounts`, `onlyMentioned`, `mentionKeyIn`, `namedPersons`, `lettersWithUnnamed`, `letterSenders`, `letterRecipients`, `subjectsByKey`, `axisYear`, `datedYearRange` (utils), `findEgo`, `letterPairs` (network-model), `indexExchanges`, `exchangeYears` (exchange-analysis), `letterPlaces`, `aggregatePlaceYears`, `lettersOffMap` (place-model).
- Select: `matchesLetterFilters`, `isLetterBetween` (letter-filters), `state.setData`, `state.updateFilters`, `state.filterLetters`, `state.toURLParams`, `state.fromURLParams`.
- Search: `foldText`, `wordsMatcher`, `searchableText`, `nameMatches` (utils).
- Output: `lettersToCsv`, `datasetToJson`, `CSV_BOM` (export), `addToBasket`, `getBasketItems`, `generateBasketUrl`, `loadBasketFromUrl` (basket).
- Safety: `escapeHtml`, `safeUrl`, `isAllowedJsonPath`, `csvCell` (utils).
- On request: `enrichPerson` (wikidata-enrichment), `resolveGeoNamesCoordinates`, `applyCoordinatesToData` (geonames-enrichment).

URL parameters to keep readable: `json`, `files`, `cs`, `view`, `variant`, `sort`, `yearMin`, `yearMax`, `year`, `undated`, `langs`, `person`, `partner`, `mention`, `subject`, `place`, `receiving`, `precise`, `known`, `located`, `feat`, `search`, `letter`, `day`, `dayDirection`, `placeRole`, `placeDetail`, `calendarYear`, `calendarDay`, `layout`, `compareMode`, `compareA`, `compareB`, `compareC`, `compareYear`, and the `basket_` group. A language parameter has to be added to `NON_FILTER_PARAMS` in `utils.js`, otherwise a change of language counts as a change of filter.

## 4. German interface text

Counted with a rough tokenizer (`count-strings.mjs`): string and template literals outside comments that hold a German word or umlaut. A template with several sentences counts once, so the figures are an order of magnitude.

| Place | Literals |
|---|---|
| views/network-view.js | 130 |
| views/person-profile.js | 114 |
| views/timeline-view.js | 87 |
| views/letters-view.js | 80 |
| explore.js | 69 |
| views/persons-view.js | 65 |
| collection-search.js | 54 |
| views/topics-view.js, views/view-support.js | 52 each |
| views/overview-view.js | 46 |
| letter-evidence.js | 39 |
| wissenskorb.js | 38 |
| views/places-view.js | 37 |
| upload.js | 35 |
| views/comparison-view.js | 32 |
| formatters.js, views/calendar-history.js | 29 each |
| views/place-years-view.js | 27 |
| cmif-parser.js | 23 |
| constants.js, view-address.js | 21 each |
| views/map-view.js | 19 |
| views/letters-calendar.js | 15 |
| basket.js | 14 |
| knowledge-path.js, views/exchange-year-chart.js | 13 each |
| utils.js, briefwechsel.js | 11 each |
| views/chronik-view.js | 10 |
| all others together | 38 |
| Total in JavaScript | about 1,220 |

HTML holds a second share: `explore.html` about 210 text nodes with 720 words and 100 texts in attributes, `about.html` 430 words, `wissenskorb.html` 120 words. Outside the interface there are `data/atlas/SOURCES.html` and the German labels inside `hsa-letters.json` (18 language names).

German inside the data layer, to be removed first because it reaches exports and stored datasets:

- `letter.language.label` and dataset titles such as "correspSearch Ergebnisse" and "n Dateien" (`cmif-parser.js`, `correspsearch-api.js`)
- partial dates as German text in `dateText` (`classifyDate()`), interval words in `sourceDates()`
- `'unbenannt'` as type of an action (`extractFurtherActions()`)
- error messages of parser, API loader and `HTTP_REASONS` in `utils.js`
- sentences returned by `basket.js`
- `LETTER_FEATURES` labels in `constants.js`

Subject labels, names and place names come from the sources and stay as they are.

Functions that format:

| Kind | Where |
|---|---|
| Numbers | `formatNumber()` in formatters.js, plus about 60 direct calls of `toLocaleString('de-DE')`, most in explore.js, persons-view.js, upload.js. `formatShare()` in persons-view.js, `Intl.NumberFormat('de')` in spacetime-renderer.js |
| Dates | `formatSingleDate()`, `formatDateWithPrecision()`, `sharedLetterLabel()`, `MONTH_NAMES` in formatters.js. Own month tables in letters-view.js, timeline-view.js, overview-view.js, person-profile.js. `Intl.DateTimeFormat('de')` in calendar-history.js and letters-calendar.js. `formatLifeDates()` in wikidata-enrichment.js, `actionDate()` in letter-evidence.js |
| Plurals | `plural()` in formatters.js, `countOf()` twice with different signatures (selection-ui.js and upload.js), many inline tests for 1, noun tables with dative in place-model.js |
| Durations | `durationText()` twice (upload.js, person-profile.js) |
| Lists and sentences | `joinGerman()`, `describeFilters()`, `filterSentence()`, `selectionMarks()` in view-support.js build sentences from parts. English needs whole sentences per case |
| Sorting | `localeCompare(…, 'de')` or `Intl.Collator('de')` in network-model.js, place-model.js, topics-view.js, letters-view.js, person-profile.js, overview-view.js, places-view.js, briefwechsel.js. persons-view.js and comparison-view.js sort without a locale |

## 5. Load path of hsa-letters.json

Measured with Node on 24 December 2026 (`measure-compact.mjs`, `decode-time.mjs`, `load-path.mjs`). The compact file `hsa-compact.json` lies in this folder.

| Form | Bytes | gzip (level 6) | Brotli |
|---|---|---|---|
| As shipped, indented | 18,771,776 | 1,632,231 | 519,518 |
| Same content without indentation | 11,012,794 | 1,313,768 | not measured |
| Compact columnar form, everything about the letters | 743,486 | 257,110 | 225,539 |
| Compact form without mentions and subjects per letter | 475,017 | 168,386 | not measured |

The compact form was expanded again and compared field by field. All 11,576 letter objects are identical to the originals. It leaves out `indices`, which can be rebuilt with `buildIndices()` in another shape (parser form), and which today only serve as fallback for coordinates, as name lookup in the comparison and in the basket.

Median parse time in Node, unthrottled: 61 ms for the shipped file in one run and 104 to 177 ms in two others, 4 ms for the compact file, 7 ms with expansion into shared objects.

What is redundant today, in bytes of the minified form:

| Part | Bytes | Why unnecessary |
|---|---|---|
| Indentation | 7,758,982 | formatting |
| `mentions` | 4,683,364 | names, URIs and categories repeated per letter. 23,020 subject entries point to 1,622 subjects |
| `sender`, `recipient` | 2,308,475 | names and authority repeated |
| `place_sent` | 1,215,102 | coordinates repeated on 10,292 letters |
| `url` | 591,940 | always `https://gams.uni-graz.at/` plus `id`, checked for all letters |
| `language` | 511,149 | German label repeated |
| `datePrecision`, `dateCertainty`, `dateTo`, `year` | 800,356 | derivable from the length of `date`, or always null |
| `indices` | 357,407 | derivable apart from coordinates |

Fields without a reader in the production code: `meta.timeline` and most counts in `meta`. `mentions.places` is read only by the letter dialog. `explore.js` names `meta.unique_senders` only in a comment that explains why it is not used.

First load of the explorer without fonts, compressed file by file: HTML 12 KB, 29 stylesheets 87 KB, 44 own modules 286 KB, MapLibre 212 KB, D3 94 KB, letters 1,632 KB. The letters are 70 percent of about 2.3 MB. With the compact file the total falls to about 0.95 MB, and to about 0.74 MB when MapLibre loads with the first map. This is a calculation. The effect on the nine seconds has to be measured in the browser under the same throttling, and the compression level GitHub Pages applies was not measured.

Recommendation: generate the compact file in `preprocessing/` beside the present one, expand it once into letters that share their person, place and subject objects, and keep `hsa-letters.json` for old addresses with `json=data/hsa-letters.json` and as the test reference. Code that writes into a letter's place or person (`applyCoordinatesToData()`, `addTableCoordinates()`) has to be checked, because shared objects would then change for all letters at once.

## 6. Loss lists

A statement is listed when a search for its key term over the other knowledge documents, `about.html`, `README.md` and the project instructions found it nowhere else, or only in the journals. The search covered the key terms and not every sentence. Where the code also holds a fact, this is noted.

### 6.1 data.md

Worth keeping, target `data`:

- all traps of 1.3 and the holdings of 1.4 with their exact values, including the two GeoNames IDs of Vienna, Pigorini and Kindrell, letters 424 and 425, 8307, 10232 and Habrovan
- the table "Was der Parser liest" with the function per rule, and the list of what the parser does not read: `@subtype`, letter text versus commentary, explicit equivalence of records, date only in a title, `@when-iso`, partial square brackets, only the first of several `textLang`, `correspDesc/@type`, untyped notes, a stray letter at the end of a GND number
- several receiving actions are not tied to persons, `receivedAction` gives only the position of the element
- register IDs that are mere fragments (`#P.7`) can collide between editions
- source URLs and patterns for Schnitzler, csStorage, Weber, Leibniz, Munch, Rollett, Hebel, Humboldt. API parameters and the page size of 10
- GAMS sends no CORS header, GitHub raw does. The two namespace deviations (Spohr, Bullinger) are also in the code
- licence and origin of every bundled file, and the open rights of the old logo in `source-material/legacy-logo/`
- origin of `geonames_coordinates.json`: hand table of 58 cities with 13 wrong assignments replaced by Wikidata, Geneva from GeoNames under CC BY 4.0, Lagos 42 km off
- origin of the four search directories, `build_archive_persons.mjs` must run again after each rebuild of the letters, no VIAF-only persons in the correspSearch register
- meaning of `person_roles_json`, `rawRef`, `cert`, `field_certainties`, `objectPids` in the export
- the GOSSIP statement model with its four things and four fields, an unreviewed agent proposal (target `project` or `data`, its home is the repository `gossip`)
- errors found in Stefan Zweig Digital that the edition has not yet been told about (target `journal`, open points)

Only about an intermediate state: "Drei Zugänge zum Schuchardt-Bestand" as description of three old views, remarks on "klassischer Explorer" and Atlas, the history of `demo-showcase.xml`, dates on which a rule moved between files, the correction of the VIAF number for Spitzer.

### 6.2 uncertainty-specification.md

Worth keeping, target `data`:

- table of CMIF attributes for uncertainty and its mapping to levels
- former default "high" for certainty in old exports and session data
- table of editorial inference, postmarks and implausible years (detection, field, display)
- gap: an interval with only `from` looks like an exact date, with only `to` the year is empty
- why a region is unmarked: the edition records no GeoNames IDs, "(Region)" claimed an imprecision the source does not state
- non-goals: no correction, no geocoding of regions, no identification, no rating

Target `evaluation`: the 25 cases of `test-uncertainty.xml` with expected results, without avatars and icon names.

Only intermediate: icons, CSS classes, sidebar element IDs, avatar expectations in cases 008 to 011, "merge unknown persons into one node" (contradicts the code).

### 6.3 design.md

Worth keeping, target `design`:

- the section "Rückmeldungen des Operators" with all quotations verbatim, plus "Entscheidungen des Operators ohne wörtlichen Satz"
- the colour literature with its limits, contrast values, the canvas pattern with the measurement
- the eleven common rules as evidence of what was tried, condensed to 2.1
- observations of first-time readers in 2.2
- rules for a holding that lacks data (a dimension counts as present once one letter has it, places as ranking when fewer than half can be mapped, months when there is one year)
- caveats of the person profile and the rule for pauses
- how the search orders and counts candidates, and that a span counts in every decade it touches

Only intermediate: descriptions of all existing views (about half of the document), deviations of 22 December, `composeFigure()` and the start page with the envelope, "Abschlusskorrekturen für 0.9.0", image studies for Graz and Vienna and for Schönbach, commit references to built states. The study note that crests and connecting lines were invented by image generation is worth one sentence in `journal`.

### 6.4 architecture.md

Worth keeping, target `architecture`:

- identity of a local dataset: SHA-256 of the original bytes, for several files a hash over the ordered hashes, a random session key for partial imports or without Web Crypto
- privacy rules: filters of local files stay out of the address, typed search text does not leave the browser, only identifiers of hits do, a shared link never contains uploaded data
- history rules: one step per filter and view change, search replaces, a closed letter is skipped (`closedLetter`)
- load routes `json`, `files`, `cs`, and the notice when a shared dataset is missing
- partial imports are kept and labelled when a later API page fails
- library versions and licences, the only external request on its own is the base map on first use
- the field list of the letter model
- index shapes of HSA file and parser differ, therefore count from letters
- browser tests run in Chrome only, Firefox and WebKit only for the reading path

Only intermediate: "Ungenutzt", stylesheet duties, steps for adding a view, single view descriptions, "Kamera in Raum und Zeit", the comparison page's internals.

### 6.5 network-figures.md

Worth keeping: the table of relations with what each needs and where it fails, and the proposal of a time figure per correspondent (target `design`), the seven sources with reading status and the list of what was not opened (target `design`), five questions only the owner can decide (target `journal`, open points), a line between two places needs both documented (target `data`). Only intermediate: the judgement of the built circle, the coupling of Graz and Vienna 1913.

### 6.6 project.md

Worth keeping, target `project`: purpose and exclusions, relation to GOSSIP and correspSearch, origin as HerData in October 2025 and the change of 26 November 2025 (`9a01c32`), the three lessons (recount at the source without the tool's code, an ego holding is no network, a test must run production code on real data), the tasks on date resolution and direction, the open proposal for comparing two editions, standards, licences. Target `evaluation`: comparing one year in two exchanges as a task. Target `journal`: lessons shared with sister projects, unverified there. Only intermediate: start figure of the classic page, wording on the Atlas.

### 6.7 research-situations.md

Worth keeping, target `research-questions`: all six situations with question, material, steps, evidence and conclusion, the cross-cutting question whether a pattern shows history or transmission, views without a situation, the ten sources with reading status, the warning that neither the owner nor researchers confirmed them. Target `evaluation`: the worked examples with their answers (Meringer 35 letters by him, none to him, mentioned in 97. Saussure mentioned in 37, no letter. D'Ovidio pause from 10 January 1915 to 7 November 1919. Gabelentz 1893 and 1894). The numbers for Meringer and Saussure were recounted. Only intermediate: how far each path worked in the old interface, once the baseline is recorded.

### 6.8 Context maps

`js.md`, `views.md` and `css.md` repeat what module headers and code say. Worth keeping, target `architecture`: views receive dependencies and never import the orchestrating module, `tokens.css` is loaded first and is the source of values, `.hidden` switches visibility. Everything else describes the interface to be replaced. New maps should follow the new modules.

## 7. Contradictions and defects found on the way

1. The network view counts 1,456 persons on the ring of those only mentioned, while the persons list counts 1,377. `buildEgoNetwork()` uses `personKey()` instead of `mentionKeyIn()`, so 79 correspondents appear a second time. `personCounts()` has the same effect when called without its second argument, so the joining key should become the default.
2. Letters from the correspSearch API never pass `flagImplausibleYears()` and have no precision for persons and places. The same letters read from CMIF are treated more carefully.
3. `summarizeCorpus().mentioned` counts 2,080 distinct mentioned persons including correspondents. The label must not say "only mentioned".
4. architecture.md says the HSA letters have no `precision` on persons and places. The file has it on all of them, as uncertainty-specification.md states.
5. uncertainty-specification.md decides that unknown persons merge into one node. `namedPersons()` leaves them out of every network, as data.md states.
6. design.md describes `composeFigure()` and `start-compose.js`. Neither exists. It also describes one place for filter state and count and reports that this place no longer exists.
7. architecture.md draws "Kreis und Karte der Startansicht" on canvas, the circle left the overview on 23 December. views.md keeps colours for the removed mention flow, project.md the start figure.
8. Four view modules draw on canvas (network, overview, timeline, topics), design.md names three figures.
9. The project instructions declare the knowledge documents German, the redesign wants an English core. This needs the change planned for the instructions.
