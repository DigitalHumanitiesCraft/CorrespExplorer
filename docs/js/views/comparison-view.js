// Comparison View
// Side-by-side comparison of persons, periods, or places

import { findEgo } from './network-view.js';
import { renderExchangeYearChart } from './exchange-year-chart.js';
import { languageLabel } from '../constants.js';
import { closeModal, debounce, escapeHtml, isKnownPlace, letterSenders, letterRecipients, openModal, personKey, placeKey } from '../utils.js';
import { formatDateWithPrecision, plural } from '../formatters.js';
import { elements } from '../dom-cache.js';
import { state } from '../state-manager.js';
import { bindCombobox } from './view-support.js';

// A letter involves a person as sender or as any of its recipients
function involves(letter, key) {
    return letterSenders(letter).some(p => personKey(p) === key) || letterRecipients(letter).some(r => personKey(r) === key);
}

/**
 * First and last year of the dataset, from the letters themselves. Years the parser withheld as
 * implausible are null and stay out, so a slip of the source does not stretch the periods.
 */
function datasetYears() {
    const years = state.getAllLetters().map(l => l.year).filter(Number.isInteger);
    if (years.length === 0) return null;
    return { min: Math.min(...years), max: Math.max(...years) };
}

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

function exchangedWith(letter, centreKey, partnerKey) {
    const senders = letterSenders(letter).map(personKey);
    const recipients = letterRecipients(letter).map(personKey);
    return (senders.includes(centreKey) && recipients.includes(partnerKey)) ||
        (senders.includes(partnerKey) && recipients.includes(centreKey));
}

export function restoreComparison(params) {
    const mode = params.get('compareMode');
    comparisonMode = ['places', 'periods'].includes(mode) ? mode : 'persons';
    const index = state.getIndices();
    const entries = comparisonMode === 'places' ? placeIndexEntries(index) : personIndexEntries(index);
    const resolve = key => comparisonMode === 'periods' ? parsePeriod(key) : entries.find(p => p.id === key) || null;
    comparisonA = resolve(params.get('compareA'));
    comparisonB = resolve(params.get('compareB'));
    const value = params.get('compareYear');
    chartYear = /^\d{1,4}$/.test(value || '') ? Number(value) : undefined;
    return comparisonMode;
}

export function writeComparisonParams(params) {
    if (comparisonMode !== 'persons') params.set('compareMode', comparisonMode);
    if (comparisonA) params.set('compareA', comparisonA.id);
    if (comparisonB) params.set('compareB', comparisonB.id);
    if (Number.isInteger(chartYear)) params.set('compareYear', String(chartYear));
}

export function setComparisonPersons(a, b) {
    comparisonMode = 'persons';
    comparisonA = a;
    comparisonB = b;
    chartYear = state.filters.year ?? undefined;
}

// External dependencies - injected via init
let getFilteredLetters = null;
let getIndices = null;
let getMeta = null;
let applyPersonFilter = null;
let applyPlaceFilter = null;
let applyFilters = null;
let switchView = null;
let showLetterDetail = null;
let renderLanguageKey = null;

/**
 * Initialize comparison view with external dependencies
 * @param {Object} deps - External dependencies from explore.js
 */
export function initComparisonView(deps) {
    changeUrl = deps.onVariantChange;
    getFilteredLetters = deps.getFilteredLetters;
    getIndices = deps.getIndices;
    getMeta = deps.getMeta;
    applyPersonFilter = deps.applyPersonFilter;
    applyPlaceFilter = deps.applyPlaceFilter;
    applyFilters = deps.applyFilters;
    switchView = deps.switchView;
    showLetterDetail = deps.showLetterDetail;
    renderLanguageKey = deps.renderLanguageKey;
}

/**
 * Persons of the index with their key and letter count; parser and preprocessing name the counts differently
 */
function personIndexEntries(dataIndices) {
    return Object.entries(dataIndices.persons || {}).map(([key, p]) => ({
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
    return Object.entries(dataIndices.places || {}).map(([key, p]) => ({
        id: key,
        name: p.name || key,
        count: p.letter_count || 0
    }));
}

/**
 * Builds comparison data for two elements
 */
function buildComparisonData(mode, itemA, itemB) {
    const letters = getFilteredLetters();

    let lettersA = [];
    let lettersB = [];

    if (mode === 'persons') {
        lettersA = letters.filter(l => involves(l, itemA.id));
        lettersB = letters.filter(l => involves(l, itemB.id));
    } else if (mode === 'periods') {
        lettersA = letters.filter(l =>
            l.year >= itemA.from && l.year <= itemA.to
        );
        lettersB = letters.filter(l =>
            l.year >= itemB.from && l.year <= itemB.to
        );
    } else if (mode === 'places') {
        lettersA = letters.filter(l => placeKey(l.place_sent) === itemA.id);
        lettersB = letters.filter(l => placeKey(l.place_sent) === itemB.id);
    }

    const metricsA = calculateComparisonMetrics(lettersA);
    const metricsB = calculateComparisonMetrics(lettersB);
    const overlap = findComparisonOverlap(lettersA, lettersB);

    return { metricsA, metricsB, overlap, lettersA, lettersB };
}

/**
 * Calculates metrics for a set of letters
 */
function calculateComparisonMetrics(letters) {
    if (letters.length === 0) {
        return {
            count: 0,
            yearRange: null,
            topPlaces: [],
            topTopics: [],
            topCorrespondents: [],
            languages: {}
        };
    }

    // Time range
    const years = letters.map(l => l.year).filter(y => y);
    const yearRange = years.length > 0
        ? { min: Math.min(...years), max: Math.max(...years) }
        : null;

    // Top places; a placeholder for an unknown place is no place (isKnownPlace)
    const placeCounts = new Map();
    for (const letter of letters) {
        if (letter.place_sent?.name && isKnownPlace(letter.place_sent)) {
            const key = placeKey(letter.place_sent);
            const entry = placeCounts.get(key) || { name: letter.place_sent.name, count: 0 };
            entry.count++;
            placeCounts.set(key, entry);
        }
    }
    const topPlaces = Array.from(placeCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    // Top topics
    const topicCounts = new Map();
    for (const letter of letters) {
        for (const subject of letter.mentions?.subjects || []) {
            const key = subject.label || subject.uri;
            topicCounts.set(key, (topicCounts.get(key) || 0) + 1);
        }
    }
    const topTopics = Array.from(topicCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    // Top correspondents
    const personCounts = new Map();
    for (const letter of letters) {
        if (letter.sender?.name) {
            const key = personKey(letter.sender);
            const entry = personCounts.get(key) || { name: letter.sender.name, count: 0 };
            entry.count++;
            personCounts.set(key, entry);
        }
        for (const recipient of letterRecipients(letter)) {
            if (!recipient?.name) continue;
            const key = personKey(recipient);
            const entry = personCounts.get(key) || { name: recipient.name, count: 0 };
            entry.count++;
            personCounts.set(key, entry);
        }
    }
    const topCorrespondents = Array.from(personCounts.values())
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
        topPlaces,
        topTopics,
        topCorrespondents,
        languages
    };
}

/**
 * Finds overlap between two sets of letters
 */
function findComparisonOverlap(lettersA, lettersB) {
    // Common letter IDs
    const idsA = new Set(lettersA.map(l => l.id));
    const idsB = new Set(lettersB.map(l => l.id));
    const commonIds = [...idsA].filter(id => idsB.has(id));

    // Common topics
    const topicsA = new Set();
    const topicsB = new Set();
    for (const letter of lettersA) {
        for (const s of letter.mentions?.subjects || []) {
            topicsA.add(s.label || s.uri);
        }
    }
    for (const letter of lettersB) {
        for (const s of letter.mentions?.subjects || []) {
            topicsB.add(s.label || s.uri);
        }
    }
    const commonTopics = [...topicsA].filter(t => topicsB.has(t));

    // Common correspondents
    const personsA = new Set();
    const personsB = new Set();
    for (const letter of lettersA) {
        if (letter.sender?.id) personsA.add(letter.sender.id);
        letterRecipients(letter).forEach(r => { if (r?.id) personsA.add(r.id); });
    }
    for (const letter of lettersB) {
        if (letter.sender?.id) personsB.add(letter.sender.id);
        letterRecipients(letter).forEach(r => { if (r?.id) personsB.add(r.id); });
    }
    const commonPersons = [...personsA].filter(p => personsB.has(p));

    // Time overlap
    const yearsA = lettersA.map(l => l.year).filter(y => y);
    const yearsB = lettersB.map(l => l.year).filter(y => y);
    let timeOverlap = null;
    if (yearsA.length > 0 && yearsB.length > 0) {
        const overlapStart = Math.max(Math.min(...yearsA), Math.min(...yearsB));
        const overlapEnd = Math.min(Math.max(...yearsA), Math.max(...yearsB));
        if (overlapStart <= overlapEnd) {
            timeOverlap = { from: overlapStart, to: overlapEnd };
        }
    }

    return {
        commonLetters: commonIds.length,
        commonTopics,
        commonPersons: commonPersons.length,
        timeOverlap
    };
}

/**
 * Renders the comparison view
 */
function selectInitialExchanges() {
    if (comparisonMode !== 'persons' || comparisonA || comparisonB) return;
    const focal = getComparisonCentre();
    if (!focal) return;
    const counts = new Map();
    for (const letter of getFilteredLetters()) {
        const senders = letterSenders(letter);
        const recipients = letterRecipients(letter);
        const partners = [
            ...(senders.some(p => personKey(p) === focal.id) ? recipients : []),
            ...(recipients.some(p => personKey(p) === focal.id) ? senders : [])
        ];
        const seen = new Set();
        for (const partner of partners) {
            const id = personKey(partner);
            if (!id || id === focal.id || seen.has(id)) continue;
            seen.add(id);
            const entry = counts.get(id) || {id, name: partner.name || id, count: 0};
            entry.count++;
            counts.set(id, entry);
        }
    }
    const ranked = [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    if (ranked.length >= 2) {
        [comparisonA, comparisonB] = ranked;
        changeUrl?.();
    }
}

export function renderComparison() {
    const container = document.getElementById('comparison-view');
    if (!container) return;

    // The view has no sidebar of its own; the shared key is its language filter (rule 2)
    selectInitialExchanges();
    renderLanguageKey?.(document.getElementById('comparison-key'));
    setupComparisonModeSelector();
    renderComparisonQuickSelect();
    updatePeriodInputHint();
    document.getElementById('comparison-input-a').value = comparisonA?.name || '';
    document.getElementById('comparison-input-b').value = comparisonB?.name || '';
    if (!comparisonAutocompleteReady) {
        setupComparisonAutocomplete('a');
        setupComparisonAutocomplete('b');
        comparisonAutocompleteReady = true;
    }

    if (comparisonA && comparisonB) {
        renderComparisonResults();
    } else {
        setExchangeLayout(false);
        document.getElementById('comparison-results')?.classList.add('hidden');
        document.getElementById('comparison-placeholder')?.classList.remove('hidden');
    }
}

/**
 * Initializes mode selection
 */
function setExchangeLayout(active) {
    const container = document.getElementById('comparison-view');
    container.dataset.exchangeLayout = String(active);
    ['comparison-quick-a', 'comparison-quick-b', 'comparison-key'].forEach(id =>
        document.getElementById(id)?.classList.toggle('hidden', active)
    );
    container.querySelector('.view-header__title').textContent = active ? 'Zwei Briefwechsel im Vergleich' :
        {persons: 'Zwei Personen im Vergleich', places: 'Zwei Orte im Vergleich', periods: 'Zwei Zeiträume im Vergleich'}[comparisonMode];
}

function setupComparisonModeSelector() {
    const buttons = document.querySelectorAll('.comparison-mode-btn');
    const markActive = (active) => buttons.forEach(b => {
        b.classList.toggle('active', b === active);
        b.setAttribute('aria-pressed', String(b === active));
    });
    buttons.forEach(btn => {
        if (btn.dataset.mode === comparisonMode) markActive(btn);
        btn.onclick = () => {
            if (comparisonMode === btn.dataset.mode) return;
            chartYear = undefined;
            comparisonMode = btn.dataset.mode;
            comparisonA = null;
            comparisonB = null;
            markActive(btn);
            setExchangeLayout(false);
            renderComparisonQuickSelect();
            document.getElementById('comparison-results')?.classList.add('hidden');
            document.getElementById('comparison-placeholder')?.classList.remove('hidden');
            const inputA = document.getElementById('comparison-input-a');
            const inputB = document.getElementById('comparison-input-b');
            if (inputA) inputA.value = '';
            if (inputB) inputB.value = '';
            updatePeriodInputHint();
            renderComparison();
            changeUrl?.();
        };
    });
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
function renderComparisonResults() {
    const resultsContainer = document.getElementById('comparison-results');
    const placeholder = document.getElementById('comparison-placeholder');

    if (!resultsContainer || !comparisonA || !comparisonB) return;

    comparisonData = buildComparisonData(
        comparisonMode, comparisonA, comparisonB
    );
    const { metricsA, metricsB, overlap, lettersA, lettersB } = comparisonData;

    document.getElementById('comparison-title-a').textContent = comparisonA.name;
    document.getElementById('comparison-title-b').textContent = comparisonB.name;

    renderComparisonMetrics('a', metricsA, lettersA.length);
    renderComparisonMetrics('b', metricsB, lettersB.length);
    renderComparisonOverlap(overlap, lettersA, lettersB);

    const focal = comparisonMode === 'persons' && getComparisonCentre();
    const showExchanges = focal && comparisonA.id !== comparisonB.id &&
        comparisonA.id !== focal.id && comparisonB.id !== focal.id;
    setExchangeLayout(Boolean(showExchanges));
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
            summary.textContent = 'Alle Briefe der beiden Personen vergleichen';
            details.append(summary, resultsContainer.querySelector('.comparison-panels'), document.getElementById('comparison-overlap'));
            resultsContainer.append(details);
        }
        chart.hidden = false;
        const rows = [comparisonA, comparisonB].map((person, index) => ({
            label: focal.name + ' ↔ ' + person.name,
            letters: (index ? lettersB : lettersA).filter(l => exchangedWith(l, focal.id, person.id))
        }));
        renderExchangeYearChart(chart, {
            rows, selectedYear: chartYear ?? state.filters.year ?? undefined,
            onSelectYear: year => { chartYear = year; changeUrl?.(); },
            onOpenLetters: (letters, {label, year}) => {
                if (!chart.contains(document.activeElement)) chart.querySelector('select, button')?.focus();
                showComparisonLetterDialog(letters, label + ', ' + (year ?? 'ohne eindeutiges Jahr'));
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

    if (metrics.yearRange) {
        html += `
            <div class="comparison-metric">
                <span class="metric-value">${metrics.yearRange.min}–${metrics.yearRange.max}</span>
                <span class="metric-label">Zeitraum</span>
            </div>
        `;
    }

    if (metrics.topPlaces.length > 0) {
        html += `
            <div class="comparison-metric-list">
                <span class="metric-label">Top-Orte</span>
                <ul>
                    ${metrics.topPlaces.map(p =>
                        `<li>${escapeHtml(p.name)} <span class="metric-count">(${p.count})</span></li>`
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
                        `<li>${escapeHtml(t.name)} <span class="metric-count">(${t.count})</span></li>`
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
                        `<li>${escapeHtml(languageLabel(code))} <span class="metric-count">(${count})</span></li>`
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
        // For periods, set the year range slider
        const slider = elements.getById('year-range-slider');
        if (slider && slider.noUiSlider) {
            slider.noUiSlider.set([item.from, item.to]);
        }
        applyFilters();
    }

    // Switch to letters view
    switchView('letters');
}

/**
 * Renders overlap section
 */
function renderComparisonOverlap(overlap, lettersA, lettersB) {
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

    if (overlap.commonPersons > 0) {
        html += `
            <div class="overlap-item">
                <i class="fas fa-users"></i>
                <span>${plural(overlap.commonPersons, 'gemeinsamer Korrespondent', 'gemeinsame Korrespondenten')}</span>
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

    container.innerHTML = html;

    // Add click handler for common letters
    const commonLettersEl = container.querySelector('#overlap-common-letters');
    if (commonLettersEl && commonLetterIds.length > 0) {
        commonLettersEl.addEventListener('click', () => {
            const ids = new Set(commonLetterIds);
            showComparisonLetterDialog(getFilteredLetters().filter(l => ids.has(l.id)), 'Gemeinsame Briefe');
        });
    }
}

/**
 * Shows modal with common letters
 */
function showComparisonLetterDialog(letters, title) {
    if (letters.length === 0) return;

    // Create modal content
    let html = `
        <div class="modal-header">
            <h3 id="common-letters-modal-title">${escapeHtml(title)} (${letters.length})</h3>
            <button class="modal-close" aria-label="Schließen">&times;</button>
        </div>
        <div class="modal-body">
            <div class="common-letters-list">
    `;

    for (const [index, letter] of letters.entries()) {
        const sender = letterSenders(letter).map(p => p?.name).filter(Boolean).join(', ') || 'Unbekannt';
        const recipient = letterRecipients(letter).map(p => p?.name).filter(Boolean).join(', ') || 'Unbekannt';
        const place = letter.place_sent?.name || '';

        html += `
            <div class="common-letter-item" role="button" tabindex="0" data-letter-id="${escapeHtml(letter.id)}" data-index="${index}">
                <span class="common-letter-date">${formatDateWithPrecision(letter)}</span>
                <span class="common-letter-sender">${escapeHtml(sender)}</span>
                <i class="fas fa-arrow-right"></i>
                <span class="common-letter-recipient">${escapeHtml(recipient)}</span>
                ${place ? `<span class="common-letter-place">(${escapeHtml(place)})</span>` : ''}
            </div>
        `;
    }


    html += `
            </div>
        </div>
    `;

    // One dialog element, rebuilt per opening; openModal binds close button and backdrop
    document.getElementById('common-letters-modal')?.remove();
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'common-letters-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'common-letters-modal-title');
    modal.innerHTML = `<div class="modal-content modal-lg">${html}</div>`;
    document.body.appendChild(modal);
    openModal(modal);

    // Click on letter opens detail
    modal.querySelectorAll('.common-letter-item').forEach(item => {
        item.addEventListener('click', () => {
            const letter = letters[Number(item.dataset.index)];
            if (letter) {
                closeModal(modal);
                showLetterDetail(letter);
            }
        });
    });
}

/**
 * Initializes the search field of one side as combobox; bound once, reads mode and index on each search
 */
function setupComparisonAutocomplete(side) {
    const input = document.getElementById(`comparison-input-${side}`);
    const dropdown = document.getElementById(`comparison-dropdown-${side}`);
    if (!input || !dropdown) return;

    input.setAttribute('aria-label', `Auswahl ${side.toUpperCase()} suchen`);
    // The letter count tells apart names a source spells in two ways
    const combobox = bindCombobox(input, dropdown, {
        onSelect: item => selectComparisonItem(side, { id: item.id, name: item.name }),
        count: item => `${item.count.toLocaleString('de-DE')} Briefe`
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
        const lowerQuery = query.toLowerCase();
        const entries = comparisonMode === 'persons' ? personIndexEntries(dataIndices) : placeIndexEntries(dataIndices);
        const results = entries
            .filter(e => e.name && e.name.toLowerCase().includes(lowerQuery))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        combobox.show(results);
    }, 200);

    input.addEventListener('input', () => debouncedSearch(input.value));
}
