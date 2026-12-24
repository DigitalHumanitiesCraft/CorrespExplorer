import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../docs/data/hsa-letters.json', import.meta.url);
const output = new URL('../docs/data/atlas/people.json', import.meta.url);
const { letters } = JSON.parse(readFileSync(source));
const names = new Map();
// Only well-formed identifiers become an address that the browser later sends to correspSearch
const wellFormed = {
    gnd: ['https://d-nb.info/gnd/', /^[0-9]{5,12}(?:-?X|-[0-9])?$/i],
    viaf: ['https://viaf.org/viaf/', /^[0-9]+$/]
};
for (const letter of letters) {
    const participants = [...(letter.senders || [letter.sender]), ...(letter.recipients || [letter.recipient])];
    for (const person of participants) {
        if (!person?.name || !person.id) continue;
        const [base, pattern] = wellFormed[person.authority] || [];
        if (!pattern?.test(person.id)) continue;
        const uri = base + person.id;
        if (!names.has(uri)) names.set(uri, [person.name, person.authority.toUpperCase(), person.id]);
    }
}
const entries = [...names].map(([uri, [name, authority, id]]) => [name + ' (' + authority + ' ' + id + ')', uri])
    .sort(([a], [b]) => a.localeCompare(b, 'de'));
writeFileSync(output, JSON.stringify(entries) + '\n');
