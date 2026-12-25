// Runs openHolding() and what the letter view asks of it on the real archive. What a choice holds is checked by
// explorer.test.mjs.
//   node --test verification/app/*.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { expandArchive } from '../../docs/app/js/archive.js';
import { byDate, neighbours, openHolding } from '../../docs/app/js/holding.js';

const file = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-compact.json', import.meta.url), 'utf8'));
const holding = openHolding(expandArchive(file));
const person = name => [...holding.persons.values()].find(p => p.name === name).key;
const row = name => holding.rowOf.get(person(name));

test('every letter with two parties stands in one exchange', () => {
    const seen = new Array(holding.letters.length).fill(0);
    for (const r of holding.rowOf.values()) {
        for (const i of r.letters) {
            seen[i]++;
            assert.deepEqual([...r.persons].sort(), [...holding.facts[i].parties].sort());
        }
    }
    holding.facts.forEach(({ parties }, i) => assert.equal(seen[i], parties.length > 1 ? 1 : 0));
    assert.equal(holding.nameOf(holding.ego.key), 'Schuchardt, Hugo');
});

test('t09 neighbours of a letter', () => {
    const r = row('Cuervo, Rufino José');
    const letter = r.letters.find(i => holding.letters[i].date === '1884-07-13');
    const { before, after } = neighbours(holding, r, letter);
    assert.deepEqual([before, after].map(i => holding.letters[i].date), ['1884-07-07', '1884-07-17']);
});

test('Vienna is one place although the archive has two numbers for it', () => {
    assert.deepEqual([...holding.places.values()].filter(p => p.name === 'Wien').map(p => p.letters.length), [855]);
});

test('the list is in order of time, letters without a year last', () => {
    const sorted = byDate(holding, row('Köhler, Reinhold').letters).map(i => holding.facts[i].period);
    const firstUndated = sorted.indexOf(null);
    assert.ok(sorted.slice(firstUndated).every(p => p === null));
    sorted.slice(1, firstUndated).forEach((p, i) => assert.ok(p.start >= sorted[i].start));
});

test('nobody counts as mentioned in a letter they wrote or received', () => {
    for (const p of holding.persons.values()) {
        const own = new Set(p.letters);
        assert.ok(p.mentions.every(i => !own.has(i)), p.name);
    }
    // The archive holds no such case, so one of its letters gets one: the writer is named in it
    const [letter] = expandArchive(structuredClone(file)).letters;
    letter.mentions = { ...letter.mentions, persons: [...(letter.mentions?.persons || []), letter.sender] };
    const { facts } = openHolding({ meta: {}, letters: [letter] });
    assert.ok(!facts[0].mentioned.includes(facts[0].senders[0]));
});
