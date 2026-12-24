# Harvest of journal, Git history and research artefacts

Source state is commit `d70b699` on branch `redesign/2026-12`. J stands for `knowledge/journal.md`, JA for `knowledge/journal-archive.md`, each followed by the entry date and where needed a short entry name. R11 is `research-artefacts/review-2026-11-29/README.md`, R12 is `research-artefacts/review-2026-12-24/README.md`, UI is `research-artefacts/ui-analysis-2026-12-22/README.md`. Quantities are those the source gives for its date and were not recounted here.

## 1. History

The tool began on 2025-10-19 as HerData, a prototype on women in Goethe's correspondence (`dbef54b`). Map, timeline, network, person pages and a collection basket were tried within five weeks, and the timeline and the network page were removed again after days (`10b8a5e`).

On 2025-11-26 it became a generic CMIF explorer (`9a01c32`), because the subjects and mentions of the Hugo Schuchardt Archiv (HSA) were hardly used (J 2025-11-26). Until 2025-12-19 views were added almost daily, up to twelve, named by technique (`8851720`). They answered the question what else one could do with the data (`interface-genesis-as-research.md`), and no researcher's task preceded them.

From October to 2026-11-10 the work went into security, a branch merge, an audit and a workshop check (`6204990`, `14b2d17`, `7cd88dc`, `4a4b9b0`). Real letter records from Stefan Zweig Digital then drove a second start on 13 to 16 November, with ordering by subject, linked charts, space-time figure, circle and topics, released as v0.9.0 (`bf0a9e2`, `7cac8e5`, `a110982`, `e9cd779`, `16eb8d5`).

On 28 November a second interface, the Atlas, grew beside the Explorer (`73d301f`, `5f28d4f`). It was declared the only workspace on 29 November (ADR-012), but from 13 December building returned to the Explorer (`e39ae64`). On 22 December the owner paused the rebuild until research practice was understood (`1154728`). Six research situations, a person profile and a benchmark followed (`23c6374`, `09434e9`, `ff0e8c9`). On 24 December start page, Atlas and space-time view were removed, counting was unified and the result published (`1bf1635`, `ea009f5`, `7677bb2`, `1266b3a`, `2c8a903`, `b698490`).

Five things kept recurring.

- The owner's complaint about too many levels, too much text or too many links returned on 11-05, 11-10, 11-14, 11-28, 11-29, 12-22, 12-23 and 12-24 (J, entries of these dates). Each time single elements were reduced.
- The start page was rebuilt about ten times (`c55dfa3`, `bb86afe`, `d38b4c8`, `621abea`, `d93f3e2`, `5f28d4f`, `7c9bff2`, `fc2695e`, `b937299`, `ed77bea`, `8e9c342`, `2bdabd9`) and then deleted (`1bf1635`).
- The same fact was counted differently in different views and corrected on 10-29, 11-05, 11-14, 11-15, 11-28, 12-22 and 12-24, until one function per fact existed (`1266b3a`).
- A comparison was built at least four times (`b791e52`, `46c23dc`, `02dce30`, `13d67ef`).
- Removed things came back, namely calendar, chronicle, correspSearch search and basket buttons (`e39ae64`, `8e9c342`, `8afe41e` and `6fff094`).

## 2. Every visualization the tool had

"Present" means present at `d70b699`. The question is the one the figure could answer. Where no source states it, it is inferred from the view and marked (inf).

### HerData, October to November 2025

| Name | First | Last | Question | Reason for change or removal |
|---|---|---|---|---|
| Clustered place map (MapLibre) | `e75156a` | `9a01c32` | Where did the women live and work? (inf) | Removed with HerData. Basis of the later map |
| Timeline with brush, then hover and slider | `c452743` | `10b8a5e` | When were letters sent? (inf) | Brush judged an unfamiliar pattern and inconsistent with the other filters (`ac1d6df`, `a43b326`), whole view out of scope a few days later |
| Relationship network page (AGRELON) | `e204647` | `10b8a5e` | Who was related to whom? (inf) | Out of scope, simplification, one day after building |
| Relationship lines on the map at hover | `4b1022f` | `9a01c32` | Which places does a person's circle connect? (inf) | Removed with HerData |
| Person page, tabs then cards | `409a7a4` | `9a01c32` | What is known about one person? (inf) | Six tabs replaced by cards (`0a39542`), then removed with HerData |
| Statistics charts, then Brief-Explorer with linked brushing | `e9d9a04` | `9a01c32` | How are letters distributed and connected? (inf) | Coordinated highlighting taken out as confusing (`cb33375`) |
| Basket timeline, swimlane layout | `2561e16` | `ede1d3e` | How do the lives of chosen women overlap? (inf) | Bars overlapped; swimlanes and three view modes replaced by one table the same day |
| Basket network (Cytoscape) | `525ee51` | `9a01c32` | How are chosen persons linked? (inf) | Container grew without end (`b77e2c4`), removed with HerData |

### CorrespExplorer

| Name | First | Last | Question | Reason for change or removal |
|---|---|---|---|---|
| Map of sending places | `593e972` | present | From where was written? | Basemap changed when the provider demanded a key (`5cea2bf`); clusters count letters since `c55dfa3`; receiving places since `7677bb2` |
| Timeline, letters per year | `6337d95` | present | When was written, in which language? | Stacked by language (`2441464`), undated letters detached (`1acde42`), merged with other time views (`c6185bc`) |
| Topics as ranked list with co-occurrence | `c666fe3` | `34fedd9` | What was written about? | Chosen over tag cloud and force graph for comparability (J 2025-11-26). Replaced by a figure over time |
| Topics ridgeline with shared letters | `34fedd9` | `7cbe3c3` | When did a topic matter? | The owner saw too many structures and asked for the areas in relation to the whole (`69e7bd1`), then chose the grid (`9b15187`) |
| Topics grid, subjects by years | `beeff53` | present | Which topics matter in which year? | Main figure by the owner's choice (`9b15187`) |
| Topics treemap (Anteile) | `beeff53` | present | What share has a topic? | Kept beside the grid. Denominator was wrong until `d70b699` (R12 no. 5) |
| Places list with detail | `580516f` | present | Which places, with whom and when? | Later rows instead of cards (`73955d8`) |
| Force network, several types | `d235bcd` | present | Who corresponds in the same years or on the same topics? | Correspondence network replaced by contemporaries and topics (`3116ea7`) and restored as decision E8 (`c463e1b`) |
| Whole correspondence network | `c463e1b` | present, reduced | Who writes to whom? | Offered only without a central person since `0d4e0d6`, because around one person it shows hardly more than a list (J 2026-12-24, 88 files) |
| Correspondence circle | `e9cd779` | present | Who stood close to the central person, and from when? | Hidden dots separated since `d70b699`, at the price of shifted angles |
| Two-dataset comparison page | `b791e52` | `7959a5c` | How do two datasets differ? | Rarely used, cost of maintenance (JA Phase 34) |
| Comparison of persons, places, periods | `46c23dc` | present | How do two or three exchanges differ? | Year chart added (`2edf21b`), third person added (`cbfe97c`) |
| Wissenskorb analysis page | `d707f1e` | present | What do my collected items have in common? (inf) | Buttons removed as unfinished (`8afe41e`), returned in December 2025 (`6fff094`). Navigation differs from the Explorer (R12 no. 21) |
| Mentions flow (Sankey) | `9a03db5` | `0d4e0d6` | Who mentions whom? | At most 15 persons per side, lists name all (J 2026-12-24, mentions) |
| Overview | `b354425` | present | What does this collection contain? | Rebuilt as linked charts (`a110982`), dashboard (`ca43ae0`), full width without filter column (`1f6000d`), simplified (`6455afb`), one list for persons and topics (`5607613`) |
| Chronicle, first as own view | `7959a5c` | present as display of letters | What happened day by day? (inf) | Life bars and three layouts (`f728c72`) dropped (`c6185bc`), restored (`e39ae64`), moved into letters (`0d4e0d6`) |
| Research paths and Wissenspfade | `2534ef8` | `7183cac` | How do I pursue a methodical question? | Owner removed them from the interface (`00058d7`), code deleted later |
| Activity heatmap | `aa73072` | `7183cac` | On which days was most written? | Merged into the time view (`c6185bc`); cells were a day off east of UTC (JA 2026-10-29 Merge) |
| Letter calendar | `104dacd` | present as display of letters | On which days of a year were letters written? | Weekdays before 1700 dropped (`c14fac0`) |
| Space-time figure (Raum-Zeit) | `e9cd779` | `7677bb2` | When was written from which place? | Misread years and misclicks, see part 3. Replaced by places by years |
| Places by years (Nach Jahren) | `7677bb2` | present | When was written from which place? | Flat successor of the space-time figure |
| Start figure of the letter record | `bb86afe` | `1bf1635` | What is a letter record and what can be drawn from it? | Recomposed several times, removed with the start page |
| Year profile in the letter list | `c6185bc` | present | In which years do the listed letters lie? (inf) | None |
| Letters drawer | `f24c8ae` | present | Which letters stand behind this mark? | Covered low columns, see part 3 |
| Two exchanges on one axis (briefwechsel.html) | `02dce30` | present, own page | How did Lacombe and Urquijo differ in 1913? | Duplicated in the comparison (`2edf21b`), page kept |
| Edition cube, rotatable | `bf466d2` | present, own page | How do two editions of Schönbach relate in space and time? (inf) | Last user of the space-time renderer |
| Atlas workspace (time, space-time, exchanges, mentions) | `73d301f` | `ea009f5` | Several, chosen by data coverage (`9295148`) | Owner wanted it gone, wording in `design.md` 2026-12-24 |
| Atlas 2D map with two places | `de99a7d` | `ea009f5` | How do two sending places differ? | Removed with Atlas |
| Atlas place network, Graz and Vienna | `48cc894` | `ea009f5` | Who wrote from both places? | Removed with Atlas |
| Atlas edition comparison, overlap, concordance, coverage | `93f63f7`, `eecd60b`, `fa6fe19`, `6ef3638` | `ea009f5` | Which persons occur in two collections, and in which role? | Removed with Atlas. The research idea stays as a proposal in `project.md` |
| Atlas entry previews | `b937299` | `8e9c342` | What can I ask here? | Replaced by the collection search |
| Decade bars in the correspSearch search | `8e9c342` | present in the import dialog | When are letters of this person registered? | Moved with the search (`ab7d057`) |
| Person profile on one time axis | `09434e9` | present | When did this person write, receive and get mentioned? | Text reduced after the owner's marking (`25e5f0d`) |

## 3. Lessons a redesign must not relearn

### Interface and visual form

- The space-time figure failed its own operation test with twelve tasks. A click in the middle of a year mark hit another place in nearly a third of cases, years were misread by years in the median, the way back was hard to find and the width scale changed with the filter (JA 2026-11-14 Übergabe, J 2026-11-14 Grazer Fälle). Later reviewers added the unexplained root scale, tiny touch targets and the captured mouse wheel (R11 nos. 13, 14, 30, 32, 45, 46).
- A collection around one person is a star. A whole network then says little more than a list, and the bar of the central person squeezes all others (J 2026-12-24, 88 files, and J 2026-12-23 Übersicht vereinfacht).
- A Sankey needs a cut-off and so hides most persons (`0d4e0d6`).
- Views named by technique produced several views on one object. Recolouring and reviews did not touch the structure to which the owner objected (JA 2026-11-14 Gliederung nach Gegenstand).
- Many links of equal rank were the largest hurdle in the benchmark (J 2026-12-22 Forschungsaufgaben). The start page counted 22 of them (UI).
- Red served as control colour and data colour at once, topics coloured like languages were read as languages, and non-selected grey looked like missing data (JA 2026-11-14 Farbrollen, J 2026-12-23 Übersicht vereinfacht, R11).
- Clickable columns were not recognised as clickable, even by a reader who understood the figure (J 2026-12-24 Personenprofil).
- The drawer covered low columns so that covered years looked empty (UI, fixed in `79d76b9`). A preview row moved the figure between two clicks, so the second click hit another year (R11, fixed in `0f0ac05`).
- Separating hidden dots in the circle conflicts with the angle that encodes the year. Full separation would have put Urquijo 28 degrees off, the chosen step puts him 15 off (J 2026-12-24 Befunde). A position that encodes a value must not be moved for legibility without a sign.

### Wrong statements the interface once made

- German filled 35 percent of the language bar instead of 68, because every segment was at least as wide as its label (J 2026-12-22 Irreführende Aussagen, `79d76b9`).
- A mention of Spitzer appears for 1874, before his birth, because footnotes of the modern edition count as mentions (J 2026-12-22 Drei Oberflächen). CMIF does not separate the two (`plan.md`).
- "Identified persons" showed zero because the check looked for ids starting with `http`, and date quality always showed 100 percent because it read a field never written. The counted values were 83 and 95 percent (JA 2026-10-29 Qualitätsanzeige).
- Topic shares divided by all letters although only 6,635 of 11,576 carry a topic (R12 no. 5, J 2026-12-22 Forschungsaufgaben).
- Sentences about missing letters rested on a filtered selection, and mentions left out persons without an authority id (J 2026-12-22 Forschungsaufgaben).
- The comparison showed zero letters for others because the person filter stayed on (`baf42d2`), and later was empty after the year rule changed (`94169c6`).
- Exact correspSearch dates with equal `from` and `to` appeared as ranges, 54 of 87 in one query (J 2026-11-05).
- The bundled coordinate table placed 13 of 58 GeoNames ids in a wrong city (J 2026-10-02), and places without coordinates stood at 0/0 in the space-time figure (J 2026-12-24 Vier Bestände).
- Years appeared with a thousands separator in data tables (J 2026-11-15, `c516485`).
- "Vienna strongest in 1915" held only for the smaller of two place ids (J 2026-12-22 Wissensbasis kuratiert).
- The documentation claimed that all 34 user stories were implemented, carried percentages attributed to a usability institute that no source showed, and certified its own compliance (`85da32f`, `39b86d4`, `a4cbba0`).

### Data and parser

- CMIF subjects carry `uri`, not `id`, and places compare by `geonames_id` (J 2025-11-26). Wrong field names failed silently.
- Placeholders come in many spellings, such as "N. N." with a space, "?", "[Unbekannt]", "s. l.", "o. O.", "o. D." and the year 9999. They must stay out of persons, places and rankings, and their letters must be named (J 2026-12-24 Zählregel, `1868516`).
- A single open bound, a multi-year span or a date without a year (`--06-03`) is no year on the axis (J 2026-12-24 Zählregel and Durchsicht des Umbaus). Letters without a year must not set the scale (J 2026-12-24, 88 files).
- A letter can have several senders, several sending actions and a person plus an organisation as senders. Reading only the first one happened repeatedly and in different views (`3d3f608`, `2baac57`, `c7bf097`).
- Letter records are not letters. Stefan Zweig Digital had 2,135 entries, 1,633 shelfmarks and 1,636 letters, and 35 letters with a year in the wrong century (JA 2026-11-14 Briefsätze, J 2026-11-15).
- The short form `viaf.org/{id}` was not recognised, so 11,653 of 17,413 mention references had no id (JA 2026-10-29 Gesamtprüfung). Whitespace in references hid shared ids, which rose from 76 to 88 after cleaning (J 2026-12-12 Rollenvergleich).
- The same person appears once with an authority id as mentioned and once with an edition id as correspondent (Jean Paul edition, 15 persons, J 2026-12-24 Durchsicht des Umbaus).
- The TEI namespace is sometimes written with `https` or bound only to a prefix (`3d356dd`).
- HSA codes Ladin as `None`, which is a language and not a missing value (`f2ff136`). Vienna has two GeoNames ids, one of them the river (J 2026-12-22 Wissensbasis kuratiert).
- Latitude 0 was treated as a missing coordinate (J 2026-12-24 Zählregel).
- Wikidata lacks many GeoNames ids, so Zürich and Bern were missing for the Lavater collection until GeoNames itself was asked (J 2026-12-24, 88 files, `675fb24`).
- correspSearch has no name search, starts pages at 1, was observed to deliver ten letters per page, limits fast queries with status 429 without a CORS header, returns empty last pages for large results, and its decade counts overlap for spans (`b80eff0`, JA 2026-10-29, J 2026-11-29 Bestandssuche, J 2026-12-24 Atlas-Seite entfernt).
- lobid does not rank names by letters and missed known persons live (J 2026-11-29 Bestandssuche).
- Name search must fold apostrophes and umlauts and match words in any order, and a date search must match whole parts. "4.2.1912" also found 14 and 24 February (`0bf420b`, `d70b699`, R12 no. 7). Words may still match different persons of one letter (`plan.md`).

### Technical

- Rotating the space-time figure ran at 17 frames per second before and 60 after moving marks to a canvas (JA 2026-11-14 Wissensbasis nach der neuen Richtung).
- The persons list builds more than 25,000 elements at once. Under throttling the overview took about nine seconds, persons and network just under three, and the incremental letter list 0.7 (R12).
- sessionStorage ends at about 5 MB. The main Schnitzler file exceeded it after parsing, so imports are now compressed (J 2025-11-26, J 2026-12-12 Import).
- A `hidden` class with `!important` overrode `style.display` several times, which kept filters, dialogs and the undated bar invisible (JA 2026-10-29 Merge and Gesamtprüfung, `24ba8f9`).
- noUiSlider fires `update` on binding and wiped the time filter from the address at load (JA 2026-10-29 Befunde 9 bis 11).
- Replacing marks on redraw loses keyboard focus (`c3c98d1`, `1cc581a`).
- Filter changes without history entries made Back discard several filters at once. The decision was reversed, and every filter and opened letter is now one step (J 2026-12-24, 88 files, `def1ec3`).
- Enter pressed before a lazily loaded module was ready submitted the form (`b698490`).
- A map that redraws only when its whole container changes leaves an empty strip when its share of the row grows (`5607613`).
- A basket keyed by file name mixed two sources (J 2026-12-12 Import, `af28564`).
- Rewriting the address dropped the dataset parameter, so a reload lost the data (`b32c420`).
- On Windows, names that differ only in case collide, and a merge overwrote `journal.md` with the branch's `JOURNAL.md` (JA 2026-10-29 Merge).

### Testing and process

- One test file imported no production code and tested its own copies (`2f60cbf`). A heading test filtered hidden elements and passed the broken state (`12fdab5`). Planted faults went unnoticed until tests compared figures with the data (`7e9456d`, `16e0845`).
- Two counts can agree by accident. In letter 654 all three categories have equal size, so labels must be checked as well (J 2026-12-12 Datum).
- The benchmark was solved in 71 of 72 attempts while the owner rejected the start page. It measures solvability by language models, not clarity or scholarly value (J 2026-12-22 Forschungsaufgaben and Drei Oberflächen).
- Density limits were exceeded in nearly every round and documented, not met (J 2026-12-22, `plan.md`).
- Fresh readers without knowledge of the build found faults that builders and tests had missed (J 2026-11-15, 2026-12-24). No researcher and no screen reader user has tested the tool (J 2026-12-22, `plan.md`).

## 4. Entries under research-artefacts

| Entry | What it is | Unique content | Keep as evidence |
|---|---|---|---|
| `review-2026-11-29/` | 146 finding groups by 30 language-model reviewers at `2efa540`. Most are unconfirmed and many concern the removed Atlas | The only full list | Yes, frozen |
| `review-2026-12-24/` | 22 findings on the published page, two images, the throttled load baseline | The nine-second baseline and the list of checks that passed | Yes, needed for the performance goal |
| `ui-analysis-2026-12-22/` | Critical reading of start page, Atlas and Explorer at `29eb842`, 24 images, one patch | Images of removed interfaces in wide and narrow form | README and images yes. The patch changes a page that no longer exists |
| `entry-person-first/` | Proposal for an entry through the person, with build script, server and four before and after images | Comparison of both entries by readers in its README | README and images yes, code no. Its README states that it is superseded |
| `startseite/` | Four HTML drafts of 28 November (Editionen, Forschungsansichten, Lesesaal, Werkbank), three preview images, one Bullinger file | Four alternative compositions around the same three questions | Weak. The versions stay in Git from `96e78e2`. The Bullinger file states CC BY 4.0 in its header |
| `editionsvergleich/` | Three HTML drafts of 28 November for Schönbach in two editions, as notebook with own notes, register and comparison | The notebook draft (`beleg.html`) is the only design with a note field per letter | Keep the idea in one sentence, files stay in Git from `af52a2c` |
| `interface-study/` | Local server with four entry variants (upload, years, exchanges, records) and three browser check scripts. It has no README | Nothing beyond Git. `testing.md` cites `check-reading.mjs`, which runs only at `c1f6c3a` | No |
| `interface-genesis-as-research.md` | Paper draft of December 2025 on views as hypotheses | Table that assigns each view a hypothesis | For the paper only. Its praise of disposable code contradicts the owner's current rules |
| `review-prompt.md` | Prompt for an external language-model review of that draft | None for the tool | For the paper only |
| `redesign-2026-12/` | Screenshots and notes added by parallel work today | Not assessed here | Belongs to the redesign |

## 5. Loss list for journal.md and journal-archive.md

Checked with a search over all other documents in `knowledge/`. The following were found only in the journals.

| Statement | Source | Target |
|---|---|---|
| The calendar names no weekdays before 1700, because sources seldom state the calendar style | J 2026-12-24, 88 files | data |
| 88 files, one per provider, were tried and 83 opened without script errors; what failed and what the survey changed | J 2026-12-24, 88 files | evaluation |
| Wikidata lacks many GeoNames ids, with the Lavater case as the reason for asking GeoNames | same | data |
| Jean Paul case, one person under an authority id and an edition id | J 2026-12-24 Durchsicht des Umbaus | data |
| Latitude 0 is a valid coordinate | J 2026-12-24 Zählregel | data |
| Extent of the lost mention ids through the short VIAF form | JA 2026-10-29 Gesamtprüfung | data |
| Shared ids rise from 76 to 88 after whitespace cleaning, and doubled number 651 leaves 687 records apart | J 2026-12-12 Rollenvergleich | data |
| 461 TEI files of a further edition checked field by field for certainty values | J 2026-12-12 Datum | evaluation |
| The pause of 1,762 days in the D'Ovidio exchange, the next longest being 1,125, and 1,377 persons only mentioned | J 2026-12-22 Forschungssituationen | research-questions |
| Compromise of 15 instead of 28 degrees for hidden dots | J 2026-12-24 Befunde | design |
| Reason for removing the Sankey, 15 persons per side | J 2026-12-24 Erwähnungen | design |
| Rejected topic forms with reasons (tag cloud, force graph, Sankey, chord) | J 2025-11-26 | design |
| The `hidden` and `!important` trap, the slider event on binding, the day shift east of UTC | JA 2026-10-29 | architecture |
| History rule with its reversal and reason. `architecture.md` has the rule, the reversal stands only in the journal | J 2026-12-24, 88 files | architecture |
| Coordinates come through the Wikidata query service because it needs no key and allows batches | J 2025-11-26 | architecture |
| Storage limit of about 5 MB as the reason for the hybrid model. `architecture.md` mentions the limit without this figure | J 2025-11-26 | architecture |

Two decision series share the labels E1 to E12, one of November 2025 and one of November 2026. A core document should name decisions by content.

Already covered elsewhere, so no loss: the correspSearch start page and rate limit, lobid behaviour, the two Vienna ids, the VIAF number of Spitzer, 918 of 1,030 one-sided exchanges, the war gap 1915 to 1918, the overlap of decade counts, 1912 as counter-check for the comparison of 1913, the location of the count cache, CC BY-NC material, the benchmark result. They stand in `data.md`, `testing.md`, `plan.md`, `research-situations.md` or `specification.md` and must survive the distillation of those documents.

History that Git or GitHub already keeps: lists of changed files, test counts per state, release and Pages runs, condensation bookkeeping, attribution of work to agents, handoff sections, "local, not published" notes, phase numbers 1 to 40.

## 6. Owner statements missing from design.md

Compared by a normalised search against the section "Rückmeldungen des Operators". Spelling is the owner's.

- „push udn lass usn die session kontolliert beenden“ (J 2026-11-29, Push und Sessionende)
- „ich will den corresexplroer deutlich verbessern udn optimieren udnauch ausbauen udn eine chtes tool machen! das man wirklich verwenden kann!“ (J 2026-11-29, Ausbauplan bis 0.12.0). `plan.md` quotes only „das man wirklich verwenden kann“. This is the owner's own statement of the goal and belongs in the feedback section.
- „ja, alle vier, trag den plan ein und leg los“ (J 2026-11-29, Ausbauplan bis 0.12.0). Quoted in `plan.md`, absent from `design.md`.
- „curate & distil“ (J 2026-11-29, Veröffentlichung, Durchsicht mit 30 Prüfern und Bestandssuche)
- „wir wollen in allen deisne projekt alels weiter msetzen udn alles auf eien fertige stabiel version brignen udn auch alles evaluieren udn optimier udn kuratiern udn refacotren“ (J 2026-11-15 bis 2026-11-16, Version 0.9.0)
- „ja, v0.9.0 passt“ (same entry)
- „ja!“ to the question whether the session should finish the four open steps and push (same entry, and JA 2026-11-15 Runde 1)
- „alles refactoren und kuratieren“ (J 2026-11-13 bis 2026-11-14, Briefsätze)

Present in `design.md` and therefore not a loss: „kann ganz weg“, „fast zu voll oder ?“, „ja, push und lobid-index bauen“, „kuratieren, destillieren, refactoren, handoff“, „das Tutorial wird komplett entfernt“, „nein“ on the count of mentioned persons.
