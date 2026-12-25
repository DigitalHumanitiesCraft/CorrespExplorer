// How a letter, a date and a chosen value are named, in the list, in the letter and in the choice.
import { isKnownPlace, isUnnamedPerson, letterRecipients, letterSenders, placeKey, subjectsByKey } from '../../js/utils.js';
import { LANGUAGES, dateText, language, languageName, number, t, yearlessText } from './language.js';
import { NONE, datePeriod, isoDay, spokenName, surname } from './holding.js';
import { readPlace, readWay } from './explorer-geo.js';
import { PART_NAMES, hasPart, removing, without } from './explorer-state.js';
import { NO_GOAL, AREAS, AREAS_REST, BETWEEN, FROM, INEXACT, OPEN, REST, TO, UNMAPPED, UNMAPPED_REST } from './explorer-model.js';

const shortDate = iso => {
    const [year, month, day] = iso.split('-');
    if (language !== 'de') return iso;
    return [day && Number(day), month && Number(month), year].filter(Boolean).join('.');
};
/** The first date of a period without what the second one repeats, "1.–5.5.1884". */
function shortSpan(from, to) {
    if (from.length < 10 || to.length < 10 || from.slice(0, 4) !== to.slice(0, 4)) return `${shortDate(from)}–${shortDate(to)}`;
    if (language !== 'de') return `${from}/${to.slice(5)}`;
    const [, month, day] = from.split('-').map(Number);
    return `${day}.${from.slice(5, 7) === to.slice(5, 7) ? '' : `${month}.`}–${shortDate(to)}`;
}

/** "10. bis 16. Juli 1884", what both dates have in common is said once. */
export function spanText(from, to) {
    const [first, last] = [from, to].map(date => dateText(date).split(' '));
    let same = 0;
    if (first.length === last.length) while (same < first.length - 1 && first.at(-1 - same) === last.at(-1 - same)) same++;
    return t.explorer.span(first.slice(0, first.length - same).join(' '), last.join(' '));
}
/** Whole years and months between two days given as numbers. */
export function lasting(from, to) {
    const [y1, m1, d1, y2, m2, d2] = [from, to].flatMap(day => isoDay(day).split('-').map(Number));
    const months = (y2 - y1) * 12 + m2 - m1 - (d2 < d1 ? 1 : 0);
    const { yearCount, monthCount } = t.explorer;
    return [[Math.floor(months / 12), yearCount], [months % 12, monthCount]].filter(([n]) => n).map(([n, word]) => word(n)).join(' ');
}

/** A period from the first day of a year or month to the last of one is known to the year or month only. */
function plainSpan({ date, dateTo }) {
    if (!dateTo || date.length < 10 || dateTo.length < 10 || !date.endsWith('-01')) return [date, dateTo];
    const isWhole = length => isoDay(datePeriod(date.slice(0, length)).start) === date && isoDay(datePeriod(dateTo.slice(0, length)).end) === dateTo;
    const length = [4, 7].find(isWhole) ?? 10;
    return [date.slice(0, length), dateTo.slice(0, length)];
}

/** The date of a letter as exact as the source gives it. Dates the edition inferred stand in brackets. */
export function letterDate(letter, { short = false } = {}) {
    const say = short ? shortDate : dateText, words = t.explorer;
    if (!letter.date) return letter.dateText ? asInferred({ inferred: letter.dateInferred }, letter.dateYearless ? yearlessText(letter.dateYearless) : letter.dateText) : words.noDate;
    const [date, dateTo] = plainSpan(letter);
    const text = letter.dateBound === 'notBefore' ? (short ? words.shortEarliest : words.atEarliest)(say(letter.date))
        : letter.dateBound === 'notAfter' ? (short ? words.shortLatest : words.atLatest)(say(letter.date))
            : dateTo && dateTo !== date ? (short ? shortSpan(date, dateTo) : spanText(date, dateTo))
                : say(date);
    return letter.dateInferred ? `[${text}]` : text;
}

/** Senders and recipients of a letter as keys. A place holder such as "Unbekannt" is no person. */
export function partiesOf(m, i) {
    const { senders, parties } = m.holding.facts[i];
    return { from: senders, to: parties.filter(key => !senders.includes(key)) };
}
/** Who wrote to whom, in a line. The central person is named briefly, or not at all where all letters are theirs. */
export function correspondents(m, i, { one }, isBrief = false) {
    const { from, to } = partiesOf(m, i), ego = m.holding.ego?.key, partner = m.partner === null ? null : m.people[m.partner].key;
    const names = keys => (keys.length ? keys.map(key => (key === ego || key === partner ? surname(m.holding.nameOf(key)) : isBrief ? m.holding.nameOf(key).replace(/^([^,]+, \p{L})[^,]*$/u, '$1.') : m.holding.nameOf(key))).join('; ') : t.explorer.unknown);
    if (one === 'to' && to.length === 1 && to[0] === ego) return names(from);
    if (one === 'from' && from.length === 1 && from[0] === ego) return names(to);
    return `${names(from)} → ${names(to)}`;
}
export const placeName = (m, i) => (m.placeOf[i] === m.noPlace ? t.explorer.noPlace : asInferred(m.holding.letters[i].place_sent, m.places[m.placeOf[i]].name));
/** What the edition inferred stands in brackets, as in its own headings. */
const asInferred = (one, text) => (one?.inferred ? `[${text}]` : text);
/** What of a letter the edition inferred and what it marks as uncertain, in words. */
export function editorial(letter) {
    const { details } = t.explorer;
    const parts = [
        [details.date, { inferred: letter.dateInferred, cert: letter.dateCertainty }], [details.place, letter.place_sent],
        ...letterSenders(letter).map(one => [details.sender, one]), ...letterRecipients(letter).map(one => [details.recipient, one]),
        ...(letter.places_received ?? []).map(one => [details.goal, one])
    ].filter(([word, one]) => one && !(word === details.sender || word === details.recipient ? isUnnamedPerson(one) : word !== details.date && !isKnownPlace(one)));
    const named = test => [...new Set(parts.filter(([, one]) => test(one)).map(([word]) => word))].join(', ');
    return { inferred: named(one => one.inferred), unsure: named(one => one.cert && one.cert !== 'high') };
}

/** The language of a letter key, also where the source has none or the key stands for the remaining ones. */
export function languageWord(m, key) {
    if (key === NONE) return t.explorer.notStated;
    if (key === REST) return t.explorer.rest;
    const name = languageName(key, m.holding.languages.get(key).name);
    // A few files give the address of the standard instead of a language
    return /^https?:/.test(name) ? t.explorer.unknown : name;
}
// The same categories stand under "Sprachen als Thema" in docs/js/views/topics-view.js
const LANGUAGE_CATEGORIES = new Set(['lexvo', 'hsa_language']);
/** A topic as the source names it. A language as a subject says so, or it reads as the language of the letters. */
export function topicWord(holding, key) {
    const { name, letters } = holding.topics.get(key);
    const { category } = subjectsByKey(holding.letters[letters[0]]).get(key);
    return LANGUAGE_CATEGORIES.has(category) ? t.explorer.languageTopic(name) : name;
}
const NAMES = Object.fromEntries(LANGUAGES.map(code => [code, new Intl.DisplayNames([code], { type: 'language', fallback: 'none' })]));
/** The names of a language in all languages of the interface, for the search. */
export const languageNames = code => LANGUAGES.map(own => { try { return NAMES[own].of(code) || ''; } catch { return ''; } }).join(' ');

/** The central person by surname, which the whole page is about, any other person by the full name. An addition in
    brackets would only make the word long, the page names nobody else. */
export const viewpointName = (m, person) => (m.ego === null ? spokenName(m.people[person].name) : surname(m.people[m.ego].name).replace(/\s*\([^)]*\)/, ''));
export const directionWord = (m, person, direction) => ({
    [FROM]: () => t.explorer.from(viewpointName(m, person)), [TO]: () => t.explorer.to(viewpointName(m, person)),
    [BETWEEN]: () => t.explorer.between(viewpointName(m, person)), [OPEN]: () => t.explorer.oneSided
})[direction]();

/** A chosen place, a group of places or a circle of the map. */
export function placeWord(m, word) {
    const words = t.explorer, { key, around } = readPlace(m, word);
    const names = { [NONE]: words.noPlace, [REST]: words.otherPlaces, [UNMAPPED]: words.unmapped, [UNMAPPED_REST]: words.unmappedRest, [AREAS]: words.areas, [AREAS_REST]: words.otherAreas, [INEXACT]: words.inexact };
    if (names[key]) return names[key];
    const { name } = m.places[m.placeAt.get(key)];
    return around === null ? name : words.around(name);
}
/** A way between two places as the arrow of the list names it, or the letters to one. */
export function wayWord(m, word) {
    const way = readWay(m, word), words = t.explorer;
    if (!way) return word === NO_GOAL ? words.noGoal : words.goalUnmapped;
    const [from, to] = [way.from, way.to].map(end => end && (end.around === null ? m.places[m.placeAt.get(end.key)].name : words.around(m.places[m.placeAt.get(end.key)].name)));
    return from ? `${from} → ${to}` : words.sentTo(to);
}
/** The places a letter went to, by name. */
export const goalNames = (m, i) => goalsWith(m, i, name => name).join(', ');
/** The places of receipt of a letter, each as `say(name, place)` and in brackets where the edition inferred it. */
export function goalsWith(m, i, say) {
    const guessed = new Set(m.holding.letters[i].places_received?.filter(one => one.inferred).map(one => m.placeAt.get(placeKey(one))));
    return m.goalsOf[i].map(p => say(guessed.has(p) ? `[${m.places[p].name}]` : m.places[p].name, p));
}
const yearsWord = ({ start, end }) => (start === end ? dateText(start) : start.length === 4 && end.length === 4 ? `${start}–${end}` : spanText(start, end));
export const undatedWord = m => (m.undatedDates ? t.explorer.unsure : t.explorer.undated);

/** Every chosen value in words, each with the state that is left without it. */
export function choices(m, state) {
    const words = t.explorer;
    const each = (key, word) => state[key].map(value => ({ word: word(value), rest: removing(m, state, key, value) }));
    const one = (part, word) => ({ word, rest: { ...state, ...without(part) } });
    const inWords = {
        person: () => [...each('persons', p => m.people[p].name), ...(state.partner === null ? [] : [{ word: words.withPerson(m.people[state.partner].name), isFurther: false, rest: { ...state, partner: null } }])],
        mention: () => [one('mention', words.mentions(m.holding.nameOf(state.mention)))],
        lack: () => [one('lack', words.lacks[state.lack])],
        place: () => [...each('places', word => placeWord(m, word)), ...(state.beyond ? [{ word: words.beyond, rest: { ...state, beyond: null } }] : [])],
        route: () => each('ways', word => wayWord(m, word)),
        topic: () => each('topics', key => (key === NONE ? words.noTopic : words.topic(topicWord(m.holding, key)))),
        language: () => each('languages', key => (key === NONE ? words.noLanguage : key === REST ? words.otherLanguages : languageWord(m, key))),
        direction: () => [one('direction', directionWord(m, state.persons[0], state.direction))],
        time: () => [one('time', state.undated ? undatedWord(m) : yearsWord(state))]
    };
    return PART_NAMES.filter(part => hasPart(state, part)).flatMap(part => inWords[part]().map((choice, i) => ({ part, isFurther: i > 0, ...choice })));
}
export const lettersWord = n => t.explorer.letters(n, number(n));
