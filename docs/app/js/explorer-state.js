// The state of the explorer as an address and back. Every value stands there by its key, and what the open
// holding does not know is left out, so the rest of a link still works.
import { NONE, datePeriod } from './holding.js';
import { LACKS, NO_GOAL, OFF_GOAL, BETWEEN, DIM, FROM, OPEN, PLACE_GROUPS, REST, TO, filter, isDate, partnersOf, placesOf, viewpoint } from './explorer-model.js';
import { readPlace, readWay, wayTo, withNumbers } from './explorer-geo.js';

/** Topics, languages and places by key, the persons of the figure and the letter by number. */
export const EMPTY = Object.freeze({
    persons: Object.freeze([]), partner: null, mention: null, lack: null, places: Object.freeze([]), beyond: null, placeNumbers: null, ways: Object.freeze([]), wayNumbers: null, topics: Object.freeze([]), languages: Object.freeze([]),
    direction: null, start: null, end: null, undated: false, letter: null, view: null, list: false, sort: null, byShare: false
});
const DIRECTIONS = { from: FROM, to: TO, between: BETWEEN, open: OPEN };
const PARTS = {
    person: ['persons', 'partner'], mention: ['mention'], lack: ['lack'], place: ['places', 'beyond'], route: ['ways'], topic: ['topics'], language: ['languages'],
    direction: ['direction'], time: ['start', 'end', 'undated']
};
/** What the letters can be sorted by, a minus before it turns the order. */
export const SORTS = ['date', 'place', 'person', 'language'];
export const PART_NAMES = Object.keys(PARTS);
const filled = value => (Array.isArray(value) ? value.length > 0 : value !== null && value !== false);
export const hasPart = (state, part) => PARTS[part].some(key => filled(state[key]));
export const isChosen = state => PART_NAMES.some(part => hasPart(state, part));
/** The values a part of the choice has when it is taken away. */
export const without = part => Object.fromEntries(PARTS[part].map(key => [key, EMPTY[key]]));

/** A place, or with a step the circle of the map that stands around it. */
export const atPlace = (key, around = null) => ({ places: [around === null ? key : `${key}@${around}`], beyond: null });
/** All letters to a place, or from one to the other. */
export const onWay = (from, to) => ({ ways: [wayTo(from, to)] });
export const beyondFrame = (step, box) => ({ places: [], beyond: [step, ...box] });
export const inYears = (a, b = a) => ({ start: String(a), end: String(b), undated: false });
export const UNDATED = Object.freeze({ start: null, end: null, undated: true });

/** Persons have a share where a topic is chosen that has one. */
export const hasShare = state => state.topics.length > 0 && !state.topics.includes(NONE);

/** What every change of the choice has in common. */
function settle(m, state, next, patch) {
    next.letter = null;
    // The other side of an exchange stays only beside the one person it was chosen for, and stands alone when that one is taken away
    if (next.partner !== null && !('partner' in patch) && String(next.persons) !== String(state.persons)) {
        if (!next.persons.length) next.persons = [next.partner];
        next.partner = null;
    }
    // Letters that mention a person are those of others, so nobody is chosen in both ways
    const named = m.personAt.get(next.mention);
    if (next.persons.includes(named)) { if ('mention' in patch) next.persons = next.persons.filter(p => p !== named); else next.mention = null; }
    if (next.partner !== null && next.partner === named) { if ('mention' in patch) next.partner = null; else next.mention = null; }
    // Without a central person the direction belongs to the one chosen person and goes with them
    if (m.ego === null && String(next.persons) !== String(state.persons) && !('direction' in patch)) next.direction = null;
    if (isChosen(next)) next.list = false;
    if (!hasShare(next)) next.byShare = false;
    return next;
}
/** What choosing something leads to. Choosing the same again takes it back. */
export function after(m, state, patch) {
    const keys = Object.keys(patch);
    const next = { ...state, ...patch };
    if (keys.every(key => String(state[key]) === String(patch[key]))) for (const key of keys) next[key] = EMPTY[key];
    return settle(m, state, next, patch);
}
/** What a hit of the search leads to: it replaces its own kind only and is never taken back. */
export const taking = (m, state, patch) => settle(m, state, { ...state, ...patch }, patch);
/** A further person, place, topic or language beside those already chosen. */
export function adding(m, state, patch) {
    const next = { ...state };
    for (const [key, value] of Object.entries(patch)) if (Array.isArray(EMPTY[key])) next[key] = [...new Set([...state[key], ...value])];
    return settle(m, state, next, patch);
}
/** The state with a letter open. The parts of the choice it does not fit are given up, so it is always one of those named above it. */
export function opening(m, state, letter) {
    const next = { ...state, letter, view: null }, fail = filter(m, state)[letter];
    for (const part of PART_NAMES) if (fail & DIM[part]) Object.assign(next, without(part));
    if (fail & DIM.place) next.placeNumbers = null;
    if (fail & DIM.route) next.wayNumbers = null;
    if (m.ego === null && !next.persons.length) next.direction = null;
    return next;
}
/** The choice without one of its values. */
export function removing(m, state, key, value) {
    return settle(m, state, { ...state, [key]: state[key].filter(one => one !== value) }, {});
}

export function writeState(m, source, s) {
    return {
        source,
        person: s.persons.map(p => m.people[p].key),
        with: s.partner === null ? null : m.people[s.partner].key,
        mentions: s.mention,
        without: s.lack,
        place: s.places,
        beyond: s.beyond && s.beyond.join(','),
        route: s.ways,
        topic: s.topics,
        'letter-language': s.languages,
        direction: s.direction === null ? null : Object.keys(DIRECTIONS).find(word => DIRECTIONS[word] === s.direction),
        start: s.start,
        end: s.end === s.start ? null : s.end,
        undated: s.undated ? 1 : null,
        letter: s.letter === null ? null : m.keys[s.letter],
        view: s.view,
        list: s.list ? 1 : null,
        sort: s.sort,
        order: s.byShare ? 'share' : null
    };
}

/** `unknown` collects what the address names and the holding does not have, as pairs of a kind and the value. */
export function readState(m, geo, query, views, unknown = []) {
    const s = { ...EMPTY };
    const all = (name, isKnown, kind) => [...new Set(query.getAll(name))].filter(value => { const known = isKnown(value); if (!known && kind && !value.startsWith('_')) unknown.push([kind, value]); return known; });
    s.persons = all('person', key => m.personAt.has(key)).map(key => m.personAt.get(key));
    // Addresses of the published pages call everybody a person, also those who are only mentioned
    const mention = query.get('mentions') ?? (s.persons.length ? null : query.get('person'));
    if (m.holding.persons.get(mention)?.mentions.length) s.mention = mention;
    for (const key of new Set([...query.getAll('person'), ...query.getAll('mentions')])) if (!m.personAt.has(key) && key !== s.mention) unknown.push(['persons', key]);
    // With a central person every exchange is with them, so there one name is enough
    const other = query.get('with'), at = m.personAt.get(other);
    if (other !== null && s.persons.length === 1 && partnersOf(m, s.persons[0]).has(at)) {
        if (m.ego === null) s.partner = at;
        else if (s.persons[0] === m.ego) s.persons = [at];
        else if (at !== m.ego) unknown.push(['exchanges', m.people[at].name]);
    } else if (other !== null) unknown.push(at === undefined ? ['persons', other] : ['exchanges', m.people[at].name]);
    if (Object.hasOwn(LACKS, query.get('without') ?? '')) s.lack = query.get('without');
    s.topics = all('topic', key => m.topicAt.has(key) || (key === NONE && m.topics.length), 'topics');
    s.languages = all('letter-language', key => m.languageAt.has(key) || ((key === NONE || key === REST) && m.languages.length), 'languages');

    s.places = [...new Set(all('place', word => { const { key } = readPlace(m, word); return placesOf(m, key).length || (PLACE_GROUPS.includes(key) && key === NONE); }, 'places')
        .map(word => { const { key, around } = readPlace(m, word); return around === null ? key : `${key}@${around}`; }))];
    const beyond = (query.get('beyond') || '').match(/^(-?\d{1,2}),(-?\d{1,5}),(-?\d{1,5}),(-?\d{1,5}),(-?\d{1,5})$/);
    if (beyond && m.mapped) s.beyond = beyond.slice(1).map(Number);
    s.ways = all('route', word => (m.ways && (readWay(m, word) || word === OFF_GOAL)) || (word === NO_GOAL && m.holding.goals.size), 'goals')
        .map(word => { const way = readWay(m, word), text = end => (end.around === null ? end.key : `${end.key}@${end.around}`); return way ? wayTo(way.from && text(way.from), text(way.to)) : word; });
    Object.assign(s, withNumbers(m, geo, s));

    const start = query.get('start');
    const end = query.get('end') ?? start;
    if (query.get('undated') === '1') s.undated = true;
    else if (isDate(start) && isDate(end) && start.slice(0, 4) <= end.slice(0, 4) && datePeriod(start).start <= datePeriod(end).end
        && m.span && Number(end.slice(0, 4)) >= m.span[0] && Number(start.slice(0, 4)) <= m.span[1]) Object.assign(s, { start, end });
    else if (start !== null) unknown.push(['dates', end === start ? start : `${start}–${end}`]);
    const direction = DIRECTIONS[query.get('direction')];
    if (direction !== undefined && viewpoint(m, s.persons).side) s.direction = direction;

    const letter = query.get('letter');
    if (letter !== null && m.letterAt.has(letter)) s.letter = m.letterAt.get(letter);
    else if (letter !== null) unknown.push(['letters', letter]);
    if (views.includes(query.get('view')) && s.letter === null) s.view = query.get('view');
    s.list = query.get('list') === '1' && !isChosen(s);
    const sort = query.get('sort');
    if (sort !== 'date' && SORTS.includes(sort?.replace(/^-/, ''))) s.sort = sort;
    s.byShare = query.get('order') === 'share' && hasShare(s);
    return s.letter === null ? s : opening(m, s, s.letter);
}
