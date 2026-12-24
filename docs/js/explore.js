// Explorer page: loads a dataset (?json= path or the upload in sessionStorage), keeps the filter
// inputs and the URL state, switches between the views and wires the view modules.

import { NO_LANGUAGE, LETTER_FEATURES, LANGUAGE_COLORS, isRestLanguage, computeLanguageColors, registerLanguageLabels, languageLabel } from './constants.js';
import { readDataset, saveDataset } from './session-dataset.js';
import { initBasket, datasetKey, loadBasketFromUrl } from './basket.js';
import { debounce, escapeHtml, isAllowedJsonPath, sameFilterParams, datedYearRange, enableModalKeyboard, openModal, closeModal, showToast, downloadFile, letterSenders, letterRecipients, placeCoordinates } from './utils.js';
import { datasetQuality, summarizeCorpus } from './research-paths.js';
import { datasetToJson, lettersToCsv } from './export.js';
import { initKnowledgePath } from './knowledge-path.js';
import { datasetImportNotices, loadUrlDataset } from './cmif-parser.js';
import { isCorrespSearchUrl, correspSearchShareUrl } from './correspsearch-api.js';
import { state } from './state-manager.js';
import { mountFilterSidebar, readFilterYears } from './filter-sidebar.js';
import { elements, initDOMCache } from './dom-cache.js';
import { resolveAddress } from './view-address.js';
import { findEgo } from './network-model.js';
import { filterSentence, focusViewHeading, selectionMarks } from './views/view-support.js';
import { initLettersDrawer, openLetterEvidence, updateLettersDrawer, setDrawerOpen, shownEvidence } from './views/letters-drawer.js';
import { initOverviewView, renderOverview, renderDatasetFacts } from './views/overview-view.js';
import { countOf, renderLanguageKey, languageCategory } from './selection-ui.js';
import { initMapView, updateMapPlaces, resizeMap, fitMapPlaces, aggregateLettersByPlace } from './views/map-view.js';
import { initPlaceYearsView, renderPlaceYears, placeYearsCount } from './views/place-years-view.js';
import { PLACE_ROLES, letterPlaces, lettersOffMap } from './place-model.js';
import { initPersonsView, renderPersonsList, mentionedCount, personSort, restorePersonSort } from './views/persons-view.js';
import { letterEvidenceSource } from './letter-evidence.js';
import { initLettersView, renderLettersList, showLetterDetail, clearLetterSearch, restoreLetterSearch, letterSearch, searchedLetters, openLetterId, restoreCalendarDay, calendarDay, calendarDayDirection, letterDisplay, restoreLetterDisplay, rowCentre, showInList } from './views/letters-view.js';
import { initTimelineView, renderTimeline as renderTimelineView } from './views/timeline-view.js';
import { initViewMenu } from './view-menu.js';
import { initComparisonView, takePersonFromFilter, getComparisonCentre, setComparisonMode, setComparisonPersons, restoreComparison, writeComparisonParams, renderComparison as renderComparisonView } from './views/comparison-view.js';
import { initNetworkView as initNetworkViewModule, renderNetwork as renderNetworkView, networkVariant, setNetworkVariant } from './views/network-view.js';
import { initTopicsView, renderTopicsList as renderTopicsListView, topicCounts, topicVariant, setTopicVariant } from './views/topics-view.js';
import { initPlacesView, renderPlacesList as renderPlacesListView, placeDetail, setPlaceDetail, restorePlaceDetail, focusPlaceDetail } from './views/places-view.js';

// The state manager owns all filters. These references are the data shown by the views.
let allLetters = [];
let filteredLetters = [];
let placeAggregation = {};
// Places of the whole dataset per role: all known ones, and those the map can draw
let placeTotals = { sent: { known: 0, located: 0 }, received: { known: 0, located: 0 } };
let dataIndices = {};
let dateRange = { min: 1800, max: 2000 };
// Letters, persons and places of the whole dataset, set once in updateUI
let corpusSummary = null;
let corpusQuality = null;
// History entries start after the first render; Back then leaves the explorer as before
let historyReady = false;
// sourceInfo of the loaded dataset; a correspSearch query goes into shared links as cs=
let datasetSource = null;
let restoringFromHistory = false;
let currentView = 'overview';
// The figures need the width, so the filters are a menu
const filterSidebar = mountFilterSidebar(document.getElementById('sidebar-toggle'), () => showMenuPart('filters'));

// The menu shows the filters, or from the name of the holding only where its letters come from
function showMenuPart(part) {
    document.getElementById('explore-sidebar').dataset.part = part;
    document.getElementById('explore-filter-heading').textContent = part === 'holding' ? 'Bestand und Datenlage' : 'Filter';
}

// The two year fields stand once: at the handles of the time figure in the overview, in the filter
// menu elsewhere and on a phone, where they would cover the axis
const roomAtHandles = matchMedia('(min-width: 768px)');
roomAtHandles.addEventListener('change', placeYearFields);

function placeYearFields() {
    const fields = document.getElementById('classic-year-filter');
    const figure = document.getElementById('dash-period');
    if (currentView === 'overview' && roomAtHandles.matches && !document.getElementById('dash-years-box').classList.contains('hidden')) figure.append(fields);
    else document.querySelector('.filter-sidebar__fields').prepend(fields);
}

// Whether any letter of the holding records mentioned persons; nothing on mentions stands elsewhere
let hasMentions = false;

// Available views tracking
let availableViews = {};

// The header offers the subjects of a correspondence; each groups the views that show it
const VIEW_GROUPS = {
    overview: ['overview'],
    letters: ['letters'],
    persons: ['persons', 'network'],
    places: ['map', 'place-years', 'places'],
    time: ['timeline', 'activity'],
    topics: ['topics']
};
// The comparison is an action on persons, places or periods and stays with the subject it was
// opened from; the subject decides what is compared
const COMPARISON_MODE = { persons: 'persons', places: 'places', time: 'periods' };
let comparisonGroup = 'persons';
const groupOf = view => (view === 'comparison'
    ? comparisonGroup
    : Object.keys(VIEW_GROUPS).find(group => VIEW_GROUPS[group].includes(view)));

// Detect which views are available based on data
function detectAvailableViews() {
    const hasCoordinates = Object.values(placeTotals).some(total => total.located > 0);
    const hasPersons = Object.keys(dataIndices.persons || {}).length > 0;
    const hasLetters = allLetters.length > 0;
    const hasYears = allLetters.some(l => l.year !== null && l.year !== undefined);
    const hasSubjects = allLetters.some(l => l.mentions?.subjects?.length > 0);
    const hasPlaces = Object.keys(dataIndices.places || {}).length > 0 || placeTotals.received.known > 0;
    const years = datedYearRange(allLetters);

    availableViews = {
        overview: {
            available: true
        },
        map: {
            available: hasCoordinates
        },
        'place-years': {
            // In a holding of one year every row would be a single mark, which the place list says better
            available: Object.values(placeTotals).some(total => total.known > 0) && Boolean(years && years.min < years.max)
        },
        persons: {
            available: hasPersons
        },
        letters: {
            available: hasLetters
        },
        timeline: {
            available: hasYears
        },
        topics: {
            available: hasSubjects
        },
        places: {
            available: hasPlaces
        },
        network: {
            available: hasPersons && hasLetters
        },
        activity: {
            available: hasYears
        },
        comparison: {
            available: hasPersons || hasPlaces
        }
    };

    return availableViews;
}

// The header names only what the dataset can fill
function updateViewNavigation() {
    document.querySelectorAll('.view-groups .view-menu__item').forEach(item => {
        item.classList.toggle('hidden', !availableViews[item.dataset.view]?.available);
    });
    document.querySelectorAll('.view-group-btn').forEach(btn => {
        btn.classList.toggle('hidden', !VIEW_GROUPS[btn.dataset.group].some(view => availableViews[view]?.available));
    });
    syncViewNavigation();
}

const listedPersons = () => (hasMentions ? 'Absender, Empfänger und erwähnte Personen' : 'Absender und Empfänger');

// The header says which subject is open and, where a subject has several views, which one of them
function syncViewNavigation() {
    // With a person chosen the list leads to that person's profile and says so
    const list = document.querySelector('.view-menu__item[data-view="persons"]');
    list.textContent = state.filters.person ? 'Profil' : 'Liste';
    list.title = state.filters.person ? 'Profil der gewählten Person' : listedPersons();

    const group = groupOf(currentView);
    document.querySelectorAll('.view-group-btn').forEach(btn => {
        const active = btn.dataset.group === group;
        const menu = document.getElementById(btn.getAttribute('popovertarget'));
        btn.setAttribute('aria-current', active ? (menu ? 'true' : 'page') : 'false');
        if (!menu) return;
        let open = '';
        menu.querySelectorAll('.view-menu__item').forEach(item => {
            const shown = active && item.dataset.view === currentView;
            item.setAttribute('aria-current', shown ? 'page' : 'false');
            if (shown) open = item.textContent;
        });
        btn.querySelector('.view-group-btn__view').textContent = open;
    });
    // Tabs, bookmarks and the history name the view they lead to
    const subject = document.querySelector(`.view-group-btn[data-group="${group}"]`);
    const open = subject?.querySelector('.view-group-btn__view')?.textContent;
    document.title = [subject && subject.firstChild.textContent.trim() + (open ? `: ${open}` : ''),
        elements.datasetTitle?.textContent.trim(), 'CorrespExplorer'].filter(Boolean).join(' | ');
}

// The header line of a view says what it currently shows; the subject itself stands in the header
function updateViewTitle() {
    syncViewNavigation();
    const title = document.querySelector(`#${currentView}-view .view-header__title`);
    if (!title || !corpusSummary || currentView === 'comparison') return;
    const group = groupOf(currentView);
    const selectedCorpus = () => hasActiveFilter() ? summarizeCorpus(filteredLetters, dataIndices) : corpusSummary;
    if (currentView === 'map') {
        // The map draws the places that have coordinates; the same count form as every title (rule 7)
        title.textContent = `${countPlaceTitle(Object.keys(placeAggregation).length, 'located')} auf der Karte`;
        updateMapMissing();
    } else if (currentView === 'place-years') {
        title.textContent = `${countPlaceTitle(placeYearsCount() ?? 0, 'known')} nach Jahren`;
    } else if (currentView === 'network') {
        // Not visible: the bar of the figure names what it shows
        title.textContent = 'Netzwerk der Personen';
    } else if (currentView === 'persons' && state.filters.person) {
        // The profile of a chosen person carries the name; its letters are counted at the lower edge
        title.textContent = state.getOnlyMentioned().get(state.filters.person)?.person.name
            || rowCentre()?.name || state.filters.person;
    } else if (group === 'persons') {
        const mentioned = mentionedCount();
        title.textContent = countOf(selectedCorpus().persons.size, corpusSummary.persons.size, 'Personen')
            + (mentioned ? ` mit Briefen, ${mentioned.toLocaleString('de-DE')} ${hasActiveFilter() ? 'in dieser Auswahl ' : ''}nur erwähnt` : '');
    } else if (group === 'places') {
        const shown = hasActiveFilter() ? countPlaces(filteredLetters).known : placeTotals[state.ui.placeRole].known;
        title.textContent = countPlaceTitle(shown, 'known');
    } else if (group === 'time') {
        // Count and period of the selection stand once, in the line at the lower edge (rule 1)
        title.textContent = 'Briefe je Jahr';
    } else if (group === 'topics') {
        // The topics figure keeps the subjects beside a chosen one, so it counts them itself
        const topics = topicCounts();
        title.textContent = topics
            ? countOf(topics.shown, topics.total, 'Themen')
            : countOf(selectedCorpus().subjects.size, corpusSummary.subjects.size, 'Themen');
    } else if (group === 'overview') {
        // Not visible: the header carries the name of the dataset, the page starts with its figures
        title.textContent = elements.getById('dataset-title')?.textContent?.trim() || 'Datensatz';
    }
}

const roleWords = () => PLACE_ROLES[state.ui.placeRole];

/** @param {number} shown @param {'known'|'located'} kind - what the total of the title counts */
function countPlaceTitle(shown, kind) {
    const total = placeTotals[state.ui.placeRole][kind];
    const { one, many, dative } = roleWords();
    return countOf(shown, total, total === 1 ? one : many, dative);
}

function countPlaces(letters, role = state.ui.placeRole) {
    const places = new Map();
    for (const letter of letters) {
        for (const [key, place] of letterPlaces(letter, role)) {
            places.set(key, places.get(key) || Boolean(placeCoordinates(place, dataIndices.places)));
        }
    }
    return { known: places.size, located: [...places.values()].filter(Boolean).length };
}

function countAllPlaces() {
    for (const role of Object.keys(PLACE_ROLES)) placeTotals[role] = countPlaces(allLetters, role);
}

// How many letters the map leaves out and why; the number opens them
function updateMapMissing() {
    const button = document.getElementById('map-missing');
    const { withoutPlace, withoutCoordinates } = lettersOffMap(filteredLetters, dataIndices.places || {}, state.ui.placeRole);
    const missing = withoutPlace.length + withoutCoordinates.length;
    const reasons = [
        withoutPlace.length ? `${withoutPlace.length.toLocaleString('de-DE')} ohne bekannten ${roleWords().one}` : '',
        withoutCoordinates.length ? `${withoutCoordinates.length.toLocaleString('de-DE')} an Orten ohne Koordinaten` : ''
    ].filter(Boolean);
    // With one reason alone its number is the number of all
    button.textContent = `${missing === 1 ? '1 Brief fehlt' : `${missing.toLocaleString('de-DE')} Briefe fehlen`}${reasons.length > 1 ? `: ${reasons.join(', ')}` : `, ${reasons.join('').replace(/^\S+ /, '')}`}`;
    button.classList.toggle('hidden', missing === 0);
    button.onclick = () => openLetterEvidence('Briefe, die auf der Karte fehlen', filteredLetters.filter(letter => withoutPlace.includes(letter) || withoutCoordinates.includes(letter)));
}

/**
 * Whether the views of places show where letters were sent from or where they were received. The
 * choice stands in the address of these views and holds across them.
 */
function setPlaceRole(role) {
    // A holding that names receiving places alone opens on them
    const next = placeTotals.received.known > 0 && (role === 'received' || placeTotals.sent.known === 0) ? 'received' : 'sent';
    const changed = next !== state.ui.placeRole;
    state.ui.placeRole = next;
    document.querySelectorAll('[data-place-role]').forEach(group => {
        group.classList.toggle('hidden', placeTotals.received.known === 0);
        group.querySelectorAll('[data-role]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.role === next)));
    });
    if (!changed) return;
    placeAggregation = aggregateLettersByPlace(filteredLetters, dataIndices.places || {}, next);
    state.data.placeAggregation = placeAggregation;
    updateMapPlaces();
    fitMapPlaces();
}

document.querySelectorAll('[data-place-role]').forEach(group => group.addEventListener('click', event => {
    const { role } = event.target.closest('[data-role]')?.dataset || {};
    if (!role || role === state.ui.placeRole) return;
    setPlaceRole(role);
    // The figure stands still while a choice in it is open, so a new role is a step of its own
    updateUrlState(true);
    renderView(currentView);
    updateViewTitle();
}));

// Initialize application
async function init() {
    initDOMCache();

    // upload.js reads the file list and opens the holding from this tab
    if (new URLSearchParams(window.location.search).has('files')) {
        hideLoading();
        return;
    }

    try {
        const data = await loadData();

        if (!data) {
            // Nothing opened in this tab and no ?json= path: the bundled archive opens instead.
            // Only an address with view or filter state is a shared link whose data lay in another
            // tab; upload.js says so over the archive. The retired tutorial (demo=true) never named any.
            const params = new URLSearchParams(window.location.search);
            const missing = window.location.search.length > 1 && !params.has('demo');
            window.location.replace(`explore.html?json=data/hsa-letters.json&view=overview${missing ? '&notice=dataset-missing' : ''}`);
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
        // The two editions belong to the bundled holdings, not to a file of one's own
        // Without languages in the holding the map has neither their colours nor a choice of colour
        const hasLanguages = allLetters.some(letter => letter.language?.code);
        for (const id of ['map-legend-language', 'map-color-toggle']) document.getElementById(id)?.classList.toggle('hidden', !hasLanguages);
        document.getElementById('place-years-editions')?.classList.toggle('hidden', datasetSource?.type !== 'preprocessed');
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

        countAllPlaces();
        placeAggregation = aggregateLettersByPlace(allLetters, dataIndices.places || {});

        // Update state with placeAggregation
        state.data.placeAggregation = placeAggregation;

        hasMentions = allLetters.some(letter => letter.mentions?.persons?.length);

        // Detect available views based on data
        detectAvailableViews();

        // Read URL state before UI init
        const address = openAddress(routeParams());
        currentView = address.params.get('view');

        updateUI(data);

        // Update view buttons based on data availability
        updateViewNavigation();

        const meta = document.querySelector('.workspace__meta');
        if (meta) document.getElementById('rail-info').append(meta);
        initFilters(Boolean(yearRange && yearRange.min < yearRange.max));
        filterSidebar.revealToggle();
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
                person: state.filters.person,
                place: state.filters.place,
                subject: state.filters.subject,
                features: state.filters.features || [],
                languages: state.filters.languages,
                years: state.filters.year != null ? [state.filters.year, state.filters.year]
                    : state.filters.temporal && !state.filters.temporal.undated
                    ? [state.filters.temporal.min, state.filters.temporal.max] : null,
                active: hasActiveFilter()
            }),
            togglePerson: key => (state.filters.person === key ? clearPersonFilter() : applyPersonFilter(key)),
            togglePlace: key => (state.filters.place === key ? clearPlaceFilter() : applyPlaceFilter(key)),
            toggleSubject: key => (state.filters.subject === key ? clearSubjectFilter() : applySubjectFilter(key)),
            toggleLanguage,
            toggleFeature,
            setYearRange: setPeriod,
            releaseYears: () => setPeriod(null),
            isViewAvailable: view => Boolean(availableViews[view]?.available),
            openLanguageList: anchor => openLanguageFilters(anchor)
        });
        renderDatasetFacts();
        initMapView({
            getPlaceAggregation: () => placeAggregation,
            getRole: () => state.ui.placeRole,
            getAllLetters: () => allLetters,
            applyPlaceFilter: key => applyPlaceFilter(key, state.ui.placeRole),
            applyPersonFilter,
            revealLetters,
            renderLanguageKey: renderViewLanguageKey
        });
        initPlaceYearsView({
            getRole: () => state.ui.placeRole,
            choosePlace: (key, year) => {
                clearLetterSearch();
                applyFilters({ [PLACE_ROLES[state.ui.placeRole].filter]: key, ...(year === undefined ? {} : { year }) });
                revealLetters();
            },
            releasePlace: withYear => applyFilters({ [PLACE_ROLES[state.ui.placeRole].filter]: null, ...(withYear ? { year: null } : {}) }),
            openPlace: key => {
                // Another chosen place would leave the opened one without letters
                const { filter } = PLACE_ROLES[state.ui.placeRole];
                if (state.filters[filter] && state.filters[filter] !== key) {
                    state.updateFilters({ [filter]: null, year: null });
                    renderFilters({ render: false, writeUrl: false });
                }
                setPlaceDetail(key);
                switchView('places');
                focusPlaceDetail();
            }
        });
        document.getElementById('persons-description').textContent =
            `${listedPersons()}, ein Klick auf einen Namen öffnet diese Person auf der Zeitachse`;
        initPersonsView({
            hasMentions: () => hasMentions,
            onSortChange: () => updateUrlState(),
            getComparisonCentre,
            comparePersons: (a, b, c = null) => {
                comparisonGroup = 'persons';
                setComparisonPersons(a, b, c);
                switchView('comparison');
                focusViewHeading('comparison');
            },
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            getDataIndices: () => dataIndices,
            hasActiveFilter,
            showLettersOfPerson,
            openPerson: key => {
                applyPersonFilter(key);
                focusViewHeading('persons');
            },
            mentionSelection,
            clearPerson: () => {
                clearPersonFilter();
                focusViewHeading('persons');
            },
            renderLanguageKey: renderViewLanguageKey
        });
        initLettersView({
            onCalendarDayChange: updateUrlState,
            onAddressChange: () => updateUrlState(),
            onDisplayChange: () => updateUrlState(true),
            renderChronicle: letters => renderHistoricalTime('chronik', letters),
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            getLetterEvidenceContext: letter => letterEvidenceSource(state.getMeta(), datasetSource, letter.file),
            hasActiveFilter,
            showExchange,
            mentionSelection,
            openPerson: key => {
                // One step: the entry left behind keeps its search and open letter for Back
                clearLetterSearch();
                state.updateFilters({ person: key, partner: null });
                renderFilters({ render: false, writeUrl: false });
                switchView('persons');
                focusViewHeading('persons');
            },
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
            toggleSubject: key => (state.filters.subject === key ? clearSubjectFilter() : applySubjectFilter(key)),
            togglePerson: key => (state.filters.person === key ? clearPersonFilter() : applyPersonFilter(key)),
            togglePlace: key => (state.filters.place === key ? clearPlaceFilter() : applyPlaceFilter(key))
        });
        initPlacesView({
            getFilteredLetters: () => filteredLetters,
            getAllLetters: () => allLetters,
            getDataIndices: () => dataIndices,
            getRole: () => state.ui.placeRole,
            onDetailChange: updateUrlState,
            openPlaceLetters: (place, inferred = false) => {
                // Commit the new filters with the destination so Back keeps the place list intact.
                clearLetterSearch();
                const updates = { [PLACE_ROLES[state.ui.placeRole].filter]: place };
                if (inferred) updates.features = [...new Set([...(state.filters.features || []), 'placeInferred'])];
                state.updateFilters(updates);
                renderFilters({ render: false, writeUrl: false });
                switchView('letters');
                focusViewHeading('letters');
            },
            onDataUpdated: coordinates => {
                handlePlacesDataUpdated(coordinates);
                // Only a dataset restored from this tab has an upload timestamp.
                if (data.loadedAt && datasetSource?.type !== 'preprocessed') {
                    saveDataset(data).catch(error => console.warn('Coordinates not saved in this tab', error));
                }
            }
        });
        initNetworkViewModule({
            variantHref: variant => {
                if (datasetSource?.type !== 'preprocessed') return null;
                const params = paramsForView('network', new URLSearchParams(location.search));
                if (variant === 'correspondence') params.delete('variant');
                else params.set('variant', variant);
                return '?' + params;
            },
            onVariantChange: updateUrlState,
            getFilteredLetters: () => state.getFilteredLetters(),
            getAllLetters: () => allLetters,
            applyPersonFilter,
            applySubjectFilter,
            showLettersBetween,
            revealLetters,
            renderLanguageKey: renderViewLanguageKey
        });
        initComparisonView({
            onVariantChange: step => {
                showViewNotice('');
                updateUrlState(step);
            },
            getFilteredLetters: () => state.getFilteredLetters(),
            getIndices: () => dataIndices,
            applyPersonFilter,
            applyPlaceFilter,
            setPeriod,
            switchView,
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
                // The letter list closes the drawer on every filter step; only a change is worth an address
                if (state.ui.drawerOpen === open) return;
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
            // The basket analyses the letters sent from its places, so receiving places give their letters
            getCurrentView: () => (VIEW_GROUPS.places.includes(currentView) && state.ui.placeRole === 'received' ? 'letters' : currentView),
            getFilteredLetters: () => filteredLetters
        });

        handOverDatasetToBasketPage(data);

        // Read before the first view writes the address anew
        const sharedParams = routeParams();
        // Every filter read from the URL applies before the first view renders
        renderFilters({ render: false });
        switchView(currentView);
        showViewNotice(address.notice);
        // A shared link may carry the open drawer; it opens without taking the focus
        if (state.ui.drawerOpen) setDrawerOpen(true);

        hideLoading();
        if (currentView === 'places' && !state.ui.drawerOpen) focusPlaceDetail();
        restoreOpenLetter(sharedParams);
        historyReady = true;
        window.addEventListener('popstate', handleHistoryNavigation);
    } catch (error) {
        console.error('Init failed:', error);
        showError(error.message);
    }
}

// Reuse the original upload or the bundled path. Only unsaved queries need a separate copy.
function handOverDatasetToBasketPage(data) {
    const jsonPath = data.sourceInfo?.type === 'preprocessed' ? data.sourceInfo.source : null;
    sessionStorage.removeItem('correspData');
    sessionStorage.removeItem('correspDataSource');
    if (isAllowedJsonPath(jsonPath) || data.loadedAt) {
        const source = isAllowedJsonPath(jsonPath) ? { json: jsonPath } : { upload: data.loadedAt };
        sessionStorage.setItem('correspDataSource', JSON.stringify(source));
        return;
    }
    try {
        sessionStorage.setItem('correspData', JSON.stringify({
            letters: state.getAllLetters(),
            indices: state.getIndices(),
            meta: state.getMeta()
        }));
    } catch (e) {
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

    let stored;
    try {
        stored = await readDataset();
    } catch {
        throw new Error('Der hochgeladene Datensatz in diesem Tab ist nicht lesbar. Bitte öffnen Sie die Datei erneut.');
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
    if (titleEl && data.sourceInfo?.source === 'data/hsa-letters.json') titleEl.textContent = 'Hugo Schuchardt Archiv';
    if (titleEl && data.meta?.title) {
        titleEl.textContent = data.meta.title;
        // The navbar truncates a long title; the tooltip keeps it readable in full
        titleEl.title = data.meta.title;
        const pageTitle = document.getElementById('page-title');
        if (pageTitle) pageTitle.textContent = `${data.meta.title} im CorrespExplorer`;
    }
    const holding = document.getElementById('dash-holding-open');
    document.getElementById('dash-holding').textContent = titleEl?.textContent || 'Bestand';
    holding.setAttribute('aria-label', `${titleEl?.textContent || 'Bestand'}: Herkunft und Datenlage`);
    // Who published the letters and under which licence stands one click from their name
    holding.onclick = () => {
        showMenuPart('holding');
        document.getElementById('classic-dataset-info').open = true;
        filterSidebar.openFrom(holding);
    };

    const importNotice = document.getElementById('import-notice');
    if (importNotice) {
        const notices = datasetImportNotices(data);
        importNotice.textContent = notices.join(' ');
        importNotice.classList.toggle('hidden', !importNotice.textContent);
    }

    // The one summary of the whole dataset: persons and places are counted from the letters
    // (summarizeCorpus), because meta.unique_senders and meta.unique_places count differently per source.
    corpusSummary = summarizeCorpus(allLetters, dataIndices);
    corpusQuality = datasetQuality(allLetters, corpusSummary);
    // Build language filter
    buildLanguageFilter();
    buildFeatureFilter();
}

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
            <input type="checkbox" name="language" value="${escapeHtml(code)}"${!state.filters.languages || state.filters.languages.includes(code) ? ' checked' : ''}>
            ${more && isRestLanguage(code) ? '' : `<span class="lang-swatch" style="background: ${LANGUAGE_COLORS[code] || LANGUAGE_COLORS.other}" aria-hidden="true"></span>`}
            <span>${escapeHtml(displayLabel)}</span>
            <span class="filter-count" id="count-lang-${escapeHtml(code)}">(${counts[code].toLocaleString('de-DE')})</span>
        `;
        target.appendChild(label);
    });
    if (more) container.appendChild(more);

    // One language alone would otherwise take a click for every other one
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'filter-all';
    const nameToggle = () => { toggle.textContent = getCheckedValues('language').length === languageKeys.length ? 'Alle abwählen' : 'Alle auswählen'; };
    toggle.addEventListener('click', () => {
        const check = getCheckedValues('language').length < languageKeys.length;
        container.querySelectorAll('input[name="language"]').forEach(cb => { cb.checked = check; });
        applyFilters({ languages: check ? null : [] });
    });
    container.prepend(toggle);
    syncLanguageToggle = nameToggle;
    nameToggle();

    filterGroup.hidden = false;

    container.querySelectorAll('input[name="language"]').forEach(cb => {
        cb.addEventListener('change', () => {
            const selected = getCheckedValues('language');
            applyFilters({ languages: selected.length === languageKeys.length ? null : selected });
        });
    });
}

const qualityControls = () => ({
    preciseDates: elements.filterPreciseDates,
    knownPersons: elements.filterKnownPersons,
    locatedPlaces: elements.filterLocatedPlaces
});

function syncFilterInputs() {
    const { temporal, languages, quality, features } = state.filters;
    for (const input of document.querySelectorAll('input[name="language"]')) {
        input.checked = languages === null || languages.includes(input.value);
    }
    for (const input of document.querySelectorAll('input[name="feature"]')) {
        input.checked = Boolean(features?.includes(input.value));
    }
    for (const [key, checkbox] of Object.entries(qualityControls())) {
        if (checkbox) checkbox.checked = quality[key];
    }

    const year = state.filters.year;
    const range = temporal && !temporal.undated ? [temporal.min, temporal.max]
        : year != null && !temporal?.undated ? [year, year] : [dateRange.min, dateRange.max];
    document.getElementById('classic-from').value = range[0];
    document.getElementById('classic-to').value = range[1];
}

function initFilters(hasYearRange) {
    const first = document.getElementById('classic-from');
    const last = document.getElementById('classic-to');
    document.getElementById('classic-year-filter').hidden = !hasYearRange;
    const changeYears = event => {
        const [min, max] = readFilterYears(first, last, [dateRange.min, dateRange.max], event.currentTarget);
        setPeriod(min, max);
    };
    first.addEventListener('change', changeYears);
    last.addEventListener('change', changeYears);

    for (const [key, checkbox] of Object.entries(qualityControls())) {
        checkbox?.addEventListener('change', () => applyFilters({ quality: { [key]: checkbox.checked } }));
    }

    const resetFilters = event => {
        const focusHeading = document.activeElement === elements.resetFiltersBtn;
        const inSidebar = event.currentTarget.id === 'classic-filter-reset';
        state.resetFilters();
        renderFilters();
        if (focusHeading) focusViewHeading(currentView);
        // Both buttons go with the last filter; in the sidebar the next control takes the focus
        if (inSidebar) document.querySelector('#classic-dataset-info > summary')?.focus();
    };
    elements.resetFiltersBtn?.addEventListener('click', resetFilters);
    document.getElementById('classic-filter-reset').addEventListener('click', resetFilters);
}

// Screen readers hear the result count once the filter input settles
const announceResultCount = debounce(() => {
    const status = document.getElementById('filter-status');
    if (!status) return;
    status.textContent = hasActiveFilter()
        ? `${filteredLetters.length.toLocaleString('de-DE')} von ${allLetters.length.toLocaleString('de-DE')} Briefen entsprechen dem Filter`
        : `Alle ${allLetters.length.toLocaleString('de-DE')} Briefe`;
}, 600);

function applyFilters(updates) {
    if (updates) state.updateFilters(updates);
    renderFilters();
}

function renderFilters({ render = true, writeUrl = true } = {}) {
    // What an address named wrongly no longer matters once the reader chooses
    if (render) showViewNotice('');
    syncFilterInputs();
    filteredLetters = state.getFilteredLetters();
    filterSidebar.showCount(filteredLetters.length);
    allLetters = state.getAllLetters();

    placeAggregation = aggregateLettersByPlace(filteredLetters, dataIndices.places || {}, state.ui.placeRole);
    state.data.placeAggregation = placeAggregation;

    updateMapPlaces();

    updateFilterCounts();
    updateFeatureCounts();
    updateQualityCounts();
    if (writeUrl) updateUrlState();
    renderSelectionSentence();
    announceResultCount();
    updateSelectionLine();

    if (render) renderView(currentView);
    updateViewTitle();
    const active = hasActiveFilter();
    elements.resetFiltersBtn?.classList.toggle('hidden', !active);
    document.getElementById('classic-filter-reset').hidden = !active;
}

// Letters per language category of the whole dataset, counted once after loading
let languageTotals = null;

/**
 * The shared language key (design.md, rules 2 and 11) in a view: the same marks, order and toggles
 * as on the start view. A mark counts the letters under every filter but the language, so a
 * language filtered out keeps its share and can be chosen again. Without language data the host
 * stays empty, because the bars are then drawn in the data colour alone.
 * @param {HTMLElement|null} host
 * @param {{others?: Array<{label: string, color: string}>}} [options] - others: colours that are no language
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
        chosen: state.filters.languages,
        onToggle: toggleLanguage,
        onRest: button => openLanguageFilters(button),
        // The count stands in the accessible name; the pointer reads it in the native tooltip
        tip: (el, text) => { if (el) el.title = text; },
        others
    });
}

// One language or the rest alone; the same choice again releases it.
function toggleLanguage(code) {
    const boxes = [...document.querySelectorAll('input[name="language"]')];
    const values = boxes.map(box => box.value);
    const only = values.filter(value => code === 'other' ? isRestLanguage(value) : value === code);
    const current = state.filters.languages;
    const repeats = current?.length === only.length && only.every(value => current.includes(value));
    applyFilters({ languages: repeats || only.length === values.length ? null : only });
}

function setFeature(key, enabled) {
    const features = new Set(state.filters.features || []);
    if (enabled) features.add(key);
    else features.delete(key);
    applyFilters({ features: features.size ? [...features] : null });
}

function toggleFeature(key) {
    setFeature(key, !state.filters.features?.includes(key));
}

/** A period chosen in the time view replaces a year picked in another figure. */
function setPeriod(min, max = min) {
    const whole = min == null || (min <= dateRange.min && max >= dateRange.max);
    applyFilters({ year: null, temporal: whole ? null : { min, max } });
}

function showLettersOfYear(year) {
    if (hasActiveFilter()) state.resetFilters();
    clearLetterSearch();
    applyFilters({ temporal: { min: year, max: year } });
    revealLetters();
}

function showUndatedLetters() {
    applyFilters({ year: null, temporal: { undated: true } });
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
    applyFilters({ person: personId, partner: null });
}

const sameLetters = (a, b) => a.length === b.length && a.every((letter, i) => letter === b[i]);

/**
 * The step that makes a shown list of letters mentioning a person the selection of every view, or
 * null where no filter stands for exactly these letters. For a person without own letters the person
 * filter means the same as the mention filter, so there is one such selection and not two.
 */
function mentionSelection(personId, letters) {
    const { person } = state.filters;
    const wide = state.isOnlyMentioned(personId)
        ? { person: personId, partner: null, mention: null }
        : { person: null, partner: null, mention: personId };
    // The letters of a chosen correspondent that mention somebody else keep the correspondent
    const steps = person && !state.isOnlyMentioned(person) ? [{ mention: personId }, wide] : [wide];
    const step = steps.find(update => sameLetters(state.filterLetters({ ...state.filters, ...update }), letters));
    if (!step || sameLetters(filteredLetters, letters)) return null;
    return () => {
        clearLetterSearch();
        applyFilters(step);
        focusViewHeading(currentView);
    };
}

function clearPersonFilter() {
    applyFilters({ person: null, partner: null });
}

// The letters exchanged between two persons, from a tie of the network
function showLettersBetween(personId, partnerId) {
    clearLetterSearch();
    applyFilters({ person: personId, partner: partnerId });
    revealLetters();
}

// All letters between two persons, from the letter dialog, which names their number; a filter left
// from before would show fewer than it says. The list opens at the letter one comes from
function showExchange(personId, partnerId, letter = null) {
    if (hasActiveFilter()) state.resetFilters();
    showLettersBetween(personId, partnerId);
    if (letter) showInShownList(letter);
}

// The row of a letter in the list on screen; the chronicle has no list to jump in
function showInShownList(letter) {
    if (currentView === 'letters' && letterDisplay !== 'list') return;
    const list = document.getElementById(currentView === 'letters' ? 'letters-list' : 'letters-drawer-list');
    if (list) showInList(list, letter);
}

// Goes through the state manager like the other filters, so every view and the reset button see it
function applyPlaceFilter(placeId, role = 'sent') {
    clearLetterSearch();
    applyFilters({ [PLACE_ROLES[role].filter]: placeId });
}

function clearPlaceFilter() {
    applyFilters({ place: null });
}

// Only these two change the subject filter
function applySubjectFilter(subjectId) {
    applyFilters({ subject: subjectId });
}

function clearSubjectFilter() {
    applyFilters({ subject: null });
}

function hasActiveFilter() {
    const f = state.filters;
    return Boolean(f.temporal || f.languages || f.person || f.partner || f.mention || f.year != null || f.place || f.receiving || f.subject || f.features?.length ||
        f.quality?.preciseDates || f.quality?.knownPersons || f.quality?.locatedPlaces);
}

// The footer opens the letters while the header shows the active filters.
function updateSelectionLine() {
    const inList = currentView === 'letters';
    if (inList) setDrawerOpen(false);
    updateLettersDrawer({ hidden: false, inList, view: currentView });
    document.body.classList.toggle('has-filter', hasActiveFilter());
}

// What removing one mark of the selection sentence releases; each goes through the same inputs as
// the sidebar control of its kind, so slider, checkboxes and sentence always agree
function releaseMark(key) {
    if (key === 'person') {
        // Of two persons the other one stays, so removing one name leaves the other's letters
        const { partner } = state.filters;
        if (partner) applyPersonFilter(partner);
        else clearPersonFilter();
    } else if (key === 'partner') {
        applyFilters({ partner: null });
    } else if (key === 'mention') {
        applyFilters({ mention: null });
    } else if (key === 'place') {
        clearPlaceFilter();
    } else if (key === 'receiving') {
        applyFilters({ receiving: null });
    } else if (key === 'time') {
        applyFilters({ temporal: null });
    } else if (key === 'year') {
        applyFilters({ year: null });
    } else if (key === 'languages') {
        applyFilters({ languages: null });
    } else if (key === 'subject') {
        clearSubjectFilter();
    } else if (key.startsWith('feature:')) {
        setFeature(key.slice('feature:'.length), false);
    } else if (key.startsWith('quality:')) {
        const name = key.slice('quality:'.length);
        applyFilters({ quality: { [name]: false } });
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
    document.getElementById('workspace-selection')?.classList.toggle('hidden', marks.length === 0);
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

let syncLanguageToggle = () => {};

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

    syncLanguageToggle();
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

// A dataset that cannot be loaded is reported on the page, with a way to the bundled archive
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
    // The map exists by what the holding locates and shows what the filters leave
    countAllPlaces();
    detectAvailableViews();
    updateViewNavigation();
    placeAggregation = aggregateLettersByPlace(filteredLetters, dataIndices.places || {}, state.ui.placeRole);

    if (availableViews.map?.available) updateMapPlaces();
}

// URL state

// Read view and filters from the URL through the state manager, the one parser of the URL
// state, and copy them into the explorer's filter inputs (slider, checkboxes, badges)
function routeParams() {
    const saved = history.state?.localView;
    if (datasetSource?.type === 'file' && saved?.identity && saved.identity === datasetSource.identity) {
        return new URLSearchParams(saved.query);
    }
    return new URLSearchParams(location.search);
}

// One sentence for what an address names and this holding does not have, or ''. Without it an outdated
// or mistyped link would pass for a statement about the letters
function unknownInAddress(params) {
    const named = [['person', 'Die Person'], ['mention', 'Die erwähnte Person'], ['subject', 'Das Thema'],
        ['place', 'Der Absendeort'], ['receiving', 'Der Empfangsort']]
        .find(([key]) => state.filters[key] && !state.filterLetters({ [key]: state.filters[key] }).length);
    if (named) return `${named[1]} aus dem Link kommt in diesem Bestand nicht vor.`;
    const { partner, year, temporal, languages } = state.filters;
    if (partner && !state.filterLetters({ person: partner }).length) return 'Das Gegenüber aus dem Link kommt in diesem Bestand nicht vor.';
    if ((year != null && !state.filterLetters({ year }).length) || (temporal && !state.filterLetters({ temporal }).length)) {
        return 'Aus der Zeit, die der Link nennt, enthält dieser Bestand keinen Brief.';
    }
    if (languages?.length && !state.filterLetters({ languages }).length) return 'Die Sprache aus dem Link kommt in diesem Bestand nicht vor.';
    if (params.get('letter') && !allLetters.some(l => String(l.id) === params.get('letter'))) {
        return 'Der Brief aus dem Link kommt in diesem Bestand nicht vor.';
    }
    if (unknownComparison) return 'Eine Seite des Vergleichs aus dem Link kommt in diesem Bestand nicht vor und ist ersetzt oder leer.';
    if (params.get('placeRole') === 'received' && state.ui.placeRole !== 'received' && VIEW_GROUPS.places.includes(params.get('view'))) {
        return 'Dieser Bestand nennt keine Empfangsorte. Gezeigt werden die Absendeorte.';
    }
    return '';
}

// Filters and variant of an address as this holding can show it; the caller switches to its view
function openAddress(address) {
    const resolved = resolveAddress(address, {
        has: view => Boolean(availableViews[view]?.available),
        hasMentions,
        centre: findEgo(allLetters)
    });
    state.fromURLParams(resolved.params);
    restoreViewVariant(resolved.params);
    resolved.notice ||= unknownInAddress(resolved.params);
    // Of a file only the last one is kept, so a step into an earlier file cannot bring it back
    const identity = history.state?.localView?.identity;
    if (identity && identity !== datasetSource?.identity) {
        resolved.notice = 'Dieser Schritt gehört zu einem früher geöffneten Bestand. Gezeigt wird der zuletzt geöffnete.';
    }
    return resolved;
}

// One sentence where an address shows something else than it names; it goes with the next view
function showViewNotice(text) {
    const notice = document.getElementById('view-notice');
    notice.textContent = text;
    notice.classList.toggle('hidden', !text);
}

/**
 * Sidebar filters for what the source records about the transmission of a letter (postmark,
 * inferred date or place, several recipients). A feature no letter of the dataset has gets no
 * checkbox, so plain CMIF shows at most the letters without a date.
 */
function buildFeatureFilter() {
    const group = document.getElementById('feature-filter-group');
    const container = document.getElementById('feature-checkboxes');
    if (!group || !container) return;
    // A quality filter that would keep every letter or none says nothing about this dataset
    const qualityTests = {
        'filter-precise-dates': l => l.datePrecision === 'day' && !l.dateImplausible,
        'filter-known-persons': l => Boolean(l.sender && l.recipient && [...letterSenders(l), ...letterRecipients(l)].every(p => p.id)),
        'filter-located-places': l => Boolean(placeCoordinates(l.place_sent))
    };
    for (const [id, test] of Object.entries(qualityTests)) {
        const count = allLetters.filter(test).length;
        document.getElementById(id)?.closest('label')?.classList.toggle('hidden', count === 0 || count === allLetters.length);
    }

    const present = LETTER_FEATURES.filter(feature => allLetters.some(feature.test));
    group.classList.toggle('hidden', present.length === 0);
    container.innerHTML = present.map(feature => `
        <label class="filter-checkbox">
            <input type="checkbox" name="feature" value="${feature.key}" ${state.filters.features?.includes(feature.key) ? 'checked' : ''}>
            <i class="fas ${FEATURE_ICONS[feature.key] || 'fa-circle'}" aria-hidden="true"></i>
            <span>${escapeHtml(feature.label)}</span>
            <span class="filter-count" id="count-feature-${feature.key}"></span>
        </label>`).join('');
    container.querySelectorAll('input[name="feature"]').forEach(cb => {
        cb.addEventListener('change', () => setFeature(cb.value, cb.checked));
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
const QUALITY_LABELS = { preciseDates: 'Datierung auf den Tag genau', knownPersons: 'Nur identifizierte Personen', locatedPlaces: 'Nur lokalisierte Absendeorte' };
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

const historyKeys = { activity: ['calendarYear', 'calendarDay'], letters: ['layout'] };
let historyParams = new URLSearchParams();
let unknownComparison = false;

function restoreViewVariant(params) {
    historyParams = new URLSearchParams(params);
    const view = params.get('view');
    unknownComparison = false;
    if (view === 'comparison') {
        const { mode, unknown } = restoreComparison(params);
        unknownComparison = unknown;
        comparisonGroup = mode === 'periods' ? 'time' : mode;
    }
    restorePlaceDetail(params);
    // Only the views of places name the role; in the others it rests
    if (VIEW_GROUPS.places.includes(view)) setPlaceRole(params.get('placeRole'));
    else setPlaceRole(state.ui.placeRole);
    if (view === 'network') setNetworkVariant(params.get('variant'));
    if (view === 'topics') setTopicVariant(params.get('variant'));
    if (view === 'persons') restorePersonSort(params.get('sort'));
    if (view === 'letters') {
        restoreLetterDisplay(params.get('variant'));
        restoreCalendarDay(params.get('day'), params.get('dayDirection'));
        restoreLetterSearch(params.get('search'));
    }
}

// After the view and its list, over which the dialog opens. An unknown identifier opens nothing
function restoreOpenLetter(params) {
    const letter = allLetters.find(l => String(l.id) === params.get('letter'));
    if (!letter) return;
    // Closing returns the focus to where it was, so it stands at the row or, without one, at the title
    focusViewHeading(currentView);
    showInShownList(letter);
    showLetterDetail(letter);
}

function paramsForView(view, urlParams) {
    const newParams = state.toURLParams();
    newParams.set('view', view);
    if (view === 'letters') newParams.delete('drawer');

    // Keep the parameter that selects the dataset, so a reload or shared link still loads it
    const jsonPath = urlParams.get('json');
    if (jsonPath) newParams.set('json', jsonPath);
    if (view === 'places' && placeDetail()) newParams.set('placeDetail', placeDetail());
    const chronicle = view === 'letters' && letterDisplay === 'chronik';
    if (chronicle) newParams.set('variant', letterDisplay);
    if (view === 'persons' && personSort() !== 'letters-desc') newParams.set('sort', personSort());
    if (VIEW_GROUPS.places.includes(view) && state.ui.placeRole === 'received') newParams.set('placeRole', 'received');
    for (const key of view === 'letters' && !chronicle ? [] : historyKeys[view] || []) {
        const value = historyParams.get(key);
        if (value) newParams.set(key, value);
    }
    if (view === 'comparison') writeComparisonParams(newParams);
    if (view === 'network' && networkVariant() !== 'correspondence') newParams.set('variant', networkVariant());
    if (view === 'topics' && topicVariant === 'treemap') newParams.set('variant', topicVariant);
    if (view === 'letters' && !chronicle && calendarDay) {
        newParams.set('day', calendarDay);
        if (calendarDayDirection) newParams.set('dayDirection', calendarDayDirection);
    }
    if (view === 'letters' && letterSearch) newParams.set('search', letterSearch);
    const sharedQuery = correspSearchShareUrl(datasetSource);
    if (sharedQuery) newParams.set('cs', sharedQuery);
    return newParams;
}

const FILTER_STEP_MS = 800;
let lastFilterChange = -Infinity;
// The entry the reader stands on, to compare it with the one a popstate arrives at
let currentEntry = { query: '', closedLetter: false };

function updateUrlState(variantNavigation = false) {
    const urlParams = routeParams();
    for (const link of document.querySelectorAll('.view-groups a')) {
        link.href = '?' + paramsForView(link.dataset.view, urlParams);
    }
    if (restoringFromHistory) return;
    const newParams = paramsForView(state.ui.currentView, urlParams);
    // The dialog lies over any view; the links to other views above leave it out
    if (openLetterId) newParams.set('letter', openLetterId);

    // A name, place or subject from a local file must not reach a server via its URL.
    const local = datasetSource?.type === 'file';
    const entry = local ? { localView: { identity: datasetSource.identity, query: newParams.toString() } } : {};
    const visible = local ? new URLSearchParams([...newParams].filter(([key]) =>
        ['view', 'variant', 'layout', 'placeRole'].includes(key))) : newParams;
    const newUrl = window.location.pathname + '?' + visible;

    // A view change is a navigation step with its own history entry, so Back returns to the
    // previous view (decision E1).
    const viewChanged = urlParams.get('view') !== newParams.get('view');
    const networkStep = newParams.get('view') === 'network' && (
        ['person', 'partner'].some(key => urlParams.get(key) !== newParams.get(key)) ||
        (newParams.has('drawer') && !urlParams.has('drawer'))
    );
    // A person opened or left in the person view is a step as well, so Back returns to the list
    const personStep = newParams.get('view') === 'persons' && urlParams.get('person') !== newParams.get('person');
    // The menu leads from one comparison to that of another subject without a view in between
    const comparisonStep = newParams.get('view') === 'comparison' && urlParams.get('compareMode') !== newParams.get('compareMode');
    // Every filter is a step, so Back undoes one at a time. The changes of one drag or one run of
    // ticks follow each other quickly and stay one step
    const filterChanged = !sameFilterParams(withoutDrawer(urlParams), withoutDrawer(newParams));
    const filterStep = filterChanged && performance.now() - lastFilterChange > FILTER_STEP_MS;
    if (filterChanged) lastFilterChange = performance.now();
    // An opened letter is a step, so Back closes it. Leafing on inside the dialog is none
    const letterStep = newParams.has('letter') && !urlParams.has('letter');
    // Closing it otherwise leaves its entry equal to the one before; Back and Forward pass over it
    const closing = urlParams.has('letter') && !newParams.has('letter');
    if (historyReady && (viewChanged || filterStep || letterStep || variantNavigation || networkStep || personStep || comparisonStep)) {
        window.history.pushState(entry, '', newUrl);
    } else {
        if (closing || window.history.state?.closedLetter) entry.closedLetter = true;
        window.history.replaceState(entry, '', newUrl);
    }
    rememberEntry(newParams);
}

function withoutDrawer(params) {
    const copy = new URLSearchParams(params);
    copy.delete('drawer');
    return copy;
}

function rememberEntry(params) {
    currentEntry = { query: params.toString(), closedLetter: Boolean(window.history.state?.closedLetter) };
}

// Reuse the loaded dataset for history entries in this workspace, including partial imports.
function handleHistoryNavigation() {
    let params = routeParams();
    lastFilterChange = -Infinity;
    const left = currentEntry;
    rememberEntry(params);
    if (!window.location.hash && params.toString() === left.query && left.closedLetter !== currentEntry.closedLetter) {
        if (left.closedLetter) window.history.back();
        else window.history.forward();
        return;
    }
    restoringFromHistory = true;
    try {
        const letterDialog = document.querySelector('#letter-modal:not(.hidden)');
        if (letterDialog) closeModal(letterDialog);
        const before = state.toURLParams();
        const address = openAddress(params);
        params = address.params;
        if (!sameFilterParams(params, before)) renderFilters({ render: false });
        switchView(params.get('view'));
        showViewNotice(address.notice);
        const drawer = params.get('drawer') === '1';
        setDrawerOpen(drawer && currentView !== 'letters');
        restoreOpenLetter(params);
        // Browser scroll restoration follows popstate. Reposition the restored detail after it.
        if (currentView === 'network' && !drawer) {
            requestAnimationFrame(() => {
                if (currentView !== 'network' || state.ui.drawerOpen || openLetterId) return;
                const origin = document.querySelector('#network-ego-list .ego-row--centre [data-action="letters"]');
                const target = origin?.getClientRects().length ? origin : document.getElementById('network-search');
                if (target?.getClientRects().length) {
                    target.focus({ preventScroll: true });
                    target.scrollIntoView({ block: 'center' });
                } else focusViewHeading('network');
            });
        }
        if (currentView === 'persons' && !drawer) focusViewHeading('persons');
        if (currentView === 'places' && !drawer) {
            requestAnimationFrame(() => {
                if (currentView !== 'places' || state.ui.drawerOpen || openLetterId) return;
                if (placeDetail()) focusPlaceDetail();
                else focusViewHeading('places');
            });
        }
    } finally {
        restoringFromHistory = false;
    }
}

// View switching

function initViewSwitcher() {
    // Inert until here, so a dataset that fails to load offers no view
    document.querySelector('.view-groups').inert = false;
    // The signs written in the page; views that draw their signs place the notes themselves
    document.querySelectorAll('.info-sign[popovertarget], .map-control-btn[popovertarget]').forEach(sign => initViewMenu(sign, document.getElementById(sign.getAttribute('popovertarget'))));
    document.querySelectorAll('.view-group-btn, .view-groups .view-menu__item').forEach(button => {
        const menu = document.getElementById(button.getAttribute('popovertarget'));
        if (menu) {
            initViewMenu(button, menu);
            return;
        }
        let control = button;
        // A public source can be reopened in a separate tab. Local imports stay in this tab. The
        // comparison depends on what was chosen before, so it has no address until it is open.
        if (datasetSource?.type === 'preprocessed' && button.dataset.view !== 'comparison') {
            control = document.createElement('a');
            for (const { name, value } of button.attributes) if (name !== 'type') control.setAttribute(name, value);
            control.textContent = button.textContent;
            button.replaceWith(control);
        }
        control.addEventListener('click', event => {
            if (control.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
            event.preventDefault();
            const { view, group } = control.dataset;
            // Compare what the subject lists: two persons, two places or two periods
            if (view === 'comparison') {
                comparisonGroup = group;
                setComparisonMode(COMPARISON_MODE[group]);
            }
            switchView(view);
            document.querySelector(`.view-group-btn[data-group="${groupOf(view)}"]`).focus({ preventScroll: true });
        });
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
        case 'timeline': renderTimelineView(); break;
        case 'activity': renderHistoricalTime('activity', filteredLetters); break;
        case 'topics': renderTopicsListView(); break;
        case 'places': renderPlacesListView(); break;
        case 'network': renderNetworkView(); break;
        case 'comparison': renderComparisonView(); break;
        case 'map': resizeMap(); break;
        case 'place-years': renderPlaceYears(); break;
    }
}

// The calendar of the time view and the chronicle of the letter view, loaded with their first use
async function renderHistoricalTime(mode, letters) {
    const view = mode === 'chronik' ? 'letters' : mode;
    const host = document.getElementById(mode === 'chronik' ? 'letters-chronicle' : 'calendar-history');
    const shown = () => currentView === view && (mode !== 'chronik' || letterDisplay === mode);
    try {
        const { renderHistory } = await import('./views/calendar-history.js');
        if (!shown()) return;
        renderHistory({
            host, mode, letters, allLetters, indices: dataIndices,
            tools: { layout: document.getElementById('chronicle-layout'), enrich: document.getElementById('chronicle-enrich') },
            showLetterDetail, params: historyParams,
            onChange(patch) {
                if (!shown()) return;
                for (const key of historyKeys[view]) {
                    if (!Object.hasOwn(patch, key)) continue;
                    if (patch[key]) historyParams.set(key, patch[key]);
                    else historyParams.delete(key);
                }
                updateUrlState(true);
            }
        });
    } catch (error) {
        console.error(error);
        host.textContent = 'Die Darstellung konnte nicht geladen werden. Die Briefliste bleibt zugänglich.';
    }
}

function switchView(view) {
    if (view === 'comparison' && takePersonFromFilter()) {
        state.updateFilters({ person: null, partner: null });
        renderFilters({ render: false, writeUrl: false });
    }
    showViewNotice('');
    const historicalTime = view === 'activity';
    document.querySelector('#timeline-view .tv').classList.toggle('hidden', historicalTime);
    document.getElementById('calendar-history').classList.toggle('hidden', !historicalTime);

    currentView = view;
    state.ui.currentView = view;
    document.body.dataset.view = view;

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.toggle('active', content.id === `${historicalTime ? 'timeline' : view}-view`);
    });
    updateUrlState();

    renderView(view);
    placeYearFields();
    updateViewTitle();
    // The drawer keeps its state across views; in the letter list only the filters stay
    updateSelectionLine();
}

// The letter list under one transmission feature, alone or added to the features already set
function showLettersWithFeature(key, { keepOthers = false } = {}) {
    clearLetterSearch();
    const features = keepOthers ? state.filters.features || [] : [];
    applyFilters({ features: [...new Set([...features, key])] });
    revealLetters();
}

// The letters of one person, from a list entry or a dialog
function showLettersOfPerson(personId) {
    applyPersonFilter(personId);
    revealLetters();
}

// Export

// The active filters that hold for a list opened from a mark. Such a list may leave the chosen person,
// as the letters of others about that person do, or the selection as a whole
function filtersOf(letters) {
    const holds = filters => {
        const kept = new Set(state.filterLetters(filters));
        return letters.every(letter => kept.has(letter));
    };
    return [state.filters, { ...state.filters, person: null, partner: null }].find(holds) || {};
}

function initExport() {
    const exportBtn = elements.exportBtn;
    const modal = elements.exportModal;
    const exportOptions = modal?.querySelectorAll('.export-option');

    if (!exportBtn || !modal) return;

    // A list opened from a mark is what the reader sees, so it is what the file holds
    let list = null;
    let letters = [];
    let filters = {};
    exportBtn.addEventListener('click', () => {
        list = shownEvidence();
        // The search belongs to the letter list and narrows what stands there
        const searched = currentView === 'letters' && letterSearch;
        letters = list?.letters || (searched ? searchedLetters(filteredLetters) : filteredLetters);
        filters = list ? { ...filtersOf(letters), list: list.title } : searched ? { ...state.filters, search: letterSearch } : state.filters;
        // An empty selection offers no download, which would be a file without letters
        const empty = letters.length === 0;
        const info = elements.getById('export-info');
        if (info) {
            info.textContent = empty
                ? `${searched ? 'Suche und Filter lassen keinen Brief übrig. Ändern Sie den Suchbegriff oder die Filter' : 'Der aktuelle Filter enthält keine Briefe. Ändern oder entfernen Sie Filter'}, um zu exportieren.`
                // The sentence names the active filters in words, as in the views without sidebar
                : list ? `Exportiert ${letters.length === 1 ? 'wird der eine Brief' : `werden die ${letters.length.toLocaleString('de-DE')} Briefe`} der geöffneten Liste „${list.title}“, mit allen Angaben der Quelle.`
                : `${filterSentence(filters, allLetters, letters.length) || `Alle ${letters.length.toLocaleString('de-DE')} Briefe.`} Exportiert wird genau diese Auswahl, mit allen Angaben der Quelle zu Datierung, Empfängern, Signatur, Poststempel und Anschrift.`;
        }
        exportOptions?.forEach(option => { option.disabled = empty; });
        document.getElementById('dashboard-tools')?.hidePopover();
        openModal(modal);
    });

    exportOptions?.forEach(option => {
        option.addEventListener('click', () => {
            if (letters.length === 0) return;
            if (option.dataset.format === 'csv') {
                downloadFile(lettersToCsv(letters), 'korrespondenz.csv', 'text/csv;charset=utf-8');
            } else {
                const json = datasetToJson(letters, {
                    meta: state.getMeta(), source: datasetSource, indices: dataIndices,
                    filters
                });
                downloadFile(json, 'korrespondenz.json', 'application/json');
            }
            closeModal(modal);
            showToast(`${option.dataset.format.toUpperCase()}-Datei mit ${letters.length === 1 ? 'einem Brief' : `${letters.length.toLocaleString('de-DE')} Briefen`} gespeichert`);
        });
    });
}

enableModalKeyboard();

function openLanguageFilters(anchor) {
    const section = elements.languageFilterGroup;
    if (section.hidden) return;
    section.open = true;
    showMenuPart('filters');
    const other = section.querySelector('.filter-more:not(.hidden) label:not(.hidden) input');
    filterSidebar.openFrom(anchor, other || section.querySelector('label:not(.hidden) input'));
}

// role="button" elements get native button keyboard behaviour: Enter and Space trigger their click handler
document.addEventListener('keydown', (e) => {
    const el = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute?.('role') === 'button' && el.tagName !== 'BUTTON') {
        e.preventDefault();
        // SVG elements have no click(); a figure handles the keys of its marks itself
        el.click?.();
    }
});

// Start application
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
