// One field for persons, places, topics, languages and dates.
import { foldText, searchableText, wordsMatcher } from '../../js/utils.js';
import { make } from './dom.js';
import { NO_CHOICE, chosenLetters, isChosen } from './holding.js';
import { compare, counted, dateText, languageName, number, readSpan, t, topicLanguage } from './language.js';

const MOST = 9;

/** Entries that fit the words, those whose name starts with the first word before others, then by weight. */
export function findEntries(holding, query) {
    const fits = wordsMatcher(query);
    const first = foldText(query).split(/[\s,]+/)[0];
    if (!first) return [];
    const found = [];
    const test = (list, entry, name, weight, other = '') => {
        const text = searchableText(other ? `${name} ${other}` : name);
        if (fits(text)) found.push({ list, key: entry.key, name, other, weight, start: text.split(/[\n\s,]+/).some(word => word === first) ? 2 : text.startsWith(first) ? 1 : 0 });
    };
    for (const p of holding.persons.values()) test(p.letters.length ? 'persons' : 'mentioned', p, p.name, p.letters.length + p.mentions.length);
    for (const p of holding.places.values()) test('places', p, p.name, p.letters.length);
    for (const p of holding.topics.values()) test('topics', p, p.name, p.letters.length, topicLanguage(p.key));
    for (const p of holding.languages.values()) test('languages', p, languageName(p.key, p.name), p.letters.length);
    return found.sort((a, b) => b.start - a.start || b.weight - a.weight || compare(a.name, b.name));
}

export function createSearch({ choose, addPerson, getState }) {
    const input = document.getElementById('search-input');
    const list = document.getElementById('search-list');
    let options = [];
    let active = -1;

    const close = () => { list.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const take = option => { input.value = ''; close(); input.blur(); option.run(); };

    function build() {
        const { holding, state } = getState();
        const query = input.value.trim();
        if (!query) return close();
        const chosen = isChosen(state.choice);
        const inside = change => (chosen ? number(chosenLetters(holding, { ...state.choice, ...change }).length) : null);
        options = [];
        const span = readSpan(query);
        if (span) {
            const change = { ...span, undated: false };
            const all = chosenLetters(holding, { ...NO_CHOICE, ...change }).length;
            options.push({ kind: 'date', name: t.span(dateText(span.from), dateText(span.to)), detail: t.found(counted(t.letters, all), inside(change)), run: () => choose(change) });
        }
        for (const hit of findEntries(holding, query).slice(0, MOST)) {
            const entry = holding[hit.list === 'mentioned' ? 'persons' : hit.list].get(hit.key);
            const change = hit.list === 'persons' ? { persons: [hit.key], senders: [], mentioned: [] }
                : hit.list === 'mentioned' ? { persons: [], senders: [], mentioned: [hit.key] } : { [hit.list]: [hit.key] };
            const total = hit.list === 'mentioned' ? counted(t.mentionedIn, entry.mentions.length) : counted(t.letters, entry.letters.length);
            options.push({ kind: hit.list, name: hit.name, detail: [hit.other !== hit.name && hit.other, t.found(total, inside(change))].filter(Boolean).join(', '), run: () => choose(change) });
            const first = !options.some(o => o.add);
            if (hit.list === 'persons' && first && state.choice.persons.length && !state.choice.persons.includes(hit.key)) {
                options.push({ kind: 'persons', add: true, name: t.add(hit.name), detail: '', run: () => addPerson(hit.key) });
            }
        }
        active = options.length ? 0 : -1;
        list.replaceChildren(...(options.length
            ? options.map((option, i) => make('div', { class: 'option', role: 'option', id: `option-${i}`, 'aria-selected': String(i === active), on: { pointerdown: e => e.preventDefault(), click: () => take(option) } },
                option.name, make('span', {}, [t.kinds[option.kind], option.detail].filter(Boolean).join(', '))))
            : [make('p', { role: 'status' }, t.searchNone(query))]));
        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        mark();
    }
    function mark() {
        [...list.children].forEach((node, i) => { if (node.role === 'option') node.setAttribute('aria-selected', String(i === active)); });
        if (active >= 0) {
            input.setAttribute('aria-activedescendant', `option-${active}`);
            list.children[active].scrollIntoView({ block: 'nearest' });
        }
    }
    input.addEventListener('input', build);
    input.addEventListener('focus', () => { if (input.value) build(); });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', event => {
        if (event.key === 'Escape') { input.value = ''; close(); event.stopPropagation(); }
        if (list.hidden || !options.length) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            active = (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
            mark();
        } else if (event.key === 'Enter') { event.preventDefault(); take(options[active]); }
    });
    return { label() { input.placeholder = t.search; input.setAttribute('aria-label', t.search); } };
}
