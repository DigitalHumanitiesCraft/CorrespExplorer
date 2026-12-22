// Persons of the Hugo Schuchardt Archiv for the search on the start page: name, key, letters from or
// to the person, letters of others that mention the person. The holding itself is far too large to
// load there, and correspSearch knows neither the mentions nor persons without authority record.
import { readFileSync, writeFileSync } from 'node:fs';
import { letterRecipients, letterSenders, mentionKeyIn, personKey } from '../docs/js/utils.js';

const source = new URL('../docs/data/hsa-letters.json', import.meta.url);
const output = new URL('../docs/data/atlas/archive-persons.json', import.meta.url);
const { letters } = JSON.parse(readFileSync(source));
const persons = new Map();
const keyOf = mentionKeyIn(letters);
const entry = person => {
    const key = keyOf(person);
    if (!key || !person.name) return null;
    if (!persons.has(key)) persons.set(key, { name: person.name, letters: 0, mentions: 0 });
    return persons.get(key);
};
for (const letter of letters) {
    const own = new Map([...letterSenders(letter), ...letterRecipients(letter)].map(person => [personKey(person), person]));
    for (const person of own.values()) {
        const found = entry(person);
        if (found) found.letters++;
    }
    for (const [key, person] of new Map((letter.mentions?.persons || []).map(p => [keyOf(p), p]))) {
        if (own.has(key)) continue;
        const found = entry(person);
        if (found) found.mentions++;
    }
}
const rows = [...persons].map(([key, { name, letters: own, mentions }]) => [name, key, own, mentions])
    .sort(([a], [b]) => a.localeCompare(b, 'de'));
writeFileSync(output, JSON.stringify(rows) + '\n');
console.log(rows.length + ' persons');
