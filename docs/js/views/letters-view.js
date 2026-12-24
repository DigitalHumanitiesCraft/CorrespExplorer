// Letters view: the filtered letters as a list grouped along the order the reader chose, with
// search, a figure of the selection that jumps within the list, and the letter dialog with all
// records the source holds for one letter. The letters drawer renders its list with the same
// groups and rows (renderLetterGroups).

import { isInBasket } from '../basket.js';
import { debounce, escapeHtml, openModal, closeModal, personAuthority, personKey, mentionKeyIn, letterSenders, letterRecipients, foldText, searchableText, nameMatches, wordsMatcher, isKnownPlace, findCorrespondent } from '../utils.js';
import { conflictingDay, renderLetterEvidence } from '../letter-evidence.js';
import { dateSearchTerms, formatDateWithPrecision, formatPersonName, formatPlaceName, getDatePrecisionClass, sharedLetterLabel } from '../formatters.js';
import { LANGUAGE_COLORS, LETTER_FEATURES, NO_LANGUAGE, isRestLanguage, languageLabel } from '../constants.js';
import { state, isLetterBetween } from '../state-manager.js';
import { elements } from '../dom-cache.js';
import { findEgo } from '../network-model.js';
import { authorityUrl, buildCorrespSearchUrl, buildPersonLink, buildPlaceLink, correspSearchLink, detailRow, toggleBasketButton } from './view-support.js';
import { mountCalendar } from './letters-calendar.js';
import { countOf } from '../selection-ui.js';

let deps = {};
let refreshCalendar;
export let calendarDay = null;
export let calendarDayDirection = '';
let focusSharedDay = false;

export function restoreCalendarDay(day, direction) {
    calendarDay = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
    calendarDayDirection = calendarDay && ['from', 'to'].includes(direction) ? direction : '';
    focusSharedDay = Boolean(calendarDay);
    renderedKey = null;
}
// The letters as rows of the list or, oldest first, as chronicle: 'list' or 'chronik', as in the address
export let letterDisplay = 'list';

export function restoreLetterDisplay(value) {
    letterDisplay = value === 'chronik' ? 'chronik' : 'list';
}
let lettersSortOrder = 'date-desc';
let lettersSearchTerm = '';
// The search as typed, for the address, the export and the search field
export let letterSearch = '';
// The letter whose dialog is open, for the address
export let openLetterId = null;

export function restoreLetterSearch(text) {
    letterSearch = (text || '').trim();
    lettersSearchTerm = foldText(letterSearch);
    if (elements.letterSearch) elements.letterSearch.value = letterSearch;
}

// A filter set from another view opens the letter list without a search left from before, which
// would narrow the result without being asked for
export function clearLetterSearch() {
    restoreLetterSearch('');
}

/**
 * @param {Object} dependencies
 * @param {Function} dependencies.getFilteredLetters
 * @param {Function} dependencies.getAllLetters
 * @param {Function} dependencies.hasActiveFilter
 * @param {Function} dependencies.onAddressChange - called when the search or the open letter changed
 * @param {Function} dependencies.onDisplayChange - called when the reader changes between list and chronicle
 * @param {Function} dependencies.renderChronicle - draws these letters as chronicle
 * @param {Function} dependencies.showExchange - selects all letters between two persons and shows them
 * @param {Function} dependencies.renderLanguageKey - draws the shared language key into a host
 */
export function initLettersView(dependencies) {
    deps = dependencies;
    const searchInput = elements.letterSearch;
    const sortSelect = elements.letterSort;

    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            letterSearch = e.target.value.trim();
            lettersSearchTerm = foldText(letterSearch);
            renderLettersList();
            deps.onAddressChange();
        }, 300));
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            lettersSortOrder = e.target.value;
            renderLettersList();
        });
    }
    document.getElementById('letters-display')?.addEventListener('click', event => {
        const display = event.target.closest('[data-display]')?.dataset.display;
        if (!display || display === letterDisplay) return;
        letterDisplay = display;
        renderLettersList();
        deps.onDisplayChange();
    });
    document.getElementById('letter-modal')?.addEventListener('close', () => {
        openLetterId = null;
        deps.onAddressChange();
    });
    const profileHost = document.getElementById('letters-profile');
    if (profileHost) refreshCalendar = mountCalendar(profileHost, {
        directionOf: letterDirection,
        onDayChange: (day, direction, navigate) => {
            calendarDay = day;
            calendarDayDirection = direction;
            deps.onCalendarDayChange(navigate);
        },
        bindRows: bindLetterRows,
        clearEvidence: container => {
            lists.get(container)?.observer.disconnect();
            lists.delete(container);
        },
        renderEvidence: (container, hits, centre) => renderLetterGroups(container, sortLetters(hits, 'date-asc', centre?.key), { centre })
    });
    bindLetterRows(elements.lettersList);
    bindProfile(document.getElementById('letters-profile'));
}

// Places without a position on the time axis, in the order their groups close the list. The
// labels are those of the sidebar filters, so a state carries one word everywhere
const OFF_AXIS_ORDER = ['dateBound', 'dateText', 'dateImplausible', 'undated'];

/**
 * Why a letter has no place on the time axis, as the key of its sidebar filter, or null when it has one
 * @param {Object} letter
 * @returns {string|null}
 */
export function offAxisReason(letter) {
    if (letter.dateImplausible) return 'dateImplausible';
    if (!letter.date) return letter.dateText ? 'dateText' : 'undated';
    if (letter.dateBound) return 'dateBound';
    return null;
}

const featureLabel = key => LETTER_FEATURES.find(f => f.key === key)?.label || key;

// Date order with the letters off the time axis last in both directions, grouped by their reason
export function compareByDate(a, b, direction) {
    const offA = offAxisReason(a);
    const offB = offAxisReason(b);
    if (offA || offB) {
        if (!offA) return -1;
        if (!offB) return 1;
        return OFF_AXIS_ORDER.indexOf(offA) - OFF_AXIS_ORDER.indexOf(offB);
    }
    return direction * a.date.localeCompare(b.date);
}

/**
 * The person the rows are told from: the person of the person filter, else the person on at least
 * half of all letters (findEgo). Rows then name the other party and the direction instead of
 * repeating that person in every row.
 * @returns {{key: string, name: string}|null}
 */
const egoCache = { letters: null, ego: null };
export function rowCentre() {
    const all = state.getAllLetters();
    const chosen = state.filters?.person;
    // A person only mentioned is no party of the letters; they are told from the central person
    if (chosen && !state.isOnlyMentioned(chosen)) {
        return { key: chosen, name: findCorrespondent(chosen, all)?.name || chosen };
    }
    if (egoCache.letters !== all) {
        egoCache.letters = all;
        egoCache.ego = findEgo(all);
    }
    return egoCache.ego ? { key: egoCache.ego.id, name: egoCache.ego.name } : null;
}

/**
 * Direction of a letter seen from one person: "to" when that person wrote it, "from" when that
 * person received it. `others` are the persons the row names, `also` further recipients beside
 * the centre. Null for a letter the person is not part of.
 * @param {Object} letter
 * @param {string|null} centreKey
 * @returns {{dir: 'to'|'from', others: Array, also: Array}|null}
 */
export function letterDirection(letter, centreKey) {
    if (!centreKey) return null;
    const senders = letterSenders(letter);
    const recipients = letterRecipients(letter);
    if (senders.some(sender => personKey(sender) === centreKey)) {
        return { dir: 'to', others: recipients.filter(r => personKey(r) !== centreKey), also: [] };
    }
    const index = recipients.findIndex(r => personKey(r) === centreKey);
    if (index < 0) return null;
    return { dir: 'from', others: senders, also: recipients.filter((_, i) => i !== index) };
}

// The name a person order sorts by: the other party where the row is told from one person
function personSortName(letter, centreKey) {
    const direction = letterDirection(letter, centreKey);
    const person = direction ? direction.others[0] : letter.sender;
    return person?.name || '';
}

const placeSortName = letter => (isKnownPlace(letter.place_sent) ? letter.place_sent.name : '');

const collator = new Intl.Collator('de', { sensitivity: 'base' });

/**
 * The letters in one of the orders of the list. Names sort alphabetically with letters without a
 * name last, and by date within one name.
 * @param {Array} letters
 * @param {'date-desc'|'date-asc'|'person-asc'|'place-asc'} order
 * @param {string|null} centreKey
 * @returns {Array} a new array
 */
export function sortLetters(letters, order, centreKey = null) {
    if (order === 'date-desc' || order === 'date-asc') {
        const direction = order === 'date-desc' ? -1 : 1;
        return [...letters].sort((a, b) => compareByDate(a, b, direction));
    }
    const nameOf = order === 'place-asc' ? placeSortName : l => personSortName(l, centreKey);
    // Keys once per letter instead of once per comparison
    return letters.map(letter => ({ letter, name: nameOf(letter) }))
        .sort((a, b) => (!a.name - !b.name) || collator.compare(a.name, b.name) || compareByDate(a.letter, b.letter, 1))
        .map(entry => entry.letter);
}

// Above this many letters in one year a date order splits the year into its months
const MONTH_SPLIT = 60;
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

function initialOf(name) {
    const first = foldText(name).trim()[0];
    return first && /[a-z]/.test(first) ? first.toUpperCase() : '#';
}

/**
 * Consecutive groups of sorted letters. A date order groups by year, a year with many letters by
 * month, and closes with one group per reason a letter has no place on the time axis. A name order
 * groups by the initial of the name and closes with the letters without one.
 * @param {Array} sorted - letters in the order of sortLetters
 * @param {string} order
 * @param {{centreKey?: string|null, monthSplit?: number}} [options]
 * @returns {{key: string, top: string, label: string, sub: string, letters: Array}[]}
 */
export function groupLetters(sorted, order, { centreKey = null, monthSplit = MONTH_SPLIT } = {}) {
    let keyOf;
    if (order === 'date-desc' || order === 'date-asc') {
        const perYear = new Map();
        sorted.forEach(l => {
            if (!offAxisReason(l)) perYear.set(l.date.slice(0, 4), (perYear.get(l.date.slice(0, 4)) || 0) + 1);
        });
        keyOf = (letter) => {
            const reason = offAxisReason(letter);
            if (reason) return { key: `off:${reason}`, top: 'off', label: featureLabel(reason), sub: '' };
            const year = letter.date.slice(0, 4);
            if (perYear.get(year) <= monthSplit) return { key: year, top: year, label: year, sub: '' };
            const month = letter.date.length >= 7 ? Number(letter.date.slice(5, 7)) : 0;
            return { key: `${year}-${month}`, top: year, label: year, sub: MONTHS[month - 1] || 'ohne Monat' };
        };
    } else {
        const place = order === 'place-asc';
        keyOf = (letter) => {
            const name = place ? placeSortName(letter) : personSortName(letter, centreKey);
            if (!name) return { key: 'none', top: 'none', label: place ? 'Ohne Ort' : 'Ohne Namen', sub: '' };
            const initial = initialOf(name);
            return { key: initial, top: initial, label: initial === '#' ? 'Andere' : initial, sub: '' };
        };
    }
    const groups = [];
    for (const letter of sorted) {
        const head = keyOf(letter);
        const last = groups[groups.length - 1];
        if (last && last.key === head.key) last.letters.push(letter);
        else groups.push({ ...head, letters: [letter] });
    }
    return groups;
}

/**
 * Columns of the figure above the list: in a date order every year from the first to the last,
 * empty years included so the axis keeps its scale, and one column for the letters off the axis;
 * in a name order one column per initial. Each column counts its letters by language.
 * @param {Array} groups - result of groupLetters
 * @param {string} order
 * @returns {{top: string, label: string, total: number, languages: Map<string, number>}[]}
 */
export function selectionProfile(groups, order) {
    const columns = new Map();
    const column = (top, label) => {
        if (!columns.has(top)) columns.set(top, { top, label, total: 0, languages: new Map() });
        return columns.get(top);
    };
    const dated = order === 'date-desc' || order === 'date-asc';
    if (dated) {
        const years = groups.filter(g => g.top !== 'off').map(g => Number(g.top));
        if (years.length) {
            for (let y = Math.min(...years); y <= Math.max(...years); y++) column(String(y), String(y));
        }
    }
    for (const group of groups) {
        const col = column(group.top, group.top === 'off' ? 'ohne Jahr' : group.label);
        for (const letter of group.letters) {
            const code = letter.language?.code || NO_LANGUAGE;
            const shade = code === NO_LANGUAGE || !isRestLanguage(code) ? code : 'other';
            col.total++;
            col.languages.set(shade, (col.languages.get(shade) || 0) + 1);
        }
    }
    return [...columns.values()];
}

// Search fields of a letter, folded once per letter instead of on every keystroke. The address of the
// edition stays out: its host stands in every letter and would match words such as Graz. A pasted
// address is compared with the address instead (searchedLetters)
const haystacks = new WeakMap();
function haystackOf(letter) {
    let text = haystacks.get(letter);
    if (text === undefined) {
        text = searchableText([
            ...[...letterSenders(letter), ...letterRecipients(letter)].map(p => p.name), letter.place_sent?.name,
            ...(letter.placeAlternatives || []).map(p => p.name), ...(letter.places_received || []).map(p => p.name),
            ...(letter.addresses || [letter.address]), letter.postmark, letter.signature, ...dateSearchTerms(letter), letter.dateSupplied,
            letter.language?.label || (letter.language?.code ? languageLabel(letter.language.code) : ''),
            letter.id
        ].filter(Boolean).join('\n'));
        haystacks.set(letter, text);
    }
    return text;
}

/**
 * Persons these letters mention whose name holds the search term. The search reads what stands on a
 * letter, not whom it mentions, so without this line a person everyone writes about seems absent.
 * @param {Array} letters
 * @param {string} term - folded search term
 * @param {function(Object): string} [keyOf] - key of a mention within the holding (mentionKeyIn)
 * @returns {{key: string, name: string, count: number}[]} the most often mentioned first
 */
export function mentionedMatches(letters, term, keyOf = personKey) {
    if (term.length < 3) return [];
    const found = new Map();
    for (const letter of letters) {
        for (const [key, person] of new Map((letter.mentions?.persons || []).map(p => [keyOf(p), p]))) {
            if (!key || !person.name) continue;
            const entry = found.get(key) || { key, name: person.name, count: 0, hit: nameMatches(person.name, term) };
            entry.count++;
            found.set(key, entry);
        }
    }
    return [...found.values()].filter(entry => entry.hit).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
}

/**
 * The letters the search of the letter list leaves; all of them without a search
 * @param {Array} letters
 * @returns {Array}
 */
export function searchedLetters(letters) {
    if (!lettersSearchTerm) return letters;
    const address = lettersSearchTerm.trim();
    if (/^https?:\/\//.test(address)) return letters.filter(l => foldText(l.url).includes(address));
    const matches = wordsMatcher(lettersSearchTerm);
    return letters.filter(l => matches(haystackOf(l)));
}

const MOST_MENTIONED = 3;
let renderedFrom = null;
let renderedKey = '';

// List and chronicle share search, filters and dialog; order, profile and language key belong to the list
function showDisplay(chronicle) {
    document.querySelectorAll('#letters-display [data-display]').forEach(button =>
        button.setAttribute('aria-pressed', String(button.dataset.display === letterDisplay)));
    elements.lettersList.classList.toggle('hidden', chronicle);
    elements.letterSort?.closest('.list-sort').classList.toggle('hidden', chronicle);
    document.getElementById('letters-key')?.classList.toggle('hidden', chronicle);
    if (chronicle) document.getElementById('letters-profile')?.classList.add('hidden');
    document.getElementById('letters-chronicle')?.classList.toggle('hidden', !chronicle);
    document.querySelectorAll('#letters-view [data-chronicle]').forEach(tool => tool.classList.toggle('hidden', !chronicle));
    document.querySelector('#letters-view .letter-calendar')?.classList.toggle('hidden', chronicle);
}

export function renderLettersList() {
    const container = elements.lettersList;
    if (!container) return;

    const filtered = deps.getFilteredLetters();
    const chronicle = letterDisplay === 'chronik';
    showDisplay(chronicle);
    // The key under the profile is its legend and the language filter (rules 2 and 5); the chronicle
    // has no colours to explain
    if (!chronicle) deps.renderLanguageKey?.(document.getElementById('letters-key'));
    // The same letters in the same order keep their rows, scroll position and focus: switching
    // back to the list or a filter set to the value it has hands out a new array of the same letters
    const temporal = state.filters.temporal;
    const targetYear = state.filters.year ?? (temporal?.min != null && temporal.min === temporal.max ? temporal.min : null);
    const key = `${letterDisplay}|${lettersSearchTerm}|${lettersSortOrder}|${state.filters.person}|${targetYear}`;
    if (key === renderedKey && renderedFrom && filtered.length === renderedFrom.length && filtered.every((l, i) => l === renderedFrom[i])) {
        // A star set in the drawer meanwhile shows here as well
        container.querySelectorAll('.btn-letter-basket[data-letter-id]').forEach(star => {
            const inBasket = isInBasket('letters', star.dataset.letterId);
            star.classList.toggle('in-basket', inBasket);
            star.setAttribute('aria-pressed', String(inBasket));
        });
        return;
    }
    renderedFrom = filtered;
    renderedKey = key;

    const letters = searchedLetters(filtered);
    const centre = rowCentre();
    if (!chronicle) {
        refreshCalendar?.(letters, centre, targetYear, calendarDay, calendarDayDirection, focusSharedDay);
        focusSharedDay = false;
    }

    // The count of the selection stands in the line at the lower edge, as in every view (rule 1).
    // Above the list stand only what the search leaves of it and how the rows are told
    const result = document.getElementById('letters-result');
    if (result) {
        const hits = lettersSearchTerm
            ? `${countOf(letters.length, filtered.length, letters.length === 1 ? 'Brief' : 'Briefe', 'Briefen')} ${letters.length === 1 ? 'enthält' : 'enthalten'} den Suchbegriff`
            : '';
        // No hit: the sentence of the empty state says it, a zero above it would repeat it
        result.innerHTML = letters.length === 0 ? ''
            : `${escapeHtml(hits)}${centre && !chronicle ? `<span class="lv-centre">${hits ? '. ' : ''}Mit ${escapeHtml(centre.name)}: „von“ nennt den Absender, „an“ den Empfänger</span>` : ''}`;
    }
    const mentionedHost = document.getElementById('letters-mentioned');
    if (mentionedHost) {
        const persons = lettersSearchTerm ? mentionedMatches(filtered, lettersSearchTerm, mentionKeyIn(state.getAllLetters())) : [];
        mentionedHost.classList.toggle('hidden', !persons.length);
        // A name is a button only where a filter stands for exactly the letters it counts
        const keyOf = mentionKeyIn(state.getAllLetters());
        const selections = persons.slice(0, MOST_MENTIONED).map(p => deps.mentionSelection(p.key,
            filtered.filter(letter => letter.mentions?.persons?.some(mention => keyOf(mention) === p.key))));
        mentionedHost.innerHTML = persons.length ? `Genannt in anderen Briefen: ${persons.slice(0, MOST_MENTIONED)
            .map((p, i) => {
                const label = `${escapeHtml(p.name)} (${countOf(p.count, p.count, p.count === 1 ? 'Brief' : 'Briefe')})`;
                return selections[i] ? `<button type="button" data-mention="${i}">${label}</button>` : label;
            }).join(', ')}${
            persons.length > MOST_MENTIONED ? ` und ${persons.length - MOST_MENTIONED} weitere Namen` : ''}` : '';
        mentionedHost.querySelectorAll('[data-mention]').forEach(button =>
            button.addEventListener('click', selections[button.dataset.mention]));
    }
    // The brackets are explained once where they occur, not only in a tooltip
    document.getElementById('letters-legend')?.classList.toggle('hidden',
        !letters.some(hasBrackets));

    const profileHost = document.getElementById('letters-profile');
    if (letters.length === 0) {
        profileHost?.classList.add('hidden');
        document.getElementById('letters-chronicle').classList.add('hidden');
        container.classList.remove('hidden');
        lists.get(container)?.observer.disconnect();
        lists.delete(container);
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-envelope" aria-hidden="true"></i>
                <p>${lettersSearchTerm ? `Der Suchbegriff kommt bei keinem Brief${deps.hasActiveFilter() ? ' dieser Auswahl' : ''} in Absender, Empfänger, Ort, Datum oder Signatur vor.` : 'Keine Briefe gefunden.'} ${deps.hasActiveFilter() ? 'Über der Liste lassen sich die Filter aufheben.' : ''}</p>
            </div>
        `;
        return;
    }

    if (chronicle) {
        deps.renderChronicle(letters);
        return;
    }
    const list = renderLetterGroups(container, sortLetters(letters, lettersSortOrder, centre?.key), {
        order: lettersSortOrder,
        centre,
        onPosition: tops => markProfile(profileHost, tops)
    });
    if (profileHost) {
        profileHost.classList.toggle('hidden', targetYear != null && lettersSortOrder.startsWith('date'));
        profile.columns = selectionProfile(list.groups, lettersSortOrder);
        profile.dated = lettersSortOrder.startsWith('date');
        profile.list = list;
        profile.tops = new Set();
        drawProfile(profileHost);
    }
}

// Rows rendered per step: a group is laid out as an empty stretch of its estimated height, and its
// rows are written when that stretch comes near the visible part of the list. A selection of the
// whole archive opens without building some ten thousand rows, and the scroll bar and a jump to a
// year still reach every letter.
const CHUNK = 50;
const lists = new WeakMap();

/**
 * Render sorted letters as groups of rows into a scrolling container. Used by the letter list and
 * the letters drawer, so both show the same groups and rows.
 * @param {HTMLElement} container - the element that scrolls
 * @param {Array} sorted - letters in their final order
 * @param {{order?: string, centre?: {key: string, name: string}|null, onPosition?: function(Set<string>): void}} [options]
 * @returns {{groups: Array, jumpTo: function(string, {focus?: boolean}=): void}}
 */
export function renderLetterGroups(container, sorted, { order = 'date-asc', centre = rowCentre(), onPosition = null } = {}) {
    lists.get(container)?.observer.disconnect();
    const groups = groupLetters(sorted, order, { centreKey: centre?.key });
    const list = {
        groups,
        centre,
        compactDate: order.startsWith('date'),
        onPosition,
        current: null,
        observer: null,
        jumpTo: (top, options) => jumpTo(container, top, options)
    };
    lists.set(container, list);
    const idBase = `${container.id || 'letters'}-group`;
    container.classList.add('lv-scroll');
    container.classList.toggle('lv-scroll--pairs', !centre);
    container.classList.toggle('lv-scroll--compact', list.compactDate);
    container.classList.toggle('lv-scroll--plain', !sorted.some(l => hasNotes(l, centre?.key)));
    container.innerHTML = `<ol class="lv-groups">${groups.map((group, gi) => {
        const chunks = [];
        for (let start = 0; start < group.letters.length; start += CHUNK) {
            chunks.push(`<li class="lv-pending" aria-hidden="true" data-group="${gi}" data-start="${start}" style="--rows: ${Math.min(CHUNK, group.letters.length - start)}"></li>`);
        }
        return `<li class="lv-group" data-top="${escapeHtml(group.top)}">
            <div class="lv-label" id="${idBase}-${gi}"><span class="lv-label__main">${escapeHtml(group.label)}</span>${group.sub ? `<span class="lv-label__sub">${escapeHtml(group.sub)}</span>` : ''}</div>
            <ol class="lv-rows" aria-labelledby="${idBase}-${gi}">${chunks.join('')}</ol>
        </li>`;
    }).join('')}</ol>`;

    list.observer = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) fillChunk(container, entry.target); });
    }, { root: container, rootMargin: '600px 0px' });
    container.querySelectorAll('.lv-pending').forEach(p => list.observer.observe(p));
    container.scrollTop = 0;
    // The first rows are written at once, so focus can move to the first letter right away
    const first = container.querySelector('.lv-pending');
    if (first) fillChunk(container, first);

    if (!container.dataset.positionBound) {
        container.dataset.positionBound = 'true';
        let frame = 0;
        const report = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => { frame = 0; reportPosition(container); });
        };
        container.addEventListener('scroll', report, { passive: true });
        // A list rendered while its view was hidden reports once it has a height
        new ResizeObserver(report).observe(container);
    }
    requestAnimationFrame(() => reportPosition(container));
    return list;
}

function fillChunk(container, pending) {
    const list = lists.get(container);
    if (!list || !pending.isConnected) return;
    list.observer.unobserve(pending);
    const group = list.groups[Number(pending.dataset.group)];
    const start = Number(pending.dataset.start);
    const rows = group.letters.slice(start, start + CHUNK)
        .map(letter => letterRowHtml(letter, { centre: list.centre, compactDate: list.compactDate })).join('');
    const parent = pending.parentElement;
    pending.outerHTML = rows;
    // The stretch left for the rows not yet written follows the height rows really take
    if (!list.measured) {
        const shown = parent.querySelectorAll('.letter-card');
        const height = parent.getBoundingClientRect().height;
        // A list rendered while its view is hidden has no height yet; it measures on a later step
        if (shown.length && height > 0) {
            list.measured = true;
            container.style.setProperty('--lv-row-height', `${height / shown.length}px`);
        }
    }
    // Rows written change the offsets; the figure follows once the frame is laid out
    if (!list.positionFrame) {
        list.positionFrame = requestAnimationFrame(() => { list.positionFrame = 0; reportPosition(container); });
    }
}

// The groups in sight, by their column in the figure; groups are in document order, so the first
// one in sight is found by halving
function reportPosition(container) {
    const list = lists.get(container);
    if (!list?.onPosition) return;
    const groupEls = container.querySelectorAll('.lv-group');
    const top = container.scrollTop;
    const bottom = top + container.clientHeight;
    let lo = 0;
    let hi = groupEls.length - 1;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        const el = groupEls[mid];
        if (el.offsetTop + el.offsetHeight <= top) lo = mid + 1;
        else hi = mid;
    }
    const tops = new Set();
    for (let i = lo; i < groupEls.length && groupEls[i].offsetTop < bottom; i++) tops.add(groupEls[i].dataset.top);
    const key = [...tops].join('|');
    if (key === list.current) return;
    list.current = key;
    list.onPosition(tops);
}

/**
 * Scroll the list to the first group of a column of the figure. With focus, the keyboard continues
 * at the first letter of that group.
 */
function jumpTo(container, top, { focus = false } = {}) {
    const groupEl = container.querySelector(`.lv-group[data-top="${CSS.escape(top)}"]`);
    if (!groupEl) return;
    const first = groupEl.querySelector('.lv-pending');
    if (first) fillChunk(container, first);
    const settle = (frames) => {
        container.scrollTop = groupEl.offsetTop;
        // Rows written above the target in the frames after the jump can move it; follow it briefly
        if (frames > 0) requestAnimationFrame(() => settle(frames - 1));
    };
    settle(3);
    if (focus) groupEl.querySelector('.letter-toggle')?.focus({ preventScroll: true });
}

/** Scroll a rendered list to one letter and hand it the focus */
export function showInList(container, letter) {
    const groups = lists.get(container)?.groups || [];
    const gi = groups.findIndex(group => group.letters.includes(letter));
    if (gi < 0) return;
    const start = Math.floor(groups[gi].letters.indexOf(letter) / CHUNK) * CHUNK;
    const pending = container.querySelector(`.lv-pending[data-group="${gi}"][data-start="${start}"]`);
    if (pending) fillChunk(container, pending);
    const row = container.querySelectorAll('.lv-group')[gi].querySelector(`[data-letter-id="${CSS.escape(letter.id)}"]`)?.closest('.letter-card');
    if (!row) return;
    const settle = frames => {
        container.scrollTop += row.getBoundingClientRect().top - container.getBoundingClientRect().top - container.clientHeight / 3;
        if (frames > 0) requestAnimationFrame(() => settle(frames - 1));
    };
    settle(3);
    row.querySelector('.letter-toggle')?.focus({ preventScroll: true });
}

const profile = { columns: [], dated: true, list: null, tops: new Set() };

// Gap in pixels a year label needs beside the next one
const TICK_SPACE = 64;
const TICK_STEPS = [1, 2, 5, 10, 20, 25, 50, 100];

function drawProfile(host) {
    const columns = profile.columns;
    const max = Math.max(1, ...columns.map(c => c.total));
    const axisColumns = columns.filter(c => c.top !== 'off').length;
    const width = host.clientWidth || 600;
    const step = profile.dated
        ? TICK_STEPS.find(s => (width / Math.max(1, axisColumns)) * s >= TICK_SPACE) || 100
        : 1;
    const colourOf = code => LANGUAGE_COLORS[code] || LANGUAGE_COLORS.other;
    const hasLanguages = columns.some(c => [...c.languages.keys()].some(code => code !== NO_LANGUAGE));
    // Bottom to top in the order of the language colours, the most frequent language at the base
    const order = Object.keys(LANGUAGE_COLORS);
    const rank = code => (order.indexOf(code) < 0 ? order.length : order.indexOf(code));

    // The figure is one listbox: its columns are options, so it takes one tab stop and no control
    // per year (the density limit counts controls in the first screen)
    host.innerHTML = `<div class="lv-profile__bars">${columns.map((col, i) => {
        const off = col.top === 'off';
        const tick = off || !profile.dated || Number(col.top) % step === 0
            ? `<span class="lv-bar__tick" aria-hidden="true">${escapeHtml(col.label)}</span>` : '';
        if (col.total === 0) return `<span class="lv-bar lv-bar--empty" aria-hidden="true">${tick}</span>`;
        const segments = hasLanguages
            ? [...col.languages].sort((a, b) => rank(a[0]) - rank(b[0]))
                .map(([code, n]) => `<span class="lv-bar__seg" style="flex-grow: ${n}; background: ${colourOf(code)}"></span>`).join('')
            : `<span class="lv-bar__seg lv-bar__seg--plain" style="flex-grow: 1"></span>`;
        const name = `${off ? 'Ohne Platz auf der Zeitachse' : col.label}: ${col.total.toLocaleString('de-DE')} ${col.total === 1 ? 'Brief' : 'Briefe'}`;
        return `<span class="lv-bar${off ? ' lv-bar--off' : ''}" role="option" id="letters-profile-${i}" aria-selected="false" data-top="${escapeHtml(col.top)}" aria-label="${escapeHtml(name)}" title="${escapeHtml(name)}">
            <span class="lv-bar__stack" style="height: ${Math.max(4, (col.total / max) * 100)}%">${segments}</span>${tick}
        </span>`;
    }).join('')}</div>`;
    host.removeAttribute('aria-activedescendant');
    // A figure drawn again for a new width keeps the mark of where the list is
    markProfile(host, profile.tops);
    host.setAttribute('aria-label', profile.dated
        ? 'Briefe je Jahr. Pfeiltasten wählen ein Jahr, Enter springt in der Liste dorthin.'
        : 'Briefe je Anfangsbuchstabe. Pfeiltasten wählen einen Buchstaben, Enter springt in der Liste dorthin.');
}

function markProfile(host, tops) {
    profile.tops = tops;
    host?.querySelectorAll('.lv-bar[data-top]').forEach(bar => bar.classList.toggle('is-current', tops.has(bar.dataset.top)));
}

// The column the keyboard stands on, announced through aria-activedescendant
function setActiveColumn(host, bar) {
    host.querySelectorAll('.lv-bar.is-active').forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
    if (!bar) return;
    bar.classList.add('is-active');
    bar.setAttribute('aria-selected', 'true');
    host.setAttribute('aria-activedescendant', bar.id);
}

// One tab stop for the figure: arrow keys move between its columns, Enter or Space jumps to the
// column's letters and hands the keyboard to the first of them; a click jumps there as well
function bindProfile(host) {
    if (!host || host.dataset.bound) return;
    host.dataset.bound = 'true';
    host.addEventListener('click', (e) => {
        const bar = e.target.closest('.lv-bar[data-top]');
        if (!bar || !profile.list) return;
        setActiveColumn(host, bar);
        profile.list.jumpTo(bar.dataset.top);
    });
    // Focus starts on the column the list shows
    host.addEventListener('focus', () => {
        if (!host.querySelector('.lv-bar.is-active')) {
            setActiveColumn(host, host.querySelector('.lv-bar.is-current') || host.querySelector('.lv-bar[data-top]'));
        }
    });
    host.addEventListener('keydown', (e) => {
        const bars = [...host.querySelectorAll('.lv-bar[data-top]')];
        const index = bars.findIndex(b => b.classList.contains('is-active'));
        if ((e.key === 'Enter' || e.key === ' ') && index >= 0 && profile.list) {
            e.preventDefault();
            profile.list.jumpTo(bars[index].dataset.top, { focus: true });
            return;
        }
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: bars.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        setActiveColumn(host, bars[Math.max(0, Math.min(bars.length - 1, next))]);
    });
    // The year labels thin out by the width the figure has
    let width = 0;
    new ResizeObserver(entries => {
        const now = Math.round(entries[0].contentRect.width);
        if (now && Math.abs(now - width) > 40 && profile.columns.length) {
            width = now;
            drawProfile(host);
            if (profile.list) reportPosition(elements.lettersList);
        }
    }).observe(host);
}

const forwardedTo = letter => (letter.furtherActions || []).filter(a => a.type === 'forwarded').flatMap(a => a.persons);

const hasBrackets = letter => Boolean(letter.dateInferred || letter.place_sent?.inferred
    || letter.placeAlternatives?.some(p => p.inferred));

// Whether a row has anything in its last column; a list without any drops that column
function hasNotes(letter, centreKey) {
    return Boolean(letter.postmark || letter.address || letter.signature || letter.records?.length > 1
        || conflictingDay(letter.date, letter.dateWording)
        || letter.dateSupplied || letter.placeAlternatives?.length || letter.sharedSignature?.length
        || forwardedTo(letter).length || letterDirection(letter, centreKey)?.also.length);
}

// Further places of sending in the notation of the place column, an inferred one in brackets
const alternativesHtml = letter => (letter.placeAlternatives || [])
    .map(p => formatPlaceName(p.name, p.geonames_id ? 'exact' : 'region', p.inferred)).join('; ');
const alternativesLabel = letter => (letter.placeAlternatives?.length === 1 ? 'Weiterer Absendeort' : 'Weitere Absendeorte');

const namesHtml = persons => (persons.length
    ? persons.map(p => formatPersonName(p.name, p.precision)).join('; ')
    : formatPersonName(null));

/**
 * One letter as a row: star of the basket, date, the persons as the button that opens the letter,
 * place, language and what the source records beyond that. The columns line up across rows.
 * Told from one person (rowCentre), a row names the other party with "von" or "an".
 * @param {Object} letter
 * @param {{centre?: {key: string}|null, compactDate?: boolean}} [options] - compactDate leaves the
 *   year of a plain day date to the label of its group
 * @returns {string} escaped HTML of an li element
 */
function letterRowHtml(letter, { centre = null, compactDate = false } = {}) {
    const direction = letterDirection(letter, centre?.key);
    const who = direction
        ? `<span class="lv-dir">${direction.dir === 'to' ? 'an' : 'von'}</span> <span class="lv-name">${namesHtml(direction.others)}</span>`
        : `<span class="lv-name">${namesHtml(letterSenders(letter))}</span>
           <span class="letter-arrow" role="img" aria-label="an"><i class="fas fa-arrow-right" aria-hidden="true"></i></span>
           <span class="lv-name">${namesHtml(letterRecipients(letter))}</span>`;

    const plainDay = compactDate && letter.datePrecision === 'day' && !letter.dateInferred
        && letter.dateCertainty !== 'low' && !offAxisReason(letter) && /^\d{4}-\d{2}-\d{2}$/.test(letter.date || '');
    const date = plainDay
        ? `${Number(letter.date.slice(8, 10))}.${Number(letter.date.slice(5, 7))}.`
        : formatDateWithPrecision(letter);
    const dateClass = getDatePrecisionClass(letter.datePrecision, letter.dateCertainty);
    const placeName = formatPlaceName(letter.place_sent?.name, letter.place_sent?.precision, letter.place_sent?.inferred);
    // The language is its colour field together with its name, so the meaning never rests on the
    // colour alone; the colour ties the row to the key above the list
    const code = letter.language?.code;
    const languageName = code ? escapeHtml(letter.language.label || languageLabel(code)) : '';
    const language = code
        ? `<span class="lang-swatch" style="background: ${LANGUAGE_COLORS[code] || LANGUAGE_COLORS.other}" aria-hidden="true"></span>${languageName}`
        : '';

    const labelled = (label, valueHtml) => (valueHtml
        ? `<span class="letter-meta__labelled"><span class="letter-meta__label">${label}</span> ${valueHtml}</span>` : '');
    const forwarded = forwardedTo(letter);
    const recordNote = letter.records?.length > 1
        ? `${letter.records.length} Einträge in der Quelle${letter.recordsDiffer ? ', Angaben weichen ab' : ''}` : '';
    const sharedNote = letter.sharedSignature?.length
        ? `Gleiche Signatur wie ${letter.sharedSignature.map(sharedLetterLabel).join('; ')}` : '';
    const inBasket = isInBasket('letters', letter.id);

    // The persons are the button that opens the letter; the star stays a sibling control
    return `<li class="letter-card" data-id="${escapeHtml(letter.id || '')}">
        <button type="button" class="btn-letter-basket ${inBasket ? 'in-basket' : ''}"
                data-letter-id="${escapeHtml(letter.id || '')}"
                aria-label="Im Wissenskorb" aria-pressed="${inBasket}"
                title="${inBasket ? 'Aus Korb entfernen' : 'Zum Korb hinzufügen'}">
            <i class="fas fa-star" aria-hidden="true"></i>
        </button>
        <span class="lv-date letter-date ${dateClass}">${date}</span>
        <button type="button" class="letter-toggle lv-who" aria-haspopup="dialog">${who}</button>
        <span class="lv-place">${isKnownPlace(letter.place_sent) ? '<span class="lv-dir">aus</span> ' : ''}${placeName}</span>
        <span class="lv-lang">${language}</span>
        <span class="letter-meta lv-notes">${[
            direction?.also.length ? labelled('Auch an', namesHtml(direction.also)) : '',
            forwarded.length ? labelled('Weitergeleitet an', namesHtml(forwarded)) : '',
            conflictingDay(letter.date, letter.dateWording) ? labelled('Datumswortlaut', escapeHtml(letter.dateWording)) : '',
            labelled('Ergänztes Datum', escapeHtml(letter.dateSupplied || '')),
            labelled(alternativesLabel(letter), alternativesHtml(letter)),
            labelled('Poststempel', escapeHtml(letter.postmark || '')),
            letter.addresses
                ? labelled('Anschriften', letter.addresses.map(escapeHtml).join(' | '))
                : labelled('Anschrift', escapeHtml(letter.address || '')),
            labelled('Signatur', escapeHtml(letter.signature || '')),
            recordNote ? `<span class="letter-meta__note">${recordNote}</span>` : '',
            sharedNote ? `<span class="letter-meta__note">${escapeHtml(sharedNote)}</span>` : ''
        ].join('')}</span>
    </li>`;
}

/**
 * Clicks of a list of letter rows, bound once on the list so rows added later need no listener of
 * their own: the star toggles the basket, the rest of a row opens the letter.
 * @param {HTMLElement|null} container
 */
export function bindLetterRows(container, resolveRecord) {
    if (!container || container.dataset.rowsBound) return;
    container.dataset.rowsBound = 'true';
    container.addEventListener('click', (e) => {
        const star = e.target.closest('.btn-letter-basket');
        if (star) {
            if (star.dataset.letterId) toggleBasketButton(star, 'letters', star.dataset.letterId);
            return;
        }
        const card = e.target.closest('.letter-card');
        if (!card || e.target.closest('a')) return;
        // The dialog returns focus to the element that had it, so the row's button takes it first
        card.querySelector('.letter-toggle')?.focus();
        showLetterDetail(resolveRecord?.(card.dataset.id) || card.dataset.id);
    });
}

/**
 * The exchange a letter belongs to, with its neighbours in time. The pair is the chosen person, or
 * else the central person of the holding, and the other party of the letter; of several recipients
 * the first counts. All letters are read, so a filter hides no neighbour.
 * @param {Object} letter
 * @param {Array} letters
 * @param {{person?: string|null, partner?: string|null, centre?: string|null}} [view]
 * @returns {{person: Object, partner: Object, total: number, dated: boolean, previous: Object|null, next: Object|null}|null}
 *   null when a party is missing or a letter goes to its own sender
 */
export function exchangeOf(letter, letters, { person = null, partner = null, centre = null } = {}) {
    const senders = letterSenders(letter).filter(personKey);
    const recipients = letterRecipients(letter).filter(personKey);
    const parties = [...senders, ...recipients];
    const chosen = [person, centre].map(key => key && parties.find(p => personKey(p) === key)).find(Boolean) || senders[0];
    if (!chosen) return null;
    const key = personKey(chosen);
    const others = (senders.some(p => personKey(p) === key) ? recipients : senders).filter(p => personKey(p) !== key);
    const other = others.find(p => personKey(p) === partner) || others[0];
    if (!other) return null;
    const between = letters.filter(l => isLetterBetween(l, key, personKey(other)));
    const order = sortLetters(between.filter(l => !offAxisReason(l)), 'date-asc');
    // A file can repeat an id, so the record itself counts before its id
    const position = order.includes(letter) ? order.indexOf(letter) : order.findIndex(l => l.id === letter.id);
    // The central person is party to most letters, so the exchange is named after the other one
    const [first, second] = key === person || key !== centre ? [chosen, other] : [other, chosen];
    return {
        person: first, partner: second, total: between.length, dated: position >= 0,
        previous: position > 0 ? order[position - 1] : null,
        next: position >= 0 ? order[position + 1] || null : null
    };
}

function exchangeHtml(exchange) {
    const { person, partner, total } = exchange;
    const surname = p => String(p.name || '').split(',')[0].trim() || 'Unbekannt';
    const same = surname(person) === surname(partner);
    const nameOf = p => (same ? p.name : surname(p));
    const pair = `${nameOf(person)} und ${nameOf(partner)}`;
    if (total < 2) return `<p class="letter-exchange__quiet">Einziger Brief zwischen ${escapeHtml(pair)} in diesem Bestand</p>`;
    const step = (letter, side, label, end) => {
        if (!letter) return `<span class="letter-exchange__quiet">${end}</span>`;
        const byFirst = letterSenders(letter).some(p => personKey(p) === personKey(person));
        const [from, to] = byFirst ? [person, partner] : [partner, person];
        return `<button type="button" class="letter-exchange__step" data-step="${side}">
            <span class="letter-exchange__label">${label}</span>
            <span>${formatDateWithPrecision(letter)}, ${escapeHtml(nameOf(from))} an ${escapeHtml(nameOf(to))}</span></button>`;
    };
    const steps = exchange.dated
        ? `<div class="letter-exchange__steps">${step(exchange.previous, 'previous', 'Voriger Brief', 'Erster datierter Brief')}${step(exchange.next, 'next', 'Nächster Brief', 'Letzter datierter Brief')}</div>`
        : '<p class="letter-exchange__quiet">Ohne genaues Jahr hat dieser Brief keinen Platz in der Reihenfolge.</p>';
    return `<button type="button" class="letter-open-link letter-exchange__all">Alle ${total.toLocaleString('de-DE')} Briefe zwischen ${escapeHtml(pair)}</button>${steps}`;
}

// A person of the letter opens in the tool; the authority record is the smaller link beside it
function personInTool(person, key = personKey(person)) {
    if (!key) return buildPersonLink(person);
    const ref = personAuthority(person);
    const url = ref && authorityUrl(ref.authority, ref.id);
    const name = escapeHtml(person.name || key);
    return `<button type="button" class="letter-open-link letter-person" data-person="${escapeHtml(key)}" title="${name} auf der Zeitachse öffnen">${name}</button>${
        url ? ` <a class="letter-authority" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${name} in ${escapeHtml(ref.authority.toUpperCase())}">${escapeHtml(ref.authority.toUpperCase())}</a>` : ''}`;
}

/**
 * Dialog of one letter with everything the source records about it
 * @param {string|object} record - Pass a source record when the current selection already has it.
 * @param {{person: string, partner: string}|null} [pair] - the exchange one is stepping through; a
 *   letter to several recipients would otherwise continue with its first one
 */
export function showLetterDetail(record, pair = null) {
    const letter = typeof record === 'object' ? record : deps.getAllLetters().find(l => l.id === record);
    if (!letter) return;

    const modal = elements.getById('letter-modal');
    const title = elements.getById('letter-modal-title');
    const body = elements.getById('letter-modal-body');

    if (!modal || !body) return;

    const sender = letterSenders(letter).map(s => s.name).join('; ') || 'Unbekannt';
    const recipient = letterRecipients(letter).map(r => r.name).join('; ') || 'Unbekannt';
    title.textContent = `${sender} an ${recipient}`;

    let html = '<div class="letter-detail">';

    // First in the dialog, so the steps keep their place while one reads letter after letter
    const { person, partner } = state.filters;
    const exchange = exchangeOf(letter, deps.getAllLetters(), pair || {
        person: state.isOnlyMentioned(person) ? null : person, partner, centre: rowCentre()?.key
    });
    if (exchange) html += `<nav class="letter-exchange" aria-label="Briefwechsel">${exchangeHtml(exchange)}</nav>`;

    html += '<div class="letter-detail-section">';
    html += '<h4>Grunddaten</h4>';
    html += detailRow('Absender', letterSenders(letter).map(p => personInTool(p)).join('; ') || buildPersonLink(null));
    html += detailRow('Empfänger', letterRecipients(letter).map(p => personInTool(p)).join('; ') || buildPersonLink(null));
    if (letter.language?.label) html += detailRow('Sprache', escapeHtml(letter.language.label));
    html += renderLetterEvidence(letter, deps.getLetterEvidenceContext(letter), buildPersonLink);
    // Further places of sending the source names; the place above stays the one the views count
    if (letter.placeAlternatives?.length) {
        html += detailRow(alternativesLabel(letter), letter.placeAlternatives
            .map(p => (p.inferred ? formatPlaceName(p.name, 'exact', true) : buildPlaceLink(p))).join('; '));
    }
    if (letter.postmark) html += detailRow('Poststempel', escapeHtml(letter.postmark));
    // Each address on its own line where the letter carries several
    if (letter.addresses) {
        html += detailRow('Anschriften', letter.addresses.map(a => `<span class="letter-detail-line">${escapeHtml(a)}</span>`).join(''));
    } else if (letter.address) {
        html += detailRow('Anschrift', escapeHtml(letter.address));
    }
    if (letter.placeAlternatives?.some(p => p.inferred)) {
        html += '<p class="list-legend">Die Edition hat die weiteren Orte in eckigen Klammern erschlossen.</p>';
    }
    if (letter.recordsDiffer) {
        html += '<p class="list-legend">Die Angaben oben folgen dem ersten Eintrag der Quelle mit Datum, fehlende Angaben sind aus den übrigen Einträgen ergänzt. Alle Einträge stehen darunter.</p>';
    }
    html += '</div>';

    // A letter of another file with the same identified sender, recipients and day; the reader decides
    if (letter.parallels?.length) {
        html += '<div class="letter-detail-section">';
        html += '<h4>Möglicherweise derselbe Brief in einer anderen Datei</h4>';
        html += '<ul class="letter-records">';
        html += letter.parallels.map(p => `<li><span class="letter-records__id">${escapeHtml(p.id)}</span> ${escapeHtml(p.file)}</li>`).join('');
        html += '</ul>';
        html += '<p class="list-legend">Absender, Empfänger und Tag stimmen überein. Beide Einträge bleiben getrennt und zählen einzeln.</p>';
        html += '</div>';
    }

    // Other letters the source files under the same shelfmark with another date; each opens here
    const shared = (letter.sharedSignature || []).filter(s => s.id);
    if (shared.length) {
        html += '<div class="letter-detail-section">';
        html += '<h4>Unter derselben Signatur</h4>';
        html += '<ul class="letter-records">';
        html += shared.map(s => `<li><button type="button" class="letter-open-link" data-letter-id="${escapeHtml(s.id)}">${escapeHtml(sharedLetterLabel(s))}</button> <span class="letter-records__id">${escapeHtml(s.id)}</span></li>`).join('');
        html += '</ul>';
        html += '<p class="list-legend">Die Signatur steht für mehrere Briefe mit verschiedenem Datum. Jeder zählt einzeln.</p>';
        html += '</div>';
    }

    // Several records of the source for one letter are listed as they stand, nothing is decided between them
    if (letter.records?.length > 1) {
        html += '<div class="letter-detail-section">';
        html += `<h4>${letter.records.length} Einträge in der Quelle${letter.recordsDiffer ? ', Angaben weichen ab' : ''}</h4>`;
        html += '<ul class="letter-records">';
        html += letter.records.map(record => `<li><span class="letter-records__id">${escapeHtml(record.id)}</span> ${escapeHtml([
            record.sender || 'ohne Absender',
            `an ${record.recipients.join('; ') || 'ohne Empfänger'}`,
            record.place || 'ohne Ort',
            record.date || 'ohne Datum'
        ].join(', '))}</li>`).join('');
        html += '</ul></div>';
    }

    const mentionSections = [
        ['Erwähnte Themen', letter.mentions?.subjects, s => escapeHtml(s.label)],
        ['Erwähnte Personen', letter.mentions?.persons, p => personInTool(p, mentionKeyIn(state.getAllLetters())(p))],
        ['Erwähnte Orte', letter.mentions?.places, p => buildPlaceLink(p)]
    ];
    for (const [heading, items, render] of mentionSections) {
        if (!items?.length) continue;
        html += `<div class="letter-detail-section"><h4>${heading}</h4><div class="letter-detail-tags">`;
        html += items.map(item => `<span class="letter-detail-tag">${render(item)}</span>`).join('');
        html += '</div></div>';
    }

    html += '<div class="letter-detail-actions">';
    const inBasket = isInBasket('letters', letter.id);
    html += `<button type="button" class="btn btn-basket ${inBasket ? 'in-basket' : ''}" data-letter-id="${escapeHtml(letter.id)}">
        <i class="fas fa-star" aria-hidden="true"></i> <span class="btn-basket-label">${inBasket ? 'Im Korb' : 'Zum Korb'}</span>
    </button>`;

    const senderCorrespUrl = buildCorrespSearchUrl(letter.sender);
    const recipientLinks = letterRecipients(letter)
        .map(r => [buildCorrespSearchUrl(r), r.name]).filter(([url]) => url);
    if (senderCorrespUrl || recipientLinks.length) {
        html += '<div class="corresp-search-links">';
        if (senderCorrespUrl) html += correspSearchLink(senderCorrespUrl, letter.sender.name, 'btn btn-secondary');
        html += recipientLinks.map(([url, name]) => correspSearchLink(url, name, 'btn btn-secondary')).join('');
        html += '</div>';
    }
    html += '</div></div>';

    body.innerHTML = html;
    // The dialog shows the other letter in place; its close button takes the focus the removed
    // button had, and closing still returns to the row the dialog was opened from
    body.querySelectorAll('.letter-open-link[data-letter-id]').forEach(btn => btn.addEventListener('click', () => {
        showLetterDetail(btn.dataset.letterId);
        modal.querySelector('.modal-close')?.focus();
    }));
    body.querySelectorAll('.letter-person').forEach(btn => btn.addEventListener('click', () => {
        // Closed after the step, so the entry left behind still names this letter
        deps.openPerson(btn.dataset.person);
        closeModal(modal);
    }));
    // Stepping keeps the focus on the same step, at the end of the exchange on the other one
    body.querySelectorAll('.letter-exchange__step').forEach(btn => btn.addEventListener('click', () => {
        const { step } = btn.dataset;
        showLetterDetail(exchange[step], { person: personKey(exchange.person), partner: personKey(exchange.partner) });
        (body.querySelector(`[data-step="${step}"]`) || body.querySelector('[data-step]'))?.focus();
    }));
    body.querySelector('.letter-exchange__all')?.addEventListener('click', () => {
        closeModal(modal);
        deps.showExchange(personKey(exchange.person), personKey(exchange.partner), letter);
    });

    const basketBtn = body.querySelector('.btn-basket[data-letter-id]');
    basketBtn?.addEventListener('click', () => {
        // The visible label carries the state, so no aria-pressed here
        const nowInBasket = toggleBasketButton(basketBtn, 'letters', basketBtn.dataset.letterId, { pressed: false });
        basketBtn.querySelector('.btn-basket-label').textContent = nowInBasket ? 'Im Korb' : 'Zum Korb';
        // The star of the row behind the dialog, in the letter list or the drawer, shows the same state
        document.querySelectorAll(`.btn-letter-basket[data-letter-id="${CSS.escape(basketBtn.dataset.letterId)}"]`).forEach(rowStar => {
            rowStar.classList.toggle('in-basket', nowInBasket);
            rowStar.setAttribute('aria-pressed', String(nowInBasket));
            rowStar.title = nowInBasket ? 'Aus Korb entfernen' : 'Zum Korb hinzufügen';
        });
    });

    openModal(modal);
    openLetterId = letter.id;
    deps.onAddressChange();
}
