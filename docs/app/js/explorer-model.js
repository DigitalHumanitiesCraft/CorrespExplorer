// What the explorer draws of an open holding. All letters, keys and periods come from openHolding(), this
// module puts them into arrays by number and selects from these, so that 20,000 letters answer a click at once.
import { axisYear, letterRecipients, letterSenders, personKey, placeCoordinates, placeKey } from '../../js/utils.js';
import { NONE, byDate, datePeriod, isoDay } from './holding.js';

// A colour, and beside it the same dark enough to be read as text on paper, land and sea. A language has one
// colour in all holdings. Any other language that matters in a holding takes one of the spare ones there, which
// belong to no language. Places are too many for that, theirs go by number and are a set of their own.
const LANGUAGE_HUES = {
    de: ['#1f4478', '#1f4478'], fr: ['#e2482d', '#a83218'], it: ['#2a9d78', '#136048'], es: ['#eda81c', '#7d5200'],
    en: ['#4a9fdb', '#1a628f'], la: ['#6b3f16', '#6b3f16']
};
const SPARE_HUES = [['#a540bb', '#8a2aa0'], ['#90b888', '#3f6238']];
const PLACE_HUES = [['#53348a', '#53348a'], ['#e97a4e', '#a8451f'], ['#2ba3b0', '#0f6a75'], ['#942058', '#942058'], ['#b9c93f', '#5f6312']];
export const REST_COLOUR = '#66727d';
const UNKNOWN_COLOUR = '#dbd2c3';
/** All colours but the two most frequent of a small row, lighter than the rest and darker than what is not chosen. */
export const OTHERS_COLOUR = '#a3afb8';

const TOP = 5;
const MIN_SHARE = 0.02;
/** From this share on a language without a colour of its own takes a spare one. */
const SPARE_SHARE = 0.05;
/** From this share of one language on, colouring by language says nothing, the places of writing take over. */
const ONE_LANGUAGE = 0.9;
/** Below this share of letters with a value the colours would mostly say that none is recorded. */
const ENOUGH = 0.5;
/** So many letters on each side may lie outside the axis when it would otherwise be stretched by them. */
const TAIL = 0.005;
const STRETCH = 1.35;

export const REST_GROUP = 5;
export const UNKNOWN_GROUP = 6;
export const GROUPS = 7;

/** Groups of values as they stand in an address. They are worked out from the holding, never listed. */
export const REST = '_rest';
export const UNMAPPED = '_unmapped';
export const UNMAPPED_REST = '_unmapped-rest';
export const AREAS = '_areas';
export const AREAS_REST = '_areas-rest';
export const INEXACT = '_inexact';
/** Letters without a place of receipt, and with one that has no point on the map, as they stand for a way. */
export const NO_GOAL = NONE, OFF_GOAL = UNMAPPED;
export const PLACE_GROUPS = [NONE, REST, UNMAPPED, UNMAPPED_REST, AREAS, AREAS_REST, INEXACT];

/** Whether a letter was sent by the person the page or row is about, received, or passed between others. */
export const FROM = 0, TO = 1, BETWEEN = 2, OPEN = 3;

export const DIM = { person: 1, place: 2, topic: 4, language: 8, time: 16, direction: 32, mention: 64, route: 128, lack: 256 };

const byWeight = (a, b) => b.letters.length - a.letters.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** The most frequent languages with their colours, those without a fixed one only as far as the spare ones go. */
function languageHues(sorted, known) {
    const spare = SPARE_HUES.values();
    return sorted.map(entry => LANGUAGE_HUES[entry.key] ?? (entry.letters.length >= known * SPARE_SHARE ? spare.next().value : undefined));
}

/** The five most frequent values keep a group of their own, if each has two percent of the letters with a value. */
function group(entries, n, coloursOf) {
    const known = entries.reduce((sum, entry) => sum + entry.letters.length, 0);
    const sorted = [...entries].sort(byWeight).filter(entry => entry.letters.length >= known * MIN_SHARE), all = coloursOf(sorted, known);
    const top = sorted.filter((_, at) => all[at]).slice(0, TOP), hues = all.filter(Boolean).slice(0, TOP);
    const of = new Uint8Array(n).fill(UNKNOWN_GROUP);
    for (const entry of entries) {
        const at = top.indexOf(entry);
        for (const i of entry.letters) of[i] = at < 0 ? REST_GROUP : at;
    }
    return { top, of, hues, first: sorted[0]?.letters.length ?? 0, known };
}

/** The years between which nearly all letters lie. A few letters far away would leave the others no room. */
function coreYears(years) {
    const dated = [...years].filter(Boolean).sort((a, b) => a - b);
    if (!dated.length) return null;
    const cut = Math.floor(dated.length * TAIL);
    const [from, to] = [dated[0], dated.at(-1)];
    const [low, high] = [dated[cut], dated[dated.length - 1 - cut]];
    return to - from + 1 > (high - low + 1) * STRETCH ? [low, high] : [from, to];
}

/** The key of a letter in an address. Several records can share one address of the edition, their dates tell
    them apart, and only letters without any address and of the same day are told apart by their order. */
export function letterKeys(holding) {
    const counts = new Map();
    for (const { id } of holding.letters) counts.set(id, (counts.get(id) || 0) + 1);
    const taken = new Set();
    return holding.letters.map((letter, i) => {
        // Among the letters of a person from several editions the edition belongs to the name of a letter
        if (letter.origin) return `${letter.origin.key}@${letter.file.replace(/^https?:\/\//, '')}`;
        // The import numbers letters without an address, and such a number changes with the next version
        const numbered = !letter.url && /^letter-\d+$/.test(letter.id);
        const { senders, parties } = holding.facts[i];
        const base = numbered ? [letter.date || '', senders[0] || '', parties.find(key => !senders.includes(key)) || ''].join('~')
            : counts.get(letter.id) > 1 ? `${letter.id}~${letter.date || ''}` : letter.id;
        let key = base;
        for (let copy = 2; taken.has(key); copy++) key = `${base}~${copy}`;
        taken.add(key);
        return key;
    });
}

export function createModel(holding) {
    const n = holding.letters.length;
    const people = [...holding.persons.values()].filter(person => person.letters.length);
    const places = [...holding.places.values()].map(({ key, name, letters }) => {
        const own = letters.map(i => holding.letters[i].place_sent);
        const area = own[0].area || null;
        // A country or region can bring coordinates of its own, and still has no point to write from
        const at = area ? null : own.map(place => placeCoordinates(place)).find(Boolean);
        return { key, name, letters, area, at: at ? [at.lon, at.lat] : null };
    });
    const topics = [...holding.topics.values()];
    const languages = [...holding.languages.values()];
    const numbers = list => new Map(list.map((entry, i) => [entry.key, i]));

    const year = Int16Array.from(holding.letters, (letter, i) => (holding.facts[i].period ? axisYear(letter) : 0));
    const noPlace = places.length;
    const placeOf = new Int32Array(n).fill(noPlace);
    places.forEach((place, p) => { for (const i of place.letters) placeOf[i] = p; });
    places.push({ key: NONE, name: '', letters: holding.facts.flatMap((f, i) => (f.place === NONE ? [i] : [])), area: null, at: null });

    // Places that only received letters follow, as the ends of ways. No letter was written there
    const known = new Set(places.map(place => place.key));
    for (const { key, name, letters } of holding.goals.values()) {
        if (known.has(key)) continue;
        const own = letters.flatMap(i => holding.letters[i].places_received.filter(place => (place.name || placeKey(place)) === name));
        const area = own.find(place => place.area)?.area || null, at = area ? null : own.map(place => placeCoordinates(place)).find(Boolean);
        places.push({ key, name, letters: [], area, at: at ? [at.lon, at.lat] : null });
    }

    // A town with two numbers is one place, and an address may name it by the other one
    const placeAt = numbers(places);
    holding.letters.forEach((letter, i) => { const key = placeKey(letter.place_sent); if (key && placeOf[i] !== noPlace && !placeAt.has(key)) placeAt.set(key, placeOf[i]); });

    const language = group(languages, n, languageHues);
    const place = group(places.slice(0, noPlace), n, () => PLACE_HUES);
    // Fewer than one in a hundred without a language join the remaining letters instead of a part of their own.
    const joined = language.known > 0 && language.known < n && n - language.known < n * 0.01;
    if (joined) language.of.forEach((g, i) => { if (g === UNKNOWN_GROUP) language.of[i] = REST_GROUP; });
    const mapped = places.some(p => p.at && p.letters.length);
    const oneLanguage = language.known < n * ENOUGH || language.first >= language.known * ONE_LANGUAGE;
    const byPlace = place.known >= n * ENOUGH && (oneLanguage || !mapped);
    const plain = !byPlace && language.known < n * ENOUGH;

    const model = {
        holding, n, people, places, topics, languages, year, noPlace, placeOf, language, place, byPlace, plain, mapped, joined,
        personAt: numbers(people), placeAt, topicAt: numbers(topics), languageAt: numbers(languages),
        goalsOf: holding.facts.map(f => f.goals.map(key => placeAt.get(key))),
        group: plain ? new Uint8Array(n) : (byPlace ? place : language).of,
        order: byDate(holding, holding.letters.map((_, i) => i)),
        span: holding.years && [holding.years.min, holding.years.max],
        core: coreYears(year),
        keys: letterKeys(holding)
    };
    model.letterAt = new Map(model.keys.map((key, i) => [key, i]));
    model.rank = new Int32Array(n);
    model.order.forEach((i, rank) => { model.rank[i] = rank; });
    model.ego = holding.ego ? model.personAt.get(holding.ego.key) : null;
    model.egoSides = model.ego === null ? null : sides(model, model.ego);
    model.others = people.map((_, p) => p).filter(p => p !== model.ego);
    // With two correspondents the exchange is the page
    model.pair = model.ego !== null && model.others.length < 2;
    model.partner = model.pair ? model.others[0] ?? null : null;
    // Ways are part of the overview where most letters name a place of receipt, elsewhere of the enlarged map only
    const directed = model.goalsOf.filter((goals, i) => places[placeOf[i]].at && goals.some(p => places[p].at)).length;
    model.ways = directed > 0;
    model.mostlyWays = holding.facts.filter(f => f.goals.length).length >= n * ENOUGH && directed > 0;
    model.undatedDates = holding.letters.some((letter, i) => !year[i] && letter.date);
    model.inexact = holding.letters.some(letter => letter.dateTo || letter.dateBound || letter.dateInferred);
    return model;
}

/** For every letter its side as seen from one person. */
function sides(m, person) {
    const { key } = m.people[person];
    return Uint8Array.from(m.holding.facts, f => (f.senders.includes(key) ? FROM : f.parties.includes(key) ? TO
        : f.senders.length && f.parties.length > f.senders.length ? BETWEEN : OPEN));
}

const seen = new WeakMap();
/** The person the two sides of the figure belong to: the central one, or else the only chosen one. Letters of
    two chosen persons to others and to each other have no direction in common. */
export function viewpoint(m, persons) {
    const about = m.ego ?? (persons.length === 1 ? persons[0] : null);
    if (about === null) return { about, side: null, one: 'all' };
    if (about === m.ego) {
        const side = m.egoSides;
        return { about, side, one: !side.includes(FROM) ? 'to' : !side.includes(TO) ? 'from' : null };
    }
    if (!seen.has(m)) seen.set(m, new Map());
    const known = seen.get(m);
    if (!known.has(about)) known.set(about, sides(m, about));
    return { about, side: known.get(about), one: null };
}

/** Where nothing is told apart by colour all letters have this one. */
const PLAIN = [LANGUAGE_HUES.de];
const huesOf = m => (m.plain ? PLAIN : (m.byPlace ? m.place : m.language).hues);
export const groupColour = (m, g) => huesOf(m)[g]?.[0] ?? (g === REST_GROUP ? REST_COLOUR : UNKNOWN_COLOUR);
export const nameColour = (m, g) => huesOf(m)[g]?.[1] ?? '';

/** Letters without the central person have no side. They are counted below the figure and drawn only when chosen. */
export const isOutside = direction => direction === BETWEEN || direction === OPEN;

const areas = new WeakMap();
/** Countries and regions by letters. The three with most letters are named, the rest is a group. */
export function areasOf(m) {
    if (!areas.has(m)) areas.set(m, m.places.map((_, p) => p).filter(p => m.places[p].area && m.places[p].letters.length).sort((a, b) => byWeight(m.places[a], m.places[b])));
    return areas.get(m);
}
export const NAMED_AREAS = 3;

/** The places a word of the address stands for, as numbers. */
export function placesOf(m, word) {
    const all = m.places.map((_, p) => p).filter(p => p !== m.noPlace && m.places[p].letters.length);
    const lacking = p => !m.places[p].at && !m.places[p].area;
    const coloured = new Set(m.place.top.map(entry => m.placeAt.get(entry.key)));
    switch (word) {
    case REST: return all.filter(p => !coloured.has(p));
    case UNMAPPED: return all.filter(lacking);
    case UNMAPPED_REST: return all.filter(p => lacking(p) && !coloured.has(p));
    case INEXACT: return all.filter(p => !m.places[p].at);
    case AREAS: return [...areasOf(m)];
    case AREAS_REST: return areasOf(m).slice(NAMED_AREAS);
    default: return m.placeAt.has(word) && m.places[m.placeAt.get(word)].letters.length ? [m.placeAt.get(word)] : [];
    }
}
/** The languages a word of the address stands for, as keys. */
export function languagesOf(m, word) {
    if (word !== REST) return [word];
    const rest = m.languages.filter(entry => !m.language.top.some(top => top.key === entry.key)).map(entry => entry.key);
    return m.joined ? [...rest, NONE] : rest;
}

/** Whether a letter has no place of receipt, or none with a point on the map. */
export const lacksGoal = (m, i, word) => (word === NO_GOAL ? !m.goalsOf[i].length : m.goalsOf[i].length > 0 && !m.goalsOf[i].some(p => m.places[p].at));

/** One bit per part of the choice a letter fails, 0 means it is chosen. */
export function filter(m, state) {
    const fail = new Uint16Array(m.n);
    const keep = (bit, test) => { for (let i = 0; i < m.n; i++) if (!test(i)) fail[i] |= bit; };
    const among = (bit, letters) => { const inside = new Uint8Array(m.n); for (const i of letters) inside[i] = 1; keep(bit, i => inside[i]); };
    // Several values of one part are joined by "or", the parts by "and"
    if (state.partner !== null) among(DIM.person, partnersOf(m, state.persons[0]).get(state.partner));
    else if (state.persons.length) among(DIM.person, state.persons.flatMap(p => m.people[p].letters));
    if (state.lack) keep(DIM.lack, i => LACKS[state.lack](m, i));
    if (state.mention !== null) among(DIM.mention, m.holding.persons.get(state.mention).mentions);
    if (state.placeNumbers) {
        const inside = new Uint8Array(m.places.length);
        for (const p of state.placeNumbers) inside[p] = 1;
        keep(DIM.place, i => inside[m.placeOf[i]]);
    }
    if (state.wayNumbers) keep(DIM.route, i => state.wayNumbers.some(({ from, to, lacks }) => (lacks ? lacksGoal(m, i, lacks)
        : (!from || from.has(m.placeOf[i])) && m.goalsOf[i].some(p => to.has(p)))));
    if (state.topics.length) among(DIM.topic, state.topics.flatMap(key => (key === NONE ? m.holding.facts.flatMap((f, i) => (f.topics.length ? [] : [i])) : m.holding.topics.get(key).letters)));
    if (state.languages.length) { const keys = new Set(state.languages.flatMap(word => languagesOf(m, word))); keep(DIM.language, i => keys.has(m.holding.facts[i].language)); }
    if (state.direction !== null) { const { side } = viewpoint(m, state.persons); keep(DIM.direction, i => side[i] === state.direction); }
    if (state.undated) keep(DIM.time, i => !m.year[i]);
    else if (state.start) {
        const { start } = datePeriod(state.start);
        const { end } = datePeriod(state.end);
        keep(DIM.time, i => { const { period } = m.holding.facts[i]; return period && period.start >= start && period.end <= end; });
    }
    return fail;
}

const unnumbered = new WeakMap();
/** Numbers of authority files that the import keeps as an address only. */
const OTHER_RECORD = /wikidata\.org\/(entity|wiki)\/Q\d|(lobid\.org|gnd\.network)\/gnd\/\d|lccn\.loc\.gov\/\w|catalogue\.bnf\.fr\/ark:|kalliope-verbund\.info\/\w/;
/** The correspondents without an authority number, by key. */
export function withoutRecord(m) {
    if (!unnumbered.has(m)) {
        const known = new Set(), all = new Set();
        for (const letter of m.holding.letters) for (const person of [...letterSenders(letter), ...letterRecipients(letter)]) {
            const key = personKey(person);
            if (m.personAt.has(key)) ((person.id && person.authority !== 'unknown') || OTHER_RECORD.test(person.rawRef ?? person.id ?? '') ? known : all).add(key);
        }
        unnumbered.set(m, new Set([...all].filter(key => !known.has(key))));
    }
    return unnumbered.get(m);
}
/** What a letter can lack that no other part of the choice names. */
export const LACKS = {
    sender: (m, i) => !m.holding.facts[i].senders.length,
    recipient: (m, i) => !m.holding.facts[i].isReceived,
    // Of the letter itself, for the writer of a letter does not count as mentioned in it
    mention: (m, i) => !m.holding.letters[i].mentions?.persons?.length,
    record: (m, i) => m.holding.facts[i].parties.some(key => key !== m.holding.ego?.key && withoutRecord(m).has(key))
};

const partners = new WeakMap();
/** With whom a person exchanged letters, by number, each with the letters between both. */
export function partnersOf(m, person) {
    if (!partners.has(m)) {
        const of = m.people.map(() => new Map());
        for (const { persons, letters } of m.holding.rowOf.values()) {
            const [a, b] = persons.map(one => m.personAt.get(one));
            of[a].set(b, letters);
            of[b].set(a, letters);
        }
        partners.set(m, of);
    }
    return partners.get(m)[person];
}

/** The exchange a letter belongs to, that with most of the chosen persons where it has several recipients. */
export function exchangeOf(m, i, persons = []) {
    const { senders, parties } = m.holding.facts[i];
    const ego = m.holding.ego?.key;
    const rows = [];
    for (const from of senders) {
        for (const to of parties) {
            if (from === to) continue;
            const row = m.holding.rowOf.get(from === ego ? to : to === ego ? from : [from, to].sort().join('\n'));
            if (row && row.letters.includes(i)) rows.push(row);
        }
    }
    const wanted = persons.map(p => m.people[p].key), chosen = row => row.persons.filter(key => wanted.includes(key)).length;
    return rows.sort((a, b) => chosen(b) - chosen(a))[0] || null;
}

/** The person on the lower side of the figure: the chosen partner, the only other correspondent, or the only one
    chosen beside the central person. */
export const otherSide = (m, { persons, partner }) => (m.ego === null ? partner : persons.length === 1 && persons[0] !== m.ego ? persons[0] : m.partner);
/** The letters of the exchange that fills the figure, or null. */
export function exchangeWith(m, state) {
    const other = otherSide(m, state);
    return other === null ? null : partnersOf(m, m.ego ?? state.persons[0]).get(other) ?? null;
}

/**
 * The longest time between two letters dated to the day in which no other of the letters can have been written.
 * One dated to a month, a year or a period could lie on any of its days, so no pause runs over it. A letter
 * without a date or with one bound only says nothing about a pause, the figure shows its number beside the years.
 * Gives the letters before and after it and their days, or null.
 */
export function longestPause(m, letters) {
    const { facts, letters: all } = m.holding, days = [], vague = [];
    for (const i of byDate(m.holding, letters)) {
        const { period } = facts[i], { date, dateTo, dateBound, dateImplausible } = all[i];
        if (period && period.start === period.end) { days.push({ i, day: period.start }); continue; }
        if (!date || dateBound || dateImplausible) continue;
        const ends = [date, dateTo ?? date].map(datePeriod);
        vague.push({ start: Math.min(...ends.map(end => end.start)), end: Math.max(...ends.map(end => end.end)) });
    }
    let longest = null;
    days.slice(1).forEach(({ i, day }, at) => {
        const before = days[at], length = day - before.day;
        if (length > (longest?.days ?? 0) && !vague.some(({ start, end }) => start < day && end > before.day)) longest = { before: before.i, after: i, from: before.day, to: day, days: length };
    });
    return longest;
}

/** The days around a letter with an exact day, and how many letters of all persons they hold. */
const DAYS_AROUND = 3;
export function daysAround(m, i) {
    const { period } = m.holding.facts[i];
    if (!period || period.start !== period.end) return null;
    const start = period.start - DAYS_AROUND, end = period.end + DAYS_AROUND;
    return { start: isoDay(start), end: isoDay(end), count: m.holding.facts.filter(({ period: other }) => other && other.start >= start && other.end <= end).length };
}

/** Whether a text is a date of the calendar: 1884, 1884-07 or 1884-07-13. */
export function isDate(text) {
    if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(text || '')) return false;
    const { start } = datePeriod(text);
    return Number.isFinite(start) && isoDay(start).startsWith(text);
}
