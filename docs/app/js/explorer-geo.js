// Where the places of a holding lie on the plane of the map, and which of them stand in one circle there.
// Circles follow from the holding and a step of the scale alone, not from the window, so an address can
// name one by a place and the step and means the same letters on every screen. Uses the global d3.
import { placesOf } from './explorer-model.js';

/** Pixels per unit of the projection at step 0. */
export const BASE = 700;
/** The circles of the overview of the earth, a step of its own. */
export const EARTH = 'earth';
const EUROPE = { west: -11, east: 32, south: 35, north: 62 };
const MOSTLY = 0.7;
/** The largest radius the joining of places reckons with. The map draws its circles close to this size. */
const LARGEST = 14;
const LEAST = 2.1;

const inEurope = ([lon, lat]) => lon > EUROPE.west && lon < EUROPE.east && lat > EUROPE.south && lat < EUROPE.north;
/** The step of the scale k, two steps double it. */
export const stepOf = k => Math.round(2 * Math.log2(k / BASE));

export function createGeo(m) {
    const located = m.places.map((place, p) => ({ p, count: place.letters.length, at: place.at })).filter(({ at, count }) => at && count);
    const letters = list => list.reduce((sum, { count }) => sum + count, 0);
    // Letters mostly from Europe stand on a map made for it, others on the usual map of the world
    const european = letters(located.filter(({ at }) => inEurope(at))) >= letters(located) * MOSTLY;
    const projection = () => (european ? d3.geoConicConformal().parallels([40, 58]).rotate([-12, 0]) : d3.geoMercator().rotate([-11, 0])).scale(BASE).translate([0, 0]);
    const flat = projection().precision(0);
    for (const place of located) place.xy = flat(place.at);
    located.sort((a, b) => b.count - a.count || a.p - b.p);
    // Places that only received letters, by the number of these
    const arrived = new Map();
    if (m.ways) for (const goals of m.goalsOf) for (const p of goals) if (!m.places[p].letters.length && m.places[p].at) arrived.set(p, (arrived.get(p) || 0) + 1);
    const goals = [...arrived].map(([p, count]) => ({ p, count, at: m.places[p].at, xy: flat(m.places[p].at) })).sort((a, b) => b.count - a.count || a.p - b.p);
    const unit = located[0]?.count ?? 1;
    const globe = d3.geoNaturalEarth1().rotate([-10, 0]).scale(1).translate([0, 0]);
    const beyond = p => european && Boolean(m.places[p].at) && !inEurope(m.places[p].at);
    const cache = new Map();

    /** Places that would lie on a larger circle at this step are counted in it, largest first. */
    function circles(step) {
        if (cache.has(step)) return cache.get(step);
        const earth = step === EARTH;
        const f = earth ? 80 : 2 ** (step / 2);
        const radius = count => Math.max(LEAST, Math.sqrt(count / unit) * LARGEST);
        const heads = [];
        for (const place of located) {
            if (earth && !beyond(place.p)) continue;
            const [x, y] = earth ? globe(place.at) : place.xy;
            const own = radius(place.count);
            const near = own < 4 ? own : 0;
            const head = heads.find(k => Math.hypot(k.x - x, k.y - y) * f < k.r + near);
            if (head) { head.members.push(place.p); head.count += place.count; head.r = radius(head.count); }
            else heads.push({ p: place.p, x, y, count: place.count, r: own, members: [place.p] });
        }
        const of = new Map(heads.flatMap(head => head.members.map(p => [p, head])));
        cache.set(step, { heads, of });
        return cache.get(step);
    }
    /** Where ways begin and end at this step: the circles, and rings for the places that only received letters. A place on a circle belongs to it. */
    const ends = new Map();
    function endsOf(step) {
        if (ends.has(step)) return ends.get(step);
        const { heads, of } = circles(step), f = 2 ** (step / 2), rings = [], known = new Map(of);
        for (const { p, count, xy: [x, y] } of goals) {
            const r = Math.max(LEAST, Math.sqrt(count / unit) * LARGEST), near = k => Math.hypot(k.x - x, k.y - y) * f < k.r + (r < 4 ? r : 0);
            const ring = heads.find(near) ?? rings.find(near) ?? { p, x, y, count: 0, r, members: [], isRing: true };
            if (ring.isRing && !ring.members.length) rings.push(ring);
            if (ring.isRing) { ring.members.push(p); ring.count += count; }
            known.set(p, ring);
        }
        ends.set(step, { rings, of: known });
        return ends.get(step);
    }
    return { european, located, goals, endsOf, projection, globe, beyond, circles, unit };
}

/** A part of the map as whole units of the projection, so that the address and the map draw the same edge. */
export const isInside = ([x0, y0, x1, y1], [x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

/** A chosen place as it stands in an address: its key or a group, and for a circle also the step of the map, "2950159@1". */
export function readPlace(m, word) {
    if (m.placeAt.has(word)) return { key: m.places[m.placeAt.get(word)].key, around: null };
    const [, name, step] = word.match(/^(.+)@(earth|-?\d{1,2})$/) || [], place = m.places[m.placeAt.get(name)];
    if (!place?.at) return { key: place?.key ?? name ?? word, around: null };
    return { key: place.key, around: step === EARTH ? EARTH : Number(step) };
}

/** The numbers of the chosen places of a state, or null when no place is chosen. */
export function placeNumbers(m, geo, { places, beyond }) {
    if (!places.length && !beyond) return null;
    const numbers = places.flatMap(word => {
        const { key, around } = readPlace(m, word);
        return (around !== null && geo.circles(around).of.get(m.placeAt.get(key))?.members) || placesOf(m, key);
    });
    if (beyond) {
        const [step, ...box] = beyond;
        for (const head of geo.circles(step).heads) if (!isInside(box, [head.x, head.y])) numbers.push(...head.members);
    }
    return new Set(numbers);
}

/** Between the two places of a way as it stands in an address, "2657896~2811204@1". Without the first it is every letter to the second. */
const WAY = '~';
export const wayTo = (from, to) => `${from ?? ''}${WAY}${to}`;
/** The two ends of a way, or null where the holding does not have them. A key can hold the sign itself, so every split is tried. */
export function readWay(m, word) {
    for (let at = word.indexOf(WAY); at >= 0; at = word.indexOf(WAY, at + 1)) {
        const [from, to] = [word.slice(0, at), word.slice(at + 1)].map(part => part && readPlace(m, part));
        if (to && m.placeAt.has(to.key) && (!from || m.placeAt.has(from.key))) return { from: from || null, to };
    }
    return null;
}

/** The numbers behind the chosen ways of a state, or null when none is chosen. */
function wayNumbers(m, geo, { ways }) {
    if (!ways.length) return null;
    /** A place, or all places of its circle or ring. */
    const all = ({ key, around }) => {
        const p = m.placeAt.get(key), { of } = geo.endsOf(Number.isInteger(around) ? around : 0);
        return new Set(Number.isInteger(around) && of.has(p) ? [...of].filter(([, end]) => end === of.get(p)).map(([other]) => other) : [p]);
    };
    return ways.map(word => { const way = readWay(m, word); return way ? { from: way.from && all(way.from), to: all(way.to) } : { lacks: word }; });
}

/** A state with the numbers of what its words mean on the map. */
export const withNumbers = (m, geo, state) => ({ ...state, placeNumbers: placeNumbers(m, geo, state), wayNumbers: wayNumbers(m, geo, state) });
