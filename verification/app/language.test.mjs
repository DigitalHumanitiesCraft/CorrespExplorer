// Both languages are complete, nothing visible stands outside the catalogues, and dates and names are read as
// people write them. What an address means is checked by explorer.test.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { expandArchive } from '../../docs/app/js/archive.js';
import { openHolding } from '../../docs/app/js/holding.js';
import { CATALOGUES, compare, counted, dateText, number, readDate, readSpan, t, useLanguage } from '../../docs/app/js/language.js';
import { findEntries } from '../../docs/app/js/explorer-search.js';

const { de, en } = CATALOGUES;

const app = new URL('../../docs/app/', import.meta.url);
const read = name => fs.readFileSync(new URL(name, app), 'utf8');
const sources = fs.readdirSync(new URL('js/', app)).filter(f => !['de.js', 'en.js'].includes(f) && !f.startsWith('text-')).map(f => [f, read(`js/${f}`)]);
const holding = openHolding(expandArchive(JSON.parse(fs.readFileSync(new URL('../data/hsa-compact.json', app), 'utf8'))));

const paths = (node, at = '') => Object.entries(node).flatMap(([key, value]) =>
    (value && typeof value === 'object' && !Array.isArray(value) ? paths(value, `${at}${key}.`) : [[`${at}${key}`, value]]));

test('both catalogues hold the same texts of the same kind', () => {
    const german = paths(de);
    const english = new Map(paths(en));
    assert.deepEqual(german.map(p => p[0]).sort(), [...english.keys()].sort());
    for (const [key, value] of german) {
        assert.equal(typeof english.get(key), typeof value, key);
        if (typeof value === 'function') assert.equal(english.get(key).length, value.length, key);
        else assert.ok(value.length && english.get(key).length, key);
    }
});

test('no text is the same in both languages unless it is meant to be', () => {
    // Names, and words both languages share
    const same = new Set(['title.app', 'monthInput', 'explorer.search.persons', 'explorer.kinds.persons', 'explorer.archive.title', 'explorer.topic', 'explorer.sorts.person', 'explorer.origin']);
    const english = new Map(paths(en));
    const shape = value => (typeof value === 'function' ? value.toString().replace(/^[^=]*=>/, '').replace(/\$\{[^}]*\}/g, '') : String(value));
    const equal = paths(de).filter(([key, value]) => /[a-zäöü]{3}/i.test(shape(value)) && shape(value) === shape(english.get(key))).map(p => p[0]);
    assert.deepEqual(equal.filter(key => !same.has(key) && !key.startsWith('entry.')), []);
});

test('no key stands twice in a catalogue, where the later text would replace the earlier one', () => {
    for (const file of fs.readdirSync(new URL('js/', app)).filter(f => ['de.js', 'en.js'].includes(f) || f.startsWith('text-'))) {
        const groups = [];
        for (const [mark, key] of read(`js/${file}`).replace(/\/\/.*|\/\*[^]*?\*\/|`(?:[^`\\]|\\.)*`|'(?:[^'\\\n]|\\.)*'/g, "''").matchAll(/[{}]|([A-Za-z]\w*):/g)) {
            if (mark === '{') groups.push(new Set());
            else if (mark === '}') groups.pop();
            else if (groups.length) { assert.ok(!groups.at(-1).has(key), `${file}: ${key}`); groups.at(-1).add(key); }
        }
        assert.equal(groups.length, 0, file);
    }
});

test('every text is used and every used text exists', () => {
    const code = sources.map(s => s[1]).join('\n');
    const known = paths(de).map(p => p[0]);
    const groups = new Set(known.flatMap(key => key.split('.').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('.'))));
    for (const [, path] of code.matchAll(/\bt((?:\.\w+)+)/g)) {
        const parts = path.slice(1).split('.');
        if (groups.has(parts.join('.'))) continue;
        // What follows a text itself belongs to the string or the list
        while (parts.length && !known.includes(parts.join('.'))) parts.pop();
        assert.ok(parts.length, `t${path} is missing`);
    }
    for (const [file, text] of sources) if (file.startsWith('explorer')) {
        for (const [, name] of text.matchAll(/(?<![-\w])(?:words|say)\.(\w+)/g)) assert.ok(name in de.explorer, `${file}: ${name} is missing`);
    }
    for (const key of known) {
        const [name, group] = key.split('.').reverse();
        const used = new RegExp(`\\.${name}\\b`).test(code) || (group && new RegExp(`\\.${group}\\[|Object\\.keys\\(words\\)`).test(code));
        assert.ok(used, `${key} is never used`);
    }
});

test('page and code hold no words outside the catalogues', () => {
    const visible = read('index.html').replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, ' ').trim();
    // Signs and the codes of the languages are named by the code
    assert.equal(visible.replace(/[+−×\s]/g, ''), 'CorrespExplorerDEEN');
    assert.doesNotMatch(read('index.html'), /(aria-label|title|placeholder|alt)="/);
    // A quoted text with a capital and a space is a sentence for readers. A title inside a name, the name of a
    // licence or of a typeface is none.
    const allowed = words => words === 'Kurfürst ' || /^CC BY|^GeoNames, CC|^Inter, /.test(words);
    for (const [file, code] of sources) {
        const text = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, words] of text.matchAll(/'([A-ZÄÖÜ][^'\n]* [^'\n]*)'/g)) assert.ok(allowed(words), `${file}: ${words}`);
    }
});

test('numbers, dates, plurals and spans follow the language', () => {
    useLanguage('de');
    assert.deepEqual([number(11576), dateText('1884-07-13'), dateText('1884-07'), dateText('1884')],
        ['11.576', '13. Juli 1884', 'Juli 1884', '1884']);
    assert.deepEqual([counted(t.explorer.letters, 1), counted(t.explorer.letters, 0)], ['1 Brief', '0 Briefe']);
    assert.ok(compare('Österreich', 'Paris') < 0);
    useLanguage('en');
    assert.deepEqual([number(11576), dateText('1884-07-13'), dateText('1884-07')], ['11,576', '13 July 1884', 'July 1884']);
    assert.deepEqual([counted(t.explorer.letters, 1), counted(t.explorer.letters, 0)], ['1 letter', '0 letters']);
    useLanguage('de');
});

test('dates are read as people write them', () => {
    const written = { '13.7.1884': '1884-07-13', '13. Juli 1884': '1884-07-13', '13 July 1884': '1884-07-13', 'Jul 1884': '1884-07', '7.1884': '1884-07', 1884: '1884', '1884-07-13': '1884-07-13', '31.2.1884': null, '13.13.1884': null, Mayer: null };
    for (const [text, iso] of Object.entries(written)) assert.equal(readDate(text), iso, text);
});

test('two years are read as a period, also in the wrong order', () => {
    const years = { from: '1915', to: '1918' };
    for (const text of ['1915 bis 1918', '1915 to 1918', '1915-1918', '1915–1918', '1918 bis 1915']) assert.deepEqual(readSpan(text), years, text);
    assert.deepEqual(readSpan('13.7.1884'), { from: '1884-07-13', to: '1884-07-13' });
    const week = { from: '1884-07-10', to: '1884-07-16' };
    for (const text of ['10 to 16 July 1884', '10. bis 16. Juli 1884', '10. bis 16.7.1884', '10 July to 16 July 1884']) assert.deepEqual(readSpan(text), week, text);
    assert.deepEqual(readSpan('Juli bis September 1884'), { from: '1884-07', to: '1884-09' });
    for (const text of ['40 to 16 July 1884', 'Leite de Vasconcelos', 'Bad-Ischl', '1915 bis morgen']) assert.equal(readSpan(text), null, text);
});

test('a topic named by a language is found by its name in the interface', () => {
    for (const [code, query] of [['en', 'Portuguese'], ['en', 'Georgian'], ['de', 'Portugiesisch']]) {
        useLanguage(code);
        const name = query === 'Georgian' ? 'Georgisch' : 'Portugiesisch';
        assert.ok(findEntries(holding, query).some(e => e.list === 'topics' && e.name === name), `${code} ${query}`);
    }
    useLanguage('de');
});

test('the search puts the beginning of a name before its middle', () => {
    const first = (query, n = 1) => findEntries(holding, query).slice(0, n).map(e => e.name);
    assert.equal(findEntries(holding, 'Genf').find(e => e.list === 'places').name, 'Genf');
    assert.deepEqual(first('lacombe'), ['Lacombe, Georges']);
    assert.deepEqual(first('Georges Lacombe'), ['Lacombe, Georges']);
    assert.deepEqual(first('Michaelis'), ['Michaëlis de Vasconcelos, Carolina']);
    assert.deepEqual(first('gibtesnicht'), []);
});
