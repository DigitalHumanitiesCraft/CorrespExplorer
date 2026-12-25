// What the explorer counts and what stands in its address, on the real archive. Selections are compared with
// plain conditions on the letters of the source file, and the tests named t02 to t12 with the answers that
// verification/evaluation/tasks.py computed without any application code. Other holdings need the CMIF parser
// of a browser, explorer_check.py opens them.
//   node --test verification/app/explorer.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { expandArchive } from '../../docs/app/js/archive.js';
import { countYears } from '../../docs/app/js/explorer-draw.js';
import { EARTH, createGeo, isInside, placeNumbers } from '../../docs/app/js/explorer-geo.js';
import { AREAS, BETWEEN, FROM, GROUPS, INEXACT, OPEN, REST, REST_GROUP, TO, UNMAPPED, UNMAPPED_REST, areasOf, createModel, exchangeOf, filter, viewpoint } from '../../docs/app/js/explorer-model.js';
import { suggestions } from '../../docs/app/js/explorer-search.js';
import { EMPTY, UNDATED, after, atPlace, beyondFrame, inYears, isChosen, readState, writeState } from '../../docs/app/js/explorer-state.js';
import { choiceWord, letterDate, topicWord } from '../../docs/app/js/explorer-words.js';
import { NONE, openHolding } from '../../docs/app/js/holding.js';
import { useLanguage } from '../../docs/app/js/language.js';
import { locate } from '../../docs/app/js/places.js';

globalThis.d3 = createRequire(import.meta.url)('../../docs/vendor/d3/d3.v7.min.js');
useLanguage('de');
const file = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-compact.json', import.meta.url), 'utf8'));
const table = JSON.parse(fs.readFileSync(new URL('../../docs/app/data/places.json', import.meta.url), 'utf8')).places;
const open = change => { const data = locate(expandArchive(structuredClone(file)), table); change?.(data); return createModel(openHolding(data)); };
const m = open(), geo = createGeo(m);
const views = ['persons', 'map', 'languages', 'topics'];
const at = (list, name) => list.findIndex(entry => entry.name === name);
const person = name => at(m.people, name), place = name => m.places[at(m.places, name)].key;
const complete = patch => { const state = { ...EMPTY, ...patch }; return { ...state, placeNumbers: placeNumbers(m, geo, state) }; };
const chosen = (patch, model = m) => { const fail = filter(model, complete(patch)); return model.order.filter(i => !fail[i]); };
const sorted = list => [...list].sort((a, b) => a - b);
const query = (state, model = m) => {
    const parts = new URLSearchParams();
    for (const [key, value] of Object.entries(writeState(model, 'schuchardt', state))) for (const one of [value].flat()) if (one !== null) parts.append(key, one);
    return parts;
};
const LACOMBE = person('Lacombe, Georges'), URQUIJO = m.people.findIndex(p => p.name.startsWith('Urquijo'));

const count = patch => chosen(patch).length;

test('every choice holds the letters that fit it in the source file', () => {
    const { letters } = expandArchive(structuredClone(file));
    const { key: topic, name: topicName } = m.topics.toSorted((a, b) => b.letters.length - a.letters.length)[3];
    const lacombe = x => [x.sender?.name, x.recipient?.name].includes('Lacombe, Georges');
    const urquijo = x => [x.sender?.name, x.recipient?.name].includes(m.people[URQUIJO].name);
    const from = (...names) => x => names.includes(x.place_sent?.name);
    const subjects = x => (x.mentions?.subjects || []).map(subject => subject.label);
    const unplaced = x => !x.place_sent || x.place_sent.name === 'Unbekannt';
    const hasNoPoint = x => !unplaced(x) && !table[x.place_sent.geonames_id];
    const french = x => x.language?.code === 'fr';
    const cases = [
        [{}, () => true], [{ person: LACOMBE }, lacombe], [atPlace(place('Graz')), from('Graz')], [{ places: [place('Genf'), place('Wien')] }, from('Genf', 'Wien')],
        [atPlace(NONE), unplaced], [atPlace(UNMAPPED), hasNoPoint], [atPlace(INEXACT), x => hasNoPoint(x) || (!unplaced(x) && table[x.place_sent.geonames_id].length > 2)], [{ topic }, x => subjects(x).includes(topicName)], [{ topic: NONE }, x => !subjects(x).length],
        [{ language: 'fr' }, french], [inYears(1884), x => x.date?.startsWith('1884')], [inYears(1880, 1889), x => x.date?.startsWith('188')],
        // A letter dated to a year is not one of a month or a day in it
        [{ start: '1884-07', end: '1884-07' }, x => x.date?.startsWith('1884-07')], [{ start: '1884-07-13', end: '1884-07-13' }, x => x.date === '1884-07-13'], [UNDATED, x => !x.date],
        [{ person: LACOMBE, language: 'fr', ...inYears(1910, 1912) }, x => lacombe(x) && french(x) && /^191[0-2]/.test(x.date)],
        [{ person: URQUIJO, topic, ...atPlace(place('Graz')) }, x => urquijo(x) && subjects(x).includes(topicName) && from('Graz')(x)]
    ];
    for (const [patch, fits] of cases) {
        const wanted = letters.flatMap((x, i) => (fits(x) ? [i] : []));
        assert.ok(wanted.length, JSON.stringify(patch));
        assert.deepEqual(sorted(chosen(patch)), wanted, JSON.stringify(patch));
    }
    for (const p of m.people.keys()) assert.equal(count({ person: p }), m.people[p].letters.length, m.people[p].name);
});

test('t02 letters with four persons in four years', () => {
    const names = ['Vinson, Julien', 'Azkue y Aberasturi, Resurrección María de', 'Jud, Jakob', 'Leite de Vasconcelos, José'];
    assert.deepEqual(names.map(name => count({ ...inYears(1915, 1918), person: person(name) })), [0, 0, 32, 3]);
});

test('t03 only one side survives', () => {
    assert.deepEqual([FROM, TO].map(direction => count({ person: person('Pogatscher, Alois'), direction }) > 0), [false, true]);
});

test('t05 a person who is only mentioned', () => {
    const uhlenbeck = [...m.holding.persons.values()].find(p => p.name.startsWith('Uhlenbeck, C'));
    assert.equal(uhlenbeck.letters.length, 0);
    const mention = uhlenbeck.key;
    assert.deepEqual([count({ mention }), count({ mention, direction: FROM }), count({ mention, person: LACOMBE, direction: TO })], [134, 42, 35]);
});

test('t08 a topic in two periods with its base', () => {
    const topic = m.topics.find(entry => entry.name === 'Portugiesisch').key;
    const periods = [inYears(1880, 1889), inYears(1890, 1899)];
    assert.deepEqual(periods.map(years => count({ topic, ...years })), [95, 21]);
    assert.deepEqual(periods.map(years => [count(years), count(years) - count({ topic: NONE, ...years })]), [[2367, 1525], [1667, 963]]);
});

test('t11 and t12 places, and letters without one', () => {
    assert.deepEqual([count(atPlace(place('Genf'))), count({ person: person('Allamand, Pauline'), ...atPlace(place('Genf')) }), count(atPlace(NONE))], [41, 15, 576]);
    const richter = { person: person('Richter, Elise'), direction: TO };
    assert.deepEqual([NONE, place('Wien'), place('Rom'), place('Bad Gastein')].map(key => count({ ...richter, ...atPlace(key) })), [36, 2, 1, 1]);
});

test('the word for the remaining values means exactly the letters of their colour', () => {
    const inColour = of => [...of.keys()].filter(i => of[i] === REST_GROUP);
    assert.deepEqual(sorted(chosen(atPlace(REST))), inColour(m.place.of));
    assert.deepEqual(sorted(chosen({ language: REST })), inColour(m.language.of));
});

test('the sides of a person add up to all letters, and each letter stands on its own side', () => {
    const parts = [FROM, TO, BETWEEN, OPEN].map(direction => chosen({ direction }));
    assert.deepEqual(sorted(parts.flat()), [...Array(m.n).keys()]);
    const name = i => m.holding.letters[i].sender?.name;
    assert.ok(parts[FROM].every(i => name(i) === 'Schuchardt, Hugo'));
    assert.deepEqual([chosen({ person: LACOMBE, direction: FROM }), chosen({ person: LACOMBE, direction: TO })].map(list => list.length), [289, 235]);
    assert.ok(chosen({ person: LACOMBE, direction: TO }).every(i => name(i) === 'Lacombe, Georges'));
    assert.equal(viewpoint(m, LACOMBE).about, m.ego);
});

test('years, colours and letters without a year add up', () => {
    for (const patch of [{}, { person: LACOMBE }, { language: 'fr' }]) {
        const letters = chosen(patch), counts = countYears(m, letters, { side: m.egoSides });
        const sum = list => list.reduce((a, b) => a + b, 0);
        assert.equal(sum(counts.up) + sum(counts.down), letters.length);
        assert.equal(sum(counts.sides[0]) + sum(counts.sides[1]) + sum(counts.others), letters.length);
        assert.equal(counts.up[0] + counts.down[0], letters.filter(i => m.holding.facts[i].period === null).length);
        const slot = 1912 - m.span[0] + 1;
        assert.equal(counts.up[slot] + counts.down[slot], letters.filter(i => m.holding.letters[i].date?.startsWith('1912')).length);
    }
    assert.ok(m.group.every(g => g < GROUPS));
    assert.deepEqual(m.language.top.map(entry => entry.key), ['de', 'fr', 'it', 'es', 'en']);
});

test('at every step of the map each place stands in one circle, and nearer circles hold fewer places', () => {
    let before = 0;
    for (const step of [-2, 0, 2, 4, 6, 10]) {
        const { heads, of } = geo.circles(step), members = heads.flatMap(head => head.members);
        assert.equal(members.length, geo.located.length);
        assert.equal(new Set(members).size, members.length);
        assert.ok(heads.every(head => head.count === head.members.reduce((sum, p) => sum + m.places[p].letters.length, 0)));
        assert.ok(heads.every(head => head.members.every(p => of.get(p) === head)));
        assert.ok(heads.length >= before);
        before = heads.length;
    }
    const world = geo.circles(EARTH).heads.flatMap(head => head.members);
    assert.deepEqual(sorted(world), sorted(geo.located.filter(({ p }) => geo.beyond(p)).map(({ p }) => p)));
});

test('a circle and the edge of the map stand in the address without a list of places', () => {
    const graz = m.placeAt.get(place('Graz')), { members } = geo.circles(0).of.get(graz);
    assert.ok(members.length > 1);
    const around = atPlace(place('Graz'), 0);
    assert.equal(chosen(around).length, members.reduce((sum, p) => sum + m.places[p].letters.length, 0));
    const box = [-200, -200, 200, 200], outside = chosen(beyondFrame(2, box));
    const inside = geo.circles(2).heads.filter(head => isInside(box, [head.x, head.y])).reduce((sum, head) => sum + head.count, 0);
    assert.equal(outside.length + inside, geo.located.reduce((sum, { count }) => sum + count, 0));
    assert.ok(outside.length && inside);
    for (const patch of [around, beyondFrame(2, box), atPlace(REST), atPlace(UNMAPPED_REST)]) assert.ok(query(complete(patch)).toString().length < 90);
});

test('an address brings back the state it was written from', () => {
    const topic = m.topics[7].key, mention = [...m.holding.persons.values()].find(p => p.mentions.length && !p.letters.length).key;
    const states = [
        {}, { person: LACOMBE, direction: TO, view: 'persons' }, { mention, language: NONE }, { places: [place('Genf'), place('Wien')], topic },
        atPlace(place('Graz'), 2), atPlace(place('Graz'), EARTH), atPlace(NONE), beyondFrame(1, [-300, -20, 40, 500]), { language: REST, topic: NONE },
        { ...inYears(1880, 1889), direction: FROM, letter: 4711 }, { start: '1884-07-13', end: '1884-07-20' }, inYears(1912), UNDATED, { list: true }, { view: 'map' }
    ].map(complete);
    for (const state of states) assert.deepEqual(readState(m, geo, query(state), views), state);
});

test('what the holding does not know is ignored and the rest still holds', () => {
    const wrong = 'person=nobody&mentions=nobody&place=nowhere&topic=none&letter-language=xx&direction=up&start=abc&letter=none&view=chaos&around=2';
    assert.deepEqual(readState(m, geo, new URLSearchParams(wrong), views), complete({}));
    const { key } = m.people[LACOMBE];
    const half = readState(m, geo, new URLSearchParams(`person=${encodeURIComponent(key)}&place=nowhere&place=${encodeURIComponent(place('Graz'))}&start=1912&end=1911`), views);
    assert.deepEqual(half, complete({ person: LACOMBE, ...atPlace(place('Graz')) }));
    assert.equal(readState(m, geo, new URLSearchParams('start=1700&end=1710'), views).start, null);
});

test('countries and regions are places of their own without a point on the map', () => {
    const { letters } = expandArchive(structuredClone(file));
    const inArea = letters.flatMap(({ place_sent: from }, i) => (table[from?.geonames_id]?.[2] ? [i] : []));
    assert.deepEqual(sorted(chosen(atPlace(AREAS))), inArea);
    assert.deepEqual(areasOf(m).slice(0, 2).map(p => m.places[p].name), ['Dominica', 'Vorarlberg']);
    assert.ok(areasOf(m).every(p => m.places[p].at === null));
});

test('colours stand for places or languages only where at least half of the letters have one', () => {
    const without = (keep, key) => open(data => data.letters.forEach((letter, i) => { if (i % 100 >= keep) letter[key] = null; }));
    const kind = model => [model.byPlace, model.plain];
    assert.deepEqual(kind(m), [false, false]);
    assert.deepEqual(kind(without(40, 'language')), [true, false]);
    const bare = open(data => data.letters.forEach((letter, i) => { if (i % 100 >= 40) letter.language = letter.place_sent = null; }));
    assert.deepEqual(kind(bare), [false, true]);
    assert.equal(new Set(bare.group).size, 1);
});

test('a link names the same letters after the data came in another order', () => {
    const other = open(data => data.letters.reverse()), own = createGeo(other);
    const ids = (model, state) => { const fail = filter(model, state); return model.holding.letters.filter((_, i) => !fail[i]).map(letter => letter.id).sort(); };
    for (const patch of [{ person: LACOMBE }, atPlace(place('Graz'), 0), atPlace(REST), { language: REST }, { topic: m.topics[7].key }]) {
        const state = complete(patch);
        assert.deepEqual(ids(other, readState(other, own, query(state), views)), ids(m, state), JSON.stringify(patch));
    }
    const letter = readState(other, own, query(complete({ letter: 4711 })), views).letter;
    assert.equal(other.holding.letters[letter].id, m.holding.letters[4711].id);
});

test('letters that share an address are still told apart', () => {
    // The archive has no such case, other editions do. Three of its letters get the address of the first
    const twins = open(data => { for (const i of [1, 2, 3]) { data.letters[i].id = data.letters[0].id; data.letters[i].url = data.letters[0].url; } data.letters[3].date = data.letters[2].date; });
    assert.equal(twins.letterAt.size, twins.n);
    assert.notEqual(twins.keys[2], twins.keys[3]);
});

test('choosing the same again takes it back, another choice closes the letter', () => {
    const state = after(m, { ...EMPTY, letter: 5, list: true }, { person: LACOMBE });
    assert.deepEqual([state.person, state.letter, state.list], [LACOMBE, null, false]);
    assert.ok(!isChosen(after(m, state, { person: LACOMBE })));
    assert.deepEqual(after(m, state, atPlace(place('Graz'))).person, LACOMBE);
    assert.deepEqual(after(m, after(m, state, atPlace(place('Graz'), 1)), atPlace(place('Graz'), 1)).places, []);
});

test('the search names the number of letters it leads to', () => {
    for (const words of ['lacombe', 'Genf', 'Portugiesisch', 'French', '13.7.1884', '1915 bis 1918', 'uhlenbeck', 'Baskisch']) {
        const found = suggestions(m, words);
        assert.ok(found.length, words);
        for (const { name, patch, count } of found) assert.equal(chosen(patch).length, count, `${words}: ${name}`);
    }
    assert.deepEqual(suggestions(m, 'gibtesnicht'), []);
});

test('a language as a subject is told apart from the language of the letters', () => {
    const topics = new Map(expandArchive(structuredClone(file)).letters.flatMap(({ mentions }) => mentions.subjects.map(({ label, category }) => [label, category])));
    for (const { key, name } of m.topics) assert.equal(topicWord(m.holding, key), ['lexvo', 'hsa_language'].includes(topics.get(name)) ? `Sprache ${name}` : name);
    const found = suggestions(m, 'Baskisch');
    assert.deepEqual(['Sprache Baskisch', 'Baskisch'].map(name => found.find(entry => entry.name === name).list), ['topics', 'languages']);
    assert.equal(choiceWord(m, complete({ topic: m.topics.find(entry => entry.name === 'Latein').key }), 'topic'), 'Thema Sprache Latein');
});

test('previous and next letter belong to the same exchange', () => {
    for (const i of m.people[LACOMBE].letters.slice(0, 40)) assert.equal(exchangeOf(m, i, null).letters.length, 524);
});

test('a date is written as exact as it is known', () => {
    const date = (letter, short) => letterDate(letter, { short });
    assert.deepEqual([date({ date: '1884-07-13' }, true), date({ date: '1884-07-13' }), date({ date: '1884-07' }, true), date({ date: '1884' }), date({})], ['13.7.1884', '13. Juli 1884', '7.1884', '1884', 'ohne Datum']);
    assert.deepEqual([date({ date: '1884-07-10', dateTo: '1884-07-16' }, true), date({ date: '1884-07-10', dateTo: '1884-07-16' }), date({ date: '1884-07-10', dateTo: '1884-08-02' }, true)], ['10.–16.7.1884', '10. Juli 1884 bis 16. Juli 1884', '10.7.–2.8.1884']);
    assert.deepEqual([date({ date: '1884', dateBound: 'notAfter' }, true), date({ date: '1884', dateBound: 'notBefore' }), date({ date: '1884', dateInferred: true })], ['bis 1884', 'frühestens 1884', '[1884]']);
    const span = (date, dateTo) => [letterDate({ date, dateTo }), letterDate({ date, dateTo }, { short: true })];
    assert.deepEqual(span('1777-01-01', '1777-12-31'), ['1777', '1777']);
    assert.deepEqual(span('1777-03-01', '1777-03-31'), ['März 1777', '3.1777']);
    assert.deepEqual(span('1776-02-01', '1776-02-29'), ['Februar 1776', '2.1776']);
    assert.deepEqual(span('1777-03-01', '1778-04-30'), ['März 1777 bis April 1778', '3.1777–4.1778']);
    assert.deepEqual(span('1777-01-01', '1777-12-30'), ['1. Januar 1777 bis 30. Dezember 1777', '1.1.–30.12.1777']);
});
