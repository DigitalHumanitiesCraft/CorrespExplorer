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
    return { european, located, projection, globe, beyond, circles, unit };
}

/** A part of the map as whole units of the projection, so that the address and the map draw the same edge. */
export const isInside = ([x0, y0, x1, y1], [x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

/** The numbers of the chosen places of a state, or null when no place is chosen. */
export function placeNumbers(m, geo, { places, around, beyond }) {
    if (beyond) {
        const [step, ...box] = beyond;
        return new Set(geo.circles(step).heads.filter(head => !isInside(box, [head.x, head.y])).flatMap(head => head.members));
    }
    if (!places.length) return null;
    if (around !== null) return new Set(geo.circles(around).of.get(m.placeAt.get(places[0]))?.members ?? placesOf(m, places[0]));
    return new Set(places.flatMap(word => placesOf(m, word)));
}
