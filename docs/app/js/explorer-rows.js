// One row for every person on the axis of the large figure, or in an enlarged part for every topic, language or place.
import { button, make } from './dom.js';
import { NONE, surname } from './holding.js';
import { number, t } from './language.js';
import { BETWEEN, DIM, FROM, OPEN, TO } from './explorer-model.js';
import { atPlace, hasPart, isChosen, without } from './explorer-state.js';
import { DIVIDER, countYears, drawBars, grid, prepare, rowScale } from './explorer-draw.js';
import { chosenYears, geometry, gutter, isNarrow } from './explorer-figure.js';
import { languageWord, lettersWord, topicWord } from './explorer-words.js';

const SIDE = 21; // room for the number above and below the line
const AIR = 9;
const STEADY = 20;
const LAST = { font: '600 18px Inter', line: 22, most: 3 };
const FIRST = { font: '14px Inter', line: 18, most: 2 };
const PARTS = { persons: 'person', topics: 'topic', languages: 'language', places: 'place' };

export function createRows(page) {
    const { m, $ } = page;
    const measure = document.createElement('canvas').getContext('2d');
    const lines = new Map(), wholes = new Map(), entries = new Map();
    let rows = [], scale = 1, shownView = null;

    function wrap(text, { font, most }, width) {
        measure.font = font;
        const fits = words => measure.measureText(words).width <= width;
        const cut = word => { let end = word.length; while (end > 1 && !fits(`${word.slice(0, end)}…`)) end--; return `${word.slice(0, end)}…`; };
        const result = [''];
        for (const word of text.split(/\s+/)) {
            const next = result.at(-1) ? `${result.at(-1)} ${word}` : word;
            if (fits(next)) result[result.length - 1] = next;
            else if (result.at(-1)) result.push(word); else result[result.length - 1] = word;
        }
        const kept = result.slice(0, most).map(line => (fits(line) ? line : cut(line)));
        if (result.length > most && !kept.at(-1).endsWith('…')) kept[most - 1] = fits(`${kept[most - 1]} …`) ? `${kept[most - 1]} …` : cut(kept[most - 1]);
        return kept;
    }
    /** The lines of a name. Names in the archives can be as long as a paragraph, the whole name is in the title. */
    function linesOf(row) {
        const id = `${row.id} ${gutter(Boolean(page.state.view))}`;
        if (!lines.has(id)) {
            const width = gutter(Boolean(page.state.view)) - 8;
            const comma = row.isPerson ? row.name.indexOf(', ') : -1;
            const last = wrap(comma < 0 ? row.name : row.name.slice(0, comma), LAST, width);
            const first = comma < 0 ? [] : wrap(row.name.slice(comma + 2), FIRST, width);
            const widest = Math.max(...[[last, LAST], [first, FIRST]].flatMap(([list, { font }]) => { measure.font = font; return list.map(line => measure.measureText(line).width); }), 0);
            lines.set(id, { last, first, widest, height: last.length * LAST.line + first.length * FIRST.line });
        }
        return lines.get(id);
    }

    const kindOf = view => (!view || view === 'map' ? 'persons' : view);
    const lists = {
        persons: () => m.others.map(p => ({ key: p, name: m.people[p].name, letters: m.people[p].letters, patch: { person: p }, isPerson: true })),
        topics: () => m.topics.map(topic => ({ key: topic.key, name: topicWord(m.holding, topic.key), letters: topic.letters, patch: { topic: topic.key } })),
        places: () => m.places.filter(place => place.letters.length).map(place => ({ key: place.key, name: place.name || t.explorer.noPlace, letters: place.letters, patch: atPlace(place.key) })),
        languages: () => {
            const lacking = m.holding.facts.flatMap((f, i) => (f.language === NONE ? [i] : []));
            return [...m.languages, ...(lacking.length ? [{ key: NONE, letters: lacking }] : [])]
                .map(entry => ({ key: entry.key, name: languageWord(m, entry.key), letters: entry.letters, patch: { language: entry.key } }));
        }
    };
    const itemsOf = kind => {
        if (!entries.has(kind)) entries.set(kind, lists[kind]().map(item => ({ ...item, id: `${kind} ${item.key}` })));
        return entries.get(kind);
    };
    function chosenKey(kind) {
        const { state } = page;
        if (kind === 'persons') return state.person === m.ego ? null : state.person;
        if (kind === 'places') return state.places.length === 1 && state.around === null && m.placeAt.has(state.places[0]) ? state.places[0] : state.places[0] === NONE ? NONE : null;
        return kind === 'topics' ? state.topic : state.language;
    }
    /** Without a central person a row shows what its person wrote above the line and received below it. */
    function lookOf(row) {
        if (m.ego !== null) return page.look;
        if (!row.isPerson) return { side: null, one: 'all' };
        row.look ??= { side: ownSides(row), one: null };
        return row.look;
    }
    function ownSides(row) {
        const { key } = m.people[row.key], side = {};
        for (const i of row.letters) side[i] = m.holding.facts[i].senders.includes(key) ? FROM : TO;
        return side;
    }
    const counted = (row, test = null) => { const { side, one } = lookOf(row); return countYears(m, row.letters, { side, one, test }); };
    const wholeOf = row => { if (!wholes.has(row.id)) wholes.set(row.id, counted(row)); return wholes.get(row.id); };
    const isLow = row => Boolean(lookOf(row).one);

    function layout() {
        const { state, fail } = page, kind = kindOf(state.view), part = PARTS[kind], bit = DIM[part], chosen = chosenKey(kind);
        const more = $('more-persons');
        // Measured with the link in its place, so the rows do not depend on what was open before
        more.hidden = Boolean(state.view);
        const H = $('persons-scroll').clientHeight;
        if (!H) { rows = []; return; }
        // The name of the rows keeps a topic called French apart from the language
        $('rows-label').textContent = state.view ? t.explorer[kind] : '';
        const list = [];
        for (const item of itemsOf(kind)) {
            let hits = 0;
            for (const i of item.letters) if (!(fail[i] & ~bit)) hits++;
            if (hits) list.push({ item, hits });
        }
        list.sort((a, b) => b.hits - a.hits || b.item.letters.length - a.item.letters.length);
        // A row keeps its years outside chosen years or a direction as pale bars, every other choice leaves them out
        const plain = !isChosen({ ...state, ...without(part), ...without('time'), ...without('direction') });
        const measured = list.map(({ item, hits }) => ({ item, hits, counts: plain ? wholeOf(item) : counted(item, i => !(fail[i] & ~bit & ~DIM.time & ~DIM.direction)), height: linesOf(item).height, low: isLow(item) }));
        const up = (row, k) => Math.max(SIDE, row.counts.maxUp * k), down = (row, k) => (row.low ? 4 : Math.max(SIDE, row.counts.maxDown * k));
        const size = (row, k) => Math.ceil(Math.max(row.height, up(row, k) + down(row, k)) + AIR);
        const total = (count, k) => { let sum = 0; for (let i = 0; i < count; i++) sum += size(measured[i], k); return sum; };
        // The persons take the scale of the large figure, only where that would leave too few rows do they get
        // their own. Topics, languages and places spread over many persons and always have their own.
        const least = Math.min(measured.length, state.view ? 6 : state.person !== null ? 3 : 4);
        let k = kind !== 'persons' || !page.figureScale ? STEADY : state.person !== null ? 1.2 : page.figureScale;
        if (total(least, k) > H) {
            let low = 0, high = k;
            for (let step = 0; step < 24; step++) { const middle = (low + high) / 2; if (total(least, middle) <= H) low = middle; else high = middle; }
            k = low;
        }
        let count = least;
        while (count < measured.length && total(count + 1, k) <= H) count++;
        const spare = Math.max(0, Math.floor((H - total(count, k)) / count));
        scale = k;
        let y = 0;
        rows = measured.map((row, i) => {
            const h = size(row, k) + (i < count ? Math.min(spare, 22) : 0), inner = up(row, k) + down(row, k);
            const placed = { ...row.item, item: row.item, hits: row.hits, counts: row.counts, low: row.low, number: i, y, h, base: row.low ? h - 6 : (h - inner) / 2 + up(row, k) };
            y += h;
            return placed;
        });
        $('names').style.height = `${y}px`;
        const at = rows.find(row => row.key === chosen);
        // A row chosen in an enlarged part stays where it was clicked
        if (!state.view || shownView !== state.view) $('persons-scroll').scrollTop = at && at.y + at.h > H ? at.y - H / 3 : 0;
        if (shownView !== state.view) $('names').replaceChildren();
        shownView = state.view;
        const hidden = rows.length - count;
        more.hidden = Boolean(state.view) || hidden <= 0;
        more.textContent = t.explorer.morePersons(hidden, number(hidden));
        page.linkTo(more, { ...state, view: 'persons' });
    }

    function draw() {
        const { state, fail } = page, chosen = chosenKey(kindOf(state.view));
        const box = $('persons-scroll'), H = box.clientHeight, W = box.clientWidth, top = box.scrollTop;
        if (!H) return;
        const g = prepare($('rows'), W, H);
        // One row beyond each edge is kept, so the tab key reaches it and scrolls on
        const seen = rows.filter(row => row.y + row.h > top - 40 && row.y < top + H + 40);
        if (m.span) {
            const geo = { ...geometry(W + (isNarrow() ? 16 : 0), page.domain, Boolean(state.view)), undatedX: null };
            const years = chosenYears(state);
            let scaled = false;
            if (years) { g.fillStyle = 'rgb(217 229 234 / .55)'; g.fillRect(geo.x(years[0]), 0, (years[1] - years[0] + 1) * geo.w, H); }
            grid(g, geo, 0, H);
            const cut = hasPart(state, 'time') || state.direction !== null || chosen !== null;
            for (const row of seen) {
                const base = row.y - top + row.base;
                // One row names the scale of all, the first where the number does not run into a name
                const room = linesOf(row).widest < geo.x0 - 44;
                scaled ||= row.y + row.h > top + 1 && rowScale(g, geo, base, scale, row.counts.maxUp, row.counts.maxDown, room ? null : nameSpan(row, top));
                g.fillStyle = DIVIDER; g.fillRect(geo.x0, base - 0.5, geo.right - geo.x0, 1);
                if (cut) drawBars(g, m, row.counts, geo, base, scale, true);
                drawBars(g, m, cut ? counted(row.item, i => !fail[i] && (chosen === null || row.key === chosen)) : row.counts, geo, base, scale);
            }
        }
        d3.select($('names')).selectAll('div').data(seen, row => row.id).join(enter => enter.append(nameOf)).order()
            .style('top', row => `${row.y}px`).style('height', row => `${row.h}px`)
            // On the overview the tab key goes on to the next part, all further rows are in the enlarged one
            .property('inert', row => !state.view && (row.y + row.h < top + 20 || row.y > top + H - 20))
            .classed('on', row => row.key === chosen).classed('off', row => chosen !== null && row.key !== chosen)
            .each(function (row) { settle(this, row, chosen); });
    }
    function nameOf(row) {
        const { last, first } = linesOf(row);
        return make('div', {}, button(make('span', {}, last.map(line => make('b', {}, line)), first.join('\n')), () => page.choose(row.patch), { title: row.name }));
    }
    const nameTop = row => { const { height } = linesOf(row); return row.low ? row.h - height - 3 : (row.h - height) / 2; };
    const nameSpan = (row, top) => [row.y - top + nameTop(row) - 8, row.y - top + nameTop(row) + linesOf(row).height + 8];
    function settle(node, row, chosen) {
        const name = node.firstChild;
        name.setAttribute('aria-label', `${row.name}, ${lettersWord(row.hits)}`);
        name.setAttribute('aria-pressed', String(row.key === chosen));
        name.firstChild.style.top = `${nameTop(row)}px`;
        if (node.version === page.version) return;
        node.version = page.version;
        for (const old of node.querySelectorAll('a, .zero')) old.remove();
        // With one row chosen the large figure has both numbers
        if (chosen !== null && m.span) return;
        for (const part of numbersOf(row)) node.append(part);
    }

    /** Above and below the line stand the same sides as in the large figure, a side without letters says so. */
    function numbersOf(row) {
        const { fail, state } = page, { side, one } = lookOf(row), words = t.explorer;
        const place = (node, below) => { node.style.top = `${row.base + (below ? 3 : -21)}px`; return node; };
        if (!side) return [place(page.lettersLink(number(row.hits), row.patch), false)];
        const counts = [0, 0, 0, 0];
        for (const i of row.letters) if (!fail[i]) counts[side[i]]++;
        // Letters to others than the central person belong to no side and are named where one is empty
        const kind = counts[BETWEEN] ? BETWEEN : OPEN, others = state.direction === null && counts[kind];
        const aside = () => page.lettersLink(`${number(others)} ${kind === BETWEEN ? words.between : words.oneSided}`, { ...row.patch, direction: kind });
        if (others && !counts[FROM] && !counts[TO]) return [place(aside(), false)];
        const about = m.ego === null ? row.name : surname(m.people[m.ego].name);
        return (one ? [one === 'to' ? TO : FROM] : [FROM, TO]).map(direction => {
            const count = counts[direction];
            // Without a central person the first row says what the two numbers mean
            const word = m.ego === null && row.number === 0 && count ? (direction ? words.received : words.wrote)(number(count)) : number(count);
            const node = count ? page.lettersLink(word, { ...row.patch, direction }) : others ? aside() : make('span', { class: 'zero' }, isNarrow() ? words.no : words.none);
            if (count) node.setAttribute('aria-label', `${lettersWord(count)} ${(direction ? words.to : words.from)(about)}${m.ego === null ? '' : `, ${row.name}`}`);
            return place(node, direction === TO && !one);
        });
    }

    return {
        layout, draw,
        /** Names are measured anew when their room changes or, for languages and missing values, their words. */
        forget() { lines.clear(); entries.clear(); wholes.clear(); $('names').replaceChildren(); }
    };
}
