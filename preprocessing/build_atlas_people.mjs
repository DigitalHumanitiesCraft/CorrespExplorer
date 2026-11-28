import { readFileSync, writeFileSync } from 'node:fs';
import { correspondentURI } from '../docs/js/atlas-people.js';

const source = new URL('../docs/data/hsa-letters.json', import.meta.url);
const output = new URL('../docs/data/atlas/people.json', import.meta.url);
const { letters } = JSON.parse(readFileSync(source));
const names = new Map();
for (const letter of letters) {
    const participants = [...(letter.senders || [letter.sender]), ...(letter.recipients || [letter.recipient])];
    for (const person of participants) {
        if (!person?.name || !person.id) continue;
        const candidate = person.authority === 'viaf' ? 'https://viaf.org/viaf/' + person.id
            : person.authority === 'gnd' ? 'https://d-nb.info/gnd/' + person.id : '';
        const uri = candidate && correspondentURI(candidate);
        if (uri && !names.has(uri)) names.set(uri, [person.name, person.authority.toUpperCase(), person.id]);
    }
}
const entries = [...names].map(([uri, [name, authority, id]]) => [name + ' (' + authority + ' ' + id + ')', uri])
    .sort(([a], [b]) => a.localeCompare(b, 'de'));
writeFileSync(output, JSON.stringify(entries) + '\n');
