// Test suite: one counting rule per fact, the same in every view
// Thirteen real letters of the Theologenbriefwechsel (data/test-counting.xml), counted by hand

import { parseCMIF } from '../cmif-parser.js';
import { letterParties, personKey, isKnownPlace } from '../utils.js';
import { summarizeCorpus } from '../research-paths.js';
import { findEgo, buildCorrespondenceNetwork, buildEgoNetwork, buildContemporariesNetwork } from '../views/network-view.js';
import { aggregateLettersByPlace } from '../views/map-view.js';
import { indexPlaces, countLettersByPlace } from '../views/places-view.js';
import { basketSelectionForView } from '../knowledge-path.js';
import { buildCorrespondenceIndex, correspondenceContext } from '../views/chronik-view.js';
import { placeCounts } from '../views/overview-view.js';
import { aggregatePlaceYears } from '../views/spacetime-view.js';
import { matchesLetterFilters } from '../letter-filters.js';
import { buildComparisonData } from '../views/comparison-view.js';
import { assert } from './test-runner.js';

const BRENZ = '118515128';
const BUCER = '118516507';
const CHRISTOPH = '100089003';
const MELANCHTHON = '118580485';
const MAJOR = '116689781';
const STUTTGART = '2825297';
const COORDINATES = { [STUTTGART]: { lat: 48.78232, lon: 9.17702 } };

let loaded = null;
const letters = async () => (loaded ||= (await parseCMIF('data/test-counting.xml')).letters);
const byId = (all, number) => all.find(letter => String(letter.id).endsWith(number));

function assertEqual(actual, expected, message) {
    assert(actual === expected, `${message}: ${actual} statt ${expected}`);
}

export const CountingTests = {
    name: 'Counting rules',

    tests: [
        {
            name: 'Jede Person eines Briefs zählt einmal, auch als Absender und Empfänger',
            async run() {
                const all = await letters();
                const parties = letterParties(byId(all, '13380'));
                // One sender and fourteen recipients, among them the sender again
                assertEqual(parties.size, 14, 'Beteiligte von Brief 13380');
                assertEqual([...parties.keys()][0], BUCER, 'Der Absender steht vorn');
                assertEqual(summarizeCorpus(all).persons.get(BUCER).count, 2, 'Briefe Bucers in der Zusammenfassung');
                assertEqual(summarizeCorpus(all).persons.get(BRENZ).count, 11, 'Briefe von Brenz in der Zusammenfassung');
                assertEqual(findEgo(all).count, 11, 'Briefe der zentralen Person');
            }
        },
        {
            name: 'Alle Absender eines Briefs zählen, am Ort, im Netz und im Korb',
            async run() {
                const all = await letters();
                const stuttgart = aggregateLettersByPlace(all, COORDINATES)[STUTTGART];
                assertEqual(stuttgart.letter_count, 3, 'Briefe aus Stuttgart');
                assertEqual(stuttgart.senderCount, 4, 'Absender in Stuttgart auf der Karte');
                assertEqual(stuttgart.topSenders[0].id, BRENZ, 'Häufigster Absender in Stuttgart');
                assertEqual(stuttgart.topSenders[0].count, 3, 'Briefe des häufigsten Absenders');
                assertEqual(indexPlaces(all)[STUTTGART].senderCount, 4, 'Absender in Stuttgart im Ortsindex');
                assertEqual(countLettersByPlace(all).counts[STUTTGART].senders.size, 4, 'Absender in Stuttgart in der Ortsliste');
                const contemporaries = buildContemporariesNetwork(all, 1, 100);
                assert(contemporaries.nodes.some(p => p.id === MAJOR), 'Der zweite Absender ist Zeitgenosse');
                assert(basketSelectionForView('persons', all).ids.includes(MAJOR), 'Der zweite Absender kommt in den Korb');
            }
        },
        {
            name: 'Ein Briefwechsel verbindet jeden Absender mit jedem Empfänger, nicht die Absender untereinander',
            async run() {
                const all = await letters();
                const ends = [BRENZ, CHRISTOPH];
                const pair = buildCorrespondenceNetwork(all, 1, 100).links.find(l => ends.includes(l.source) && ends.includes(l.target));
                assertEqual(pair.count, 3, 'Briefe zwischen Brenz und Herzog Christoph');
                const ego = buildEgoNetwork(all, BRENZ);
                assertEqual(ego.inner.find(p => p.id === CHRISTOPH).letters, 3, 'Dieselben Briefe im Kreis');
                const chord = ego.chords.find(c => [c.a, c.b].includes(MELANCHTHON) && [c.a, c.b].includes(CHRISTOPH));
                assertEqual(chord.letters, 2, 'Briefe zwischen Melanchthon und Herzog Christoph');
                // Brenz signs 17024 beside Melanchthon, who leads; its exchange with the duke has two later letters
                const shared = { ...byId(all, '17024'), sender: byId(all, '17024').senders.find(p => personKey(p) === BRENZ) };
                assertEqual(correspondenceContext(shared, buildCorrespondenceIndex(all))?.total, 3, 'Briefe der Korrespondenz von Brenz und Herzog Christoph');
            }
        },
        {
            name: 'Ein Platzhalter ist in keiner Ansicht ein Absendeort',
            async run() {
                const all = await letters();
                const places = [2973783, 2835481, 2806142, STUTTGART, 8692920, 2820860].map(String).sort().join();
                assertEqual([...summarizeCorpus(all).places.keys()].sort().join(), places, 'Orte der Zusammenfassung');
                assertEqual([...placeCounts(all).keys()].sort().join(), places, 'Orte der Übersicht');
                assertEqual(Object.keys(indexPlaces(all)).sort().join(), places, 'Orte der Ortsliste');
                assertEqual(basketSelectionForView('places', all).ids.sort().join(), places, 'Orte für den Korb');
                const { counts, withoutPlace } = countLettersByPlace(all);
                assertEqual(Object.keys(counts).sort().join(), places, 'Orte der Zählung');
                assertEqual(withoutPlace, 5, 'Briefe mit „s. l.“ stehen ohne Ort');
                for (const name of ['Unbekannt', 's. l.', 'S.l.', 'o. O.', 'o.O.', '[o. O.]', 'ohne Ort', 'Unknown', '?']) {
                    assert(!isKnownPlace({ name }), `${name} ist kein Ort`);
                }
                for (const name of ['Region, Unbekannt', 'Oos', 'Stuttgart?']) assert(isKnownPlace({ name }), `${name} ist ein Ort`);
            }
        },
        {
            name: 'Koordinaten gelten überall nach derselben Regel, auch auf Äquator und Nullmeridian',
            async run() {
                const all = await letters();
                const zero = { places: { [STUTTGART]: { lat: 0, lon: 9.18 } } };
                const outside = { places: { [STUTTGART]: { lat: 948.78, lon: 9.18 } } };
                const located = index => [
                    summarizeCorpus(all, index).places.get(STUTTGART).located,
                    Object.hasOwn(aggregateLettersByPlace(all, index.places), STUTTGART),
                    aggregatePlaceYears(all, index.places).places.length === 1,
                    placeCounts(all, index.places).get(STUTTGART).lat !== null,
                    indexPlaces(all, index.places)[STUTTGART].hasCoordinates
                ].join();
                assertEqual(located(zero), 'true,true,true,true,true', 'Breite 0 ist eine Koordinate');
                assertEqual(located(outside), 'false,false,false,false,false', 'Breite 948 ist keine');
                const letter = { place_sent: { name: 'Stuttgart', lat: 0, lon: 9.18 } };
                assert(matchesLetterFilters(letter, { quality: { locatedPlaces: true } }), 'Der Filter behält Breite 0');
            }
        },
        {
            name: 'Zeitraum über einen Jahreswechsel und einseitig begrenztes Datum haben in keiner Ansicht ein Jahr',
            async run() {
                const all = await letters();
                // Brief 18482 is dated 1563/1564, brief 10099 not after 1536
                const span = [byId(all, '18482')];
                const bound = [byId(all, '10099')];
                const inStuttgart = list => list.map(l => ({ ...l, place_sent: byId(all, '17560').place_sent }));
                for (const list of [span, bound]) {
                    const placed = inStuttgart(list);
                    assertEqual(aggregateLettersByPlace(placed, COORDINATES)[STUTTGART].years.length, 0, 'Jahre auf der Karte');
                    assertEqual(indexPlaces(placed)[STUTTGART].yearMin, null, 'Jahre im Ortsindex');
                    assertEqual(countLettersByPlace(placed).counts[STUTTGART].yearMin, null, 'Jahre in der Ortsliste');
                    assert(buildCorrespondenceNetwork(list, 1, 10).nodes.every(p => p.firstYear === null), 'Erstes Jahr im Netz');
                    assert(buildEgoNetwork(list, BRENZ).inner.every(p => p.first === null), 'Erster Brief im Kreis');
                    const contemporaries = buildContemporariesNetwork(list, 1, 10);
                    assertEqual(contemporaries.stats.totalPersons, 0, 'Zeitgenossen');
                    assertEqual(contemporaries.stats.withoutYear, 1, 'Ausgelassene Briefe der Zeitgenossen');
                }
            }
        },
        {
            name: 'Der Vergleich nennt die Briefe, die in keinem Zeitraum stehen können',
            async run() {
                const all = await letters();
                const { metricsA, metricsB, withoutYear } = buildComparisonData('periods',
                    { from: 1524, to: 1559 }, { from: 1560, to: 1569 }, all);
                // The spans 17702 and 18482 begin in the second period, as in the letter list of that period
                assertEqual(`${metricsA.count},${metricsB.count},${withoutYear}`, '6,6,1', 'Briefe je Zeitraum und ohne Jahr');
                const persons = buildComparisonData('persons', { id: BRENZ }, { id: BUCER }, all);
                assertEqual(persons.metricsA.withoutYear, 3, 'Briefe von Brenz ohne eindeutiges Jahr');
                assertEqual(persons.metricsA.yearRange.min, 1531, 'Erstes Jahr von Brenz');
            }
        }
    ]
};
