// Person profile: one person of the holding on one time axis. Above, the letters of other
// correspondences that mention the person; below it the letters from that person over the axis and
// the letters to that person under it, and at the foot all letters of the selection for comparison,
// because a year with more mentions may simply be a year with more letters. A side without letters is
// named as absent from the holding; the view never says why. Plain CMIF has no mentions and shows the
// exchange alone. Every mark opens its letters in the drawer (US-05, US-47). What limits a reading stands
// behind a sign at the row or the pause it concerns, not as a sentence. Below the figure stand who
// mentions the person and whom the person mentions, each with the way to that person and to the letters.

import { NO_LANGUAGE } from '../constants.js';
import { axisYear, escapeHtml, isUnnamedPerson, letterSenders, mentionKeyIn, namedPersons, personKey, findCorrespondent, subjectsByKey } from '../utils.js';
import { isLetterBetween, state } from '../state-manager.js';
import { formatNumber as fmt, formatSingleDate } from '../formatters.js';
import { languageCategory, languageColor, languageOrder } from '../selection-ui.js';
import { renderDataTable } from './view-support.js';
import { axisInterval, binLetters, letterSide } from './timeline-view.js';
import { openLetterEvidence } from './letters-drawer.js';
import { showLetterDetail } from './letters-view.js';
import { findEgo } from '../network-model.js';

const DAY_MS = 86400000;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
// Longest period in years that is still drawn by month and by quarter
const MONTH_SPAN = 3;
const QUARTER_SPAN = 8;
// A letter is a box of its own down to this height; a denser holding gets bars on the same scale
const MIN_BOX = 3;
const MAX_BOX = 9;
const LABEL_LINE = 22;
const COMPARE_HEIGHT = 30;
// A tap beside a narrow mark still reaches it within this distance
const REACH = 22;
// Rows of a list of mentions at first and per further step
const FIRST_MENTIONS = 5;
const MORE_MENTIONS = 50;
const MOST_SUBJECTS = 5;
// A shorter gap between two letters is the ordinary rhythm of an exchange and no finding
const PAUSE_DAYS = 365;
// Share of the own letters a finer grid may leave out because their dates are too imprecise for it
const LEFT_OUT = 0.1;

const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

/** Surname of a name in the form "Surname, Given name"; any other form stays whole */
export const shortName = name => String(name || '').split(',')[0].trim();

/**
 * The letters of a selection as seen from one person
 * @param {Array} letters - the selection without its person filter
 * @param {{key: string, name: string, hasId: boolean}} person
 * @returns {{out: Array, in: Array, named: Array}} letters from, to and about the person
 */
export function lettersAround(letters, person) {
    const result = { out: [], in: [], named: [] };
    // A correspondent without authority record is keyed by name, while a mention of the same person
    // may carry an id of the edition; within one holding the identical name joins them
    const isPerson = p => personKey(p) === person.key || (!person.hasId && p.name === person.name);
    for (const letter of letters) {
        const side = letterSide(letter, person.key);
        if (side === 'out' || side === 'in') result[side].push(letter);
        else if (letter.mentions?.persons?.some(isPerson)) result.named.push(letter);
    }
    return result;
}

/**
 * Years that hold every dated letter, and the finest bins their number and the precision of the own
 * letters allow: a letter dated to a year has no place among months
 * @param {Array} letters - all letters of the profile
 * @param {Array} [own] - the letters of the exchange, by default all
 * @returns {{startYear: number, endYear: number, binMonths: number}|null}
 */
export function profileGrid(letters, own = letters, period = null) {
    let from = Infinity;
    let to = -Infinity;
    for (const letter of letters) {
        const iv = axisInterval(letter);
        if (!iv) continue;
        from = Math.min(from, new Date(iv.start * DAY_MS).getUTCFullYear());
        to = Math.max(to, new Date((iv.end - 1) * DAY_MS).getUTCFullYear());
    }
    if (from > to) return null;
    // An empty year of a chosen period is an answer and stays on the axis
    if (period) {
        from = Math.min(from, period.min);
        to = Math.max(to, period.max);
    }
    const span = to - from + 1;
    const measured = own.some(axisInterval) ? own : letters;
    const grids = [[1, MONTH_SPAN], [3, QUARTER_SPAN], [12, Infinity]]
        .filter(([, longest]) => span <= longest)
        .map(([binMonths]) => ({ startYear: from, endYear: to, binMonths }));
    return grids.find(grid => {
        const dated = measured.map(axisInterval).filter(Boolean);
        return dated.filter(iv => binIndex(grid, iv) < 0).length <= dated.length * LEFT_OUT;
    }) || grids[grids.length - 1];
}

/**
 * Mentions dated before the first dated letter of the person's own exchange
 * @param {Array} named - mentions of the selection
 * @param {Array} own - every letter of the exchange, whatever the filters, so "first" stays true
 * @returns {Array}
 */
export function namedBefore(named, own) {
    const starts = own.map(axisInterval).filter(Boolean).map(iv => iv.start);
    if (!starts.length) return [];
    const first = Math.min(...starts);
    return named.filter(letter => {
        const iv = axisInterval(letter);
        return iv && iv.end <= first;
    });
}

const isoDay = day => new Date(day * DAY_MS).toISOString().slice(0, 10);

/**
 * The longest time without any dated letter between two letters of an exchange. A letter dated to a
 * month or a year covers all its days, so a pause is never longer than the dates allow.
 * @param {Array} letters
 * @returns {{before: Object, after: Object, from: string, to: string, days: number}|null} the letters on both
 *   sides, the last day before and the first day after the pause
 */
export function longestPause(letters) {
    const dated = letters.map(letter => ({ letter, iv: axisInterval(letter) })).filter(entry => entry.iv)
        .sort((a, b) => a.iv.start - b.iv.start || a.iv.end - b.iv.end);
    let last = null;
    let best = null;
    for (const entry of dated) {
        const days = last ? entry.iv.start - (last.iv.end - 1) : 0;
        if (last && days > (best?.days || 0)) {
            best = { before: last.letter, after: entry.letter, from: isoDay(last.iv.end - 1), to: isoDay(entry.iv.start), days };
        }
        if (!last || entry.iv.end >= last.iv.end) last = entry;
    }
    return best;
}

/** The side of a pause in the precision of its letter: a letter dated to a year has no day to show */
export function pauseEdge(letter, side) {
    return formatSingleDate((side === 'before' && letter.dateTo) || letter.date);
}

/** Whole years and months between two ISO days, as text */
export function durationText(from, to) {
    const [y1, m1, d1] = from.split('-').map(Number);
    const [y2, m2, d2] = to.split('-').map(Number);
    const months = (y2 - y1) * 12 + m2 - m1 - (d2 < d1 ? 1 : 0);
    return [[Math.floor(months / 12), 'Jahr', 'Jahre'], [months % 12, 'Monat', 'Monate']]
        .filter(([n]) => n).map(([n, one, many]) => plural(n, one, many)).join(' und ');
}

/** The mention with the earliest date, or null when none is dated */
export function firstDated(letters) {
    let first = null;
    for (const letter of letters) {
        const iv = axisInterval(letter);
        if (iv && (!first || iv.start < first.iv.start || (iv.start === first.iv.start && iv.end < first.iv.end))) first = { letter, iv };
    }
    return first?.letter || null;
}

/**
 * Who names a person and whom that person names, each with the letters themselves. A sender counts by
 * personKey, so one without authority record counts like any other.
 * @param {Array} letters
 * @param {string} key - personKey of the person
 * @param {function(Object): string} [keyOf] - key of a mention within the holding (mentionKeyIn)
 * @returns {{naming: Array, writers: Array, named: Array}} the letters that mention the person, their
 *   senders, and the persons mentioned in the person's own letters, the most frequent first
 */
export function mentionFlows(letters, key, keyOf = personKey) {
    const writers = new Map();
    const named = new Map();
    const naming = [];
    const add = (map, id, name, letter) => {
        if (!map.has(id)) map.set(id, { id, name, letters: [] });
        map.get(id).letters.push(letter);
    };
    for (const letter of letters) {
        const mentions = new Map((letter.mentions?.persons || []).map(p => [keyOf(p), p]));
        const senders = letterSenders(letter);
        const isSender = senders.some(p => personKey(p) === key);
        if (isSender) {
            for (const [id, p] of mentions) if (id && id !== key && !isUnnamedPerson(p)) add(named, id, p.name || id, letter);
        } else if (mentions.has(key)) {
            naming.push(letter);
            const known = namedPersons(letter, letterSenders);
            if (known.size) known.forEach((p, id) => add(writers, id, p.name || id, letter));
            else add(writers, '', 'Absender unbekannt', letter);
        }
    }
    const ordered = map => [...map.values()].sort((a, b) => b.letters.length - a.letters.length || a.name.localeCompare(b.name, 'de'));
    return { naming, writers: ordered(writers), named: ordered(named) };
}

const binStart = (grid, index) => Date.UTC(grid.startYear, index * grid.binMonths, 1) / DAY_MS;

// The bin that holds the whole interval of a letter, or -1
function binIndex(grid, iv) {
    const start = new Date(iv.start * DAY_MS);
    const index = Math.floor(((start.getUTCFullYear() - grid.startYear) * 12 + start.getUTCMonth()) / grid.binMonths);
    const count = (grid.endYear - grid.startYear + 1) * 12 / grid.binMonths;
    return index >= 0 && index < count && iv.end <= binStart(grid, index + 1) ? index : -1;
}

function binName(grid, index) {
    const month = index * grid.binMonths;
    const year = grid.startYear + Math.floor(month / 12);
    if (grid.binMonths === 12) return String(year);
    const first = MONTHS_SHORT[month % 12];
    return grid.binMonths === 1 ? `${first} ${year}` : `${first}–${MONTHS_SHORT[month % 12 + 2]} ${year}`;
}

// Letters of a band with the bin each one falls into, by the rule of binLetters
function band(letters, grid) {
    const entries = letters.map(letter => ({
        letter, iv: axisInterval(letter), side: 'all', lang: languageCategory(letter.language?.code || NO_LANGUAGE)
    })).filter(entry => entry.iv);
    const { bins } = binLetters(entries, grid);
    const lists = bins.map(() => []);
    const placed = new Set();
    for (const { letter, iv } of entries) {
        const index = binIndex(grid, iv);
        if (index < 0) continue;
        lists[index].push(letter);
        placed.add(letter);
    }
    return { bins, lists, unplaced: letters.filter(letter => !placed.has(letter)), max: Math.max(0, ...bins.map(b => b.total)) };
}

let observer = null;
let current = null;

/**
 * Draw the profile of the person the selection is filtered to
 * @param {HTMLElement} host
 * @param {{key: string, name: string, hasId: boolean, onlyMentioned?: boolean}} person - onlyMentioned
 *   says that no letter of the holding is from or to that person
 * @param {{mentionSelection?: Function}} [actions] - mentionSelection(key, letters) gives the step
 *   that makes the mentions of the person the selection of all views, or null
 * @param {Function} [actions.openPerson] - opens the profile of another person by key
 */
export function renderPersonProfile(host, person, { mentionSelection = null, openPerson = null } = {}) {
    // The list below searches and sorts without a change of the profile, which keeps its open table
    const signature = JSON.stringify([person, state.filters]);
    if (current?.signature === signature && current.letters === state.getAllLetters()) return;
    current = { host, person, mentionSelection, openPerson, signature, letters: state.getAllLetters() };
    draw();
    if (!observer) {
        let width = 0;
        observer = new ResizeObserver(([entry]) => {
            const next = Math.round(entry.contentRect.width);
            if (next && next !== width && current && !current.host.hidden) {
                width = next;
                current.redraw?.();
            }
        });
        observer.observe(host);
    }
}

export function clearPersonProfile(host) {
    current = null;
    host.replaceChildren();
}

// The years of some letters as they stand behind a number: „, 1909–1919“
function yearsOf(letters) {
    const years = letters.map(axisYear).filter(Number.isInteger);
    if (!years.length) return '';
    const [from, to] = [Math.min(...years), Math.max(...years)];
    return `, ${from === to ? from : `${from}–${to}`}`;
}

/**
 * Subjects of some letters, most frequent first, and how many of the letters name any
 * @param {Array} letters
 * @returns {{letters: number, ranked: {label: string, letters: Array}[]}}
 */
export function subjectsOf(letters) {
    const found = new Map();
    let withSubjects = 0;
    for (const letter of letters) {
        const subjects = subjectsByKey(letter);
        if (subjects.size) withSubjects++;
        for (const [key, subject] of subjects) {
            if (!found.has(key)) found.set(key, { label: subject.label || key, letters: [] });
            found.get(key).letters.push(letter);
        }
    }
    return { letters: withSubjects, ranked: [...found.values()].sort((a, b) => b.letters.length - a.letters.length || a.label.localeCompare(b.label, 'de')) };
}

/**
 * One list of mentions: a name leads to that person, the number to the letters. The first rows show
 * at once, the rest in steps, because a letter writer may mention hundreds of persons.
 */
function mentionList(title, entries, empty, evidenceTitle, openPerson) {
    const section = document.createElement('section');
    section.className = 'pp-mentions__list';
    const heading = document.createElement('h3');
    heading.textContent = title;
    section.append(heading);
    if (!entries.length) {
        const none = document.createElement('p');
        none.className = 'pp-note pp-note--quiet';
        none.textContent = empty;
        section.append(none);
        return section;
    }
    const list = document.createElement('ul');
    list.setAttribute('aria-label', title);
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'pp-link';
    let shown = 0;
    const append = step => {
        const rows = entries.slice(shown, shown + step).map(entry => {
            const row = document.createElement('li');
            // A sender the source does not name is no person one could open
            const name = document.createElement(entry.id && openPerson ? 'button' : 'span');
            name.textContent = entry.name;
            if (entry.id && openPerson) {
                name.type = 'button';
                name.className = 'pp-link';
                name.title = `${entry.name} öffnen`;
                name.addEventListener('click', () => openPerson(entry.id));
            }
            const letters = document.createElement('button');
            letters.type = 'button';
            letters.className = 'pp-link';
            letters.textContent = `${plural(entry.letters.length, 'Brief', 'Briefe')}${yearsOf(entry.letters)}`;
            letters.addEventListener('click', () => openLetterEvidence(evidenceTitle(entry.name), entry.letters));
            row.append(name, letters);
            return row;
        });
        list.append(...rows);
        shown += rows.length;
        const rest = entries.length - shown;
        more.hidden = !rest;
        more.textContent = rest > MORE_MENTIONS ? `${fmt(MORE_MENTIONS)} von ${fmt(rest)} weiteren zeigen` : `${fmt(rest)} weitere zeigen`;
        return rows[0];
    };
    append(FIRST_MENTIONS);
    more.addEventListener('click', () => append(MORE_MENTIONS).querySelector('button').focus());
    section.append(list, more);
    return section;
}

function draw() {
    const { host, person, mentionSelection, openPerson } = current;
    const selection = state.filterLetters({ ...state.filters, person: null, partner: null });
    const around = lettersAround(selection, person);
    const all = state.getAllLetters();
    const partner = state.filters.partner && shortName(findCorrespondent(state.filters.partner, all)?.name || state.filters.partner);
    if (partner) {
        const between = new Set(state.filterLetters(state.filters));
        around.out = around.out.filter(letter => between.has(letter));
        around.in = around.in.filter(letter => between.has(letter));
    }
    // The central person takes part in every letter, so no other letter could mention that person
    const hasMentions = selection.some(letter => letterSide(letter, person.key) === 'other')
        && all.some(letter => letter.mentions?.persons?.length);
    const scope = selection.length === all.length ? 'in diesem Bestand' : 'in dieser Auswahl';
    const name = shortName(person.name);
    const own = [...around.out, ...around.in];
    const { temporal } = state.filters;
    const grid = profileGrid([...own, ...around.named], own, temporal && !temporal.undated ? temporal : null);
    const bands = grid && {
        named: band(around.named, grid), out: band(around.out, grid), in: band(around.in, grid), all: band(selection, grid)
    };
    const dated = grid?.binMonths === 12 ? 'Datierte Briefe' : 'Genau datierte Briefe';
    const compared = selection.length === all.length ? 'Alle Briefe' : 'Alle Briefe der Auswahl';
    // The person whose papers these are takes part in most letters, so the letters of others that
    // name somebody are partly letters of that person
    const { writers, named: mentioned } = mentionFlows([...around.out, ...around.named], person.key, mentionKeyIn(all));
    const centre = findEgo(all);
    const ofCentre = centre && writers.find(w => w.id === centre.id);
    const [from, to] = partner ? [`${name} an ${partner}`, `${partner} an ${name}`] : [name, null];
    // Each label with the shorter forms a narrow figure falls back to; the mentions are a button
    const text = {
        named: around.named.length ? [`In ${fmt(around.named.length)} ${person.onlyMentioned ? '' : 'anderen '}${around.named.length === 1 ? 'Brief' : 'Briefen'} erwähnt`]
            : [`Kein anderer Brief ${scope} nennt ${name}`, `Kein anderer Brief nennt ${name}`, 'Kein anderer Brief nennt die Person'],
        out: around.out.length ? [`${plural(around.out.length, 'Brief', 'Briefe')} von ${from}`, `${plural(around.out.length, 'Brief', 'Briefe')} von der Person`]
            : person.onlyMentioned ? [`Keine Briefe von oder an ${name} in diesem Bestand`, `Keine Briefe von oder an ${name}`, 'Keine Briefe von oder an die Person']
            : [`Keine Briefe von ${from} ${scope}`, `Keine Briefe von ${from}`, 'Keine Briefe von der Person'],
        in: around.in.length ? [`${plural(around.in.length, 'Brief', 'Briefe')} ${to ? `von ${to}` : `an ${name}`}`, `${plural(around.in.length, 'Brief', 'Briefe')} an die Person`]
            : [`Keine Briefe ${to ? `von ${to}` : `an ${name}`} ${scope}`, `Keine Briefe ${to ? `von ${to}` : `an ${name}`}`, 'Keine Briefe an die Person']
    };

    host.innerHTML = `
        <div class="pp-figure"></div>
        <div class="pp-notes"></div>
        <div class="pp-mentions"></div>
        <div id="person-profile-table"></div>`;
    const notes = host.querySelector('.pp-notes');
    const say = sentence => {
        const p = document.createElement('p');
        p.className = 'pp-note';
        p.textContent = sentence;
        return p;
    };
    if (!grid) notes.append(say(own.length + around.named.length
        ? `Die Briefe von, an und über ${name} ${scope} haben kein genaues Datum.`
        : `Kein Brief ${scope} ist von oder an ${name} oder nennt ${name}.`));

    const evidenceButton = (label, title, letters) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pp-link';
        button.textContent = label;
        button.addEventListener('click', () => openLetterEvidence(title, letters));
        return button;
    };
    const line = (label, buttons, joiner = ', ') => {
        const p = document.createElement('p');
        p.className = 'pp-note';
        p.append(`${label} `, ...buttons.flatMap((b, i) => (i ? [joiner, b] : [b])));
        notes.append(p);
        return p;
    };
    const letterButton = (label, letter) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pp-link';
        button.setAttribute('aria-haspopup', 'dialog');
        button.textContent = label;
        button.addEventListener('click', () => {
            // Closed first, so the dialog returns the focus to the sign and not into a hidden note
            button.closest('[popover]')?.hidePopover();
            showLetterDetail(letter);
        });
        return button;
    };
    // Both sentences speak of the exchange as the holding has it, so a language or a topic chosen
    // beside the person may not make a side or a year look empty
    const exchangeIn = dates => {
        const { out, in: received } = lettersAround(state.filterLetters(dates), person);
        const between = letter => !state.filters.partner || isLetterBetween(letter, person.key, state.filters.partner);
        return { out: out.filter(between), in: received.filter(between) };
    };
    const whole = exchangeIn({});
    // What a sign in the figure opens; without a figure the notes stand below as text
    const signs = {};
    const sign = (key, label, ...content) => {
        const note = document.createElement('div');
        note.className = 'view-menu pp-info';
        note.popover = 'auto';
        note.append(...content);
        if (grid) host.append(note); else notes.append(...content);
        signs[key] = { label, note };
    };
    // An absent side invites the conclusion that nobody wrote; the holding cannot support it
    if ((!whole.out.length || !whole.in.length) && (around.named.length || own.length)) {
        const none = !whole.out.length && !whole.in.length;
        const missing = person.onlyMentioned || none ? (to ? `zwischen ${name} und ${partner}` : `von oder an ${name}`)
            : whole.out.length ? (to ? `von ${to}` : `an ${name}`) : `von ${from}`;
        sign(whole.out.length ? 'in' : 'out', 'Was das Fehlen bedeutet',
            say(`Dass hier keine Briefe ${missing} liegen, heißt nicht, dass es keine gab. Ob sie verloren sind oder anderswo liegen, geht aus dem Bestand nicht hervor.`));
    }
    const inPeriod = Boolean(temporal || state.filters.year);
    const inDates = exchangeIn({ temporal, year: state.filters.year });
    const pause = longestPause([...inDates.out, ...inDates.in]);
    if (pause && pause.days >= PAUSE_DAYS) {
        const undated = [...whole.out, ...whole.in].filter(letter => !axisInterval(letter)).length;
        const atLeast = [pause.before, pause.after].some(letter => letter.datePrecision !== 'day') ? 'mindestens ' : '';
        const length = atLeast + durationText(pause.from, pause.to);
        const span = say(`Längste Pause ${inPeriod ? 'im gewählten Zeitraum' : 'im Briefwechsel'}, ${length}: `);
        span.append(letterButton(pauseEdge(pause.before, 'before'), pause.before), ' bis ', letterButton(pauseEdge(pause.after, 'after'), pause.after));
        sign('pause', length, span, say(`Ob in dieser Zeit niemand schrieb oder Briefe fehlen, geht aus dem Bestand nicht hervor.${
            undated ? ` ${plural(undated, 'Brief', 'Briefe')} ohne genaues Datum ${undated === 1 ? 'kann' : 'können'} hineinfallen.` : ''}`));
        Object.assign(signs.pause, { from: Date.parse(pause.from) / DAY_MS, to: Date.parse(pause.to) / DAY_MS });
    }
    const subjects = subjectsOf(own);
    if (subjects.ranked.length) {
        // The number behind a subject counts among the letters with subjects, which the opened list says
        line('Themen', subjects.ranked.slice(0, MOST_SUBJECTS).map(s => evidenceButton(`${s.label} ${fmt(s.letters.length)}`,
            `${name}, Thema ${s.label}, Themen sind bei ${fmt(subjects.letters)} von ${plural(own.length, 'Brief', 'Briefen')} verzeichnet`, s.letters)), ' ')
            .classList.add('pp-note--subjects');
    }
    const recorded = all.filter(letter => letter.mentions?.persons?.length).length;
    // The edition does not say where a name stands, so an early mention may be a later comment
    const source = `Eine Erwähnung kann im Brief stehen oder in einer Fußnote der Edition, die Daten unterscheiden das nicht. Verzeichnet sind Erwähnungen bei ${fmt(recorded)} von ${fmt(all.length)} Briefen.`;
    let openNamed = null;
    if (around.named.length) {
        openNamed = () => openLetterEvidence(`Nennt ${person.name}`, around.named, { onSelect: mentionSelection?.(person.key, around.named) });
        const content = [say(`${person.onlyMentioned ? '' : `Gezählt sind Briefe, die weder von noch an ${name} gingen. `}${source}`)];
        if (ofCentre) content.push(say(`${fmt(ofCentre.letters.length)} der ${plural(around.named.length, 'Brief', 'Briefe')} schrieb ${shortName(centre.name)}.`));
        const first = firstDated(around.named);
        if (first) {
            const sender = letterSenders(first).map(s => s.name).filter(Boolean).join(', ') || 'unbekannt';
            const p = say('Früheste datierte Erwähnung: ');
            p.append(letterButton(`${formatSingleDate(first.date)}, ${sender}`, first));
            content.push(p);
        }
        const before = namedBefore(around.named, all.filter(letter => ['out', 'in'].includes(letterSide(letter, person.key))));
        if (before.length) {
            const p = say('Vor dem ersten eigenen Brief: ');
            p.append(evidenceButton(plural(before.length, 'Erwähnung', 'Erwähnungen'), `Nennt ${name} vor dem ersten eigenen Brief`, before));
            content.push(p);
        }
        sign('named', 'Was als Erwähnung zählt', ...content);
        if (!grid) notes.append(evidenceButton(text.named[0], `Nennt ${person.name}`, around.named));
    }
    if (writers.length || mentioned.length) {
        const mentions = host.querySelector('.pp-mentions');
        const lists = [];
        // Around the central person there are no letters of others that could mention that person
        if (hasMentions) lists.push(mentionList(`${name} wird erwähnt von`, writers, `Kein anderer Brief ${scope}.`, writer => `${writer} nennt ${name}`, openPerson));
        if (!person.onlyMentioned) lists.push(mentionList(`${name} erwähnt`, mentioned,
            around.out.length ? `In den Briefen von ${name} ist niemand verzeichnet.` : `Keine Briefe von ${name} ${scope}.`, other => `${name} nennt ${other}`, openPerson));
        mentions.append(...lists);
        // The central person has no row of mentions that could hold the sign
        if (!signs.named && mentioned.length) {
            sign('list', 'Was als Erwähnung zählt', say(source));
            lists.at(-1).querySelector('h3').append(' ', signButton(signs.list));
        }
    }
    // On a scale of years only a letter without a year is missing
    const lacking = grid?.binMonths === 12 ? 'ohne Jahr' : 'ohne genaues Datum';
    const unplacedOwn = bands ? [...bands.out.unplaced, ...bands.in.unplaced] : own;
    const unplacedNamed = bands ? bands.named.unplaced : around.named;
    if (unplacedOwn.length + unplacedNamed.length) line(grid ? `Nicht auf der Zeitachse, ${lacking}:` : 'Ohne genaues Datum:', [
        unplacedOwn.length && evidenceButton(plural(unplacedOwn.length, 'Brief', 'Briefe'), `${name}, ${lacking}`, unplacedOwn),
        unplacedNamed.length && evidenceButton(plural(unplacedNamed.length, 'Erwähnung', 'Erwähnungen'), `Nennt ${name}, ${lacking}`, unplacedNamed)
    ].filter(Boolean));

    current.redraw = grid ? () => drawFigure(host, { bands, grid, text, hasMentions, name, compared, signs, openNamed, onlyMentioned: person.onlyMentioned }) : null;
    current.redraw?.();

    renderDataTable(host.querySelector('#person-profile-table'), {
        caption: `${person.name} nach Zeit`,
        columns: ['Zeit', ...(hasMentions ? [person.onlyMentioned ? 'Briefe nennen' : 'Andere Briefe nennen'] : []), ...(person.onlyMentioned ? [] : ['Von', 'An']), `${dated} ${selection.length === all.length ? 'des Bestands' : 'der Auswahl'}`],
        rawColumns: ['Zeit'],
        rows: grid ? bands.all.bins.map((b, i) => [binName(grid, i), ...(hasMentions ? [bands.named.bins[i].total] : []),
            ...(person.onlyMentioned ? [] : [bands.out.bins[i].total, bands.in.bins[i].total]), b.total]) : []
    });
}

// A note stands at a fixed place, so it closes when the page moves its sign away
const closeNotes = event => {
    const note = document.querySelector('.pp-info:popover-open');
    if (note && !(event.target instanceof Node && note.contains(event.target))) note.hidePopover();
};
window.addEventListener('scroll', closeNotes, { capture: true, passive: true });
window.addEventListener('resize', closeNotes);
window.addEventListener('popstate', closeNotes);

/** The button that opens a note, as a sign or with a text of its own */
function signButton({ label, note }, text = null) {
    const button = document.createElement('button');
    button.type = 'button';
    button.popoverTargetElement = note;
    if (text) button.textContent = text;
    else {
        button.className = 'pp-sign';
        button.setAttribute('aria-label', label);
        button.innerHTML = '<i class="fas fa-circle-info" aria-hidden="true"></i>';
    }
    button.addEventListener('click', () => {
        const box = button.getBoundingClientRect();
        note.style.setProperty('--menu-x', `${Math.round(box.left)}px`);
        note.style.setProperty('--menu-y', `${Math.round(box.bottom)}px`);
    });
    return button;
}

function drawFigure(host, { bands, grid, text, hasMentions, name, compared, signs, openNamed, onlyMentioned }) {
    const figure = host.querySelector('.pp-figure');
    const width = Math.max(280, figure.clientWidth || 600);
    const count = bands.all.bins.length;
    const step = width / count;
    const columnWidth = Math.min(34, Math.max(1.5, step * 0.82));
    const totalMax = bands.named.max + bands.out.max + bands.in.max;
    const available = width < 600 ? 210 : 275;
    const unit = Math.min(MAX_BOX, available / Math.max(1, totalMax));
    const boxes = unit >= MIN_BOX && columnWidth >= 4;
    // One order of the languages on the page (rule 11), from the whole selection
    const totals = {};
    bands.all.bins.forEach(b => Object.entries(b.langs.all).forEach(([k, n]) => { totals[k] = (totals[k] || 0) + n; }));
    const order = languageOrder(totals);
    const onlyUnknown = order.length === 1 && order[0] === NO_LANGUAGE;

    // On a phone the foot of the figure lies below the fold, so the years stand at its head there
    const yearsOnTop = width < 600;
    let y = yearsOnTop ? 18 : 0;
    const rows = [];
    if (hasMentions) {
        rows.push({ key: 'named', labelY: y + 15, base: y + LABEL_LINE + bands.named.max * unit, dir: -1 });
        y = rows[0].base + 14;
    }
    const axis = y + LABEL_LINE + bands.out.max * unit;
    rows.push({ key: 'out', labelY: y + 15, base: axis, dir: -1 });
    // Without any own letter one line says so for both directions
    if (!onlyMentioned) rows.push({ key: 'in', labelY: axis + bands.in.max * unit + 17, base: axis, dir: 1 });
    y = onlyMentioned ? axis + 10 : axis + bands.in.max * unit + LABEL_LINE + 12;
    const compareLabel = y + 12;
    const compareBase = y + 18 + COMPARE_HEIGHT;
    const height = compareBase + (yearsOnTop ? 2 : 20);

    const x = i => i * step + (step - columnWidth) / 2;
    const rect = (px, py, w, h, attributes) => `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0.8, h).toFixed(1)}" ${attributes}/>`;
    const column = (row, bin, index) => {
        let n = 0;
        let marks = '';
        const parts = row.key === 'named' ? [[null, bin.total]] : order.map(key => [key, bin.langs.all[key] || 0]);
        for (const [key, amount] of parts) {
            if (!amount) continue;
            const paint = key === null ? 'class="pp-named"' : onlyUnknown ? 'class="pp-plain"' : `style="fill: ${languageColor(key)}"`;
            const top = (from, size) => (row.dir < 0 ? row.base - (from + size) * unit : row.base + from * unit);
            if (boxes) {
                for (let i = 0; i < amount; i++) marks += rect(x(index), top(n + i, 1) + 0.5, columnWidth, unit - 1, paint);
            } else {
                marks += rect(x(index), top(n, amount), columnWidth, amount * unit, paint);
            }
            n += amount;
        }
        return marks;
    };
    const markTitle = (key, index) => {
        const n = bands[key].lists[index].length;
        if (key === 'all') return `${binName(grid, index)}: ${plural(n, 'Brief', 'Briefe')} insgesamt`;
        const what = key === 'named' ? `${plural(n, 'Brief nennt', 'Briefe nennen')} ${name}` : `${plural(n, 'Brief', 'Briefe')} ${key === 'out' ? 'von' : 'an'} ${name}`;
        return `${binName(grid, index)}: ${what}`;
    };

    const years = grid.endYear - grid.startYear + 1;
    const perYear = 12 / grid.binMonths;
    const every = [1, 2, 5, 10, 20, 50, 100].find(n => n * perYear * step >= (width < 600 ? 60 : 90)) || 100;
    let ticks = '';
    for (let i = 0; i < years; i++) {
        const year = grid.startYear + i;
        if (years > 1 && year % every) continue;
        const tx = i * perYear * step + (perYear === 1 ? step / 2 : 0);
        const anchor = tx < 16 ? 'start' : tx > width - 16 ? 'end' : 'middle';
        ticks += `<line class="pp-tick" x1="${tx}" x2="${tx}" y1="${yearsOnTop ? 18 : 0}" y2="${compareBase}"/><text class="pp-year" x="${tx}" y="${yearsOnTop ? 12 : height - 4}" text-anchor="${anchor}">${year}</text>`;
    }
    const whole = Math.max(1, bands.all.max);
    const compare = bands.all.bins.map((b, i) => (b.total
        ? rect(x(i), compareBase - COMPARE_HEIGHT * b.total / whole, columnWidth, COMPARE_HEIGHT * b.total / whole, 'class="pp-all"') : '')).join('');
    const marks = [];
    const drawn = rows.map(row => {
        const asButton = row.key === 'named' && openNamed;
        const label = asButton ? '' : `<text class="pp-label${bands[row.key].max ? '' : ' pp-label--absent'}" x="0" y="${row.labelY}">${escapeHtml(text[row.key][0])}</text>`;
        const line = row.dir < 0 && !(onlyMentioned && row.key === 'out') ? `<line class="pp-axis" x1="0" x2="${width}" y1="${row.base}" y2="${row.base}"/>` : '';
        return line + label + bands[row.key].bins.map((bin, i) => {
            if (!bin.total) return '';
            const size = bin.total * unit;
            marks.push({ row, key: row.key, index: i, x: i * step + step / 2 });
            return `<g class="pp-mark" data-mark="${row.key}-${i}" role="button" tabindex="-1" aria-label="${escapeHtml(markTitle(row.key, i))}, Briefe öffnen">
                ${rect(i * step, row.dir < 0 ? row.base - size : row.base, step, size, 'class="pp-hit"')}${column(row, bin, i)}</g>`;
        }).join('');
    }).join('');

    // The highest column names its number, which is the scale of this row
    const highest = bands.all.bins.findIndex(b => b.total === bands.all.max);
    const peakX = Math.min(width - 14, Math.max(14, highest * step + step / 2));
    const peakLeft = peakX < 190;
    const peak = bands.all.max ? `<text class="pp-year" x="${peakX}" y="${compareBase - COMPARE_HEIGHT - 4}" text-anchor="middle">${fmt(bands.all.max)}</text>` : '';

    const focused = document.activeElement?.closest?.('.pp-mark')?.dataset.mark;
    figure.innerHTML = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="Briefe von, an und über ${escapeHtml(name)} auf einer Zeitachse">
        ${ticks}${drawn}<text class="pp-compare-label" x="${peakLeft ? peakX + 20 : 0}" y="${compareLabel}">${compared}</text>${peak}${compare}</svg><p class="pp-tip" aria-hidden="true" hidden></p>`;
    const svg = figure.firstElementChild;
    const tip = figure.querySelector('.pp-tip');
    const place = (element, left, top) => {
        element.style.left = `${left.toFixed(1)}px`;
        element.style.top = `${top.toFixed(1)}px`;
        figure.append(element);
        return element;
    };
    const labels = [...svg.querySelectorAll('.pp-label')];
    const boxesOfLabels = rows.map(row => {
        let right;
        if (row.key === 'named' && openNamed) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'pp-row-name';
            button.textContent = text.named[0];
            button.title = 'Diese Briefe öffnen';
            button.addEventListener('click', openNamed);
            right = place(button, 0, row.labelY - 17).offsetWidth;
        } else {
            const label = labels.shift();
            const room = width - (signs[row.key] ? 28 : 0);
            for (const shorter of text[row.key].slice(1)) {
                if (label.getComputedTextLength() <= room) break;
                label.textContent = shorter;
            }
            right = label.getComputedTextLength();
        }
        if (signs[row.key]) right = right + 4 + place(signButton(signs[row.key]), right + 4, row.labelY - 17).offsetWidth;
        return { left: 0, right, top: row.labelY - 16, bottom: row.labelY + 6 };
    });
    // The highest column of each row names its number, which stands for a scale; one hidden behind
    // the name of its row stays out, the number then appears with the pointer or the focus
    for (const row of rows) {
        const { bins, max } = bands[row.key];
        if (!max) continue;
        const x0 = Math.min(width - 12, Math.max(12, bins.findIndex(b => b.total === max) * step + step / 2));
        const y0 = row.base + row.dir * max * unit + (row.dir < 0 ? -4 : 13);
        const box = { left: x0 - 12, right: x0 + 12, top: y0 - 11, bottom: y0 + 2 };
        if (boxesOfLabels.some(b => b.right > box.left && b.left < box.right && b.top < box.bottom && b.bottom > box.top)) continue;
        svg.insertAdjacentHTML('beforeend', `<text class="pp-year pp-peak" x="${x0}" y="${y0}" text-anchor="middle">${fmt(max)}</text>`);
        boxesOfLabels.push(box);
    }
    if (signs.pause) drawPause();

    // The pause as a clamp over the gap, at its true dates: above the columns it touches, or below
    // them where the name of a row stands in the way
    function drawPause() {
        const first = binStart(grid, 0);
        const days = binStart(grid, count) - first;
        const at = day => (day - first) / days * width;
        const [left, right] = [at(signs.pause.from), at(signs.pause.to)];
        const short = signs.pause.label.replace(' und ', ' ');
        const reach = (key, x0, x1) => {
            const near = bands[key].bins.slice(Math.max(0, Math.floor(x0 / step)), Math.floor(x1 / step) + 1);
            return Math.max(0, ...near.map(b => b.total)) * unit;
        };
        // The fullest wording that finds a free place; a sign alone fits any figure
        for (const wording of [`Längste Pause: ${short}`, `Pause: ${short}`, null]) {
            const button = signButton(signs.pause, wording);
            button.classList.add('pp-pause');
            button.setAttribute('aria-label', `Längste Pause: ${signs.pause.label}, Erläuterung`);
            place(button, 0, 0);
            const wide = button.offsetWidth;
            let start = Math.max(0, Math.min(width - wide, (left + right - wide) / 2));
            const ends = [Math.min(start, left), Math.min(width - 1, Math.max(start + wide, right))];
            const over = axis - reach('out', ...ends) - 6;
            const under = axis + reach('in', ...ends) + 6;
            const free = top => top >= 0 && !boxesOfLabels.some(box => box.right > start && box.left < start + wide && box.top < top + 22 && box.bottom > top);
            const above = free(over - 28);
            if (!above && !free(under + 5) && wording) {
                button.remove();
                continue;
            }
            const y = above ? over : under;
            // Behind the names of the rows, whose halo keeps them legible where the clamp passes
            svg.insertAdjacentHTML('afterbegin', `<path class="pp-clamp" d="M${left.toFixed(1)} ${y}V${above ? y - 5 : y + 5}H${right.toFixed(1)}V${y}"/>`);
            if (!above) while (!free(y + 5) && start + wide < width) start += 4;
            place(button, start, above ? y - 28 : y + 5);
            break;
        }
    }
    svg.querySelectorAll('.pp-mark').forEach((element, i) => { marks[i].element = element; });
    if (!marks.length) return;
    marks[0].element.setAttribute('tabindex', '0');

    // A redraw for a new width returns the focus to the same mark
    if (focused) svg.querySelector(`[data-mark="${focused}"]`)?.focus({ preventScroll: true });

    const open = mark => {
        svg.querySelector('.pp-mark.is-chosen')?.classList.remove('is-chosen');
        mark.element.classList.add('is-chosen');
        openLetterEvidence(markTitle(mark.key, mark.index), bands[mark.key].lists[mark.index]);
        // The opened list takes the lower part of the page; without this the low columns and the
        // years stood behind it and years with letters looked empty
        figure.scrollIntoView({ block: mark.key === 'named' ? 'start' : 'end' });
    };
    const show = mark => {
        svg.querySelector('.pp-mark.is-over')?.classList.remove('is-over');
        mark?.element?.classList.add('is-over');
        tip.hidden = !mark;
        if (!mark) return;
        tip.textContent = markTitle(mark.key, mark.index);
        const { row, index } = mark;
        const size = row ? bands[mark.key].bins[index].total * unit : COMPARE_HEIGHT;
        const top = !row ? compareBase - size : row.dir < 0 ? row.base - size : row.base;
        tip.style.left = `${Math.max(0, Math.min(width - tip.offsetWidth, mark.x - tip.offsetWidth / 2))}px`;
        tip.style.top = `${top - tip.offsetHeight - 6}px`;
    };
    // The nearest mark of the band under the pointer, so narrow years stay easy to hit
    const at = event => {
        const box = svg.getBoundingClientRect();
        const px = event.clientX - box.left;
        const py = event.clientY - box.top;
        const key = hasMentions && py < rows[0].base + 4 ? 'named' : py <= axis ? 'out' : 'in';
        if (py > compareLabel - 12) {
            // The row for comparison tells its number and opens nothing
            const index = Math.max(0, Math.min(count - 1, Math.floor(px / step)));
            return bands.all.bins[index].total ? { key: 'all', index, x: index * step + step / 2 } : null;
        }
        const near = marks.filter(m => m.key === key).sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px))[0];
        return near && Math.abs(near.x - px) <= Math.max(REACH, step / 2) ? near : null;
    };
    svg.addEventListener('pointermove', event => {
        const mark = at(event);
        svg.classList.toggle('is-over-mark', Boolean(mark?.element));
        show(mark);
    });
    svg.addEventListener('pointerleave', () => show(null));
    svg.addEventListener('click', event => {
        const mark = at(event);
        if (!mark?.element) return;
        focusMark(mark);
        open(mark);
    });
    function focusMark(mark) {
        marks.forEach(m => m.element.setAttribute('tabindex', m === mark ? '0' : '-1'));
        mark.element.focus({ preventScroll: true });
    }
    svg.addEventListener('focusin', event => show(marks.find(m => m.element === event.target)));
    svg.addEventListener('focusout', () => show(null));
    svg.addEventListener('keydown', event => {
        const mark = marks.find(m => m.element === event.target);
        if (!mark) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open(mark);
            return;
        }
        const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        const vertical = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        let next = null;
        if (side) {
            const same = marks.filter(m => m.key === mark.key);
            next = same[same.indexOf(mark) + side];
        } else if (vertical) {
            const keys = rows.map(r => r.key).filter(key => marks.some(m => m.key === key));
            const key = keys[keys.indexOf(mark.key) + vertical];
            next = key && marks.filter(m => m.key === key).sort((a, b) => Math.abs(a.x - mark.x) - Math.abs(b.x - mark.x))[0];
        } else return;
        event.preventDefault();
        if (next) focusMark(next);
    });
}
