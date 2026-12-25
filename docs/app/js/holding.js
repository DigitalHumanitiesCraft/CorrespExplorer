// What a holding contains and how its letters are counted. Pure functions without access to the page.
import {
    axisYear, datedYearRange, isKnownPlace, isUnnamedPerson, letterRecipients, letterSenders, mentionKeyIn,
    namedPersons, placeKey, subjectsByKey
} from '../../js/utils.js';
import { findEgo } from '../../js/network-model.js';

const DAY = 86400000;
export const NONE = '_none';

export const isoDay = day => new Date(day * DAY).toISOString().slice(0, 10);

/** First and last day a date can mean. "1868" is the whole year, "1868-03" the whole month. */
export function datePeriod(text) {
    const [year, month, day] = text.split('-').map(Number);
    const start = Date.UTC(year, (month || 1) - 1, day || 1) / DAY;
    if (day) return { start, end: start };
    const next = month ? Date.UTC(year, month, 1) : Date.UTC(year + 1, 0, 1);
    return { start, end: next / DAY - 1 };
}

/** The days a letter can have been written on, or null when it has no place on the time axis. */
function letterPeriod(letter) {
    if (axisYear(letter) === null || !letter.date) return null;
    const { start, end } = datePeriod(letter.date);
    return { start, end: letter.dateTo ? Math.max(end, datePeriod(letter.dateTo).end) : end };
}

/** "Schuchardt, Hugo" as "Hugo Schuchardt". Names with more or fewer parts stay as they are. */
export function spokenName(name) {
    const parts = name.split(',').map(part => part.trim());
    return parts.length === 2 && parts[0] && parts[1] ? `${parts[1]} ${parts[0]}` : name;
}
export const surname = name => name.split(',')[0].trim();

const near = (a, b) => Math.abs(a.lat - b.lat) < 0.3 && Math.abs(a.lon - b.lon) < 0.3;

/** Two numbers for one town, as Vienna has in the archive, become one place. */
function placeKeys(letters) {
    const byName = new Map();
    const keys = new Map();
    // The places of writing come first, so a place keeps its key where it is only known from the places of receipt too
    for (const place of [...letters.map(letter => letter.place_sent), ...letters.flatMap(letter => letter.places_received ?? [])]) {
        if (!isKnownPlace(place) || keys.has(placeKey(place))) continue;
        const twin = place.name && (byName.get(place.name) || []).find(other => near(other, place));
        const key = twin ? twin.key : placeKey(place);
        keys.set(placeKey(place), key);
        if (!twin) byName.set(place.name, [...(byName.get(place.name) || []), { key, lat: place.lat, lon: place.lon }]);
    }
    return keys;
}

class Register {
    entries = new Map();
    add(key, name, index, field = 'letters') {
        let entry = this.entries.get(key);
        if (!entry) this.entries.set(key, entry = { key, name, letters: [], mentions: [], names: { letters: new Map(), mentions: new Map() } });
        const names = entry.names[field];
        names.set(name, (names.get(name) || 0) + 1);
        if (entry[field].at(-1) !== index) entry[field].push(index);
    }
    /** One key can have several spellings. The most frequent one is shown, that of the correspondents before that of the mentions. */
    close() {
        for (const entry of this.entries.values()) {
            const { letters, mentions } = entry.names;
            entry.name = [...(letters.size ? letters : mentions)].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
            delete entry.names;
        }
        return this.entries;
    }
}

/**
 * Everything the views need about a holding.
 * `isReceived` says whether a letter names who received it, which the writer can be as well.
 * `goals` are the places of receipt. `facts[i]` holds the keys of letter i, `rowOf` the exchanges with the letters of both directions.
 */
export function openHolding({ meta, letters }) {
    const ego = findEgo(letters);
    const mentionKey = mentionKeyIn(letters);
    const placeOf = placeKeys(letters);
    const persons = new Register();
    const places = new Register();
    const goals = new Register();
    const topics = new Register();
    const languages = new Register();
    const rows = new Map();

    const facts = letters.map((letter, i) => {
        const senders = namedPersons(letter, letterSenders);
        const recipients = namedPersons(letter, letterRecipients);
        const parties = new Map([...senders, ...recipients]);
        for (const [key, person] of parties) persons.add(key, person.name || key, i);
        const mentioned = new Set();
        for (const person of letter.mentions?.persons || []) {
            const key = isUnnamedPerson(person) ? null : mentionKey(person);
            if (!key || parties.has(key) || mentioned.has(key)) continue;
            mentioned.add(key);
            persons.add(key, person.name || key, i, 'mentions');
        }
        const place = isKnownPlace(letter.place_sent) ? placeOf.get(placeKey(letter.place_sent)) : NONE;
        if (place !== NONE) places.add(place, letter.place_sent.name, i);
        const goalKeys = [...new Set((letter.places_received ?? []).filter(isKnownPlace).map(one => placeOf.get(placeKey(one))))];
        for (const one of letter.places_received ?? []) if (isKnownPlace(one)) goals.add(placeOf.get(placeKey(one)), one.name || placeKey(one), i);
        const topicKeys = [];
        for (const [key, topic] of subjectsByKey(letter)) {
            topics.add(key, topic.label, i);
            topicKeys.push(key);
        }
        const language = letter.language?.code || NONE;
        if (language !== NONE) languages.add(language, letter.language.label, i);

        // An exchange joins every sender with every recipient, once per letter
        const pairs = new Map();
        for (const from of senders.keys()) {
            for (const to of recipients.keys()) {
                if (from === to) continue;
                const other = ego && (from === ego.id ? to : to === ego.id ? from : null);
                pairs.set(other || [from, to].sort().join('\n'), [from, to]);
            }
        }
        for (const [key, pair] of pairs) {
            if (!rows.has(key)) rows.set(key, { key, persons: pair, letters: [] });
            rows.get(key).letters.push(i);
        }
        return {
            senders: [...senders.keys()], parties: [...parties.keys()], mentioned: [...mentioned], place, goals: goalKeys,
            topics: topicKeys, language, period: letterPeriod(letter), isReceived: recipients.size > 0
        };
    });

    persons.close();
    const nameOf = key => persons.entries.get(key)?.name ?? key;
    return {
        meta, letters, facts,
        ego: ego && { key: ego.id },
        years: datedYearRange(letters),
        rowOf: rows,
        persons: persons.entries, places: places.close(), goals: goals.close(), topics: topics.close(), languages: languages.close(),
        nameOf
    };
}

/** Letters by date, a letter dated to a month after those of its days, letters without a year last. */
export function byDate(holding, numbers) {
    const key = i => holding.facts[i].period?.start ?? Infinity;
    const width = i => { const p = holding.facts[i].period; return p ? p.end - p.start : 0; };
    return [...numbers].sort((a, b) => (key(a) === key(b) ? 0 : key(a) - key(b)) || width(a) - width(b) || a - b);
}

/** The letter before and after one in its exchange, and its position there. */
export function neighbours(holding, row, number) {
    const dated = byDate(holding, row.letters.filter(i => holding.facts[i].period));
    const at = dated.indexOf(number);
    return at < 0 ? null : { position: at + 1, of: row.letters.length, before: dated[at - 1] ?? null, after: dated[at + 1] ?? null };
}
