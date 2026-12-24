// Both languages are complete, nothing visible stands outside the catalogues, and an address
// brings back exactly the state it was written from.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import de from '../../docs/app/js/de.js';
import en from '../../docs/app/js/en.js';
import { readAddress, writeAddress } from '../../docs/app/js/address.js';
import { expandArchive } from '../../docs/app/js/archive.js';
import { NO_CHOICE, NONE, openHolding } from '../../docs/app/js/holding.js';
import { compare, counted, dateText, length, number, readDate, readSpan, t, useLanguage } from '../../docs/app/js/language.js';
import { findEntries } from '../../docs/app/js/search.js';

const app = new URL('../../docs/app/', import.meta.url);
const read = name => fs.readFileSync(new URL(name, app), 'utf8');
const sources = fs.readdirSync(new URL('js/', app)).filter(f => !['de.js', 'en.js'].includes(f)).map(f => [f, read(`js/${f}`)]);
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
    const same = new Set(['title.app', 'kinds.persons', 'orders.name', 'monthInput', 'letter.before', 'letter.after']);
    const english = new Map(paths(en));
    const shape = value => (typeof value === 'function' ? value.toString().replace(/^[^=]*=>/, '').replace(/\$\{[^}]*\}/g, '') : String(value));
    for (const [key, value] of paths(de)) {
        const words = shape(value);
        if (/[a-zäöü]{3}/i.test(words) && !same.has(key)) assert.notEqual(words, shape(english.get(key)), key);
    }
});

test('every text is used and every used text exists', () => {
    const code = sources.map(s => s[1]).join('\n');
    const known = new Set(paths(de).map(p => p[0]));
    const groups = new Set([...known].filter(k => k.includes('.')).map(k => k.split('.')[0]));
    for (const [, name] of code.matchAll(/\bt\.(\w+)/g)) assert.ok(known.has(name) || groups.has(name), `t.${name} is missing`);
    for (const key of known) {
        const [name, part] = key.split('.');
        const used = part ? new RegExp(`\\bt\\.${name}\\.${part}\\b|\\bt\\.${name}\\[`).test(code) || (name === 'heading' && new RegExp(`\\bh\\.${part}\\b`).test(code)) : new RegExp(`\\bt\\.${name}\\b`).test(code) || name === 'monthInput';
        assert.ok(used, `${key} is never used`);
    }
});

test('page and code hold no words outside the catalogues', () => {
    const visible = read('index.html').replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, ' ').trim();
    assert.equal(visible, 'CorrespExplorer');
    assert.doesNotMatch(read('index.html'), /(aria-label|title|placeholder|alt)="/);
    // A quoted text with a capital and a space is a sentence for readers. Only names of sources may be one.
    const allowed = new Set(['Hugo Schuchardt Archiv']);
    for (const [file, code] of sources) {
        const text = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, words] of text.matchAll(/'([A-ZÄÖÜ][^'\n]* [^'\n]*)'/g)) assert.ok(allowed.has(words), `${file}: ${words}`);
    }
});

test('numbers, dates, plurals and spans follow the language', () => {
    useLanguage('de');
    assert.deepEqual([number(11576), dateText('1884-07-13'), dateText('1884-07'), dateText('1884'), dateText(null)],
        ['11.576', '13. Juli 1884', 'Juli 1884', '1884', 'ohne Datum']);
    assert.deepEqual([counted(t.letters, 1), counted(t.letters, 0), length(2929), length(400)], ['1 Brief', '0 Briefe', '8 Jahre', '13 Monate']);
    assert.ok(compare('Österreich', 'Paris') < 0);
    useLanguage('en');
    assert.deepEqual([number(11576), dateText('1884-07-13'), dateText('1884-07'), dateText(null)], ['11,576', '13 July 1884', 'July 1884', 'undated']);
    assert.deepEqual([counted(t.letters, 1), counted(t.letters, 0), length(2929)], ['1 letter', '0 letters', '8 years']);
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

test('an address brings back the state it was written from', () => {
    const [someone, another] = holding.rows.map(r => r.below);
    const topic = holding.topics.keys().next().value;
    const states = [
        { choice: { ...NO_CHOICE }, order: 'count', letter: null },
        { choice: { ...NO_CHOICE, persons: [someone, another], senders: [someone], topics: [topic, NONE], from: '1880', to: '1889' }, order: 'pause', letter: 4711 },
        { choice: { ...NO_CHOICE, mentioned: [someone], places: [NONE], languages: ['de'], from: '1884-07-13', to: '1884-07-13' }, order: 'name', letter: null },
        { choice: { ...NO_CHOICE, undated: true }, order: 'count', letter: null }
    ];
    for (const state of states) {
        const { state: back, unknown } = readAddress(writeAddress(state, 'en', holding), holding);
        assert.deepEqual(back, state);
        assert.deepEqual(unknown, []);
    }
    const wrong = readAddress('?person=nobody&start=abc&letter=none&order=chaos', holding);
    assert.deepEqual(wrong.unknown, ['nobody', 'abc', 'none', 'chaos']);
    assert.deepEqual(wrong.state, states[0]);
});
