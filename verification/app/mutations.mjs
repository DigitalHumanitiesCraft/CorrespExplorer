// Changes one rule at a time in a copy of the application and expects a test to fail for it.
//   node verification/app/mutations.mjs [part/parts]   for example 1/3, so that parts can run side by side
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const MUTATIONS = [
    ['a way with an unknown place is no way', 'explorer-geo.js', 'if (to && m.placeAt.has(to.key)', 'if (to'],
    ['an old link to a place of receipt', 'old-links.js', '= [`~${placeKey(', '= [`${placeKey('],
    ['mentions of a party are not counted twice', 'holding.js', '|| parties.has(key)', ''],
    ['missing topics are counted', 'explorer-model.js', '(f.topics.length ? [] : [i])', '(f.topics.length ? [i] : [])'],
    ['colours need half of the letters', 'explorer-model.js', 'place.known >= n * ENOUGH && ', 'place.known > 0 && '],
    ['a period of a whole month', 'explorer-words.js', '[4, 7].find(isWhole)', '[4].find(isWhole)'],
    ['a period that is no whole year', 'explorer-words.js', ' && isoDay(datePeriod(dateTo.slice(0, length)).end) === dateTo', ''],
    ['one Vienna', 'holding.js', 'const key = twin ? twin.key : placeKey(place);', 'const key = placeKey(place);'],
    ['undated letters stand last', 'holding.js', '?.start ?? Infinity', '?.start ?? -Infinity'],
    ['the neighbour after', 'holding.js', 'dated[at + 1]', 'dated[at + 2]'],
    ['the beginning of a name first', 'explorer-search.js', 'b.start - a.start || b.weight', 'b.weight'],
    ['impossible dates', 'language.js', '!== Number(d)) return null', '=== 99) return null'],
    ['a period in the wrong order', 'language.js', 'from <= to ? { from, to } : { from: to, to: from }', '{ from, to }'],
    ['topics by their name in the interface', 'explorer-search.js', ', topicLanguage(p.key))', ')'],
    ['an exchange holds both persons', 'holding.js', 'persons: pair,', 'persons: [pair[0]],'],
    ['a higher form has fewer letters', 'entry-layout.js', 'named ? Math.max(0, last - LEVEL) : 0', '0'],
    ['German words for a date without a year', 'explorer-words.js', 'letter.dateYearless ? yearlessText(letter.dateYearless) : letter.dateText', 'letter.dateText'],
    ['a date without a year lost in a saved file', 'cmif-writer.js', 'words || letter.dateYearless ||', 'words ||'],
    ['a missing translation', 'en.js', '        loading: ', '        loads: '],
    ['a German text in English', 'text-explorer.js', "otherPlaces: 'other places of writing'", "otherPlaces: 'übrige Schreiborte'"],
    ['plural in English', 'text-explorer.js', "n === 1 ? 'letter' : 'letters'", "n < 2 ? 'letter' : 'letters'"],
    ['the name of the letters before that of the mentions', 'holding.js', 'letters.size ? letters : mentions', 'mentions.size ? mentions : letters'],
    ['a place found by its name says so', 'places.js', 'if (sure) place.foundByName = sure;', ''],
    ['only a place without a number is found by its name', 'places.js', '!place.geonames_id && ', ''],
    ['an area stands at no point', 'places.js', "if (area) place.area = area;\n        else if", 'if'],
    ['located places keep their coordinates', 'places.js', 'Object.assign(place, { lat, lon })', 'Object.assign(place, { lat })'],
    ['a word outside the catalogues', 'explorer-list.js', 'const LINE = 28;', "const LINE = 28;\nconst note = 'Bitte warten Sie';"],
    ['a group of places is all others', 'explorer-model.js', 'return all.filter(p => !coloured.has(p));', 'return all;'],
    ['places without a point hold the regions', 'explorer-model.js', 'return all.filter(p => !m.places[p].at);', 'return all.filter(lacking);'],
    ['languages of the archive are subjects too', 'explorer-words.js', "['lexvo', 'hsa_language']", "['lexvo']"],
    ['the search marks a language as a subject', 'explorer-search.js', "list === 'topics' ?", 'false ?'],
    ['a direction of the choice', 'explorer-model.js', 'side[i] === state.direction', 'side[i] !== state.direction'],
    ['periods lie wholly inside the chosen years', 'explorer-model.js', 'period.start >= start && period.end <= end; }', 'period.end >= start && period.start <= end; }'],
    ['joined languages', 'explorer-model.js', 'return m.joined ? [...rest, NONE] : rest;', 'return [...rest, NONE, m.language.top[0].key];'],
    ['letters with one address are told apart', 'explorer-model.js', 'for (let copy = 2; taken.has(key); copy++)', 'for (let copy = 2; false; copy++)'],
    ['letters between others are drawn again', 'explorer-draw.js', 'if (at === BETWEEN) { between[slot]++; continue; }', 'if (at === BETWEEN) between[slot]++;'],
    ['the scale differs above and below', 'explorer-draw.js', 'lowest < step ? [lowest] : []', 'lowest < step && limit < step ? [lowest] : []'],
    ['the other colours of a row are lost', 'explorer-draw.js', 'others += count;', 'others = count;'],
    ['a row keeps its two rarest colours', 'explorer-draw.js', 'counts[b] - counts[a]).slice(0, 2)', 'counts[a] - counts[b]).slice(0, 2)'],
    ['circles at the edge of the map', 'explorer-geo.js', '!isInside(box, [head.x, head.y])', 'isInside(box, [head.x, head.y])'],
    ['a circle holds all its places', 'explorer-geo.js', 'head.members.push(place.p); head.count', 'head.count'],
    ['a code of three letters is a language of its own', '../../js/language-codes.js', 'LANGUAGE_CODES_639_2[code] || code', 'code'],
    ['a letter in the address', 'explorer-state.js', 'letter: s.letter === null ? null : m.keys[s.letter]', 'letter: s.letter'],
    ['a person in the address', 'explorer-state.js', 'person: s.persons.map(p => m.people[p].key)', 'person: s.persons'],
    ['unknown words of the address are ignored', 'explorer-state.js', 'return placesOf(m, key).length ||', 'return true ||'],
    ['the step of the map in the address', 'explorer-geo.js', 'EARTH : Number(step)', 'EARTH : 0'],
    ['the same choice again takes it back', 'explorer-state.js', 'next[key] = EMPTY[key]', 'next[key] = patch[key]'],
    ['another choice closes the letter', 'explorer-state.js', 'next.letter = null;', ''],
    ['the last day of a period', 'explorer-words.js', "'notAfter' ?", "'notBefore' ?"],
    ['several persons are joined by "or"', 'explorer-model.js', 'state.persons.flatMap(p => m.people[p].letters)', 'm.people[state.persons.at(-1)].letters'],
    ['several languages are joined by "or"', 'explorer-model.js', 'state.languages.flatMap(word', 'state.languages.slice(0, 1).flatMap(word'],
    ['places and what lies beyond the edge', 'explorer-geo.js', 'if (beyond) ', 'if (beyond && !places.length) '],
    ['the plus keeps what was chosen', 'explorer-state.js', 'new Set([...state[key], ...value])', 'new Set(value)'],
    ['one value is taken away', 'explorer-state.js', 'filter(one => one !== value)', 'filter(one => one === value)'],
    ['a further value says so', 'explorer-words.js', 'isFurther: i > 0', 'isFurther: false'],
    ['the order of the list', 'explorer-list.js', "startsWith('-') ? -1 : 1", "startsWith('-') ? 1 : 1"],
    ['what is missing stands last', 'explorer-list.js', '? Infinity : key * sign', '? Infinity * sign : key * sign'],
    ['the list by the other person', 'explorer-list.js', 'party !== own', 'party === own'],
    ['a person who is only mentioned', 'explorer-state.js', "(s.persons.length ? null : query.get('person'))", 'null'],
    ['the second number of a town', 'explorer-model.js', 'placeAt.set(key, placeOf[i])', 'placeAt.size'],
    ['a hit of the search keeps the rest', 'explorer-state.js', 'settle(m, state, { ...state, ...patch }, patch);\n/** A further', 'settle(m, state, { ...EMPTY, ...patch }, patch);\n/** A further'],
    ['the number of a hit', 'explorer-search.js', 'count: countOf(one.patch)', 'count: countOf(one.patch) + 1'],
    ['a year without letters is an answer', 'explorer-search.js', '>= m.span[0]) found', '>= m.span[0] && countOf(inYears(span.from, span.to))) found'],
    ['a second hit for those who are mentioned', 'explorer-search.js', "if (p.letters.length && p.mentions.length) test('alsoMentioned'", "if (!p.letters.length && p.mentions.length) test('alsoMentioned'"],
    ['the person before their mentions', 'explorer-search.js', 'Math.min(p.mentions.length, p.letters.length - 0.5)', 'p.mentions.length'],
    ['nobody is chosen in both ways', 'explorer-state.js', 'if (next.persons.includes(named))', 'if (false)'],
    ['no pause runs over a letter dated to a year', 'explorer-model.js', ' && !vague.some(({ start, end }) => start < day && end > before.day)', ''],
    ['a pause begins at a letter dated to the day', 'explorer-model.js', 'if (period && period.start === period.end) {', 'if (period) {'],
    ['the longest pause', 'explorer-model.js', 'length > (longest?.days ?? 0)', 'length > 0'],
    ['whole months of a pause', 'explorer-words.js', '(d2 < d1 ? 1 : 0)', '(d2 < d1 ? 0 : 0)'],
    ['three days around a letter', 'explorer-model.js', 'DAYS_AROUND = 3', 'DAYS_AROUND = 2'],
    ['only an exact day has days around it', 'explorer-model.js', 'if (!period || period.start !== period.end) return null;', 'if (!period) return null;'],
    ['what two dates have in common', 'explorer-words.js', 'first.length === last.length', 'first'],
    ['an open letter belongs to the choice', 'explorer-state.js', 'if (fail & DIM[part])', 'if (false)'],
    ['a place given up leaves no numbers', 'explorer-state.js', 'if (fail & DIM.place) next.placeNumbers = null;', ''],
    ['an address with a letter outside its choice', 'explorer-state.js', 's.letter === null ? s : opening(m, s, s.letter)', 's'],
    ['a place by its other names', 'explorer-search.js', 'p.letters.length, namesOf(holding, p)', "p.letters.length, ''"],
    ['a period in short', 'explorer-words.js', "from.slice(5, 7) === to.slice(5, 7) ? ''", "from ? ''"],
];

const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'correspexplorer-mutations-'));
for (const part of ['docs/app', 'docs/js', 'verification/app']) fs.cpSync(path.join(root, part), path.join(copy, part), { recursive: true });
fs.mkdirSync(path.join(copy, 'docs/data'));
fs.cpSync(path.join(root, 'docs/vendor/d3'), path.join(copy, 'docs/vendor/d3'), { recursive: true });
for (const name of ['hsa-compact.json', 'hsa-letters.json']) fs.copyFileSync(path.join(root, 'docs/data', name), path.join(copy, 'docs/data', name));

const run = () => spawnSync(process.execPath, ['--test', ...['domain', 'language', 'places', 'explorer', 'collected', 'entry'].map(name => path.join(copy, `verification/app/${name}.test.mjs`))], { encoding: 'utf8', cwd: copy });
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number);
const own = MUTATIONS.filter((_, i) => i % parts === part - 1);
let survived = 0;
if (run().status !== 0) {
    fs.rmSync(copy, { recursive: true });
    throw new Error('The tests fail before any change');
}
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
