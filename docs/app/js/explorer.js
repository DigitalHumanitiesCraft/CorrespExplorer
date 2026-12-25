// The page of an open holding: map, colours, years, persons and the chosen letters, all from one state that
// stands in the address. explorer-model.js counts, this module lays out and connects the parts.
import { safeUrl } from '../../js/utils.js';
import { keepControl, listControls } from './collected.js';
import { button, make } from './dom.js';
import { editions, licenceOf } from './entry-panels.js';
import { NONE } from './holding.js';
import { dateText, language, number, t } from './language.js';
import { closeTo, follow, go, href, query } from './route.js';
import {
    AREAS, AREAS_REST, DIM, GROUPS, INEXACT, LACKS, NAMED_AREAS, NO_GOAL, OFF_GOAL, REST, REST_GROUP, UNKNOWN_GROUP, UNMAPPED, UNMAPPED_REST,
    areasOf, createModel, filter, groupColour, isOutside, lacksGoal, nameColour, placesOf, viewpoint, withoutRecord
} from './explorer-model.js';
import { stateWithout } from './over.js';
import { createGeo, placeNumbers, readPlace, stepOf, withNumbers } from './explorer-geo.js';
import { EMPTY, adding, after, atPlace, beyondFrame, hasPart, isChosen, onWay, opening, readState, taking, UNDATED, writeState } from './explorer-state.js';
import { PALE } from './explorer-draw.js';
import { PlaceMap } from './explorer-map.js';
import { createFigure, isNarrow, wantedDomain } from './explorer-figure.js';
import { createList, createOrder } from './explorer-list.js';
import { createRows } from './explorer-rows.js';
import { createSearch } from './explorer-search.js';
import { letterView } from './explorer-letter.js';
import { choices, languageWord, lettersWord, placeWord, undatedWord, viewpointName } from './explorer-words.js';

const MOVING = 260;
const LONG = 26;
/** So few letters are seen at once, a larger list would show nothing more. */
const SHORT = 10;
/** With so few letters their list is as much of an overview as the map, so both are shown. */
const FEW = 60;
/** From so many places beyond Europe on, or such a share of the letters, they get a map of the earth of their own. */
const MANY_REMOTE = 25, REMOTE_SHARE = 0.1;
/** So few places without coordinates are named one by one, fewer where the line has no room for them. */
const FEW_PLACES = 3, FEW_BESIDE_LIST = 1;
/** A region with a smaller share of the letters is not named on the overview, nor are so few letters without coordinates. */
const SMALL = 0.005;
/** So many gaps are named with their number on the undivided page. */
const NAMED_GAPS = 3;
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
    const views = [...(m.pair && !m.span ? [] : ['persons']), ...(m.mapped ? ['map'] : []), ...(m.plain ? [] : [COLOURS]), ...(m.topics.length ? ['topics'] : []), 'letters'];
    const beyond = geo.located.filter(({ p }) => geo.beyond(p));
    const remote = beyond.length > MANY_REMOTE || beyond.reduce((all, { p }) => all + m.places[p].letters.length, 0) >= m.n * REMOTE_SHARE;
    const totals = m.places.map(place => place.letters.length);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    /** Where the list is part of the overview, the address needs no word for it. */
    const listed = m.pair || m.n <= FEW || !m.mapped;
    const windowEvents = new AbortController();
    const timers = {};
    let drawn = '', shownView, shownLetter, shownChoice, map = null, animation, removed = false;

    const page = {
        m, $, state: { ...EMPTY }, version: 0, domain: m.span && wantedDomain(m, EMPTY), whole: null, wanted: null, held: null, listing: false, fail: null, pale: 0, chosen: [], look: null, figureScale: 0,
        address: state => writeState(m, source, state),
        /** How many letters a state holds. */
        count(state) { return filter(m, withNumbers(m, geo, state)).reduce((sum, fail) => sum + !fail, 0); },
        go(state, options) { go(page.address(state), options); },
        choose(patch) { page.go(after(m, page.state, patch)); },
        add(patch) { page.go(adding(m, page.state, patch)); },
        /** The sign beside everything that can join the values already chosen. */
        plus(name, run) { return button('+', run, { class: 'plus', title: t.explorer.plus(name), 'aria-label': t.explorer.plus(name) }); },
        /** A state shown while the reader still drags, without a step in the address. */
        preview(state) { page.state = withNumbers(m, geo, state); cancelAnimationFrame(timers.preview); timers.preview = requestAnimationFrame(() => update()); },
        linkTo(node, state) { node.href = href(page.address(state)); node.onclick = follow(page.address(state)); return node; },
        /** A number of letters is always a link to exactly these letters, so it also leaves an enlarged part. */
        lettersLink(text, patch, { class: name = '', ...rest } = {}) {
            return page.linkTo(make('a', { class: `n ${name}`.trim(), ...rest }, text), after(m, page.state, { ...patch, view: null }));
        },
        tip, growLink,
        point(i) { if (!$('letters').hidden && page.state.letter === null) list.point(i); }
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

    /** A word at a part that lets it fill the page. */
    function growLink(view, text, label) {
        const link = page.linkTo(make('a', { class: 'more grow', 'aria-label': label }, text), { ...page.state, letter: null, view });
        link.dataset.grow = view;
        return link;
    }
    function sizeLinks() {
        const { state } = page, before = shownView, words = t.explorer;
        shownView = state.view;
        for (const old of document.querySelectorAll('#time > .grow, #shrink')) old.remove();
        if (state.view) {
            $('letters-head').append(button(words.shrink, () => closeTo(page.address({ ...state, view: null })), { id: 'shrink' }));
            if (before === null) $('shrink').focus({ preventScroll: true });
            return;
        }
        if (m.pair && m.span) $('time').append(growLink('persons', words.enlarge, words.enlargePart(words.years)));
        // The keyboard continues at the part that was closed
        if (before) document.querySelector(`[data-grow="${before}"]`)?.focus({ preventScroll: true });
    }

    /** The number of places in the corner of the map, whose names keep clear of it. */
    function mapWord() {
        const words = t.explorer, found = new Set();
        for (let i = 0; i < m.n; i++) if (!(page.fail[i] & ~DIM.place) && m.placeOf[i] !== m.noPlace) found.add(m.placeOf[i]);
        const text = words.parts.places(found.size, number(found.size));
        $('map-word').hidden = !found.size;
        $('map-word').replaceChildren(page.state.view ? text : growLink('map', text, words.enlargePart(words.map)));
    }

    /* what the colours stand for: languages, or the places of writing where one language or none is recorded */
    const placeOfGroup = g => (g === REST_GROUP ? REST : g === UNKNOWN_GROUP ? NONE : m.place.top[g].key);
    const languageOfGroup = g => (g === REST_GROUP ? REST : g === UNKNOWN_GROUP ? NONE : m.language.top[g].key);
    const groupWord = g => (g === REST_GROUP ? t.explorer.rest : g === UNKNOWN_GROUP ? t.explorer.noPlace : m.place.top[g].name);
    function drawStrip() {
        const { fail, state } = page, words = t.explorer;
        const count = (of, bit) => { const counts = new Array(GROUPS).fill(0); for (let i = 0; i < m.n; i++) if (!(fail[i] & ~bit)) counts[of[i]]++; return counts; };
        const used = counts => counts.map((_, g) => g).filter(g => counts[g]);
        const line = (label, content) => make('div', { class: 'line' }, make('span', {}, label), content);
        // A long name is cut, its number never
        const key = (word, n, patch, name = '') => {
            const link = page.lettersLink(word.length > LONG ? [make('span', {}, word), ` ${number(n)}`] : `${word} ${number(n)}`, patch, { class: name, title: word });
            const [[part, [value]]] = Object.entries(patch).filter(([, list]) => Array.isArray(list));
            // The remaining values together are no value to add to a chosen one
            return make('span', { class: 'key' }, name !== 'rest' && state[part].length && !state[part].includes(value) ? page.plus(word, () => page.add(patch)) : null, link);
        };
        const languages = count(m.language.of, DIM.language), parts = [];
        const bySize = counts => used(counts).sort((a, b) => Math.max(a, REST_GROUP - 1) - Math.max(b, REST_GROUP - 1) || counts[b] - counts[a]);
        const spoken = m.byPlace && m.language.known && line(words.languages, make('span', { class: 'words' }, bySize(languages).map(g => key(languageWord(m, languageOfGroup(g)), languages[g], { languages: [languageOfGroup(g)] }))));
        if (!m.plain) {
            const bit = m.byPlace ? DIM.place : DIM.language, counts = m.byPlace ? count(m.place.of, bit) : languages;
            const value = i => (m.byPlace ? (m.placeOf[i] === m.noPlace ? null : m.placeOf[i]) : holding.facts[i].language === NONE ? null : holding.facts[i].language);
            const kinds = new Set();
            for (let i = 0; i < m.n; i++) if (!(fail[i] & ~bit) && value(i) !== null) kinds.add(value(i));
            const lit = new Array(GROUPS).fill(false);
            for (const i of page.chosen) lit[m.group[i]] = true;
            const groups = bySize(counts);
            const bar = make('span', { class: 'bar' }, groups.map(g => { const piece = make('i'); piece.style.cssText = `flex:${counts[g]} 0 0;background:${lit[g] ? groupColour(m, g) : PALE}`; return piece; }));
            const keys = make('div', { class: 'keys' }, groups.map(g => {
                const link = key(m.byPlace ? groupWord(g) : languageWord(m, languageOfGroup(g)), counts[g], m.byPlace ? atPlace(placeOfGroup(g)) : { languages: [languageOfGroup(g)] }, g < REST_GROUP ? '' : 'rest');
                link.style.setProperty('--c', lit[g] ? groupColour(m, g) : PALE);
                if (g < REST_GROUP) link.lastChild.style.color = nameColour(m, g);
                return link;
            }));
            const text = words.parts[COLOURS](kinds.size, number(kinds.size)), short = words.coloured[COLOURS](kinds.size, number(kinds.size));
            if (groups.length) parts.push(line(state.view ? `${words.colour} ${short}` : growLink(COLOURS, `${words.colour} ${short}`, words.enlargePart(text)), bar), keys);
        }
        // The languages come after the bar and its key, with which they have nothing to do
        if (spoken) parts.push(spoken);
        $('strip').replaceChildren(...parts);
        $('strip').hidden = !parts.length;
    }

    /** The undivided page. It gathers all that is missing in one line, after a choice each part counts its own again. */
    page.isWhole = () => !isChosen(page.state) && !page.state.view && !page.state.list && page.state.letter === null;
    /** Most letters stand in no year, which the figure of the years has to say itself. */
    page.isMostlyUndated = count => count * 2 > page.chosen.length;
    /** Everything letters of the whole holding lack, with their number, and the word where all of them lack it. */
    let lacks = null;
    function missing() {
        const say = t.explorer, { lacking } = say;
        const rows = [
            [UNDATED, undatedWord(m), lacking.years], [atPlace(NONE), say.noPlace, lacking.places], [atPlace(INEXACT), say.inexact],
            [{ ways: [NO_GOAL] }, say.noGoal, lacking.goals], ...(m.ways ? [[{ ways: [OFF_GOAL] }, say.goalInexact]] : []), [{ lack: 'sender' }, say.lacks.sender], [{ lack: 'recipient' }, say.lacks.recipient],
            [{ topics: [NONE] }, say.noTopic, lacking.topics], [{ languages: [NONE] }, say.noLanguage, lacking.languages], [{ lack: 'mention' }, say.lacks.mention, lacking.mentions]
        ];
        lacks ??= rows.map(([patch]) => taking(m, { ...EMPTY }, patch)).map(state => ({ state, count: page.count(state) }));
        return lacks.map((one, k) => ({ ...one, word: rows[k][1], none: rows[k][2] })).filter(({ count }) => count);
    }
    /** What is missing in two lines, one with the numbers of the largest gaps and one for what no letter has. Both
        lead to all numbers. */
    page.lackLine = (most = NAMED_GAPS) => {
        if (!page.isWhole()) return [];
        const say = t.explorer, { about, one } = viewpoint(m, []), all = missing(), isAll = ({ count, none }) => count === m.n && none;
        const side = about !== null && (one === 'to' ? say.lettersFrom : one === 'from' ? say.lettersTo : null)?.(viewpointName(m, about));
        const partly = all.filter(entry => !isAll(entry)), onPage = partly.filter(({ state }) => state.lack !== 'mention');
        // Mentions are no part of the undivided page, their gaps are in the panel only. Letters without a year come
        // first, because the figure of the years leaves them out without a mark
        const byWeight = ({ state, count }) => (state.undated ? Infinity : count);
        const chosen = new Set([...onPage].sort((a, b) => byWeight(b) - byWeight(a)).slice(0, Math.min(NAMED_GAPS, Math.max(1, most))));
        const large = onPage.filter(entry => chosen.has(entry)), some = large.map(({ count, word }) => `${number(count)} ${word}`);
        if (large.length < partly.length) some.push(say.furtherGaps);
        const none = [side, ...all.filter(isAll).map(({ none: word }) => word)].filter(Boolean);
        const over = { ...stateWithout(), show: 'sources' };
        const lines = [some.length && say.missingLine(some.join(', ')), none.length && say.lackingLine(none.join(', '))].filter(Boolean);
        return lines.length ? [make('a', { id: 'lacking', class: 'n', href: href(over), on: { click: follow(over) } }, lines.map(line => make('span', {}, line)))] : [];
    };
    /** How many letters lack something, each with the way to them. */
    function gaps() {
        const say = t.explorer, whole = { ...EMPTY };
        const found = missing().map(({ word, state, count }) => [word, count === m.n ? say.allLetters : page.linkTo(make('a', { class: 'n' }, lettersWord(count)), state)]);
        const centre = m.ego === null ? null : m.people[m.ego].key, all = m.people.length - (centre === null ? 0 : 1);
        const persons = [...withoutRecord(m)].filter(key => key !== centre).length;
        if (persons) found.push([say.noRecord, page.linkTo(make('a', { class: 'n' }, say.someOf(number(persons), say.parts.persons(all, number(all)))), { ...whole, lack: 'record', view: m.pair ? null : 'persons' })]);
        return found;
    }

    const showsWays = () => m.mostlyWays || (m.ways && page.state.view === 'map');
    /** The line below the map: what the map cannot show. */
    function drawUnmapped(moved = false) {
        const box = $('unmapped'), before = document.body.classList.contains('mapped');
        for (let few = page.listing ? FEW_BESIDE_LIST : FEW_PLACES; few >= 0; few--) {
            const parts = unmappedParts(few);
            if (parts.length && !page.isWhole()) parts.unshift(make('span', {}, t.explorer.offMap));
            parts.push(...page.lackLine(few));
            document.body.classList.toggle('lacking', parts.at(-1)?.id === 'lacking');
            document.body.classList.toggle('mapped', !parts.length);
            box.replaceChildren(...parts);
            if (box.scrollHeight <= box.clientHeight) break;
        }
        // The list of letters gains or loses the room of this line
        if (moved && before !== document.body.classList.contains('mapped')) drawLetters();
    }
    function unmappedParts(few) {
        const { state } = page, words = t.explorer, parts = [];
        // An open letter has a place of its own, and its text needs the room
        if (state.letter !== null) return parts;
        const count = new Map();
        for (const i of page.chosen) count.set(m.placeOf[i], (count.get(m.placeOf[i]) || 0) + 1);
        const sum = numbers => numbers.reduce((all, p) => all + (count.get(p) || 0), 0);
        const beyond = () => {
            if (!map || map.earth) return;
            const step = stepOf(map.target.k), patch = beyondFrame(step, map.edges(map.target)), outside = sum([...placeNumbers(m, geo, patch)]);
            if (outside) parts.push(page.lettersLink(page.isWhole() ? `${lettersWord(outside)} ${words.beyond}` : `${words.beyond} ${number(outside)}`, patch));
        };
        if (page.isWhole()) { beyond(); return parts; }
        const free = !hasPart(state, 'place'), lacking = [...count.keys()].filter(p => p !== m.noPlace && !m.places[p].at && !m.places[p].area);
        const named = [];
        // The coloured places without coordinates are named here in the words of the row above the time axis
        if (m.byPlace && free && state.view) m.place.top.forEach(({ key }, g) => {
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
        const shown = state.view ? areas.slice(0, NAMED_AREAS) : [];
        const present = p => count.get(p) > 0, isShort = p => m.places[p].name.length <= LONG;
        // Few places without a point are named, a number alone would hide which ones they are
        const byName = (list, word, patch) => {
            const some = list.filter(present);
            if (some.length > few || !some.every(isShort)) add(word, sum(list), patch);
            else for (const p of some) add(m.places[p].name, count.get(p), atPlace(m.places[p].key));
        };
        // With as few letters from places without coordinates both are one number
        const joined = small && !shown.length && placesOf(m, UNMAPPED).reduce((all, p) => all + totals[p], 0) < m.n * SMALL;
        const add = (word, letters, patch) => {
            if (!letters) return;
            const link = page.lettersLink(`${word} ${number(letters)}`, patch);
            // The number of the chosen place itself leads to its letters and does not take them back
            parts.push(String(state.places) === String(patch.places) ? page.linkTo(link, { ...state, view: null, letter: null }) : link);
        };
        // Beside chosen places every number leads to the letters of the chosen place it counts
        if (!free) for (const word of state.places) {
            const own = placesOf(m, readPlace(m, word).key);
            if (own.every(p => !m.places[p].at) && !(m.byPlace && word === NONE)) add(placeWord(m, word), sum(own), atPlace(word));
            else if (word === REST && state.places.length === 1) {
                add(words.unmapped, sum(lacking), atPlace(UNMAPPED_REST));
                if (areas.every(p => m.place.top.every(({ key }) => key !== m.places[p].key))) add(words.areas, sum(areas), atPlace(AREAS));
            }
        }
        else if (joined) byName([...others, ...areas], words.inexact, atPlace(INEXACT));
        else byName(others, named.length ? words.unmappedRest : words.unmapped, atPlace(named.length ? UNMAPPED_REST : UNMAPPED));
        beyond();
        if (free) {
            if (!m.byPlace) add(words.noPlace, count.get(m.noPlace), atPlace(NONE));
            for (const p of shown) add(m.places[p].name, count.get(p), atPlace(m.places[p].key));
            if (!joined) add(shown.length ? words.otherAreas : words.areas, sum(areas.slice(shown.length)), atPlace(shown.length ? AREAS_REST : AREAS));
        }
        // Letters without an end of their way are in the circles and in no line
        if (showsWays() && !hasPart(state, 'route')) {
            const lost = [[words.noGoal, NO_GOAL], [words.goalUnmapped, OFF_GOAL]].map(([word, key]) => ({ word, ways: [key], letters: page.chosen.reduce((all, i) => all + lacksGoal(m, i, key), 0) })).filter(one => one.letters);
            // Beside other parts both are one number
            const shown = state.view || lost.length < 2 ? lost : [{ word: words.goalInexact, ways: [NO_GOAL, OFF_GOAL], letters: lost[0].letters + lost[1].letters }];
            for (const { word, ways, letters } of shown) parts.push(page.lettersLink(`${word} ${number(letters)}`, { ways }));
        }
        return parts;
    }

    /* the chosen letters, as a list or one of them */
    const showsLetters = () => { const { state } = page; return Boolean(isChosen(state) || state.list || listed || state.view || state.letter !== null); };
    const lettersOfAll = () => t.explorer.lettersOf(m.n, number(m.n));
    function drawLetters() {
        const { state, chosen } = page, words = t.explorer;
        const hasChoice = isChosen(state), letter = state.letter;
        if ($('letters').hidden) return;
        const all = chosen.length ? lettersWord(chosen.length) : words.noLetters, toList = { ...state, view: null, letter: null, list: !hasChoice && !listed };
        const back = letter !== null || state.view;
        // The number stands above the map, here only the way back to the list, or in an enlarged part the number too
        const heading = back && page.linkTo(make('a', { class: 'n', 'aria-label': words.back(all) }, letter !== null ? words.toList : hasChoice ? `${number(chosen.length)} ${words.of} ${lettersOfAll()}` : all), toList);
        // Closing the letter is a step back where the list was before it
        if (letter !== null) heading.onclick = event => { if (event.ctrlKey || event.metaKey || event.shiftKey) return; event.preventDefault(); closeLetter(); };
        $('letters-count').replaceChildren(...(heading ? [heading] : []));
        $('letters-count').hidden = !heading;
        $('letters-count').classList.toggle('back', letter !== null);
        $('letters-head').hidden = listed && !hasChoice && !state.view && letter === null;
        const chips = choices(m, state).map(({ word, isFurther, rest }) =>
            button([make('span', {}, isFurther ? words.further(word) : word), '✕'], () => closeTo(page.address({ ...rest, letter: null })), { 'aria-label': words.remove(word), title: word }));
        if (state.list && !state.view) chips.push(button([make('span', {}, words.all), '✕'], () => closeTo(page.address({ ...state, list: false, letter: null })), { 'aria-label': words.remove(words.all) }));
        // Beside the letters that mention a person, how many letters have nothing recorded that they mention
        if (state.mention !== null && !state.view && letter === null) {
            const silent = { mention: null, lack: 'mention' }, count = page.count(after(m, state, silent));
            if (count) chips.push(page.lettersLink(words.silent(number(count)), silent, { class: 'silent' }));
        }
        $('chosen').replaceChildren(...chips);
        // It takes room from the chips, and these decide how many lines of the list there are
        document.querySelector('#letters-head > .grow')?.remove();
        if (!state.view && letter === null && chosen.length) $('letters-head').append(growLink('letters', words.enlarge, words.growList));
        $('letters-scroll').hidden = letter !== null || Boolean(state.view && state.view !== 'letters');
        $('letter').hidden = letter === null;
        keeping();
        $('letters-sort').hidden = letter !== null || state.view !== 'letters';
        // The list goes on at a letter that was opened from it, another choice begins at its top
        const choice = href(page.address({ ...state, letter: null, view: null, list: false }));
        const opened = shownChoice === choice ? shownLetter : null;
        shownChoice = choice;
        if (letter !== null) {
            $('letter').replaceChildren(...letterView(m, letter, {
                persons: state.partner === null ? state.persons : [...state.persons, state.partner], link: (text, patch) => page.linkTo(make('a', { class: 'n' }, text), { ...EMPTY, ...patch }),
                origin: data.origins?.get(holding.letters[letter].file), file: ownFile(holding.letters[letter].file), titleOf: file => data.origins?.get(file)?.meta.title ?? file, openIn: (text, source, letter) => make('a', { class: 'n', href: href({ source, letter }), on: { click: follow({ source, letter }) } }, text),
                step: (text, other) => stepLink(text, page.address(opening(m, state, other)))
            }));
            $('letter').append(make('p', { class: 'keeping' }, keepControl(data, m.keys[letter], holding.letters[letter])));
            if (shownLetter !== letter) $('letter').scrollTop = 0;
        } else if (!$('letters-scroll').hidden) list.draw(chosen, typeof opened === 'number' ? opened : null);
        shownLetter = letter;
    }
    /** Below the list the ways to keep and to save its letters. They wait until a handle is let go. */
    function keeping() {
        const box = $('letters-scroll'), before = document.querySelector('#letters > .keeping');
        if (page.held && before && !box.hidden) return;
        before?.remove();
        if (!box.hidden && page.chosen.length) box.after(make('p', { class: 'keeping' }, listControls(data, Array.from(page.chosen, i => [m.keys[i], holding.letters[i]]), choices(m, page.state).map(one => one.word))));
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
        const plain = { ...state, letter: null };
        // The page before is the list, small or large. The letter may also have been opened from the figure
        const before = new URLSearchParams(history.state?.from || ''), view = before.get('view');
        if (history.state?.from && [plain, { ...plain, view }].some(list => href(page.address(list)) === history.state.from)) return history.back();
        return page.go({ ...plain, list: !isChosen(state) && !listed });
    }

    function drawMap({ first, resize, large }) {
        const { state, fail, chosen } = page;
        // This line stands on the undivided page only, and it takes room from the map
        if (!page.lackLine().length) { $('lacking')?.remove(); document.body.classList.remove('lacking'); }
        const box = $('place').getBoundingClientRect();
        if (!map || !box.width) return;
        mapWord();
        const { placeOf } = m, narrow = isNarrow(), open = document.body.classList.contains('open');
        const earth = !remote || narrow || m.pair ? null : large ? 'inset' : open ? null : 'below';
        map.resize(large ? [22, 40, 24, earth ? 480 : 40] : m.pair || narrow ? [26, 70, 26, 70] : open ? [document.body.classList.contains('chosen') ? 70 : 100, 50, 24, 40] : earth ? [104, 30, 22, 26] : [108, 40, 40, 34], earth, large ? 27 : page.listing && !narrow ? (showsWays() ? 6 : 3) : open && !narrow ? 5 : 7);
        const shown = [], possible = new Array(m.places.length).fill(0);
        for (const i of chosen) (shown[placeOf[i]] ??= new Array(GROUPS).fill(0))[m.group[i]]++;
        for (let i = 0; i < m.n; i++) if (!(fail[i] & ~DIM.place)) possible[placeOf[i]]++;
        const own = state.places.map(word => m.placeAt.get(readPlace(m, word).key)).filter(p => p !== undefined);
        // Every way by its two places, with the letters of each colour. Those outside the choice of ways stay pale
        const ways = new Map();
        if (showsWays()) for (let i = 0; i < m.n; i++) {
            if (fail[i] & ~DIM.route || !m.places[placeOf[i]].at) continue;
            for (const to of m.goalsOf[i]) {
                if (!m.places[to].at || to === placeOf[i]) continue;
                const key = `${placeOf[i]} ${to}`, way = ways.get(key) ?? ways.set(key, { from: placeOf[i], to, letters: 0, parts: new Array(GROUPS).fill(0) }).get(key);
                way.letters++;
                if (!fail[i]) way.parts[m.group[i]]++;
            }
        }
        map.set({ ways: [...ways.values()], letters: chosen, shown, possible, chosen: new Set(!own.length && state.letter !== null ? [placeOf[state.letter]] : own), further: hasPart(state, 'place'), counted: large });
        // The frame follows persons, topics and languages, a chosen place or period keeps the map still
        const key = [state.persons, state.partner, state.mention, state.topics, state.languages, state.ways, state.beyond, box.width, box.height].join('|');
        if (key !== drawn || resize) {
            const counts = [], kept = state.beyond ? 0 : DIM.place;
            for (let i = 0; i < m.n; i++) if (!(fail[i] & ~kept & ~DIM.time & ~DIM.direction)) counts[placeOf[i]] = (counts[placeOf[i]] || 0) + 1;
            // Both ends of a way are in the frame
            for (const { to, parts } of ways.values()) counts[to] = (counts[to] || 0) + parts.reduce((a, b) => a + b, 0);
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
        if (state.view) return `${Math.round(innerHeight * (state.persons.length || m.pair ? 0.34 : 0.27))}px`;
        return `${Math.round(innerHeight * (state.persons.length ? 0.38 : m.topics.length ? 0.33 : 0.36))}px`;
    }

    /** One drawing of every part from the present state. */
    function update({ first = false, resize = false } = {}) {
        const { state } = page, body = document.body;
        page.version++;
        page.fail = filter(m, state);
        // Letters between other people have no side, so they are chosen alone. Letters of the other side stay pale
        const isApart = isOutside(state.direction), look = viewpoint(m, state.persons);
        page.look = { ...look, own: look.side, ...(isApart && { side: null, one: 'all' }) };
        page.pale = DIM.time | (isApart ? 0 : DIM.direction);
        page.chosen = orderOf(state.sort, page.look.about).filter(i => !page.fail[i]);
        const large = state.view, choice = isChosen(state) || state.list || state.letter !== null;
        // Beside a list or a letter all other parts step back
        page.listing = choice && !large;
        const flags = {
            open: (choice || (listed && m.mapped)) && !m.pair && !large, chosen: choice, pair: m.pair && !large, two: m.pair, large, mapless: !m.mapped, yearless: !m.span, single: state.letter !== null,
            complete: m.pair && m.mapped && m.places.every((place, p) => p === m.noPlace || place.at), 'two-lines': !m.pair && (m.byPlace || m.places.some(place => place.area))
        };
        for (const [name, on] of Object.entries(flags)) body.classList.toggle(name, Boolean(on));
        body.dataset.view = large ?? '';
        // The number and the way back stand above an enlarged part, for the tab key too
        const isFirst = $('page').firstElementChild === $('letters');
        if (large && !isFirst) $('page').prepend($('letters')); else if (!large && isFirst) $('strip').before($('letters'));
        $('time').hidden = !m.span;
        rows.toggle();
        topics.toggle();
        words();
        drawStrip();
        $('time').style.height = timeHeight();
        // The figure takes only the height it needs, so it is planned before the parts around it are drawn
        page.figureScale = 0;
        if (m.span) { page.whole = wantedDomain(m, { ...state, start: null }); page.wanted = page.held ?? wantedDomain(m, state); }
        if (m.span && large !== 'map') page.figureScale = figure.plan().scale;
        topics.layout();
        body.classList.toggle('topical', !$('topics').hidden);
        // The line below the map decides how much room the letters have. An enlarged map takes what their head leaves
        $('letters').hidden = !showsLetters();
        if (!large) drawMap({ first, resize, large });
        drawLetters();
        rows.layout();
        sizeLinks();
        if (large === 'map') { drawMap({ first, resize, large }); return; }

        cancelAnimationFrame(animation);
        if (!m.span) { rows.draw(); topics.draw(); return; }
        figure.nameSides();
        const from = page.domain, to = page.wanted;
        const show = domain => { page.domain = domain; figure.draw(); rows.draw(); topics.draw(); };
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
        const hasChoice = isChosen(state), all = make('a', { class: 'n' }, hasChoice ? lettersOfAll() : make('b', {}, lettersWord(m.n))), next = { ...EMPTY, list: !hasChoice && !state.list && !listed };
        // The years stand at the ends of the axis, here only where it leaves some out
        const years = m.span && String(m.span) !== String(m.core) && m.span.join('–');
        const here = listed && !hasChoice && state.letter === null;
        // The number leads to the list of all letters, or back from it, and only the way there has a word
        const list = !here && (next.list || listed) && page.linkTo(make('a', { class: 'more grow', 'aria-label': say.listAll }, say.list), next);
        const own = here && state.view === null && m.n > SHORT && growLink('letters', say.growList, say.growList);
        $('extent').replaceChildren(...(hasChoice ? [make('b', {}, number(page.chosen.length)), ` ${say.of} `] : []), here ? make('b', {}, lettersWord(m.n)) : page.linkTo(all, next), ...[years && !page.listing && make('span', {}, years), list || own].filter(Boolean));
        search.label();
        if (m.span) figure.words();
        const [nearer, away] = $('zoom').children;
        nearer.setAttribute('aria-label', say.nearer);
        away.setAttribute('aria-label', say.away);
        $('map').setAttribute('aria-label', say.map);
        for (const [id, label] of [['place', say.places], ['letters', state.letter === null ? t.explorer.letters(2, '').trim() : say.letter], ['time', say.years], ['persons', say.persons], ['topics', say.topics]]) $(id).setAttribute('aria-label', label);
    }

    /** What one of several own files says of its edition. Two files of one name cannot be told apart. */
    function ownFile(name) {
        const { files } = data.meta, found = files?.origins?.filter(one => one.file === name) ?? [];
        return files?.loaded > 1 && name ? { name, meta: found.length === 1 ? found[0] : {} } : null;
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
        const twice = data.origins ? holding.letters.filter(letter => letter.parallels).length : 0;
        if (data.origins) return $('foot-bar').replaceChildren(make('div', { id: 'origin' }, [make('span', {}, meta.files.skipped.length ? say.someOf(number(data.origins.size), editions(data.origins.size + meta.files.skipped.length)) : editions(data.origins.size)), twice ? make('span', {}, say.twice(twice, number(twice))) : null]));
        $('foot-bar').replaceChildren(make('div', { id: 'origin' }, [
            sourceInfo?.type === 'file' ? make('span', {}, meta.files?.loaded > 1 ? say.ownFiles(number(meta.files.loaded)) : `${say.ownFile} ${sourceInfo.name}`) : publisher ? link(publisher, url) : null,
            word ? link(word, terms) : null,
            sourceInfo?.type === 'copy' ? make('span', {}, say.copy(dateText(sourceInfo.retrieved))) : null
        ]));
    }

    const search = createSearch(m, $('q'), $('hits'), {
        choose: patch => page.go(taking(m, page.state, patch)), add: page.add,
        countOf: patch => page.count(taking(m, page.state, patch)),
        isFurther: patch => Object.keys(patch).some(key => Array.isArray(patch[key]) && page.state[key].length > 0)
    });
    const figure = createFigure(page);
    // With two correspondents the exchange itself is the row
    const rows = createRows(page, $('persons'), { kindOf: view => (view === 'map' || view === 'letters' || (m.pair && (!view || view === 'persons')) ? null : view ?? 'persons') });
    const topics = createRows(page, $('topics'), { kindOf: view => (view || m.pair ? null : 'topics'), rowsOf: count => Math.min(count, innerHeight < 860 ? 3 : innerHeight < 1000 ? 4 : 5) });
    const list = createList(page), orderOf = createOrder(m);
    if (m.mapped) {
        map = new PlaceMap(m, geo, { canvas: $('map'), labels: $('map-labels'), word: $('map-word') }, {
            pick: ([main, ...others], step, further) => page[further ? 'add' : 'choose'](atPlace(m.places[main].key, others.length ? step : null)),
            go: ([from, to], further) => page[further ? 'add' : 'choose'](onWay(from, to)),
            plus: page.plus,
            moved: () => { map.target = map.view; clearTimeout(timers.settle); timers.settle = setTimeout(() => { if (!map.earth) drawUnmapped(true); }, 120); },
            tip(found, x, y) {
                if (!found) return tip(null);
                const say = t.explorer, name = p => m.places[p].name, around = ({ main, members }) => (members.length > 1 ? say.around(name(main)) : name(main));
                if (found.isWay) return tip(`${around(found.from)} → ${around(found.to)}\n${lettersWord(found.letters)}`, x, y);
                const lines = found.isRing ? [] : [found.arrivals ? say.written(found.possible, number(found.possible)) : lettersWord(found.possible)];
                if (found.arrivals) lines.push(say.arrived(found.arrivals, number(found.arrivals)));
                return tip([found.isRing ? around(found) : around({ main: found.main, members: found.hits }), ...lines].join('\n'), x, y);
            }
        });
        world ??= fetch(WORLD).then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); });
        world.then(shape => { if (!removed) map.setWorld(shape); }, error => { world = undefined; console.warn(error); });
    }
    $('zoom').addEventListener('click', event => { const by = Number(event.target.dataset.by); if (by) map.zoom(by); });
    addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        const { state } = page;
        if (state.letter !== null) closeLetter();
        else if (state.view) closeTo(page.address({ ...state, view: null }));
        else if (isChosen(state) || state.list) closeTo(page.address(EMPTY));
    }, { signal: windowEvents.signal });
    addEventListener('resize', () => { clearTimeout(timers.resize); timers.resize = setTimeout(() => { forget(); update({ resize: true }); }, 80); }, { signal: windowEvents.signal });

    const forget = () => { rows.forget(); topics.forget(); };
    let shownLanguage = null;
    return {
        gaps,
        /** Draws the state of the address and gives back in words what of it the holding does not have. */
        show() {
            const unknown = [], first = shownLanguage === null, changed = shownLanguage !== language;
            page.state = readState(m, geo, query(), views, unknown);
            shownLanguage = language;
            tip(null);
            if (changed) { forget(); foot(); }
            update({ first, resize: changed && !first });
            return unknown.length ? t.explorer.notFound(unknown.map(([kind, value]) => `${t.explorer.kinds[kind]} ${value.replace(/^~/, '').replace('~', ' → ')}`)) : '';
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
            document.body.classList.remove('open', 'chosen', 'pair', 'two', 'large', 'mapless', 'yearless', 'single', 'complete', 'two-lines', 'topical', 'mapped', 'lacking');
            delete document.body.dataset.view;
        }
    };
}
