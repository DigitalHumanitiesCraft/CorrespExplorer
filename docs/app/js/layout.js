// Where rows and marks stand. Pure functions, positions in steps of the grid and in pixels from the top.
import { chosenLetters, dayNumber, isChosen } from './holding.js';

export const ORDERS = ['count', 'share', 'first', 'last', 'pause', 'name'];

/** Rows that belong to a choice, in the chosen order. Chosen persons stand first and are always shown. */
export function orderedRows(holding, choice, order, compare) {
    const chosen = new Set(chosenLetters(holding, choice));
    // Beside a chosen person stand the other exchanges the remaining choice leaves, for comparison
    const others = choice.persons.length || choice.senders.length
        ? new Set(chosenLetters(holding, { ...choice, persons: [], senders: [] })) : chosen;
    const active = isChosen(choice);
    const rows = [];
    for (const row of holding.rows) {
        const count = active ? row.letters.reduce((n, i) => n + chosen.has(i), 0) : row.letters.length;
        const around = active ? row.letters.reduce((n, i) => n + others.has(i), 0) : count;
        const pinned = choice.persons.includes(row.below) || choice.persons.some(key => row.key.split('\n').includes(key));
        if (around || pinned) rows.push({ row, count, around, pinned });
    }
    const last = value => value ?? Infinity;
    const by = {
        count: (a, b) => b.count - a.count || b.around - a.around || b.row.letters.length - a.row.letters.length,
        share: (a, b) => b.count / b.row.letters.length - a.count / a.row.letters.length || b.count - a.count,
        first: (a, b) => last(a.row.first) - last(b.row.first),
        last: (a, b) => last(-b.row.last) - last(-a.row.last) || 0,
        pause: (a, b) => (b.row.pause?.days ?? 0) - (a.row.pause?.days ?? 0),
        name: () => 0
    }[order];
    rows.sort((a, b) => b.pinned - a.pinned || by(a, b) || compare(a.row.name, b.row.name));
    return { rows, chosen };
}

/** Free levels per column, so that no mark hides another. */
class Stack {
    levels = [];
    add(from, to, levels = 1) {
        let level = 0;
        for (let c = from; c <= to; c++) level = Math.max(level, this.levels[c] || 0);
        for (let c = from; c <= to; c++) this.levels[c] = level + levels;
        return level;
    }
    get height() { return this.levels.reduce((a, b) => Math.max(a, b || 0), 0); }
}

/**
 * One mark per dated letter. A column is a quarter, a letter dated to a year takes four columns.
 * It is two levels high, because a frame needs room to be seen as empty.
 * Chosen letters stand next to the line, so that their number can be seen as one bar.
 */
export function rowMarks(holding, row, chosen) {
    // Most rows hold no chosen letter and look the same after every choice, so their marks are kept
    if (row.letters.some(letter => chosen.has(letter))) return stackMarks(holding, row, chosen);
    if (!unchosen.has(row)) unchosen.set(row, stackMarks(holding, row, chosen));
    return unchosen.get(row);
}

const unchosen = new WeakMap();

function stackMarks(holding, row, chosen) {
    const firstYear = holding.years.min;
    const marks = [];
    row.letters.forEach((letter, n) => {
        const { period } = holding.facts[letter];
        if (!period) return;
        const date = holding.letters[letter].date;
        const year = Number(date.slice(0, 4));
        const month = date.length > 4 ? Number(date.slice(5, 7)) : null;
        const column = (year - firstYear) * 4 + (month ? Math.floor((month - 1) / 3) : 0);
        const exact = period.end === period.start;
        marks.push({ letter, above: row.isAbove[n], column, columns: month ? 1 : 4, levels: exact ? 1 : 2, exact, chosen: chosen.has(letter), start: period.start });
    });
    marks.sort((a, b) => b.exact - a.exact || a.columns - b.columns || b.chosen - a.chosen || a.start - b.start);
    const above = new Stack();
    const below = new Stack();
    for (const mark of marks) mark.level = (mark.above ? above : below).add(mark.column, mark.column + mark.columns - 1, mark.levels);
    return { marks, above: above.height, below: below.height };
}

export const ROW = { minAbove: 18, minBelow: 22, gap: 6, pinnedGap: 26 };

/**
 * Height and position of every row. The height depends on its fullest quarter and never cuts a letter.
 * nameLine is the room above the marks for the name, where there is none beside them.
 */
export function placeRows(holding, rows, chosen, step, nameLine = 0, gap = ROW.gap) {
    let y = 4;
    return rows.map((entry, i) => {
        const marks = rowMarks(holding, entry.row, chosen);
        const above = nameLine + Math.max(nameLine ? 4 : ROW.minAbove, marks.above * step + 3);
        const below = Math.max(nameLine ? 6 : ROW.minBelow, marks.below * step + 3);
        if (i && rows[i - 1].pinned && !entry.pinned) y += ROW.pinnedGap;
        const placed = { ...entry, ...marks, top: y, line: y + above, height: above + below };
        y += above + below + gap;
        return placed;
    });
}

const AROUND = 21;

/** The days around one letter: three weeks on both sides, or the whole month or year it is dated to. */
export function daysAround(holding, number) {
    const { period } = holding.facts[number];
    if (!period) return null;
    const wide = period.end - period.start > 60;
    return { from: period.start - (wide ? 0 : AROUND), to: period.end + (wide ? 0 : AROUND) };
}

/** Rows with the letters of these days, the exchange of the open letter first, then by nearness. */
export function rowsOfDays(holding, number, window, nameLine = 0) {
    const own = holding.facts[number].period;
    const distance = p => (p.end < own.start ? own.start - p.end : p.start > own.end ? p.start - own.end : 0);
    const rows = [];
    let y = 4;
    for (const row of holding.rows) {
        const marks = [];
        row.letters.forEach((letter, n) => {
            const { period } = holding.facts[letter];
            if (!period || period.end < window.from || period.start > window.to) return;
            // A letter dated to a year says nothing about these weeks. It is counted apart.
            if (period.end - period.start > 60 && letter !== number) return;
            marks.push({
                letter, above: row.isAbove[n], exact: period.start === period.end, chosen: letter === number,
                column: Math.max(period.start, window.from), end: Math.min(period.end, window.to), start: period.start
            });
        });
        if (marks.length) rows.push({ row, marks, pinned: marks.some(m => m.chosen), distance: Math.min(...marks.map(m => distance(holding.facts[m.letter].period))) });
    }
    rows.sort((a, b) => b.pinned - a.pinned || a.distance - b.distance || b.marks.length - a.marks.length);
    return rows.map((entry, i) => {
        const above = new Stack();
        const below = new Stack();
        entry.marks.sort((a, b) => b.exact - a.exact || a.start - b.start);
        for (const mark of entry.marks) mark.level = (mark.above ? above : below).add(mark.column - window.from, mark.end - window.from);
        const up = nameLine + Math.max(1, above.height) * DAY_MARK.step + 2;
        const down = Math.max(1, below.height) * DAY_MARK.step + 2;
        if (i && rows[i - 1].pinned && !entry.pinned) y += ROW.pinnedGap;
        const placed = { ...entry, count: entry.marks.length, top: y, line: y + up, height: up + down };
        y += up + down + ROW.gap;
        return placed;
    });
}
export const DAY_MARK = { step: 18, height: 16 };

/** Letters of the same time that are dated only to a year and therefore stand on no day. */
export function yearOnly(holding, window, number) {
    return holding.facts.flatMap(({ period }, i) =>
        (period && i !== number && period.end - period.start > 60 && period.start <= window.to && period.end >= window.from ? [i] : []));
}

export const yearStart = year => dayNumber(`${String(year).padStart(4, '0')}-01-01`);
