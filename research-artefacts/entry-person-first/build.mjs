// The persons with most letters in the Hugo Schuchardt Archiv, with their letters per year, for the
// figure of the proposed start page. Run from the repository root: node research-artefacts/entry-person-first/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { axisYear, letterRecipients, letterSenders, personKey } from '../../docs/js/utils.js';

const SHOWN = 6;
const { letters } = JSON.parse(readFileSync(new URL('../../docs/data/hsa-letters.json', import.meta.url)));
const persons = new Map();
for (const letter of letters) {
    const parties = new Map([...letterSenders(letter), ...letterRecipients(letter)].map(p => [personKey(p), p]));
    for (const [key, person] of parties) {
        if (!key || !person.name) continue;
        if (!persons.has(key)) persons.set(key, { key, name: person.name, letters: 0, years: {} });
        const entry = persons.get(key);
        entry.letters++;
        const year = axisYear(letter);
        if (year !== null) entry.years[year] = (entry.years[year] || 0) + 1;
    }
}
const years = letters.map(letter => axisYear(letter)).filter(year => year !== null);
// The first of the ranking is Schuchardt himself, whose papers these are
const ranked = [...persons.values()].sort((a, b) => b.letters - a.letters).slice(1, SHOWN + 1);
writeFileSync(new URL('most-letters.json', import.meta.url), JSON.stringify({
    letters: letters.length, from: Math.min(...years), to: Math.max(...years), persons: ranked
}) + '\n');
console.log(ranked.map(p => `${p.name} ${p.letters}`).join(', '));
