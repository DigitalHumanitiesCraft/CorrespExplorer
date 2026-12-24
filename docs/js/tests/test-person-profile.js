// Test Suite: person profile, the pure parts. The expected counts of the Hugo Schuchardt Archiv come
// from a separate filter over the data file in Python, written without the functions under test.

import { assert } from './test-runner.js';
import { parseCMIF } from '../cmif-parser.js';
import { lettersAround, profileGrid, namedBefore, mentionFlows, shortName } from '../views/person-profile.js';

let hsa = null;
async function hsaLetters() {
    if (!hsa) hsa = (await (await fetch('data/hsa-letters.json')).json()).letters;
    return hsa;
}
const MERINGER = { key: '17549012', name: 'Meringer, Rudolf', hasId: true };
const day = (date, sender, recipient, mentioned = []) => ({
    date, year: Number(date.slice(0, 4)), datePrecision: 'day', sender, recipient, mentions: { persons: mentioned }
});
const A = { id: '1', name: 'A' };
const B = { name: 'Beispiel, Bea' };
const C = { id: '3', name: 'C' };

export const PersonProfileTests = {
    name: 'Personenprofil',

    setup() {},

    tests: [
        {
            name: 'lettersAround: Meringer im HSA mit 35 Briefen, keinem Gegenbrief und 97 Nennungen',
            async run() {
                const around = lettersAround(await hsaLetters(), MERINGER);
                assert(around.out.length === 35, `35 Briefe von ihm, gezählt ${around.out.length}`);
                assert(around.in.length === 0, `kein Brief an ihn, gezählt ${around.in.length}`);
                assert(around.named.length === 97, `97 Nennungen, gezählt ${around.named.length}`);
                assert(around.named.filter(l => l.year === 1911).length === 20, '20 Nennungen im Jahr 1911');
            }
        },
        {
            name: 'lettersAround: ein eigener Brief zählt nie als Nennung, ein Name ohne Kennung verbindet',
            run() {
                const own = day('1900-01-01', A, C, [A]);
                assert(lettersAround([own], { key: '1', name: 'A', hasId: true }).named.length === 0, 'eigener Brief ist keine Nennung');
                const other = day('1900-01-01', A, C, [{ id: '99', name: 'Beispiel, Bea' }]);
                assert(lettersAround([other], { key: B.name, name: B.name, hasId: false }).named.length === 1, 'gleicher Name ohne Kennung');
                assert(lettersAround([other], { key: '7', name: B.name, hasId: true }).named.length === 0, 'andere Kennung bleibt eine andere Person');
            }
        },
        {
            name: 'Gauß und Bessel: Sprache als BCP-47-Adresse wird Deutsch, beide Richtungen ergeben den Bestand',
            async run() {
                const xml = await (await fetch('data/atlas/gauss-bessel.xml')).text();
                const { letters } = await parseCMIF(xml);
                assert(letters.every(l => l.language?.code === 'de' && l.language.label === 'Deutsch'), 'alle Briefe Deutsch');
                const gauss = letters.map(l => l.sender).find(p => p.name.startsWith('Gauss'));
                const around = lettersAround(letters, { key: gauss.id || gauss.name, name: gauss.name, hasId: Boolean(gauss.id) });
                assert(around.out.length + around.in.length === letters.length, 'jeder Brief geht von oder an Gauß');
                assert(around.named.length === 0, 'keine Nennung in reinem CMIF');
            }
        },
        {
            name: 'profileGrid: Monate, Quartale oder Jahre nach Länge, ohne Datum null',
            run() {
                const grid = (from, to) => profileGrid([day(from, A, C), day(to, A, C)]).binMonths;
                assert(grid('1900-01-01', '1902-12-31') === 1, 'drei Jahre in Monaten');
                assert(grid('1900-01-01', '1907-12-31') === 3, 'acht Jahre in Quartalen');
                assert(grid('1900-01-01', '1908-01-01') === 12, 'neun Jahre in Jahren');
                assert(profileGrid([{ date: null }]) === null, 'ohne Datum kein Raster');
                const yearOnly = { ...day('1904-01-01', A, C), date: '1904', datePrecision: 'year' };
                assert(profileGrid([yearOnly]).binMonths === 12, 'ein nur auf das Jahr datierter Brief braucht Jahre');
            }
        },
        {
            name: 'namedBefore und mentionFlows: frühere Nennungen und Schreibende nach Häufigkeit',
            run() {
                const around = lettersAround([
                    day('1899-05-01', C, A, [B]), day('1901-05-01', C, A, [B]), day('1901-06-01', A, C, [B]), day('1900-01-01', B, A)
                ], { key: B.name, name: B.name, hasId: false });
                assert(namedBefore(around.named, [...around.out, ...around.in]).length === 1, 'eine Nennung vor dem ersten Brief');
                const { writers } = mentionFlows(around.named, B.name);
                assert(writers[0].name === 'C' && writers[0].letters.length === 2, 'C nennt zweimal und steht vorn');
                assert(shortName('Meringer, Rudolf') === 'Meringer' && shortName('Gauß') === 'Gauß', 'Kurzname');
            }
        }
    ]
};
