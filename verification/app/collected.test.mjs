// Old addresses, the collection and the files, with real letters: node --test verification/app/collected.test.mjs
// Writing and reading CMIF needs a browser and is checked by collected_check.py.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { expandArchive } from '../../docs/app/js/archive.js';
import { createCollection, describeHolding } from '../../docs/app/js/collection.js';
import { createModel, placesOf } from '../../docs/app/js/explorer-model.js';
import { openHolding } from '../../docs/app/js/holding.js';
import { fromOldAddress } from '../../docs/app/js/old-links.js';
import { contentOf, fileName } from '../../docs/app/js/save.js';
import { csvCell } from '../../docs/js/utils.js';
import { LETTER_EXPORT_COLUMNS } from '../../docs/js/export.js';

const docs = new URL('../../docs/', import.meta.url);
const read = name => readFileSync(new URL(name, docs), 'utf8');
const archive = { ...expandArchive(JSON.parse(read('data/hsa-compact.json'))), sourceInfo: { type: 'archive', source: 'schuchardt' } };
const model = createModel(openHolding(archive));
const entries = archive.letters.map((letter, i) => [model.keys[i], letter]);
const register = new Set(JSON.parse(read('app/data/entry/persons.json')).persons.map(person => person[0]));
const editions = new Set(JSON.parse(read('app/data/entry/editions.json')).editions.map(edition => edition.source));

const HSA = 'json=data%2Fhsa-letters.json', LEXVO = 'http://lexvo.org/id/iso639-3/';
const query = gnd => `https://correspsearch.net/api/v2.0/tei-json.xql?s=${encodeURIComponent(`http://d-nb.info/gnd/${gnd}`)}`;
// Addresses as they stand in tests/, knowledge/ and research-artefacts/, with what they mean here and what is lost
const ADDRESSES = [
    ['index.html', {}],
    ['index.html?demo=true', {}],
    ['start.html?dataset=hsa#classic-preview', { source: 'schuchardt' }],
    ['compare.html', {}],
    ['explore.html?json=data/hsa-letters.json&view=overview', { source: 'schuchardt' }],
    [`explore.html?view=letters&${HSA}`, { source: 'schuchardt', list: '1' }],
    [`explore.html?view=letters&person=24731173&${HSA}`, { source: 'schuchardt', person: '24731173' }],
    [`explore.html?view=persons&${HSA}`, { source: 'schuchardt', view: 'persons' }],
    [`explore.html?view=persons&drawer=1&person=24731173&${HSA}`, { source: 'schuchardt', person: '24731173' }],
    [`explore.html?view=persons&drawer=1&yearMin=1912&yearMax=1927&person=18030027&partner=261931943&${HSA}`, { source: 'schuchardt', person: '18030027', start: '1912', end: '1927' }],
    [`explore.html?view=network&${HSA}&person=2898&partner=34446283`, { source: 'schuchardt', person: '2898' }, ['partner']],
    [`explore.html?view=network&${HSA}&variant=mentions`, { source: 'schuchardt', view: 'persons' }, ['variant']],
    [`explore.html?view=persons&yearMin=1919&yearMax=1921&mention=204703348&${HSA}`, { source: 'schuchardt', mentions: '204703348', start: '1919', end: '1921' }],
    [`explore.html?view=mentions-flow&${HSA}`, { source: 'schuchardt', view: 'persons' }, ['view']],
    [`explore.html?view=comparison&${HSA}&compareA=71397982&compareB=18030027&compareC=54151405`, { source: 'schuchardt', person: ['71397982', '18030027', '54151405'] }],
    [`explore.html?view=comparison&yearMin=1915&yearMax=1918&${HSA}&compareA=71397982&compareB=18030027&compareC=54151405&compareYear=1917`, { source: 'schuchardt', person: ['71397982', '18030027', '54151405'], start: '1917' }],
    [`explore.html?view=topics&${HSA}&variant=treemap`, { source: 'schuchardt', view: 'topics' }],
    [`explore.html?view=topics&subject=${encodeURIComponent(`${LEXVO}eus`)}&${HSA}&variant=treemap`, { source: 'schuchardt', topic: `${LEXVO}eus` }],
    [`explore.html?view=topics&person=12452649&${HSA}`, { source: 'schuchardt', person: '12452649', view: 'topics' }],
    [`explore.html?view=timeline&${HSA}&place=2778067&langs=de`, { source: 'schuchardt', place: '2778067', 'letter-language': 'de' }],
    [`explore.html?${HSA}&view=timeline&year=1887&langs=de`, { source: 'schuchardt', 'letter-language': 'de', start: '1887' }],
    [`explore.html?${HSA}&view=spacetime&place=2778067&year=1913&drawer=1`, { source: 'schuchardt', place: '2778067', start: '1913' }],
    [`explore.html?view=places&${HSA}&placeDetail=2778067`, { source: 'schuchardt', place: '2778067' }],
    [`explore.html?view=places&${HSA}&receiving=2778067&placeRole=received`, { source: 'schuchardt', route: '~2778067', view: 'map' }],
    [`explore.html?view=letters&${HSA}&search=Leo`, { source: 'schuchardt', list: '1' }, ['search']],
    [`explore.html?view=letters&${HSA}&letter=o%3Ahsa.letter.654`, { source: 'schuchardt', letter: 'o:hsa.letter.654' }],
    [`explore.html?view=activity&${HSA}&calendarYear=1921`, { source: 'schuchardt', start: '1921' }],
    [`explore.html?view=activity&${HSA}&calendarYear=1912&calendarDay=1912-02-04`, { source: 'schuchardt', start: '1912-02-04' }],
    [`explore.html?view=activity&${HSA}&calendarYear=1912&calendarDay=week-1912-01-29`, { source: 'schuchardt', start: '1912-01-29', end: '1912-02-04' }],
    [`explore.html?view=activity&${HSA}&calendarYear=1921&calendarDay=partial`, { source: 'schuchardt', start: '1921' }, ['calendarDay']],
    ['explore.html?files=data/local/files.json', { show: 'own' }, ['source']],
    ['explore.html?view=places&placeDetail=2778067&year=1913', { show: 'own' }, ['source', 'year', 'placeDetail']],
    ['briefwechsel.html?year=1912', { source: 'schuchardt', person: ['34446283', '18030027'], start: '1912' }],
    ['wissenskorb.html', { collected: '1' }],
    ['atlas.html?dataset=hsa&view=time&place=2778067&from=1913&to=1913', { source: 'schuchardt', place: '2778067', start: '1913' }],
    ['atlas.html?dataset=hsa&view=spacetime&from=1885&to=1913&place=2778067', { source: 'schuchardt', place: '2778067', start: '1885', end: '1913' }],
    ['atlas.html?dataset=triangle&view=collections', { person: 'd-nb.info/gnd/118554700' }],
    ['atlas.html?dataset=schoenbach&view=time&from=1900&to=1900', { source: 'https://raw.githubusercontent.com/acdh-oeaw/schoenbach/main/cmif_schoenbach.xml', start: '1900' }],
    ['atlas.html?dataset=schoenbach-comparison&collectionYear=1900', { source: 'schuchardt', person: '7520092' }],
    ['atlas.html?import=catalog', {}],
    [`atlas.html?source=${encodeURIComponent(query('116350725'))}&view=map&from=1904&to=1921&camera=top&geo=2778067`, { source: query('116350725'), place: '2778067', start: '1904', end: '1921' }],
    [`atlas.html?source=${encodeURIComponent(query('11938762X'))}&view=exchanges&from=1875&to=1921&camera=oblique`, { source: query('11938762X'), start: '1875', end: '1921', view: 'persons' }]
];
const values = to => {
    const search = new URLSearchParams(to);
    return Object.fromEntries([...new Set(search.keys())].map(key => [key, search.getAll(key).length > 1 ? search.getAll(key) : search.get(key)]));
};

test('an old address leads to its successor and names what is lost', () => {
    for (const [address, wanted, lost = []] of ADDRESSES) {
        for (const start of ['', 'https://digitalhumanitiescraft.github.io/CorrespExplorer/']) {
            const found = fromOldAddress(start + address);
            assert.deepEqual(values(found.to), wanted, address);
            assert.deepEqual(found.lost, lost, address);
        }
    }
    assert.equal(fromOldAddress('about.html'), null);
});

test('what an old address names exists in the archive, the entry and the editions', () => {
    for (const [address] of ADDRESSES) {
        const search = new URLSearchParams(fromOldAddress(address).to), all = name => search.getAll(name);
        if (search.get('source') !== 'schuchardt') {
            if (!search.has('source')) assert.ok(all('person').every(key => register.has(key)), address);
            else assert.ok(search.get('source').includes('/api/') || editions.has(search.get('source')), address);
            continue;
        }
        // Old links also gave persons who are only mentioned as `person`. The explorer decides what that means.
        assert.ok(all('person').every(key => model.holding.persons.has(key)), address);
        assert.ok(all('mentions').every(key => model.holding.persons.get(key).mentions.length), address);
        assert.ok(all('topic').every(key => model.topicAt.has(key)), address);
        assert.ok(all('place').every(key => placesOf(model, key).length), address);
        assert.ok(all('letter-language').every(key => model.languageAt.has(key)), address);
        assert.ok(all('letter').every(key => model.letterAt.has(key)), address);
    }
});

// The two tests that follow combine parameters of the published code, no whole address like them was found
test('periods narrow each other, and one that contradicts is named', () => {
    const time = rest => { const { to, lost } = fromOldAddress(`explore.html?${HSA}&${rest}`); return [values(to).start, values(to).end, values(to).undated, lost]; };
    assert.deepEqual(time('yearMin=1910&yearMax=1920&year=1913'), ['1913', undefined, undefined, []]);
    assert.deepEqual(time('yearMin=1910&yearMax=1920&year=1887'), ['1910', '1920', undefined, ['year']]);
    assert.deepEqual(time('undated=1&year=1887'), [undefined, undefined, '1', ['year']]);
    assert.deepEqual(time('feat=undated'), [undefined, undefined, '1', []]);
    assert.deepEqual(time('feat=undated,postmark'), [undefined, undefined, '1', ['feat']]);
    assert.deepEqual(time('yearMin=1910'), [undefined, undefined, undefined, []], 'one end alone never was a filter');
    assert.deepEqual(time('view=letters&day=1912-02-04&dayDirection=to'), ['1912-02-04', undefined, undefined, []]);
    assert.deepEqual(time('view=letters&day=1912-02-31'), [undefined, undefined, undefined, ['day']]);
});

test('several languages and a shared basket stay several', () => {
    assert.deepEqual(values(fromOldAddress(`explore.html?${HSA}&langs=de,fr,_none`).to)['letter-language'], ['de', 'fr', '_none']);
    const basket = `wissenskorb.html?${HSA}&basket_v=2&basket_dataset=${encodeURIComponent('preprocessed:data/hsa-letters.json')}`;
    assert.deepEqual(values(fromOldAddress(`${basket}&basket_persons=18030027,34446283`).to).person, ['18030027', '34446283']);
    const two = [model.keys[0], model.keys[1]];
    const letters = fromOldAddress(`${basket}&basket_letters=${encodeURIComponent(two.map(encodeURIComponent).join(','))}`);
    assert.deepEqual([letters.letters, letters.lost], [two, ['basket_letters']]);
    assert.deepEqual(values(fromOldAddress(`${basket}&basket_letters=${encodeURIComponent(encodeURIComponent(two[0]))}`).to), { source: 'schuchardt', letter: two[0] });
});

/** A browser storage with room for so many characters. */
function storageOf(room = Infinity) {
    const held = new Map();
    return {
        held, getItem: key => held.get(key) ?? null, removeItem: key => held.delete(key),
        setItem(key, value) { if (value.length > room) throw new DOMException('full', 'QuotaExceededError'); held.set(key, value); }
    };
}
const NAME = 'correspexplorer-collection';
const counts = one => one.all().map(({ id, letters }) => [id, letters.length, letters.filter(entry => entry.stored).length]);

test('letters are kept across holdings and visits', () => {
    const box = storageOf(), storage = () => box, first = createCollection({ storage });
    let calls = 0;
    const end = first.subscribe(() => { calls++; });
    assert.deepEqual(first.add(archive, ...entries[0]), { added: 1, refused: 0 });
    assert.deepEqual(first.addAll(archive, entries.slice(0, 5)), { added: 4, refused: 0 });
    assert.deepEqual(first.addAll(archive, entries.slice(0, 5)), { added: 0, refused: 0 });
    assert.equal(calls, 2);
    end();
    const again = createCollection({ storage });
    assert.deepEqual(counts(again), [['schuchardt', 5, 5]]);
    assert.deepEqual(again.all()[0].letters[0].letter, JSON.parse(JSON.stringify(entries[0][1])));
    assert.ok(again.has(archive, entries[4][0]) && !again.has(archive, entries[5][0]));
    assert.equal(again.remove('schuchardt', entries[4][0]), true);
    assert.equal(again.remove(archive, entries[4][0]), false);
    assert.equal(createCollection({ storage }).count(), 4);
    again.clear();
    assert.equal(box.held.size, 0);
    assert.equal(calls, 2, 'a subscription that has ended is not called');
});

test('a letter of an own file never reaches the storage', () => {
    const box = storageOf(), one = createCollection({ storage: () => box });
    const own = { ...archive, meta: { title: 'Privat' }, sourceInfo: { type: 'file', source: 'file', name: 'briefe.xml', identity: 'briefe.xml|1|1' } };
    one.addAll(own, entries.slice(0, 3));
    one.add(archive, ...entries[0]);
    assert.deepEqual(counts(one), [['file:briefe.xml|1|1', 3, 0], ['schuchardt', 1, 1]]);
    assert.doesNotMatch(box.held.get(NAME), /briefe\.xml|Privat/);
    const other = { ...own, sourceInfo: { ...own.sourceInfo, identity: 'briefe.xml|2|2' } };
    assert.equal(one.has(other, entries[0][0]), false, 'two files are never mixed');
});

test('a full, refused or damaged storage causes no error', () => {
    const size = n => { const box = storageOf(); createCollection({ storage: () => box }).addAll(archive, entries.slice(0, n)); return box.held.get(NAME).length; };
    const box = storageOf(size(4)), one = createCollection({ storage: () => box });
    one.addAll(archive, entries.slice(0, 3));
    one.addAll(archive, entries.slice(3, 9));
    assert.deepEqual(counts(one), [['schuchardt', 9, 3]]);
    one.remove(archive, entries[0][0]);
    assert.deepEqual(counts(one), [['schuchardt', 8, 2]]);
    assert.equal(createCollection({ storage: () => box }).count(), 2, 'a removed letter does not come back');

    const refused = createCollection({ storage: () => { throw new DOMException('no', 'SecurityError'); } });
    refused.add(archive, ...entries[0]);
    assert.deepEqual(counts(refused), [['schuchardt', 1, 0]]);
    for (const text of ['{', 'null', '[]', '{"version":1}', '{"version":1,"holdings":[null,{"id":"x"}]}', '{"version":1,"holdings":[{"id":"x","source":"x","meta":{},"letters":[["a",null]]}]}']) {
        const damaged = storageOf();
        damaged.setItem(NAME, text);
        assert.equal(createCollection({ storage: () => damaged }).count(), 0, text);
    }
    const later = storageOf(), text = '{"version":2,"holdings":{}}';
    later.setItem(NAME, text);
    createCollection({ storage: () => later }).add(archive, ...entries[0]);
    assert.equal(later.getItem(NAME), text, 'what a later version wrote stays');
});

test('the limit is kept and stated', () => {
    const one = createCollection({ storage: () => storageOf(), limit: 10 });
    assert.deepEqual(one.addAll(archive, entries.slice(0, 14)), { added: 10, refused: 4 });
    assert.deepEqual(one.add(archive, ...entries[20]), { added: 0, refused: 1 });
});

const group = { ...describeHolding(archive), choice: 'Lacombe, Georges', at: '?source=schuchardt&person=34446283', letters: entries.slice(0, 3).map(([key, letter]) => ({ key, letter })) };

test('every row of a table states its source, licence, day and choice', () => {
    const [head, ...rows] = contentOf('csv', [group]).split('\n');
    assert.equal(head, `\uFEFF${[...LETTER_EXPORT_COLUMNS, 'holding', 'source', 'licence', 'retrieved', 'choice', 'choice_address', 'letter_key'].join(',')}`);
    assert.equal(rows.length, 3);
    const about = ['Hugo Schuchardt Archiv', 'https://gams.uni-graz.at/context:hsa/CMIF', 'https://creativecommons.org/licenses/by/4.0/', '2026-11-28', group.choice, group.at];
    rows.forEach((row, i) => {
        assert.ok(row.startsWith(`"${entries[i][1].id}",`));
        assert.ok(row.endsWith([...about, entries[i][0]].map(csvCell).join(',')), row);
    });
    // The name of a file is the only text here that anyone can choose freely
    const file = contentOf('csv', [{ ...group, address: '=1+1.xml' }]);
    assert.ok(file.includes(`"'=1+1.xml"`) && !file.includes('"=1+1'));
});

test('a JSON file holds one holding as the published export does, or several', () => {
    const one = JSON.parse(contentOf('json', [group], '2026-12-25T10:00:00.000Z'));
    assert.deepEqual([one.format, one.letterCount, one.exported], ['CorrespExplorer JSON export', 3, '2026-12-25T10:00:00.000Z']);
    assert.deepEqual(one.source, { type: 'archive', source: 'https://gams.uni-graz.at/context:hsa/CMIF', title: group.title, licence: group.licence, retrieved: '2026-11-28' });
    assert.deepEqual(one.filters, { choice: group.choice, address: group.at });
    assert.deepEqual(one.letters, JSON.parse(JSON.stringify(group.letters.map(entry => entry.letter))));
    const two = JSON.parse(contentOf('json', [group, { ...group, choice: '', at: '' }]));
    assert.deepEqual(two.holdings.map(part => [part.letterCount, 'filters' in part]), [[3, true], [3, false]]);
});

test('a file name says what is in the file and is safe everywhere', () => {
    const day = '2026-12-25T10:00:00.000Z';
    assert.equal(fileName('csv', ['Hugo Schuchardt Archiv', 'Michaëlis de Vasconcelos, Carolina'], day), 'correspexplorer_hugo-schuchardt-archiv_michaelis-de-vasconcelos-carolina_2026-12-25.csv');
    assert.equal(fileName('xml', ['Fünf Briefe aus dem Nachlass von Anton Emanuel Schönbach'], day), 'correspexplorer_fuenf-briefe-aus-dem-nachlass-von-anton_2026-12-25.xml');
    assert.match(fileName('json', ['../..\\a:b*?"<>|', '日本'], day), /^correspexplorer_a-b_2026-12-25\.json$/);
});
