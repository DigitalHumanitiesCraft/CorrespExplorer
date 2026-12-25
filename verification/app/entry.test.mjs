// The data of the entry and what the entry makes of it: node --test verification/app/entry.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { LEVEL, fit, place, ranked, thickness } from '../../docs/app/js/entry-layout.js';
import { createModel, lastYear, natural, offAxis, titleOf } from '../../docs/app/js/entry-model.js';
import { licenceOf } from '../../docs/app/js/entry-panels.js';
import words from '../../docs/app/js/text-entry.js';

const read = name => JSON.parse(readFileSync(new URL(`../../docs/app/data/${name}`, import.meta.url), 'utf8'));
const data = read('entry/editions.json'), stage = read('entry/stage.json'), register = read('entry/persons.json');
const model = createModel(data, stage, async () => register);
const sum = (list, value) => list.reduce((n, one) => n + value(one), 0);
const GOETHE = 'd-nb.info/gnd/118540238';

test('an edition is named by its address, and every letter is in a year or stated as missing', () => {
    assert.equal(new Set(data.editions.map(e => e.source)).size, data.editions.length);
    for (const e of data.editions) {
        assert.equal(sum(e.years, n => n) + offAxis(e), e.letters, e.source);
        if (e.first !== null) assert.ok(e.years[0] && e.years.at(-1), `${e.source} begins and ends with a letter`);
        assert.ok(e.main.every(([, n]) => n <= e.letters), e.source);
    }
});

test('every edition belongs to one form, and the picture holds all letters with a year', () => {
    assert.deepEqual(stage.people.flatMap(p => p.editions).sort(), data.editions.map(e => e.source).sort());
    const total = sum(data.editions, e => e.letters), lost = sum(data.editions, offAxis);
    assert.equal(model.lettersIn(model.first, model.last), total - lost);
    assert.equal(sum(model.people, p => p.letters), total);
});

test('a file listed without letters is no edition', () => {
    for (const file of data.unavailable) assert.equal(model.edition(file.source), null);
});

test('no edition is called readable whose address leads the browser over a refused redirect', () => {
    assert.deepEqual(data.editions.filter(e => e.direct && e.source.startsWith('http:')), []);
});

test('the copies hold as many letters as the entry announces', { skip: !existsSync(new URL('../../docs/app/data/editions/index.json', import.meta.url)) }, () => {
    for (const copy of read('editions/index.json').copies) assert.equal(model.edition(copy.source)?.letters, copy.letters, copy.source);
});

test('a person has one key in all editions, a name alone counts only in its own', async () => {
    const persons = await model.everybody(), keys = persons.filter(p => !p.named).map(p => p.key);
    assert.equal(new Set(keys).size, keys.length);
    assert.ok(persons.filter(p => p.named).every(p => p.list.length === 1));
    // Addresses that stand for nobody in particular would join strangers of several editions
    for (const nobody of ['correspSearch.net/unknown', 'd-nb.info/gnd', 'viaf.org/viaf']) assert.ok(!keys.includes(nobody), nobody);
    const goethe = await model.person(GOETHE);
    assert.equal(goethe.name, 'Johann Wolfgang von Goethe');
    assert.equal(goethe.letters, stage.people.find(p => p.key === GOETHE).all);
    const named = persons.find(p => p.named);
    assert.equal(await model.person(named.key), null);
    assert.equal(await model.person(named.key, named.list[0][0]), named);
    assert.equal(await model.person('d-nb.info/gnd/nobody'), null);
});

test('the main persons of an edition are those of the register', async () => {
    const persons = new Map((await model.everybody()).filter(p => !p.named).map(p => [p.key, p]));
    for (const e of data.editions) for (const [name, n, , key, inEditions] of e.main) {
        if (!key) { assert.equal(inEditions, 1); continue; }
        const person = persons.get(key);
        assert.equal(person.list.length, inEditions, name);
        assert.ok(person.list.some(([source, letters]) => source === e.source && letters === n), `${name} in ${e.source}`);
    }
});

test('the search folds umlauts, finds editions, years and files without letters', async () => {
    for (const text of ['Göthe', 'goethe wolfgang', 'GOETHE']) {
        assert.ok((await model.search(text)).persons.some(p => p.key === GOETHE), text);
    }
    assert.equal((await model.search('Chezy')).editions.length, (await model.search('Chézy')).editions.length);
    assert.ok((await model.search(data.unavailable[0].title)).missing.includes(data.unavailable[0]));
    assert.deepEqual((await model.search('  ,')).persons, []);
    assert.deepEqual(model.period('1780 bis 1820'), [1780, 1820]);
    assert.deepEqual(model.period('1848'), [1848, 1848]);
    assert.deepEqual(model.period('1000-1500'), [model.first, 1500]);
    for (const text of ['1820-1780', '2050', '12', 'x', '1780-']) assert.equal(model.period(text), null, text);
});

test('names and titles read as a person would write them', () => {
    assert.equal(natural('Goethe, Johann Wolfgang von'), 'Johann Wolfgang von Goethe');
    assert.equal(natural('Sachsen-Weimar-Eisenach, Karl August von, Herzog'), 'Sachsen-Weimar-Eisenach, Karl August von, Herzog');
    assert.equal(natural('Richter, Johann Paul Friedrich (genannt Jean Paul)'), 'Johann Paul Friedrich Richter');
    for (const e of data.editions) assert.ok(!titleOf(e, 'und').includes('_'), e.title);
    assert.equal(licenceOf('https://creativecommons.org/licenses/by-sa/4.0/'), 'CC BY-SA 4.0');
    for (const e of data.editions) assert.match(licenceOf(e.licence), /^CC/, e.source);
});

const OPTIONS = {
    along: 1228, height: 696, clear: [[0, 440, 204]], names: 26, scale: .15, enough: .035, least: 1.2, pad: .5, spare: 20,
    size: (person, n) => ({ along: 130, across: n > 12000 ? 24 : 16 })
};
for (const [from, to] of [[model.first, model.last], [1780, 1820], [1500, 1599], [1743, 1839]]) {
    test(`${from} to ${to}: more letters lie nearer to the axis, nothing covers anything`, () => {
        const list = ranked(model.people, from, to), { at } = fit(list, { ...OPTIONS, from, to });
        assert.equal(at.size, list.length, 'everybody is placed');
        const { scale } = fit(list, { ...OPTIONS, from, to });
        for (const a of list) for (const b of list) {
            if (a === b) continue;
            const [x, y] = [at.get(a.person.i), at.get(b.person.i)];
            // Named forms stand in the order of their letters, also where they share no year
            if (x.side && y.side && a.n > b.n) assert.ok(x.c <= y.c + LEVEL, `${a.person.name} below ${b.person.name}`);
            if (a.first > b.end || b.first > a.end) continue;
            if (x.side && a.n > b.n) assert.ok(x.c < y.c, `${a.person.name} before ${b.person.name}`);
            for (let year = Math.max(a.first, b.first); year <= Math.min(a.end, b.end); year++) {
                const need = (thickness(a.person.at(year), scale, 1.2) + thickness(b.person.at(year), scale, 1.2)) / 2;
                assert.ok(Math.abs(x.c - y.c) >= need - 1e-3, `${a.person.name} and ${b.person.name} in ${year}`);
            }
        }
    });
}

test('a scale too large for the page is refused', () => {
    const list = ranked(model.people, model.first, model.last);
    assert.equal(place(list, { ...OPTIONS, from: model.first, to: model.last, scale: 5 }), null);
});

test('the last year of an edition follows from its years', () => {
    assert.equal(lastYear({ first: null, years: [] }), null);
    const e = model.edition(stage.people[0].editions[0]);
    assert.equal(lastYear(e), e.first + e.years.length - 1);
});

test('both languages hold the same texts, every text is used and every used text exists', () => {
    const folder = new URL('../../docs/app/js/', import.meta.url);
    const code = readdirSync(folder).filter(name => /^(entry.*|about)\.js$/.test(name)).map(name => readFileSync(new URL(name, folder), 'utf8')).join('\n');
    const used = new Set([...code.matchAll(/\bt\.entry\.(\w+)/g)].map(match => match[1]));
    assert.deepEqual(Object.keys(words.de).sort(), Object.keys(words.en).sort());
    assert.deepEqual(Object.keys(words.de).sort(), [...used].sort());
    for (const [key, german] of Object.entries(words.de)) {
        assert.equal(typeof words.en[key], typeof german, key);
        for (const text of [german, words.en[key]].map(String)) assert.doesNotMatch(text, /[\u00b7\u2014;]/, key);
    }
});
