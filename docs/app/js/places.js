// Coordinates for the places of a holding, from the table that preprocessing/build_place_table.py makes.
const TABLE = new URL('../data/places.json', import.meta.url);
let table, names = {};

/** Other names of a place, by which it is found as well: "Geneva" and "Genève" for "Genf". */
export const placeWords = place => (names[place?.geonames_id] || []).join('\n');

/** Gives each place its coordinates. A country or region gets none, it has no point to write from. */
export function locate(data, places) {
    const own = data.letters.flatMap(letter => [letter.place_sent, ...letter.places_received || []]);
    for (const place of [...own, ...Object.values(data.indices?.places || {})]) {
        const [lat, lon, area] = places[place?.geonames_id] || [];
        if (area) place.area = area;
        else if (lat !== undefined) Object.assign(place, { lat, lon });
    }
    return data;
}

/** Without the table the letters stay readable, and their places are listed instead of mapped. */
export async function withPlaces(data) {
    table ??= fetch(TABLE).then(response => {
        if (!response.ok) throw new Error(`places.json: ${response.status}`);
        return response.json();
    }).then(read => {
        names = read.names;
        return read;
    });
    try {
        return locate(data, (await table).places);
    } catch (error) {
        table = undefined;
        console.warn(error);
        return data;
    }
}
