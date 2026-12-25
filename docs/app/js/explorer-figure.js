// The large figure: all chosen letters by year, from and to the central or the chosen person.
import { make } from './dom.js';
import { number, t } from './language.js';
import { BETWEEN, DIM, FROM, OPEN, TO, exchangeWith, longestPause } from './explorer-model.js';
import { datePeriod, isoDay } from './holding.js';
import { createEnds } from './explorer-ends.js';
import { UNDATED, hasPart, inYears, opening } from './explorer-state.js';
import { DIVIDER, FONT, INK, MOST_PER_LETTER, axis, countYears, drawBars, drawTiles, grid, markPause, prepare, scaleLines, tiles } from './explorer-draw.js';
import { correspondents, lasting, lettersWord, letterDate, placeName, undatedWord, viewpointName } from './explorer-words.js';

export const NARROW = 900;
export const isNarrow = () => innerWidth <= NARROW;
export const gutter = large => (isNarrow() ? 118 : large ? 290 : 178);
const FOOT = 30, HEAD = 6;
/** Above the letters of two persons stand the words and the bracket of their longest pause. */
const PAUSE_WORDS = 20, PAUSE_ROOM = 14;
/** A shorter pause would be no wider than the letters of a year. */
const LEAST_PAUSE = 183;
/** A day as a part of its year on the axis. */
const onAxis = day => { const year = Number(isoDay(day).slice(0, 4)), { start, end } = datePeriod(String(year)); return year + (day - start) / (end - start + 1); };
/** Smaller tiles in a mostly empty figure are drawn as bars, which can use its height. */
const SMALL_TILE = 7;
/** So many years a figure shows at least, or one busy year would become a wall. */
const FEWEST_YEARS = 9, FEWEST_OF_PERSON = 12;

/** Letters without a year stand before the axis, the numbers of both sides behind it. */
export function geometry(width, [d0, d1], large) {
    const x0 = gutter(large), right = width - (isNarrow() ? 16 : 26);
    const x1 = right - (isNarrow() ? 84 : large ? 256 : 146), w = (x1 - x0) / (d1 - d0);
    return { x0, x1, right, d0, d1, w, x: year => x0 + (year - d0) * w, undatedX: 0, undatedW: isNarrow() ? 14 : 34 };
}
const MOST_UNDATED = 90, MOST_UNSURE = 50; // the longer word beside the block needs more room
const widen = ([from, to], least) => {
    const spare = Math.max(0, least - (to - from + 1));
    return [from - Math.ceil(spare / 2), to + Math.floor(spare / 2) + 1];
};
export const chosenYears = ({ start, end }) => (start ? [Number(start.slice(0, 4)), Number(end.slice(0, 4))] : null);

/** First and last year the axis shows: nearly all letters, those of chosen persons, and always the chosen years. */
export function wantedDomain(m, state) {
    const own = state.persons.filter(p => p !== m.ego).flatMap(p => m.people[p].letters.map(i => m.year[i]).filter(Boolean));
    const [from, to] = own.length ? widen(d3.extent(own), FEWEST_OF_PERSON) : widen(m.core, FEWEST_YEARS);
    const years = chosenYears(state);
    return years ? [Math.min(from, years[0]), Math.max(to, years[1] + 1)] : [from, to];
}

export function createFigure(page) {
    const { m, $ } = page;
    const canvas = $('years');
    const pauses = new Map();
    let figure = {}, drag = null;

    /** The height all letters need at their largest. A few letters leave the rest of the room to the other parts. */
    function fit(W, H, { maxUp, maxDown }, one, few, head) {
        const cell = geometry(W, page.wanted, Boolean(page.state.view)).w * 0.85;
        const tall = (maxUp + maxDown) * MOST_PER_LETTER, flat = (maxUp + maxDown) * Math.min(cell, MOST_PER_LETTER);
        const small = few && !page.state.persons.length && !m.pair && cell < SMALL_TILE && flat < (H - FOOT) / 2;
        const wanted = Math.max(one ? 130 : 200, (few && !small ? flat : tall) + Math.max(24, head - HEAD)) + FOOT + HEAD;
        return { small, H: isNarrow() ? H : Math.min(H, wanted) };
    }

    /** The longest pause of two persons, where all letters of both sides are chosen, of any year. */
    function pauseOf(state) {
        const exchange = ['place', 'topic', 'language', 'mention', 'direction'].some(part => hasPart(state, part)) ? null : exchangeWith(m, state.persons);
        if (exchange && !pauses.has(exchange)) pauses.set(exchange, longestPause(m, exchange.letters));
        const pause = exchange && pauses.get(exchange);
        return pause?.days >= LEAST_PAUSE ? pause : null;
    }

    /** The scale is settled before drawing, because the rows below take the same one. */
    function plan() {
        const { state, look } = page;
        const box = $('time').getBoundingClientRect(), W = box.width - (isNarrow() ? 32 : 0);
        // Letters outside chosen years or a chosen direction stay as pale bars
        const letters = m.order.filter(i => !(page.fail[i] & ~DIM.time & ~DIM.direction));
        const counts = countYears(m, letters, { side: look.side, one: look.one });
        const few = state.persons.length > 0 || m.pair || letters.length <= 400;
        const pause = pauseOf(state), head = pause ? HEAD + PAUSE_WORDS * (isNarrow() ? 2 : 1) + PAUSE_ROOM : HEAD;
        const { small, H } = fit(W, box.height, counts, look.one, few, head);
        if (H < box.height) $('time').style.height = `${H}px`;
        // A long name beside the axis needs more room above and below it
        const pen = canvas.getContext('2d');
        pen.font = FONT;
        const nameLines = look.side && !look.one ? Math.ceil(pen.measureText(t.explorer.from(viewpointName(m, state.persons[0]))).width / (isNarrow() ? 78 : state.view ? 210 : 100)) : 1;
        const room = H - FOOT - head, least = (isNarrow() ? 84 : m.pair ? 88 : 66) + Math.max(0, nameLines - 2) * 18;
        const { maxUp: up, maxDown: down } = counts;
        const base = look.one ? head + room : head + Math.max(least - 6, Math.min(room - least, up / (up + down || 1) * room));
        const scale = Math.min(MOST_PER_LETTER, up ? (base - head) / up : Infinity, down ? (head + room - base) / down : Infinity);
        // Many letters without a year get a wider block, not one that runs out of the figure
        const each = scale * geometry(W, page.wanted, Boolean(state.view)).w, lost = Math.max(counts.up[0] / (base - head), counts.down[0] / (head + room - base || 1));
        const undatedW = isNarrow() ? Math.min(24, Math.max(14, Math.ceil(each * lost))) : Math.min(m.undatedDates ? MOST_UNSURE : MOST_UNDATED, Math.max(34, Math.ceil(each * lost)));
        figure = { W, H, letters, counts, base, scale, few: few && !small, undatedW, pause, head, room: [base - head, head + room - base] };
        return figure;
    }

    function draw() {
        const { W, H, letters, counts, base, scale, few, room } = figure, { state, look, fail } = page;
        const g = prepare(canvas, W, H), geo = { ...geometry(W + (isNarrow() ? 16 : 0), page.domain, Boolean(state.view)), undatedW: figure.undatedW };
        const years = chosenYears(state), low = H - FOOT + 4;
        if (years) { g.fillStyle = '#e9f0f4'; g.fillRect(geo.x(years[0]), 0, (years[1] - years[0] + 1) * geo.w, low); }
        grid(g, geo, 0, low);
        const inView = letters.filter(i => !m.year[i] || (m.year[i] >= geo.d0 && m.year[i] < geo.d1));
        if (figure.pause) markPause(g, geo, onAxis(figure.pause.from), onAxis(figure.pause.to), figure.head - PAUSE_ROOM / 2, base);
        figure.tiles = few ? tiles(m, inView, look, geo, base, room, i => !fail[i]) : null;
        if (figure.tiles) drawTiles(g, m, figure.tiles, look, state.letter);
        else {
            const cut = hasPart(state, 'time') || state.direction !== null;
            scaleLines(g, geo, base, scale, counts.maxUp, counts.maxDown, number);
            if (cut) drawBars(g, m, counts, geo, base, scale, true);
            drawBars(g, m, cut ? countYears(m, page.chosen, { side: look.side, one: look.one }) : counts, geo, base, scale);
        }
        g.fillStyle = INK; g.fillRect(geo.x0, base - 0.5, geo.x1 - geo.x0, 1.5);
        if (counts.up[0] + counts.down[0]) g.fillRect(geo.undatedX, base - 0.5, geo.undatedW, 1.5);
        g.fillStyle = DIVIDER; g.fillRect(geo.x1, base - 0.5, geo.right - geo.x1, 1);
        figure.geo = geo;
        axis(g, geo, H - 12, ends.place());
    }

    /** The two sides are named once, at the line they belong to. */
    function nameSides() {
        const { state, look, fail } = page, { H, base, letters, counts } = figure;
        const bySide = [0, 0, 0, 0];
        let ownSender = 0;
        if (look.side) for (const i of letters) if (!(fail[i] & ~DIM.direction)) {
            bySide[look.side[i]]++;
            if (look.side[i] === OPEN && !m.holding.letters[i].recipient) ownSender++;
        }
        const words = t.explorer;
        const other = m.ego === null ? null : state.persons.length === 1 && state.persons[0] !== m.ego ? state.persons[0] : m.partner;
        const name = viewpointName(m, state.persons[0] ?? m.ego ?? 0);
        // Between two persons each side is named by its writer
        const received = other === null ? words.to(name) : words.from(m.people[other].name.split(',')[0]);
        const side = (direction, text) => [bySide[direction] ? page.lettersLink(number(bySide[direction]), { direction }, { class: 'big' })
            : make('span', { class: 'zero' }, words.none), text];
        const outside = [];
        if (bySide[BETWEEN]) outside.push(page.lettersLink(`${words.between(viewpointName(m, state.persons[0]))}\u00a0${number(bySide[BETWEEN])}`, { direction: BETWEEN }));
        if (bySide[OPEN]) outside.push(page.lettersLink(`${ownSender === bySide[OPEN] ? words.noRecipient : words.oneSided}\u00a0${number(bySide[OPEN])}`, { direction: OPEN }));
        // On a phone the sides are too narrow for these links, they get a line below the figure
        document.getElementById('outside')?.remove();
        const below = isNarrow() && outside.length ? make('div', { id: 'outside', class: 'side' }, outside.splice(0)) : null;
        if (below) $('time').append(below);
        $('time').style.marginBottom = below ? `${below.offsetHeight}px` : '';
        const up = !look.side ? [] : look.one === 'to' ? [...side(TO, words.to(name)), ...outside] : look.one === 'from' ? [...side(FROM, words.from(name)), ...outside] : side(FROM, words.from(name));
        $('up').replaceChildren(...up);
        $('up').style.bottom = `${H - base + (look.one ? 8 : 6)}px`;
        $('down').replaceChildren(...(look.one ? [] : [...side(TO, received), ...outside]));
        $('down').style.top = `${base + 4}px`;
        // Below a low axis there is no room for them, then as many stand above it as reach the least beyond the figure
        if (outside.length && !look.one) {
            const over = () => Math.max(0, $('up').offsetHeight + 6 - base) + Math.max(0, $('down').offsetHeight + 4 - (H - FOOT - base));
            const place = above => { $('down').append(...outside); $('up').prepend(...outside.slice(0, above)); };
            place(d3.least(d3.range(outside.length + 1), above => { place(above); return over(); }));
        }

        const lost = counts.up[0] + counts.down[0];
        const undated = lost ? page.lettersLink(`${number(lost)}\n${undatedWord(m)}`, UNDATED, { id: 'undated' }) : make('span', { id: 'undated', hidden: true });
        undated.style.top = `${base - (look.one ? 38 : 18)}px`;
        undated.style.left = `${figure.undatedW + (isNarrow() ? 22 : 8)}px`;
        $('undated').replaceWith(undated);
        // The longer word breaks on a phone and then ends where the block stands
        if (isNarrow() && lost && look.one) undated.style.top = `${base - undated.offsetHeight}px`;
        nameEnds();
        namePause(bySide[BETWEEN] > 0);
    }

    /** Words above the bracket, a way to the letter before the pause. The next one is one step from there. With
        letters to others in the figure they say whose pause it is. */
    function namePause(hasOthers) {
        const { pause, W } = figure, letters = m.holding.letters;
        document.getElementById('pause')?.remove();
        if (!pause) return;
        const say = name => [t.explorer.pause(lasting(pause.from, pause.to), name), [pause.before, pause.after].map(i => letterDate(letters[i], { short: true })).join(' – ')].join(isNarrow() ? '\n' : ', ');
        const link = page.linkTo(make('a', { id: 'pause', class: 'n' }, say(hasOthers && viewpointName(m, page.state.persons[0]))), opening(m, page.state, pause.before));
        $('time').append(link);
        const geo = geometry(W + (isNarrow() ? 16 : 0), page.wanted, Boolean(page.state.view)), middle = (geo.x(onAxis(pause.from)) + geo.x(onAxis(pause.to))) / 2;
        // A long name of the central person would reach the numbers of the sides
        if (link.offsetWidth > geo.x1 - 10) link.textContent = say();
        link.style.left = `${Math.max(0, Math.min(geo.x1 - 10 - link.offsetWidth, middle - link.offsetWidth / 2)) + (isNarrow() ? 16 : 0)}px`;
    }

    /** The few letters far before or after all others are counted at the ends of the axis. */
    function nameEnds() {
        const { counts } = figure, [d0, d1] = page.wanted, [first, last] = m.span;
        const within = (from, to) => { let n = 0; for (let year = from; year <= to; year++) n += counts.up[year - first + 1] + counts.down[year - first + 1]; return n; };
        const early = d0 > first ? within(first, d0 - 1) : 0, late = d1 <= last ? within(d1, last) : 0;
        $('ends').replaceChildren(...[
            early && page.lettersLink(t.explorer.before(number(early), d0), inYears(first, d0 - 1), { class: 'early' }),
            late && page.lettersLink(t.explorer.since(number(late), d1 - 1), inYears(d1, last), { class: 'late' })
        ].filter(Boolean));
    }

    const at = event => event.clientX - canvas.getBoundingClientRect().left;
    const yearAt = event => { const { geo } = figure; return Math.max(Math.ceil(geo.d0), Math.min(geo.d1 - 1, Math.floor(geo.d0 + (at(event) - geo.x0) / geo.w))); };
    const isOnAxis = event => at(event) >= figure.geo.x0 && at(event) <= figure.geo.x1;
    const tileAt = event => {
        const x = at(event), y = event.clientY - canvas.getBoundingClientRect().top;
        return figure.tiles?.find(tile => x >= tile.x && x < tile.x + tile.size && y >= tile.y && y < tile.y + tile.size);
    };
    function tellYear(event) {
        const { look, state } = page, { counts } = figure, year = yearAt(event), slot = year - m.span[0] + 1;
        const up = counts.up[slot] ?? 0, down = counts.down[slot] ?? 0, others = counts.others[slot] ?? 0;
        const words = t.explorer, name = look.side && viewpointName(m, state.persons[0]);
        const lines = !look.side ? [lettersWord(up)] : look.one === 'to' ? [`${number(up - others)} ${words.to(name)}`] : look.one === 'from' ? [`${number(up - others)} ${words.from(name)}`]
            : [`${number(up)} ${words.from(name)}`, `${number(down - others)} ${words.to(name)}`];
        if (others) lines.push(`${words.between(name)} ${number(others)}`);
        page.tip([year, ...lines].join('\n'), event.clientX, event.clientY);
    }
    const ends = createEnds(page, { figure: () => figure, foot: FOOT });
    canvas.addEventListener('pointerdown', event => {
        const tile = tileAt(event);
        if (!tile && !isOnAxis(event)) return;
        drag = { from: isOnAxis(event) ? yearAt(event) : null, tile, before: page.state, years: null };
        canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
        if (drag) {
            const to = yearAt(event);
            if (drag.from === null || (to === drag.from && !drag.years)) return;
            drag.years = [Math.min(drag.from, to), Math.max(drag.from, to)];
            page.tip(null);
            page.preview({ ...drag.before, ...inYears(...drag.years), letter: null, list: false });
            return;
        }
        const tile = tileAt(event);
        canvas.style.cursor = tile ? 'pointer' : isOnAxis(event) ? 'crosshair' : 'default';
        page.point(tile ? tile.i : null);
        if (tile) page.tip([letterDate(m.holding.letters[tile.i]), correspondents(m, tile.i, {}).replace(' → ', '\n→ '), placeName(m, tile.i)].join('\n'), event.clientX, event.clientY);
        else if (isOnAxis(event)) tellYear(event);
        else page.tip(null);
    });
    canvas.addEventListener('pointerup', event => {
        if (!drag) return;
        const { from, tile, before, years } = drag;
        drag = null;
        page.tip(null);
        // The whole drag is one step in the history
        page.state = before;
        if (years) page.go({ ...before, ...inYears(...years), letter: null, list: false });
        else if (tile && tileAt(event) === tile) page.go(opening(m, before, tile.i));
        else if (from !== null) page.choose(inYears(from));
    });
    canvas.addEventListener('pointercancel', () => { if (drag) { const { before } = drag; drag = null; page.preview(before); } });
    canvas.addEventListener('pointerleave', () => { page.tip(null); page.point(null); });
    canvas.addEventListener('keydown', event => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const [first, last] = m.span, now = chosenYears(page.state), clamp = year => Math.max(first, Math.min(last, year));
        const to = clamp(now ? now[1] + step : step > 0 ? m.core[0] : m.core[1]);
        const years = event.shiftKey && now ? inYears(now[0], Math.max(now[0], to)) : inYears(to);
        page.go({ ...page.state, ...years, letter: null, list: false }, { replace: Boolean(now) });
    });

    return {
        plan, draw, nameSides,
        words() {
            const years = chosenYears(page.state), [first, last] = m.span;
            const values = { label: t.explorer.years, valuemin: first, valuemax: last, valuenow: years?.[1] ?? first, valuetext: (years ?? [first, last]).join('–') };
            for (const [name, value] of Object.entries(values)) canvas.setAttribute(`aria-${name}`, value);
            ends.words();
        }
    };
}
