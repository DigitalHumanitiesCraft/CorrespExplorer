// One row for every person or topic on the axis of the large figure, or in an enlarged part for every topic,
// language or place. All rows of a block stand below one line that says how many there are.
import { button, make } from './dom.js';
import { NONE, surname } from './holding.js';
import { number, percent, t } from './language.js';
import { DIM, FROM, REST_COLOUR, TO, UNKNOWN_GROUP, isOutside, partnersOf, withoutRecord } from './explorer-model.js';
import { after, atPlace, hasPart, hasShare, isChosen, taking, without } from './explorer-state.js';
import { FONT, countYears, drawBars, grid, mainGroups, prepare, rowScale } from './explorer-draw.js';
import { chosenYears, geometry, gutter, isNarrow } from './explorer-figure.js';
import { directionWord, languageWord, lettersWord, topicWord } from './explorer-words.js';

const LEAST_HEIGHT = 27, MOST_SPARE = 14, AIR = 8, AIR_EVEN = 5, EVEN_HEIGHT = 27;
/** On a phone the name stands in a line above the figure, beside it there would be room for half of it. */
const NAME_LINE = 18;
const lineAbove = () => (isNarrow() ? NAME_LINE : 0), leastHeight = () => (isNarrow() ? NAME_LINE + 22 : LEAST_HEIGHT);
const STEADY = 20;
const BESIDE_LIST = 4, BESIDE_CHOSEN = 2;
/** Room for the plus before a name. */
const PLUS = 20;
/** Room for the word above a single column, which has no other beside it. */
const ALONE = 130;
const PARTS = { persons: 'person', topics: 'topic', languages: 'language', places: 'place' };
const KEYS = { persons: 'persons', topics: 'topics', languages: 'languages', places: 'places' };

/**
 * `kindOf(view)` names what the rows stand for or null where the block is not shown, `rowsOf()` how many rows a
 * block without scrolling has.
 */
export function createRows(page, section, { kindOf, rowsOf = null }) {
    const { m } = page;
    const pen = document.createElement('canvas').getContext('2d');
    const widths = new Map(), wholes = new Map(), entries = new Map();
    const head = make('p', { class: 'rows-head' });
    const canvas = make('canvas', { class: 'rows', 'aria-hidden': 'true' }), names = make('div', { class: 'names' });
    const box = make('div', { class: 'rows-scroll' }, canvas, names);
    section.replaceChildren(head, box);
    section.style.setProperty('--others', REST_COLOUR);
    box.addEventListener('scroll', () => draw(), { passive: true });
    names.addEventListener('focusin', () => { if (!isOverview()) draw(); });
    let rows = [], scale = 1, shownKind = null, shownChosen = '', version = -1;

    const widthOf = text => { if (!widths.has(text)) { pen.font = FONT; widths.set(text, pen.measureText(text).width); } return widths.get(text); };
    /** A name in one line with what has to stand behind it. The whole name is in the title. */
    function fitted(name, room, tail = '') {
        if (widthOf(name + tail) <= room) return name + tail;
        let from = 0, to = name.length;
        while (from < to) { const middle = (from + to + 1) >> 1; if (widthOf(`${name.slice(0, middle).trimEnd()}…${tail}`) <= room) from = middle; else to = middle - 1; }
        return `${name.slice(0, from).trimEnd()}…${tail}`;
    }

    const lists = {
        persons: () => m.others.map(p => ({ key: p, value: p, name: m.people[p].name, letters: m.people[p].letters })),
        topics: () => m.topics.map(topic => ({ key: topic.key, value: topic.key, name: topicWord(m.holding, topic.key), letters: topic.letters })),
        places: () => m.places.filter(place => place.letters.length).map(place => ({ key: place.key, value: place.key, name: place.name || t.explorer.noPlace, letters: place.letters })),
        languages: () => {
            const lacking = m.holding.facts.flatMap((f, i) => (f.language === NONE ? [i] : []));
            return [...m.languages, ...(lacking.length ? [{ key: NONE, letters: lacking }] : [])]
                .map(entry => ({ key: entry.key, value: entry.key, name: languageWord(m, entry.key), letters: entry.letters }));
        }
    };
    const patchOf = (kind, value) => (kind === 'places' ? atPlace(value) : { [KEYS[kind]]: [value] });
    /** Without a central person the rows beside a chosen one are the people they exchanged letters with, and a click
        opens the letters between both. */
    const around = () => (m.ego === null && page.state.persons.length === 1 ? page.state.persons[0] : null);
    const mates = new Map();
    function matesOf(person) {
        if (!mates.has(person)) mates.set(person, [...partnersOf(m, person)].map(([p, letters]) => ({ key: p, value: p, name: m.people[p].name, letters, id: `partner ${person} ${p}`, isPerson: true, isMate: true, about: person, patch: { partner: p } })));
        // The person above them leads back to all their letters
        return [{ ...allOf('persons').find(item => item.value === person), patch: { persons: [person], partner: null } }, ...mates.get(person)];
    }
    const itemsOf = kind => (kind === 'persons' && around() !== null ? matesOf(around()) : allOf(kind));
    const allOf = kind => {
        if (!entries.has(kind)) entries.set(kind, lists[kind]().map(item => ({ ...item, id: `${kind} ${item.key}`, isPerson: kind === 'persons', patch: patchOf(kind, item.value) })));
        return entries.get(kind);
    };
    const isOverview = () => !page.state.view;
    /** In the overview topics have their number behind the name, because the two sides belong to the persons. Beside
        a list of letters persons have one number too, their sides stand in the enlarged part. */
    const isBrief = () => isOverview() && (shownKind === 'topics' || page.listing);
    /** In the enlarged persons a chosen topic has its share in the letters of everybody, in numbers and by year. */
    const isShare = kind => kind === 'persons' && !isOverview() && hasShare(page.state);
    /** The letters of a row inside all other choices: all, on the topic and without any. Only letters with topics can have a share. */
    function shareOf(row) {
        let all = 0, on = 0, bare = 0;
        const rest = ~DIM.topic & ~DIM.person;
        for (const i of row.letters) if (!(page.fail[i] & rest)) {
            all++;
            if (!(page.fail[i] & DIM.topic)) on++;
            if (!m.holding.facts[i].topics.length) bare++;
        }
        return { all, on, bare, share: on / (all - bare || 1) };
    }
    /** So many persons stand beside a list of letters: the chosen ones and a few others. */
    const mostRows = chosen => (isOverview() && page.listing && !rowsOf ? (chosen ? Math.max(chosen + BESIDE_CHOSEN, around() === null ? 0 : BESIDE_LIST) : BESIDE_LIST) : Infinity);

    /** The rows of the overview keep two colours each. Among chosen letters a colour left out could be that of most of them. */
    const isCalm = () => isOverview() && !isChosen(page.state) && !m.plain;
    const mainOf = item => (item.kept ??= mainGroups(m, item.letters));

    /** Without a central person a row shows what its person wrote above the line and received below it. A partner is
        seen from the chosen person, so the letters lie on the same side as in the figure of the years. */
    function lookOf(row) {
        if (m.ego !== null) return page.look;
        if (!row.isPerson) return { side: null, one: 'all' };
        row.look ??= { side: ownSides(row), one: null };
        return row.look;
    }
    function ownSides(row) {
        const { key } = m.people[row.about ?? row.key], side = {};
        for (const i of row.letters) side[i] = m.holding.facts[i].senders.includes(key) ? FROM : TO;
        return side;
    }
    const counted = (row, test = null) => { const { side, one } = lookOf(row); return countYears(m, row.letters, { side, one, test }); };
    const wholeOf = row => { if (!wholes.has(row.id)) wholes.set(row.id, counted(row)); return wholes.get(row.id); };

    /** What the numbers of a row say together: with two sides the letters of both, not those to other people. */
    function sumOf({ item, hits }, bit) {
        const { side, one } = lookOf(item);
        if (isBrief() || !side) return hits;
        let sum = 0;
        for (const i of item.letters) if (!(page.fail[i] & ~bit) && side[i] <= TO && (!one || side[i] === (one === 'to' ? TO : FROM))) sum++;
        return sum;
    }

    function layout() {
        const { state, fail } = page, kind = kindOf(state.view), above = lineAbove(), lowest = leastHeight();
        if (!kind) { rows = []; shownKind = null; return; }
        const part = PARTS[kind], bit = DIM[part], chosen = new Set(kind === 'persons' && state.partner !== null ? [...state.persons, state.partner] : state[KEYS[kind]]), before = shownKind;
        box.hidden = kind === 'topics' && !m.topics.length;
        if (box.hidden) {
            head.replaceChildren();
            section.style.height = '';
            rows = []; shownKind = null;
            return;
        }
        shownKind = kind;
        const list = [];
        // Letters of persons without a record can have further writers and recipients, who are no answer here
        const bare = kind === 'persons' && state.lack === 'record' && withoutRecord(m);
        for (const item of itemsOf(kind)) {
            if (bare && !chosen.has(item.value) && !bare.has(m.people[item.value].key)) continue;
            let hits = 0;
            for (const i of item.letters) if (!(fail[i] & ~bit)) hits++;
            // A chosen value stays in sight where the rest of the choice leaves it no letter
            if (hits || chosen.has(item.value)) list.push({ item, hits });
        }
        // Chosen rows stand first, so all of them are seen, the others by the numbers that stand in the row
        for (const row of list) { row.sum = isShare(kind) ? row.hits : sumOf(row, bit); row.share = state.byShare && isShare(kind) ? shareOf(row.item).share : 0; }
        list.sort((a, b) => chosen.has(b.item.value) - chosen.has(a.item.value) || b.share - a.share || b.sum - a.sum || b.hits - a.hits || b.item.letters.length - a.item.letters.length);
        drawHead(kind, list.filter(({ item, hits }) => hits && item.value !== NONE && (kind !== 'persons' || around() === null || item.isMate)).length);
        if (rowsOf) section.style.height = `${head.offsetHeight + rowsOf(list.length) * (lowest + 2) + 14}px`;
        else section.style.height = '';
        box.style.maxHeight = '';
        const H = box.clientHeight;
        if (!H) { rows = []; return; }
        // A row keeps its years outside chosen years or a direction as pale bars, every other choice leaves them out
        const plain = !isChosen({ ...state, ...without(part), ...without('time'), ...(isOutside(state.direction) ? {} : without('direction')) });
        const measured = list.map(({ item, hits }) => ({ item, hits, counts: plain ? wholeOf(item) : counted(item, i => !(fail[i] & ~bit & ~page.pale & (isShare(kind) ? ~DIM.topic : ~0))), low: Boolean(lookOf(item).one) }));
        const up = (row, k) => row.counts.maxUp * k, down = (row, k) => (row.low ? 0 : row.counts.maxDown * k);
        const size = (row, k) => Math.max(lowest, above + Math.ceil(up(row, k) + down(row, k)) + AIR);
        const total = (count, k) => { let sum = 0; for (let i = 0; i < count; i++) sum += size(measured[i], k); return sum; };
        // The persons take the scale of the large figure, only where that would leave too few rows do they get
        // their own. Topics, languages and places spread over many persons and always have their own.
        const most = Math.min(measured.length, mostRows(chosen.size)), least = Math.min(most, rowsOf?.(list.length) ?? 8, Math.floor(H / (isOverview() && !rowsOf ? Math.max(lowest, EVEN_HEIGHT) : lowest)));
        let k = kind !== 'persons' || !page.figureScale ? STEADY : page.figureScale;
        if (total(least, k) > H) {
            let low = 0, high = k;
            for (let step = 0; step < 24; step++) { const middle = (low + high) / 2; if (total(least, middle) <= H) low = middle; else high = middle; }
            k = low;
        }
        let count = least;
        while (count < measured.length && total(count + 1, k) <= H) count++;
        // Beside each other on the overview the rows have one height, which reads as calmly as a table
        const even = isOverview() && !isNarrow(), tallest = rowsShown => d3.max(measured.slice(0, rowsShown), row => row.counts.maxUp + (row.low ? 0 : row.counts.maxDown)) || 1;
        let height = 0, largest = k;
        if (even) {
            const full = kind !== 'persons' || !page.figureScale ? STEADY : page.figureScale, needed = rowsShown => Math.max(rowsOf ? lowest : EVEN_HEIGHT, tallest(rowsShown) * full + AIR_EVEN);
            count = least;
            while (count < most && needed(count + 1) * (count + 1) <= H) count++;
            height = Math.floor(Math.min(H / count, needed(count) + MOST_SPARE));
            k = Math.min(full, (height - AIR_EVEN) / tallest(count));
            largest = full;
            // No row is cut below the last one that belongs beside a list
            if (page.listing && !rowsOf) box.style.maxHeight = `${count * height}px`;
        }
        // On one scale all rows after the first would be flat. The busiest year of a row grows with its root, within the
        // row all years keep one scale, and no letter becomes larger than in the figure above
        const peak = row => row.counts.maxUp + (row.low ? 0 : row.counts.maxDown) || 1, own = row => (even ? Math.min(largest, k * Math.sqrt(tallest(count) / Math.min(peak(row), tallest(count)))) : k);
        const spare = Math.max(0, Math.floor((H - total(count, k)) / count));
        // A line of the scale stands only where it holds for all rows
        scale = even && k < largest ? null : k;
        let y = 0;
        rows = measured.map((row, i) => {
            const h = height || size(row, k) + (i < count ? Math.min(spare, MOST_SPARE) : 0), scaled = own(row), inner = up(row, scaled) + down(row, scaled);
            const placed = { ...row.item, scale: scaled, item: row.item, hits: row.hits, counts: row.counts, low: row.low, y, h, base: row.low ? h - 5 : above + (h - above - inner) / 2 + up(row, scaled), isOn: chosen.has(row.item.value), isLit: chosen.has(row.item.value) || Boolean(row.item.isMate && state.partner === null) };
            y += h;
            return placed;
        });
        names.style.height = `${y}px`;
        // In a row the grey also holds values that have a colour above, so it is named once more, above the persons
        const isLeftOut = ({ item }) => item.letters.some(i => m.group[i] !== UNKNOWN_GROUP && !mainOf(item).includes(m.group[i]));
        if (kind === 'persons' && isCalm() && rows.slice(0, count).some(isLeftOut)) head.append(make('span', { class: 'others' }, t.explorer.others[m.byPlace ? 'places' : 'languages']));
        // On a phone the rows end with a whole one, the word above them leads to all
        if (isOverview() && isNarrow() && !rowsOf && rows[count]) section.style.height = `${section.clientHeight - box.clientHeight + rows[count].y}px`;
        // While further rows are added in an enlarged part it stays where the last one was clicked
        if (isOverview() || before !== kind || (String([...chosen]) !== shownChosen && chosen.size < 2)) box.scrollTop = 0;
        shownChosen = String([...chosen]);
        if (before !== kind) names.replaceChildren();
    }

    /** How many there are, which leads to all of them, and what the two numbers of a row mean. */
    function drawHead(kind, count) {
        const words = t.explorer, text = (kind === 'persons' && around() !== null ? words.partners : words.parts[kind])(count, number(count));
        const name = isOverview() ? page.growLink(kind, text, words.enlargePart(text)) : make('strong', {}, text);
        const chosen = hasPart(page.state, PARTS[kind]);
        // Without any letter there is nothing to enlarge
        if (!count) return head.replaceChildren(...(kind === 'persons' ? asides(kind) : []));
        if (isShare(kind)) return head.replaceChildren(name, ...shareHead());
        head.replaceChildren(name, ...asides(kind), ...(isBrief() || (chosen && around() === null && page.state[KEYS[kind]].length < 2) ? [] : columnsOf(kind).map(([, word], i, all) => {
            // A name too long for one of the columns stands at the large numbers above, in the same order
            const isLong = all.some(([, other]) => widthOf(other) >= (all.length > 1 ? columnWidth() - 8 : ALONE));
            const node = make('span', { class: 'side-word', title: word }, isLong ? word.split(' ')[0] : word);
            node.style.right = `${(all.length - 1 - i) * columnWidth()}px`;
            return node;
        })));
    }
    /** The two words the persons can be ordered by lead to that order. */
    function shareHead() {
        const words = t.explorer, { byShare } = page.state;
        const orderLink = (word, isOn, label) => (isOn ? make('span', { class: 'side-word on' }, `${word} ↓`) : page.linkTo(make('a', { class: 'side-word n', title: label, 'aria-label': label }, word), { ...page.state, byShare: !byShare }));
        const nodes = { on: orderLink(words.onTopic, !byShare, words.byNumber), share: orderLink(words.share, byShare, words.byShare), bare: make('span', { class: 'side-word' }, words.noTopic), all: make('span', { class: 'side-word' }, words.every) };
        return shareColumns().map(([key, right]) => { nodes[key].style.right = `${right}px`; return nodes[key]; });
    }
    /** The columns of the share with their distance from the right. A phone has room for the two the persons are ordered by. */
    const shareColumns = () => (isNarrow() ? [['on', 68], ['share', 0]] : [['on', 212], ['share', 144], ['bare', 44], ['all', 0]]);
    function sharesOf(row) {
        const { on, share, bare, all } = shareOf(row), words = t.explorer, { state } = page;
        const link = (count, patch, word) => (count ? page.linkTo(make('a', { class: 'n', 'aria-label': `${row.name}, ${word} ${number(count)}` }, number(count)), { ...state, ...row.patch, ...patch, byShare: false, view: null }) : make('span', { class: 'zero', title: words.none }, words.no));
        const nodes = {
            on: link(on, {}, words.onTopic), bare: link(bare, { topics: [NONE] }, words.noTopic), all: link(all, { topics: [] }, words.every),
            share: make('span', { class: 'share', title: words.shareOf(number(on), number(all - bare)) }, all > bare ? percent(share) : '')
        };
        return shareColumns().map(([key, right]) => { nodes[key].style.right = `${right}px`; return nodes[key]; });
    }
    /** Letters without a topic, and those that mention the only chosen person. */
    function asides(kind) {
        const { state, fail } = page, words = t.explorer;
        if (kind === 'topics') {
            // Beside a chosen topic it would count letters outside the choice
            if (state.topics.length || page.isWhole()) return [];
            let lacking = 0;
            m.holding.facts.forEach(({ topics }, i) => { if (!topics.length && !(fail[i] & ~DIM.topic)) lacking++; });
            return lacking ? [page.lettersLink(`${words.noTopic} ${number(lacking)}`, { topics: [NONE] }, { class: 'aside' })] : [];
        }
        if (kind !== 'persons' || state.persons.length !== 1) return [];
        const { key, name } = m.people[state.persons[0]], patch = { persons: [], mention: key }, count = page.count(after(m, state, patch));
        return count ? [page.lettersLink(words.mentionedIn(surname(name), count, number(count)), patch, { class: 'aside mentions' })] : [];
    }
    const columnWidth = () => (isNarrow() ? 68 : page.state.view ? 124 : 72);
    /** The upper side of a row comes first. A person receives what the central person wrote. */
    function columnsOf(kind) {
        const { one, side, own } = page.look, words = t.explorer, isPerson = kind === 'persons';
        // Letters between other people have no direction
        if (own && !side) return [];
        if (around() !== null && isPerson) return [FROM, TO].map(direction => [direction, directionWord(m, around(), direction)]);
        if (m.ego === null) return isPerson ? [[FROM, words.rowWrote], [TO, words.rowReceived]] : [];
        // Beside a name "from" would be read as from this person. A single column has room for the name of the central one
        const both = isPerson && !one ? [[FROM, words.rowReceived], [TO, words.rowWrote]] : [FROM, TO].map(direction => [direction, directionWord(m, m.ego, direction)]);
        return one ? both.filter(([direction]) => direction === (one === 'to' ? TO : FROM)) : both;
    }

    function draw() {
        if (!shownKind || (!rows.length && !names.childElementCount)) return;
        const { state, fail } = page, isCut = hasPart(state, PARTS[shownKind]);
        const H = box.clientHeight, W = box.clientWidth, top = box.scrollTop;
        if (!H) return;
        const g = prepare(canvas, W, H), held = page.version !== version ? [...names.children].findIndex(row => row.contains(document.activeElement)) : -1;
        version = page.version;
        // For the keyboard an enlarged part has one row beyond each edge, so the tab key reaches it and scrolls on
        const beyond = isOverview() ? -8 : names.contains(document.activeElement) ? 30 : 0, seen = rows.filter(row => row.y + row.h > top - beyond && row.y < top + H + beyond);
        if (m.span) {
            const geo = geometry(W + (isNarrow() ? 16 : 0), page.domain, Boolean(state.view));
            const years = chosenYears(state);
            let scaled = false;
            if (years) { g.fillStyle = 'rgb(217 229 234 / .55)'; g.fillRect(geo.x(years[0]), 0, (years[1] - years[0] + 1) * geo.w, H); }
            if (!isNarrow()) grid(g, geo, 0, H);
            const cut = hasPart(state, 'time') || (page.pale & DIM.direction && state.direction !== null) || isCut || isShare(shownKind);
            for (const row of seen) {
                const base = row.y - top + row.base;
                if (isNarrow()) grid(g, geo, row.y - top + NAME_LINE + 2, row.y - top + row.h);
                // One row names the scale of all, the first where the number does not run into a name
                const taken = widthOf(row.name) * (row.isOn ? 1.06 : 1) + (isCut ? PLUS : 0) < geo.x0 - 40 ? null : [row.y - top, row.y - top + row.h];
                scaled ||= scale !== null && !isBrief() && !isNarrow() && row.y + row.h > top + 1 && rowScale(g, geo, base, scale, row.counts.maxUp, row.counts.maxDown, taken);
                g.fillStyle = '#c3ced5'; g.fillRect(geo.x0, base - 0.5, geo.x1 - geo.x0, 1);
                if (cut) drawBars(g, m, row.counts, geo, base, row.scale, { pale: true });
                drawBars(g, m, cut ? counted(row.item, i => !fail[i] && (!isCut || row.isLit)) : row.counts, geo, base, row.scale, { kept: isCalm() ? mainOf(row.item) : null });
            }
        }
        d3.select(names).selectAll('div').data(seen, row => row.id).join(enter => enter.append(row => make('div', {}, button('', event => page.choose(d3.select(event.currentTarget.parentNode).datum().patch), { class: 'name', title: row.name })))).order()
            .style('top', row => `${row.y}px`).style('height', row => `${row.h}px`)
            // On the overview the tab key goes on to the next part, all further rows are in the enlarged one
            .property('inert', row => isOverview() && (row.y + row.h < top + 15 || row.y > top + H - 15))
            .classed('on', row => row.isOn).classed('off', row => isCut && !row.isLit)
            .each(function (row) { settle(this, row, isCut); });
        // A plus is gone once it was used, the keyboard goes on at the row in its place
        if (held >= 0 && !names.contains(document.activeElement)) names.children[Math.min(held, names.childElementCount - 1)]?.querySelector('.name').focus({ preventScroll: true });
    }
    function settle(node, row, isCut) {
        if (node.version === page.version) return;
        node.version = page.version;
        for (const old of node.querySelectorAll('a, .zero, .share, .plus')) old.remove();
        const name = node.firstChild, further = isCut && !row.isOn, room = (isNarrow() ? box.clientWidth - 134 : gutter(Boolean(page.state.view)) - 12) - (isCut ? PLUS : 0);
        name.textContent = fitted(row.name, room, isBrief() && !(row.isOn && page.chosen.length === row.hits) ? ` ${number(row.hits)}` : '');
        name.style.paddingLeft = isCut ? `${PLUS}px` : '';
        name.setAttribute('aria-label', `${row.name}, ${lettersWord(row.hits)}`);
        name.setAttribute('aria-pressed', String(row.isOn));
        if (further) node.append(page.plus(row.name, () => page.add(row.isMate ? { persons: [row.value] } : row.patch)));
        if (isShare(shownKind)) return node.append(...sharesOf(row));
        // With one row chosen the large figure has both numbers
        if (isBrief() || (further && !(row.isMate && row.isLit)) || (isCut && !row.isMate && page.state[KEYS[shownKind]].length < 2 && m.span)) return;
        node.append(...numbersOf(row));
    }

    /** The same sides as in the large figure, a side without letters says so. */
    function numbersOf(row) {
        const { fail } = page, { side, one } = lookOf(row), words = t.explorer;
        if (!side) return [page.lettersLink(number(row.hits), row.patch)];
        const counts = [0, 0, 0, 0];
        for (const i of row.letters) if (!fail[i]) counts[side[i]]++;
        const about = m.ego === null ? m.people[row.about ?? row.key].name : surname(m.people[m.ego].name);
        const say = (node, count, word) => { node.title = `${lettersWord(count)} ${word}`; node.setAttribute('aria-label', `${node.title}, ${row.name}`); return node; };
        const sides = (one ? [one === 'to' ? TO : FROM] : [FROM, TO]);
        return sides.map((direction, i) => {
            const count = counts[direction];
            const patch = { ...row.patch, direction, view: null };
            // Beside a partner already chosen the number still leads to these letters and does not take the choice back
            const node = count ? say(row.isMate ? page.linkTo(make('a', { class: 'n' }, number(count)), taking(m, page.state, patch)) : page.lettersLink(number(count), patch), count, (direction ? words.to : words.from)(about))
                : make('span', { class: 'zero', title: words.none }, words.no);
            node.style.right = `${(sides.length - 1 - i) * columnWidth()}px`;
            return node;
        });
    }

    return {
        layout, draw,
        /** Before anything is measured, because a block that is not shown leaves its room to the others. */
        toggle() { section.hidden = !kindOf(page.state.view); },
        /** Names are written anew when their room changes or, for languages and missing values, their words. */
        forget() { entries.clear(); mates.clear(); wholes.clear(); names.replaceChildren(); }
    };
}
