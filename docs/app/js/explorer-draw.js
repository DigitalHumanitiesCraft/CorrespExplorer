// Draws letters by year: one axis for the large figure and for every row below it.
import { BETWEEN, FROM, GROUPS, OPEN, REST_COLOUR, REST_GROUP, UNKNOWN_GROUP, groupColour } from './explorer-model.js';

export const INK = '#14263d';
export const QUIET = '#55636f';
export const PALE = '#d3dbe0';
const GRID = '#e3e9ed';
export const DIVIDER = '#9fb0bc';
export const FONT = '14px Inter, sans-serif';
const ROUND = [1, 2, 5, 10, 20, 50, 100, 200, 500];
/** Letters never become larger than this, so that three letters do not fill the page. */
export const MOST_PER_LETTER = 22;

/** Clears a canvas of this size and gives its context in CSS pixels. */
export function prepare(canvas, w, h) {
    const ratio = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
    }
    const g = canvas.getContext('2d');
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    return g;
}

/**
 * Letters per side, year and colour group, index 0 for letters without a year. `side` gives the side of a
 * letter as seen from one person, null puts all letters above the line, as `one` does for a single side. Letters
 * between other people belong to neither side and are counted apart.
 */
export function countYears(m, letters, { side = null, one = false, test = null } = {}) {
    const [first, last] = m.span ?? [0, -1];
    const slots = last - first + 2;
    const above = new Uint16Array(slots * GROUPS), below = new Uint16Array(slots * GROUPS);
    const between = new Uint16Array(slots), open = new Uint16Array(slots), up = new Uint16Array(slots), down = new Uint16Array(slots);
    for (const i of letters) {
        if (test && !test(i)) continue;
        const slot = m.year[i] ? m.year[i] - first + 1 : 0;
        const at = side ? side[i] : FROM;
        if (at === BETWEEN) { between[slot]++; continue; }
        if (at === OPEN) { open[slot]++; continue; }
        const top = one || at === FROM;
        (top ? up : down)[slot]++;
        (top ? above : below)[slot * GROUPS + m.group[i]]++;
    }
    const highest = counts => { let max = 0; for (let slot = 1; slot < slots; slot++) if (counts[slot] > max) max = counts[slot]; return max; };
    // Letters without a year are no peak of any year, so they do not set the height
    return { sides: [above, below], between, open, up, down, one: one || !side, maxUp: highest(up), maxDown: highest(down) };
}

/** The two colours a small row keeps, those of most of its letters. More would be too many for its few pixels. */
export function mainGroups(m, letters) {
    const counts = new Array(GROUPS).fill(0);
    for (const i of letters) counts[m.group[i]]++;
    return d3.range(REST_GROUP).filter(g => counts[g]).sort((a, b) => counts[b] - counts[a]).slice(0, 2);
}

/** Bars above and below a line, stacked by colour group from the line outwards. Letters without a year have no
    place in it. With `kept` only these groups have their colour, the others join the grey of the remaining values.
    Two greys side by side were not told apart. */
export function drawBars(g, m, counts, geo, base, k, { pale = false, kept = null } = {}) {
    const { x, w } = geo, [first] = m.span;
    const gap = w > 5 ? 1 : w > 3 ? 0.5 : 0;
    g.save();
    g.beginPath();
    g.rect(geo.x0, -9999, geo.x1 - geo.x0, 29999);
    g.clip();
    for (let slot = 1; slot < counts.up.length; slot++) {
        if (!counts.up[slot] && !counts.down[slot]) continue;
        const left = x(first + slot - 1) + gap / 2;
        if (left + w < geo.x0 || left > geo.x1) continue;
        for (const side of [0, 1]) {
            const sign = side ? 1 : -1;
            let at = base + sign, others = 0;
            const put = (count, colour) => {
                if (!count) return;
                const h = Math.max(count * k, 0.7);
                g.fillStyle = colour;
                g.fillRect(left, sign < 0 ? at - h : at, w - gap, h);
                at += sign * h;
            };
            if (pale) { put((side ? counts.down : counts.up)[slot], PALE); continue; }
            for (let part = 0; part < GROUPS; part++) {
                const count = counts.sides[side][slot * GROUPS + part];
                if (part === UNKNOWN_GROUP) put(others, REST_COLOUR);
                if (kept && part !== UNKNOWN_GROUP && !kept.includes(part)) others += count;
                else put(count, groupColour(m, part));
            }
        }
    }
    g.restore();
}

/** One tile per letter, as large as the busiest year allows, or null when they would be too small to point at. */
export function tiles(m, letters, { side, one }, geo, base, room, isOn, small = 3.4) {
    const slots = new Map();
    for (const i of letters) {
        const below = side && !one && side[i] !== FROM ? 1 : 0;
        const key = m.year[i] * 2 + below;
        if (!slots.has(key)) slots.set(key, []);
        slots.get(key).push(i);
    }
    const cell = geo.w - Math.min(3, geo.w * 0.15);
    let columns = 1, size = 0;
    for (let c = 1; c <= 14; c++) {
        const fit = [...slots].reduce((least, [key, list]) => Math.min(least, room[key % 2] / Math.ceil(list.length / c)), Math.min(cell / c, MOST_PER_LETTER));
        if (fit > size) { size = fit; columns = c; }
    }
    if (size < small) return null;
    const placed = [];
    for (const [key, list] of slots) {
        const year = key >> 1, below = key % 2;
        // One letter alone stands in the middle of its year
        const left = geo.x(year) + geo.w / 2 - Math.min(columns, list.length) * size / 2;
        list.forEach((i, j) => {
            const row = Math.floor(j / columns);
            placed.push({ i, x: left + (j % columns) * size, y: below ? base + 2 + row * size : base - 2 - (row + 1) * size, size, on: isOn(i) });
        });
    }
    return placed;
}

export function drawTiles(g, m, placed, open) {
    for (const tile of placed) {
        const gap = tile.size > 7 ? 1.5 : 0.8, s = tile.size - gap;
        g.fillStyle = tile.on ? groupColour(m, m.group[tile.i]) : PALE;
        g.fillRect(tile.x, tile.y, s, s);
    }
    const mine = placed.find(tile => tile.i === open);
    if (!mine) return;
    const s = mine.size - (mine.size > 7 ? 1.5 : 0.8);
    g.fillStyle = INK; g.fillRect(mine.x - 4, mine.y - 4, s + 8, s + 8);
    g.fillStyle = '#fff'; g.fillRect(mine.x - 2, mine.y - 2, s + 4, s + 4);
    g.fillStyle = groupColour(m, m.group[mine.i]); g.fillRect(mine.x, mine.y, s, s);
}

export function yearTicks(geo) {
    const step = [1, 2, 5, 10, 20, 50].find(s => geo.w * s > 52) ?? 100;
    const ticks = [];
    for (let year = Math.ceil(geo.d0 / step) * step; year <= geo.d1 - 0.5; year += step) ticks.push(year);
    return ticks;
}

/** The time without letters as a bracket above them, with lines down to the axis. */
export function markPause(g, geo, from, to, y, base) {
    const [left, right] = [from, to].map(year => Math.round(geo.x(year)));
    g.fillStyle = DIVIDER;
    for (const x of [left, right]) g.fillRect(x, y, 1, base - y);
    g.fillStyle = INK;
    g.fillRect(left, y, right - left + 1, 1.5);
    for (const x of [left, right]) g.fillRect(x, y - 4, 1.5, 9);
}

export function grid(g, geo, y0, y1) {
    g.fillStyle = GRID;
    for (const year of yearTicks(geo)) g.fillRect(Math.round(geo.x(year)), y0, 1, y1 - y0);
}

/** Lines at round numbers of letters. A half too low for the common step gets the largest it holds. */
export function scaleLines(g, geo, base, k, up, down, format) {
    const step = ROUND.find(s => s * k > 44) ?? 1000;
    g.font = FONT; g.textAlign = 'right'; g.textBaseline = 'middle';
    // A side too low for the first step has a smaller number, and the other side has it too, so that one scale is seen
    const lowest = Math.min(...[up, down].filter(limit => limit).map(limit => (limit >= step ? step : ROUND.findLast(value => value <= limit && value * k > 14) ?? step)));
    for (const [limit, sign] of [[up, -1], [down, 1]]) {
        for (const value of [...(lowest < step ? [lowest] : []), ...d3.range(step, limit + 1, step)].filter(one => one <= limit)) {
            const y = Math.round(base + sign * (value * k + 1));
            // At the upper edge a number would be cut in half
            if (y < 9) break;
            g.fillStyle = GRID; g.fillRect(geo.x0, y, geo.x1 - geo.x0, 1);
            g.fillStyle = QUIET; g.fillText(format(value), geo.x0 - 8, y);
        }
    }
}

/** The years below the figure, without those that would stand under one of the `taken` middles. */
export function axis(g, geo, y, taken) {
    g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = FONT; g.fillStyle = QUIET;
    for (const year of yearTicks(geo)) {
        const middle = geo.x(year) + geo.w / 2;
        if (!taken.some(x => Math.abs(x - middle) < 44)) g.fillText(year, middle, y);
    }
}

/** One line of the scale at the fuller side of a row, unless its number would stand in the `taken` part of the height. */
export function rowScale(g, geo, base, k, up, down, taken) {
    const value = ROUND.findLast(v => v <= Math.max(up, down));
    const y = Math.round(base + (up >= down ? -1 : 1) * (value * k + 1));
    if (!value || value * k < 9 || y < 9 || (taken && y > taken[0] && y < taken[1])) return false;
    g.fillStyle = GRID; g.fillRect(geo.x0, y, geo.x1 - geo.x0, 1);
    g.font = FONT; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = QUIET; g.fillText(value, geo.x0 - 8, y);
    return true;
}
