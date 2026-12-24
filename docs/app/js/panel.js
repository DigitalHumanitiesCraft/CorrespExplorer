// The chosen letters beside the figure, or one open letter.
import { safeUrl } from '../../js/utils.js';
import { button, make } from './dom.js';
import { NONE, byDate, frequencies, neighbours, spokenName, surname } from './holding.js';
import { counted, dateText, languageName, number, t } from './language.js';

const PAGE = 60;
const TOP = { senders: 2, places: 2, topics: 2, languages: 1 };

const entryName = (list, value) => (list === 'languages' ? languageName(value.key, value.name) : list === 'senders' ? surname(value.name) : value.name);

function facet(holding, numbers, list, choice, choose) {
    const { values, without } = frequencies(holding, numbers, list);
    // One value for all chosen letters tells nothing the heading does not say
    if (!values.length || choice[list].length || (values.length === 1 && !without && list !== 'senders')) return null;
    // Missing information stands in the ranking like a value, so that a large gap is seen first
    const ranked = [...values, ...(without ? [{ key: NONE, name: t.without[list], count: without }] : [])].sort((a, b) => b.count - a.count);
    const box = make('dd');
    const fill = all => {
        const picks = ranked.slice(0, all ? 200 : TOP[list]).map(value => button(`${value.key === NONE ? value.name : entryName(list, value)} ${number(value.count)}`,
            () => choose({ [list]: [value.key] }), { class: 'pick', title: value.name, disabled: value.key === NONE && list === 'senders' }));
        if (ranked.length > TOP[list]) picks.push(button(all ? t.less : t.more(number(ranked.length - TOP[list])), () => { fill(!all); box.querySelector('.link').focus(); }, { class: 'link' }));
        box.replaceChildren(...picks);
    };
    fill(false);
    return make('div', {}, make('dt', {}, t.facets[list]), box);
}

export function letterLine(holding, i) {
    const letter = holding.letters[i];
    const ego = holding.ego?.key;
    const f = holding.facts[i];
    const place = f.place === NONE ? t.unknownPlace : t.heading.places(letter.place_sent.name).trim();
    const from = spokenName(letter.sender?.name || '');
    const to = spokenName(letter.recipient?.name || '');
    const who = !ego ? `${t.from(from)} ${t.toName(to)}` : f.senders.includes(ego) ? t.toName(to) : t.from(from);
    return [dateText(letter.date), `${who}, ${place}`];
}

export function showList(panel, holding, state, chosen, { choose, open }) {
    const { choice } = state;
    const sorted = byDate(holding, chosen);
    const dated = sorted.filter(i => holding.facts[i].period);
    const facets = make('dl', { class: 'facets' }, ['senders', 'places', 'topics', 'languages'].map(list => facet(holding, chosen, list, choice, choose)));
    const list = make('ol', { class: 'list' });
    let shown = 0;
    const more = make('li');
    const add = () => {
        more.remove();
        for (const i of sorted.slice(shown, shown + PAGE)) {
            const [date, rest] = letterLine(holding, i);
            list.append(make('li', {}, button([make('b', {}, date), make('span', {}, rest)], () => open(i), { 'data-letter': i })));
        }
        shown += PAGE;
        if (shown < sorted.length) {
            more.replaceChildren(button(t.more(number(sorted.length - shown)), add, { class: 'link' }));
            list.append(more);
        }
    };
    add();
    panel.setAttribute('aria-label', t.panel);
    const person = choice.persons.length === 1 ? holding.persons.get(choice.persons[0]) : null;
    panel.replaceChildren(...[
        make('h2', { class: 'visually-hidden' }, t.panel),
        facets.children.length ? facets : null,
        person?.mentions.length ? make('p', { class: 'extent' }, button(counted(t.mentionsLink, person.mentions.length),
            () => choose({ persons: [], senders: [], mentioned: [person.key] }), { class: 'link' })) : null,
        // When two people wrote to each other is a question of its own, for other choices the list answers it
        choice.persons.length && dated.length > 1 ? make('p', { class: 'extent' }, t.listOrder(dateText(holding.letters[dated[0]].date), dateText(holding.letters[dated.at(-1)].date))) : null,
        list
    ].filter(Boolean));
    panel.scrollTop = 0;
}

export function showLetter(panel, holding, number_, backText, { choose, open, back }) {
    const letter = holding.letters[number_];
    const f = holding.facts[number_];
    const person = (key, name) => button(spokenName(name), () => choose({ persons: holding.ego?.key === key ? [] : [key] }, { alone: true }), { class: 'pick' });
    const row = holding.rows.find(r => r.letters.includes(number_));
    const near = row && neighbours(holding, row, number_);
    const url = safeUrl(letter.url);
    const step = (word, i) => make('p', {}, `${word} `, i === null ? t.letter.none : button(dateText(holding.letters[i].date), () => open(i), { class: 'link' }),
        i === null ? '' : ` ${t.letter.from} ${holding.facts[i].senders.map(key => surname(holding.nameOf(key))).join(', ')}`);
    const side = list => list.map(key => person(key, holding.nameOf(key))).flatMap((node, i) => (i ? [', ', node] : [node]));
    const recipients = f.parties.filter(key => !f.senders.includes(key));
    // That the whole date is unknown already stands below the heading
    const imprecise = f.period && t.letter.precision[letter.datePrecision];
    panel.setAttribute('aria-label', t.heading.letter(spokenName(letter.sender?.name || ''), spokenName(letter.recipient?.name || ''), dateText(letter.date)));
    panel.replaceChildren(make('div', { class: 'letter' }, [
        make('p', {}, button(`← ${backText}`, back, { class: 'link', id: 'letter-back' })),
        make('p', {}, `${t.letter.from} `, side(f.senders), make('br'), `${t.letter.to} `, side(recipients)),
        make('p', {}, f.place === NONE ? t.unknownPlace : button(letter.place_sent.name, () => choose({ places: [f.place] }, { alone: true }), { class: 'pick' }),
            f.language === NONE ? '' : `, ${languageName(letter.language.code, letter.language.label)}`),
        imprecise ? make('p', { class: 'soft' }, imprecise) : null,
        url ? make('a', { class: 'read', href: url, target: '_blank', rel: 'noopener' }, `${t.letter.read} ↗`) : null,
        near ? make('h2', {}, t.letter.position(number(near.position), number(near.of))) : null,
        near ? step(t.letter.before, near.before) : null,
        near ? step(t.letter.after, near.after) : null,
        f.topics.length ? make('h2', {}, t.letter.topics) : holding.topics.size ? make('p', { class: 'soft' }, t.letter.noTopics) : null,
        make('div', { class: 'picks' }, f.topics.map(key => button(holding.topics.get(key).name, () => choose({ topics: [key] }, { alone: true }), { class: 'pick' }))),
        f.mentioned.length ? make('h2', {}, t.letter.mentioned) : null,
        make('div', { class: 'picks' }, f.mentioned.map(key => button(holding.nameOf(key), () => choose({ mentioned: [key] }, { alone: true }), { class: 'pick' })))
    ]));
    panel.scrollTop = 0;
}
