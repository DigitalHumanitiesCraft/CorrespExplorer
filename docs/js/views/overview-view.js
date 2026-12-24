// Start view: the dashboard of the dataset and, in the sidebar above the filters, what the dataset
// is and where it comes from. The dashboard shows time by language and the map large, beside them
// the most frequent persons and subjects by name and the transmission. Every part sets the same
// filters as the sidebar, shows the letters of every filter but its own (so a choice stands out
// among the others instead of leaving its part alone with itself, the rule of the topics view),
// keeps the whole dataset pale behind them and marks what is chosen in the selection colour. Its
// label opens the view in full. Colour means language and stands in the time figure alone; the
// other parts are of one neutral tone and take the colour of a language only while it is chosen.

import { LETTER_FEATURES, LANGUAGE_COLORS, LANGUAGE_LABELS, NO_LANGUAGE, isRestLanguage } from '../constants.js';
import { safeUrl, datedYearRange, axisYear, placeKey, letterParties, namedPersons, lettersWithUnnamed, isKnownPlace, placeCoordinates } from '../utils.js';
import { state } from '../state-manager.js';
import { formatNumber as number, unnamedNote } from '../formatters.js';
import { readTokens } from './view-support.js';
import { findEgo, buildEgoNetwork } from '../network-model.js';
import { subjectProfiles, topEntries } from './topics-view.js';
import { loadLand, mapFrame, frameProjection, landPath } from '../mini-figures.js';
import { countOf, renderLanguageKey, languageColor, languageCategory, CHOOSABLE, OVER_MARK } from '../selection-ui.js';

let deps = {};

const SVG_NS = 'http://www.w3.org/2000/svg';
const ofLetters = (n, total) => countOf(n, total, total === 1 ? 'Brief' : 'Briefe', 'Briefen');
const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

// A map is drawn where at least this share of the letters with a known place can stand on it;
// below that, the most frequent places stand by name
const MAP_SHARE = 0.5;
// The transmission statements of a letter record, as the start page names them; shown only where
// the dataset carries at least two, since a single share is no figure
const DASH_FEATURES = ['postmark', 'address', 'records', 'dateInferred', 'placeInferred'];
const ROW_HEIGHT = 24;
// Width of a handle of the period, and the reach within which the pointer grabs it
const HANDLE = 8;
// At most this many rows of subjects, and of persons or places by name, so a tall screen gives them
// room, not number
const NAMED_PLACES = 4;
const SUBJECTS_NOTE = 'Die häufigsten Themen mit ihren Briefen je Jahr und insgesamt.';
const LANGUAGE_NAMES = new Set(Object.values(LANGUAGE_LABELS));
const ROW_LIMIT = { subject: 5, name: 10 };

/**
 * @param {Object} dependencies
 * @param {Function} dependencies.getAllLetters
 * @param {Function} dependencies.getFilteredLetters
 * @param {Function} dependencies.getFilterState
 * @param {Function} dependencies.getCorpusSummary - summarizeCorpus() of the whole dataset
 * @param {Function} dependencies.getCorpusQuality - datasetQuality() of the whole dataset
 * @param {Function} dependencies.togglePerson
 * @param {Function} dependencies.togglePlace
 * @param {Function} dependencies.toggleSubject
 * @param {Function} dependencies.toggleLanguage
 * @param {Function} dependencies.toggleFeature
 * @param {Function} dependencies.setYearRange
 * @param {Function} dependencies.releaseYears
 * @param {Function} dependencies.isViewAvailable
 * @param {Function} dependencies.switchView
 */
export function initOverviewView(dependencies) {
    deps = dependencies;
}

// Pure parts, exported for the tests

/**
 * The short name of a licence from its address, else the text of the source
 * @param {string|null} url
 * @param {string|null} text
 * @returns {string|null}
 */
export function licenceName(url, text) {
    const address = typeof url === 'string' ? url : '';
    const cc = /creativecommons\.org\/licenses\/([a-z]+(?:-[a-z]+)*)\/(\d+(?:\.\d+)?)/i.exec(address);
    if (cc) return `CC ${cc[1].toUpperCase()} ${cc[2]}`;
    if (/creativecommons\.org\/publicdomain\/zero\//i.test(address)) return 'CC0';
    if (/creativecommons\.org\/publicdomain\/mark\//i.test(address)) return 'Public Domain Mark';
    return text?.trim() || null;
}

/**
 * One sentence on a holding that keeps mostly one side of the exchanges of its central person, so
 * nobody reads the missing side as silence. Stated when the letters of more than half of the
 * correspondents all go the same way.
 * @param {{toCentre: number, fromCentre: number}[]} partners - correspondents of the centre
 * @param {string} name - of the central person
 * @returns {string} empty when both sides are present
 */
export function oneSidedNote(partners, name) {
    const only = [
        ['an', partners.filter(p => p.toCentre > 0 && p.fromCentre === 0).length],
        ['von', partners.filter(p => p.fromCentre > 0 && p.toCentre === 0).length]
    ].sort((a, b) => b[1] - a[1])[0];
    if (!partners.length || only[1] * 2 <= partners.length) return '';
    return `Bei ${number(only[1])} der ${number(partners.length)} Briefpartner enthält der Bestand nur die Briefe ${only[0]} ${String(name).split(',')[0]}.`;
}

/**
 * Letters per known sending place; a placeholder such as "Unbekannt" is no place
 * @param {Array} letters
 * @param {Object} [placesIndex] - dataIndices.places, the fallback for coordinates
 * @returns {Map<string, {key: string, name: string, count: number, lat: number|null, lon: number|null}>}
 */
export function placeCounts(letters, placesIndex) {
    const places = new Map();
    for (const letter of letters) {
        const place = letter.place_sent;
        if (!isKnownPlace(place)) continue;
        const key = placeKey(place);
        let entry = places.get(key);
        if (!entry) {
            entry = { key, name: place.name || key, count: 0, lat: null, lon: null };
            places.set(key, entry);
        }
        if (entry.lat === null) Object.assign(entry, placeCoordinates(place, placesIndex));
        entry.count++;
    }
    return places;
}

/**
 * The category a letter has in the charts: its language, the grey rest, or none
 * @param {Object} letter
 * @returns {string}
 */
export function languageKey(letter) {
    const code = letter.language?.code || NO_LANGUAGE;
    return code !== NO_LANGUAGE && isRestLanguage(code) ? 'other' : code;
}

/**
 * Letters per year and language category
 * @param {Array} letters
 * @returns {Map<number, Map<string, number>>}
 */
export function yearLanguageCounts(letters) {
    const years = new Map();
    for (const letter of letters) {
        const year = axisYear(letter);
        if (!year) continue;
        if (!years.has(year)) years.set(year, new Map());
        const stack = years.get(year);
        const key = languageKey(letter);
        stack.set(key, (stack.get(key) || 0) + 1);
    }
    return years;
}

/**
 * Letters per person and year, each letter once per person
 * @param {Array} letters
 * @returns {Map<string, Map<number, number>>}
 */
export function personYearCounts(letters) {
    const persons = new Map();
    for (const letter of letters) {
        const year = axisYear(letter);
        if (!year) continue;
        for (const key of letterParties(letter).keys()) {
            if (!persons.has(key)) persons.set(key, new Map());
            const years = persons.get(key);
            years.set(year, (years.get(year) || 0) + 1);
        }
    }
    return persons;
}

// The dataset-level model of the dashboard, built once per dataset
let model = null;

function buildModel(all) {
    const years = yearLanguageCounts(all);
    const totals = new Map([...years].map(([year, stack]) => [year, [...stack.values()].reduce((a, b) => a + b, 0)]));
    const yearList = [...totals.keys()];
    const hasLanguages = all.some(letter => letter.language?.code);
    const languageTotals = new Map();
    all.forEach(letter => {
        const key = languageKey(letter);
        languageTotals.set(key, (languageTotals.get(key) || 0) + 1);
    });
    // Most frequent language at the bottom of every column, as in the timeline
    const languageOrder = [...languageTotals.entries()].sort((a, b) => b[1] - a[1]).map(([key]) => key);

    // The person on at least half of all letters, as every view takes it
    const centre = findEgo(all);

    const places = placeCounts(all, deps.getDataIndices().places);
    const located = [...places.values()].filter(p => p.lat !== null).sort((a, b) => b.count - a.count);
    const knownLetters = [...places.values()].reduce((sum, p) => sum + p.count, 0);
    const locatedLetters = located.reduce((sum, p) => sum + p.count, 0);
    const asMap = located.length > 0 && locatedLetters >= knownLetters * MAP_SHARE;

    const partners = centre ? buildEgoNetwork(all, centre.id).inner : [];
    const subjects = subjectProfiles(all);
    const features = LETTER_FEATURES.filter(f => DASH_FEATURES.includes(f.key))
        .map(f => ({ ...f, total: all.filter(f.test).length }))
        .filter(f => f.total > 0);

    return {
        letters: all,
        years: totals,
        first: yearList.length ? Math.min(...yearList) : null,
        last: yearList.length ? Math.max(...yearList) : null,
        peak: yearList.length ? Math.max(...totals.values()) : 0,
        hasLanguages,
        languageTotals,
        languageOrder,
        centre,
        oneSided: partners.length > 1 ? oneSidedNote(partners, centre.name) : '',
        places,
        located,
        placeMax: located.length ? located[0].count : 1,
        frame: asMap ? mapFrame(located.map(p => [p.lat, p.lon, p.count])) : null,
        asMap,
        persons: deps.getCorpusSummary().persons,
        personYears: personYearCounts(all),
        subjectTotals: new Map(subjects.subjects.map(s => [s.key, s])),
        hasSubjects: subjects.subjects.length > 0,
        features
    };
}

// The letters under every filter except one dimension, which its own small view shows whole
function lettersBeside(dimension) {
    const filters = state.filters;
    const without = {
        // A person the letters only mention has no row in the list that could show the choice
        person: state.isOnlyMentioned(filters.person) ? {} : { person: null, partner: null },
        place: { place: null },
        subject: { subject: null },
        languages: { languages: null },
        time: { temporal: null, year: null },
        features: { features: null }
    }[dimension];
    // An empty language list is a set filter (no language chosen), so only null counts as unset
    const own = Object.keys(without).some(key => filters[key] !== null && filters[key] !== undefined);
    return own ? state.filterLetters({ ...filters, ...without }) : deps.getFilteredLetters();
}

// What the dashboard draws per part, kept between a filter change and a resize
const view = {
    colors: null,
    time: { cursor: null, anchor: null, drag: null, hoverHandle: null, handles: null, counts: null, filter: null },
    places: { layout: null, size: '', counts: null, cursor: -1, order: [], land: null }
};

/**
 * Figures, source and data situation of the dataset in the sidebar, the dashboard in the view
 */
export function renderOverview() {
    const meta = state.getMeta();
    if (!meta) return;
    const all = deps.getAllLetters();
    if (!model || model.letters !== all) {
        model = buildModel(all);
        document.getElementById('dash-months')?.remove();
        view.places.layout = null;
        bindDashboard();
    }
    const started = performance.now();
    renderDashboard();
    // Measured from a filter change to the redrawn dashboard; read with performance.getEntriesByName
    performance.measure('dashboard', { start: started, end: performance.now() });
}

/**
 * The facts of the holding behind the info sign of the rail, filled once the dataset is loaded
 */
export function renderDatasetFacts() {
    const meta = state.getMeta();
    if (meta) renderDatasetBlock(meta, deps.getAllLetters());
}

// The dataset block: what it is in two lines, the data situation as three thin share bars, the
// source in one or two small lines.
function renderDatasetBlock(meta, all) {
    const corpus = deps.getCorpusSummary();
    const quality = deps.getCorpusQuality();
    const title = document.getElementById('overview-title');
    if (title) title.textContent = meta.title || 'Datensatz';

    const what = document.getElementById('meta-what');
    if (what) {
        // Same period as the year slider, so a span such as 1822 to 1922 does not stretch it
        const period = datedYearRange(all) || datedYearRange(all, { includeSpans: true });
        const first = [`${number(all.length)} ${all.length === 1 ? 'Brief' : 'Briefe'}`];
        if (period?.min && period?.max) first.push(period.min === period.max ? String(period.min) : `${period.min}–${period.max}`);
        line(what, [first.join(', '), `${number(corpus.persons.size)} Personen, ${number(corpus.places.size)} Orte`]);
    }

    const shares = document.getElementById('meta-shares');
    if (shares) {
        const percent = ({ known, total }) => (total > 0 ? Math.round((known / total) * 100) : 0);
        shares.replaceChildren(...[
            [percent(quality.dates), 'der Briefe auf den Tag datiert'],
            [percent(quality.persons), 'der Personen mit Normdatensatz'],
            [percent(quality.places), 'der Orte mit Koordinaten']
        ].map(([value, text]) => {
            // Neutral tone without a judging colour (ADR-005)
            const row = element('div', 'meta-share');
            const track = element('span', 'meta-share__track');
            const fill = element('span', 'meta-share__fill');
            fill.style.width = `${value}%`;
            track.append(fill);
            row.append(track, element('span', 'meta-share__text', `${value}% ${text}`));
            return row;
        }));
    }

    // No figure shows places of receipt, so a holding without them says it once
    if (shares && all.length && !all.some(letter => letter.places_received?.length)) {
        shares.append(element('p', 'meta-share__text', 'Empfangsorte sind in dieser Quelle bei keinem Brief verzeichnet, alle Ortsangaben meinen den Absendeort.'));
    }

    const source = document.getElementById('meta-source');
    if (source) source.replaceChildren(...sourceLines(meta, all.length));
}

// Publisher; licence, source file and, for a dataset from several files, how records became
// letters; the change note of a preprocessed dataset (CC BY requires indicating changes)
function sourceLines(meta, total) {
    const tei = meta.teiHeader || {};
    const fromJson = Object.keys(tei).length > 0;
    const publisher = fromJson ? tei.publisher : (meta.publishers?.map(p => p.name).filter(Boolean).join(', ') || null);
    const licenceUrl = safeUrl(fromJson ? tei.licenceTarget : meta.licence?.url);
    const licence = licenceName(licenceUrl, fromJson ? tei.licence : meta.licence?.text);
    const fileUrl = safeUrl(fromJson ? tei.cmifUrl : meta.cmifUrl);

    const lines = [];
    if (publisher) lines.push(element('p', 'meta-source__line', publisher));
    const links = element('p', 'meta-source__line');
    const add = node => {
        if (links.childNodes.length) links.append(', ');
        links.append(node);
    };
    if (licence) add(licenceUrl ? link(licenceUrl, licence) : document.createTextNode(licence));
    if (fileUrl) add(link(fileUrl, 'CMIF-Datei'));
    if (meta.files?.total > 1) {
        let note = `${number(meta.files.loaded)} Dateien`;
        if (meta.files.records > total) note += `, ${number(meta.files.records)} Einträge zu ${number(total)} Briefen zusammengeführt`;
        if (meta.files.skipped?.length) note += `, ${number(meta.files.skipped.length)} weitere Dateien ohne Briefe`;
        add(document.createTextNode(note));
    }
    if (links.childNodes.length) lines.push(links);
    // The change note stands open in the panel of the holding, which is itself on demand (rule 4)
    if (meta.modifications) lines.push(element('p', 'meta-source__changes', `Bearbeitet: ${meta.modifications}`));
    return lines;
}

function link(href, text) {
    const a = element('a', '', text);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
}

function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function line(container, texts) {
    container.replaceChildren(...texts.map(text => element('span', 'meta-what__line', text)));
}

function svg(name, attributes = {}) {
    const el = document.createElementNS(SVG_NS, name);
    Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
}

// Wiring that holds for the whole dataset: which parts exist, the labels, pointer and keys
function bindDashboard() {
    const has = {
        time: model.years.size >= 2,
        languages: model.hasLanguages,
        persons: model.persons.size > 0,
        places: model.places.size > 0,
        subjects: model.hasSubjects,
        features: model.features.length >= 2
    };
    toggle('dash-time', false);
    toggle('dash-years-box', !has.time);
    toggle('dash-languages', !has.languages);
    toggle('dash-persons', !has.persons);
    toggle('dash-places', !has.places);
    toggle('dash-places-figure', !model.asMap);
    toggle('dash-place-rows', model.asMap);
    document.getElementById('dash-places')?.classList.toggle('dash-part--map', model.asMap);
    toggle('dash-topics', !has.subjects);
    toggle('dash-features', !has.features);
    toggle('dash-stack', !has.persons && !has.subjects && !has.features);

    const placesOpen = document.querySelector('#dash-places .dash-open');
    if (placesOpen) placesOpen.dataset.open = model.asMap && deps.isViewAvailable?.('map') ? 'map' : 'places';
    document.querySelectorAll('#dashboard .dash-open').forEach(btn => { btn.onclick = () => deps.switchView(btn.dataset.open); });

    if (!bindDashboard.done) {
        bindDashboard.done = true;
        bindTime();
        withTip(document.getElementById('dash-persons-info'), () => document.getElementById('dash-persons-note').textContent);
        withTip(document.getElementById('dash-topics-info'), () => document.getElementById('dash-topics-note').textContent);
        bindMap(document.getElementById('dash-places-figure'));
        const board = document.getElementById('dashboard');
        let frame = 0;
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                if (model && document.getElementById('overview-view')?.classList.contains('active')) renderDashboard();
            });
        });
        // The map as well: its share of the row can change while the dashboard keeps its size, and
        // the canvas then kept its old width beside an empty strip
        observer.observe(board);
        observer.observe(document.getElementById('dash-places-figure'));
    }
}

function toggle(id, hidden) {
    document.getElementById(id)?.classList.toggle('hidden', hidden);
}

function renderDashboard() {
    view.colors = readTokens({
        data: '--color-data', primary: '--color-primary', pale: '--color-border-light', control: '--color-border-control',
        text: '--color-text', light: '--color-text-light', land: '--color-bg-light'
    });
    const filter = deps.getFilterState();
    // One chosen language runs through every part in its colour; without it they stay neutral
    const chosen = new Set((filter.languages || []).map(code => (code === NO_LANGUAGE ? code : languageCategory(code))));
    view.colors.fill = chosen.size === 1 ? languageColor([...chosen][0]) : view.colors.light;
    document.getElementById('dashboard').style.setProperty('--dash-fill', view.colors.fill);
    renderLetterCount();
    if (model.years.size >= 2) renderYears(filter);
    else renderMonths();
    if (model.hasLanguages) renderLanguages(filter);
    if (model.persons.size) renderPersons(filter);
    if (model.places.size) renderPlaces(filter);
    if (model.hasSubjects) renderSubjects(filter);
    if (model.features.length >= 2) renderFeatures(filter);
}

// One tooltip for the dashboard, placed at a point of a figure; also shown for a keyboard cursor
function showTip(figure, x, y, text) {
    const tip = document.getElementById('dash-tip');
    const board = document.getElementById('dashboard');
    if (!tip || !board) return;
    tip.textContent = text;
    tip.classList.remove('hidden');
    const outer = board.getBoundingClientRect();
    const inner = figure.getBoundingClientRect();
    const width = tip.offsetWidth;
    let left = inner.left - outer.left + x + 12;
    if (left + width > outer.width - 4) left = Math.max(4, inner.left - outer.left + x - width - 12);
    tip.style.left = `${left}px`;
    tip.style.top = `${Math.max(0, inner.top - outer.top + y - tip.offsetHeight - 8)}px`;
}

function hideTip() {
    document.getElementById('dash-tip')?.classList.add('hidden');
}

function announce(text) {
    const live = document.getElementById('dash-live');
    if (live) live.textContent = text;
}

// Time: letters per year in the language colours, the dataset pale behind them. Dragging across
// years sets the period, a click one year; the keyboard walks the years with the arrow keys.

function yearGeometry(box) {
    const width = box.clientWidth;
    const height = box.clientHeight;
    const span = model.last - model.first + 1;
    // The plot never claims more height than the box has, so a short window scales the bars down
    // instead of cutting every bar at the top edge, where only its lowest colour would remain
    return { width, height, band: width / span, plot: height - 5 };
}

function renderLetterCount() {
    const selected = deps.getFilteredLetters();
    setCount('dash-letters-count', ofLetters(selected.length, model.letters.length));
    if (model.years.size === 1) {
        const missing = selected.length - monthCounts(selected).reduce((sum, n) => sum + n, 0);
        setCount('dash-undated', missing ? `${countOf(missing, selected.length, missing === 1 ? 'Brief' : 'Briefe', 'Briefen')} ohne genauen Monat` : '');
        return;
    }
    setCount('dash-undated', gapText(selected.filter(l => axisYear(l) === null).length, selected.length, 'ohne genaues Jahr'));
}

/**
 * Letters per month, index 0 for January; a letter dated only to its year or to a span over
 * several months is in no month
 */
export function monthCounts(letters) {
    const counts = new Array(12).fill(0);
    letters.forEach(letter => {
        const span = letter.dateTo && String(letter.dateTo).slice(0, 7) !== String(letter.date).slice(0, 7);
        const month = span || axisYear(letter) === null ? NaN : Number(/^-?\d{4}-(\d{2})/.exec(letter.date || '')?.[1]);
        if (month >= 1 && month <= 12) counts[month - 1]++;
    });
    return counts;
}

// A holding from a single year has no course over years, so its months stand there instead
function renderMonths() {
    let box = document.getElementById('dash-months');
    const counts = model.years.size === 1 ? monthCounts(deps.getFilteredLetters()) : [];
    const peak = Math.max(0, ...(model.years.size === 1 ? monthCounts(model.letters) : []));
    if (!peak) {
        box?.remove();
        return;
    }
    if (!box) {
        box = element('div', 'dash-months');
        box.id = 'dash-months';
        document.querySelector('#dash-time .dash-head').after(box);
    }
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', `Briefe je Monat ${model.first}: ${counts.map((n, i) => (n ? `${MONTHS_SHORT[i]} ${n}` : '')).filter(Boolean).join(', ')}`);
    box.replaceChildren(...counts.map((n, i) => {
        const column = element('span', 'dash-month');
        const bar = element('span', 'dash-month__bar');
        bar.style.height = `${100 * n / peak}%`;
        const plot = element('span', 'dash-month__plot');
        plot.append(element('span', 'dash-month__count', n ? number(n) : ''), bar);
        column.append(plot, element('span', 'dash-month__name', `${MONTHS_SHORT[i]}${i === 0 ? ` ${model.first}` : ''}`));
        return column;
    }));
}

function renderYears(filter) {
    const box = document.getElementById('dash-years');
    if (!box) return;
    const base = lettersBeside('time');
    const counts = yearLanguageCounts(base);
    view.time.counts = counts;
    view.time.filter = filter.years;
    const { width, height, band, plot } = yearGeometry(box);
    if (width < 2 || plot < 10) return;
    const gap = band >= 4 ? 1 : 0;
    const w = Math.max(band - gap, 0.5);
    const scale = plot / model.peak;
    let pale = '';
    const paths = new Map(model.languageOrder.map(key => [key, '']));
    for (let year = model.first; year <= model.last; year++) {
        const x = (year - model.first) * band;
        const total = model.years.get(year) || 0;
        if (!total) continue;
        const h = Math.max(total * scale, 1);
        pale += `M${x.toFixed(1)} ${(plot - h).toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}Z`;
        const stack = counts.get(year);
        if (!stack) continue;
        let top = plot;
        for (const key of model.languageOrder) {
            const n = stack.get(key);
            if (!n) continue;
            const segment = n * scale;
            top -= segment;
            // A line of paper between two segments, as in the timeline
            const shown = Math.max(segment - (segment > 4 ? 1 : 0), 0.6);
            paths.set(key, paths.get(key) + `M${x.toFixed(1)} ${top.toFixed(1)}h${w.toFixed(1)}v${shown.toFixed(1)}h${(-w).toFixed(1)}Z`);
        }
    }
    const figure = box.querySelector('svg') || box.appendChild(svg('svg', { 'aria-hidden': 'true', focusable: 'false' }));
    figure.setAttribute('viewBox', `0 0 ${width} ${height}`);
    figure.setAttribute('width', width);
    figure.setAttribute('height', height);
    const parts = [svg('path', { d: pale, class: 'dash-pale' })];
    paths.forEach((d, key) => {
        if (d) parts.push(svg('path', { d, fill: model.hasLanguages ? LANGUAGE_COLORS[key] || LANGUAGE_COLORS.other : view.colors.data }));
    });
    // The period as a brush over the whole axis from the start: two handles that can be grabbed,
    // the years outside a chosen period fade and a rust bar runs beneath it
    const range = view.time.drag || filter.years || [model.first, model.last];
    const [a, b] = [Math.min(...range), Math.max(...range)];
    const x0 = (a - model.first) * band;
    const x1 = (b - model.first + 1) * band;
    if (x0 > 0) parts.push(svg('rect', { x: 0, y: 0, width: x0, height: plot, class: 'dash-fade' }));
    if (x1 < width) parts.push(svg('rect', { x: x1, y: 0, width: width - x1, height: plot, class: 'dash-fade' }));
    parts.push(svg('line', { x1: 0, x2: width, y1: plot + 0.5, y2: plot + 0.5, class: 'dash-baseline' }));
    if (view.time.drag || filter.years) parts.push(svg('rect', { x: x0, y: plot + 1, width: Math.max(x1 - x0, 2), height: 4, class: 'dash-chosen' }));
    [x0, x1].forEach((x, i) => {
        const at = Math.min(Math.max(x, HANDLE / 2), width - HANDLE / 2);
        parts.push(svg('line', { x1: at, x2: at, y1: 0, y2: plot, class: 'dash-handle-line' }));
        parts.push(svg('rect', { x: at - HANDLE / 2, y: plot / 2 - 12, width: HANDLE, height: 24, rx: 3, class: `dash-handle${view.time.hoverHandle === i ? ' is-hover' : ''}` }));
    });
    view.time.handles = [x0, x1];
    if (view.time.cursor !== null) {
        const x = (view.time.cursor - model.first) * band;
        parts.push(svg('rect', { x: x - 1, y: 0, width: Math.max(band, 2) + 2, height: plot, class: 'dash-cursor' }));
    }
    figure.replaceChildren(...parts);

    const all = model.letters.length;
    const dated = [...counts.values()].reduce((sum, stack) => sum + [...stack.values()].reduce((a, b) => a + b, 0), 0);
    // The chosen period stands once, as a mark in the line of the selection (rule 1)
    box.setAttribute('aria-label', `Briefe pro Jahr von ${model.first} bis ${model.last}, ${number(dated)} datierte von ${number(all)} Briefen, höchstens ${number(model.peak)} in einem Jahr. Pfeiltasten wählen ein Jahr, mit Umschalt einen Zeitraum, Eingabe setzt ihn, Escape hebt ihn auf.`);
    const axis = document.getElementById('dash-axis');
    if (axis) {
        const step = [1, 2, 5, 10, 20, 50, 100, 200].find(n => n * band >= 60 && (model.last - model.first) / n <= 10) || 500;
        const labels = [];
        for (let year = Math.ceil(model.first / step) * step; year < model.last; year += step) {
            const x = (year - model.first + .5) * band;
            const label = element('span', 'dash-year-tick', String(year));
            label.style.left = (100 * x / width) + '%';
            labels.push(label);
        }
        axis.replaceChildren(...labels);
        placePeriodFields([a, b], [x0, x1], width, labels);
    }
}

// The first and last year stand under their handles as fields one can type into; the ticks they
// would cover leave. While a handle is dragged they follow it
function placePeriodFields(range, edges, width, ticks) {
    const inputs = [...document.querySelectorAll('#dash-period input')];
    if (inputs.length !== 2) {
        ticks.forEach(tick => tick.classList.remove('hidden'));
        return;
    }
    const size = inputs[0].offsetWidth || 60;
    const left = Math.min(Math.max(edges[0] - size / 2, 0), width - 2 * size - 4);
    const right = Math.max(Math.min(edges[1] - size / 2, width - size), left + size + 4);
    [left, right].forEach((x, i) => {
        inputs[i].parentElement.style.left = `${x}px`;
        if (view.time.drag) inputs[i].value = range[i];
    });
    ticks.forEach(tick => {
        const x = parseFloat(tick.style.left) / 100 * width;
        tick.classList.toggle('hidden', [left, right].some(start => x > start - 22 && x < start + size + 22));
    });
}

function yearTip(year) {
    const total = model.years.get(year) || 0;
    const stack = view.time.counts?.get(year);
    const shown = stack ? [...stack.values()].reduce((a, b) => a + b, 0) : 0;
    return `${year}: ${ofLetters(shown, total)}`;
}

function bindTime() {
    const box = document.getElementById('dash-years');
    if (!box) return;
    const yearAt = event => {
        const { band } = yearGeometry(box);
        const x = event.clientX - box.getBoundingClientRect().left;
        return Math.min(model.last, Math.max(model.first, model.first + Math.floor(x / band)));
    };
    const tipAt = year => {
        const { band } = yearGeometry(box);
        showTip(box, (year - model.first + 0.5) * band, 0, yearTip(year));
    };
    // The handle under the pointer, if any: 0 the start, 1 the end of the period
    const handleAt = event => {
        const x = event.clientX - box.getBoundingClientRect().left;
        const handles = view.time.handles || [];
        const i = handles.findIndex(h => Math.abs(h - x) <= HANDLE);
        return i >= 0 ? i : null;
    };
    // A handle stands on the edge between two years, so its end is the year on the inner side of
    // the nearest edge; a new period counts the years the pointer crossed
    const endAt = (event, handle) => {
        const { band } = yearGeometry(box);
        const edge = Math.round((event.clientX - box.getBoundingClientRect().left) / band);
        return Math.min(model.last, Math.max(model.first, model.first + edge - (handle === 1 ? 1 : 0)));
    };
    let grabbed = null;
    box.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        const year = yearAt(event);
        const handle = handleAt(event);
        const current = view.time.filter || [model.first, model.last];
        grabbed = handle;
        // A grabbed handle moves its end and keeps the other; elsewhere a new period is drawn
        view.time.drag = handle === null ? [year, year] : [current[1 - handle], current[handle]];
        box.setPointerCapture(event.pointerId);
        event.preventDefault();
        renderYears(deps.getFilterState());
    });
    box.addEventListener('pointermove', event => {
        const year = view.time.drag && grabbed !== null ? endAt(event, grabbed) : yearAt(event);
        tipAt(year);
        const handle = view.time.drag ? null : handleAt(event);
        box.classList.toggle('is-on-handle', handle !== null);
        if (view.time.hoverHandle !== handle) {
            view.time.hoverHandle = handle;
            if (!view.time.drag) renderYears(deps.getFilterState());
        }
        if (view.time.drag && view.time.drag[1] !== year) {
            view.time.drag[1] = year;
            renderYears(deps.getFilterState());
        }
    });
    const finish = () => {
        const drag = view.time.drag;
        view.time.drag = null;
        if (!drag) return;
        chooseYears(Math.min(...drag), Math.max(...drag));
    };
    box.addEventListener('pointerup', finish);
    box.addEventListener('pointercancel', () => { view.time.drag = null; renderYears(deps.getFilterState()); });
    box.addEventListener('pointerleave', () => {
        if (view.time.drag) return;
        hideTip();
        if (view.time.hoverHandle !== null) {
            view.time.hoverHandle = null;
            renderYears(deps.getFilterState());
        }
    });
    box.addEventListener('focus', () => {
        if (view.time.cursor === null) view.time.cursor = view.time.filter ? view.time.filter[0] : peakYear();
        view.time.anchor = view.time.cursor;
        renderYears(deps.getFilterState());
        tipAt(view.time.cursor);
    });
    box.addEventListener('blur', () => {
        view.time.cursor = null;
        hideTip();
        renderYears(deps.getFilterState());
    });
    box.addEventListener('keydown', event => {
        const cursor = view.time.cursor ?? model.first;
        const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[event.key];
        let next = null;
        if (step) next = cursor + step;
        else if (event.key === 'Home') next = model.first;
        else if (event.key === 'End') next = model.last;
        if (next !== null) {
            event.preventDefault();
            view.time.cursor = Math.min(model.last, Math.max(model.first, next));
            if (!event.shiftKey) view.time.anchor = view.time.cursor;
            const a = Math.min(view.time.anchor, view.time.cursor);
            const b = Math.max(view.time.anchor, view.time.cursor);
            renderYears(deps.getFilterState());
            tipAt(view.time.cursor);
            announce(a === b ? yearTip(a) : `${a}–${b}`);
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const a = Math.min(view.time.anchor ?? cursor, cursor);
            const b = Math.max(view.time.anchor ?? cursor, cursor);
            chooseYears(a, b);
        } else if (event.key === 'Escape' && view.time.filter) {
            event.preventDefault();
            event.stopPropagation();
            deps.releaseYears();
            box.focus();
        }
    });
}

function peakYear() {
    let best = model.first;
    model.years.forEach((n, year) => { if (n > (model.years.get(best) || 0)) best = year; });
    return best;
}

// The same period again, or the whole axis, releases it
function chooseYears(a, b) {
    const current = view.time.filter;
    const whole = a === model.first && b === model.last;
    if (whole || (current && current[0] === a && current[1] === b)) {
        if (current) deps.releaseYears(); else renderYears(deps.getFilterState());
    } else {
        deps.setYearRange(a, b);
    }
    if (document.activeElement !== document.getElementById('dash-years')) hideTip();
}

// Languages: the shared language key as the legend of the time profile. The names carry their share
// of the selection and toggle their language; the rest opens the list of its languages
function renderLanguages(filter) {
    const box = document.getElementById('dash-languages');
    if (!box) return;
    const counts = new Map();
    lettersBeside('languages').forEach(letter => {
        const key = languageKey(letter);
        counts.set(key, (counts.get(key) || 0) + 1);
    });
    renderLanguageKey(box, {
        counts,
        totals: model.languageTotals,
        chosen: filter.languages,
        onToggle: key => deps.toggleLanguage(key),
        onRest: button => deps.openLanguageList?.(button),
        sharesAsText: true,
        tip: (el, text) => {
            if (!el) return hideTip();
            const board = document.getElementById('dashboard');
            const r = el.getBoundingClientRect();
            const b = board.getBoundingClientRect();
            showTip(board, r.left - b.left + Math.min(r.width / 2, 120), r.top - b.top, text);
        }
    });
}

// The tooltip of an element, for the pointer and for the keyboard focus alike
function withTip(el, text) {
    const show = () => {
        const board = document.getElementById('dashboard');
        const r = el.getBoundingClientRect();
        const b = board.getBoundingClientRect();
        showTip(board, r.left - b.left + Math.min(r.width / 2, 120), r.top - b.top, typeof text === 'function' ? text() : text);
    };
    el.addEventListener('pointerenter', show);
    el.addEventListener('pointerleave', hideTip);
    if (el.tabIndex >= 0) {
        el.addEventListener('focus', show);
        el.addEventListener('blur', hideTip);
    }
}

// The map draws once per filter change on a canvas sized to its box and answers pointer and
// keyboard alike: its marks are listed in an order, the arrow keys move a cursor through it,
// Enter chooses, Escape releases.

function prepareCanvas(figure) {
    const canvas = figure.querySelector('canvas');
    const width = figure.clientWidth;
    const height = figure.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
    }
    // Outside the condition: zooming changes the size in CSS pixels while the device pixels stay
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height, size: `${width}x${height}` };
}

function bindMap(figure) {
    if (!figure) return;
    const part = view.places;
    const chosenPlace = () => deps.getFilterState().place;
    const at = event => {
        const r = figure.getBoundingClientRect();
        const x = event.clientX - r.left;
        const y = event.clientY - r.top;
        let best = null;
        let distance = Infinity;
        for (const mark of part.order) {
            const d = Math.hypot(mark.x - x, mark.y - y) - mark.r;
            if (d < distance && d < 6) { best = mark; distance = d; }
        }
        return best;
    };
    // The mark under the pointer gets a ring and the pointer a hand, so the figure says that a
    // click chooses (rule 8); the ring is an element over the canvas, so hovering draws nothing
    figure.classList.add(CHOOSABLE);
    const ring = element('span', 'dash-ring hidden');
    ring.setAttribute('aria-hidden', 'true');
    figure.append(ring);
    const showRing = mark => {
        ring.classList.toggle('hidden', !mark);
        if (!mark) return;
        const size = 2 * Math.max(mark.r, 3) + 8;
        ring.style.width = `${size}px`;
        ring.style.height = `${size}px`;
        ring.style.left = `${mark.x - size / 2}px`;
        ring.style.top = `${mark.y - size / 2}px`;
    };
    figure.addEventListener('pointermove', event => {
        const mark = at(event);
        figure.classList.toggle(OVER_MARK, Boolean(mark));
        showRing(mark);
        if (mark) showTip(figure, mark.x, mark.y - mark.r, placeTip(mark)); else hideTip();
    });
    figure.addEventListener('pointerleave', () => {
        showRing(null);
        if (document.activeElement !== figure) hideTip();
    });
    figure.addEventListener('click', event => {
        const mark = at(event);
        if (!mark) return;
        part.cursor = part.order.indexOf(mark);
        hideTip();
        showRing(null);
        deps.togglePlace(mark.key);
    });
    const showCursor = () => {
        const mark = part.order[part.cursor];
        renderPlaces(deps.getFilterState());
        if (!mark) return;
        showTip(figure, mark.x, mark.y - mark.r, placeTip(mark));
        announce(placeTip(mark));
    };
    figure.addEventListener('focus', () => {
        if (part.cursor < 0) {
            const chosen = chosenPlace();
            const index = part.order.findIndex(mark => mark.key === chosen);
            part.cursor = index >= 0 ? index : 0;
        }
        showCursor();
    });
    figure.addEventListener('blur', () => {
        part.cursor = -1;
        hideTip();
        renderPlaces(deps.getFilterState());
    });
    figure.addEventListener('keydown', event => {
        const count = part.order.length;
        if (!count) return;
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[event.key];
        if (step || event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            part.cursor = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : Math.min(count - 1, Math.max(0, part.cursor + step));
            showCursor();
        } else if ((event.key === 'Enter' || event.key === ' ') && part.order[part.cursor]) {
            event.preventDefault();
            deps.togglePlace(part.order[part.cursor].key);
            figure.focus();
            showCursor();
        } else if (event.key === 'Escape' && chosenPlace()) {
            event.preventDefault();
            event.stopPropagation();
            deps.togglePlace(chosenPlace());
            figure.focus();
            showCursor();
        }
    });
}

// Persons: the most frequent of the selection by name, each letter counted once. A central person
// with at least twice the letters of anyone else would press every other bar flat, so that row says
// its number instead of drawing it.
function renderPersons(filter) {
    const box = document.getElementById('dash-person-rows');
    if (!box) return;
    const base = lettersBeside('person');
    const { persons, centre, oneSided } = model;
    const unnamed = lettersWithUnnamed(base).length;
    const ranked = topEntries(base, letter => [...namedPersons(letter)]
        .map(([key, person]) => ({ key, name: person.name })), Infinity);
    setCount('dash-persons-count', countOf(ranked.length, persons.size, 'Personen'));
    document.getElementById('dash-persons-note').textContent =
        ['Die häufigsten Personen mit ihren geschriebenen und empfangenen Briefen je Jahr und insgesamt.', oneSided].filter(Boolean).join(' ');
    document.getElementById('dash-span').replaceChildren(...(model.years.size >= 2
        ? [String(model.first), 'Briefe je Jahr', String(model.last), 'gesamt'].map(text => element('span', '', text)) : []));
    const next = Math.max(0, ...[...persons].map(([key, p]) => (key === centre?.id ? 0 : p.count)));
    const apart = persons.get(centre?.id)?.count >= 2 * next;
    const central = apart ? ranked.find(p => p.key === centre.id) || (filter.person === centre.id ? { ...persons.get(centre.id), key: centre.id, count: 0 } : null) : null;
    const fit = fittingRows(box, 'name') - (central ? 1 : 0) - (unnamed ? 1 : 0);
    const chosen = persons.has(filter.person) && filter.person !== central?.key ? filter.person : null;
    const rows = pinChosen(ranked.filter(p => p.key !== central?.key), chosen, fit, key => ranked.find(p => p.key === key) || { ...persons.get(key), count: 0 });
    const total = key => persons.get(key)?.count || 0;
    const years = personYearCounts(base);
    const row = p => ({ key: p.key, label: p.name, count: p.count, total: total(p.key), whole: model.personYears.get(p.key), years: years.get(p.key), pressed: p.key === filter.person });
    renderProfiles(box, [
        ...(central ? [{ ...row(central), note: central.count && central.count === base.length ? 'in allen Briefen' : `in ${number(central.count)} ${central.count === 1 ? 'Brief' : 'Briefen'}` }] : []),
        ...rows.map(row)
    ], key => deps.togglePerson(key));
    if (!ranked.length) box.replaceChildren(element('p', 'dash-empty', 'Keine Personen in dieser Auswahl.'));
    if (unnamed) box.append(element('p', 'dash-empty', unnamedNote(unnamed)));
}

function markChosen(ctx, mark, c) {
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, Math.max(mark.r, 3), 0, 2 * Math.PI);
    ctx.fillStyle = c.primary;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, Math.max(mark.r, 3) + 3, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.primary;
    ctx.stroke();
}

function drawCursor(ctx, mark, c) {
    if (!mark) return;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, Math.max(mark.r, 3) + 5, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.text;
    ctx.stroke();
}

// Places: the sending places on the country outlines, the dataset as pale rings, the selection as
// filled circles on the same scale. Without coordinates the most frequent places stand by name.
function renderPlaces(filter) {
    const base = lettersBeside('place');
    const counts = placeCounts(base);
    view.places.counts = counts;
    const shown = [...counts.values()].filter(p => p.count > 0).length;
    setCount('dash-places-count', countOf(shown, model.places.size, 'Absendeorte', 'Absendeorten'));
    const onMap = [...counts.values()].reduce((sum, p) => sum + (model.asMap && p.lat === null ? 0 : p.count), 0);
    setCount('dash-unplaced', gapText(base.length - onMap, base.length, model.asMap ? 'nicht auf der Karte' : 'ohne Ort'));
    if (model.asMap) drawMap(filter, counts); else placeRows(filter, counts);
}

function drawMap(filter, counts) {
    const figure = document.getElementById('dash-places-figure');
    if (!figure) return;
    const part = view.places;
    const { ctx, width, height, size } = prepareCanvas(figure);
    if (width < 40 || height < 40) return;
    if (!part.layout || part.size !== size) {
        // A box wider than the frame shows more to the side that holds more places, so no empty sea
        // stands beside the map; the centre wins a tie
        const project = [0.5, 0.05, 0.95].map(west => {
            const candidate = frameProjection(model.frame, width, height, west);
            const shown = model.located.filter(p => {
                const [x, y] = candidate(p.lat, p.lon);
                return x >= 0 && x <= width && y >= 0 && y <= height;
            }).length;
            return { candidate, shown };
        }).reduce((best, next) => (next.shown > best.shown ? next : best)).candidate;
        // The largest circle grows with the map, since size is its only code
        const reach = Math.min(16, Math.max(9, height / 30));
        const points = model.located.map(p => {
            const [x, y] = project(p.lat, p.lon);
            return { key: p.key, name: p.name, total: p.count, x, y, r: 1.2 + reach * Math.sqrt(p.count / model.placeMax) };
        }).filter(p => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height);
        part.layout = { project, points, reach, land: null };
        part.size = size;
        loadLand().then(features => {
            if (!features || part.layout?.project !== project) return;
            part.layout.land = new Path2D(landPath(features, model.frame, project));
            drawMap(deps.getFilterState(), part.counts);
        });
    }
    const { points, reach, land } = part.layout;
    const c = view.colors;
    if (land) {
        ctx.fillStyle = c.land;
        ctx.fill(land);
        ctx.lineWidth = 0.6;
        ctx.strokeStyle = c.pale;
        ctx.stroke(land);
    }
    // Largest first, so the small places lie on top
    ctx.lineWidth = 1;
    points.forEach(p => {
        p.n = counts.get(p.key)?.count || 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
        ctx.strokeStyle = c.control;
        ctx.globalAlpha = 0.35;
        ctx.stroke();
        ctx.globalAlpha = 1;
        if (p.n) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(2, 1.2 + reach * Math.sqrt(p.n / model.placeMax)), 0, 2 * Math.PI);
            ctx.fillStyle = c.fill;
            ctx.globalAlpha = 0.7;
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    });
    part.order = points;
    namePlaces(ctx, points, width, c);
    const chosen = points.find(p => p.key === filter.place);
    if (chosen) markChosen(ctx, chosen, c);
    drawCursor(ctx, points[part.cursor], c);
    const outside = model.places.size - points.length;
    figure.setAttribute('aria-label', `Karte der Absendeorte: ${number(points.length)} Orte im Ausschnitt${outside > 0 ? `, ${number(outside)} ohne Koordinaten oder außerhalb` : ''}, Kreisfläche nach Briefzahl. Pfeiltasten gehen die Orte nach Briefzahl durch, Eingabe wählt, Escape hebt die Wahl auf.`);
}

// The places with most letters of the selection carry their name, so the map says where without
// geography. A name that would leave the map or cover another is left out; the tooltip has it
function namePlaces(ctx, points, width, c) {
    ctx.font = `12px ${getComputedStyle(ctx.canvas).fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.land;
    const taken = [];
    points.filter(p => p.n).sort((a, b) => b.n - a.n).slice(0, NAMED_PLACES).forEach(p => {
        const w = ctx.measureText(p.name).width;
        const x = [p.x + p.r + 3, p.x - p.r - 3 - w].find(left => left > 0 && left + w < width
            && !taken.some(([x0, y0, x1, y1]) => left < x1 && left + w > x0 && p.y - 8 < y1 && p.y + 8 > y0));
        if (x === undefined) return;
        taken.push([x, p.y - 8, x + w, p.y + 8]);
        ctx.strokeText(p.name, x, p.y);
        ctx.fillStyle = c.text;
        ctx.fillText(p.name, x, p.y);
    });
}

function placeTip(mark) {
    return `${mark.name}: ${ofLetters(mark.n || 0, mark.total)}`;
}

// Rows of the most frequent places by name, as many as the box holds; the chosen one stays
function placeRows(filter, counts) {
    const box = document.getElementById('dash-place-rows');
    if (!box) return;
    const fit = fittingRows(box, 'name');
    const ranked = [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
    const rows = pinChosen(ranked, filter.place, fit, key => counts.get(key) || { key, name: model.places.get(key)?.name || key, count: 0 });
    const peak = Math.max(1, ...rows.map(r => model.places.get(r.key)?.count || r.count));
    renderRows(box, rows.map(r => ({
        key: r.key, label: r.name, count: r.count, total: model.places.get(r.key)?.count || r.count, peak, pressed: r.key === filter.place
    })), key => deps.togglePlace(key));
    if (rows.length === 0) box.replaceChildren(element('p', 'dash-empty', 'Keine Absendeorte in dieser Auswahl.'));
}

// As many rows as the box holds. Where the parts stack the box takes the height of its rows, so its height
// says nothing and the limit counts
function fittingRows(box, kind) {
    if (matchMedia('(max-width: 1023px)').matches) return ROW_LIMIT[kind];
    return Math.min(ROW_LIMIT[kind], Math.max(3, Math.floor(box.clientHeight / ROW_HEIGHT)));
}

function pinChosen(ranked, chosen, fit, fallback) {
    const rows = ranked.slice(0, fit);
    if (chosen && !rows.some(r => r.key === chosen)) rows.splice(Math.max(fit - 1, 0), 1, fallback(chosen));
    return rows;
}

// A chosen row outside the most frequent leaves the list when it is released. The focus then goes to
// the last row, which takes its place, or to the heading of an empty list
function keepFocus(box, key) {
    const target = box.querySelector(`[data-key="${CSS.escape(key)}"]`) || box.querySelector('button:last-of-type') ||
        box.closest('.dash-part').querySelector('.dash-open');
    target.focus();
}

function releaseByEscape(button) {
    button.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || button.getAttribute('aria-pressed') !== 'true') return;
        event.stopPropagation();
        button.click();
    });
}

// Buttons with a bar and their number: the dataset as a pale track, the selection on the same scale
function renderRows(box, rows, choose) {
    const focused = box.contains(document.activeElement) && document.activeElement.dataset.key;
    box.replaceChildren(...rows.map(row => {
        const button = element('button', 'dash-row-item');
        button.type = 'button';
        button.dataset.key = row.key;
        button.setAttribute('aria-pressed', String(row.pressed));
        button.setAttribute('aria-label', `${row.label}, ${ofLetters(row.count, row.total)}`);
        const track = element('span', 'dash-row-item__track');
        const whole = element('span', 'dash-row-item__whole');
        whole.style.width = `${(row.total / row.peak) * 100}%`;
        const part = element('span', 'dash-row-item__fill');
        part.style.width = `${(row.count / row.peak) * 100}%`;
        track.append(whole, part);
        button.append(element('span', 'dash-row-item__label', row.label), track, element('span', 'dash-row-item__count', number(row.count)));
        button.addEventListener('click', () => choose(row.key));
        releaseByEscape(button);
        withTip(button, `${row.label}: ${ofLetters(row.count, row.total)}`);
        return button;
    }));
    if (focused) keepFocus(box, focused);
}

// Persons and subjects share one form, so they read as one list: the name, the letters per year over
// the years of the time profile, the number. The profiles of a list have one scale, the dataset pale
// behind the selection. A row with a note says it in place of profile and number
function renderProfiles(box, rows, choose) {
    const { first, last } = model;
    const span = Math.max(1, (last ?? 0) - (first ?? 0) + 1);
    const max = Math.max(1, ...rows.filter(row => !row.note).flatMap(row => [...(row.whole?.values() || [])]));
    const bars = years => [...(years || [])].filter(([year]) => year >= first && year <= last).map(([year, n]) => {
        const h = Math.max((n / max) * 10, 0.6);
        return `M${year - first} ${(10 - h).toFixed(2)}h0.86v${h.toFixed(2)}h-0.86Z`;
    }).join('');
    const focused = box.contains(document.activeElement) && document.activeElement.dataset.key;
    box.replaceChildren(...rows.map(row => {
        const button = element('button', 'dash-profile');
        button.type = 'button';
        button.dataset.key = row.key;
        button.setAttribute('aria-pressed', String(row.pressed));
        button.setAttribute('aria-label', `${row.label}, ${ofLetters(row.count, row.total)}`);
        button.append(element('span', 'dash-profile__label', row.label));
        if (row.note) {
            button.append(element('span', 'dash-profile__note', row.note));
        } else {
            const figure = svg('svg', { class: 'dash-profile__years', viewBox: `0 0 ${span} 10`, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
            figure.append(svg('path', { d: bars(row.whole), class: 'dash-pale' }), svg('path', { d: bars(row.years), class: 'dash-fill' }));
            button.append(figure, element('span', 'dash-profile__count', number(row.count)));
        }
        button.addEventListener('click', () => choose(row.key));
        releaseByEscape(button);
        withTip(button, `${row.label}: ${ofLetters(row.count, row.total)}`);
        return button;
    }));
    if (focused) keepFocus(box, focused);
}

// Subjects: the most frequent subjects of the selection; a row toggles its subject. A
// subject named like a language reads as the language of letters here, so those stand in the topics
// view and in this list only when chosen or when the source names no other subjects
function renderSubjects(filter) {
    const box = document.getElementById('dash-subjects');
    if (!box) return;
    const profiles = subjectProfiles(lettersBeside('subject'));
    const bySubject = new Map(profiles.subjects.map(s => [s.key, s]));
    const ranked = profiles.subjects.filter(s => s.total > 0).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'de'));
    // Datasets outside the HSA name a language without a category that says so
    const isLanguage = s => s.kind === 'language' || LANGUAGE_NAMES.has(s.label);
    const topics = ranked.filter(s => !isLanguage(s));
    // The most frequent of the omitted is the one a reader misses
    const missing = topics.length && ranked.find(s => isLanguage(s) && s.key !== filter.subject);
    document.getElementById('dash-topics-note').textContent = SUBJECTS_NOTE +
        (missing ? ` Schlagwörter, die nur eine Sprache nennen, etwa „${missing.label}“, fehlen hier. Sie stehen in der Ansicht Themen.` : '');
    const rows = pinChosen(topics.length ? topics : ranked, filter.subject, fittingRows(box, 'subject'), key => bySubject.get(key) || { key, label: model.subjectTotals.get(key)?.label || key, total: 0, years: new Map() });
    setCount('dash-topics-count', countOf(ranked.length, model.subjectTotals.size, 'Themen'));
    renderProfiles(box, rows.map(row => ({
        key: row.key, label: row.label, count: row.total || 0, total: model.subjectTotals.get(row.key)?.total || 0,
        whole: model.subjectTotals.get(row.key)?.years, years: row.years, pressed: row.key === filter.subject
    })), key => deps.toggleSubject(key));
    if (rows.length === 0) box.replaceChildren(element('p', 'dash-empty', 'Keine Themen in dieser Auswahl.'));
}

// Transmission: what the letter records carry, each as its share of the selection on a thin bar,
// the idiom of the start page; a share toggles its feature as the filter of the sidebar does
function renderFeatures(filter) {
    const box = document.getElementById('dash-feature-rows');
    if (!box) return;
    const base = lettersBeside('features');
    const focused = document.activeElement?.closest?.('#dash-feature-rows .dash-feature')?.dataset.key;
    box.replaceChildren(...model.features.map(f => {
        const count = base.filter(f.test).length;
        const button = element('button', 'dash-feature');
        button.type = 'button';
        button.dataset.key = f.key;
        button.setAttribute('aria-pressed', String(filter.features.includes(f.key)));
        const head = element('span', 'dash-feature__head');
        head.append(element('span', 'dash-feature__label', f.label));
        button.setAttribute('aria-label', `${f.label}, ${ofLetters(count, base.length)}`);
        const track = element('span', 'dash-feature__track');
        const fill = element('span', 'dash-feature__fill');
        fill.style.width = `${base.length ? (count / base.length) * 100 : 0}%`;
        track.append(fill);
        button.append(head, track);
        button.addEventListener('click', () => deps.toggleFeature(f.key));
        withTip(button, `${f.label}: ${ofLetters(count, base.length)}`);
        return button;
    }));
    if (focused) box.querySelector(`.dash-feature[data-key="${CSS.escape(focused)}"]`)?.focus();
}

// Letters a figure cannot show, said beside it once they are more than one in twenty
function gapText(missing, all, reason) {
    return missing > all * 0.05 ? `${countOf(missing, all, missing === 1 ? 'Brief' : 'Briefe', 'Briefen')} ${reason}` : '';
}

function setCount(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}
