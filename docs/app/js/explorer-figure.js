// The large figure: all chosen letters by year, from and to the central or the chosen person.
import { make } from './dom.js';
import { number, t } from './language.js';
import { BETWEEN, DIM, FROM, OPEN, TO, exchangeWith, longestPause } from './explorer-model.js';
import { datePeriod, isoDay } from './holding.js';
import { createEnds } from './explorer-ends.js';
import { UNDATED, hasPart, inYears, opening } from './explorer-state.js';
import { DIVIDER, FONT, INK, QUIET, MOST_PER_LETTER, axis, countYears, drawBars, drawTiles, grid, markPause, prepare, scaleLines, tiles } from './explorer-draw.js';
import { correspondents, lasting, lettersWord, letterDate, placeName, undatedWord, viewpointName } from './explorer-words.js';

export const NARROW = 900;
export const isNarrow = () => innerWidth <= NARROW;
export const gutter = large => (isNarrow() ? 118 : large ? 290 : 178);
const FOOT = 30, HEAD = 6;
/** Above the letters of two persons stand the words and the bracket of their longest pause. */
const PAUSE_WORDS = 20, PAUSE_ROOM = 14;
/** With two persons the word that enlarges the figure stands above the numbers of the sides. */
const ENLARGE = 24;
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
    return { x0, x1, right, d0, d1, w, x: year => x0 + (year - d0) * w };
}
/** Between the column of the letters without a year and the first year there is room for its field and the scale. */
const UNDATED_GAP = 34, UNDATED_GAP_NARROW = 27, MOST_UNDATED = 84;
const UNDATED_WORDS = 20; // room for the number above the column and for the letters before the first year below it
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
    let figure = {}, drag = null, hasOutside = false;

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
        const pen = canvas.getContext('2d');
        pen.font = FONT;
        const room = H - FOOT - head, least = isNarrow() ? 84 : m.pair ? 88 : 66;
        const { maxUp: up, maxDown: down } = counts;
        // The words of both sides stand at the line, which moves where they need more room above or below it
        const base = placeSides(letters, look.one ? head + room : head + Math.max(least - 6, Math.min(room - least, up / (up + down || 1) * room)), H - FOOT);
        const scale = Math.min(MOST_PER_LETTER, up ? (base - head) / up : Infinity, down ? (head + room - base) / down : Infinity);
        // More letters without a year than fit above each other stand in several columns
        const { w, x0 } = geometry(W + (isNarrow() ? 16 : 0), page.wanted, Boolean(state.view));
        const spare = [base - head, head + room - base].map(space => Math.max(1, space - UNDATED_WORDS));
        const undatedColumns = Math.max(1, Math.ceil(scale * Math.max(counts.up[0] / spare[0], counts.down[0] / spare[1]) - 0.01));
        const undatedW = Math.min(MOST_UNDATED, Math.max(6, undatedColumns * w)), word = Math.max(undatedW, pen.measureText(undatedWord(m)).width);
        const undated = { undatedW, undatedColumns, undatedX: x0 - (isNarrow() ? UNDATED_GAP_NARROW : UNDATED_GAP) - (word + undatedW) / 2, reach: word / 2 + 4 };
        figure = { W, H, letters, counts, base, scale, few: few && !small, undated, pause, head, room: [base - head, head + room - base] };
        return figure;
    }

    function draw() {
        const { W, H, letters, counts, base, scale, few, room } = figure, { state, look, fail } = page;
        const g = prepare(canvas, W, H), geo = { ...geometry(W + (isNarrow() ? 16 : 0), page.domain, Boolean(state.view)), ...figure.undated };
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
        if (counts.up[0] + counts.down[0]) {
            const middle = geo.undatedX + geo.undatedW / 2, wide = d3.max(figure.tiles ?? [], tile => (m.year[tile.i] ? 0 : tile.x + tile.size - middle)) ?? geo.undatedW / 2;
            const half = Math.max(wide, 10) + 4;
            g.fillRect(middle - half, base - 0.5, 2 * half, 1.5);
            g.fillStyle = DIVIDER; g.fillRect(middle + half, base - 0.5, geo.x0 - middle - half, 1);
            g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = QUIET; g.fillText(undatedWord(m), middle, H - 12);
            placeUndated(geo);
        }
        g.fillStyle = DIVIDER; g.fillRect(geo.x1, base - 0.5, geo.right - geo.x1, 1);
        figure.geo = geo;
        axis(g, geo, H - 12, ends.place());
    }

    /** The number of letters without a year stands above their column. */
    function placeUndated(geo) {
        const { counts, base, scale } = figure, own = figure.tiles?.filter(({ i, y }) => !m.year[i] && y < base);
        const height = own ? d3.max(own, tile => base - tile.y) ?? 0 : counts.up[0] * scale * geo.w / geo.undatedW;
        $('undated').style.top = `${Math.max(0, base - height - 24)}px`;
        $('undated').style.left = `${geo.undatedX + geo.undatedW / 2 + $('years').offsetLeft}px`;
    }

    /** The two sides are named once, at the line they belong to. Both words stand next to it, the numbers behind them. */
    function placeSides(letters, wanted, low) {
        const { state, look, fail } = page;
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
        const wordOf = (text, way = '') => make('span', { class: `word ${way}`.trim() }, text);
        const numberOf = direction => (bySide[direction] ? page.lettersLink(number(bySide[direction]), { direction }, { class: 'big' })
            : make('span', { class: 'zero' }, words.none));
        const outside = [];
        if (bySide[BETWEEN]) outside.push(page.lettersLink(`${words.between(viewpointName(m, state.persons[0]))}\u00a0${number(bySide[BETWEEN])}`, { direction: BETWEEN }, { class: 'between' }));
        if (bySide[OPEN]) outside.push(page.lettersLink(`${ownSender === bySide[OPEN] ? words.noRecipient : words.oneSided}\u00a0${number(bySide[OPEN])}`, { direction: OPEN }, { class: 'open' }));
        // On a phone the sides are too narrow for these links, they get a line below the figure
        document.getElementById('outside')?.remove();
        const below = isNarrow() && outside.length ? make('div', { id: 'outside', class: 'side' }, outside.splice(0)) : null;
        if (below) $('time').append(below);
        $('time').style.marginBottom = below ? `${below.offsetHeight}px` : '';
        const up = !look.side ? [] : look.one === 'to' ? [numberOf(TO), wordOf(words.to(name)), ...outside] : look.one === 'from' ? [numberOf(FROM), wordOf(words.from(name)), ...outside] : [numberOf(FROM), wordOf(words.from(name), 'above')];
        $('up').replaceChildren(...up);
        $('down').replaceChildren(...(look.one ? [] : [wordOf(received, 'below'), numberOf(TO), ...outside]));
        const { x1 } = geometry($('time').offsetWidth, page.wanted, Boolean(state.view));
        for (const id of ['up', 'down']) $(id).style.left = isNarrow() ? '' : `${x1 + 16}px`;
        hasOutside = bySide[BETWEEN] > 0;
        if (look.one || !look.side) return wanted;
        // As many of these links stand above the line as leave it closest to where the letters want it
        const place = above => { $('down').append(...outside); $('up').prepend(...outside.slice(0, above)); };
        const taken = m.pair && !state.view ? ENLARGE : 0;
        const lineFor = () => Math.max(taken + $('up').offsetHeight + 6, Math.min(low - 4 - $('down').offsetHeight, wanted));
        place(d3.least(d3.range(outside.length + 1), above => { place(above); return Math.abs(lineFor() - wanted); }));
        return lineFor();
    }

    function nameSides() {
        const { H, base, counts } = figure;
        $('up').style.bottom = `${H - base + (page.look.one ? 8 : 6)}px`;
        $('down').style.top = `${base + 4}px`;
        const lost = counts.up[0] + counts.down[0];
        const undated = lost ? page.lettersLink(number(lost), UNDATED, { id: 'undated', 'aria-label': `${lettersWord(lost)} ${undatedWord(m)}` }) : make('span', { id: 'undated', hidden: true });
        $('undated').replaceWith(undated);
        nameEnds();
        namePause(hasOutside);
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
            early && page.lettersLink(t.explorer.before(number(early), d0), inYears(first, d0 - 1), { class: counts.up[0] + counts.down[0] ? 'early above' : 'early' }),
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
    const isUndated = event => { const { geo, counts } = figure; return counts.up[0] + counts.down[0] > 0 && Math.abs(at(event) - geo.undatedX - geo.undatedW / 2) < geo.reach; };
    function tellYear(event) {
        const { look, state } = page, { counts } = figure, year = isUndated(event) ? undatedWord(m) : yearAt(event), slot = isUndated(event) ? 0 : year - m.span[0] + 1;
        const up = counts.up[slot] ?? 0, down = counts.down[slot] ?? 0, between = counts.between[slot] ?? 0, open = counts.open[slot] ?? 0, others = between + open;
        const words = t.explorer, name = look.side && viewpointName(m, state.persons[0]);
        const lines = !look.side ? [lettersWord(up)] : look.one === 'to' ? [`${number(up - others)} ${words.to(name)}`] : look.one === 'from' ? [`${number(up - others)} ${words.from(name)}`]
            : [`${number(up)} ${words.from(name)}`, `${number(down - others)} ${words.to(name)}`];
        if (between) lines.push(`${words.between(name)} ${number(between)}`);
        if (open) lines.push(`${words.oneSided} ${number(open)}`);
        page.tip([year, ...lines].join('\n'), event.clientX, event.clientY);
    }
    const ends = createEnds(page, { figure: () => figure, foot: FOOT });
    canvas.addEventListener('pointerdown', event => {
        const tile = tileAt(event);
        if (!tile && !isOnAxis(event) && !isUndated(event)) return;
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
        canvas.style.cursor = tile || isUndated(event) ? 'pointer' : isOnAxis(event) ? 'crosshair' : 'default';
        page.point(tile ? tile.i : null);
        if (tile) page.tip([letterDate(m.holding.letters[tile.i]), correspondents(m, tile.i, {}).replace(' → ', '\n→ '), placeName(m, tile.i)].join('\n'), event.clientX, event.clientY);
        else if (isOnAxis(event) || isUndated(event)) tellYear(event);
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
        else if (isUndated(event)) page.choose(UNDATED);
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
