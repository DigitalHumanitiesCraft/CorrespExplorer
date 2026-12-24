// Test suite: one counting rule per fact, the same in every view
// Thirteen real letters of the Theologenbriefwechsel (data/test-counting.xml), counted by hand

import { parseCMIF } from '../cmif-parser.js';
import { letterParties } from '../utils.js';
import { summarizeCorpus } from '../research-paths.js';
import { findEgo } from '../views/network-view.js';
import { assert } from './test-runner.js';

const BRENZ = '118515128';
const BUCER = '118516507';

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
        }
    ]
};
