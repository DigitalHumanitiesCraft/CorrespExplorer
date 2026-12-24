// The state of the application as an address and back. Every key is optional.
import { LISTS, NO_CHOICE, NONE } from './holding.js';
import { ORDERS } from './layout.js';

const KEYS = { persons: 'person', senders: 'from-person', mentioned: 'mentions', topics: 'topic', places: 'place', languages: 'letter-language' };
const PERIOD = /^\d{4}(-\d{2}(-\d{2})?)?$/;

export function writeAddress({ choice, order, letter }, language, holding) {
    const query = new URLSearchParams();
    for (const list of LISTS) for (const value of choice[list]) query.append(KEYS[list], value);
    if (choice.from) query.set('start', choice.from);
    if (choice.to && choice.to !== choice.from) query.set('end', choice.to);
    if (choice.undated) query.set('undated', '1');
    if (order !== 'count') query.set('order', order);
    if (letter !== null) query.set('letter', holding.letters[letter].id);
    query.set('lang', language);
    return `?${query}`;
}

/** Reads an address. Values the holding does not know are returned in `unknown`, never guessed. */
export function readAddress(search, holding) {
    const query = new URLSearchParams(search);
    const unknown = [];
    const choice = { ...NO_CHOICE };
    const known = {
        persons: holding.persons, senders: holding.persons, mentioned: holding.persons,
        topics: holding.topics, places: holding.places, languages: holding.languages
    };
    for (const list of LISTS) {
        choice[list] = [...new Set(query.getAll(KEYS[list]))].filter(value => {
            const fits = known[list].has(value) || (value === NONE && ['topics', 'places', 'languages'].includes(list));
            if (!fits) unknown.push(value);
            return fits;
        });
    }
    const start = query.get('start');
    const end = query.get('end');
    if (start && PERIOD.test(start) && (!end || PERIOD.test(end))) Object.assign(choice, { from: start, to: end || start });
    else if (start) unknown.push(start);
    choice.undated = query.get('undated') === '1';
    const id = query.get('letter');
    const letter = id === null ? -1 : holding.letters.findIndex(l => l.id === id);
    if (id !== null && letter < 0) unknown.push(id);
    const wanted = query.get('order');
    if (wanted !== null && !ORDERS.includes(wanted)) unknown.push(wanted);
    const order = ORDERS.includes(wanted) ? wanted : 'count';
    return { state: { choice, order, letter: letter < 0 ? null : letter }, unknown };
}
