// The table of coordinates on real letters, those of the Schuchardt archive without its coordinates.
// Places of receipt are checked by check_edition_copies.py, because the archive names none.
//   node --test verification/app/*.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { expandArchive } from '../../docs/app/js/archive.js';
import { openHolding } from '../../docs/app/js/holding.js';
import { locate } from '../../docs/app/js/places.js';

const read = path => JSON.parse(fs.readFileSync(new URL(`../../docs/${path}`, import.meta.url), 'utf8'));
const table = read('app/data/places.json'), { places, names, byName } = table;
const bare = () => {
    const data = expandArchive(read('data/hsa-compact.json'));
    for (const { place_sent: place } of data.letters) if (place) { delete place.lat; delete place.lon; }
    return data;
};
const archive = locate(bare(), table);
const placeOf = id => archive.letters.find(letter => letter.place_sent?.geonames_id === id).place_sent;
const near = ([lat, lon], wantedLat, wantedLon) => assert.ok(Math.abs(lat - wantedLat) < 0.1 && Math.abs(lon - wantedLon) < 0.1, `${lat} ${lon}`);

test('a town stands where it lies', () => {
    near([placeOf('2778067').lat, placeOf('2778067').lon], 47.07, 15.44);
    near([placeOf('2660646').lat, placeOf('2660646').lon], 46.2, 6.15);
});

test('a number that GeoNames has joined, and a canton written for its town', () => {
    near(places['8692920'], 51.87, 12.65);
    near(places['2659810'], 47.05, 8.31);
});

test('a country or region is named as an area and stands at no point', () => {
    for (const [id, code] of [['3575830', 'PCLI'], ['2762300', 'ADM1'], ['2763587', 'RGN']]) {
        assert.equal(placeOf(id).area, code);
        assert.equal(placeOf(id).lat, undefined);
    }
});

test('a number GeoNames does not know stays without coordinates', () => {
    assert.equal(placeOf('3203301').name, 'Brijuni');
    assert.equal(placeOf('3203301').lat, undefined);
});

test('the two numbers of Vienna become one place only with the table', () => {
    const viennas = data => [...openHolding(data).places.values()].filter(place => place.name === 'Wien').length;
    assert.equal(viennas(bare()), 2);
    assert.equal(viennas(archive), 1);
});

test('a place is known by the names of other editions, and by no name of another town', () => {
    assert.deepEqual(names['2660646'], ['Geneva', 'Genf', 'Genève']);
    for (const name of ['Vienna', 'Wien']) assert.ok(names['2761369'].includes(name));
    // A file names Gmunden with the number of Vienna
    assert.ok(!names['2761369'].includes('Gmunden'));
    assert.ok(Object.keys(names).every(id => places[id]));
});

test('a place without a number is found by a name that means one town', () => {
    assert.equal(byName.Leipzig, '2879139');
    // Frankfurt lies on the Main and on the Oder, Freiburg in Germany and in Switzerland
    for (const name of ['Frankfurt', 'Freiburg', 'Karlsbad']) assert.equal(byName[name], undefined);
    const data = bare(), letter = data.letters.find(({ place_sent: place }) => place?.geonames_id === '2879139');
    delete letter.place_sent.geonames_id;
    const { place_sent: place } = locate(data, table).letters[data.letters.indexOf(letter)];
    near([place.lat, place.lon], 51.34, 12.37);
    assert.equal(place.foundByName, '2879139');
    assert.equal(place.geonames_id, undefined);
    assert.ok(archive.letters.every(({ place_sent: other }) => !other?.geonames_id || !other.foundByName));
});
