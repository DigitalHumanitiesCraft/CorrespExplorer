// Places of a letter list as plain data, for the map, the places by years and the place list: which
// places a letter names in which role, how many letters a view cannot place, and what tells two
// entries of the same name apart. No DOM and no state.

import { axisYear, isKnownPlace, isMultiYearSpan, letterRecipients, letterSenders, placeCoordinates, placeKey } from './utils.js';

/**
 * The two roles of a place: letters are sent from it or received at it. `filter` names the filter of
 * the state manager for the letters of one place, `persons` the side of the letter that is there.
 */
export const PLACE_ROLES = {
    sent: { filter: 'place', persons: letterSenders, one: 'Absendeort', many: 'Absendeorte', dative: 'Absendeorten' },
    received: { filter: 'receiving', persons: letterRecipients, one: 'Empfangsort', many: 'Empfangsorte', dative: 'Empfangsorten' }
};

/**
 * The known places of a letter in one role, each once. A letter has one sending place and can name
 * several receiving places; it then counts at each of them.
 * @param {Object} letter
 * @param {'sent'|'received'} [role]
 * @returns {Map<string, Object>} by placeKey
 */
export function letterPlaces(letter, role = 'sent') {
    const places = new Map();
    for (const place of role === 'received' ? letter.places_received || [] : [letter.place_sent]) {
        const key = isKnownPlace(place) ? placeKey(place) : null;
        if (key && !places.has(key)) places.set(key, place);
    }
    return places;
}

/**
 * Letters per place and year. A letter counts at its place also without a year: every place carries
 * the letters no year holds and those of a span over several years, as the year view keeps them
 * apart, so its years and these two add up to its count.
 * @param {Array} letters
 * @param {'sent'|'received'} [role]
 * @returns {{places: Array<{key: string, name: string, count: number, years: Map<number, number>, withoutYear: number, spans: number}>,
 *   withoutPlace: number, severalPlaces: number, yearMin: number|null, yearMax: number|null}}
 *   places by count, then by name
 */
export function aggregatePlaceYears(letters, role = 'sent') {
    const byKey = new Map();
    let withoutPlace = 0;
    let severalPlaces = 0;
    let yearMin = null;
    let yearMax = null;
    for (const letter of letters) {
        const named = letterPlaces(letter, role);
        if (named.size === 0) {
            withoutPlace++;
            continue;
        }
        if (named.size > 1) severalPlaces++;
        const year = axisYear(letter);
        if (year !== null) {
            yearMin = yearMin === null ? year : Math.min(yearMin, year);
            yearMax = yearMax === null ? year : Math.max(yearMax, year);
        }
        for (const [key, { name }] of named) {
            if (!byKey.has(key)) byKey.set(key, { key, name: name || key, count: 0, years: new Map(), withoutYear: 0, spans: 0 });
            const place = byKey.get(key);
            place.count++;
            if (year !== null) place.years.set(year, (place.years.get(year) || 0) + 1);
            else if (isMultiYearSpan(letter)) place.spans++;
            else place.withoutYear++;
        }
    }
    const places = [...byKey.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
    return { places, withoutPlace, severalPlaces, yearMin, yearMax };
}

/**
 * The letters a map leaves out, by the reason: no known place in this role, or only places without
 * coordinates
 * @param {Array} letters
 * @param {Object} placesIndex - dataIndices.places, the fallback for coordinates
 * @param {'sent'|'received'} [role]
 * @returns {{withoutPlace: Array, withoutCoordinates: Array}}
 */
export function lettersOffMap(letters, placesIndex, role = 'sent') {
    const withoutPlace = [];
    const withoutCoordinates = [];
    for (const letter of letters) {
        const named = [...letterPlaces(letter, role).values()];
        if (named.length === 0) withoutPlace.push(letter);
        else if (!named.some(place => placeCoordinates(place, placesIndex))) withoutCoordinates.push(letter);
    }
    return { withoutPlace, withoutCoordinates };
}

const hintsOf = new WeakMap();

/**
 * What tells places of the same name apart, for every place that shares its name with another entry
 * of the holding: the GeoNames number, or that the source gives none. The tool does not merge them.
 * @param {Array} letters - all letters of the holding; the result is kept per array
 * @returns {Map<string, string>} by placeKey
 */
export function placeHints(letters) {
    if (hintsOf.has(letters)) return hintsOf.get(letters);
    const byName = new Map();
    for (const letter of letters) {
        for (const role of Object.keys(PLACE_ROLES)) {
            for (const [key, place] of letterPlaces(letter, role)) {
                const name = place.name || key;
                if (!byName.has(name)) byName.set(name, new Map());
                byName.get(name).set(key, place.geonames_id ? `GeoNames ${place.geonames_id}` : 'ohne Kennung');
            }
        }
    }
    const hints = new Map([...byName.values()].filter(entries => entries.size > 1).flatMap(entries => [...entries]));
    hintsOf.set(letters, hints);
    return hints;
}
