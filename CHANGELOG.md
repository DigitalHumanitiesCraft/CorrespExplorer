# Changelog

Changes to CorrespExplorer that a user or a maintainer notices. Version 0.9.0 was deployed to GitHub Pages on 2026-11-16. The [GitHub pre-release](https://github.com/DigitalHumanitiesCraft/CorrespExplorer/releases/tag/v0.9.0) tags the reviewed source as `v0.9.0`. The reasons behind each change are in [knowledge/journal.md](knowledge/journal.md).

## Unreleased

Verification status `built`.

- Find letters by several words in any order. "Leo Spitzer" used to find none, "4.2.1912" also found the 14th and 24th. The search fields of the comparison follow the same rule and know both spellings of an umlaut.
- Move marks of the network aside where one would hide another, as Urquijo stood under Lacombe.
- Say so when a link names a person, place, letter or side of a comparison the collection does not have.
- Open a comparison on the year both exchanges are densest in instead of the last one.
- Count only letters with a subject in the sentence of the subject shares.
- Name the open view in the title of the browser tab.
- Keep the header above the page on phones held sideways and at 200 percent zoom.

- Move the explanations of the person profile, the map, the place list and the time figure behind info signs at the place they concern. The list of places counts what it leaves out beside its title, and the number opens those letters.
- Remove the Atlas page. Its search for published letters by person or edition is now the third way in the dialog "Briefdaten öffnen". The address `atlas.html` leads into the explorer and keeps only a correspSearch query. The comparison of roles across collections, the choice between two readings of a date, the comparison of two sending places and the list of place connections went with the page.
- Open one's own letter data from the explorer in one dialog, by file, web address or dropping files on the page. An unreadable source is named with its reason, such as the line of the XML error.
- Read CMIF files that write the TEI namespace with https or bind it only to an unused prefix, as Spohr Briefe and Bullinger Digital do.
- Remove the start page. Its addresses lead into the explorer and keep the parameters the explorer reads.
- Share the search of the letter list and the opened letter by address, and restore both on reload and Back. For an uploaded file they stay out of the visible address, because they can name persons.
- Export the letters the search of the letter list leaves, and name the search term in the dialog and in the JSON. The export used to hold every letter of the filter.
- Leave the web address of a letter out of the letter search. Words of the address such as "Graz" or "http" used to match every letter of the Hugo Schuchardt Archiv. A pasted address still finds its letter.
- Open the views of a subject from a menu in the header instead of a second row. The header names the open view, as in "Personen: Netzwerk".
- Keep the controls of the network in one row and give the figure the space. The centre is named at its mark, the rim and the first year name the two scales, and the explanation moved behind an info sign.
- Simplify the overview. The ten most frequent persons are a list with bars, the map is wider and names its main places, and five subjects remain. Only the time figure shows all languages, with their shares in the legend. A chosen language is highlighted in every part.
- Show all subjects in one colour in the subjects view. Subjects named like a language had its colour, which said nothing about the language of the letters.

- Give the overview of the explorer the whole width. The filter column became a menu, the two years are typed at the handles of the time figure, and explanations moved into one info sign.
- Draw the language bar in true proportion. German used to take a third of it although two thirds of the letters are German. Languages without a letter in the selection leave the key.
- Say in the row of mentions that footnotes of the edition may count, because a column can stand before the person was born.
- Keep the figure of a person above the opened letter list and outline the chosen year. Years with few letters used to vanish behind the list.
- Take a name typed into the header of a holding on to the person search instead of an empty catalogue, and open the first hit with Enter on the start page.
- Say in the exchanges of the Atlas when the picker names another exchange than the figure shows.

- Open the comparison from a person profile with that person and the strongest other correspondent. The person filter used to stay on and showed zero letters for everyone else.
- Count a subject once in the comparison when the source spells it in two ways.

- Find persons who are only mentioned in letters. The persons search lists them after the correspondents, says "nur erwähnt" and opens the letters that mention them as the selection of every view.
- Step from an opened letter to the previous and next letter between the same two persons, with date and direction, and open the whole exchange from there. This replaces the button "Briefe von", which led from a letter by Schuchardt to the whole collection.
- Say on the overview when a collection keeps only one side of most exchanges.
- List sender, recipient and language before date and place in the letter dialog, and hide "Filter zurücksetzen" while no filter is set.

- Compare up to three persons over a period: set the two years beside the figure and read the sum of letters per exchange, with its direction, and the number of every year.
- Read the share of a subject within the letters of a correspondent that have any subject recorded. Letters without subjects used to count as if they were about something else. A subject search puts the exact name first.
- Show the longest pause of an exchange, the first mention of a person and who mentions them in the person profile, each opening its letters. Statements about missing letters rest on the whole collection, never on a filtered part.
- Open the filter panel only beside the overview; the other views use the full width until a reader opens it.
- Name the most frequent correspondents on the overview and explain the distance in the circle.
- List persons without an authority record in the mentions view, and keep the languages of a day visible in the calendar.

- Find names in every usual spelling: a search for "D'Ovidio" finds a name stored with another apostrophe, "Meyer-Luebke" and "Meyer-Lubke" both find "Meyer-Lübke". This holds for the searches inside a loaded collection. The collection search on the entry page is unchanged.

- Open a person from the persons list as a profile on one time axis: letters from and to the person, letters of others that mention the person, and all letters of the collection for comparison. Every mark opens its letters, Back returns to the list, and collections without mentions or with one correspondent work too.
- Read language codes given as BCP 47 web addresses, so the Gauss and Bessel letters are listed as German instead of under a web address.

- Count letters with one word: the Atlas says "Briefe" wherever it said Briefnachweise, Nachweise or Belege. Group search hits under "Personen" and "Bestände", name who provides a collection, and explain CMIF in one sentence on the entry.
- Let the main action follow the local choice: with a year mark in space-time, a year in the exchanges or a comparison year chosen, "N Briefe öffnen" opens and counts those letters. Name the shared person that stands on top in both rows of an exchange comparison.
- Export a unique `atlas_uid` per letter across collections and a `topics` column, and name downloaded files after the collection, period and scope. Say "59 Briefe, die ersten 45 in der Liste" instead of a count that read like lost letters, and keep long words whole in letter details on phones.

- Lay out the Atlas entry around the collection search: the footer sits at the bottom of the window, the shared header shows the brand, and focusing the empty search field opens an overview of what can be searched with examples. Hits appear at once and fill in their letter counts while a spinner shows the search is running. A given name such as "Hugo" now also counts persons with another surname, led by those in the bundled HSA index.

- Replace the example figures on the Atlas entry with a collection search. Find persons and registered collections, see their correspSearch letters per decade and role, copy the API query, and open it in the Atlas. All correspSearch requests share one paced client that respects the API rate limit. Show uncertain dates with a visible word, show the place wording of a letter, report reloaded imports and unknown collections on the entry, and count undated records consistently in the data coverage.

- Fix issues confirmed in a review by 30 independent testers: keep a multi-year period on Escape and announce it after Enter, keep the space-time figure in place when a year preview opens, close toolbar menus on outside click or Tab, keep focus on a map mark in the place network, announce selection changes, show a disabled letters button as disabled, export the map status from coordinates alone, use singular counts, avoid overlapping space-time labels and stop warning about a shared link when explore.html is opened without one.

- Show the CorrespExplorer logo in the heading of the Atlas entry. Keep keyboard order of space-time marks chronological, let the letter list grow with the page on short or zoomed screens, and keep the export menu on screen at phone widths. Separate edition citation and link in source references, point the exchange picker back to the remaining pair after a comparison is removed, and name the bundled dataset in JSON exports.

- Let researchers apply either sourced date for the Schönbach conflict record. Save the analysis choice in the link and record both dates, their sources and the applied date in CSV and JSON.

- Compare Schönbach across two editions using a sourced VIAF–GND match. Show both reported dates for the conflicting HSA record and retain the comparison year in shared links.

- Keep the annual profile clear on narrow screens by folding the language and dating key and showing a single removal control for a single active filter.

- Share the filter sidebar, keyboard controls and year fields in the Atlas and classic Explorer. Keep the active Atlas filters visible in the selection bar.
- Use one start page with the catalogue and the classic preview, share the public header and footer, and place export next to the active selection in both workspaces.

- Reduce space-time redraw work during camera gestures and keep focus on the selected Atlas mark after rotation or zoom.

- Use shared letter evidence in the Atlas, classic Explorer and HSA demo. Show date precision and editorial uncertainty next to the date, and distinguish the original edition record from the metadata source.
- Use shared import and letter-filter logic in the Atlas and classic Explorer. Mark partial imports, restore earlier filters on Back, and retain import provenance and applied filters in JSON exports.
- Find registered letter inventories from the start page and preview the scope before import. Search correspSearch by authority identifier and role. Keep the loaded records with a coverage notice if a later result page fails.
- In the Atlas, inspect and compare letter pairs on one year scale. Compare loaded sources and open the evidence for shared correspondents, documented mentions and recorded sending and receiving places.

- Select a year once for both HSA correspondences and open each set of edition records from the comparison. The Atlas, classic Explorer and HSA demo now use the same year, direction and evidence groups.

- In the Atlas annual profile, show topic counts against the number of records with topic metadata in the same filtered period. Keep records without an assigned year accessible alongside the profile.
- Keep the footer count, records and exports tied to the filtered selection when a map point is open. Offer a separate table and exports for the point. Group collection switching, search and import in the header and restore keyboard focus when closing the filters.

- Add a rotatable space-time map to the workspace. Load multiple CMIF files, filter separately by sender and recipient, and inspect editions at each map mark.
- Explain which selected records are outside the map. Share selections for bundled data and export the current evidence with source references.
- Share the space-time renderer across the map workspace, the classic Explorer view, and the edition comparison. Keep existing links and evidence routes, and fit the map workspace controls on small screens.
- Add a corpus landing page and one workspace for the map and annual profile. Preserve the selection in the record table, support live correspSearch imports, and report invalid files individually.

- Retain explicitly recorded receiving places in imported CMIF, letter details and filtered CSV and JSON exports.
- Explore a year in a letter calendar and open the underlying letters for a day. Where a central correspondent is known, the day distinguishes incoming and outgoing letters. A copied day link reopens its evidence.
- Fit, pan and zoom the correspondence circle. Additional names appear as space permits.
- Inspect every indexed topic in the treemap, zoom into a group or search for a subject. Search and sort controls in the registers use less space.
- Preserve unspecified date certainty in CMIF imports and the bundled HSA dataset. The bundled letters now expose the same person and sending-place identification precision as the XML import.
- Apply one year assignment across views. Selecting letters outside the annual axis clears a conflicting year and retains other filters.
- Restore the selected network layer or topic treemap when opening a shared link or navigating browser history.
- Load XML file lists consistently on the start page and in the explorer, including filenames with spaces and Unicode.

- Show on the start page how many letters mention people, as task US-40 asks, in place of the number of distinct mentioned people. Decided by the operator on 2026-11-16.

## 0.9.0 (2026-11-16)

Verification status `reviewed`. Module and browser smoke tests pass. A fresh independent agent found no material code or rendering blocker in the reviewed scope. The fixed task set retains one unresolved mismatch and manual tasks. This is a research preview, without scholarly validation or a guarantee of stable interfaces.

### Release corrections

- Use the same language colours on the start page and in the explorer, including languages outside the former three-language subset.
- Use one topic colour across the start page, dashboard and topics view.
- Let the shared language key wrap within its available width.
- Label the network level containing correspondents and mentioned persons as a union, and distinguish the places drawable on the map from those with dates in space-time.
- Clear an ego-network person selection with Escape and restore keyboard focus.
- Move internal module maps and the legacy tool logos out of the Pages directory; use the DHCraft mark under its existing permission.
- Include source-specific licence metadata in the coordinate tables and their generator, preserving all coordinate values.

### Known limitations

- The proposed task US-40 asks for letters mentioning people; the start page shows the number of distinct mentioned people. This remains an undecided requirement, not a passing task.
- The shared letter-model statements and the combined register are future work.
- The interface density checker reports threshold exceedances on entry pages and narrow explorer views. The existing layouts remain in place. Full UI acceptance is pending.
- Screen-reader use and browsers other than Chrome have not been systematically tested. External services remain subject to availability.
- The original tool logos remain outside the website until their provenance and rights are established.

Work of November 2026.

### Added

- TEI letter records (`correspDesc` inside `biblFull`, `bibl` or `msDesc`) are read next to CMIF, with all recipients, postmark, address, shelfmark and inferred statements. Several files load as one holding.
- The parser reads further actions of a letter such as forwarding, dates that give only an earliest or a latest day, and persons identified by a local register key instead of an authority identifier. Records with the same shelfmark are merged into one letter, also across files. A message that two holdings describe independently, with the same sender, recipient and day, is named in both and not merged.
- A space-time view places the letters of each place over the map by year.
- The network opens as a correspondence circle around one person, with distance by the number of letters and angle by the first dated letter. The network of all correspondents remains as a second mode.
- The letters of the current selection open under every view without leaving it.
- A selection line at the lower edge of every view shows the number of selected letters, the active filters and a reset.
- The start view of the explorer shows time, languages, persons, places and subjects of a holding as small figures of the real data. A click in any of them filters all of them.
- The start page shows one letter of the chosen holding unfolded into the data model the tool reads, composed from the statements that holding contains. The Hugo Schuchardt Archiv, offered before as a prepared dataset, is the holding it opens with.

### Changed

- The explorer is ordered by subject (start, letters, persons, places, time, subjects) with the representation switched inside each view, and a narrow rail replaces the wide sidebar.
- Time is one view: letters per year by language, and the chosen period by month or as single letters on a time axis.
- The subjects view is a grid of subjects by years on a fixed scale, with a treemap of shares as its second form.
- The letter list shows rows relative to the central person of a holding, grouped by year, with the year profile as navigation.
- Languages keep one colour across all views, and the language key filters by language.
- Header and footer of the start page follow the form of the other project sites of Digital Humanities Craft.

### Removed

- The tutorial with its guided tour and the `demo=true` entry. Links that still carry `demo=true` or `tour=0` open without an error.
- The calendar heatmap of days and the chronicle layouts. Links with `view=activity` or `view=chronik` open the time view.
- The research paths and the path bar. The basket remains.
- The ridgeline form of the subjects view.
