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
import { PALE, countYears, drawBars, mainGroups, scaleLines } from '../../docs/app/js/explorer-draw.js';
import { EARTH, createGeo, isInside, readWay, wayTo, withNumbers } from '../../docs/app/js/explorer-geo.js';
import { AREAS, BETWEEN, FROM, GROUPS, INEXACT, OPEN, REST, REST_GROUP, TO, UNMAPPED, UNMAPPED_REST, areasOf, createModel, daysAround, exchangeOf, exchangeWith, filter, groupColour, longestPause, viewpoint } from '../../docs/app/js/explorer-model.js';
import { createOrder } from '../../docs/app/js/explorer-list.js';
import { suggestions } from '../../docs/app/js/explorer-search.js';
import { EMPTY, UNDATED, adding, after, atPlace, beyondFrame, inYears, isChosen, opening, readState, taking, writeState } from '../../docs/app/js/explorer-state.js';
import { choices, lasting, letterDate, spanText, topicWord } from '../../docs/app/js/explorer-words.js';
import { NONE, datePeriod, isoDay, openHolding } from '../../docs/app/js/holding.js';
import { toCmif } from '../../docs/app/js/cmif-writer.js';
import { useLanguage } from '../../docs/app/js/language.js';
import { locate, withPlaces } from '../../docs/app/js/places.js';
import { matchesLetterFilters } from '../../docs/js/letter-filters.js';
import { languageCodes } from '../../docs/js/language-codes.js';
import { classifyDate, mentionKeyIn } from '../../docs/js/utils.js';

globalThis.d3 = createRequire(import.meta.url)('../../docs/vendor/d3/d3.v7.min.js');
useLanguage('de');
const file = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-compact.json', import.meta.url), 'utf8'));
const table = JSON.parse(fs.readFileSync(new URL('../../docs/app/data/places.json', import.meta.url), 'utf8'));
const open = change => { const data = locate(expandArchive(structuredClone(file)), table); change?.(data); return createModel(openHolding(data)); };
/** A place without a number is known by its name, where that means one town only. */
const numberOf = at => table.places[at?.geonames_id || (Object.hasOwn(table.byName, at?.name) ? table.byName[at.name] : null)];
const m = open(), geo = createGeo(m);
const views = ['persons', 'map', 'languages', 'topics', 'letters'];
const at = (list, name) => list.findIndex(entry => entry.name === name);
const person = name => at(m.people, name), place = name => m.places[at(m.places, name)].key;
const complete = patch => withNumbers(m, geo, { ...EMPTY, ...patch });
const chosen = (patch, model = m) => { const fail = filter(model, complete(patch)); return model.order.filter(i => !fail[i]); };
const sorted = list => [...list].sort((a, b) => a - b);
const query = (state, model = m) => {
    const parts = new URLSearchParams();
    for (const [key, value] of Object.entries(writeState(model, 'schuchardt', state))) for (const one of [value].flat()) if (one !== null) parts.append(key, one);
    return parts;
};
const LACOMBE = person('Lacombe, Georges'), URQUIJO = m.people.findIndex(p => p.name.startsWith('Urquijo'));

const count = patch => chosen(patch).length;
/** The hits of the search beside a choice, counted as the page counts them. */
const search = (words, state = complete({})) => suggestions(m, words, patch => count(taking(m, state, patch)));

test('every choice holds the letters that fit it in the source file', () => {
    const { letters } = expandArchive(structuredClone(file));
    const { key: topic, name: topicName } = m.topics.toSorted((a, b) => b.letters.length - a.letters.length)[3];
    const lacombe = x => [x.sender?.name, x.recipient?.name].includes('Lacombe, Georges');
    const urquijo = x => [x.sender?.name, x.recipient?.name].includes(m.people[URQUIJO].name);
    const from = (...names) => x => names.includes(x.place_sent?.name);
    const subjects = x => (x.mentions?.subjects || []).map(subject => subject.label);
    const unplaced = x => !x.place_sent || x.place_sent.name === 'Unbekannt';
    const hasNoPoint = x => !unplaced(x) && !numberOf(x.place_sent);
    const french = x => x.language?.code === 'fr';
    const cases = [
        [{}, () => true], [{ persons: [LACOMBE] }, lacombe], [atPlace(place('Graz')), from('Graz')], [{ places: [place('Genf'), place('Wien')] }, from('Genf', 'Wien')],
        [atPlace(NONE), unplaced], [atPlace(UNMAPPED), hasNoPoint], [atPlace(INEXACT), x => hasNoPoint(x) || (!unplaced(x) && numberOf(x.place_sent).length > 2)], [{ topics: [topic] }, x => subjects(x).includes(topicName)], [{ topics: [NONE] }, x => !subjects(x).length],
        [{ languages: ['fr'] }, french], [inYears(1884), x => x.date?.startsWith('1884')], [inYears(1880, 1889), x => x.date?.startsWith('188')],
        // A letter dated to a year is not one of a month or a day in it
        [{ start: '1884-07', end: '1884-07' }, x => x.date?.startsWith('1884-07')], [{ start: '1884-07-13', end: '1884-07-13' }, x => x.date === '1884-07-13'], [UNDATED, x => !x.date],
        [{ persons: [LACOMBE], languages: ['fr'], ...inYears(1910, 1912) }, x => lacombe(x) && french(x) && /^191[0-2]/.test(x.date)],
        [{ persons: [URQUIJO], topics: [topic], ...atPlace(place('Graz')) }, x => urquijo(x) && subjects(x).includes(topicName) && from('Graz')(x)]
    ];
    for (const [patch, fits] of cases) {
        const wanted = letters.flatMap((x, i) => (fits(x) ? [i] : []));
        assert.ok(wanted.length, JSON.stringify(patch));
        assert.deepEqual(sorted(chosen(patch)), wanted, JSON.stringify(patch));
    }
    for (const p of m.people.keys()) assert.equal(count({ persons: [p] }), m.people[p].letters.length, m.people[p].name);
});

test('t02 letters with four persons in four years', () => {
    const names = ['Vinson, Julien', 'Azkue y Aberasturi, Resurrección María de', 'Jud, Jakob', 'Leite de Vasconcelos, José'];
    assert.deepEqual(names.map(name => count({ ...inYears(1915, 1918), persons: [person(name)] })), [0, 0, 32, 3]);
});

test('t03 only one side survives', () => {
    assert.deepEqual([FROM, TO].map(direction => count({ persons: [person('Pogatscher, Alois')], direction }) > 0), [false, true]);
});

test('t05 a person who is only mentioned', () => {
    const uhlenbeck = [...m.holding.persons.values()].find(p => p.name.startsWith('Uhlenbeck, C'));
    assert.equal(uhlenbeck.letters.length, 0);
    const mention = uhlenbeck.key;
    assert.deepEqual([count({ mention }), count({ mention, direction: FROM }), count({ mention, persons: [LACOMBE], direction: TO })], [134, 42, 35]);
});

test('t08 a topic in two periods with its base', () => {
    const topic = m.topics.find(entry => entry.name === 'Portugiesisch').key;
    const periods = [inYears(1880, 1889), inYears(1890, 1899)];
    assert.deepEqual(periods.map(years => count({ topics: [topic], ...years })), [95, 21]);
    assert.deepEqual(periods.map(years => [count(years), count(years) - count({ topics: [NONE], ...years })]), [[2367, 1525], [1667, 963]]);
});

test('t11 and t12 places, and letters without one', () => {
    assert.deepEqual([count(atPlace(place('Genf'))), count({ persons: [person('Allamand, Pauline')], ...atPlace(place('Genf')) }), count(atPlace(NONE))], [41, 15, 576]);
    const richter = { persons: [person('Richter, Elise')], direction: TO };
    assert.deepEqual([NONE, place('Wien'), place('Rom'), place('Bad Gastein')].map(key => count({ ...richter, ...atPlace(key) })), [36, 2, 1, 1]);
});

test('the word for the remaining values means exactly the letters of their colour', () => {
    const inColour = of => [...of.keys()].filter(i => of[i] === REST_GROUP);
    assert.deepEqual(sorted(chosen(atPlace(REST))), inColour(m.place.of));
    assert.deepEqual(sorted(chosen({ languages: [REST] })), inColour(m.language.of));
});

test('the sides of a person add up to all letters, and each letter stands on its own side', () => {
    const parts = [FROM, TO, BETWEEN, OPEN].map(direction => chosen({ direction }));
    assert.deepEqual(sorted(parts.flat()), [...Array(m.n).keys()]);
    const name = i => m.holding.letters[i].sender?.name;
    assert.ok(parts[FROM].every(i => name(i) === 'Schuchardt, Hugo'));
    assert.deepEqual([chosen({ persons: [LACOMBE], direction: FROM }), chosen({ persons: [LACOMBE], direction: TO })].map(list => list.length), [289, 235]);
    assert.ok(chosen({ persons: [LACOMBE], direction: TO }).every(i => name(i) === 'Lacombe, Georges'));
    assert.equal(viewpoint(m, [LACOMBE]).about, m.ego);
});

test('years, colours and letters without a year add up', () => {
    for (const patch of [{}, { persons: [LACOMBE] }, { languages: ['fr'] }]) {
        const letters = chosen(patch), counts = countYears(m, letters, { side: m.egoSides });
        const sum = list => list.reduce((a, b) => a + b, 0);
        assert.equal(sum(counts.up) + sum(counts.down), letters.length);
        assert.equal(sum(counts.sides[0]) + sum(counts.sides[1]) + sum(counts.between) + sum(counts.open), letters.length);
        assert.equal(counts.up[0] + counts.down[0], letters.filter(i => m.holding.facts[i].period === null).length);
        const slot = 1912 - m.span[0] + 1;
        assert.equal(counts.up[slot] + counts.down[slot], letters.filter(i => m.holding.letters[i].date?.startsWith('1912')).length);
    }
    assert.ok(m.group.every(g => g < GROUPS));
    assert.deepEqual(m.language.top.map(entry => entry.key), ['de', 'fr', 'it', 'es', 'en']);
});

/** Everything drawBars() draws, as colour and area. */
const drawn = (letters, side, options) => {
    const boxes = [], g = { save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, fillRect(x, y, w, h) { boxes.push({ colour: this.fillStyle, area: w * h }); } };
    drawBars(g, m, countYears(m, letters, { side }), { x0: 0, x1: 9999, w: 8, x: year => (year - m.span[0]) * 8 }, 200, 4, options);
    return boxes;
};
const areaOf = (boxes, colours) => boxes.filter(({ colour }) => colours.includes(colour)).reduce((sum, { area }) => sum + area, 0);

test('the figure draws the dated letters of the central person only, the others are counted apart', () => {
    const letters = chosen({}), dated = letters.filter(i => m.year[i]), sides = Uint8Array.from(letters, (_, i) => i % 4);
    const all = drawn(letters, sides).reduce((sum, { area }) => sum + area, 0);
    const own = dated.filter(i => sides[i] === FROM || sides[i] === TO).length;
    // A gap of one pixel and four pixels for each letter
    assert.ok(Math.abs(all / (7 * 4) - own) < 1, `${all / 28} ${own}`);
    const counts = countYears(m, letters, { side: sides }), sum = list => list.reduce((a, b) => a + b, 0);
    assert.equal(sum(counts.between), letters.filter(i => sides[i] === BETWEEN).length);
    assert.equal(sum(counts.open), letters.filter(i => sides[i] === OPEN).length);
});

test('a small row keeps the two most frequent colours, and no letter is lost with the others', () => {
    const letters = chosen({}), kept = mainGroups(m, letters);
    assert.deepEqual(kept.map(g => m.language.top[g].key), ['de', 'fr']);
    const whole = drawn(letters, m.egoSides), calm = drawn(letters, m.egoSides, { kept });
    const colours = [0, 1, 2, 3, 4].map(g => groupColour(m, g));
    assert.equal(areaOf(calm, colours.slice(2)), 0);
    for (const colour of colours.slice(0, 2)) assert.ok(Math.abs(areaOf(calm, [colour]) - areaOf(whole, [colour])) < 0.01);
    // The remaining values join the grey they have in the large figure, because two greys were not told apart
    const grey = groupColour(m, REST_GROUP), others = [...colours.slice(2), grey];
    assert.ok(Math.abs(areaOf(calm, [grey]) - areaOf(whole, others)) / areaOf(whole, others) < 0.02);
    assert.notEqual(grey, PALE);
    // Fewer than two languages leave fewer colours, never one that has no letter
    assert.deepEqual(mainGroups(m, m.languages.find(({ key }) => key === 'it').letters).map(g => m.language.top[g].key), ['it']);
});

test('the codes of a language', () => {
    const cases = { de: 'de', 'de-AT': 'de', ger: 'de', deu: 'de', lat: 'la', fra: 'fr', 'la, de': 'la de', 'en he': 'en he', 'en|de': '', 'de/fr': '', '': '', None: 'None',
        'http://www.iana.org/bcp47/fr': 'fr', 'http://lexvo.org/id/iso639-3/ita': 'it' };
    for (const [target, wanted] of Object.entries(cases)) assert.equal(languageCodes(target).join(' '), wanted, target);
    assert.deepEqual(languageCodes(null), []);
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
        {}, { persons: [LACOMBE], direction: TO, view: 'persons' }, { mention, languages: [NONE] }, { places: [place('Genf'), place('Wien')], topics: [topic] },
        atPlace(place('Graz'), 2), atPlace(place('Graz'), EARTH), atPlace(NONE), beyondFrame(1, [-300, -20, 40, 500]), { languages: [REST], topics: [NONE] },
        { ...inYears(1880, 1889), direction: FROM, letter: chosen({ ...inYears(1880, 1889), direction: FROM })[7] }, { start: '1884-07-13', end: '1884-07-20' }, inYears(1912), UNDATED, { list: true }, { view: 'map' }, { view: 'letters', sort: '-person' }, { persons: [LACOMBE, URQUIJO], languages: ['fr', 'es'], topics: [topic, NONE] },
        { places: [place('Genf'), `${place('Graz')}@1`, NONE], beyond: [1, -300, -20, 40, 500] }
    ].map(complete);
    for (const state of states) assert.deepEqual(readState(m, geo, query(state), views), state);
});

test('an open letter belongs to the choice, which gives up the parts it does not fit', () => {
    // The letters between Schuchardt and Cuervo of July 1884, counted in the file: 7, 13 and 17 July
    const cuervo = person('Cuervo, Rufino José'), of = date => chosen({ persons: [cuervo], ...inYears(date) })[0];
    const day = { persons: [cuervo], ...inYears('1884-07-13') };
    assert.deepEqual(opening(m, complete(day), of('1884-07-13')), complete({ ...day, letter: of('1884-07-13') }));
    for (const date of ['1884-07-07', '1884-07-17']) assert.deepEqual(opening(m, complete(day), of(date)), complete({ persons: [cuervo], letter: of(date) }));
    const graz = { persons: [cuervo], ...atPlace(place('Graz')), languages: ['es'] }, away = chosen({ persons: [cuervo], languages: ['es'] }).find(i => m.places[m.placeOf[i]].name === 'Paris');
    assert.deepEqual(opening(m, complete({ ...graz, view: 'letters' }), away), complete({ persons: [cuervo], languages: ['es'], letter: away }));
    // An address someone changed by hand says the same as the page
    assert.deepEqual(readState(m, geo, query(complete({ ...graz, letter: away })), views), complete({ persons: [cuervo], languages: ['es'], letter: away }));
});

test('a place is found by its names in other languages and shown as the source names it', async () => {
    const { fetch } = globalThis;
    globalThis.fetch = async address => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(address, 'utf8')) });
    const model = createModel(openHolding(await withPlaces(expandArchive(structuredClone(file)))));
    globalThis.fetch = fetch;
    const { letters } = expandArchive(structuredClone(file));
    const places = words => suggestions(model, words, patch => chosen(patch, model).length).filter(({ list }) => list === 'places').map(({ name, count: n }) => [name, n]);
    const from = name => letters.filter(letter => letter.place_sent?.name === name).length;
    assert.equal(from('Genf'), 41);
    for (const words of ['Geneva', 'Genève', 'Genf']) assert.deepEqual(places(words)[0], ['Genf', 41]);
    // Two numbers in the source, one place
    assert.deepEqual(places('Vienna')[0], ['Wien', from('Wien')]);
});

test('what the holding does not know is reported and the rest still holds', () => {
    const wrong = 'person=nobody&mentions=nobody&place=nowhere&topic=none&letter-language=xx&direction=up&start=abc&letter=none&view=chaos&sort=size';
    const unknown = [];
    assert.deepEqual(readState(m, geo, new URLSearchParams(wrong), views, unknown), complete({}));
    assert.deepEqual(unknown.sort(), [['dates', 'abc'], ['languages', 'xx'], ['letters', 'none'], ['persons', 'nobody'], ['places', 'nowhere'], ['topics', 'none']]);
    // Someone who is only mentioned is known, also as an old address calls them
    const known = [], { key: named } = [...m.holding.persons.values()].find(p => p.mentions.length && !p.letters.length);
    for (const address of [`person=${named}`, `mentions=${named}`, 'start=1890&end=1899', 'letter-language=_none', '']) readState(m, geo, new URLSearchParams(address), views, known);
    assert.deepEqual(known, []);
    const { key } = m.people[LACOMBE];
    const half = readState(m, geo, new URLSearchParams(`person=${encodeURIComponent(key)}&place=nowhere&place=${encodeURIComponent(place('Graz'))}&start=1912&end=1911`), views);
    assert.deepEqual(half, complete({ persons: [LACOMBE], ...atPlace(place('Graz')) }));
    assert.equal(readState(m, geo, new URLSearchParams('start=1700&end=1710'), views).start, null);
});

test('an address of the published pages finds a person who is only mentioned and the second number of Vienna', () => {
    const { letters } = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-letters.json', import.meta.url), 'utf8'));
    const named = mentionKeyIn(letters);
    for (const key of ['2047', '2509', '3021', '3305']) {
        const state = readState(m, geo, new URLSearchParams({ person: key }), views);
        assert.deepEqual([state.persons, state.mention], [[], key]);
        assert.equal(count(state), letters.filter(letter => matchesLetterFilters(letter, { mention: key, mentionKey: named })).length);
    }
    assert.equal(readState(m, geo, new URLSearchParams({ person: m.people[LACOMBE].key }), views).mention, null);
    const vienna = letters.filter(letter => ['2761369', '2761368'].includes(letter.place_sent?.geonames_id));
    for (const words of [['2761369'], ['2761368'], ['2761369', '2761368']]) {
        const state = readState(m, geo, new URLSearchParams(words.map(word => ['place', word])), views);
        assert.deepEqual([state.places, count(state)], [[place('Wien')], vienna.length]);
    }
    assert.deepEqual(readState(m, geo, new URLSearchParams({ place: '2761369@2' }), views).places, [`${place('Wien')}@2`]);
});

test('countries and regions are places of their own without a point on the map', () => {
    const { letters } = expandArchive(structuredClone(file));
    const inArea = letters.flatMap(({ place_sent: from }, i) => (numberOf(from)?.[2] ? [i] : []));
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
    for (const patch of [{ persons: [LACOMBE] }, atPlace(place('Graz'), 0), atPlace(REST), { languages: [REST] }, { topics: [m.topics[7].key] }]) {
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

test('values of one kind are joined by "or" and the kinds by "and", as in the published filter', () => {
    const { letters } = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-letters.json', import.meta.url), 'utf8'));
    const people = [LACOMBE, URQUIJO, person('Trebitsch, Rudolf')], topics = m.topics.toSorted((a, b) => b.letters.length - a.letters.length).slice(0, 2).map(topic => topic.key);
    const some = (key, values) => letter => values.some(value => matchesLetterFilters(letter, { [key]: value }));
    const inLanguages = keys => letter => matchesLetterFilters(letter, { languages: keys });
    const during = (min, max) => letter => matchesLetterFilters(letter, { temporal: { min, max } });
    const keys = people.map(p => m.people[p].key), cities = [place('Genf'), place('Rom')];
    const cases = [
        [{ persons: people }, some('person', keys)], [{ topics }, some('subject', topics)], [{ places: cities }, some('place', cities)], [{ languages: ['fr', 'es'] }, inLanguages(['fr', 'es'])],
        [{ persons: people, languages: ['fr', 'es'] }, some('person', keys), inLanguages(['fr', 'es'])],
        [{ persons: people, topics, ...inYears(1908, 1913) }, some('person', keys), some('subject', topics), during(1908, 1913)],
        [{ persons: people, topics, languages: ['de', 'fr'], places: [place('Paris'), place('Graz')] }, some('person', keys), some('subject', topics), inLanguages(['de', 'fr']), some('place', [place('Paris'), place('Graz')])]
    ];
    for (const [patch, ...tests] of cases) {
        const wanted = letters.filter(letter => tests.every(test => test(letter))).map(letter => letter.id).sort();
        assert.ok(wanted.length, JSON.stringify(patch));
        assert.deepEqual(chosen(patch).map(i => m.holding.letters[i].id).sort(), wanted, JSON.stringify(patch));
    }
    // The answers of docs/js/tests/test-mentions.js, which come from a separate reading in Python
    assert.deepEqual([{ persons: [URQUIJO], direction: TO }, { persons: [URQUIJO], direction: FROM }, { persons: [URQUIJO] }].map(count), [243, 278, 521]);
    const mention = m.people[URQUIJO].key, named = mentionKeyIn(letters);
    assert.equal(count({ mention }), 313);
    assert.equal(count({ mention, languages: ['fr', 'es'] }), letters.filter(letter => matchesLetterFilters(letter, { mention, mentionKey: named, languages: ['fr', 'es'] })).length);
});

test('a circle, a place and what lies beyond the edge are joined like places', () => {
    const numbers = patch => new Set(complete(patch).placeNumbers), beyond = beyondFrame(2, [-200, -200, 200, 200]);
    const circle = atPlace(place('Graz'), 0), rome = atPlace(place('Rom'));
    const all = numbers({ places: [...circle.places, ...rome.places], beyond: beyond.beyond });
    assert.deepEqual([...all].sort(), [...new Set([...numbers(circle), ...numbers(rome), ...numbers(beyond)])].sort());
});

test('a further value joins those of its kind, and every value has a way to be taken away', () => {
    const one = after(m, complete({}), { persons: [LACOMBE] }), two = adding(m, one, { persons: [URQUIJO] });
    assert.deepEqual(two.persons, [LACOMBE, URQUIJO]);
    assert.deepEqual(adding(m, two, { persons: [URQUIJO] }).persons, two.persons);
    // Choosing without the plus means exactly this one
    assert.deepEqual(after(m, two, { persons: [URQUIJO] }).persons, [URQUIJO]);
    const more = adding(m, adding(m, two, { languages: ['fr'] }), atPlace(place('Graz')));
    const words = choices(m, more);
    assert.deepEqual(words.map(({ word, isFurther }) => [word, isFurther]), [['Lacombe, Georges', false], [m.people[URQUIJO].name, true], ['Graz und Umgebung', false], ['Französisch', false]].map(([word, isFurther]) => [word.replace(' und Umgebung', ''), isFurther]));
    assert.deepEqual(words.map(({ rest }) => choices(m, rest).length), [3, 3, 3, 3]);
    assert.deepEqual(words[0].rest.persons, [URQUIJO]);
});

test('the list is sorted by date, person, place and language in both directions, with what is missing at the end', () => {
    const order = createOrder(m), { letters } = m.holding, ego = m.people[m.ego].key;
    // One person can be written in two ways, the list shows one of them
    const partner = i => m.people.find(({ key }) => key !== ego && [letters[i].sender, letters[i].recipient].some(p => p && [p.id, p.name].includes(key)))?.name;
    const collator = new Intl.Collator('de'), isSorted = (list, sign) => list.every((value, at) => !at || sign * collator.compare(list[at - 1], value) <= 0);
    assert.deepEqual(order(null, m.ego), m.order);
    for (const sign of ['', '-']) {
        const dates = order(`${sign}date`, m.ego).map(i => letters[i].date), dated = dates.filter(Boolean).map(date => date.slice(0, 4));
        assert.ok(dates.slice(dated.length).every(date => !date));
        assert.deepEqual(dated, dated.toSorted((a, b) => (sign ? b - a : a - b)));
        const people = order(`${sign}person`, m.ego).map(partner), towns = order(`${sign}place`, m.ego).map(i => (letters[i].place_sent?.name === 'Unbekannt' ? '' : m.places[m.placeOf[i]].name));
        assert.ok(isSorted(people.filter(Boolean), sign ? -1 : 1));
        assert.ok(isSorted(towns.filter(Boolean), sign ? -1 : 1));
        assert.equal(towns.slice(towns.filter(Boolean).length).filter(Boolean).length, 0);
        const languages = order(`${sign}language`, m.ego).map(i => letters[i].language?.code), blocks = languages.filter((code, at) => code !== languages[at - 1]);
        assert.equal(blocks.length, new Set(languages).size);
        assert.ok(blocks.indexOf('de') < blocks.indexOf('it') === !sign);
    }
});

test('choosing the same again takes it back, another choice closes the letter', () => {
    const state = after(m, { ...EMPTY, letter: 5, list: true }, { persons: [LACOMBE] });
    assert.deepEqual([state.persons, state.letter, state.list], [[LACOMBE], null, false]);
    assert.ok(!isChosen(after(m, state, { persons: [LACOMBE] })));
    assert.deepEqual(after(m, state, atPlace(place('Graz'))).persons, [LACOMBE]);
    assert.deepEqual(after(m, after(m, state, atPlace(place('Graz'), 1)), atPlace(place('Graz'), 1)).places, []);
});

test('a way is read from an address with one end or both, and only with places of the holding', () => {
    const [graz, wien] = [place('Graz'), place('Wien')];
    assert.deepEqual(readWay(m, wayTo(graz, wien)), { from: { key: graz, around: null }, to: { key: wien, around: null } });
    assert.deepEqual(readWay(m, `${graz}@2~${wien}@-1`), { from: { key: graz, around: 2 }, to: { key: wien, around: -1 } });
    assert.deepEqual(readWay(m, wayTo(null, wien)), { from: null, to: { key: wien, around: null } });
    for (const word of [graz, `${graz}~`, '~', `nowhere~${wien}`, `${graz}~nowhere`]) assert.equal(readWay(m, word), null, word);
    // The archive names no place of receipt, so a way in a link is reported and shows all letters
    const lost = [], state = readState(m, geo, new URLSearchParams(`route=${graz}~${wien}`), views, lost);
    assert.deepEqual([m.ways, state.ways, lost], [false, [], [['goals', `${graz}~${wien}`]]]);
});

test('the search names the number of letters it leads to', () => {
    for (const words of ['lacombe', 'Genf', 'Portugiesisch', 'French', '13.7.1884', '1915 bis 1918', 'uhlenbeck', 'Baskisch']) {
        const found = search(words);
        assert.ok(found.length, words);
        for (const { name, patch, count } of found) assert.equal(chosen(patch).length, count, `${words}: ${name}`);
    }
    // Nobody wrote in 1860, between the first letter and the next ones
    assert.deepEqual(search('1860').map(({ count }) => count), [0]);
    for (const words of ['gibtesnicht', '1700']) assert.deepEqual(search(words), [], words);
});

test('a hit of the search replaces its own kind and keeps the rest of the choice', () => {
    const years = inYears(1915, 1918), state = complete({ persons: [LACOMBE], topics: [m.topics[7].key], ...years });
    const [vinson] = search('Vinson, Julien', complete({ persons: [LACOMBE], ...years })), jud = search('Jud, Jakob', complete({ ...years }))[0];
    assert.deepEqual([vinson.count, jud.count], [0, 32]);
    const { persons, topics, start, end } = taking(m, state, jud.patch);
    assert.deepEqual({ persons, topics, start, end }, { persons: [person('Jud, Jakob')], topics: state.topics, start: '1915', end: '1918' });
    const dated = taking(m, { ...state, letter: 5 }, search('13.7.1884')[0].patch);
    assert.deepEqual([dated.persons, dated.topics, dated.start, dated.end, dated.letter], [[LACOMBE], state.topics, '1884-07-13', '1884-07-13', null]);
    assert.deepEqual(taking(m, complete(UNDATED), inYears(1884)).undated, false);
    // The same hit again takes nothing back, which only a click on the page does
    assert.deepEqual(taking(m, state, { persons: [LACOMBE] }).persons, [LACOMBE]);
});

test('whoever is mentioned has a hit of their own for it, also beside their letters', () => {
    const { letters } = JSON.parse(fs.readFileSync(new URL('../../docs/data/hsa-letters.json', import.meta.url), 'utf8'));
    const spitzer = m.people[person('Spitzer, Leo')], named = mentionKeyIn(letters);
    const kinds = words => search(words).filter(({ name }) => name === words).map(({ list, count }) => [list, count]);
    assert.deepEqual(kinds('Spitzer, Leo'), [['persons', 447], ['alsoMentioned', 148]]);
    assert.equal(letters.filter(letter => matchesLetterFilters(letter, { mention: spitzer.key, mentionKey: named })).length, 148);
    const uhlenbeck = [...m.holding.persons.values()].find(p => p.name.startsWith('Uhlenbeck, C'));
    assert.deepEqual(kinds(uhlenbeck.name), [['mentioned', 134]]);
    // A person others name more often than they wrote still comes first with their letters
    const often = m.people.filter(p => p.mentions.length > p.letters.length + 5).slice(0, 40);
    assert.ok(often.length > 20);
    for (const { name } of often) assert.deepEqual(kinds(name).slice(0, 1).map(([list]) => list), ['persons'], name);
    // Their own letters never mention them, so one replaces the other
    const chosenOne = complete({ persons: [person('Spitzer, Leo'), LACOMBE] }), mention = { mention: spitzer.key };
    assert.deepEqual([taking(m, chosenOne, mention).persons, after(m, chosenOne, mention).mention], [[LACOMBE], spitzer.key]);
    assert.equal(taking(m, complete(mention), { persons: [person('Spitzer, Leo')] }).mention, null);
    assert.equal(taking(m, complete(mention), { persons: [LACOMBE] }).mention, spitzer.key);
});

test('the longest pause lies between two letters dated to the day', () => {
    const pause = (name, model = m) => { const found = longestPause(model, exchangeWith(model, { persons: [at(model.people, name)], partner: null })); return found && [isoDay(found.from), isoDay(found.to), lasting(found.from, found.to)]; };
    assert.deepEqual(pause('Baudouin de Courtenay, Jan'), ['1912-06-30', '1920-07-07', '8 Jahre']);
    // As docs/js/tests/test-mentions.js has it
    assert.deepEqual(pause('D´Ovidio, Francesco'), ['1915-01-10', '1919-11-07', '4 Jahre 9 Monate']);
    // Between the two days there is no letter of the exchange that could have been written then
    const days = date => date && datePeriod(date);
    let seen = 0, vague = 0;
    for (const p of m.others.filter(p => m.people[p].letters.length > 20)) {
        const letters = exchangeWith(m, { persons: [p], partner: null }), found = longestPause(m, letters);
        if (!found) continue;
        seen++;
        assert.deepEqual([found.before, found.after].map(i => m.holding.letters[i].date), [isoDay(found.from), isoDay(found.to)]);
        const dates = letters.map(i => m.holding.letters[i].date).filter(Boolean);
        assert.ok(dates.every(date => days(date).end <= found.from || days(date).start >= found.to), m.people[p].name);
        // Without the letters dated to a month or year another pause can be longer
        const exact = letters.filter(i => m.holding.letters[i].date?.length === 10);
        if (longestPause(m, exact).days > found.days) vague++;
    }
    assert.ok(seen > 50 && vague > 0, `${seen} ${vague}`);
    assert.equal(longestPause(m, m.people[LACOMBE].letters.slice(0, 1)), null);
    // Several persons or none have no pause in common
    assert.deepEqual([[], [m.ego], [LACOMBE, URQUIJO]].map(persons => exchangeWith(m, { persons, partner: null })), [null, null, null]);
});

test('beside the central person one name is enough for an exchange', () => {
    const read = text => { const unknown = [], state = readState(m, geo, new URLSearchParams(text), views, unknown); return [state.persons, state.partner, unknown]; };
    const key = p => m.people[p].key;
    assert.deepEqual(read(`person=${key(m.ego)}&with=${key(LACOMBE)}`), [[LACOMBE], null, []]);
    assert.deepEqual(read(`person=${key(LACOMBE)}&with=${key(m.ego)}`), [[LACOMBE], null, []]);
    assert.deepEqual(read(`person=${key(LACOMBE)}&with=${key(URQUIJO)}`), [[LACOMBE], null, [['exchanges', m.people[URQUIJO].name]]]);
    assert.deepEqual(read(`with=${key(LACOMBE)}`), [[], null, [['exchanges', m.people[LACOMBE].name]]]);
});

test('the days around a letter hold the letters of all persons', () => {
    const { letters } = m.holding, cuervo = letters.findIndex(({ date, recipient }) => date === '1884-07-13' && recipient.name.startsWith('Cuervo'));
    const around = daysAround(m, cuervo);
    assert.deepEqual(around, { start: '1884-07-10', end: '1884-07-16', count: letters.filter(({ date }) => date?.length === 10 && date >= '1884-07-10' && date <= '1884-07-16').length });
    assert.equal(count({ start: around.start, end: around.end }), around.count);
    assert.ok(around.count > 1);
    for (const length of [4, 7]) assert.equal(daysAround(m, letters.findIndex(({ date }) => date?.length === length)), null);
    assert.equal(daysAround(m, letters.findIndex(({ date }) => !date)), null);
    assert.deepEqual([spanText(around.start, around.end), spanText('1884-06-29', '1884-07-05'), spanText('1884-12-30', '1885-01-05'), spanText('1884', '1885'), spanText('1884-07', '1884-09'), spanText('1884-07', '1884-08-16')],
        ['10. bis 16. Juli 1884', '29. Juni bis 5. Juli 1884', '30. Dezember 1884 bis 5. Januar 1885', '1884 bis 1885', 'Juli bis September 1884', 'Juli 1884 bis 16. August 1884']);
});

test('a language as a subject is told apart from the language of the letters', () => {
    const topics = new Map(expandArchive(structuredClone(file)).letters.flatMap(({ mentions }) => mentions.subjects.map(({ label, category }) => [label, category])));
    for (const { key, name } of m.topics) assert.equal(topicWord(m.holding, key), ['lexvo', 'hsa_language'].includes(topics.get(name)) ? `Sprache ${name}` : name);
    const found = search('Baskisch');
    assert.deepEqual(['Sprache Baskisch', 'Baskisch'].map(name => found.find(entry => entry.name === name).list), ['topics', 'languages']);
    assert.equal(choices(m, complete({ topics: [m.topics.find(entry => entry.name === 'Latein').key] }))[0].word, 'Thema Sprache Latein');
});

test('previous and next letter belong to the same exchange', () => {
    for (const i of m.people[LACOMBE].letters.slice(0, 40)) assert.equal(exchangeOf(m, i, []).letters.length, 524);
});

test('a day of an unknown year is written in the language of the page', () => {
    // "--02-03" stands without words in the letters of Otto Nicolai
    const { text: dateText, yearless: dateYearless } = classifyDate({ when: '--02-03' }), letter = { dateText, dateYearless };
    assert.equal(letterDate(letter), '3. Februar, Jahr unbekannt');
    useLanguage('en');
    try { assert.equal(letterDate(letter), '3 February, year unknown'); } finally { useLanguage('de'); }
    // A saved file keeps the value of the source and none of the words written here
    assert.match(toCmif([{ letters: [{ letter: { ...letter, senders: [] } }], meta: {}, title: 'Nicolai' }], '2026-12-25'), /<date when="--02-03"\/>/);
    // Words of the source stay as they are
    assert.equal(letterDate({ dateText: '14. April' }), '14. April');
});

test('a date is written as exact as it is known', () => {
    const date = (letter, short) => letterDate(letter, { short });
    assert.deepEqual([date({ date: '1884-07-13' }, true), date({ date: '1884-07-13' }), date({ date: '1884-07' }, true), date({ date: '1884' }), date({})], ['13.7.1884', '13. Juli 1884', '7.1884', '1884', 'ohne Datum']);
    assert.deepEqual([date({ date: '1884-07-10', dateTo: '1884-07-16' }, true), date({ date: '1884-07-10', dateTo: '1884-07-16' }), date({ date: '1884-07-10', dateTo: '1884-08-02' }, true)], ['10.–16.7.1884', '10. bis 16. Juli 1884', '10.7.–2.8.1884']);
    assert.deepEqual([date({ date: '1884', dateBound: 'notAfter' }, true), date({ date: '1884', dateBound: 'notBefore' }), date({ date: '1884', dateInferred: true })], ['bis 1884', 'frühestens 1884', '[1884]']);
    const span = (date, dateTo) => [letterDate({ date, dateTo }), letterDate({ date, dateTo }, { short: true })];
    assert.deepEqual(span('1777-01-01', '1777-12-31'), ['1777', '1777']);
    assert.deepEqual(span('1777-03-01', '1777-03-31'), ['März 1777', '3.1777']);
    assert.deepEqual(span('1776-02-01', '1776-02-29'), ['Februar 1776', '2.1776']);
    assert.deepEqual(span('1777-03-01', '1778-04-30'), ['März 1777 bis April 1778', '3.1777–4.1778']);
    assert.deepEqual(span('1777-01-01', '1777-12-30'), ['1. Januar bis 30. Dezember 1777', '1.1.–30.12.1777']);
});

test('a person bears the name of their letters, also where mentions with the same number name another', () => {
    assert.equal(m.holding.persons.get('10370821').name, 'Stürzinger, Jacob');
    assert.equal(m.holding.persons.get('71525296').name, 'Boehmer, Eduard');
});

test('both sides of the axis have the same first number of the scale', () => {
    const read = (up, down) => {
        const written = [];
        scaleLines({ fillRect() {}, fillText: (text, _, y) => written.push([Number(text), y]) }, { x0: 0, x1: 100 }, 300, .4, up, down, String);
        return { up: written.filter(([, y]) => y < 300).map(([n]) => n), down: written.filter(([, y]) => y > 300).map(([n]) => n) };
    };
    // The upper side is too low for the step of the lower one, as in the archive
    assert.deepEqual(read(99, 409), { up: [50], down: [50, 200, 400] });
    assert.deepEqual(read(409, 409), { up: [200, 400], down: [200, 400] });
    assert.deepEqual(read(409, 0), { up: [200, 400], down: [] });
});
