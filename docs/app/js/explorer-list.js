// The chosen letters as lines, small below the map or filling the page as a table that can be sorted.
import { make } from './dom.js';
import { NONE } from './holding.js';
import { compare, language, t } from './language.js';
import { groupColour } from './explorer-model.js';
import { isNarrow } from './explorer-figure.js';
import { SORTS } from './explorer-state.js';
import { correspondents, goalNames, languageWord, letterDate, placeName } from './explorer-words.js';

const LINE = 28;
/** So many characters of the names fit in the small list. Beyond it first names are initials, or the recipient would be cut off. */
const FITS = 34, FITS_NARROW = 20;

/** All letters in the wanted order. What a letter lacks stands last in both directions, equal values by date. */
export function createOrder(m) {
    let known = '', order = m.order;
    /** The person a letter is about: the one beside the central or the only chosen person. */
    const personOf = about => i => {
        const { senders, parties } = m.holding.facts[i], own = about === null ? null : m.people[about].key;
        const key = [...senders, ...parties].find(party => party !== own) ?? senders[0];
        return key ? m.holding.nameOf(key) : '';
    };
    const values = {
        date: () => i => (m.year[i] || m.holding.facts[i].period ? m.rank[i] : null),
        person: personOf,
        place: () => i => m.places[m.placeOf[i]].name,
        language: () => i => { const key = m.holding.facts[i].language; return key === NONE ? '' : languageWord(m, key); }
    };
    return (sort, about) => {
        if (!sort) return m.order;
        const id = [sort, about, language].join();
        if (id === known) return order;
        known = id;
        const sign = sort.startsWith('-') ? -1 : 1, word = sort.replace(/^-/, ''), valueOf = values[word](about);
        const texts = m.order.map(valueOf);
        // Every different text is compared once, not every letter
        const rank = word === 'date' ? null : new Map([...new Set(texts)].filter(Boolean).sort(compare).map((text, at) => [text, at]));
        const keys = new Float64Array(m.n);
        m.order.forEach((i, at) => { const key = rank ? rank.get(texts[at]) : texts[at]; keys[i] = key === undefined || key === null ? Infinity : key * sign; });
        order = [...m.order].sort((a, b) => (keys[a] === keys[b] ? 0 : keys[a] - keys[b]) || m.rank[a] - m.rank[b]);
        return order;
    };
}

export function createList(page) {
    const { m, $ } = page, box = $('letters-scroll'), list = $('letters-list');
    const head = make('p', { id: 'letters-sort' });
    box.before(head);
    let lines = [], pointed = null;
    box.addEventListener('scroll', () => fill(), { passive: true });
    list.addEventListener('focusin', () => fill());

    function fill() {
        const isLarge = page.state.view === 'letters', beyond = list.contains(document.activeElement) ? 1 : 0;
        const from = Math.max(0, Math.floor(box.scrollTop / LINE) - beyond), to = Math.min(lines.length, Math.ceil((box.scrollTop + box.clientHeight) / LINE) + beyond);
        // For the keyboard there is one line beyond each edge. Lines stay while they are seen, or it would lose its place
        d3.select(list).selectAll('li').data(lines.slice(from, to).map((i, j) => ({ i, j: from + j })), d => d.i).join(enter => enter.append(({ i }) => {
            const all = correspondents(m, i, page.look), who = isLarge || all.length <= (isNarrow() ? FITS_NARROW : FITS) ? all : correspondents(m, i, page.look, true), place = placeName(m, i), key = m.holding.facts[i].language;
            // Date and place stand together before the names, like the head of a letter. Behind the names a place would read as
            // that of the recipient
            const date = letterDate(m.holding.letters[i], { short: true });
            const parts = isLarge ? [[date], [m.goalsOf[i].length ? `${place} → ${goalNames(m, i)}` : place], [who], [key === NONE ? t.explorer.noLanguage : languageWord(m, key)]] : [[`${date}, ${place}`], [who, all]];
            const link = page.linkTo(make('a', {}, parts.map(([text, title = text]) => make('span', { title }, text))), { ...page.state, letter: i });
            link.dataset.letter = i;
            link.style.setProperty('--c', groupColour(m, m.group[i]));
            return make('li', {}, link);
        })).order().style('top', d => `${d.j * LINE}px`).classed('on', d => d.i === pointed);
    }

    /** Each column is a link to its order, the present one says its direction and turns it. */
    function drawHead() {
        const { state } = page;
        if (state.view !== 'letters') return;
        const now = state.sort ?? 'date', word = now.replace(/^-/, '');
        head.replaceChildren(...SORTS.map(sort => {
            const isOn = sort === word, next = isOn && !now.startsWith('-') ? `-${sort}` : sort;
            const link = page.linkTo(make('a', { class: isOn ? 'n on' : 'n' }, `${t.explorer.sorts[sort]}${isOn ? (now.startsWith('-') ? ' ↓' : ' ↑') : ''}`), { ...state, sort: next === 'date' ? null : next });
            if (isOn) link.setAttribute('aria-current', 'true');
            return link;
        }));
    }

    return {
        /** `opened` is the letter that was open before, the list continues there. */
        draw(chosen, opened) {
            lines = chosen;
            drawHead();
            box.style.maxHeight = '';
            // The last line is a whole one
            box.style.maxHeight = `${Math.max(LINE, Math.floor(box.clientHeight / LINE) * LINE)}px`;
            list.style.height = `${lines.length * LINE}px`;
            const from = opened === null ? -1 : lines.indexOf(opened);
            box.scrollTop = from < 0 ? 0 : Math.max(0, (from - 2) * LINE);
            list.replaceChildren();
            fill();
            // The keyboard continues at the letter that was closed
            if (from >= 0) list.querySelector(`[data-letter="${opened}"]`)?.focus({ preventScroll: true });
        },
        /** The letter under the pointer in the figure is shown in the list. */
        point(i) {
            if (pointed === i) return;
            pointed = i;
            const at = i === null ? -1 : lines.indexOf(i);
            if (at >= 0) box.scrollTop = Math.max(0, at * LINE - Math.floor(box.clientHeight / LINE / 2) * LINE);
            fill();
        }
    };
}
