// The state of the explorer as an address and back. Every value stands there by its key, and what the open
// holding does not know is left out, so the rest of a link still works.
import { NONE, datePeriod } from './holding.js';
import { BETWEEN, FROM, OPEN, PLACE_GROUPS, REST, TO, isDate, placesOf, viewpoint } from './explorer-model.js';
import { EARTH, placeNumbers } from './explorer-geo.js';

/** Persons, topics and languages by key, the persons of the figure and the letter by number. */
export const EMPTY = Object.freeze({
    person: null, mention: null, places: Object.freeze([]), around: null, beyond: null, placeNumbers: null, topic: null, language: null,
    direction: null, start: null, end: null, undated: false, letter: null, view: null, list: false
});
const DIRECTIONS = { from: FROM, to: TO, between: BETWEEN, open: OPEN };
const PARTS = {
    person: ['person'], mention: ['mention'], place: ['places', 'around', 'beyond'], topic: ['topic'], language: ['language'],
    direction: ['direction'], time: ['start', 'end', 'undated']
};
export const PART_NAMES = Object.keys(PARTS);
const filled = value => (Array.isArray(value) ? value.length > 0 : value !== null && value !== false);
export const hasPart = (state, part) => PARTS[part].some(key => filled(state[key]));
export const isChosen = state => PART_NAMES.some(part => hasPart(state, part));
/** The values a part of the choice has when it is taken away. */
export const without = part => Object.fromEntries(PARTS[part].map(key => [key, EMPTY[key]]));

export const atPlace = (key, around = null) => ({ places: [key], around, beyond: null });
export const beyondFrame = (step, box) => ({ places: [], around: null, beyond: [step, ...box] });
export const inYears = (a, b = a) => ({ start: String(a), end: String(b), undated: false });
export const UNDATED = Object.freeze({ start: null, end: null, undated: true });

/** What choosing something leads to. Choosing the same again takes it back. */
export function after(m, state, patch) {
    const keys = Object.keys(patch);
    const next = { ...state, ...patch, letter: null };
    if (keys.every(key => String(state[key]) === String(patch[key]))) for (const key of keys) next[key] = EMPTY[key];
    // Without a central person the direction belongs to the chosen person and goes with them
    if (m.ego === null && next.person !== state.person && !('direction' in patch)) next.direction = null;
    if (isChosen(next)) next.list = false;
    return next;
}

export function writeState(m, source, s) {
    return {
        source,
        person: s.person === null ? null : m.people[s.person].key,
        mentions: s.mention,
        place: s.places,
        around: s.around,
        beyond: s.beyond && s.beyond.join(','),
        topic: s.topic,
        'letter-language': s.language,
        direction: s.direction === null ? null : Object.keys(DIRECTIONS).find(word => DIRECTIONS[word] === s.direction),
        start: s.start,
        end: s.end === s.start ? null : s.end,
        undated: s.undated ? 1 : null,
        letter: s.letter === null ? null : m.keys[s.letter],
        view: s.view,
        list: s.list ? 1 : null
    };
}

export function readState(m, geo, query, views) {
    const s = { ...EMPTY };
    const known = (name, map) => { const value = query.get(name); return value !== null && map.has(value) ? value : null; };
    const person = known('person', m.personAt);
    s.person = person === null ? null : m.personAt.get(person);
    const mention = known('mentions', m.holding.persons);
    if (mention !== null && m.holding.persons.get(mention).mentions.length) s.mention = mention;
    s.topic = query.get('topic') === NONE && m.topics.length ? NONE : known('topic', m.topicAt);
    const language = query.get('letter-language');
    if (m.languageAt.has(language) || ((language === NONE || language === REST) && m.languages.length)) s.language = language;

    const beyond = (query.get('beyond') || '').match(/^(-?\d{1,2}),(-?\d{1,5}),(-?\d{1,5}),(-?\d{1,5}),(-?\d{1,5})$/);
    s.places = [...new Set(query.getAll('place'))].filter(word => placesOf(m, word).length || (PLACE_GROUPS.includes(word) && word === NONE));
    if (s.places.length === 1 && m.places[m.placeAt.get(s.places[0])]?.at) {
        const around = query.get('around');
        if (around === EARTH) s.around = EARTH;
        else if (/^-?\d{1,2}$/.test(around || '')) s.around = Number(around);
    }
    if (!s.places.length && beyond && m.mapped) s.beyond = beyond.slice(1).map(Number);
    s.placeNumbers = placeNumbers(m, geo, s);

    const start = query.get('start');
    const end = query.get('end') ?? start;
    if (query.get('undated') === '1') s.undated = true;
    else if (isDate(start) && isDate(end) && start.slice(0, 4) <= end.slice(0, 4) && datePeriod(start).start <= datePeriod(end).end
        && m.span && Number(end.slice(0, 4)) >= m.span[0] && Number(start.slice(0, 4)) <= m.span[1]) Object.assign(s, { start, end });
    const direction = DIRECTIONS[query.get('direction')];
    if (direction !== undefined && viewpoint(m, s.person).side) s.direction = direction;

    const letter = query.get('letter');
    if (letter !== null && m.letterAt.has(letter)) s.letter = m.letterAt.get(letter);
    if (views.includes(query.get('view')) && s.letter === null) s.view = query.get('view');
    s.list = query.get('list') === '1' && !isChosen(s);
    return s;
}
