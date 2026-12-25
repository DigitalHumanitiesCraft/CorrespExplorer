// How a letter, a date and a chosen value are named, in the list, in the letter and in the choice.
import { subjectsByKey } from '../../js/utils.js';
import { LANGUAGES, dateText, language, languageName, number, t } from './language.js';
import { NONE, datePeriod, isoDay, spokenName, surname } from './holding.js';
import { AREAS, AREAS_REST, BETWEEN, FROM, INEXACT, OPEN, REST, TO, UNMAPPED, UNMAPPED_REST } from './explorer-model.js';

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
    if (!letter.date) return letter.dateText || words.noDate;
    const [date, dateTo] = plainSpan(letter);
    const text = letter.dateBound === 'notBefore' ? (short ? words.shortEarliest : words.atEarliest)(say(letter.date))
        : letter.dateBound === 'notAfter' ? (short ? words.shortLatest : words.atLatest)(say(letter.date))
            : dateTo && dateTo !== date ? (short ? shortSpan(date, dateTo) : words.span(dateText(date), dateText(dateTo)))
                : say(date);
    return letter.dateInferred ? `[${text}]` : text;
}

/** Senders and recipients of a letter as keys. A place holder such as "Unbekannt" is no person. */
export function partiesOf(m, i) {
    const { senders, parties } = m.holding.facts[i];
    return { from: senders, to: parties.filter(key => !senders.includes(key)) };
}
/** Who wrote to whom, in a line. The central person is named briefly, or not at all where all letters are theirs. */
export function correspondents(m, i, { one }) {
    const { from, to } = partiesOf(m, i), ego = m.holding.ego?.key, partner = m.partner === null ? null : m.people[m.partner].key;
    const names = keys => (keys.length ? keys.map(key => (key === ego || key === partner ? surname(m.holding.nameOf(key)) : m.holding.nameOf(key))).join('; ') : t.explorer.unknown);
    if (one === 'to' && to.length === 1 && to[0] === ego) return names(from);
    if (one === 'from' && from.length === 1 && from[0] === ego) return names(to);
    return `${names(from)} → ${names(to)}`;
}
export const placeName = (m, i) => (m.placeOf[i] === m.noPlace ? t.explorer.noPlace : m.places[m.placeOf[i]].name);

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

/** The central person by surname, which the whole page is about, any other person by the full name. */
export const viewpointName = (m, person) => (m.ego === null ? spokenName(m.people[person].name) : surname(m.people[m.ego].name));
export const directionWord = (m, person, direction) => ({
    [FROM]: () => t.explorer.from(viewpointName(m, person)), [TO]: () => t.explorer.to(viewpointName(m, person)),
    [BETWEEN]: () => t.explorer.between, [OPEN]: () => t.explorer.oneSided
})[direction]();

function placeWord(m, state) {
    const words = t.explorer;
    if (state.beyond) return words.beyond;
    const names = { [NONE]: words.noPlace, [REST]: words.otherPlaces, [UNMAPPED]: words.unmapped, [UNMAPPED_REST]: words.unmappedRest, [AREAS]: words.areas, [AREAS_REST]: words.otherAreas, [INEXACT]: words.inexact };
    return state.places.map(key => names[key] || (state.around === null ? m.places[m.placeAt.get(key)].name : words.around(m.places[m.placeAt.get(key)].name))).join(', ');
}
const yearsWord = ({ start, end }) => (start === end ? dateText(start) : start.length === 4 && end.length === 4 ? `${start}–${end}` : t.explorer.span(dateText(start), dateText(end)));
export const undatedWord = m => (m.undatedDates ? t.explorer.unsure : t.explorer.undated);

/** One part of the choice in words. */
export function choiceWord(m, state, part) {
    const words = t.explorer;
    switch (part) {
    case 'person': return m.people[state.person].name;
    case 'mention': return words.mentions(m.holding.nameOf(state.mention));
    case 'place': return placeWord(m, state);
    case 'topic': return state.topic === NONE ? words.noTopic : words.topic(topicWord(m.holding, state.topic));
    case 'language': return state.language === NONE ? words.noLanguage : state.language === REST ? words.otherLanguages : languageWord(m, state.language);
    case 'direction': return directionWord(m, state.person, state.direction);
    default: return state.undated ? undatedWord(m) : yearsWord(state);
    }
}
export const lettersWord = n => t.explorer.letters(n, number(n));
