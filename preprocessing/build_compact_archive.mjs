// Writes the bundled archive in the short form the new interface loads first.
// Persons, places and topics stand once in lists, the letters are columns of numbers.
//   node preprocessing/build_compact_archive.mjs          writes docs/data/hsa-compact.json
//   node preprocessing/build_compact_archive.mjs --check  fails when the file is not equal to hsa-letters.json
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expandArchive } from '../docs/app/js/archive.js';

const SOURCE = new URL('../docs/data/hsa-letters.json', import.meta.url);
const TARGET = new URL('../docs/data/hsa-compact.json', import.meta.url);

/** Numbers for values, the most frequent first, so that the columns stay short. */
function numbered(values) {
    const count = new Map();
    for (const value of values) {
        const key = JSON.stringify(value);
        count.set(key, (count.get(key) || 0) + 1);
    }
    const keys = [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
    const index = new Map(keys.map((key, i) => [key, i]));
    return { list: keys.map(key => JSON.parse(key)), of: value => index.get(JSON.stringify(value)) };
}

const person = ({ name, id, authority }) => [name, id, authority];
const commonStart = texts => texts.reduce((a, b) => {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(0, i);
});

export function compactArchive({ meta, letters }) {
    const persons = numbered(letters.flatMap(l => [l.sender, l.recipient, ...l.mentions.persons].map(person)));
    const places = numbered(letters.map(l => l.place_sent));
    const mentionedPlaces = numbered(letters.flatMap(l => l.mentions.places));
    const topics = numbered(letters.flatMap(l => l.mentions.subjects));
    const languages = numbered(letters.map(l => l.language));
    const idStart = commonStart(letters.map(l => l.id));
    const topicStart = commonStart(topics.list.map(t => t.uri).filter(Boolean));
    const columns = { id: [], date: [], sender: [], recipient: [], place: [], language: [], topics: [], persons: [], places: [] };
    for (const l of letters) {
        columns.id.push(l.id.slice(idStart.length));
        columns.date.push(l.date);
        columns.sender.push(persons.of(person(l.sender)));
        columns.recipient.push(persons.of(person(l.recipient)));
        columns.place.push(places.of(l.place_sent));
        columns.language.push(languages.of(l.language));
        columns.topics.push(l.mentions.subjects.map(topics.of));
        columns.persons.push(l.mentions.persons.map(p => persons.of(person(p))));
        columns.places.push(l.mentions.places.map(mentionedPlaces.of));
    }
    return {
        meta, idStart, urlStart: letters[0].url.slice(0, -letters[0].id.length), topicStart,
        persons: persons.list, places: places.list, mentionedPlaces: mentionedPlaces.list,
        topics: topics.list.map(t => [t.uri && t.uri.slice(topicStart.length), t.label, t.category]),
        languages: languages.list, columns
    };
}

const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
if (!process.argv.includes('--check')) {
    fs.writeFileSync(TARGET, JSON.stringify(compactArchive(source)) + '\n');
}
const rebuilt = expandArchive(JSON.parse(fs.readFileSync(TARGET, 'utf8')));
assert.deepEqual(rebuilt.meta, source.meta);
assert.equal(rebuilt.letters.length, source.letters.length);
rebuilt.letters.forEach((letter, i) => assert.deepEqual(letter, source.letters[i], source.letters[i].id));
console.log(`${rebuilt.letters.length} letters equal in every field`);
