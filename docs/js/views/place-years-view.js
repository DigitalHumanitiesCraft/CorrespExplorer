// Places by years: one row per place with its letters across the years on one common axis, the places
// with the most letters first. The name chooses the letters of a place, a cell those of one year; the
// chosen row leads on to the place in the list and to its letters without a year.

import { escapeHtml, foldText, searchableText, axisYear, isMultiYearSpan } from '../utils.js';
import { state } from '../state-manager.js';
import { PLACE_ROLES, aggregatePlaceYears, letterPlaces, placeHints } from '../place-model.js';
import { formatNumber as fmt, plural } from '../formatters.js';
import { openLetterEvidence } from './letters-drawer.js';
import { renderDataTable } from './view-support.js';

// Lower bounds of the shades, the same for every holding and filter, so a shade means one number
// everywhere. Places reach hundreds of letters a year, so the steps go further than those of topics
const SHADE_BOUNDS = [1, 3, 10, 30, 100];
// How far beside a mark a pointer still means it, in pixels
const REACH = 12;

let deps = {};
let model = null;
let query = '';
// The year the keyboard stands on in the focused row, or null for the whole place
let cursor = null;
let resizeObserver = null;

const el = id => document.getElementById(id);
const letters = n => plural(n, 'Brief', 'Briefe');

/** @param {number} count @returns {number} 1 to 5, 0 without letters */
export function placeShade(count) {
    return SHADE_BOUNDS.filter(bound => count >= bound).length;
}

/**
 * @param {Object} dependencies
 * @param {Function} dependencies.getRole - 'sent' or 'received'
 * @param {Function} dependencies.choosePlace - (key, year) sets the filter of the role and opens the letters; an undefined year leaves that filter as it is
 * @param {Function} dependencies.releasePlace - (withYear) releases the chosen place, and its year where the figure set it
 * @param {Function} dependencies.openPlace - shows a place in the place list
 */
export function initPlaceYearsView(dependencies) {
    deps = dependencies;
    const list = el('py-rows');
    el('py-search').addEventListener('input', event => {
        query = foldText(event.target.value);
        applySearch();
    });
    list.addEventListener('click', onClick);
    list.addEventListener('keydown', onKey);
    list.addEventListener('focusin', event => {
        const name = event.target.closest('.py-name');
        if (!name) return;
        list.querySelectorAll('.py-name[tabindex="0"]').forEach(other => { other.tabIndex = -1; });
        name.tabIndex = 0;
    });
    list.addEventListener('focusout', event => {
        const name = event.target.closest('.py-name');
        if (name) moveCursor(name, null);
    });
    list.addEventListener('pointermove', event => {
        const cells = event.target.closest('.py-cells');
        const year = cells && yearAt(cells, event.clientX);
        cells?.classList.toggle('is-over-mark', year !== null);
        if (year == null) hideYear(); else showYear(cells, year);
    });
    list.addEventListener('pointerleave', hideYear);
    el('py-without-place').addEventListener('click', () => {
        const { without, one } = { without: model.beside.filter(l => letterPlaces(l, model.role).size === 0), one: PLACE_ROLES[model.role].one };
        openLetterEvidence(`Briefe ohne bekannten ${one}`, without);
    });
    resizeObserver = new ResizeObserver(() => { if (model) drawAxis(); });
    resizeObserver.observe(el('py-axis'));
}

/** Places of the figure for the title of the view, which keeps the places beside a chosen one */
export function placeYearsCount() {
    return model?.places.length ?? null;
}

export function renderPlaceYears() {
    const role = deps.getRole();
    const filterKey = PLACE_ROLES[role].filter;
    const chosen = state.filters[filterKey];
    // A chosen place and its year stay a choice within the figure, the other places remain beside it
    const beside = chosen ? state.filterLetters({ ...state.filters, [filterKey]: null, year: null }) : state.getFilteredLetters();
    const before = model;
    model = { ...aggregatePlaceYears(beside, role), role, beside, chosen, chosenYear: chosen ? state.filters.year : null };
    model.byKey = new Map(model.places.map(place => [place.key, place]));
    model.hints = placeHints(state.getAllLetters());
    model.yearCount = model.yearMin === null ? 0 : model.yearMax - model.yearMin + 1;
    cursor = null;

    const focused = document.activeElement?.closest?.('#py-rows .py-row') && { key: document.activeElement.closest('.py-row').dataset.key, part: document.activeElement.dataset.part };
    drawNotes();
    drawRows();
    drawAxis();
    applySearch();
    drawTable();
    if (focused) rowOf(focused.key)?.querySelector(`[data-part="${focused.part}"]`)?.focus({ preventScroll: true });
    // A choice made elsewhere, or read from an address, comes into view; one made here is there already
    if (chosen && !focused && before?.chosen !== chosen) rowOf(chosen)?.scrollIntoView({ block: 'center' });
}

const rowOf = key => el('py-rows').querySelector(`.py-row[data-key="${CSS.escape(key)}"]`);
const placeOf = node => model.byKey.get(node.closest('.py-row').dataset.key);
const nameOf = place => `${place.name}${model.hints.has(place.key) ? ` (${model.hints.get(place.key)})` : ''}`;

function drawNotes() {
    const role = PLACE_ROLES[model.role];
    const without = el('py-without-place');
    without.textContent = `${letters(model.withoutPlace)} ohne bekannten ${role.one}`;
    without.classList.toggle('hidden', model.withoutPlace === 0);
    const several = el('py-several');
    several.textContent = model.severalPlaces ? `${letters(model.severalPlaces)} mit mehreren Empfangsorten ${model.severalPlaces === 1 ? 'zählt' : 'zählen'} an jedem davon` : '';

    const steps = new Set(model.places.flatMap(place => [...place.years.values()].map(placeShade)));
    el('py-key').innerHTML = steps.size === 0 ? '' : `Briefe je Jahr ${SHADE_BOUNDS.map((bound, i) => {
        const next = SHADE_BOUNDS[i + 1];
        return steps.has(i + 1) ? `<span class="py-key__step"><span class="py-key__swatch py-s${i + 1}"></span>${next ? (next - 1 === bound ? bound : `${bound}–${next - 1}`) : `ab ${bound}`}</span>` : '';
    }).join('')}`;
}

function drawRows() {
    const figure = el('py-figure');
    const { places, yearMin, yearCount, chosen, chosenYear } = model;
    const withoutYear = places.some(place => place.withoutYear);
    const spans = places.some(place => place.spans);
    figure.style.setProperty('--py-years', yearCount);
    figure.classList.toggle('has-without-year', withoutYear);
    figure.classList.toggle('has-spans', spans);
    figure.classList.toggle('has-choice', Boolean(chosen && model.byKey.has(chosen)));
    el('py-head-place').textContent = PLACE_ROLES[model.role].one;
    el('py-empty').classList.toggle('hidden', places.length > 0);

    // A number leads to its letters in the chosen row only; as links in every row they would drown the names
    const rest = (place, part, text) => (place[part] && place.key === chosen
        ? `<button type="button" class="py-rest" data-part="${part}" aria-label="${letters(place[part])} ${text}">${fmt(place[part])}</button>`
        : `<span class="py-rest" data-part="${part}">${place[part] ? fmt(place[part]) : ''}</span>`);
    el('py-rows').innerHTML = places.map((place, i) => {
        const paths = SHADE_BOUNDS.map(() => '');
        place.years.forEach((count, year) => { paths[placeShade(count) - 1] += `M${year - yearMin} 0h1v1h-1z`; });
        const isChosen = place.key === chosen;
        const hint = model.hints.get(place.key);
        return `<li class="py-row${isChosen ? ' is-chosen' : ''}" data-key="${escapeHtml(place.key)}">
            <span class="py-place"><button type="button" class="py-name" tabindex="${i ? -1 : 0}" data-part="name" aria-pressed="${isChosen}" aria-label="${escapeHtml(labelOf(place))}" title="Briefe zeigen: ${escapeHtml(nameOf(place))}">${escapeHtml(place.name)}${hint ? ` <span class="place-hint">${escapeHtml(hint)}</span>` : ''}</button>${isChosen ? '<button type="button" class="py-open" data-part="open">In der Ortsliste</button>' : ''}</span>
            <span class="py-cells" data-part="cells">${place.years.size ? `<svg viewBox="0 0 ${yearCount} 1" preserveAspectRatio="none" aria-hidden="true">${paths.map((d, s) => (d ? `<path class="py-s${s + 1}" d="${d}"/>` : '')).join('')}</svg>` : ''}${isChosen && chosenYear != null ? `<span class="py-mark py-mark--chosen" style="left:${(chosenYear - yearMin) / yearCount * 100}%"></span>` : ''}</span>
            ${rest(place, 'withoutYear', 'ohne Jahr')}${rest(place, 'spans', 'mit einer Datierung über mehrere Jahre')}
            <span class="py-count">${fmt(place.count)}</span>
        </li>`;
    }).join('');
}

const labelOf = place => `${nameOf(place)}, ${letters(place.count)}`;

/** Round years at least about 44 pixels apart, with a line through all rows at each */
function drawAxis() {
    const axis = el('py-axis');
    const { yearMin, yearMax, yearCount } = model;
    if (!yearCount) {
        axis.innerHTML = el('py-lines').innerHTML = '';
        return;
    }
    const fit = Math.max(1, Math.floor(axis.clientWidth / 44));
    const step = [1, 2, 5, 10, 20, 25, 50, 100].find(size => yearCount / size <= fit) || 100;
    const years = [];
    for (let year = Math.ceil(yearMin / step) * step; year <= yearMax; year += step) years.push(year);
    const left = year => `left:${(year - yearMin) / yearCount * 100}%`;
    axis.innerHTML = years.map(year => `<span style="${left(year + 0.5)}">${year}</span>`).join('');
    el('py-lines').innerHTML = step === 1 ? '' : years.map(year => `<span style="${left(year)}"></span>`).join('');
}

function drawTable() {
    const { role, places } = model;
    renderDataTable(el('py-table'), {
        caption: `${PLACE_ROLES[role].many} der Auswahl nach Jahren`,
        label: 'Orte und Jahre als Tabelle',
        columns: ['Ort', 'Briefe', 'Erstes Jahr', 'Letztes Jahr', 'Briefe je Jahr', 'Ohne Jahr', 'Mehrjährig'],
        rawColumns: ['Erstes Jahr', 'Letztes Jahr'],
        limit: places.length,
        rows: places.map(place => {
            const years = [...place.years].sort((a, b) => a[0] - b[0]);
            return [nameOf(place), place.count, years[0]?.[0] ?? '', years.at(-1)?.[0] ?? '',
                years.map(([year, count]) => `${year}: ${count}`).join(', '), place.withoutYear, place.spans];
        })
    });
}

function applySearch() {
    let shown = 0;
    el('py-rows').querySelectorAll('.py-row').forEach(row => {
        const match = searchableText(nameOf(placeOf(row))).includes(query);
        row.classList.toggle('hidden', !match);
        if (match) shown++;
    });
    const empty = el('py-empty');
    empty.classList.toggle('hidden', shown > 0);
    empty.textContent = query && model.places.length ? 'Kein Ort mit diesem Namen' : `Kein Brief der Auswahl nennt einen ${PLACE_ROLES[model.role].one}`;
    // One stop for the tab key, on the first row that is shown
    const list = el('py-rows');
    if (!list.querySelector('.py-row:not(.hidden) .py-name[tabindex="0"]')) {
        list.querySelectorAll('.py-name[tabindex="0"]').forEach(name => { name.tabIndex = -1; });
        const first = list.querySelector('.py-row:not(.hidden) .py-name');
        if (first) first.tabIndex = 0;
    }
}

/** Set the year the keyboard stands on in the row of a name; the name then says and chooses that year */
function moveCursor(name, year) {
    cursor = year;
    const place = placeOf(name);
    name.setAttribute('aria-label', year === null ? labelOf(place) : `${nameOf(place)}, ${year}: ${letters(place.years.get(year))}`);
    if (year === null) hideYear(); else showYear(name.closest('.py-row').querySelector('.py-cells'), year);
}

/** The year with letters under the pointer or next to it, or null */
function yearAt(cells, clientX) {
    const box = cells.getBoundingClientRect();
    const width = box.width / model.yearCount;
    let best = null;
    let bestAway = REACH;
    for (const year of placeOf(cells).years.keys()) {
        const away = Math.max(0, Math.abs(clientX - box.left - (year - model.yearMin + 0.5) * width) - width / 2);
        if (away < bestAway) { best = year; bestAway = away; }
    }
    return best;
}

function showYear(cells, year) {
    const place = placeOf(cells);
    const tip = el('py-tooltip');
    tip.textContent = `${place.name}, ${year}: ${letters(place.years.get(year))}`;
    tip.classList.remove('hidden');
    const box = cells.getBoundingClientRect();
    const frame = el('py-figure').getBoundingClientRect();
    const x = box.left - frame.left + (year - model.yearMin + 0.5) / model.yearCount * box.width;
    const above = box.top - frame.top - tip.offsetHeight - 4;
    tip.style.left = `${Math.max(0, Math.min(frame.width - tip.offsetWidth, x - tip.offsetWidth / 2))}px`;
    tip.style.top = `${above > 20 ? above : box.bottom - frame.top + 4}px`;
    let mark = el('py-cursor');
    if (!mark) {
        mark = document.createElement('span');
        mark.id = 'py-cursor';
        mark.className = 'py-mark';
    }
    mark.style.left = `${(year - model.yearMin) / model.yearCount * 100}%`;
    if (mark.parentElement !== cells) cells.append(mark);
}

function hideYear() {
    el('py-tooltip').classList.add('hidden');
    el('py-cursor')?.remove();
}

// Whether the year filter was set by a cell here; one set elsewhere is the reader's own and stays
let yearFromCell = false;

/** Choose a place, or one of its years; the same choice again releases it */
function choose(place, year) {
    const ownYear = yearFromCell ? model.chosenYear ?? null : null;
    if (place.key === model.chosen && (year === ownYear || (year !== null && year === model.chosenYear))) release(year !== null);
    else {
        const clears = year === null && yearFromCell;
        yearFromCell = year !== null;
        deps.choosePlace(place.key, year === null && !clears ? undefined : year);
    }
}

function release(withYear) {
    const year = withYear || yearFromCell;
    yearFromCell = false;
    deps.releasePlace(year);
}

function onClick(event) {
    const part = event.target.closest('[data-part]');
    if (!part) return;
    const place = placeOf(part);
    const of = test => model.beside.filter(letter => letterPlaces(letter, model.role).has(place.key) && test(letter));
    switch (part.dataset.part) {
        // Enter and Space click without a position; they mean the year the keyboard stands on
        case 'name': choose(place, event.detail === 0 ? cursor : null); break;
        case 'cells': {
            const year = yearAt(part, event.clientX);
            if (year !== null) choose(place, year);
            break;
        }
        case 'open': deps.openPlace(place.key); break;
        case 'withoutYear': if (part.matches('button')) openLetterEvidence(`${nameOf(place)}, ohne Jahr`, of(l => axisYear(l) === null && !isMultiYearSpan(l))); break;
        case 'spans': if (part.matches('button')) openLetterEvidence(`${nameOf(place)}, Datierung über mehrere Jahre`, of(isMultiYearSpan));
    }
}

/** Up and down change the row, left and right the year; left of the first year is the whole place */
function onKey(event) {
    if (event.key === 'Escape' && model.chosen) {
        event.preventDefault();
        release(false);
        return;
    }
    const name = event.target.closest('.py-name');
    if (!name || event.ctrlKey || event.metaKey || event.altKey) return;
    const rows = [...el('py-rows').querySelectorAll('.py-row:not(.hidden)')];
    const at = rows.indexOf(name.closest('.py-row'));
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1, PageDown: Math.min(at + 10, rows.length - 1), PageUp: Math.max(at - 10, 0) }[event.key];
    if (next !== undefined) {
        event.preventDefault();
        rows[next]?.querySelector('.py-name').focus();
        return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const years = [...placeOf(name).years.keys()].sort((a, b) => a - b);
    const year = years[cursor === null ? (step > 0 ? 0 : -1) : years.indexOf(cursor) + step];
    if (year !== undefined) moveCursor(name, year);
    else if (step < 0) moveCursor(name, null);
}
