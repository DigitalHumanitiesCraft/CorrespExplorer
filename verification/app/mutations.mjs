// Changes one rule at a time in a copy of the application and expects a test to fail for it.
//   node verification/app/mutations.mjs [part/parts]   for example 1/3, so that parts can run side by side
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const MUTATIONS = [
    ['a year counts only when it lies wholly inside', 'holding.js', 'f.period.start >= start && f.period.end <= end', 'f.period.end >= start && f.period.start <= end'],
    ['alternatives within one list', 'holding.js', 'keys.some(key => list.includes(key))', 'keys.every(key => list.includes(key))'],
    ['mentions of a party are not counted twice', 'holding.js', '|| parties.has(key)', ''],
    ['missing topics are counted', 'holding.js', "if (!keys.length || keys[0] === NONE) without++;", 'if (keys[0] === NONE) without++;'],
    ['one Vienna', 'holding.js', 'const key = twin ? twin.key : placeKey(place);', 'const key = placeKey(place);'],
    ['a date to a year fills the year in a pause', 'holding.js', 'if (period.end > last.end) last = period;', 'if (period.end > last.end) last = { ...period, end: period.start };'],
    ['undated letters stand last', 'holding.js', '?.start ?? Infinity', '?.start ?? -Infinity'],
    ['the neighbour after', 'holding.js', 'dated[at + 1]', 'dated[at + 2]'],
    ['no mark hides another', 'layout.js', 'this.levels[c] = level + levels', 'this.levels[c] = level'],
    ['every dated letter is drawn', 'layout.js', "        if (!period) return;\n        const date", "        if (!period || period.end !== period.start) return;\n        const date"],
    ['rows keep their distance', 'layout.js', 'y += above + below + gap;', 'y += above;'],
    ['kept marks only without a chosen letter', 'layout.js', 'if (row.letters.some(letter => chosen.has(letter))) return', 'if (false) return'],
    ['days around a letter', 'layout.js', 'const AROUND = 21;', 'const AROUND = 1;'],
    ['a letter in the address', 'address.js', "query.set('letter', holding.letters[letter].id)", "query.set('letter', letter)"],
    ['unknown values are named', 'address.js', 'if (!fits) unknown.push(value);', ''],
    ['an unknown order is named', 'address.js', '!ORDERS.includes(wanted)) unknown', 'false) unknown'],
    ['end of a period in the address', 'address.js', 'to: end || start', 'to: start'],
    ['the beginning of a name first', 'search.js', 'b.start - a.start || b.weight', 'b.weight'],
    ['impossible dates', 'language.js', '!== Number(d)) return null', '=== 99) return null'],
    ['a period in the wrong order', 'language.js', 'from <= to ? { from, to } : { from: to, to: from }', '{ from, to }'],
    ['topics by their name in the interface', 'search.js', ', topicLanguage(p.key))', ')'],
    ['letters of one side only', 'holding.js', 'side !== row.isAbove[0]', 'side === undefined'],
    ['a missing translation', 'en.js', "    noDate: ", "    noDates: "],
    ['a German text in English', 'en.js', /clear: '[^']*'/, "clear: 'Auswahl aufheben'"],
    ['plural in English', 'en.js', "n === 1 ? 'letter' : 'letters'}`,\n    title", "n < 2 ? 'letter' : 'letters'}`,\n    title"],
    ['an area stands at no point', 'places.js', "if (area) place.area = area;\n        else if", 'if'],
    ['located places keep their coordinates', 'places.js', 'Object.assign(place, { lat, lon })', 'Object.assign(place, { lat })'],
    ['a word outside the catalogues', 'panel.js', "const PAGE = 60;", "const PAGE = 60;\nconst note = 'Bitte warten Sie';"]
];

const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'correspexplorer-mutations-'));
for (const part of ['docs/app', 'docs/js', 'verification/app']) fs.cpSync(path.join(root, part), path.join(copy, part), { recursive: true });
fs.mkdirSync(path.join(copy, 'docs/data'));
fs.copyFileSync(path.join(root, 'docs/data/hsa-compact.json'), path.join(copy, 'docs/data/hsa-compact.json'));

const run = () => spawnSync(process.execPath, ['--test', ...['domain', 'language', 'places'].map(name => path.join(copy, `verification/app/${name}.test.mjs`))], { encoding: 'utf8', cwd: copy });
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number);
const own = MUTATIONS.filter((_, i) => i % parts === part - 1);
let survived = 0;
if (run().status !== 0) throw new Error('The tests fail before any change');
for (const [name, file, from, to] of own) {
    const target = path.join(copy, 'docs/app/js', file);
    const code = fs.readFileSync(target, 'utf8');
    const changed = code.replace(from, () => to);
    if (changed === code) throw new Error(`${name}: the place to change is gone`);
    fs.writeFileSync(target, changed);
    const found = run().status !== 0;
    if (!found) survived++;
    console.log(found ? 'found   ' : 'SURVIVED', name);
    fs.writeFileSync(target, code);
}
fs.rmSync(copy, { recursive: true });
console.log(`${own.length - survived} of ${own.length} found`);
process.exit(survived ? 1 : 0);
