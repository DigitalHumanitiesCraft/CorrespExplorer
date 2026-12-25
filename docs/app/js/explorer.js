// The page of an open holding: map, colours, years, persons and the chosen letters, all from one state that
// stands in the address. explorer-model.js counts, this module lays out and connects the parts.
import { safeUrl } from '../../js/utils.js';
import { button, make } from './dom.js';
import { licenceOf } from './entry-panels.js';
import { NONE } from './holding.js';
import { dateText, language, number, t } from './language.js';
import { closeTo, follow, go, href, query } from './route.js';
import {
    AREAS, AREAS_REST, DIM, GROUPS, INEXACT, NAMED_AREAS, REST, REST_GROUP, UNKNOWN_GROUP, UNMAPPED, UNMAPPED_REST,
    areasOf, createModel, filter, groupColour, nameColour, placesOf, viewpoint
} from './explorer-model.js';
import { createGeo, placeNumbers, stepOf } from './explorer-geo.js';
import { EMPTY, PART_NAMES, after, atPlace, beyondFrame, hasPart, isChosen, readState, without, writeState } from './explorer-state.js';
import { PALE } from './explorer-draw.js';
import { PlaceMap } from './explorer-map.js';
import { createFigure, isNarrow, wantedDomain } from './explorer-figure.js';
import { createRows } from './explorer-rows.js';
import { createSearch } from './explorer-search.js';
import { letterView } from './explorer-letter.js';
import { choiceWord, correspondents, languageWord, letterDate, lettersWord, placeName, topicWord } from './explorer-words.js';

const LINE = 28;
const MOVING = 260;
/** With so few letters their list is as much of an overview as the map, so both are shown. */
const FEW = 60;
/** From so many places beyond Europe on they get a map of the earth of their own. */
const MANY_REMOTE = 25;
/** A region with a smaller share of the letters is not named on the overview, nor are so few letters without coordinates. */
const SMALL = 0.005;
const WORLD = new URL('../../vendor/natural-earth/countries-110m.geo.json', import.meta.url);
let world;
const $ = id => document.getElementById(id);
const easeOut = share => 1 - (1 - share) ** 3;

export function createExplorer({ source, data, holding }) {
    const m = createModel(holding);
    const geo = createGeo(m);
    const archive = data.sourceInfo?.type === 'archive';
    const title = () => (archive ? t.explorer.archive.title : (data.meta.title || data.sourceInfo?.name || '').replace(/\s+/g, ' ').trim());
    const COLOURS = m.byPlace ? 'places' : 'languages';
    const views = [...(m.pair && !m.span ? [] : ['persons']), ...(m.mapped ? ['map'] : []), ...(m.plain ? [] : [COLOURS]), ...(m.topics.length ? ['topics'] : [])];
    const remote = geo.located.filter(({ p }) => geo.beyond(p)).length > MANY_REMOTE;
    const totals = m.places.map(place => place.letters.length);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    /** Where the list is part of the overview, the address needs no word for it. */
    const listed = m.pair || m.n <= FEW || !m.mapped;
    const windowEvents = new AbortController();
    const timers = {};
    let drawn = '', shownView, shownLetter, pointed = null, lines = [], map = null, animation, removed = false;

    const page = {
        m, $, state: { ...EMPTY }, version: 0, domain: m.span && wantedDomain(m, EMPTY), wanted: null, fail: null, chosen: [], look: null, figureScale: 0,
        address: state => writeState(m, source, state),
        go(state, options) { go(page.address(state), options); },
        choose(patch) { page.go(after(m, page.state, patch)); },
        /** A state shown while the reader still drags, without a step in the address. */
        preview(state) { page.state = { ...state, placeNumbers: placeNumbers(m, geo, state) }; cancelAnimationFrame(timers.preview); timers.preview = requestAnimationFrame(() => update()); },
        linkTo(node, state) { node.href = href(page.address(state)); node.onclick = follow(page.address(state)); return node; },
        /** A number of letters is always a link to exactly these letters, so it also leaves an enlarged part. */
        lettersLink(text, patch, { class: name = '', ...rest } = {}) {
            return page.linkTo(make('a', { class: `n ${name}`.trim(), ...rest }, text), after(m, page.state, { ...patch, view: null }));
        },
        tip, point
    };

    function tip(text, x, y) {
        const box = $('tip');
        box.hidden = !text;
        if (!text) return;
        box.textContent = text;
        const { width, height } = box.getBoundingClientRect();
        box.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, x + 14))}px`;
        box.style.top = `${y + 18 + height > innerHeight ? y - height - 12 : y + 18}px`;
    }

    /** The word at a part that lets it fill the page. Persons and topics have it in the number of those not shown. */
    function growLink(view, text, label) {
        const link = page.linkTo(make('a', { class: 'more grow', 'aria-label': label }, text), { ...page.state, letter: null, view });
        link.dataset.grow = view;
        return link;
    }
    function sizeLinks() {
        const { state } = page, before = shownView, words = t.explorer;
        shownView = state.view;
        for (const old of document.querySelectorAll('#map-word .grow, #time > .grow, #shrink')) old.remove();
        $('map-word').firstElementChild.textContent = words.places;
        if (state.view) {
            $('letters-head').append(button(words.shrink, () => closeTo(page.address({ ...state, view: null })), { id: 'shrink' }));
            if (before === null) $('shrink').focus({ preventScroll: true });
            return;
        }
        if (m.mapped) $('map-word').append(growLink('map', words.enlarge, words.enlargePart(words.map)));
        if (m.pair && m.span) $('time').append(growLink('persons', words.enlarge, words.enlargePart(words.years)));
        // The keyboard continues at the part that was closed
        if (before === 'persons' && !m.pair) $('more-persons').hidden = false;
        if (before) document.querySelector(`[data-grow="${before}"]`)?.focus({ preventScroll: true });
    }

    /* what the colours stand for: languages, or the places of writing where one language or none is recorded */
    const placeOfGroup = g => (g === REST_GROUP ? REST : g === UNKNOWN_GROUP ? NONE : m.place.top[g].key);
    const languageOfGroup = g => (g === REST_GROUP ? REST : g === UNKNOWN_GROUP ? NONE : m.language.top[g].key);
    const placeWord = g => (g === REST_GROUP ? t.explorer.rest : g === UNKNOWN_GROUP ? t.explorer.noPlace : m.place.top[g].name);
    const middleYear = m.place.top.map(({ letters }) => { const years = letters.map(i => m.year[i]).filter(Boolean).sort((a, b) => a - b); return years[years.length >> 1] ?? Infinity; });
    function drawStrip() {
        const { fail, state } = page, words = t.explorer;
        const count = (of, bit) => { const counts = new Array(GROUPS).fill(0); for (let i = 0; i < m.n; i++) if (!(fail[i] & ~bit)) counts[of[i]]++; return counts; };
        const used = counts => counts.map((_, g) => g).filter(g => counts[g]);
        const line = (label, content) => make('div', { class: 'line' }, make('span', {}, label), content);
        const key = (word, n, patch, name = '') => page.lettersLink([make('span', {}, word), ` ${number(n)}`], patch, { class: name, title: word });
        const languages = count(m.language.of, DIM.language), parts = [];
        if (m.byPlace && m.language.known) parts.push(line(words.languages, make('span', { class: 'words' }, used(languages).map(g => key(languageWord(m, languageOfGroup(g)), languages[g], { language: languageOfGroup(g) })))));
        if (!m.plain) {
            const bit = m.byPlace ? DIM.place : DIM.language, counts = m.byPlace ? count(m.place.of, bit) : languages;
            const value = i => (m.byPlace ? (m.placeOf[i] === m.noPlace ? null : m.placeOf[i]) : holding.facts[i].language === NONE ? null : holding.facts[i].language);
            const kinds = new Set();
            for (let i = 0; i < m.n; i++) if (!(fail[i] & ~bit) && value(i) !== null) kinds.add(value(i));
            const lit = new Array(GROUPS).fill(false);
            for (const i of page.chosen) lit[m.group[i]] = true;
            // Places stand in the order of their years, so the row reads as the course of a life
            const groups = m.byPlace ? used(counts).sort((a, b) => (middleYear[a] ?? 9000 + a) - (middleYear[b] ?? 9000 + b)) : used(counts);
            const label = m.byPlace ? words.places : words.languages;
            const bar = make('span', { class: 'bar' }, groups.map(g => { const piece = make('i'); piece.style.cssText = `flex:${counts[g]} 0 0;background:${lit[g] ? groupColour(m, g) : PALE}`; return piece; }));
            const keys = make('div', { class: 'keys' }, groups.map(g => {
                const link = key(m.byPlace ? placeWord(g) : languageWord(m, languageOfGroup(g)), counts[g], m.byPlace ? atPlace(placeOfGroup(g)) : { language: languageOfGroup(g) }, g < REST_GROUP ? '' : 'rest');
                link.style.setProperty('--c', lit[g] ? groupColour(m, g) : PALE);
                if (g < REST_GROUP) link.style.color = nameColour(m, g);
                return link;
            }));
            const top = line(label, bar);
            // All values can be seen one below the other, unless they already stand here
            if (!state.view && counts[REST_GROUP]) top.firstElementChild.append(' ', growLink(COLOURS, isNarrow() ? words.everyShort : words.every(number(kinds.size)), words.enlargePart(label)));
            parts.push(top, keys);
        }
        $('strip').replaceChildren(...parts);
        $('strip').hidden = !parts.length;
    }

    function drawTopics() {
        const box = $('topics'), { fail, state } = page, words = t.explorer;
        box.hidden = !m.topics.length || Boolean(state.view);
        document.body.classList.toggle('topical', !box.hidden);
        if (box.hidden) return;
        const list = [];
        for (const topic of m.topics) {
            let count = 0;
            for (const i of topic.letters) if (!fail[i]) count++;
            if (count) list.push({ topic, count });
        }
        list.sort((a, b) => (b.topic.key === state.topic) - (a.topic.key === state.topic) || b.count - a.count);
        const holder = make('div', { id: 'topic-list' }, list.slice(0, 3).map(({ topic, count }) => {
            const word = topicWord(holding, topic.key);
            return page.lettersLink(`${word} ${number(count)}`, { topic: topic.key }, { title: word, class: topic.key === state.topic ? 'on' : '' });
        }));
        const more = growLink('topics', '', '');
        const say = () => { const rest = list.length - holder.children.length + 1; more.textContent = words.more(number(rest)); more.setAttribute('aria-label', `${words.more(number(rest))} ${words.topics}`); more.hidden = rest <= 0; };
        holder.append(more);
        say();
        box.replaceChildren(make('span', {}, words.topics), holder);
        while (holder.scrollWidth > holder.clientWidth && holder.children.length > 2) { more.previousElementSibling.remove(); say(); }
    }

    /** The line below the map: what the map cannot show. */
    function drawUnmapped(moved = false) {
        const box = $('unmapped'), { state } = page, words = t.explorer, parts = [];
        const count = new Map();
        for (const i of page.chosen) count.set(m.placeOf[i], (count.get(m.placeOf[i]) || 0) + 1);
        const sum = numbers => numbers.reduce((all, p) => all + (count.get(p) || 0), 0);
        const free = !hasPart(state, 'place'), lacking = [...count.keys()].filter(p => p !== m.noPlace && !m.places[p].at && !m.places[p].area);
        const named = [];
        // The coloured places without coordinates are named here in the words of the row above the time axis
        if (m.byPlace && free && (state.view || !isChosen(state))) m.place.top.forEach(({ key }, g) => {
            const p = m.placeAt.get(key);
            if (!lacking.includes(p)) return;
            const link = page.lettersLink(`${m.places[p].name} ${number(count.get(p))}`, atPlace(key), { class: 'named' });
            link.style.color = nameColour(m, g);
            parts.push(link);
            named.push(p);
        });
        const others = lacking.filter(p => !named.includes(p));
        // A country or region has no point. Many small ones are one number until the map is enlarged
        const areas = areasOf(m), small = areas.length > 0 && m.places[areas[0]].letters.length < m.n * SMALL;
        const shown = state.view || ((areas.length <= NAMED_AREAS || !small) && !isChosen(state)) ? areas.slice(0, NAMED_AREAS) : [];
        // With as few letters from places without coordinates both are one number. Beside a chosen place that number would lead to more letters
        const joined = small && !shown.length && (free || state.places[0] === INEXACT) && placesOf(m, UNMAPPED).reduce((all, p) => all + totals[p], 0) < m.n * SMALL;
        if (joined) {
            const letters = sum([...others, ...areas]);
            if (letters) parts.push(page.lettersLink(`${words.inexact} ${number(letters)}`, atPlace(INEXACT)));
        } else if (sum(others)) parts.push(page.lettersLink(`${named.length ? words.unmappedRest : words.unmapped} ${number(sum(others))}`, atPlace(named.length ? UNMAPPED_REST : UNMAPPED)));
        if (map && !map.earth) {
            const step = stepOf(map.target.k), box_ = map.edges(map.target), patch = beyondFrame(step, box_);
            const outside = sum([...placeNumbers(m, geo, patch)]);
            if (outside) parts.push(page.lettersLink(`${words.beyond} ${number(outside)}`, patch));
        }
        if (count.get(m.noPlace) && !m.byPlace) parts.push(page.lettersLink(`${words.noPlace} ${number(count.get(m.noPlace))}`, atPlace(NONE)));
        for (const p of shown) if (count.get(p)) parts.push(page.lettersLink(`${m.places[p].name} ${number(count.get(p))}`, atPlace(m.places[p].key)));
        const further = joined ? 0 : sum(areas.slice(shown.length));
        if (further) parts.push(page.lettersLink(`${shown.length ? words.otherAreas : words.areas} ${number(further)}`, atPlace(shown.length ? AREAS_REST : AREAS)));
        // An open letter has a place of its own, and its text needs the room
        if (state.letter !== null) parts.length = 0;
        const before = document.body.classList.contains('mapped');
        document.body.classList.toggle('mapped', !parts.length);
        // The list of letters gains or loses the room of this line
        if (moved && before !== !parts.length) drawLetters();
        if (parts.length) parts.unshift(make('span', {}, words.offMap));
        box.replaceChildren(...parts);
    }

    /* the chosen letters, as a list or one of them */
    const showsLetters = () => { const { state } = page; return Boolean(isChosen(state) || state.list || listed || state.view || state.letter !== null); };
    function drawLetters() {
        const { state, chosen } = page, words = t.explorer;
        const hasChoice = isChosen(state), letter = state.letter;
        if ($('letters').hidden) return;
        const all = lettersWord(chosen.length), toList = { ...state, view: null, letter: null, list: !hasChoice && !listed };
        const back = letter !== null || state.view;
        const heading = back ? page.linkTo(make('a', { class: 'n', 'aria-label': letter === null ? all : words.back(all) }, all), toList) : all;
        // Closing the letter is a step back where the list was before it
        if (letter !== null) heading.onclick = event => { if (event.ctrlKey || event.metaKey || event.shiftKey) return; event.preventDefault(); closeLetter(); };
        $('letters-count').replaceChildren(heading);
        $('letters-head').hidden = listed && !hasChoice && !state.view && letter === null;
        const chips = PART_NAMES.filter(part => hasPart(state, part)).map(part => {
            const word = choiceWord(m, state, part);
            return button([make('span', {}, word), '✕'], () => closeTo(page.address({ ...state, letter: null, ...without(part) })), { 'aria-label': words.remove(word), title: word });
        });
        if (state.list && !state.view) chips.push(button([make('span', {}, words.all), '✕'], () => closeTo(page.address({ ...state, list: false, letter: null })), { 'aria-label': words.remove(words.all) }));
        $('chosen').replaceChildren(...chips);
        $('letters-scroll').hidden = letter !== null;
        $('letter').hidden = letter === null;
        lines = chosen;
        if (state.view) return;
        if (letter !== null) {
            $('letter').replaceChildren(...letterView(m, letter, {
                person: state.person, link: (text, patch) => page.linkTo(make('a', { class: 'n' }, text), { ...EMPTY, ...patch }),
                step: (text, other) => stepLink(text, page.address({ ...state, letter: other }))
            }));
            if (shownLetter !== letter) $('letter').scrollTop = 0;
        } else {
            const box = $('letters-scroll');
            box.style.maxHeight = '';
            box.style.maxHeight = `${Math.max(LINE, Math.floor(box.clientHeight / LINE) * LINE)}px`;
            $('letters-list').style.height = `${lines.length * LINE}px`;
            const from = typeof shownLetter === 'number' ? lines.indexOf(shownLetter) : -1;
            box.scrollTop = from < 0 ? 0 : Math.max(0, (from - 2) * LINE);
            $('letters-list').replaceChildren();
            fillLetters();
            // The keyboard continues at the letter that was closed
            if (from >= 0) $('letters-list').querySelector(`[data-letter="${shownLetter}"]`)?.focus({ preventScroll: true });
        }
        shownLetter = letter;
    }
    /** From letter to letter no step is added, so one step back leads to the list from any of them. */
    function stepLink(text, address) {
        return make('a', { class: 'n', href: href(address), on: { click: event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            go(address, { replace: true });
        } } }, text);
    }
    function closeLetter() {
        const { state } = page;
        const plain = { ...state, letter: null }, before = history.state?.from;
        // The letter may have been opened from the figure, then the page before had no list
        if (before === href(page.address(plain))) return history.back();
        return page.go({ ...plain, list: !isChosen(state) && !listed });
    }
    function fillLetters() {
        const box = $('letters-scroll'), from = Math.max(0, Math.floor(box.scrollTop / LINE) - 4), to = Math.min(lines.length, from + Math.ceil(box.clientHeight / LINE) + 9);
        // Lines stay in the document while they are seen, or the keyboard would lose its place
        d3.select($('letters-list')).selectAll('li').data(lines.slice(from, to).map((i, j) => ({ i, j: from + j })), d => d.i).join(enter => enter.append(({ i }) => {
            const letter = holding.letters[i], who = `${correspondents(m, i, page.look)}, ${placeName(m, i)}`;
            const link = page.linkTo(make('a', { title: who }, make('time', {}, letterDate(letter, { short: true })), who), { ...page.state, letter: i });
            link.dataset.letter = i;
            link.style.setProperty('--c', groupColour(m, m.group[i]));
            return make('li', {}, link);
        })).order().style('top', d => `${d.j * LINE}px`).classed('on', d => d.i === pointed);
    }
    /** The letter under the pointer in the figure is shown in the list. */
    function point(i) {
        if (pointed === i || $('letters').hidden || page.state.letter !== null) return;
        pointed = i;
        const at = i === null ? -1 : lines.indexOf(i), box = $('letters-scroll');
        if (at >= 0) box.scrollTop = Math.max(0, at * LINE - Math.floor(box.clientHeight / LINE / 2) * LINE);
        fillLetters();
    }

    function drawMap({ first, resize, large }) {
        const { state, fail, chosen } = page, box = $('place').getBoundingClientRect();
        if (!map || !box.width) return;
        const { placeOf } = m, narrow = isNarrow(), open = document.body.classList.contains('open');
        const earth = !remote || narrow || m.pair ? null : large ? 'inset' : open ? null : 'below';
        map.resize(large ? [22, 40, 24, earth ? 480 : 40] : m.pair || narrow ? [26, 70, 26, 70] : open ? [document.body.classList.contains('chosen') ? 76 : 100, 50, 24, 40] : earth ? [104, 30, 22, 26] : [108, 40, 40, 34], earth, large ? 27 : 8);
        const shown = [], possible = new Array(m.places.length).fill(0);
        for (const i of chosen) (shown[placeOf[i]] ??= new Array(GROUPS).fill(0))[m.group[i]]++;
        for (let i = 0; i < m.n; i++) if (!(fail[i] & ~DIM.place)) possible[placeOf[i]]++;
        const one = state.places.length === 1 ? m.placeAt.get(state.places[0]) : state.letter === null ? undefined : placeOf[state.letter];
        map.set({ shown, possible, chosen: one });
        // The frame follows persons, topics and languages, a chosen place or period keeps the map still
        const key = [state.person, state.mention, state.topic, state.language, state.beyond, box.width, box.height].join();
        if (key !== drawn || resize) {
            const counts = [], kept = state.beyond ? 0 : DIM.place;
            for (let i = 0; i < m.n; i++) if (!(fail[i] & ~kept & ~DIM.time & ~DIM.direction)) counts[placeOf[i]] = (counts[placeOf[i]] || 0) + 1;
            map.target = map.frame(counts) ?? map.frame(totals) ?? map.frame(m.places.map((_, p) => (geo.beyond(p) ? 0 : 1))) ?? { k: 400, x: map.w / 2, y: map.h / 2 };
            map.moveTo(map.target, !first && !resize && !still.matches);
            drawn = key;
        } else map.draw();
        drawUnmapped();
    }

    function timeHeight() {
        const { state } = page;
        if (isNarrow() || (m.pair && state.view === 'persons')) return '';
        // Two correspondents: the exchange has all the room above map and list
        if (m.pair && !state.view) return `${$('page').clientHeight - $('strip').getBoundingClientRect().bottom + $('page').getBoundingClientRect().top - 14 - 270}px`;
        if (state.view) return `${Math.round(innerHeight * (state.person !== null || m.pair ? 0.36 : 0.27))}px`;
        return `${Math.round(innerHeight * (state.person !== null ? 0.42 : m.byPlace ? 0.35 : 0.375))}px`;
    }

    /** One drawing of every part from the present state. */
    function update({ first = false, resize = false } = {}) {
        const { state } = page, body = document.body;
        page.version++;
        page.fail = filter(m, state);
        page.look = viewpoint(m, state.person);
        page.chosen = m.order.filter(i => !page.fail[i]);
        const large = state.view, choice = isChosen(state) || state.list || state.letter !== null;
        const flags = {
            open: (choice || (listed && m.mapped)) && !m.pair && !large, chosen: choice, pair: m.pair && !large, two: m.pair, large, mapless: !m.mapped, yearless: !m.span, single: state.letter !== null,
            complete: m.pair && m.mapped && m.places.every((place, p) => p === m.noPlace || place.at), 'two-lines': !m.pair && (m.byPlace || m.places.some(place => place.area))
        };
        for (const [name, on] of Object.entries(flags)) body.classList.toggle(name, Boolean(on));
        body.dataset.view = large ?? '';
        // The number and the way back stand above an enlarged part, for the tab key too
        const isFirst = $('page').firstElementChild === $('letters');
        if (large && !isFirst) $('page').prepend($('letters')); else if (!large && isFirst) $('strip').before($('letters'));
        $('persons').hidden = m.pair && (!large || large === 'persons');
        $('time').hidden = !m.span;
        words();
        drawStrip();
        $('time').style.height = timeHeight();
        // The figure takes only the height it needs, so it is planned before the parts around it are drawn
        page.figureScale = 0;
        if (m.span && large !== 'map') { page.wanted = wantedDomain(m, state); page.figureScale = figure.plan().scale; }
        drawTopics();
        // The line below the map decides how much room the letters have
        $('letters').hidden = !showsLetters();
        if (!large || large === 'map') drawMap({ first, resize, large });
        drawLetters();
        sizeLinks();
        if (large === 'map') return;

        rows.layout();
        cancelAnimationFrame(animation);
        if (!m.span) { rows.draw(); return; }
        figure.nameSides();
        const from = page.domain, to = page.wanted;
        const show = domain => { page.domain = domain; figure.draw(); rows.draw(); };
        if (first || resize || String(from) === String(to) || still.matches) { show(to); return; }
        const start = performance.now();
        const step = now => {
            const q = easeOut(Math.min(1, (now - start) / MOVING));
            show(q === 1 ? to : from.map((year, i) => year + (to[i] - year) * q));
            if (q < 1) animation = requestAnimationFrame(step);
        };
        step(start);
    }

    /* what stands in every state */
    function words() {
        const { state } = page, say = t.explorer;
        document.title = `${title()}, ${t.title.app}`;
        const heading = $('bar').querySelector('h1');
        heading.textContent = heading.title = title();
        const others = page.linkTo($('others'), EMPTY);
        others.textContent = say.other;
        others.href = href({});
        others.onclick = follow({});
        const all = make('a', { class: 'n' }, lettersWord(m.n)), next = { ...EMPTY, list: !state.list && !listed };
        const years = m.span && (m.span[0] === m.span[1] ? `${m.span[0]}` : m.span.join('–'));
        const here = listed && !isChosen(state) && state.letter === null;
        // The number leads to the list of all letters, or back from it, and only the way there has a word
        const list = !here && (next.list || listed) && page.linkTo(make('a', { class: 'more grow', 'aria-label': say.listAll }, say.list), next);
        $('extent').replaceChildren(here ? make('strong', {}, lettersWord(m.n)) : page.linkTo(all, next), ...[years && make('span', {}, years), list].filter(Boolean));
        search.label();
        if (m.span) figure.words();
        const [nearer, further] = $('zoom').children;
        nearer.setAttribute('aria-label', say.nearer);
        further.setAttribute('aria-label', say.further);
        $('map').setAttribute('aria-label', say.map);
        for (const [id, label] of [['place', say.places], ['letters', state.letter === null ? t.explorer.letters(2, '').trim() : say.letter], ['time', say.years], ['persons', say.persons], ['topics', say.topics]]) $(id).setAttribute('aria-label', label);
    }

    /** Source and licence of the open holding, and the day of the copy where the letters come from one. */
    function foot() {
        const { meta, sourceInfo } = data, say = t.explorer;
        const link = (text, url) => (url ? make('a', { href: url, target: '_blank', rel: 'noopener', title: text }, text) : make('span', { title: text }, text));
        const publisher = archive ? say.archive.publisher : meta.publishers?.[0]?.name?.replace(/\s+/g, ' ').trim();
        const url = safeUrl(archive ? 'https://gams.uni-graz.at/context:hsa' : meta.sourceUrl || meta.publishers?.[0]?.url || sourceInfo?.source);
        const licence = archive ? { url: 'https://creativecommons.org/licenses/by/4.0/' } : meta.licence || {};
        // Twenty-two files name an address of a licence that does not exist, then their word for it is shown
        const terms = /null/.test(licence.url || '') ? null : safeUrl(licence.url);
        const word = terms ? licenceOf(terms) : (licence.text || '').replace(/\s+/g, ' ').trim();
        $('foot-bar').replaceChildren(make('div', { id: 'origin' }, [
            sourceInfo?.type === 'file' ? make('span', {}, `${say.ownFile} ${sourceInfo.name}`) : publisher ? link(publisher, url) : null,
            word ? link(word, terms) : null,
            sourceInfo?.type === 'copy' ? make('span', {}, say.copy(dateText(sourceInfo.retrieved))) : null
        ]));
    }

    const search = createSearch(m, $('q'), $('hits'), patch => page.go({ ...patch, view: page.state.view }));
    const figure = createFigure(page);
    const rows = createRows(page);
    if (m.mapped) {
        map = new PlaceMap(m, geo, { canvas: $('map'), labels: $('map-labels'), word: $('map-word') }, {
            pick: ([main, ...others], step) => page.choose(atPlace(m.places[main].key, others.length ? step : null)),
            moved: () => { map.target = map.view; clearTimeout(timers.settle); timers.settle = setTimeout(() => { if (!map.earth) drawUnmapped(true); }, 120); },
            tip: (circle, x, y) => tip(circle && `${circle.hits.length > 1 ? t.explorer.around(m.places[circle.main].name) : m.places[circle.main].name}\n${lettersWord(circle.possible)}`, x, y)
        });
        world ??= fetch(WORLD).then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); });
        world.then(shape => { if (!removed) map.setWorld(shape); }, error => { world = undefined; console.warn(error); });
    }
    $('zoom').addEventListener('click', event => { const by = Number(event.target.dataset.by); if (by) map.zoom(by); });
    $('persons-scroll').addEventListener('scroll', () => rows.draw(), { passive: true });
    $('letters-scroll').addEventListener('scroll', fillLetters, { passive: true });
    addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        const { state } = page;
        if (state.letter !== null) closeLetter();
        else if (state.view) closeTo(page.address({ ...state, view: null }));
        else if (isChosen(state) || state.list) closeTo(page.address(EMPTY));
    }, { signal: windowEvents.signal });
    addEventListener('resize', () => { clearTimeout(timers.resize); timers.resize = setTimeout(() => { rows.forget(); update({ resize: true }); }, 80); }, { signal: windowEvents.signal });

    let shownLanguage = null;
    return {
        show() {
            const first = shownLanguage === null, changed = shownLanguage !== language;
            page.state = readState(m, geo, query(), views);
            shownLanguage = language;
            tip(null);
            if (changed) { rows.forget(); foot(); }
            update({ first, resize: changed && !first });
        },
        remove() {
            removed = true;
            windowEvents.abort();
            map?.remove();
            cancelAnimationFrame(animation);
            cancelAnimationFrame(timers.preview);
            clearTimeout(timers.settle);
            clearTimeout(timers.resize);
            tip(null);
            document.body.classList.remove('open', 'chosen', 'pair', 'two', 'large', 'mapless', 'yearless', 'single', 'complete', 'two-lines', 'topical', 'mapped');
            delete document.body.dataset.view;
        }
    };
}
