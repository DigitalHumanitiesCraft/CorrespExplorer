// Lays the people along time, the most letters nearest to the axis. The thickness in a year is the number
// of letters of that year, on one scale for all. Of two named persons the one with more letters always
// lies nearer to the axis, because readers take the height for a rank, or less than a line of text farther from it. In every year all those without a name
// lie beyond the named ones.
export const GAP = 5;   // px between a name and the first letter of its form
const AIR = 7;          // px at least between a name and every other form, so more than to its own
const NAME_PAD = 1.2;   // px beside a form with a name
const TIE = 3;          // px between a form and the name that stands on it
export const LEVEL = 20; // px that still read as the same height
const ROUNDS = 8;       // halvings in the search for the scale

/** A year with one letter stays visible. */
export const thickness = (letters, scale, least) => letters ? Math.max(least, letters * scale) : 0;

/** The people of a period by the number of their letters in it. */
export function ranked(people, from, to) {
    const list = [];
    for (const person of people) {
        if (person.from === null || person.from > to || person.to < from) continue;
        let n = 0, first = null, end = null;
        for (let year = Math.max(person.from, from); year <= Math.min(person.to, to); year++) {
            const letters = person.at(year);
            if (!letters) continue;
            n += letters;
            first ??= year;
            end = year;
        }
        if (n) list.push({ person, n, first, end });
    }
    return list.sort((a, b) => b.n - a.n);
}

/**
 * Places everybody at one scale, or returns null when they do not fit.
 *
 * list: from ranked(). options: from, to; along: px of the time axis; height; clear: [[left, right, height]]
 * in px kept free farthest from the axis; size(person, n): {along, across} of the name in px; names: how many
 * get one; scale: px per letter; least: px of one letter; pad: px beside a form without a name; spare: px left
 * of the axis open to names; mark: {i, along, across(scale)} the bracket of the scale beside a form.
 *
 * Returns Map(index of the person -> {c: distance from the axis, side: -1 name before the form, 2 name on
 * it, 0 none, up: distance of that name, start: year where it begins, first, end, n}).
 */
export function place(list, options) {
    const { from, to, along, height, clear, scale, least, mark } = options;
    const columns = to - from + 1, px = along / columns, spare = Math.floor(options.spare / px);
    const floor = new Float32Array(columns), taken = [], placed = new Map();
    const room = Array.from({ length: columns }, (_, c) => height - Math.max(0,
        ...clear.map(([left, right, high]) => (c + 1) * px > left && c * px < right ? high : 0)));
    const inside = (a, b) => [Math.max(0, a), Math.min(columns - 1, b)];
    const highest = (a, b) => {
        let top = 0;
        for (let [c, end] = inside(a, b); c <= end; c++) top = Math.max(top, floor[c]);
        return top;
    };
    /** Takes the columns up to a height, and says whether that is still on the page. */
    const raise = (a, b, top) => {
        let fits = true;
        for (let [c, end] = inside(a, b); c <= end; c++) {
            floor[c] = Math.max(floor[c], top);
            if (top > room[c]) fits = false;
        }
        return fits;
    };

    let last = 0;
    for (const [rank, { person, n, first, end }] of list.entries()) {
        const a = first - from, b = end - from, named = rank < options.names, pad = named ? NAME_PAD : options.pad;
        // Half the thickness in each year, asked for again and again below
        const halves = Float64Array.from({ length: b - a + 1 }, (_, i) => thickness(person.at(first + i), scale, least) / 2 + pad);
        const half = c => halves[c - a];
        let c = named ? Math.max(0, last - LEVEL) : 0;
        for (let i = a; i <= b; i++) c = Math.max(c, floor[i] + half(i));

        if (!named) {
            // Beyond the named ones the small forms share the space: the nearest that is free in all their years
            for (let moved = true; moved;) {
                moved = false;
                for (let i = a; i <= b; i++) for (const [low, high] of (taken[i] ??= [])) {
                    if (c <= low - half(i) || c >= high + half(i)) continue;
                    c = high + half(i);
                    moved = true;
                }
            }
            for (let i = a; i <= b; i++) {
                taken[i].push([c - half(i), c + half(i)]);
                if (c + half(i) > room[i]) return null;
            }
            placed.set(person.i, { c, side: 0, up: 0, start: first, first, end, n });
            continue;
        }

        let side = -1, up = 0, x, fits = true;
        const bracket = mark?.i === person.i
            ? [b + 1, b + Math.ceil(mark.along / px), mark.across(scale) / 2 + 3] : null;
        if (bracket) c = Math.max(c, highest(bracket[0], bracket[1]) + bracket[2]);
        // The name stands before the first letter, at the head of the row. Only where the page has no room
        // there it stands on the form, tied to the first letter.
        const size = options.size(person, n), wide = Math.ceil((size.along + GAP) / px), air = Math.ceil(AIR / px);
        if (a - wide >= -spare) {
            x = a - wide;
            c = Math.max(c, highest(x - air, a - 1) + size.across / 2 + AIR);
            fits = raise(x - air, a - 1, c + size.across / 2 + AIR);
        } else {
            side = 2;
            x = Math.max(-spare, Math.min(a, columns - wide));
            for (let i = Math.max(x, a); i <= Math.min(b, x + wide); i++) up = Math.max(up, half(i));
            up += TIE;
            c = Math.max(c, highest(x - air, x + wide + air) - up + AIR);
            fits = raise(x - air, x + wide + air, c + up + size.across + AIR);
        }
        for (let i = a; i <= b; i++) fits = raise(i, i, c + half(i)) && fits;
        if (bracket) fits = raise(bracket[0], bracket[1], c + bracket[2]) && fits;
        if (!fits) return null;
        last = Math.max(last, c);
        placed.set(person.i, { c, side, up, start: x + from, first, end, n });
    }
    return placed;
}

/** The largest scale at which everybody fits. Rather fewer names than forms without weight: `enough` is the
    scale that must be reached while more than eight names are left. */
export function fit(list, options) {
    for (let names = options.names; ; names--) {
        let low = 0, high = options.scale, best = null;
        for (let round = 0; round < ROUNDS; round++) {
            const scale = round ? (low + high) / 2 : names > 8 ? options.enough : .002;
            const placed = place(list, { ...options, names, scale });
            if (placed) { best = placed; low = scale; } else if (round) high = scale; else break;
        }
        if (best || !names) return { at: best ?? new Map(), scale: low };
    }
}
