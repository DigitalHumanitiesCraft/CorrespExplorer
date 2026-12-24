// Comparison View
// Side-by-side comparison of persons, periods, or places

import { findEgo } from '../network-model.js';
import { openLetterEvidence, setDrawerOpen, shownEvidence } from './letters-drawer.js';
import { renderExchangeYearChart } from './exchange-year-chart.js';
import { languageLabel } from '../constants.js';
import { axisYear, datedYearRange, debounce, escapeHtml, isKnownPlace, letterSenders, letterRecipients, letterParties, namedPersons, isUnnamedPerson, nameMatches, placeKey, subjectsByKey } from '../utils.js';
import { formatNumber as fmt, plural } from '../formatters.js';
import { state } from '../state-manager.js';
import { matchesLetterFilters } from '../letter-filters.js';
import { exchangeYears, indexExchanges } from '../exchange-analysis.js';
import { bindCombobox } from './view-support.js';

// A letter involves a person as sender or as any of its recipients
function involves(letter, key) {
    return letterParties(letter).has(key);
}

/**
 * First and last year of the dataset by the year rule of every axis, so a slip of the source does
 * not stretch the periods
 */
const datasetYears = () => datedYearRange(state.getAllLetters());

// "1919-1933" or "1919 bis 1933" typed into a period field
function parsePeriod(text) {
    const match = String(text).trim().match(/^(\d{3,4})\s*(?:-|–|bis)\s*(\d{3,4})$/);
    if (!match) return null;
    const from = parseInt(match[1], 10);
    const to = parseInt(match[2], 10);
    if (from > to) return null;
    return { id: `${from}-${to}`, name: `${from}-${to}`, from, to };
}

// Module state
let comparisonMode = 'persons';  // 'persons', 'periods', 'places'
let comparisonA = null;
let comparisonB = null;
let comparisonC = null;  // third exchange of the year chart, persons only
let comparisonData = null;
let comparisonAutocompleteReady = false;
let chartYear;
let changeUrl;
let cachedHolding;
let centre;

export function getComparisonCentre() {
    const selected = state.filters.person;
    const person = selected && state.getIndices().persons?.[selected];
    if (person) return {id: selected, name: person.name || selected};
    const holding = state.getAllLetters();
    if (cachedHolding !== holding) {
        cachedHolding = holding;
        centre = findEgo(holding);
    }
    return centre;
}

/**
 * @param {URLSearchParams} params
 * @returns {{mode: string, unknown: boolean}} what is compared, and whether the address names a side
 *   this holding does not have
 */
export function restoreComparison(params) {
    const mode = params.get('compareMode');
    comparisonMode = ['places', 'periods'].includes(mode) ? mode : 'persons';
    const index = state.getIndices();
    const entries = comparisonMode === 'places' ? placeIndexEntries(index) : personIndexEntries(index);
    const resolve = key => comparisonMode === 'periods' ? parsePeriod(key) : entries.find(p => p.id === key) || null;
    comparisonA = resolve(params.get('compareA'));
    comparisonB = resolve(params.get('compareB'));
    comparisonC = comparisonMode === 'persons' ? resolve(params.get('compareC')) : null;
    const value = params.get('compareYear');
    chartYear = /^\d{1,4}$/.test(value || '') ? Number(value) : undefined;
    const unknown = [['compareA', comparisonA], ['compareB', comparisonB], ['compareC', comparisonC]]
        .some(([key, item]) => params.get(key) && !item && (key !== 'compareC' || comparisonMode === 'persons'));
    return { mode: comparisonMode, unknown };
}

export function writeComparisonParams(params) {
    if (comparisonMode !== 'persons') params.set('compareMode', comparisonMode);
    if (comparisonA) params.set('compareA', comparisonA.id);
    if (comparisonB) params.set('compareB', comparisonB.id);
    if (comparisonC) params.set('compareC', comparisonC.id);
    if (Number.isInteger(chartYear)) params.set('compareYear', String(chartYear));
}

export function setComparisonMode(mode) {
    if (mode === comparisonMode) return;
    comparisonMode = mode;
    comparisonA = null;
    comparisonB = null;
    comparisonC = null;
    comparisonData = null;
    chartYear = undefined;
}

export function setComparisonPersons(a, b, c = null) {
    comparisonMode = 'persons';
    comparisonA = a;
    comparisonB = b;
    comparisonC = c;
    chartYear = state.filters.year ?? undefined;
}

/**
 * A filter on one person would leave every other exchange at zero, so the person becomes the first
 * side of the comparison and the caller lifts the filter. The central person has no side of its own.
 * @returns {boolean} whether a person filter has to be lifted
 */
export function takePersonFromFilter() {
    const key = state.filters.person;
    if (comparisonMode !== 'persons' || !key) return false;
    const person = state.getIndices().persons?.[key];
    if (person && findEgo(state.getAllLetters())?.id !== key && ![comparisonA?.id, comparisonB?.id, comparisonC?.id].includes(key)) {
        comparisonA = { id: key, name: person.name || key };
        comparisonB = null;
        comparisonC = null;
    }
    return true;
}

// External dependencies - injected via init
let getFilteredLetters = null;
let getIndices = null;
let applyPersonFilter = null;
let applyPlaceFilter = null;
let setPeriod = null;
let switchView = null;
let renderLanguageKey = null;

/**
 * Initialize comparison view with external dependencies
 * @param {Object} deps - External dependencies from explore.js
 */
export function initComparisonView(deps) {
    changeUrl = deps.onVariantChange;
    getFilteredLetters = deps.getFilteredLetters;
    getIndices = deps.getIndices;
    applyPersonFilter = deps.applyPersonFilter;
    applyPlaceFilter = deps.applyPlaceFilter;
    setPeriod = deps.setPeriod;
    switchView = deps.switchView;
    renderLanguageKey = deps.renderLanguageKey;
}

/**
 * Persons of the index with their key and letter count; parser and preprocessing name the counts differently
 */
function personIndexEntries(dataIndices) {
    return Object.entries(dataIndices.persons || {}).filter(([, p]) => !isUnnamedPerson(p)).map(([key, p]) => ({
        id: key,
        name: p.name,
        count: p.letter_count ?? ((p.letters_sent || 0) + (p.letters_received || 0))
    }));
}

/**
 * Places of the index with their key. The key is the index key (placeKey), the same the place
 * filter of the state manager compares with; parser entries carry no geonames_id field.
 */
function placeIndexEntries(dataIndices) {
    // The index key is the GeoNames id or the name, so an entry without id is judged by its name
    return Object.entries(dataIndices.places || {}).filter(([key, p]) => isKnownPlace({ name: p.name, geonames_id: key === p.name ? null : key })).map(([key, p]) => ({
        id: key,
        name: p.name || key,
        count: p.letter_count || 0
    }));
}

// Letters per person or place within the active selection, null without a filter; the counts of the
// index stand for the whole holding and would contradict the chart of a period
let countedFor = null;
let counted = null;
function selectionCounts() {
    const letters = getFilteredLetters();
    if (letters.length === state.getAllLetters().length) return null;
    if (countedFor?.letters !== letters || countedFor.mode !== comparisonMode) {
        countedFor = { letters, mode: comparisonMode };
        counted = new Map();
        for (const letter of letters) {
            const keys = comparisonMode === 'places' ? [placeKey(letter.place_sent)]
                : letterParties(letter).keys();
            for (const key of new Set(keys)) if (key) counted.set(key, (counted.get(key) || 0) + 1);
        }
    }
    return counted;
}

/**
 * Builds comparison data for two elements
 * @param {string} mode - 'persons', 'periods' or 'places'
 * @param {Object} itemA
 * @param {Object} itemB
 * @param {Array} letters - the letters of the selection
 * @returns {Object} metrics and letters of both sides, their overlap, and withoutYear: the letters no
 *   period can hold, because their date gives no usable year (only for periods)
 */
export function buildComparisonData(mode, itemA, itemB, letters) {
    let withoutYear = 0;
    let lettersA = [];
    let lettersB = [];

    if (mode === 'persons') {
        lettersA = letters.filter(l => involves(l, itemA.id));
        lettersB = letters.filter(l => involves(l, itemB.id));
    } else if (mode === 'periods') {
        // The filter behind "Briefe anzeigen", so its list holds the letters counted here
        const within = ({ from, to }) => letters.filter(l => matchesLetterFilters(l, { temporal: { min: from, max: to } }));
        lettersA = within(itemA);
        lettersB = within(itemB);
        withoutYear = letters.filter(l => axisYear(l, { includeSpans: true }) === null).length;
    } else if (mode === 'places') {
        lettersA = letters.filter(l => placeKey(l.place_sent) === itemA.id);
        lettersB = letters.filter(l => placeKey(l.place_sent) === itemB.id);
    }

    const metricsA = calculateComparisonMetrics(lettersA);
    const metricsB = calculateComparisonMetrics(lettersB);
    const overlap = findComparisonOverlap(lettersA, lettersB, mode === 'persons' ? [itemA.id, itemB.id] : []);

    return { metricsA, metricsB, overlap, lettersA, lettersB, withoutYear };
}

/**
 * Calculates metrics for a set of letters
 */
function calculateComparisonMetrics(letters) {
    if (letters.length === 0) {
        return {
            count: 0,
            yearRange: null,
            withoutYear: 0,
            topPlaces: [],
            topTopics: [],
            languages: {}
        };
    }

    // Time range
    const yearRange = datedYearRange(letters);
    const withoutYear = letters.filter(l => axisYear(l) === null).length;

    // Top places; a placeholder for an unknown place is no place (isKnownPlace)
    const placeCounts = new Map();
    for (const letter of letters) {
        if (isKnownPlace(letter.place_sent)) {
            const key = placeKey(letter.place_sent);
            const entry = placeCounts.get(key) || { name: letter.place_sent.name || key, count: 0 };
            entry.count++;
            placeCounts.set(key, entry);
        }
    }
    const topPlaces = Array.from(placeCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    // Top topics by key as in the profile: a source may write one subject under two names
    const topicCounts = new Map();
    for (const letter of letters) {
        for (const [key, subject] of subjectsByKey(letter)) {
            const entry = topicCounts.get(key) || { name: subject.label || key, count: 0 };
            entry.count++;
            topicCounts.set(key, entry);
        }
    }
    const topTopics = Array.from(topicCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    // Languages
    const languages = {};
    for (const letter of letters) {
        if (letter.language?.code) {
            languages[letter.language.code] = (languages[letter.language.code] || 0) + 1;
        }
    }

    return {
        count: letters.length,
        yearRange,
        withoutYear,
        topPlaces,
        topTopics,
        languages
    };
}

/**
 * Finds overlap between two sets of letters
 */
function findComparisonOverlap(lettersA, lettersB, compared) {
    // Common letter IDs
    const idsA = new Set(lettersA.map(l => l.id));
    const idsB = new Set(lettersB.map(l => l.id));
    const commonIds = [...idsA].filter(id => idsB.has(id));

    // Common topics
    const topicsOf = letters => new Map(letters.flatMap(letter => [...subjectsByKey(letter)]));
    const topicsA = topicsOf(lettersA);
    const topicsB = topicsOf(lettersB);
    const commonTopics = [...topicsA].filter(([key]) => topicsB.has(key)).map(([key, s]) => s.label || key);

    // Common correspondents
    function parties(letters, focus) {
        const ids = new Set();
        for (const letter of letters) {
            const senders = [...namedPersons(letter, letterSenders).keys()];
            const recipients = [...namedPersons(letter, letterRecipients).keys()];
            if (!focus || senders.includes(focus)) recipients.forEach(key => ids.add(key));
            if (!focus || recipients.includes(focus)) senders.forEach(key => ids.add(key));
        }
        return ids;
    }
    const personsB = parties(lettersB, compared[1]);
    const commonPersons = [...parties(lettersA, compared[0])]
        .filter(id => id && !compared.includes(id) && personsB.has(id));

    // Time overlap
    const yearsA = datedYearRange(lettersA);
    const yearsB = datedYearRange(lettersB);
    let timeOverlap = null;
    if (yearsA && yearsB) {
        const overlapStart = Math.max(yearsA.min, yearsB.min);
        const overlapEnd = Math.min(yearsA.max, yearsB.max);
        if (overlapStart <= overlapEnd) {
            timeOverlap = { from: overlapStart, to: overlapEnd };
        }
    }

    return {
        commonLetters: commonIds.length,
        commonTopics,
        commonPersons,
        timeOverlap
    };
}

/**
 * Renders the comparison view
 */
function selectInitialExchanges() {
    if (comparisonMode !== 'persons' || comparisonB) return;
    const focal = getComparisonCentre();
    if (!focal) return;
    const index = indexExchanges(getFilteredLetters().filter(letter => involves(letter, focal.id)));
    const ranked = [...index.values()].flatMap(({ people: [first, second], count }) => {
        const partner = first.key === focal.id ? second : second.key === focal.id ? first : null;
        return partner ? [{ id: partner.key, name: partner.name || partner.key, count }] : [];
    }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const others = ranked.filter(person => person.id !== comparisonA?.id);
    if (others.length >= (comparisonA ? 1 : 2)) {
        comparisonA ??= others.shift();
        comparisonB = others[0];
        changeUrl?.();
        return index;
    }
}

export function renderComparison() {
    const container = document.getElementById('comparison-view');
    if (!container) return;

    // The view has no sidebar of its own; the shared key is its language filter (rule 2)
    const initialExchanges = selectInitialExchanges();
    renderLanguageKey?.(document.getElementById('comparison-key'));
    renderComparisonQuickSelect();
    updatePeriodInputHint();
    document.getElementById('comparison-input-a').value = comparisonA?.name || '';
    document.getElementById('comparison-input-b').value = comparisonB?.name || '';
    document.getElementById('comparison-input-c').value = comparisonC?.name || '';
    if (!comparisonAutocompleteReady) {
        setupComparisonAutocomplete('a');
        setupComparisonAutocomplete('b');
        setupComparisonAutocomplete('c');
        comparisonAutocompleteReady = true;
    }

    if (comparisonA && comparisonB) {
        renderComparisonResults(initialExchanges);
    } else {
        setExchangeLayout(false);
        document.getElementById('comparison-results')?.classList.add('hidden');
        document.getElementById('comparison-placeholder')?.classList.remove('hidden');
    }
}

function setExchangeLayout(active, third = null) {
    const container = document.getElementById('comparison-view');
    container.dataset.exchangeLayout = String(active);
    ['comparison-quick-a', 'comparison-quick-b', 'comparison-key'].forEach(id =>
        document.getElementById(id)?.classList.toggle('hidden', active)
    );
    container.querySelector('.view-header__title').textContent = active ? (third ? 'Drei' : 'Zwei') + ' Briefwechsel im Vergleich' :
        {persons: 'Zwei Personen im Vergleich', places: 'Zwei Orte im Vergleich', periods: 'Zwei Zeiträume im Vergleich'}[comparisonMode];
}

// In period mode the search fields take a typed period, and the placeholder says so
function updatePeriodInputHint() {
    ['a', 'b'].forEach(side => {
        const input = document.getElementById(`comparison-input-${side}`);
        if (input) input.placeholder = comparisonMode === 'periods' ? 'z. B. 1919-1933, dann Enter' : 'Suchen...';
    });
}

/**
 * Renders quick-select buttons based on mode
 */
function renderComparisonQuickSelect() {
    const quickA = document.getElementById('comparison-quick-a');
    const quickB = document.getElementById('comparison-quick-b');
    if (!quickA || !quickB) return;

    const dataIndices = getIndices();
    let items = [];

    if (comparisonMode === 'persons') {
        items = personIndexEntries(dataIndices)
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);
    } else if (comparisonMode === 'periods') {
        // The two halves of the years the letters actually carry; other periods are typed in
        const range = datasetYears();
        if (range) {
            const { min, max } = range;
            const mid = Math.floor((min + max) / 2);
            items = min === max
                ? [{ id: `${min}-${max}`, name: `${min}-${max}`, from: min, to: max }]
                : [
                    { id: `${min}-${mid}`, name: `${min}-${mid}`, from: min, to: mid },
                    { id: `${mid + 1}-${max}`, name: `${mid + 1}-${max}`, from: mid + 1, to: max }
                ];
        }
    } else if (comparisonMode === 'places') {
        items = placeIndexEntries(dataIndices)
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);
    }

    const renderQuickButtons = (container, exclude) => {
        const filtered = items.filter(item => item.id !== exclude?.id);
        container.innerHTML = filtered.slice(0, 5).map(item =>
            `<button class="comparison-quick-btn" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.name)}"
                     ${item.from ? `data-from="${escapeHtml(item.from)}" data-to="${escapeHtml(item.to)}"` : ''}>
                ${escapeHtml(item.name.length > 15 ? item.name.substring(0, 15) + '...' : item.name)}
            </button>`
        ).join('');
    };

    renderQuickButtons(quickA, comparisonB);
    renderQuickButtons(quickB, comparisonA);

    quickA.querySelectorAll('.comparison-quick-btn').forEach(btn => {
        btn.onclick = () => selectComparisonItem('a', {
            id: btn.dataset.id,
            name: btn.dataset.name,
            from: btn.dataset.from ? parseInt(btn.dataset.from) : undefined,
            to: btn.dataset.to ? parseInt(btn.dataset.to) : undefined
        });
    });
    quickB.querySelectorAll('.comparison-quick-btn').forEach(btn => {
        btn.onclick = () => selectComparisonItem('b', {
            id: btn.dataset.id,
            name: btn.dataset.name,
            from: btn.dataset.from ? parseInt(btn.dataset.from) : undefined,
            to: btn.dataset.to ? parseInt(btn.dataset.to) : undefined
        });
    });
}

/**
 * Selects an element for comparison
 */
function selectComparisonItem(side, item) {
    if (side === 'a') {
        comparisonA = item;
        document.getElementById('comparison-input-a').value = item.name;
    } else if (side === 'c') {
        comparisonC = item;
        document.getElementById('comparison-input-c').value = item?.name || '';
    } else {
        comparisonB = item;
        document.getElementById('comparison-input-b').value = item.name;
    }

    changeUrl?.();
    renderComparisonQuickSelect();

    if (comparisonA && comparisonB) {
        renderComparisonResults();
    }
}

/**
 * Renders comparison results
 */
function renderComparisonResults(initialExchanges) {
    const resultsContainer = document.getElementById('comparison-results');
    const placeholder = document.getElementById('comparison-placeholder');

    if (!resultsContainer || !comparisonA || !comparisonB) return;

    comparisonData = buildComparisonData(
        comparisonMode, comparisonA, comparisonB, getFilteredLetters()
    );
    const { metricsA, metricsB, lettersA, lettersB } = comparisonData;

    document.getElementById('comparison-title-a').textContent = comparisonA.name;
    document.getElementById('comparison-title-b').textContent = comparisonB.name;

    renderComparisonMetrics('a', metricsA, lettersA.length);
    renderComparisonMetrics('b', metricsB, lettersB.length);
    renderComparisonOverlap(comparisonData);

    const focal = comparisonMode === 'persons' && getComparisonCentre();
    const showExchanges = focal && comparisonA.id !== comparisonB.id &&
        comparisonA.id !== focal.id && comparisonB.id !== focal.id;
    // A third person who already stands in the chart, or in every exchange of it, adds no row
    const third = showExchanges && comparisonC && ![comparisonA.id, comparisonB.id, focal.id].includes(comparisonC.id) ? comparisonC : null;
    setExchangeLayout(Boolean(showExchanges), third);
    let chart = document.getElementById('comparison-exchanges');
    let details = document.getElementById('comparison-metrics-details');
    if (showExchanges) {
        if (!chart) {
            chart = document.createElement('section');
            chart.id = 'comparison-exchanges';
            resultsContainer.prepend(chart);
        }
        if (!details) {
            details = document.createElement('details');
            details.id = 'comparison-metrics-details';
            const summary = document.createElement('summary');
            details.append(summary, resultsContainer.querySelector('.comparison-panels'), document.getElementById('comparison-overlap'));
            resultsContainer.append(details);
        }
        // The panels hold two persons, a third stands in the chart only
        details.querySelector('summary').textContent = `Themen, Orte und Sprachen: ${comparisonA.name} und ${comparisonB.name}`;
        chart.hidden = false;
        const compared = [comparisonA, comparisonB, ...(third ? [third] : [])];
        const temporal = state.filters.temporal && !state.filters.temporal.undated ? state.filters.temporal : null;
        const index = initialExchanges || indexExchanges(getFilteredLetters(), {
            pairs: compared.map(person => [focal.id, person.id])
        });
        const rows = compared.map(person => ({
            centreName: focal.name,
            partnerName: person.name,
            label: focal.name + ' ↔ ' + person.name,
            byYear: exchangeYears(index, focal.id, person.id)
        }));
        const holding = datasetYears();
        renderExchangeYearChart(chart, {
            rows, selectedYear: chartYear ?? state.filters.year ?? undefined,
            // A chosen period is the axis, also where nobody wrote: an empty year is an answer
            span: temporal ? [temporal.min, temporal.max] : null,
            bounds: holding && [holding.min, holding.max],
            onPeriod: setPeriod,
            onSelectYear: year => {
                chartYear = year;
                changeUrl?.();
                // A list of another year would stand under the numbers of this one
                if (shownEvidence()) {
                    const focused = document.activeElement;
                    setDrawerOpen(false);
                    focused?.focus();
                }
            },
            onOpenLetters: (letters, {label, year, period}) => {
                if (!chart.contains(document.activeElement)) chart.querySelector('select, button')?.focus();
                openLetterEvidence(label + ', ' + (period ?? year ?? 'ohne eindeutiges Jahr'), letters);
            }
        });
    } else {
        if (chart) chart.hidden = true;
        if (details) {
            resultsContainer.append(details.querySelector('.comparison-panels'), document.getElementById('comparison-overlap'));
            details.remove();
        }
    }
    resultsContainer.classList.remove('hidden');
    placeholder.classList.add('hidden');
}

/**
 * Renders metrics for a panel
 */
function renderComparisonMetrics(side, metrics, letterCount) {
    const container = document.getElementById(`comparison-metrics-${side}`);
    if (!container) return;

    let html = `
        <div class="comparison-metric">
            <span class="metric-value">${metrics.count.toLocaleString('de-DE')}</span>
            <span class="metric-label">Briefe</span>
        </div>
    `;

    // Show letters button if there are letters
    if (letterCount > 0) {
        html += `
            <button class="btn btn-show-letters" data-side="${side}">
                <i class="fas fa-list"></i> Briefe anzeigen
            </button>
        `;
    }

    const undated = metrics.withoutYear ? `${plural(metrics.withoutYear, 'Brief', 'Briefe')} ohne eindeutiges Jahr` : '';
    if (metrics.yearRange || undated) {
        html += `
            <div class="comparison-metric">
                ${metrics.yearRange ? `<span class="metric-value">${metrics.yearRange.min}–${metrics.yearRange.max}</span>` : ''}
                <span class="metric-label">${metrics.yearRange ? ['Zeitraum', undated].filter(Boolean).join(', dazu ') : undated}</span>
            </div>
        `;
    }

    if (metrics.topPlaces.length > 0) {
        html += `
            <div class="comparison-metric-list">
                <span class="metric-label">Top-Orte</span>
                <ul>
                    ${metrics.topPlaces.map(p =>
                        `<li>${escapeHtml(p.name)} <span class="metric-count">(${fmt(p.count)})</span></li>`
                    ).join('')}
                </ul>
            </div>
        `;
    }

    if (metrics.topTopics.length > 0) {
        html += `
            <div class="comparison-metric-list">
                <span class="metric-label">Top-Themen</span>
                <ul>
                    ${metrics.topTopics.map(t =>
                        `<li>${escapeHtml(t.name)} <span class="metric-count">(${fmt(t.count)})</span></li>`
                    ).join('')}
                </ul>
            </div>
        `;
    }

    const langEntries = Object.entries(metrics.languages);
    if (langEntries.length > 0) {
        html += `
            <div class="comparison-metric-list">
                <span class="metric-label">Sprachen</span>
                <ul>
                    ${langEntries.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([code, count]) =>
                        `<li>${escapeHtml(languageLabel(code))} <span class="metric-count">(${fmt(count)})</span></li>`
                    ).join('')}
                </ul>
            </div>
        `;
    }

    container.innerHTML = html;

    // Add click handler for show letters button
    const showBtn = container.querySelector('.btn-show-letters');
    if (showBtn) {
        showBtn.addEventListener('click', () => {
            const side = showBtn.dataset.side;
            showComparisonLetters(side);
        });
    }
}

/**
 * Shows letters from a comparison side in Letters View
 */
function showComparisonLetters(side) {
    if (!comparisonData) return;

    const letters = side === 'a' ? comparisonData.lettersA : comparisonData.lettersB;
    const item = side === 'a' ? comparisonA : comparisonB;

    if (letters.length === 0) return;

    // Set appropriate filter based on mode
    if (comparisonMode === 'persons') {
        applyPersonFilter(item.id);
    } else if (comparisonMode === 'places') {
        applyPlaceFilter(item.id);
    } else if (comparisonMode === 'periods') {
        setPeriod(item.from, item.to);
    }

    // Switch to letters view
    switchView('letters');
}

/**
 * Renders overlap section
 */
function renderComparisonOverlap({ overlap, lettersA, lettersB, withoutYear }) {
    const container = document.getElementById('comparison-overlap-content');
    if (!container) return;

    let html = '';

    // Find common letter IDs for clickable link
    const setA = new Set(lettersA.map(l => l.id));
    const commonLetterIds = lettersB.filter(l => setA.has(l.id)).map(l => l.id);

    if (overlap.commonLetters > 0) {
        html += `
            <div class="overlap-item overlap-clickable" id="overlap-common-letters">
                <i class="fas fa-envelope"></i>
                <span>${overlap.commonLetters} gemeinsame Briefe</span>
                <i class="fas fa-arrow-right overlap-arrow"></i>
            </div>
        `;
    }

    if (overlap.timeOverlap) {
        html += `
            <div class="overlap-item">
                <i class="fas fa-clock"></i>
                <span>Zeitliche Überlappung: ${overlap.timeOverlap.from}–${overlap.timeOverlap.to}</span>
            </div>
        `;
    }

    if (overlap.commonPersons.length) {
        const people = state.getIndices().persons;
        const names = overlap.commonPersons.map(id => escapeHtml(people?.[id]?.name || id));
        const count = plural(names.length, 'gemeinsamer Korrespondent', 'gemeinsame Korrespondenten');
        html += `
            <div class="overlap-item">
                <i class="fas fa-users"></i>
                ${names.length === 1
                    ? `<span>${count} <strong class="common-person">${names[0]}</strong></span>`
                    : `<details><summary>${count}</summary><ul>${names.map(name => `<li class="common-person">${name}</li>`).join('')}</ul></details>`}
            </div>
        `;
    }

    if (overlap.commonTopics.length > 0) {
        html += `
            <div class="overlap-item overlap-topics">
                <i class="fas fa-tags"></i>
                <span>${overlap.commonTopics.length} gemeinsame Themen:</span>
                <div class="overlap-tags">
                    ${overlap.commonTopics.slice(0, 10).map(t =>
                        `<span class="overlap-tag">${escapeHtml(t)}</span>`
                    ).join('')}
                    ${overlap.commonTopics.length > 10 ? `<span class="overlap-more">+${overlap.commonTopics.length - 10} weitere</span>` : ''}
                </div>
            </div>
        `;
    }

    if (!html) {
        html = '<p class="overlap-none">Keine direkten Überschneidungen gefunden</p>';
    }
    if (withoutYear) {
        html += `<p class="metric-label">${withoutYear === 1 ? '1 Brief ohne eindeutiges Jahr steht' : `${plural(withoutYear, 'Brief', 'Briefe')} ohne eindeutiges Jahr stehen`} in keinem der beiden Zeiträume.</p>`;
    }

    container.innerHTML = html;

    // Add click handler for common letters
    const commonLettersEl = container.querySelector('#overlap-common-letters');
    if (commonLettersEl && commonLetterIds.length > 0) {
        commonLettersEl.addEventListener('click', () => {
            const ids = new Set(commonLetterIds);
            openLetterEvidence('Gemeinsame Briefe', getFilteredLetters().filter(l => ids.has(l.id)));
        });
    }
}

/**
 * Initializes the search field of one side as combobox; bound once, reads mode and index on each search
 */
function setupComparisonAutocomplete(side) {
    const input = document.getElementById(`comparison-input-${side}`);
    const dropdown = document.getElementById(`comparison-dropdown-${side}`);
    if (!input || !dropdown) return;

    input.setAttribute('aria-label', `Auswahl ${side.toUpperCase()} suchen`);
    if (side === 'c') {
        input.setAttribute('aria-label', 'Dritte Person suchen');
        input.addEventListener('input', () => { if (!input.value && comparisonC) selectComparisonItem('c', null); });
    }
    // The letter count tells apart names a source spells in two ways
    const combobox = bindCombobox(input, dropdown, {
        onSelect: item => selectComparisonItem(side, { id: item.id, name: item.name }),
        count: item => `${plural(item.count, 'Brief', 'Briefe')}${selectionCounts() ? ' in der Auswahl' : ''}`
    });

    // A typed period is taken on Enter; persons and places come from the list
    input.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || comparisonMode !== 'periods') return;
        e.preventDefault();
        const period = parsePeriod(input.value);
        input.setCustomValidity(period ? '' : 'Bitte zwei Jahre eingeben, etwa 1919-1933.');
        if (period) selectComparisonItem(side, period); else input.reportValidity();
    });
    input.addEventListener('input', () => input.setCustomValidity(''));

    const debouncedSearch = debounce((query) => {
        if (query.length < 2 || comparisonMode === 'periods') {
            combobox.hide();
            return;
        }

        const dataIndices = getIndices();
        const inSelection = selectionCounts();
        const entries = (comparisonMode === 'persons' ? personIndexEntries(dataIndices) : placeIndexEntries(dataIndices))
            .map(entry => (inSelection ? { ...entry, count: inSelection.get(entry.id) || 0 } : entry));
        const results = entries
            .filter(e => e.name && nameMatches(e.name, query))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        combobox.show(results);
    }, 200);

    input.addEventListener('input', () => debouncedSearch(input.value));
}
