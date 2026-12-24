// Test Suite: mentions as a view, a filter and a list, with the pauses and sums of an exchange. The
// expected counts come from verification/benchmark/research_tasks.py, a separate reading of the data
// file in Python, and stand for research tasks that readers failed at before.

import { assert } from './test-runner.js';
import { state } from '../state-manager.js';
import { matchesLetterFilters } from '../letter-filters.js';
import { mentionedMatches } from '../views/letters-view.js';
import { lettersAround, mentionFlows, longestPause, durationText, firstDated, subjectsOf, profileGrid } from '../views/person-profile.js';
import { selectionMarks } from '../views/view-support.js';
import { topicTotals } from '../views/persons-view.js';
import { lettersOfPeriod } from '../views/exchange-year-chart.js';
import { mondayOf } from '../views/calendar-history.js';
import { exchangeYears, indexExchanges } from '../exchange-analysis.js';
import { foldText, letterRecipients, letterSenders, mentionKeyIn, onlyMentioned, personCounts, personKey } from '../utils.js';

let hsa = null;
async function hsaLetters() {
    if (!hsa) hsa = (await (await fetch('data/hsa-letters.json')).json()).letters;
    return hsa;
}
const personOf = (letters, start) => {
    for (const letter of letters) {
        const people = [...letterSenders(letter), ...letterRecipients(letter), ...(letter.mentions?.persons || [])];
        const found = people.find(p => p.name?.startsWith(start));
        if (found) return { key: personKey(found), name: found.name, hasId: Boolean(found.id) };
    }
    throw new Error('Person fehlt im Bestand: ' + start);
};
const SCHUCHARDT = '261931943';

export const MentionsTests = {
    name: 'Erwähnungen, Pausen und Summen',

    setup() {},

    tests: [
        {
            name: 'mentionFlows: Gabelentz 1893 und 1894 mit sieben Schreibenden, auch dem ohne Normdatensatz',
            async run() {
                const all = await hsaLetters();
                const person = personOf(all, 'Gabelentz, Hans Georg');
                const flows = mentionFlows(all.filter(l => l.year === 1893 || l.year === 1894), person.key);
                assert(flows.naming.length === 10, `10 Briefe, gezählt ${flows.naming.length}`);
                assert(flows.writers.length === 7, `7 Schreibende, gezählt ${flows.writers.length}`);
                assert(flows.writers.some(w => w.name.startsWith('Schulenburg')), 'Schulenburg hat keine Kennung und zählt trotzdem');
            }
        },
        {
            name: 'mentionFlows: Schuchardt nennt 867 Personen, Azkue in 150, Urquijo in 127 Briefen',
            async run() {
                const all = await hsaLetters();
                const { named, naming } = mentionFlows(all, SCHUCHARDT, mentionKeyIn(all));
                assert(named.length === 867 && naming.length === 0, `${named.length} Genannte, ${naming.length} Nennungen`);
                assert(named[0].name.startsWith('Azkue') && named[0].letters.length === 150, `${named[0].name} ${named[0].letters.length}`);
                assert(named[1].name.startsWith('Urquijo') && named[1].letters.length === 127, `${named[1].name} ${named[1].letters.length}`);
            }
        },
        {
            name: 'personCounts: Liste und Profil zählen dieselben Briefe, Meyer-Lübke steht mit 389 Erwähnungen vorn',
            async run() {
                const all = await hsaLetters();
                const counts = personCounts(all, mentionKeyIn(all));
                const [first] = [...counts.values()].sort((a, b) => b.mentions - a.mentions);
                assert(first.person.name === 'Meyer-Lübke, Wilhelm' && first.mentions === 389, `${first.person.name} ${first.mentions}`);
                const urquijo = counts.get(personOf(all, 'Urquijo').key);
                assert([urquijo.sent, urquijo.received, urquijo.letters, urquijo.mentions].join() === '243,278,521,313', 'Urquijo');
                // Her letters name Elisabeth Gröber without an id, a mention gives one: one person, keyed by name
                const groeber = { key: 'Gröber, Elisabeth', name: 'Gröber, Elisabeth', hasId: false };
                for (const person of [...['Urquijo', 'Meringer, Rudolf', 'Saussure, Ferdinand'].map(name => personOf(all, name)), groeber]) {
                    const around = lettersAround(all, person);
                    const count = counts.get(person.key);
                    assert(count.mentions === around.named.length && count.letters === around.out.length + around.in.length, person.name);
                }
                assert([...counts.values()].filter(c => c.letters).length === 1031, 'Personen mit Briefen');
            }
        },
        {
            name: 'Filter Erwähnung: Trebitsch 1919 bis 1921 in 16 Briefen, als Adresse wiederherstellbar',
            async run() {
                const all = await hsaLetters();
                const { key } = personOf(all, 'Trebitsch');
                const found = all.filter(l => l.year >= 1919 && l.year <= 1921 && matchesLetterFilters(l, { mention: key }));
                assert(found.length === 16, `16 Briefe, gezählt ${found.length}`);
                const before = { ...state.filters };
                state.filters.mention = key;
                const params = state.toURLParams();
                Object.assign(state.filters, before);
                assert(params.get('mention') === key, 'die Adresse nennt die Erwähnung');
            }
        },
        {
            name: 'mentionedMatches: die Briefsuche findet Saussure, der nur erwähnt ist',
            async run() {
                const matches = mentionedMatches(await hsaLetters(), foldText('Saussure'));
                assert(matches[0]?.name === 'Saussure, Ferdinand de' && matches[0].count === 37, '37 Briefe nennen Saussure');
                assert(mentionedMatches(await hsaLetters(), 'sa').length === 0, 'zwei Zeichen sind noch keine Suche');
            }
        },
        {
            // Henriette von Knebel in the CMIF file of the Jean Paul edition: the letter names her by
            // the reference of the edition, the mentions by an authority id
            name: 'personCounts: eine Korrespondentin mit Editionskennung steht mit ihren Nennungen einmal',
            run() {
                const writer = { name: 'Knebel, Henriette von', id: null, localRef: 'JP-002147' };
                const mention = { name: 'Knebel, Henriette von', id: '116250933' };
                const letters = [
                    { sender: writer, recipient: { name: 'Richter, Caroline', id: '1' } },
                    { sender: { name: 'Jean Paul', id: '2' }, recipient: { name: 'Otto, Christian', id: '3' }, mentions: { persons: [mention] } }
                ];
                const entries = [...personCounts(letters, mentionKeyIn(letters)).values()].filter(e => e.person.name === writer.name);
                assert(entries.length === 1 && entries[0].sent === 1 && entries[0].mentions === 1, 'ein Eintrag');
                assert(onlyMentioned(letters).size === 0, 'sie ist nicht nur erwähnt');
            }
        },
        {
            name: 'mentionKeyIn: Elisabeth Gröber ist als Schreibende und als Genannte eine Person',
            async run() {
                const all = await hsaLetters();
                const mention = all.flatMap(l => l.mentions?.persons || []).find(p => p.name === 'Gröber, Elisabeth');
                assert(mention.id && mentionKeyIn(all)(mention) === mention.name, 'die Nennung hat eine Kennung, die Schreibende keine');
                const letter = all.find(l => l.mentions?.persons?.includes(mention));
                assert(matchesLetterFilters(letter, { mention: mention.name, mentionKey: mentionKeyIn(all) }), 'der Filter findet die Nennung über den Namen');
            }
        },
        {
            name: 'longestPause: D’Ovidio vom 10.1.1915 bis 7.11.1919, danach geht der Briefwechsel weiter',
            async run() {
                const around = lettersAround(await hsaLetters(), personOf(await hsaLetters(), 'D´Ovidio'));
                const pause = longestPause([...around.out, ...around.in]);
                assert(pause.from === '1915-01-10' && pause.to === '1919-11-07', `Pause ${pause.from} bis ${pause.to}`);
                assert(durationText(pause.from, pause.to) === '4 Jahre und 9 Monate', durationText(pause.from, pause.to));
            }
        },
        {
            name: 'longestPause: ein nur aufs Jahr datierter Brief füllt sein Jahr',
            run() {
                const letter = (date, datePrecision) => ({ date, datePrecision, year: Number(date.slice(0, 4)) });
                const pause = longestPause([letter('1900-06-01', 'day'), letter('1902', 'year'), letter('1904-06-01', 'day')]);
                assert(pause.from === '1900-06-01' && pause.to === '1902-01-01', `Pause ${pause.from} bis ${pause.to}`);
                assert(longestPause([letter('1902', 'year')]) === null, 'ein Brief hat keine Pause');
            }
        },
        {
            name: 'firstDated: Sechehaye nennt Saussure am 7.11.1909 als Erster',
            async run() {
                const all = await hsaLetters();
                const first = firstDated(lettersAround(all, personOf(all, 'Saussure, Ferdinand')).named);
                assert(first.date === '1909-11-07' && first.sender.name.startsWith('Sechehaye'), `${first.date} ${first.sender.name}`);
            }
        },
        {
            name: 'lettersOfPeriod: 1915 bis 1918 Spitzer 149, Urquijo 12, Menéndez Pidal kein Brief',
            async run() {
                const all = await hsaLetters();
                const people = ['Spitzer, Leo', 'Urquijo', 'Menéndez Pidal'].map(name => personOf(all, name));
                const index = indexExchanges(all, { pairs: people.map(p => [SCHUCHARDT, p.key]) });
                const sums = people.map(p => lettersOfPeriod(exchangeYears(index, SCHUCHARDT, p.key), 1915, 1918).length);
                assert(sums.join() === '149,12,0', `gezählt ${sums}`);
            }
        },
        {
            name: 'topicTotals: Webster 55 Briefe, Urquijo 521, davon 209 ohne Themenangabe',
            async run() {
                const all = await hsaLetters();
                const totals = topicTotals(all);
                const webster = totals.get(personOf(all, 'Webster, Wentworth').key);
                const urquijo = totals.get(personOf(all, 'Urquijo').key);
                assert(webster.all === 55 && webster.bare === 0, `Webster ${webster.all}, ohne Thema ${webster.bare}`);
                assert(urquijo.all === 521 && urquijo.bare === 209, `Urquijo ${urquijo.all}, ohne Thema ${urquijo.bare}`);
            }
        },
        {
            name: 'subjectsOf: Simonyi 33 Briefe zum Ungarischen, 81 mit Themenangabe',
            async run() {
                const all = await hsaLetters();
                const around = lettersAround(all, personOf(all, 'Simonyi'));
                const { letters, ranked } = subjectsOf([...around.out, ...around.in]);
                assert(letters === 81, `mit Themenangabe ${letters}`);
                assert(ranked.find(s => s.label === 'Ungarisch')?.letters.length === 33, 'Ungarisch in 33 Briefen');
                assert(ranked.every((s, i) => !i || s.letters.length <= ranked[i - 1].letters.length), 'nach Zahl geordnet');
            }
        },
        {
            name: 'profileGrid: ein leeres Jahr des gewählten Zeitraums bleibt auf der Achse',
            async run() {
                const all = await hsaLetters();
                const around = lettersAround(all.filter(l => l.year >= 1915 && l.year <= 1918), personOf(all, 'Urquijo'));
                const own = [...around.out, ...around.in];
                assert(profileGrid(own).endYear === 1917, 'letzter Brief 1917');
                assert(profileGrid(own, own, { min: 1915, max: 1918 }).endYear === 1918, 'Achse bis 1918');
            }
        },
        {
            name: 'selectionMarks: eine abgewählte Sprache steht mit Namen da',
            async run() {
                const all = await hsaLetters();
                const codes = [...new Set(all.map(l => l.language?.code).filter(Boolean))];
                const [mark] = selectionMarks({ languages: codes.filter(code => code !== 'es') }, all);
                assert(mark.label === 'ohne Spanisch', mark.label);
            }
        },
        {
            name: 'mondayOf: Montag und Sonntag liegen in derselben Woche, auch über den Jahreswechsel',
            run() {
                assert(mondayOf('1921-01-03') === '1921-01-03' && mondayOf('1921-01-09') === '1921-01-03', 'Woche ab 3.1.1921');
                assert(mondayOf('1921-01-01') === '1920-12-27', 'Neujahr 1921 liegt in der Woche ab 27.12.1920');
            }
        },
        {
            name: 'Startsuche: das Personenverzeichnis des Archivs entspricht dem Bestand',
            async run() {
                const all = await hsaLetters();
                const rows = await (await fetch('data/atlas/archive-persons.json')).json();
                for (const name of ['Saussure, Ferdinand', 'Linschmann', 'Meringer, Rudolf']) {
                    const person = personOf(all, name);
                    const row = rows.find(([, key]) => key === person.key);
                    const around = lettersAround(all, person);
                    assert(row[2] === around.out.length + around.in.length && row[3] === around.named.length, `${row}`);
                }
            }
        }
    ]
};
