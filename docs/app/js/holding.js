// What a holding contains and how its letters are counted. Pure functions without access to the page.
import {
    axisYear, datedYearRange, isKnownPlace, isUnnamedPerson, letterRecipients, letterSenders, mentionKeyIn,
    namedPersons, personKey, placeKey, subjectsByKey
} from '../../js/utils.js';
import { findEgo } from '../../js/network-model.js';

const DAY = 86400000;
export const NONE = '_none';

export const dayNumber = iso => Math.round(Date.parse(iso) / DAY);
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
export function letterPeriod(letter) {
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
    for (const { place_sent: place } of letters) {
        if (!isKnownPlace(place) || keys.has(placeKey(place))) continue;
        const twin = place.name && (byName.get(place.name) || []).find(other => near(other, place));
        const key = twin ? twin.key : placeKey(place);
        keys.set(placeKey(place), key);
        if (!twin) byName.set(place.name, [...(byName.get(place.name) || []), { key, lat: place.lat, lon: place.lon }]);
    }
    return keys;
}

/** The longest time between two letters that the dates prove. A letter dated to a year fills the year. */
export function longestPause(periods) {
    const sorted = periods.filter(Boolean).sort((a, b) => a.start - b.start);
    let longest = null;
    let last = sorted[0];
    for (const period of sorted) {
        const days = period.start - last.end;
        if (days > (longest?.days ?? 1)) longest = { days, before: last, after: period };
        if (period.end > last.end) last = period;
    }
    return longest;
}

class Register {
    entries = new Map();
    add(key, name, index, field = 'letters') {
        let entry = this.entries.get(key);
        if (!entry) this.entries.set(key, entry = { key, name, letters: [], mentions: [], names: new Map() });
        entry.names.set(name, (entry.names.get(name) || 0) + 1);
        if (entry[field].at(-1) !== index) entry[field].push(index);
    }
    /** One key can have several spellings, the most frequent one is shown. */
    close() {
        for (const entry of this.entries.values()) {
            entry.name = [...entry.names].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
            delete entry.names;
        }
        return this.entries;
    }
}

/**
 * Everything the views need about a holding.
 * `facts[i]` holds the keys of letter i, `rows` its exchanges with the letters of both directions.
 */
export function openHolding({ meta, letters }) {
    const ego = findEgo(letters);
    const mentionKey = mentionKeyIn(letters);
    const placeOf = placeKeys(letters);
    const persons = new Register();
    const places = new Register();
    const topics = new Register();
    const languages = new Register();
    const rows = new Map();
    const unnamed = [];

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
                const key = other || [from, to].sort().join('\n');
                if (!pairs.has(key)) pairs.set(key, from);
            }
        }
        if (!pairs.size) unnamed.push(i);
        for (const [key, from] of pairs) {
            if (!rows.has(key)) rows.set(key, { key, letters: [], from: [] });
            rows.get(key).letters.push(i);
            rows.get(key).from.push(from);
        }
        return {
            senders: [...senders.keys()], parties: [...parties.keys()], mentioned: [...mentioned], place,
            topics: topicKeys, language, period: letterPeriod(letter)
        };
    });

    persons.close();
    const nameOf = key => persons.entries.get(key)?.name ?? key;
    for (const row of rows.values()) {
        const pair = row.key.split('\n');
        const wrote = key => row.from.filter(from => from === key).length;
        // Above the line stands the central person, or whoever wrote more
        row.above = ego && pair.length === 1 ? ego.id : wrote(pair[0]) >= wrote(pair[1]) ? pair[0] : pair[1];
        row.below = pair.length === 1 ? pair[0] : pair.find(key => key !== row.above);
        row.name = pair.length === 1 ? nameOf(row.below) : `${surname(nameOf(row.above))}, ${surname(nameOf(row.below))}`;
        row.isAbove = row.from.map(from => from === row.above);
        row.countAbove = row.isAbove.filter(Boolean).length;
        const periods = row.letters.map(i => facts[i].period);
        const dated = periods.filter(Boolean);
        row.first = dated.length ? Math.min(...dated.map(p => p.start)) : null;
        row.last = dated.length ? Math.max(...dated.map(p => p.end)) : null;
        row.pause = longestPause(periods);
        row.undated = periods.length - dated.length;
        delete row.from;
    }
    return {
        meta, letters, facts, unnamed,
        ego: ego && { key: ego.id, name: nameOf(ego.id) },
        years: datedYearRange(letters),
        rows: [...rows.values()],
        rowOf: new Map([...rows.values()].map(row => [row.key, row])),
        persons: persons.entries, places: places.close(), topics: topics.close(), languages: languages.close(),
        nameOf
    };
}

/** An empty choice. Values within one list are alternatives, the lists narrow each other. */
export const NO_CHOICE = Object.freeze({
    persons: [], senders: [], mentioned: [], topics: [], places: [], languages: [], from: null, to: null, undated: false
});
export const LISTS = ['persons', 'senders', 'mentioned', 'topics', 'places', 'languages'];
export const isChosen = choice => LISTS.some(list => choice[list].length) || Boolean(choice.from) || choice.undated;

/** Numbers of the letters that fit the choice, in the order of the holding. */
export function chosenLetters(holding, choice) {
    const start = choice.from && datePeriod(choice.from).start;
    const end = choice.from && datePeriod(choice.to || choice.from).end;
    const some = (list, keys) => !list.length || keys.some(key => list.includes(key));
    const result = [];
    holding.facts.forEach((f, i) => {
        // A date counts in a period only when it lies wholly inside
        if (choice.from && !(f.period && f.period.start >= start && f.period.end <= end)) return;
        if (choice.undated && f.period) return;
        if (some(choice.persons, f.parties) && some(choice.senders, f.senders) && some(choice.mentioned, f.mentioned)
            && some(choice.topics, f.topics.length ? f.topics : [NONE]) && some(choice.places, [f.place])
            && some(choice.languages, [f.language])) result.push(i);
    });
    return result;
}

/** Letters per year, only those whose date lies within one year. */
export function countByYear(holding, numbers) {
    const counts = new Map();
    for (const i of numbers) {
        const year = axisYear(holding.letters[i]);
        if (year !== null) counts.set(year, (counts.get(year) || 0) + 1);
    }
    return counts;
}

/** How often each value occurs among the letters, the most frequent first, and how many have none. */
export function frequencies(holding, numbers, list) {
    const counts = new Map();
    let without = 0;
    for (const i of numbers) {
        const f = holding.facts[i];
        const keys = { senders: f.senders, topics: f.topics, places: [f.place], languages: [f.language] }[list];
        if (!keys.length || keys[0] === NONE) without++;
        else for (const key of keys) counts.set(key, (counts.get(key) || 0) + 1);
    }
    const entries = { senders: holding.persons, topics: holding.topics, places: holding.places, languages: holding.languages }[list];
    const values = [...counts].map(([key, count]) => ({ key, count, name: entries.get(key).name }));
    return { values: values.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)), without };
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

/** Whose letters alone survive between the central person and this one, 'above' for the central person, else null. */
export function oneSide(holding, key) {
    const row = holding.ego && holding.rows.find(r => r.above === holding.ego.key && r.below === key);
    if (!row || row.isAbove.some(side => side !== row.isAbove[0])) return null;
    return row.isAbove[0] ? 'above' : 'below';
}
