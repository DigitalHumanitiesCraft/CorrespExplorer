// Test suite: one counting rule per fact, the same in every view
// Thirteen real letters of the Theologenbriefwechsel (data/test-counting.xml), counted by hand

import { parseCMIF } from '../cmif-parser.js';
import { letterParties, personKey } from '../utils.js';
import { summarizeCorpus } from '../research-paths.js';
import { findEgo, buildCorrespondenceNetwork, buildEgoNetwork, buildContemporariesNetwork } from '../views/network-view.js';
import { aggregateLettersByPlace } from '../views/map-view.js';
import { indexPlaces, countLettersByPlace } from '../views/places-view.js';
import { basketSelectionForView } from '../knowledge-path.js';
import { buildCorrespondenceIndex, correspondenceContext } from '../views/chronik-view.js';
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
        }
    ]
};
