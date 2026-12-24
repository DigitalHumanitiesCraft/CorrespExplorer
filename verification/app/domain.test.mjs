// Runs the production functions on the real archive and compares them with the answers that
// verification/evaluation/tasks.py computed from the source file without any application code.
//   node --test verification/app/*.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { expandArchive } from '../../docs/app/js/archive.js';
import { NO_CHOICE, NONE, byDate, chosenLetters, countByYear, frequencies, isoDay, neighbours, oneSide, openHolding } from '../../docs/app/js/holding.js';
import { orderedRows, placeRows, rowMarks, daysAround, rowsOfDays, yearOnly } from '../../docs/app/js/layout.js';

const file = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-compact.json', import.meta.url), 'utf8'));
const holding = openHolding(expandArchive(file));
const person = name => [...holding.persons.values()].find(p => p.name === name).key;
const topic = name => [...holding.topics.values()].filter(t => t.name === name).map(t => t.key);
const place = name => [...holding.places.values()].find(p => p.name === name).key;
const count = choice => chosenLetters(holding, { ...NO_CHOICE, ...choice }).length;
const row = name => holding.rowOf.get(person(name));

test('every letter stands in one row or in the named remainder', () => {
    const seen = new Array(holding.letters.length).fill(0);
    for (const r of holding.rows) for (const i of r.letters) seen[i]++;
    for (const i of holding.unnamed) seen[i]++;
    assert.ok(seen.every(n => n === 1));
    assert.equal(holding.ego.name, 'Schuchardt, Hugo');
});

test('every letter of a row is drawn or counted as undated, and no mark hides another', () => {
    for (const r of holding.rows) {
        const { marks } = rowMarks(holding, r, new Set());
        assert.equal(marks.length + r.undated, r.letters.length, r.name);
        const cells = new Set();
        for (const m of marks) {
            for (let c = m.column; c < m.column + m.columns; c++) {
                for (let level = m.level; level < m.level + m.levels; level++) {
                    const cell = `${m.above} ${c} ${level}`;
                    assert.ok(!cells.has(cell), `${r.name} ${cell}`);
                    cells.add(cell);
                }
            }
        }
    }
});

test('chosen letters are marked, also after the row was drawn without a choice', () => {
    const r = row('Cornu, Julius');
    rowMarks(holding, r, new Set());
    const chosen = new Set(chosenLetters(holding, { ...NO_CHOICE, topics: topic('Portugiesisch') }));
    const marked = rowMarks(holding, r, chosen).marks.filter(m => m.chosen).map(m => m.letter);
    assert.deepEqual(marked.sort(), r.letters.filter(i => chosen.has(i) && holding.facts[i].period).sort());
    assert.ok(marked.length > 20);
    assert.ok(rowMarks(holding, r, new Set()).marks.every(m => !m.chosen));
});

test('rows do not overlap', () => {
    const { rows, chosen } = orderedRows(holding, NO_CHOICE, 'count', (a, b) => a.localeCompare(b));
    const placed = placeRows(holding, rows, chosen, 3.2);
    placed.slice(1).forEach((r, i) => assert.ok(r.top >= placed[i].top + placed[i].height));
});

test('t01 longest pause', () => {
    const { pause } = row('Baudouin de Courtenay, Jan');
    assert.deepEqual([isoDay(pause.before.end), isoDay(pause.after.start)], ['1912-06-30', '1920-07-07']);
});

test('a letter dated to a year fills that year in a pause', () => {
    const { pause } = row('Michaëlis de Vasconcelos, Carolina');
    assert.deepEqual([isoDay(pause.before.end), isoDay(pause.after.start)], ['1907-12-31', '1915-01-22']);
});

test('t02 letters with four persons in four years', () => {
    const years = { from: '1915', to: '1918' };
    const names = ['Vinson, Julien', 'Azkue y Aberasturi, Resurrección María de', 'Jud, Jakob', 'Leite de Vasconcelos, José'];
    assert.deepEqual(names.map(name => count({ ...years, persons: [person(name)] })), [0, 0, 32, 3]);
});

test('t03 only one side survives', () => {
    assert.equal(oneSide(holding, person('Pogatscher, Alois')), 'below');
    assert.equal(oneSide(holding, person('Lacombe, Georges')), null);
    for (const r of holding.rows) {
        const wrote = new Set(r.letters.map(i => holding.letters[i].sender?.name));
        if (r.above === holding.ego.key && wrote.size === 1) assert.equal(oneSide(holding, r.below), wrote.has(holding.ego.name) ? 'above' : 'below', r.name);
    }
});

test('t05 a person who is only mentioned', () => {
    const uhlenbeck = [...holding.persons.values()].find(p => p.name.startsWith('Uhlenbeck, C'));
    assert.equal(uhlenbeck.letters.length, 0);
    assert.equal(uhlenbeck.mentions.length, 134);
    const senders = frequencies(holding, uhlenbeck.mentions, 'senders').values.slice(0, 2);
    assert.deepEqual(senders.map(s => [s.name, s.count]), [['Schuchardt, Hugo', 42], ['Lacombe, Georges', 35]]);
});

test('t08 a topic in two periods with its base', () => {
    const topics = topic('Portugiesisch');
    const eighties = { from: '1880', to: '1889' };
    const nineties = { from: '1890', to: '1899' };
    assert.deepEqual([count({ topics, ...eighties }), count({ topics, ...nineties })], [95, 21]);
    const described = years => count(years) - frequencies(holding, chosenLetters(holding, { ...NO_CHOICE, ...years }), 'topics').without;
    assert.deepEqual([count(eighties), described(eighties), count(nineties), described(nineties)], [2367, 1525, 1667, 963]);
});

test('t09 neighbours and the days around a letter', () => {
    const r = row('Cuervo, Rufino José');
    const letter = r.letters.find(i => holding.letters[i].date === '1884-07-13');
    const { before, after } = neighbours(holding, r, letter);
    assert.deepEqual([before, after].map(i => holding.letters[i].date), ['1884-07-07', '1884-07-17']);
    const window = daysAround(holding, letter);
    const others = rowsOfDays(holding, letter, window).slice(1).flatMap(o => o.marks.map(m => holding.letters[m.letter]))
        .filter(l => l.date >= '1884-07-10' && l.date <= '1884-07-16').map(l => l.sender.name).sort();
    assert.deepEqual(others, ['Kratochwill, Vinzenz', 'Rullmann, Wilhelm', 'Trautmann, Moritz']);
    assert.ok(yearOnly(holding, window, letter).every(i => holding.letters[i].date === '1884'));
});

test('t11 and t12 places, and letters without one', () => {
    const genf = chosenLetters(holding, { ...NO_CHOICE, places: [place('Genf')] });
    assert.equal(genf.length, 41);
    assert.deepEqual([frequencies(holding, genf, 'senders').values[0]].map(s => [s.name, s.count]), [['Allamand, Pauline', 15]]);
    const richter = chosenLetters(holding, { ...NO_CHOICE, senders: [person('Richter, Elise')] });
    const places = frequencies(holding, richter, 'places');
    assert.equal(places.without, 36);
    assert.deepEqual(Object.fromEntries(places.values.map(p => [p.name, p.count])), { Wien: 2, Rom: 1, 'Bad Gastein': 1 });
    assert.equal(count({ places: [NONE] }), 576);
});

test('Vienna is one place although the archive has two numbers for it', () => {
    assert.equal([...holding.places.values()].filter(p => p.name === 'Wien').length, 1);
    assert.equal(count({ places: [place('Wien')] }), 855);
});

test('years add up to the dated letters', () => {
    const all = holding.letters.map((_, i) => i);
    const sum = [...countByYear(holding, all).values()].reduce((a, b) => a + b, 0);
    assert.equal(sum + count({ undated: true }), holding.letters.length);
    assert.equal(countByYear(holding, all).get(1912), 510);
});

test('the list is in order of time, letters without a year last', () => {
    const sorted = byDate(holding, row('Köhler, Reinhold').letters).map(i => holding.facts[i].period);
    const firstUndated = sorted.indexOf(null);
    assert.ok(sorted.slice(firstUndated).every(p => p === null));
    sorted.slice(1, firstUndated).forEach((p, i) => assert.ok(p.start >= sorted[i].start));
});

test('a letter dated to a year is not counted for a month of it', () => {
    const dates = choice => new Set(chosenLetters(holding, { ...NO_CHOICE, ...choice }).map(i => holding.letters[i].date));
    assert.ok(dates({ from: '1884', to: '1884' }).has('1884'));
    const july = dates({ from: '1884-07', to: '1884-07' });
    assert.ok(july.size && [...july].every(date => date.startsWith('1884-07')));
    assert.ok([...dates({ from: '1884-07-13', to: '1884-07-13' })].every(date => date === '1884-07-13'));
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
