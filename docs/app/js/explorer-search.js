// One field for persons, places, topics, languages and dates.
import { foldText, searchableText, wordsMatcher } from '../../js/utils.js';
import { make } from './dom.js';
import { atPlace, inYears, onWay } from './explorer-state.js';
import { compare, dateText, languageName, number, readSpan, t, topicLanguage } from './language.js';
import { placeWords } from './places.js';
import { languageNames, spanText, topicWord } from './explorer-words.js';

const MOST = 9;
const otherNames = new WeakMap();
/** All names of a place. One that the source knows by several numbers has those of all of them. */
function namesOf(holding, place) {
    if (!otherNames.has(place)) otherNames.set(place, [...new Set(place.letters.map(i => placeWords(holding.letters[i].place_sent)))].join('\n'));
    return otherNames.get(place);
}

/** Entries that fit the words, those whose name starts with the first word before others, then by weight. */
export function findEntries(holding, query) {
    const fits = wordsMatcher(query);
    const first = foldText(query).split(/[\s,]+/)[0];
    if (!first) return [];
    const found = [];
    const test = (list, entry, name, weight, other = '') => {
        const text = searchableText(other ? `${name} ${other}` : name);
        if (fits(text)) found.push({ list, key: entry.key, name, weight, start: text.split(/[\n\s,]+/).some(word => word === first) ? 2 : text.startsWith(first) ? 1 : 0 });
    };
    for (const p of holding.persons.values()) {
        test(p.letters.length ? 'persons' : 'mentioned', p, p.name, p.letters.length || p.mentions.length);
        // Right behind the person themselves, also where others name them more often than they wrote
        if (p.letters.length && p.mentions.length) test('alsoMentioned', p, p.name, Math.min(p.mentions.length, p.letters.length - 0.5));
    }
    for (const p of holding.places.values()) test('places', p, p.name, p.letters.length, namesOf(holding, p));
    // The same town as a place of receipt comes right behind it as a place of writing
    for (const p of holding.goals.values()) test('goals', p, p.name, Math.min(p.letters.length, (holding.places.get(p.key)?.letters.length ?? Infinity) - 0.5), placeWords(holding.letters[p.letters[0]].places_received.find(place => place.name === p.name)));
    for (const p of holding.topics.values()) test('topics', p, p.name, p.letters.length, topicLanguage(p.key));
    for (const p of holding.languages.values()) test('languages', p, languageName(p.key, p.name), p.letters.length, languageNames(p.key));
    return found.sort((a, b) => b.start - a.start || b.weight - a.weight || compare(a.name, b.name));
}

/** The choices a query leads to, each with the number of letters it opens, which `countOf(patch)` knows. */
export function suggestions(m, query, countOf) {
    const found = [];
    const span = readSpan(query);
    if (span) {
        // Years without a letter are an answer, years outside the holding are none
        if (m.span && Number(span.from.slice(0, 4)) <= m.span[1] && Number(span.to.slice(0, 4)) >= m.span[0]) found.push({ list: 'dates', name: span.from === span.to ? dateText(span.from) : spanText(span.from, span.to), patch: inYears(span.from, span.to) });
    }
    const patch = {
        persons: key => ({ persons: [m.personAt.get(key)], partner: null }), mentioned: key => ({ mention: key }), alsoMentioned: key => ({ mention: key }), places: key => atPlace(key), goals: key => onWay(null, key),
        topics: key => ({ topics: [key] }), languages: key => ({ languages: [key] })
    };
    for (const { list, key, name } of findEntries(m.holding, query).slice(0, MOST)) found.push({ list, name: list === 'topics' ? topicWord(m.holding, key) : name, patch: patch[list](key) });
    return found.map(one => ({ ...one, count: countOf(one.patch) }));
}

/** `add` joins an entry to the choice, which `isFurther(patch)` allows where one of its kind is chosen. */
export function createSearch(m, input, list, { choose, add, isFurther, countOf }) {
    let options = [], active = 0;
    const show = () => {
        const query = input.value.trim();
        options = query ? suggestions(m, query, countOf) : [];
        list.hidden = !query;
        input.setAttribute('aria-expanded', String(Boolean(query)));
        // Beside a long title the field stands so far right that the list has to begin before it
        list.style.left = `${Math.min(0, innerWidth - 16 - list.offsetWidth - input.getBoundingClientRect().left)}px`;
        list.replaceChildren(...options.map((option, i) => make('li', { id: `hit-${i}`, role: 'option', 'aria-selected': String(i === active),
            'aria-keyshortcuts': isFurther(option.patch) ? 'Shift+Enter' : null,
            on: { pointerdown: event => { event.preventDefault(); take(i, Boolean(event.target.closest('.plus'))); } } },
        make('b', { title: option.name }, option.name), make('span', {}, t.explorer.kinds[option.list]), make('span', {}, number(option.count)),
        isFurther(option.patch) ? make('span', { class: 'plus', title: t.explorer.plus(option.name) }, '+') : null)));
        if (query && !options.length) list.append(make('li', { class: 'nothing', role: 'option', 'aria-disabled': 'true' }, t.explorer.nothing));
        if (options.length) {
            input.setAttribute('aria-activedescendant', `hit-${active}`);
            list.children[active].scrollIntoView({ block: 'nearest' });
        } else input.removeAttribute('aria-activedescendant');
    };
    const clear = () => { input.value = ''; active = 0; show(); };
    const take = (i, further) => {
        const option = options[i];
        if (!option) return;
        clear();
        if (further && isFurther(option.patch)) add(option.patch); else choose(option.patch);
    };
    input.addEventListener('input', () => { active = 0; show(); });
    input.addEventListener('focus', () => { if (input.value) show(); });
    input.addEventListener('blur', () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); });
    input.addEventListener('keydown', event => {
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && options.length) {
            event.preventDefault();
            active = (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
            show();
        } else if (event.key === 'Enter') take(active, event.shiftKey);
        else if (event.key === 'Escape' && input.value) { event.stopPropagation(); clear(); }
    });
    return {
        /** Names only what this holding has. */
        label() {
            const words = t.explorer.search;
            const has = { persons: !m.pair, places: m.places.length > 1, topics: m.topics.length, dates: m.span };
            const text = Object.keys(words).filter(kind => has[kind]).map(kind => words[kind]).join(', ');
            input.placeholder = text && text[0].toUpperCase() + text.slice(1);
            input.setAttribute('aria-label', input.placeholder);
        }
    };
}
