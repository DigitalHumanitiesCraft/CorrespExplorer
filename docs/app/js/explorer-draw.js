// Draws letters by year: one axis for the large figure and for every row below it.
import { BETWEEN, FROM, GROUPS, OPEN, groupColour } from './explorer-model.js';

export const INK = '#14263d';
const QUIET = '#55636f';
export const PALE = '#d3dbe0';
const GRID = '#e3e9ed';
export const DIVIDER = '#9fb0bc';
export const FONT = '14px Inter, sans-serif';
const BOLD = '600 14px Inter, sans-serif';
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
 * letter as seen from one person, null puts all letters above the line, as `one` does for a single side.
 */
export function countYears(m, letters, { side = null, one = false, test = null } = {}) {
    const [first, last] = m.span ?? [0, -1];
    const slots = last - first + 2;
    const above = new Uint16Array(slots * GROUPS), below = new Uint16Array(slots * GROUPS);
    const others = new Uint16Array(slots), up = new Uint16Array(slots), down = new Uint16Array(slots);
    for (const i of letters) {
        if (test && !test(i)) continue;
        const slot = m.year[i] ? m.year[i] - first + 1 : 0;
        const at = side ? side[i] : FROM;
        const top = one || at === FROM;
        (top ? up : down)[slot]++;
        if (at === BETWEEN || at === OPEN) others[slot]++;
        else (top ? above : below)[slot * GROUPS + m.group[i]]++;
    }
    const highest = counts => { let max = 0; for (let slot = 1; slot < slots; slot++) if (counts[slot] > max) max = counts[slot]; return max; };
    // Letters without a year are no peak of any year, so they do not set the height
    return { sides: [above, below], others, up, down, one: one || !side, maxUp: highest(up), maxDown: highest(down) };
}

/** Bars above and below a line, stacked by colour group from the line outwards. Letters without a year stand
    apart as a wide low block of the same area per letter. A geometry without undatedX leaves them out. */
export function drawBars(g, m, counts, geo, base, k, pale) {
    const { x, w, undatedX, undatedW } = geo;
    const [first] = m.span;
    const gap = w > 5 ? 1 : w > 3 ? 0.5 : 0;
    g.save();
    g.beginPath();
    g.rect(geo.x0, -9999, geo.x1 - geo.x0, 29999);
    if (undatedX !== null) g.rect(undatedX, -9999, undatedW, 29999);
    g.clip();
    for (let slot = undatedX === null ? 1 : 0; slot < counts.up.length; slot++) {
        if (!counts.up[slot] && !counts.down[slot]) continue;
        const each = slot ? k : k * w / undatedW;
        const left = slot ? x(first + slot - 1) + gap / 2 : undatedX;
        const width = slot ? w - gap : undatedW;
        if (slot && (left + w < geo.x0 || left > geo.x1)) continue;
        for (const side of [0, 1]) {
            const sign = side ? 1 : -1;
            let at = base + sign;
            const put = (count, colour, hollow) => {
                if (!count) return;
                const h = Math.max(count * each, 0.7);
                const top = sign < 0 ? at - h : at;
                if (hollow && h > 2.5) { g.strokeStyle = colour; g.lineWidth = 1; g.strokeRect(left + 0.5, top + 0.5, width - 1, h - 1); }
                else { g.fillStyle = colour; g.fillRect(left, top, width, h); }
                at += sign * h;
            };
            if (pale) { put((side ? counts.down : counts.up)[slot], PALE); continue; }
            for (let part = 0; part < GROUPS; part++) put(counts.sides[side][slot * GROUPS + part], groupColour(m, part));
            // Letters between other people are outlined, they do not belong to the exchange of the person
            if (side === (counts.one ? 0 : 1)) put(counts.others[slot], INK, true);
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
    const dated = [...slots].filter(([key]) => key > 1);
    const cell = geo.w - Math.min(3, geo.w * 0.15);
    let columns = 1, size = 0;
    for (let c = 1; c <= 14; c++) {
        const fit = dated.reduce((least, [key, list]) => Math.min(least, room[key % 2] / Math.ceil(list.length / c)), Math.min(cell / c, MOST_PER_LETTER));
        if (fit > size) { size = fit; columns = c; }
    }
    if (size < small) return null;
    const placed = [];
    for (const [key, list] of slots) {
        const year = key >> 1, below = key % 2;
        const across = year ? columns : Math.max(1, Math.floor(geo.undatedW / size));
        // One letter alone stands in the middle of its year
        const left = year ? geo.x(year) + (geo.w - Math.min(columns, list.length) * size) / 2 : geo.undatedX;
        list.forEach((i, j) => {
            const row = Math.floor(j / across);
            placed.push({ i, x: left + (j % across) * size, y: below ? base + 2 + row * size : base - 2 - (row + 1) * size, size, on: isOn(i) });
        });
    }
    return placed;
}

export function drawTiles(g, m, placed, { side }, open) {
    for (const tile of placed) {
        const gap = tile.size > 7 ? 1.5 : 0.8, s = tile.size - gap;
        if (side && side[tile.i] > 1 && tile.on) { g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(tile.x + 0.5, tile.y + 0.5, s - 1, s - 1); }
        else { g.fillStyle = tile.on ? groupColour(m, m.group[tile.i]) : PALE; g.fillRect(tile.x, tile.y, s, s); }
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

export function grid(g, geo, y0, y1) {
    g.fillStyle = GRID;
    for (const year of yearTicks(geo)) g.fillRect(Math.round(geo.x(year)), y0, 1, y1 - y0);
}

/** Lines at round numbers of letters. A half too low for the common step gets the largest it holds. */
export function scaleLines(g, geo, base, k, up, down, format) {
    const step = ROUND.find(s => s * k > 44) ?? 1000;
    g.font = FONT; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const [limit, sign] of [[up, -1], [down, 1]]) {
        const first = limit >= step ? step : ROUND.findLast(value => value <= limit && value * k > 14);
        for (let value = first; value <= limit; value += step) {
            const y = Math.round(base + sign * (value * k + 1));
            // At the upper edge a number would be cut in half
            if (y < 9) break;
            g.fillStyle = GRID; g.fillRect(geo.x0, y, geo.x1 - geo.x0, 1);
            g.fillStyle = QUIET; g.fillText(format(value), geo.x0 - 8, y);
        }
    }
}

/** The years below the figure, the chosen first and last one in bold. */
export function axis(g, geo, y, chosen) {
    const middle = year => geo.x(year) + geo.w / 2;
    const ends = [...new Set(chosen || [])].filter(year => middle(year) > geo.x0 && middle(year) < geo.x1);
    g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = FONT; g.fillStyle = QUIET;
    for (const year of yearTicks(geo)) if (!ends.some(end => Math.abs(middle(end) - middle(year)) < 40)) g.fillText(year, middle(year), y);
    g.font = BOLD; g.fillStyle = INK;
    if (ends.length === 2 && middle(ends[1]) - middle(ends[0]) < 44) {
        g.textAlign = 'right'; g.fillText(ends[0], middle(ends[0]) + 8, y);
        g.textAlign = 'left'; g.fillText(ends[1], middle(ends[1]) - 2, y);
    } else for (const end of ends) g.fillText(end, middle(end), y);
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
