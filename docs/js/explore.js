// Explorer page: loads a dataset (?json= path or the upload in sessionStorage), keeps the filter
// inputs and the URL state, switches between the views and wires the view modules.

import { NO_LANGUAGE, VIEWS, LETTER_FEATURES, LANGUAGE_COLORS, isRestLanguage, computeLanguageColors, registerLanguageLabels, languageLabel } from './constants.js';
import { initBasket, datasetKey, loadBasketFromUrl } from './basket.js';
import { debounce, escapeHtml, isAllowedJsonPath, sameFilterParams, datedYearRange, enableModalKeyboard, openModal, closeModal, showToast, downloadFile, personKey, letterRecipients } from './utils.js';
import { datasetQuality, summarizeCorpus } from './research-paths.js';
import { datasetToJson, lettersToCsv } from './export.js';
import { initKnowledgePath } from './knowledge-path.js';
import { formatCountOf } from './formatters.js';
import { loadUrlDataset } from './cmif-parser.js';
import { isCorrespSearchUrl, correspSearchShareUrl } from './correspsearch-api.js';
import { state } from './state-manager.js';
import { elements, initDOMCache } from './dom-cache.js';
import { filterSentence, focusViewHeading, selectionMarks } from './views/view-support.js';
import { initLettersDrawer, updateLettersDrawer, setDrawerOpen } from './views/letters-drawer.js';
import { initOverviewView, renderOverview, renderDatasetFacts } from './views/overview-view.js';
import { countOf, renderLanguageKey, languageCategory } from './selection-ui.js';
import { initMapView, updateMapPlaces, resizeMap, aggregateLettersByPlace } from './views/map-view.js';
import { initSpacetimeView, renderSpacetime, spacetimeCounts } from './views/spacetime-view.js';
import { initPersonsView, renderPersonsList } from './views/persons-view.js';
import { initLettersView, renderLettersList, showLetterDetail, clearLetterSearch, restoreCalendarDay, calendarDay, calendarDayDirection } from './views/letters-view.js';
import { initTimelineView, renderTimeline as renderTimelineView } from './views/timeline-view.js';
import { initComparisonView, getComparisonCentre, setComparisonPersons, restoreComparison, writeComparisonParams, renderComparison as renderComparisonView } from './views/comparison-view.js';
import { initNetworkView as initNetworkViewModule, renderNetwork as renderNetworkView, networkVariant, setNetworkVariant } from './views/network-view.js';
import { initMentionsView, renderMentionsFlow as renderMentionsFlowView } from './views/mentions-view.js';
import { initTopicsView, renderTopicsList as renderTopicsListView, topicCounts, topicVariant, setTopicVariant } from './views/topics-view.js';
import { initPlacesView, renderPlacesList as renderPlacesListView } from './views/places-view.js';

// Module-level copies of the loaded data and the filter inputs. state-manager.js holds the
// filter logic; applyFilters() writes these inputs into it and reads the result back.
let allLetters = [];
let filteredLetters = [];
let placeAggregation = {};
// Places of the whole dataset that the map can draw, the total of its title
let mapPlacesTotal = 0;
let dataIndices = {};
let temporalFilter = null;
let dateRange = { min: 1800, max: 2000 };
// Letters, persons and places of the whole dataset, set once in updateUI
let corpusTotals = null;
let corpusSummary = null;
let corpusQuality = null;
// History entries start after the first render; Back then leaves the explorer as before
let historyReady = false;
// sourceInfo of the loaded dataset; a correspSearch query goes into shared links as cs=
let datasetSource = null;
let restoringFromHistory = false;
let qualityFilter = { preciseDates: false, knownPersons: false, locatedPlaces: false };
let featureFilter = new Set();
let selectedPersonId = null;
// Second person beside selectedPersonId: only the letters between the two
let selectedPartnerId = null;
let selectedPlaceFilter = null;
// One year picked in the space-time figure; the period of the sidebar stays as it is
let pickedYearFilter = null;
// The subject filter; choosing a row of the topics figure sets it
let activeSubjectFilter = null;
let initialLanguageFilter = null;
let currentView = 'overview';

// Mentions Flow view state
let mentionedPersonsIndex = new Map();  // Used for detectAvailableViews

// Available views tracking
let availableViews = {};

// The header offers the subjects of a correspondence; each groups the views that show it
const VIEW_GROUPS = {
    overview: ['overview'],
    letters: ['letters'],
    persons: ['persons', 'network', 'mentions-flow'],
    places: ['map', 'spacetime', 'places'],
    // One view from the whole period to the single letters; view=activity and view=chronik open it
    time: ['timeline'],
    topics: ['topics']
};
// The comparison is an action on persons, places or periods and stays with the subject it was
// opened from; the subject decides what is compared
const COMPARISON_MODE = { persons: 'persons', places: 'places', time: 'periods' };
let comparisonGroup = 'persons';
const groupOf = view => (view === 'comparison'
    ? comparisonGroup
    : Object.keys(VIEW_GROUPS).find(group => VIEW_GROUPS[group].includes(view)));
// The representation last used in a group, so the group button returns to it
const lastViewOfGroup = {};

// Detect which views are available based on data
function detectAvailableViews() {
    const hasCoordinates = Object.keys(placeAggregation).length > 0;
    const hasPersons = Object.keys(dataIndices.persons || {}).length > 0;
    const hasLetters = allLetters.length > 0;
    const hasYears = allLetters.some(l => l.year !== null && l.year !== undefined);
    const hasSubjects = allLetters.some(l => l.mentions?.subjects?.length > 0);
    const hasPlaces = Object.keys(dataIndices.places || {}).length > 0;

    availableViews = {
        overview: {
            available: true,
            reason: null
        },
        map: {
            available: hasCoordinates,
            reason: hasCoordinates ? null : 'Keine Orte mit Koordinaten vorhanden'
        },
        spacetime: {
            available: hasCoordinates,
            reason: hasCoordinates ? null : 'Keine Orte mit Koordinaten vorhanden'
        },
        persons: {
            available: hasPersons,
            reason: hasPersons ? null : 'Keine Personen-Daten vorhanden'
        },
        letters: {
            available: hasLetters,
            reason: hasLetters ? null : 'Keine Briefe vorhanden'
        },
        timeline: {
            available: hasYears,
            reason: hasYears ? null : 'Keine Datums-Angaben vorhanden'
        },
        topics: {
            available: hasSubjects,
            reason: hasSubjects ? null : 'Keine Themen (subjects) im Datensatz'
        },
        places: {
            available: hasPlaces,
            reason: hasPlaces ? null : 'Keine Orts-Daten vorhanden'
        },
        network: {
            available: hasPersons && hasLetters,
            reason: (hasPersons && hasLetters) ? null : 'Keine Netzwerk-Daten vorhanden'
        },
        'mentions-flow': {
            available: mentionedPersonsIndex.size > 0,
            reason: mentionedPersonsIndex.size > 0 ? null : 'Keine Mentions-Daten im Datensatz'
        },
        // Not views of their own any more: older links with view=chronik or view=activity open
        // the time view (switchView), and these entries let such a link pass the check in init()
        chronik: {
            available: hasLetters,
            reason: hasLetters ? null : 'Keine Briefe vorhanden'
        },
        activity: {
            available: hasYears,
            reason: hasYears ? null : 'Keine Datums-Angaben vorhanden'
        },
        comparison: {
            available: hasPersons || hasPlaces,
            reason: (hasPersons || hasPlaces) ? null : 'Keine Personen oder Orte zum Vergleichen'
        }
    };

    return availableViews;
}

// Update view buttons based on availability
function updateViewButtons() {
    const viewButtons = document.querySelectorAll('.view-btn');

    viewButtons.forEach(btn => {
        const view = btn.dataset.view;
        const viewInfo = availableViews[view];

        if (viewInfo) {
            btn.disabled = !viewInfo.available;
            btn.title = viewInfo.available ? '' : viewInfo.reason;
        }
    });
    // A subject without any view the dataset can fill leaves the header
    document.querySelectorAll('.view-group-btn').forEach(btn => {
        btn.classList.toggle('hidden', !VIEW_GROUPS[btn.dataset.group].some(view => availableViews[view]?.available));
    });
    syncViewVariants();
}

// The switch shows the representations of the active subject and sits in the header of the view
function syncViewVariants() {
    const group = groupOf(currentView);
    const variants = document.getElementById('view-variants');
    if (!variants) return;
    let shown = 0;
    variants.querySelectorAll('.view-btn').forEach(btn => {
        const compare = btn.dataset.view === 'comparison' && group in COMPARISON_MODE;
        const visible = (VIEW_GROUPS[group]?.includes(btn.dataset.view) || compare) && !btn.disabled;
        btn.classList.toggle('hidden', !visible);
        if (visible) shown++;
    });
    variants.classList.toggle('hidden', shown < 2);
    document.querySelector(`#${currentView}-view .view-header`)?.append(variants);
    document.querySelectorAll('.view-group-btn').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.group === group));
    });
    document.querySelectorAll('.view-menu-item').forEach(item => {
        item.classList.toggle('hidden', availableViews[item.dataset.view]?.available === false);
        item.setAttribute('aria-current', String(item.dataset.view === currentView));
    });
}

// The header line of a view says what it currently shows; the subject itself stands in the header
function updateViewTitle() {
    const title = document.querySelector(`#${currentView}-view .view-header__title`);
    if (!title || !corpusTotals) return;
    const group = groupOf(currentView);
    const shown = hasActiveFilter() ? summarizeCorpus(filteredLetters, dataIndices) : null;
    if (currentView === 'comparison') {
        title.textContent = document.getElementById('comparison-view').dataset.exchangeLayout === 'true'
            ? 'Zwei Briefwechsel im Vergleich'
            : { persons: 'Zwei Personen im Vergleich', places: 'Zwei Orte im Vergleich', time: 'Zwei Zeiträume im Vergleich' }[group];
    } else if (currentView === 'map') {
        // The map draws the places that have coordinates; the same count form as every title (rule 7)
        title.textContent = `${countOf(Object.keys(placeAggregation).length, mapPlacesTotal, 'Orte', 'Orten')} auf der Karte`;
    } else if (currentView === 'spacetime') {
        const places = spacetimeCounts();
        title.textContent = places
            ? `${countOf(places.shown, places.total, 'Orte', 'Orten')} mit Koordinaten und Jahr`
            : 'Orte mit Koordinaten und Jahr';
    } else if (currentView === 'network' || currentView === 'mentions-flow') {
        // Not visible: both name what they show in their own line under the header
        title.textContent = currentView === 'network' ? 'Netzwerk der Personen' : 'Erwähnungen';
    } else if (group === 'persons') {
        title.textContent = countOf(shown ? shown.persons.size : corpusTotals.persons, corpusTotals.persons, 'Personen');
    } else if (group === 'places') {
        title.textContent = countOf(shown ? shown.places.size : corpusTotals.places, corpusTotals.places, 'Orte', 'Orten');
    } else if (group === 'time') {
        // Count and period of the selection stand once, in the line at the lower edge (rule 1)
        title.textContent = 'Briefe im Lauf der Zeit';
    } else if (group === 'topics') {
        // The topics figure keeps the subjects beside a chosen one, so it counts them itself
        const topics = topicCounts();
        title.textContent = topics
            ? countOf(topics.shown, topics.total, 'Themen')
            : countOf((shown || corpusSummary).subjects.size, corpusSummary.subjects.size, 'Themen');
    } else if (group === 'overview') {
        // Not visible: the header carries the name of the dataset, the page starts with its figures
        title.textContent = elements.getById('dataset-title')?.textContent?.trim() || 'Datensatz';
    }
}

// Get first available view
function getFirstAvailableView() {
    const viewOrder = ['letters', 'persons', 'timeline', 'places', 'network', 'map', 'topics'];
    for (const view of viewOrder) {
        if (availableViews[view]?.available) {
            return view;
        }
    }
    return 'letters'; // Fallback
}

// Initialize application
async function init() {
    initDOMCache();

    try {
        const data = await loadData();

        if (!data) {
            // Nothing uploaded and no ?json= path: the start page says why and offers the datasets.
            // A link of the retired tutorial (demo=true) never named a dataset, so it gets no notice
            const retiredTutorial = new URLSearchParams(window.location.search).has('demo');
            window.location.href = retiredTutorial ? 'index.html' : 'index.html?notice=dataset-missing';
            return;
        }

        // Initialize State Manager with data
        state.setData({
            letters: data.letters || [],
            indices: data.indices || {},
            meta: data.meta || {},
            placeAggregation: {}  // Will be set below
        });

        allLetters = data.letters || [];
        datasetSource = data.sourceInfo || null;
        filteredLetters = allLetters;
        dataIndices = data.indices || {};

        // Compute dynamic language colors based on data distribution
        computeLanguageColors(allLetters);
        registerLanguageLabels(allLetters);

        // Period of the letters that fit a year; multi-year spans only when nothing else is dated
        const yearRange = datedYearRange(allLetters) || datedYearRange(allLetters, { includeSpans: true });
        if (yearRange) {
            dateRange.min = yearRange.min;
            dateRange.max = yearRange.max;
            state.updateUI({ dateRange: { min: dateRange.min, max: dateRange.max } });
        }

        placeAggregation = aggregateLettersByPlace(allLetters, dataIndices.places || {});
        mapPlacesTotal = Object.keys(placeAggregation).length;

        // Update state with placeAggregation
        state.data.placeAggregation = placeAggregation;

        mentionedPersonsIndex = buildMentionedPersonsIndex(allLetters);

        // Detect available views based on data
        detectAvailableViews();

        // Read URL state before UI init
        initUrlState();

        // Check if URL-requested view is available, otherwise use first available
        if (!availableViews[currentView]?.available) {
            currentView = currentView === 'map' && availableViews.places?.available ? 'places' : getFirstAvailableView();
        }

        updateUI(data);

        // Update view buttons based on data availability
        updateViewButtons();

        initFilters();
        initRail();
        initViewSwitcher();
        // The view modules receive what they need from here and never import this file
        initOverviewView({
            getAllLetters: () => allLetters,
            getDataIndices: () => dataIndices,
            getCorpusSummary: () => corpusSummary,
            getCorpusQuality: () => corpusQuality,
            showLettersWithFeature,
            showLettersOfYear,
            switchView,
            getFilteredLetters: () => filteredLetters,
            getFilterState: () => ({
                person: selectedPersonId,
                place: selectedPlaceFilter,
                subject: activeSubjectFilter,
                features: [...featureFilter],
                languages: languageSelection(),
                years: temporalFilter && !temporalFilter.undated ? [temporalFilter.start, temporalFilter.end] : null,
                active: hasActiveFilter()
            }),
            togglePerson: key => (selectedPersonId === key ? clearPersonFilter() : applyPersonFilter(key)),
            togglePlace: key => (selectedPlaceFilter === key ? clearPlaceFilter() : applyPlaceFilter(key)),
            toggleSubject: key => (activeSubjectFilter === key ? clearSubjectFilter() : applySubjectFilter(key)),
            toggleLanguage,
            toggleFeature,
            setYearRange,
            releaseYears: () => releaseMark('time'),
            isViewAvailable: view => Boolean(availableViews[view]?.available),
            openLanguageList: anchor => openRailPanel('lang', anchor)
        });
        renderDatasetFacts();
        initMapView({
            getPlaceAggregation: () => placeAggregation,
            applyPlaceFilter,
            applyPersonFilter,
            revealLetters,
            renderLanguageKey: renderViewLanguageKey
        });
        initSpacetimeView({
            getDataIndices: () => dataIndices,
            togglePlace: key => (selectedPlaceFilter === key ? clearPlaceFilter() : applyPlaceFilter(key)),
            // The letters of one place in one year, the other filters stay as they are. The
            // year is picked, not set as the period, so the figure keeps its time axis
            showLettersOfPlaceYear: (key, year) => {
                clearLetterSearch();
                selectedPlaceFilter = key;
                if (year != null && temporalFilter?.undated) temporalFilter = null;
                pickedYearFilter = year;
                applyFilters();
                revealLetters();
            },
            // A year chosen in the place list narrows the selection without opening the letters,
            // because a keyboard walks through the years of a select one by one
            pickYear: year => {
                if (year != null && temporalFilter?.undated) temporalFilter = null;
                pickedYearFilter = year;
                applyFilters();
            },
            renderLanguageKey: renderViewLanguageKey
        });
        initPersonsView({
            getComparisonCentre,
            comparePersons: (a, b) => {
                comparisonGroup = 'persons';
                setComparisonPersons(a, b);
                switchView('comparison');
                focusViewHeading('comparison');
            },
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            getDataIndices: () => dataIndices,
            showLettersOfPerson,
            renderLanguageKey: renderViewLanguageKey
        });
        initLettersView({
            onCalendarDayChange: updateUrlState,
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            hasActiveFilter,
            showLettersOfPerson,
            renderLanguageKey: renderViewLanguageKey
        });
        initTimelineView({
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            showUndatedLetters,
            showLetterDetail,
            setPeriod,
            renderLanguageKey: renderViewLanguageKey
        });
        initTopicsView({
            onVariantChange: updateUrlState,
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            toggleSubject: key => (activeSubjectFilter === key ? clearSubjectFilter() : applySubjectFilter(key)),
            togglePerson: key => (selectedPersonId === key ? clearPersonFilter() : applyPersonFilter(key)),
            togglePlace: key => (selectedPlaceFilter === key ? clearPlaceFilter() : applyPlaceFilter(key)),
            renderLanguageKey: renderViewLanguageKey
        });
        initPlacesView({
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            getDataIndices: () => dataIndices,
            applyPlaceFilter,
            switchView,
            onDataUpdated: handlePlacesDataUpdated
        });
        initNetworkViewModule({
            onVariantChange: updateUrlState,
            getFilteredLetters: () => state.getFilteredLetters(),
            getAllLetters: () => allLetters,
            applyPersonFilter,
            applySubjectFilter,
            showLettersBetween,
            revealLetters,
            renderLanguageKey: renderViewLanguageKey
        });
        initMentionsView({
            getFilteredLetters: () => state.getFilteredLetters(),
            showLetterDetail,
            renderLanguageKey: renderViewLanguageKey
        });
        initComparisonView({
            onVariantChange: updateUrlState,
            getFilteredLetters: () => state.getFilteredLetters(),
            getIndices: () => dataIndices,
            getMeta: () => state.getMeta(),
            applyPersonFilter,
            applyPlaceFilter,
            applyFilters,
            switchView,
            showLetterDetail,
            renderLanguageKey: renderViewLanguageKey
        });
        initLettersDrawer({
            getFilteredLetters: () => filteredLetters,
            getTotal: () => allLetters.length,
            hasActiveFilter,
            openLetterList: () => {
                switchView('letters');
                focusViewHeading('letters');
            },
            onToggle: open => {
                state.ui.drawerOpen = open;
                updateUrlState();
            }
        });
        initExport();
        // Basket of this dataset from localStorage, then items shared via ?basket_* URL parameters
        const currentDatasetKey = datasetKey(data.sourceInfo);
        sessionStorage.setItem('correspDatasetKey', currentDatasetKey);
        initBasket(currentDatasetKey);
        loadBasketFromUrl();

        initKnowledgePath({
            getCurrentView: () => currentView,
            getFilteredLetters: () => filteredLetters
        });

        handOverDatasetToBasketPage(data);

        // Every filter read from the URL applies before the first view renders
        applyFilters({ render: false });
        switchView(currentView);
        // A shared link may carry the open drawer; it opens without taking the focus
        if (state.ui.drawerOpen) setDrawerOpen(true);

        hideLoading();
        historyReady = true;
        window.addEventListener('popstate', handleHistoryNavigation);
    } catch (error) {
        console.error('Init failed:', error);
        showError(error.message);
    }
}

// wissenskorb.html needs the dataset. A ?json= dataset is reloaded there from its path, so only
// uploads are copied into sessionStorage (stringifying a large file costs time and quota).
function handOverDatasetToBasketPage(data) {
    const jsonPath = data.sourceInfo?.type === 'preprocessed' ? data.sourceInfo.source : null;
    if (isAllowedJsonPath(jsonPath)) {
        sessionStorage.removeItem('correspData');
        sessionStorage.setItem('correspDataSource', JSON.stringify({ json: jsonPath }));
        return;
    }
    try {
        sessionStorage.setItem('correspData', JSON.stringify({
            letters: state.getAllLetters(),
            indices: state.getIndices(),
            meta: state.getMeta()
        }));
        sessionStorage.removeItem('correspDataSource');
    } catch (e) {
        sessionStorage.removeItem('correspData');
        console.warn('Could not store data in sessionStorage for the Wissenskorb page', e);
    }
}

// Load the dataset named by ?json=, else the upload from sessionStorage. A ?json= that fails
// raises an error for the page instead of silently showing an older upload.
async function loadData() {
    const params = new URLSearchParams(window.location.search);
    const jsonUrl = params.get('json');

    if (jsonUrl !== null) {
        if (!isAllowedJsonPath(jsonUrl)) {
            throw new Error(`Der Parameter json= erlaubt nur relative Pfade unter data/ mit der Endung .json, nicht "${jsonUrl}".`);
        }
        let response;
        try {
            response = await fetch(jsonUrl);
        } catch {
            throw new Error(`Die Datei ${jsonUrl} konnte nicht geladen werden (Netzwerkfehler).`);
        }
        if (!response.ok) {
            throw new Error(`Die Datei ${jsonUrl} konnte nicht geladen werden (HTTP ${response.status}).`);
        }
        let data;
        try {
            data = await response.json();
        } catch {
            throw new Error(`Die Datei ${jsonUrl} enthält kein gültiges JSON.`);
        }
        if (!Array.isArray(data?.letters)) {
            throw new Error(`Die Datei ${jsonUrl} enthält keine Briefliste (letters).`);
        }
        data.sourceInfo = { type: 'preprocessed', source: jsonUrl };
        return data;
    }

    const storedData = sessionStorage.getItem('cmif-data');
    let stored = null;
    if (storedData) {
        try {
            stored = JSON.parse(storedData);
        } catch {
            throw new Error('Der hochgeladene Datensatz in diesem Tab ist nicht lesbar. Bitte laden Sie ihn auf der Startseite erneut.');
        }
    }

    // A shared correspSearch link names its query and loads it again, also over another dataset
    // that this tab still holds (decision E3)
    const sharedQuery = params.get('cs');
    if (sharedQuery !== null) {
        if (!isCorrespSearchUrl(sharedQuery)) {
            throw new Error('Der Parameter cs= erlaubt nur Adressen der correspSearch-API (https://correspsearch.net/api/...).');
        }
        return stored?.sourceInfo?.source === sharedQuery ? stored : loadUrlDataset(sharedQuery, { type: 'correspsearch' });
    }
    return stored;
}

// Update UI with data info
function updateUI(data) {
    const titleEl = elements.datasetTitle;
    if (titleEl && data.meta?.title) {
        titleEl.textContent = data.meta.title;
        // The navbar truncates a long title; the tooltip keeps it readable in full
        titleEl.title = data.meta.title;
        document.title = `${data.meta.title} - CorrespExplorer`;
        const pageTitle = document.getElementById('page-title');
        if (pageTitle) pageTitle.textContent = `${data.meta.title} im CorrespExplorer`;
    }

    // The one summary of the whole dataset: persons and places are counted from the letters
    // (summarizeCorpus), because meta.unique_senders and meta.unique_places count differently per
    // source. Sidebar counts, quality icons and the overview all read from it.
    corpusSummary = summarizeCorpus(allLetters, dataIndices);
    corpusQuality = datasetQuality(allLetters, corpusSummary);
    corpusTotals = { letters: allLetters.length, persons: corpusSummary.persons.size, places: corpusSummary.places.size };
    updateStatCounts();

    updateQualityIcons(corpusQuality);

    // Build language filter
    buildLanguageFilter();
    buildFeatureFilter();
}

// Quality icons next to the sidebar counts, from the same figures as the overview chips
function updateQualityIcons(quality) {
    updateQualityIcon('letters-quality-icon', quality.dates.total - quality.dates.known, quality.dates.total, 'ohne tagesgenaues Datum');
    updateQualityIcon('senders-quality-icon', quality.persons.total - quality.persons.known, quality.persons.total, 'Personen ohne Normdatei-ID');
    updateQualityIcon('places-quality-icon', quality.places.total - quality.places.known, quality.places.total, 'Orte ohne Koordinaten');
}

// Update quality icon visibility and tooltip
function updateQualityIcon(iconId, count, total, label) {
    const iconEl = document.getElementById(iconId);
    if (!iconEl) return;

    if (count === 0) {
        iconEl.classList.add('hidden');
        return;
    }

    const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : 0;
    iconEl.title = `${count} ${label} (${percentage}%)`;
    iconEl.setAttribute('aria-label', iconEl.title);
    iconEl.setAttribute('role', 'img');
    iconEl.classList.remove('hidden');
}

// Number of languages the sidebar lists before the rest folds into "weitere Sprachen"

// Build language filter checkboxes dynamically
function buildLanguageFilter() {
    // Counted from the letters, because the index shape differs between parser
    // ({label, letter_count}) and preprocessing (label string); every code gets a
    // checkbox, so no language falls out of the allow-list of the state filter
    const counts = {};
    allLetters.forEach(letter => {
        const code = letter.language?.code || NO_LANGUAGE;
        counts[code] = (counts[code] || 0) + 1;
    });
    if (Object.keys(counts).every(code => code === NO_LANGUAGE)) return;

    const container = elements.languageCheckboxes;
    const filterGroup = elements.languageFilterGroup;

    if (!container || !filterGroup) return;

    const languageKeys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

    // The list names its group where the colours end: the languages with a colour of their own
    // first, then the grey "Übrige Sprachen" of the charts under their own name, without a fold
    // (design.md, rule 4); the rest mark of the language key opens this list
    const restCount = languageKeys.filter(code => isRestLanguage(code)).length;
    const more = restCount > 1 ? document.createElement('div') : null;
    if (more) {
        more.className = 'filter-more';
        const name = document.createElement('p');
        name.className = 'filter-more__name';
        more.appendChild(name);
    }

    languageKeys.forEach(code => {
        const target = more && isRestLanguage(code) ? more : container;
        const displayLabel = languageLabel(code);
        const tooltip = code === NO_LANGUAGE ? 'Keine Sprachzuordnung in den Quelldaten' : '';
        const label = document.createElement('label');
        if (tooltip) {
            label.title = tooltip;
        }
        label.innerHTML = `
            <input type="checkbox" name="language" value="${escapeHtml(code)}"${!initialLanguageFilter || initialLanguageFilter.includes(code) ? ' checked' : ''}>
            ${more && isRestLanguage(code) ? '' : `<span class="lang-swatch" style="background: ${LANGUAGE_COLORS[code] || LANGUAGE_COLORS.other}" aria-hidden="true"></span>`}
            <span>${escapeHtml(displayLabel)}</span>
            <span class="filter-count" id="count-lang-${escapeHtml(code)}">(${counts[code].toLocaleString('de-DE')})</span>
        `;
        target.appendChild(label);
    });
    if (more) container.appendChild(more);

    filterGroup.classList.remove('hidden');

    container.querySelectorAll('input[name="language"]').forEach(cb => {
        cb.addEventListener('change', debounce(() => applyFilters(), 300));
    });
}

// Mentioned persons, used to decide whether the mentions flow view is available
function buildMentionedPersonsIndex(letters) {
    const mentioned = new Map();

    for (const letter of letters) {
        if (!letter.mentions?.persons) continue;
        // Parser and correspSearch loader may leave sender or recipient null
        const senderKey = personKey(letter.sender);

        for (const person of letter.mentions.persons) {
            const key = personKey(person);
            if (!key) continue;

            if (!mentioned.has(key)) {
                mentioned.set(key, {
                    id: key,
                    name: person.name,
                    authority: person.authority,
                    mentionCount: 0,
                    mentionedBy: new Set(),
                    mentionedInLetters: []
                });
            }

            const entry = mentioned.get(key);
            entry.mentionCount++;
            if (senderKey) entry.mentionedBy.add(senderKey);
            entry.mentionedInLetters.push(letter.id);
        }
    }

    return mentioned;
}

// Initialize filters
function initFilters() {
    const yearRangeSlider = elements.yearRangeSlider;
    const yearRangeText = elements.yearRangeText;
    const resetButton = elements.resetFiltersBtn;

    if (!yearRangeSlider) return;

    // Wrapped, because applyFilters reads options from its first parameter, not from an event
    const debouncedApply = debounce(() => applyFilters(), 300);

    // Year range slider
    if (typeof noUiSlider !== 'undefined' && dateRange.min < dateRange.max) {
        const urlRange = temporalFilter && !temporalFilter.undated;
        noUiSlider.create(yearRangeSlider, {
            start: urlRange ? [temporalFilter.start, temporalFilter.end] : [dateRange.min, dateRange.max],
            connect: true,
            step: 1,
            range: { 'min': dateRange.min, 'max': dateRange.max },
            handleAttributes: [{ 'aria-label': 'Startjahr' }, { 'aria-label': 'Endjahr' }],
            format: {
                to: value => Math.round(value),
                from: value => Number(value)
            }
        });

        // 'update' fires on binding and while dragging, 'set' only for committed values
        // (release, keyboard, set()); binding the filter to 'update' reset a URL filter at load
        yearRangeSlider.noUiSlider.on('update', (values) => {
            if (yearRangeText) yearRangeText.textContent = `${parseInt(values[0])} - ${parseInt(values[1])}`;
        });
        yearRangeSlider.noUiSlider.on('set', (values) => {
            const startYear = parseInt(values[0]);
            const endYear = parseInt(values[1]);
            const isDefaultRange = startYear === dateRange.min && endYear === dateRange.max;
            temporalFilter = isDefaultRange ? null : { start: startYear, end: endYear };
            debouncedApply();
        });
    } else if (yearRangeText) {
        yearRangeText.textContent = `${dateRange.min} - ${dateRange.max}`;
    }

    const qualityCheckboxes = {
        preciseDates: elements.filterPreciseDates,
        knownPersons: elements.filterKnownPersons,
        locatedPlaces: elements.filterLocatedPlaces
    };
    Object.entries(qualityCheckboxes).forEach(([key, checkbox]) => {
        if (!checkbox) return;
        checkbox.checked = qualityFilter[key];
        checkbox.addEventListener('change', () => {
            qualityFilter[key] = checkbox.checked;
            applyFilters();
        });
    });

    resetButton?.addEventListener('click', () => {
        document.querySelectorAll('input[name="language"]').forEach(cb => { cb.checked = true; });
        if (yearRangeSlider.noUiSlider) {
            yearRangeSlider.noUiSlider.set([dateRange.min, dateRange.max]);
        }
        temporalFilter = null;
        selectedPersonId = null;
        selectedPartnerId = null;
        selectedPlaceFilter = null;
        pickedYearFilter = null;
        activeSubjectFilter = null;
        qualityFilter = { preciseDates: false, knownPersons: false, locatedPlaces: false };
        Object.values(qualityCheckboxes).forEach(cb => { if (cb) cb.checked = false; });
        featureFilter.clear();
        document.querySelectorAll('input[name="feature"]').forEach(cb => { cb.checked = false; });
        const hadFocus = document.activeElement === resetButton;
        applyFilters();
        if (hadFocus) focusViewHeading(currentView);
    });
}

// Screen readers hear the result count once the filter input settles
const announceResultCount = debounce(() => {
    const status = document.getElementById('filter-status');
    if (!status) return;
    status.textContent = hasActiveFilter()
        ? `${filteredLetters.length.toLocaleString('de-DE')} von ${allLetters.length.toLocaleString('de-DE')} Briefen entsprechen dem Filter`
        : `Alle ${allLetters.length.toLocaleString('de-DE')} Briefe`;
}, 600);

/**
 * Write the filter inputs into the state manager, read the filtered letters back and update
 * badges, counts, URL and, unless render is false, the active view.
 */
function applyFilters({ render = true } = {}) {
    const languageFilters = getCheckedValues('language');
    const filterUpdates = {};

    if (temporalFilter?.undated) {
        filterUpdates.temporal = { undated: true };
    } else if (temporalFilter) {
        filterUpdates.temporal = { min: temporalFilter.start, max: temporalFilter.end };
    } else {
        filterUpdates.temporal = null;
    }
    if (temporalFilter?.undated && elements.yearRangeText) {
        elements.yearRangeText.textContent = 'Briefe außerhalb der Jahresachse';
    }

    // All boxes checked (or none present) means no language filter, none checked means no letters
    const allLanguagesChecked = languageFilters.length === document.querySelectorAll('input[name="language"]').length;
    filterUpdates.languages = allLanguagesChecked ? null : languageFilters;
    filterUpdates.person = selectedPersonId || null;
    filterUpdates.partner = (selectedPersonId && selectedPartnerId) || null;
    filterUpdates.place = selectedPlaceFilter || null;
    filterUpdates.year = pickedYearFilter;
    filterUpdates.subject = activeSubjectFilter || null;
    filterUpdates.quality = { ...qualityFilter };
    filterUpdates.features = featureFilter.size ? [...featureFilter] : null;

    state.updateFilters(filterUpdates);
    filteredLetters = state.getFilteredLetters();
    allLetters = state.getAllLetters();

    placeAggregation = aggregateLettersByPlace(filteredLetters, dataIndices.places || {});
    state.data.placeAggregation = placeAggregation;

    updateMapPlaces();

    updateFilterCounts();
    updateFeatureCounts();
    updateQualityCounts();
    updateStatCounts();
    updateUrlState();
    renderSelectionSentence();
    announceResultCount();
    updateSelectionLine();

    if (render) renderView(currentView);
    updateViewTitle();
    elements.resetFiltersBtn?.classList.toggle('hidden', !hasActiveFilter());
}

// The filters as the charts of the start view set them. Each goes through the same state as the
// sidebar control of its kind, so both always agree.
function languageSelection() {
    const boxes = [...document.querySelectorAll('input[name="language"]')];
    const checked = boxes.filter(cb => cb.checked);
    return checked.length === boxes.length ? null : checked.map(cb => cb.value);
}

// Letters per language category of the whole dataset, counted once after loading
let languageTotals = null;

/**
 * The shared language key (design.md, rules 2 and 11) in a view: the same marks, order and toggles
 * as on the start view. A mark counts the letters under every filter but the language, so a
 * language filtered out keeps its share and can be chosen again. Without language data the host
 * stays empty, because the bars are then drawn in the data colour alone.
 * @param {HTMLElement|null} host
 * @param {{others?: Array<{label: string, color: string}>}} [options] - colours that are no language
 */
function renderViewLanguageKey(host, { others = [] } = {}) {
    if (!host) return;
    if (!languageTotals) {
        languageTotals = new Map();
        allLetters.forEach(letter => {
            const key = languageCategory(letter.language?.code);
            languageTotals.set(key, (languageTotals.get(key) || 0) + 1);
        });
    }
    if ([...languageTotals.keys()].every(key => key === NO_LANGUAGE)) {
        host.replaceChildren();
        return;
    }
    const beside = state.filters.languages ? state.filterLetters({ ...state.filters, languages: null }) : filteredLetters;
    const counts = new Map();
    beside.forEach(letter => {
        const key = languageCategory(letter.language?.code);
        counts.set(key, (counts.get(key) || 0) + 1);
    });
    renderLanguageKey(host, {
        counts,
        totals: languageTotals,
        chosen: languageSelection(),
        onToggle: toggleLanguage,
        onRest: button => openRailPanel('lang', button),
        // The count stands in the accessible name; the pointer reads it in the native tooltip
        tip: (el, text) => { if (el) el.title = text; },
        others
    });
}

// One language or the rest alone; the same choice again releases it
function toggleLanguage(code) {
    const matches = value => (code === 'other' ? isRestLanguage(value) : value === code);
    const boxes = [...document.querySelectorAll('input[name="language"]')];
    const only = boxes.some(cb => !cb.checked) && boxes.every(cb => cb.checked === matches(cb.value));
    boxes.forEach(cb => { cb.checked = only || matches(cb.value); });
    applyFilters();
}

function toggleFeature(key) {
    if (featureFilter.has(key)) featureFilter.delete(key); else featureFilter.add(key);
    document.querySelectorAll('input[name="feature"]').forEach(cb => { cb.checked = featureFilter.has(cb.value); });
    applyFilters();
}

function setYearRange(start, end) {
    const slider = elements.yearRangeSlider?.noUiSlider;
    if (!slider) return;
    slider.set([start, end]);
    const { min, max } = slider.options.range;
    temporalFilter = start === min && end === max ? null : { start, end };
    applyFilters();
}

/**
 * The period chosen in the time view is the period of the sidebar, so slider, selection sentence,
 * title, drawer and URL name one period. A year picked in the space-time view gives way to it.
 * The slider moves without its set event, which would apply the same filter a second time.
 * @param {number|null} start - first year, or null to release the period
 * @param {number} [end] - last year
 */
function setPeriod(start, end = start) {
    pickedYearFilter = null;
    const slider = elements.yearRangeSlider?.noUiSlider;
    const whole = start == null || (start <= dateRange.min && end >= dateRange.max);
    if (slider) slider.set(whole ? [dateRange.min, dateRange.max] : [start, end], false);
    temporalFilter = whole ? null : { start, end };
    // An unchanged slider fires no update, so the text leaves "Briefe außerhalb der Jahresachse" here
    if (elements.yearRangeText) elements.yearRangeText.textContent = whole ? `${dateRange.min} - ${dateRange.max}` : `${start} - ${end}`;
    applyFilters();
}

// The letters of one year, set through the year slider like a click on a bar of the time view
function showLettersOfYear(year) {
    if (hasActiveFilter()) elements.resetFiltersBtn?.click();
    clearLetterSearch();
    const slider = elements.yearRangeSlider?.noUiSlider;
    if (slider) slider.set([year, year]);
    temporalFilter = { start: year, end: year };
    applyFilters();
    revealLetters();
}

// Undated letters have no place on the year slider, so they get their own temporal filter
function showUndatedLetters() {
    pickedYearFilter = null;
    temporalFilter = { undated: true };
    applyFilters();
    revealLetters();
}

/**
 * The letters of the selection just set, without leaving the view: the drawer opens and takes the
 * focus. In the letter list, which has no drawer, the list itself shows them.
 */
function revealLetters() {
    if (currentView === 'letters') {
        focusViewHeading('letters');
        return;
    }
    setDrawerOpen(true, { focus: true });
}

// A new person is a new centre of the selection, so a partner chosen beside the last one goes
function applyPersonFilter(personId) {
    clearLetterSearch();
    selectedPersonId = personId;
    selectedPartnerId = null;
    applyFilters();
}

function clearPersonFilter() {
    selectedPersonId = null;
    selectedPartnerId = null;
    applyFilters();
}

// The letters exchanged between two persons, from a tie of the network
function showLettersBetween(personId, partnerId) {
    clearLetterSearch();
    selectedPersonId = personId;
    selectedPartnerId = partnerId;
    applyFilters();
    revealLetters();
}

// Goes through the state manager like the other filters, so every view and the reset button see it
function applyPlaceFilter(placeId) {
    clearLetterSearch();
    selectedPlaceFilter = placeId;
    applyFilters();
}

function clearPlaceFilter() {
    selectedPlaceFilter = null;
    applyFilters();
}

// Only these two change the subject filter
function applySubjectFilter(subjectId) {
    activeSubjectFilter = subjectId;
    applyFilters();
}

function clearSubjectFilter() {
    activeSubjectFilter = null;
    applyFilters();
}

function hasActiveFilter() {
    const f = state.filters;
    return Boolean(f.temporal || f.languages || f.person || f.partner || f.year != null || f.place || f.subject || f.features?.length ||
        f.quality?.preciseDates || f.quality?.knownPersons || f.quality?.locatedPlaces);
}

/**
 * The one place of the selection (design.md, rule 1): the line at the lower edge of every view
 * holds the count of its letters, which opens them, the filters as removable marks and the release
 * of all. It stands in the letter list as well, with the same count, which there leads to the list
 * itself instead of opening a drawer over it.
 */
function updateSelectionLine() {
    const inList = currentView === 'letters';
    if (inList) setDrawerOpen(false);
    updateLettersDrawer({ hidden: false, inList });
}

// What removing one mark of the selection sentence releases; each goes through the same inputs as
// the sidebar control of its kind, so slider, checkboxes and sentence always agree
function releaseMark(key) {
    if (key === 'person') {
        // Of two persons the other one stays, so removing one name leaves the other's letters
        if (selectedPartnerId) applyPersonFilter(selectedPartnerId); else clearPersonFilter();
    } else if (key === 'partner') {
        selectedPartnerId = null;
        applyFilters();
    } else if (key === 'place') {
        clearPlaceFilter();
    } else if (key === 'time') {
        temporalFilter = null;
        const slider = elements.yearRangeSlider?.noUiSlider;
        if (slider) slider.set([slider.options.range.min, slider.options.range.max]);
        applyFilters();
    } else if (key === 'year') {
        pickedYearFilter = null;
        applyFilters();
    } else if (key === 'languages') {
        document.querySelectorAll('input[name="language"]').forEach(cb => { cb.checked = true; });
        applyFilters();
    } else if (key === 'subject') {
        clearSubjectFilter();
    } else if (key.startsWith('feature:')) {
        featureFilter.delete(key.slice('feature:'.length));
        document.querySelectorAll('input[name="feature"]').forEach(cb => { cb.checked = featureFilter.has(cb.value); });
        applyFilters();
    } else if (key.startsWith('quality:')) {
        const name = key.slice('quality:'.length);
        qualityFilter[name] = false;
        const box = { preciseDates: elements.filterPreciseDates, knownPersons: elements.filterKnownPersons, locatedPlaces: elements.filterLocatedPlaces }[name];
        if (box) box.checked = false;
        applyFilters();
    }
}

/**
 * The selection as one sentence of removable marks at the top of the sidebar filters, such as
 * „Paris, 1900–1905, Französisch“. It replaces the separate badges of person, place, subject and
 * features, so every filter is named once and in a fixed order. A mark stays while its filter is
 * set, also when the filter leaves no letter, so it can be removed.
 */
function renderSelectionSentence() {
    const sentence = document.getElementById('selection-sentence');
    if (!sentence) return;
    const marks = selectionMarks(state.filters, allLetters);
    sentence.classList.toggle('hidden', marks.length === 0);
    // An unchanged sentence keeps its elements, so the focus on a mark survives a repeated filter
    const key = JSON.stringify(marks);
    if (sentence.dataset.marks === key) return;
    sentence.dataset.marks = key;
    sentence.innerHTML = '<span class="selection-sentence__lead">Gefiltert nach</span> ' + marks.map(mark => `${escapeHtml(mark.joiner)}<span class="selection-mark">${escapeHtml(mark.label)}<button type="button" class="selection-mark__clear" data-mark="${escapeHtml(mark.key)}" aria-label="${escapeHtml(mark.label)} entfernen" title="Entfernen"><i class="fas fa-times" aria-hidden="true"></i></button></span>`).join('');
}

document.getElementById('selection-sentence')?.addEventListener('click', (e) => {
    const button = e.target.closest('.selection-mark__clear');
    if (!button) return;
    const sentence = e.currentTarget;
    const index = [...sentence.querySelectorAll('.selection-mark__clear')].indexOf(button);
    releaseMark(button.dataset.mark);
    // The mark leaves with its filter, so focus goes to the mark now in its place, else the one
    // before it, else the heading of the view, instead of falling back to the document
    const rest = sentence.querySelectorAll('.selection-mark__clear');
    const next = rest[Math.min(index, rest.length - 1)];
    if (next) next.focus(); else focusViewHeading(currentView);
});

// The sidebar figures show the filtered share of the dataset, so an active filter is never silent
function updateStatCounts() {
    if (!corpusTotals) return;
    const shown = hasActiveFilter()
        ? summarizeCorpus(filteredLetters, dataIndices)
        : null;
    const pairs = [
        [elements.totalLettersCount, shown ? shown.total : corpusTotals.letters, corpusTotals.letters],
        [elements.totalSendersCount, shown ? shown.persons.size : corpusTotals.persons, corpusTotals.persons],
        [elements.totalPlacesCount, shown ? shown.places.size : corpusTotals.places, corpusTotals.places]
    ];
    for (const [el, part, total] of pairs) {
        if (!el) continue;
        const { value, of } = formatCountOf(part, total);
        el.textContent = value;
        if (of) {
            const small = document.createElement('span');
            small.className = 'stat-value__of';
            small.textContent = of;
            el.append(small);
        }
    }
}

// Language counts under all other active filters, so each checkbox shows what selecting it would add
function updateFilterCounts() {
    const languageCounts = {};
    state.filterLetters({ ...state.filters, languages: null }).forEach(letter => {
        const code = letter.language?.code || NO_LANGUAGE;
        languageCounts[code] = (languageCounts[code] || 0) + 1;
    });

    document.querySelectorAll('input[name="language"]').forEach(cb => {
        const count = languageCounts[cb.value] || 0;
        const el = document.getElementById(`count-lang-${cb.value}`);
        if (el) el.textContent = `(${count.toLocaleString('de-DE')})`;
        // A language without a letter under the other filters says nothing and leaves the list
        cb.closest('label')?.classList.toggle('hidden', count === 0);
    });

    // The folded group names how many languages it still holds and leaves when it holds none
    const more = document.querySelector('#language-checkboxes .filter-more');
    if (more) {
        const shown = more.querySelectorAll('label:not(.hidden)').length;
        more.classList.toggle('hidden', shown === 0);
        more.querySelector('.filter-more__name').innerHTML = `<span class="lang-swatch" style="background: ${LANGUAGE_COLORS.other}" aria-hidden="true"></span> Übrige Sprachen (${shown})`;
    }
}

function getCheckedValues(name) {
    const checkboxes = document.querySelectorAll(`input[name="${name}"]:checked`);
    return Array.from(checkboxes).map(cb => cb.value);
}

function hideLoading() {
    const loadingOverlay = elements.loadingOverlay;
    if (loadingOverlay) {
        loadingOverlay.classList.add('hidden');
    }
}

// A dataset that cannot be loaded is reported on the page, with the way back to the start page
function showError(message) {
    hideLoading();
    const box = document.getElementById('load-error');
    const text = document.getElementById('load-error-text');
    if (box && text) {
        text.textContent = message;
        box.classList.remove('hidden');
        document.querySelector('.container')?.classList.add('hidden');
        box.querySelector('a')?.focus();
    } else {
        showToast(message, 10000);
    }
}

// Places view resolved coordinates: rebuild the aggregation and redraw the markers
function handlePlacesDataUpdated() {
    placeAggregation = aggregateLettersByPlace(allLetters, dataIndices.places || {});

    detectAvailableViews();
    updateViewButtons();

    if (availableViews.map?.available) updateMapPlaces();
}

// URL state

// Read view and filters from the URL through the state manager, the one parser of the URL
// state, and copy them into the explorer's filter inputs (slider, checkboxes, badges)
function initUrlState() {
    const urlParams = new URLSearchParams(window.location.search);
    state.fromURLParams(urlParams);
    restoreViewVariant(urlParams);

    const view = urlParams.get('view');
    if (view === 'questions') {
        currentView = 'overview';
    } else if (VIEWS.includes(view)) {
        currentView = view;
    }

    const f = state.filters;
    if (f.temporal?.undated) {
        temporalFilter = { undated: true };
    } else if (f.temporal) {
        temporalFilter = { start: f.temporal.min, end: f.temporal.max };
    }
    selectedPersonId = f.person;
    selectedPartnerId = f.partner;
    selectedPlaceFilter = f.place;
    pickedYearFilter = f.year;
    activeSubjectFilter = f.subject;
    initialLanguageFilter = f.languages;
    qualityFilter = { preciseDates: false, knownPersons: false, locatedPlaces: false, ...f.quality };
    featureFilter = new Set(f.features || []);
}

/**
 * Sidebar filters for what the source records about the transmission of a letter (postmark,
 * inferred date or place, several recipients). A feature no letter of the dataset has gets no
 * checkbox, so plain CMIF shows no such group.
 */
function buildFeatureFilter() {
    const group = document.getElementById('feature-filter-group');
    const container = document.getElementById('feature-checkboxes');
    if (!group || !container) return;
    // A quality filter that would keep every letter or none says nothing about this dataset
    const qualityTests = {
        'filter-precise-dates': l => l.datePrecision === 'day',
        'filter-known-persons': l => Boolean(l.sender?.id && l.recipient && letterRecipients(l).every(r => r.id)),
        'filter-located-places': l => Boolean(l.place_sent?.lat && l.place_sent?.lon)
    };
    for (const [id, test] of Object.entries(qualityTests)) {
        const count = allLetters.filter(test).length;
        document.getElementById(id)?.closest('label')?.classList.toggle('hidden', count === 0 || count === allLetters.length);
    }

    const present = LETTER_FEATURES.filter(feature => allLetters.some(feature.test));
    group.classList.toggle('hidden', present.length === 0);
    container.innerHTML = present.map(feature => `
        <label class="filter-checkbox" data-tip="${escapeHtml(feature.label)}">
            <input type="checkbox" name="feature" value="${feature.key}" ${featureFilter.has(feature.key) ? 'checked' : ''}>
            <i class="fas ${FEATURE_ICONS[feature.key] || 'fa-circle'}" aria-hidden="true"></i>
            <span>${escapeHtml(feature.label)}</span>
            <span class="filter-count" id="count-feature-${feature.key}"></span>
        </label>`).join('');
    container.querySelectorAll('input[name="feature"]').forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked) featureFilter.add(cb.value); else featureFilter.delete(cb.value);
            applyFilters();
        });
    });
}

// Counts under all other active filters, like the language counts
function updateFeatureCounts() {
    const boxes = document.querySelectorAll('input[name="feature"]');
    if (boxes.length === 0) return;
    boxes.forEach(cb => {
        const feature = LETTER_FEATURES.find(f => f.key === cb.value);
        const others = (state.filters.features || []).filter(key => key !== cb.value);
        const count = state.filterLetters({ ...state.filters, features: [...others, cb.value] }).length;
        const el = document.getElementById(`count-feature-${feature.key}`);
        if (el) el.textContent = `(${count.toLocaleString('de-DE')})`;
        // The narrow rail shows the sign only; its tooltip names the filter and its count
        const label = cb.closest('label');
        if (label) label.dataset.tip = `${feature.label} (${count.toLocaleString('de-DE')})`;
    });
}

// The signs of the data situation name their count in the tooltip, like the features
const QUALITY_LABELS = { preciseDates: 'Datierung auf den Tag genau', knownPersons: 'Nur identifizierte Personen', locatedPlaces: 'Nur lokalisierte Orte' };
function updateQualityCounts() {
    Object.entries(QUALITY_LABELS).forEach(([key, text]) => {
        const el = document.getElementById(`count-quality-${key}`);
        if (!el || el.closest('label')?.classList.contains('hidden')) return;
        const count = state.filterLetters({ ...state.filters, quality: { ...state.filters.quality, [key]: true } }).length;
        el.textContent = `(${count.toLocaleString('de-DE')})`;
        el.closest('label').dataset.tip = `${text} (${count.toLocaleString('de-DE')})`;
    });
}

// Signs of the transmission features in the rail; the opened rail and the tooltip name them
const FEATURE_ICONS = {
    undated: 'fa-calendar-xmark',
    dateImplausible: 'fa-triangle-exclamation',
    dateInferred: 'fa-calendar-plus',
    dateText: 'fa-font',
    dateBound: 'fa-arrow-right-to-bracket',
    placeInferred: 'fa-location-crosshairs',
    postmark: 'fa-stamp',
    address: 'fa-address-card',
    multiRecipients: 'fa-users',
    records: 'fa-clone',
    recordsDiffer: 'fa-code-compare',
    parallels: 'fa-copy',
    forwarded: 'fa-share'
};

function restoreViewVariant(params) {
    const view = params.get('view');
    if (view === 'comparison') {
        const mode = restoreComparison(params);
        comparisonGroup = mode === 'periods' ? 'time' : mode;
    }
    if (view === 'network') setNetworkVariant(params.get('variant'));
    if (view === 'topics') setTopicVariant(params.get('variant'));
    if (view === 'letters') restoreCalendarDay(params.get('day'), params.get('dayDirection'));
}

function updateUrlState(variantNavigation = false) {
    const urlParams = new URLSearchParams(window.location.search);
    const newParams = state.toURLParams();

    // Keep the parameters that select the dataset, so a reload or shared link still loads it
    for (const key of ['dataset', 'json']) {
        const value = urlParams.get(key);
        if (value) newParams.set(key, value);
    }
    const view = newParams.get('view');
    if (view === 'comparison') writeComparisonParams(newParams);
    if (view === 'network' && networkVariant() !== 'correspondence') newParams.set('variant', networkVariant());
    if (view === 'topics' && topicVariant === 'treemap') newParams.set('variant', topicVariant);
    if (view === 'letters' && calendarDay) {
        newParams.set('day', calendarDay);
        if (calendarDayDirection) newParams.set('dayDirection', calendarDayDirection);
    }
    const sharedQuery = correspSearchShareUrl(datasetSource);
    if (sharedQuery) newParams.set('cs', sharedQuery);

    const newUrl = newParams.toString()
        ? `${window.location.pathname}?${newParams.toString()}`
        : window.location.pathname;

    // A view change is a navigation step with its own history entry, so Back returns to the
    // previous view (decision E1). Filter changes replace the entry: a slider drag would flood it.
    const viewChanged = urlParams.get('view') !== newParams.get('view');
    if (historyReady && (viewChanged || variantNavigation) && !restoringFromHistory) {
        window.history.pushState({}, '', newUrl);
    } else {
        window.history.replaceState({}, '', newUrl);
    }
}

// Back and Forward: an entry with the current filters only switches the view, an entry with other
// filters reloads, because init() reads view and filters from the URL in one place
function handleHistoryNavigation() {
    const params = new URLSearchParams(window.location.search);
    if (!sameFilterParams(params, state.toURLParams())) {
        window.location.reload();
        return;
    }
    const view = params.get('view');
    restoringFromHistory = true;
    try {
        restoreViewVariant(params);
        switchView(VIEWS.includes(view) ? view : 'overview');
    } finally {
        restoringFromHistory = false;
    }
}

// View switching

// The width from which the header hangs menus below the subjects; same breakpoint as style.css
const WIDE_HEADER = window.matchMedia('(min-width: 768px)');

function initViewSwitcher() {
    // Every subject with several representations lists them in a menu under its tab, so they
    // are found at the top of the page from every view
    document.querySelectorAll('.view-group-btn').forEach(btn => {
        const views = VIEW_GROUPS[btn.dataset.group];
        if (views.length < 2) return;
        const group = document.createElement('span');
        group.className = 'view-group';
        btn.replaceWith(group);
        const menu = document.createElement('span');
        menu.className = 'view-group__menu';
        menu.id = `view-group-menu-${btn.dataset.group}`;
        btn.setAttribute('aria-controls', menu.id);
        btn.setAttribute('aria-expanded', 'false');
        views.forEach(view => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'view-menu-item';
            item.dataset.view = view;
            item.textContent = document.querySelector(`.view-btn[data-view="${view}"] .view-btn-text`)?.textContent || view;
            item.addEventListener('click', () => { switchView(view); btn.focus(); });
            menu.append(item);
        });
        group.append(btn, menu);
        // Disclosure: the pointer opens the menu on hover, the keyboard with Enter or Space on the
        // tab, so focus alone opens nothing and the entries are tab stops only while it is open.
        // Below the wide layout the menus are not shown; there the tab only switches the subject.
        let byKeyboard = false;
        const setOpen = (open, keyboard = false) => {
            const shown = open && WIDE_HEADER.matches;
            byKeyboard = shown && keyboard;
            group.classList.toggle('view-group--open', shown);
            btn.setAttribute('aria-expanded', String(shown));
        };
        // A choice closes the menu until the pointer and the focus have left the tab; open, it
        // would cover the representation switch that stands below it in the view header
        group.addEventListener('click', () => {
            group.classList.add('view-group--closed');
            setOpen(false);
        });
        group.addEventListener('pointerenter', (e) => {
            if (e.pointerType === 'mouse' && !byKeyboard && !group.classList.contains('view-group--closed')) setOpen(true);
        });
        // while the focus still rests on the tab the menu stays closed, or it would reopen under the pointer's way to the view
        group.addEventListener('pointerleave', () => {
            if (byKeyboard) return;
            setOpen(false);
            if (!group.contains(document.activeElement)) group.classList.remove('view-group--closed');
        });
        group.addEventListener('focusout', (e) => {
            if (group.contains(e.relatedTarget)) return;
            setOpen(false);
            group.classList.remove('view-group--closed');
        });
        btn.addEventListener('keydown', (e) => {
            if ((e.key !== 'Enter' && e.key !== ' ') || !WIDE_HEADER.matches) return;
            // The key opens or closes the menu instead of switching the subject; its entries
            // include the representation the tab would open
            e.preventDefault();
            group.classList.remove('view-group--closed');
            setOpen(!(byKeyboard && group.classList.contains('view-group--open')), true);
        });
        // Space activates a button on keyup, which would still switch the subject
        btn.addEventListener('keyup', (e) => { if (e.key === ' ' && WIDE_HEADER.matches) e.preventDefault(); });
        group.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' || !group.classList.contains('view-group--open')) return;
            // Closing the menu must not also close the drawer or a dialog behind it
            e.stopPropagation();
            setOpen(false);
            btn.focus();
        });
    });
    document.querySelectorAll('.view-group-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const views = VIEW_GROUPS[btn.dataset.group].filter(view => availableViews[view]?.available);
            const last = lastViewOfGroup[btn.dataset.group];
            if (views.length) switchView(views.includes(last) ? last : views[0]);
        });
    });
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.view !== 'comparison') {
                switchView(btn.dataset.view);
                btn.focus();
                return;
            }
            // Compare what the current subject lists: two persons, two places or two periods
            const from = groupOf(currentView);
            comparisonGroup = from in COMPARISON_MODE ? from : 'persons';
            switchView('comparison');
            document.querySelector(`.comparison-mode-btn[data-mode="${COMPARISON_MODE[comparisonGroup]}"]`)?.click();
            btn.focus();
        });
        // The tooltip shows the description only to mouse users; a hidden text gives it to screen readers
        if (btn.dataset.tooltipDesc) {
            const desc = document.createElement('span');
            desc.id = `view-desc-${btn.dataset.view}`;
            desc.className = 'visually-hidden';
            desc.textContent = btn.dataset.tooltipDesc;
            btn.append(desc);
            btn.setAttribute('aria-describedby', desc.id);
        }
    });
    // Links inside view texts, such as the place list named on the map
    document.querySelectorAll('[data-switch-view]').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.switchView));
    });
}

// Render a view from the current filtered letters
function renderView(view) {
    switch (view) {
        case 'overview': renderOverview(); break;
        case 'persons': renderPersonsList(); break;
        case 'letters': renderLettersList(); break;
        case 'timeline': renderTimelineView({ entry: timeEntry }); timeEntry = null; break;
        case 'topics': renderTopicsListView(); break;
        case 'places': renderPlacesListView(); break;
        case 'network': renderNetworkView(); break;
        case 'mentions-flow': renderMentionsFlowView(); break;
        case 'comparison': renderComparisonView(); break;
        case 'map': resizeMap(); break;
        case 'spacetime': renderSpacetime(); break;
    }
}

// The representation an older link of the time view asked for, read once by its next render
let timeEntry = null;

function switchView(view) {
    // The former questions view is part of the overview
    if (view === 'questions') view = 'overview';
    // Days and chronicle are states of the time view: whole period in bins, or the single letters
    if (view === 'activity' || view === 'chronik') {
        timeEntry = view;
        view = 'timeline';
    }

    currentView = view;
    state.ui.currentView = view;
    updateUrlState();

    document.querySelectorAll('.view-btn').forEach(btn => {
        const isActive = btn.dataset.view === view;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
        // On narrow screens the switcher scrolls horizontally; keep the active view in sight
        const switcher = btn.parentElement;
        if (isActive && switcher && switcher.scrollWidth > switcher.clientWidth) {
            btn.scrollIntoView({ inline: 'nearest', block: 'nearest' });
        }
    });

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === `${view}-view`);
    });
    lastViewOfGroup[groupOf(view)] = view;
    syncViewVariants();

    if (document.querySelector('.sidebar')) {
        syncRail(view);
        setSidebarOpen(false);
    }

    renderView(view);
    updateViewTitle();
    // The drawer keeps its state across views; in the letter list only the filters stay
    updateSelectionLine();
}

// The letter list under one transmission feature, alone or added to the features already set
function showLettersWithFeature(key, { keepOthers = false } = {}) {
    clearLetterSearch();
    if (!keepOthers) featureFilter.clear();
    featureFilter.add(key);
    document.querySelectorAll('input[name="feature"]').forEach(cb => { cb.checked = featureFilter.has(cb.value); });
    applyFilters();
    revealLetters();
}

// The letters of one person, from a list entry or a dialog
function showLettersOfPerson(personId) {
    applyPersonFilter(personId);
    revealLetters();
}

// Export

function initExport() {
    const exportBtn = elements.exportBtn;
    const modal = elements.exportModal;
    const exportOptions = modal?.querySelectorAll('.export-option');

    if (!exportBtn || !modal) return;

    exportBtn.addEventListener('click', () => {
        // An empty selection offers no download, which would be a file without letters
        const empty = filteredLetters.length === 0;
        const info = elements.getById('export-info');
        if (info) {
            info.textContent = empty
                ? 'Der aktuelle Filter enthält keine Briefe. Ändern oder entfernen Sie Filter, um zu exportieren.'
                // The sentence names the active filters in words, as in the views without sidebar
                : `${filterSentence() || `Alle ${filteredLetters.length.toLocaleString('de-DE')} Briefe.`} Exportiert wird genau diese Auswahl, mit allen Angaben der Quelle zu Datierung, Empfängern, Signatur, Poststempel und Anschrift.`;
        }
        exportOptions?.forEach(option => { option.disabled = empty; });
        document.getElementById('dashboard-tools')?.hidePopover();
        openModal(modal);
    });

    exportOptions?.forEach(option => {
        option.addEventListener('click', () => {
            if (filteredLetters.length === 0) return;
            if (option.dataset.format === 'csv') {
                downloadFile(lettersToCsv(filteredLetters), 'korrespondenz.csv', 'text/csv;charset=utf-8');
            } else {
                downloadFile(datasetToJson(filteredLetters, { meta: state.getMeta(), source: datasetSource, indices: dataIndices }), 'korrespondenz.json', 'application/json');
            }
            closeModal(modal);
        });
    });
}

enableModalKeyboard();

// The rail of the sidebar (design.md, rule 3). Its width is kept per browser; holding, period and
// languages open as panels beside it, one at a time, and close on Escape, outside or a second press.
const RAIL_KEY = 'correspexplorer-rail-open';
const RAIL_PANELS = { info: 'rail-info', time: 'rail-time', lang: 'rail-lang' };

function setRailOpen(open) {
    document.querySelector('.sidebar')?.classList.toggle('sidebar--open', open);
    const toggle = document.getElementById('rail-toggle');
    if (toggle) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.dataset.tip = open ? 'Beschriftungen ausblenden' : 'Beschriftungen zeigen';
        toggle.setAttribute('aria-label', toggle.dataset.tip);
        toggle.querySelector('i')?.classList.replace(open ? 'fa-angles-right' : 'fa-angles-left', open ? 'fa-angles-left' : 'fa-angles-right');
    }
    try { localStorage.setItem(RAIL_KEY, open ? '1' : '0'); } catch { /* the width is a convenience */ }
}

/**
 * Open one panel of the rail beside the element that asked for it, or close it when it is open
 * @param {'info'|'time'|'lang'} name
 * @param {HTMLElement} [anchor] - the sign of the rail, or the rest mark of a language key
 */
function openRailPanel(name, anchor) {
    const panel = document.getElementById(RAIL_PANELS[name]);
    if (!panel) return;
    const opening = panel.classList.contains('hidden');
    closeRailPanels();
    if (!opening) return;
    panel.classList.remove('hidden');
    const button = document.querySelector(`[aria-controls="${RAIL_PANELS[name]}"]`);
    button?.setAttribute('aria-expanded', 'true');
    // Beside the rail at the height of its sign, or below a mark in a figure, inside the window;
    // on a phone the panel stands in the off-canvas sidebar itself
    const from = (anchor || button)?.getBoundingClientRect();
    const fromFigure = Boolean(anchor && !anchor.closest('.sidebar'));
    const floating = fromFigure || window.matchMedia('(min-width: 768px)').matches;
    // A floating panel leaves the sidebar, whose stacking and scrolling would cover and clip it
    if (floating) document.body.append(panel); else if (!panel.closest('.sidebar')) button?.after(panel);
    if (from && floating) {
        const rail = document.querySelector('.sidebar').getBoundingClientRect();
        const left = fromFigure ? from.left : rail.right + 6;
        const top = fromFigure ? from.bottom + 6 : from.top;
        panel.style.left = `${Math.max(8, Math.min(left, window.innerWidth - panel.offsetWidth - 8))}px`;
        panel.style.top = `${Math.max(8, Math.min(top, window.innerHeight - panel.offsetHeight - 8))}px`;
    } else {
        panel.style.left = '';
        panel.style.top = '';
    }
    panel.dataset.opener = anchor && !anchor.closest('.sidebar') ? 'figure' : 'rail';
    railOpener = anchor || button;
    panel.querySelector('input, button, a, [tabindex="0"]')?.focus();
}

let railOpener = null;

function closeRailPanels({ focus = false } = {}) {
    let closed = false;
    Object.values(RAIL_PANELS).forEach(id => {
        const panel = document.getElementById(id);
        if (!panel || panel.classList.contains('hidden')) return;
        panel.classList.add('hidden');
        closed = true;
        document.querySelector(`[aria-controls="${id}"]`)?.setAttribute('aria-expanded', 'false');
    });
    if (closed && focus && railOpener?.isConnected) railOpener.focus();
    return closed;
}

function initRail() {
    let open = false;
    try { open = localStorage.getItem(RAIL_KEY) === '1'; } catch { /* closed by default */ }
    setRailOpen(open);
    document.getElementById('rail-toggle')?.addEventListener('click', () => {
        setRailOpen(!document.querySelector('.sidebar')?.classList.contains('sidebar--open'));
    });
    [['rail-info-btn', 'info'], ['rail-time-btn', 'time'], ['rail-lang-btn', 'lang']].forEach(([id, name]) => {
        document.getElementById(id)?.addEventListener('click', e => openRailPanel(name, e.currentTarget));
    });
    // The facts of the holding stand behind the info sign in every view
    const meta = document.querySelector('.workspace__meta');
    if (meta) document.getElementById('rail-info')?.append(meta);
    document.getElementById('rail-lang-btn')?.classList.toggle('hidden', !document.querySelector('input[name="language"]'));
    document.addEventListener('pointerdown', e => {
        if (e.target.closest('.rail__panel, [aria-controls^="rail-"], .language-key__mark[data-key="other"]')) return;
        closeRailPanels();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !e.defaultPrevented && closeRailPanels({ focus: true })) e.preventDefault();
    });
    // The name of a sign while the rail is closed: the sidebar scrolls and clips, so the tooltip
    // stands outside it, for the pointer and for the focus
    const tip = document.createElement('div');
    tip.className = 'rail-tip hidden';
    tip.setAttribute('aria-hidden', 'true');
    document.body.append(tip);
    const sidebar = document.querySelector('.sidebar');
    const show = e => {
        const target = e.target.closest?.('[data-tip]');
        if (!target || !sidebar?.contains(target) || sidebar.classList.contains('sidebar--open') || !window.matchMedia('(min-width: 768px)').matches) {
            tip.classList.add('hidden');
            return;
        }
        tip.textContent = target.dataset.tip;
        tip.classList.remove('hidden');
        const r = target.getBoundingClientRect();
        tip.style.left = `${r.right + 8}px`;
        tip.style.top = `${r.top + r.height / 2 - tip.offsetHeight / 2}px`;
    };
    const hide = () => tip.classList.add('hidden');
    sidebar?.addEventListener('pointerover', show);
    sidebar?.addEventListener('focusin', show);
    sidebar?.addEventListener('pointerleave', hide);
    sidebar?.addEventListener('focusout', hide);
    sidebar?.addEventListener('scroll', hide);
}

/**
 * What the rail offers in a view: where a figure carries the period (its brush) or the languages
 * (its key), the rail does not repeat them
 */
function syncRail(view) {
    closeRailPanels();
    document.getElementById('rail-time-btn')?.classList.toggle('hidden', view === 'overview' || !elements.yearRangeSlider?.noUiSlider);
    const hasLanguages = Boolean(document.querySelector('input[name="language"]'));
    document.getElementById('rail-lang-btn')?.classList.toggle('hidden', !hasLanguages || view === 'overview');
}

// Narrow screens: the sidebar with dataset summary and filters is off-canvas and opened by this toggle
function setSidebarOpen(open) {
    document.querySelector('.sidebar')?.classList.toggle('open', open);
    const toggle = document.getElementById('sidebar-toggle');
    if (toggle) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Filter ausblenden' : 'Filter anzeigen');
    }
}

document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
    setSidebarOpen(!document.querySelector('.sidebar')?.classList.contains('open'));
});

// Escape closes the open off-canvas sidebar and returns focus to its toggle. Dialogs and the
// comboboxes handle Escape first and mark it with preventDefault or stop it.
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (!document.querySelector('.sidebar')?.classList.contains('open')) return;
    setSidebarOpen(false);
    document.getElementById('sidebar-toggle')?.focus();
});

// role="button" elements get native button keyboard behaviour: Enter and Space trigger their click handler
document.addEventListener('keydown', (e) => {
    const el = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute?.('role') === 'button' && el.tagName !== 'BUTTON') {
        e.preventDefault();
        el.click();
    }
});

// Start application
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
