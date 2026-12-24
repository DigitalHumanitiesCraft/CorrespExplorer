// Test Suite: places of a holding by role, their years, what a map leaves out and the extent it opens on

import { parseCMIF } from '../cmif-parser.js';
import { assert } from './test-runner.js';
import { aggregatePlaceYears, letterPlaces, lettersOffMap, placeHints } from '../place-model.js';
import { aggregateLettersByPlace, mapExtent } from '../views/map-view.js';
import { countLettersByPlace } from '../views/places-view.js';

let hsa = null;
const holding = async () => (hsa ||= await (await fetch('data/hsa-letters.json')).json());
const rowSum = place => [...place.years.values()].reduce((sum, n) => sum + n, 0) + place.withoutYear + place.spans;

export const PlaceModelTests = {
    name: 'Orte und Jahre',

    setup() {},

    tests: [
        {
            name: 'aggregatePlaceYears: Jahre, ohne Jahr und Spannen ergeben je Ort seine Briefe, mit den ortlosen alle Briefe',
            async run() {
                const uncertain = (await parseCMIF('data/test-uncertainty.xml')).letters;
                for (const letters of [uncertain, (await holding()).letters]) {
                    const { places, withoutPlace } = aggregatePlaceYears(letters);
                    assert(places.every(place => rowSum(place) === place.count), 'Summe je Ort');
                    const sum = places.reduce((n, place) => n + place.count, withoutPlace);
                    assert(sum === letters.length, `Summe ${sum} statt ${letters.length}`);
                    assert(places.every((place, i) => i === 0 || places[i - 1].count >= place.count), 'Orte nach Briefzahl absteigend');
                }
                const { places } = aggregatePlaceYears(uncertain);
                assert(places.some(place => place.withoutYear > 0) && places.some(place => place.spans > 0),
                    'Das Testdokument enthält an bekannten Orten beides, Briefe ohne Jahr und Spannen');
            }
        },
        {
            name: 'aggregatePlaceYears zählt in beiden Rollen wie die Ortsliste',
            async run() {
                const { letters } = await parseCMIF('data/schoenbach.xml');
                for (const role of ['sent', 'received']) {
                    const { counts, withoutPlace } = countLettersByPlace(letters, role);
                    const years = aggregatePlaceYears(letters, role);
                    assert(years.withoutPlace === withoutPlace, `Briefe ohne Ort, ${role}`);
                    assert(years.places.length === Object.keys(counts).length && years.places.every(p => counts[p.key].count === p.count), `Briefe je Ort, ${role}`);
                }
                assert(aggregatePlaceYears(letters, 'received').places.length === 1, 'Ein Schönbach-Brief nennt einen Empfangsort');
            }
        },
        {
            name: 'Ein Brief mit mehreren Empfangsorten zählt an jedem einmal und wird gemeldet',
            async run() {
                const { letters } = await parseCMIF('data/schoenbach.xml');
                const letter = letters.find(l => l.places_received);
                const [graz] = letter.places_received;
                const other = letters.map(l => l.place_sent).find(p => p?.geonames_id && p.geonames_id !== graz.geonames_id);
                const several = { ...letter, places_received: [graz, other, graz] };
                assert(letterPlaces(several, 'received').size === 2, 'Derselbe Ort zählt nur einmal');
                const { places, severalPlaces } = aggregatePlaceYears([several], 'received');
                assert(places.length === 2 && places.every(p => p.count === 1) && severalPlaces === 1, 'Zwei Orte mit je einem Brief');
            }
        },
        {
            name: 'lettersOffMap: Briefe auf der Karte und die fehlenden ergeben alle',
            async run() {
                const { letters, indices } = await holding();
                const drawn = Object.values(aggregateLettersByPlace(letters, indices.places)).reduce((n, p) => n + p.letter_count, 0);
                const off = lettersOffMap(letters, indices.places);
                assert(off.withoutPlace.length > 0 && off.withoutCoordinates.length > 0, 'Der HSA kennt beide Gründe');
                assert(drawn + off.withoutPlace.length + off.withoutCoordinates.length === letters.length, 'Summe aller Briefe');
                assert(lettersOffMap(letters, indices.places, 'received').withoutPlace.length === letters.length, 'Der HSA nennt keinen Empfangsort');
            }
        },
        {
            name: 'placeHints: gleichnamige Orte erhalten ihre Kennung, alle anderen keinen Zusatz',
            async run() {
                const { letters } = await holding();
                const hints = placeHints(letters);
                assert(hints.get('2761368') === 'GeoNames 2761368' && hints.get('2761369') === 'GeoNames 2761369', 'Beide Einträge Wien');
                assert(!hints.has('2778067'), 'Graz steht nur einmal im Bestand');
                const vienna = letters.find(l => l.place_sent?.geonames_id === '2761368');
                const unnumbered = { ...vienna, place_sent: { name: 'Wien' } };
                assert(placeHints([vienna, unnumbered]).get('Wien') === 'ohne Kennung', 'Der Eintrag ohne Kennung ist als solcher benannt');
            }
        },
        {
            name: 'mapExtent: ein einzelner entfernter Ort verkleinert die übrigen nicht',
            async run() {
                const { letters, indices } = await holding();
                const all = Object.values(aggregateLettersByPlace(letters, indices.places));
                const [[west, south], [east, north]] = mapExtent(all);
                const inside = p => p.lon >= west && p.lon <= east && p.lat >= south && p.lat <= north;
                const total = all.reduce((n, p) => n + p.letter_count, 0);
                const seen = all.filter(inside).reduce((n, p) => n + p.letter_count, 0);
                assert(seen > total * 0.8, `Nur ${seen} von ${total} Briefen im Ausschnitt`);
                const named = Object.fromEntries(all.map(p => [p.name, p]));
                const austria = ['Graz', 'Innsbruck', 'Prag', 'Budapest'].map(name => ({ ...named[name], letter_count: 5 }));
                const [[farWest]] = mapExtent([...austria, { ...named.Rabat, letter_count: 1 }]);
                assert(farWest === named.Innsbruck.lon, `Rabat bestimmt den Westrand (${farWest})`);
                assert(mapExtent([named.Graz])[0][0] === named.Graz.lon && mapExtent([]) === null, 'Ein Ort und keiner');
            }
        }
    ]
};
