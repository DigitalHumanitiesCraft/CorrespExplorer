import { assert } from './test-runner.js';
import { parseAuthorityRef } from '../utils.js';
import { openAtlasData, openAtlasExample, exportAtlasRows } from '../atlas-data.js';
import { uniqueSourceRecords } from '../atlas-contexts.js';
import { roleIndex, roleGroups, renderOverlap } from '../atlas-overlap.js';

export const OverlapTests = {
    name: 'Atlas – Quellenvergleich',
    setup() {},
    tests: [
        {
            name: 'Fehlende Kennungen und unterschiedliche Register getrennt erklären',
            run() {
                const group = (series, senders) => ({ identity: String(series), records: [{series, senders}] });
                const first = group(0, [{ authority: 'gnd', id: '1068921056' }]);
                const compare = senders => renderOverlap([first, group(1, senders)]).querySelector('.overlap__summary');
                assert(compare([]).textContent.includes('keine GND-'), 'fehlende Kennungen');
                const mixed = compare([{ viaf: '18030027' }]);
                assert(mixed.textContent.includes('zwischen den Registern'), 'abweichende Register');
                assert(!mixed.querySelector('button'), 'keine inaktiven Rollen');
                const separate = compare([{ authority: 'gnd', id: '118554700' }]);
                assert(separate.textContent.includes('direkt'), 'direkter Vergleich');
            }
        },
        {
            name: 'Leerzeichen am GND-Ziel und abweichender Endbuchstabe der Jean-Paul-Edition',
            run() {
                const padded = parseAuthorityRef(' https://d-nb.info/gnd/118534416 ');
                assert(padded.type === 'gnd' && padded.id === '118534416', 'Verweis auf Forster');
                const suffix = parseAuthorityRef('https://d-nb.info/gnd/118755544b');
                assert(suffix.type === 'unknown', 'Endbuchstabe nicht abschneiden');
            }
        },
        {
            name: 'Drei Briefwechsel, eine gemeinsame Kennung je Paar und getrennte Briefnummern',
            async run() {
                const { cache } = await openAtlasData();
                const rows = await openAtlasExample('triangle', cache);
                const groups = [...uniqueSourceRecords(rows).values()].map(g => roleIndex([...g.values()]));
                assert(groups.length === 3, 'Quellen getrennt');
                const [both, ...others] = roleGroups(groups[0], groups[1]);
                assert(both.length === 1 && both[0].key === 'gnd:118554700', 'Humboldt');
                assert(!others.flat().length, 'keine weiteren Rollen');
                const { a, b } = both[0];
                assert(a.parties.size === 53 && b.parties.size === 106, 'Belege je Quelle');
                const selected = [...a.parties, ...b.parties];
                const json = JSON.parse(exportAtlasRows(selected,
                    row => row.coordinate ? 'mapped' : 'coordinates', {}, 'json'));
                assert(new Set(json.letters.map(l => l.atlas.atlas_uid)).size === selected.length, 'eindeutige Exportkennungen');
                const paretz = json.indices.places.find(p => String(p.key) === '2855433');
                assert(paretz?.located, 'Paretz im Ortsindex lokalisiert');
            }
        }
    ]
};
