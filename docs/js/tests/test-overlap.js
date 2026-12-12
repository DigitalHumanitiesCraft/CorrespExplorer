import { assert } from './test-runner.js';
import { parseAuthorityRef } from '../utils.js';
import { importAtlasSources, openAtlasData, openAtlasExample, exportAtlasRows } from '../atlas-data.js';
import { uniqueSourceRecords, mountAtlasContexts } from '../atlas-contexts.js';
import { roleIndex, roleGroups } from '../atlas-overlap.js';

export const OverlapTests = {
    name: 'Atlas – Quellenvergleich',
    setup() {},
    tests: [
        {
            name: 'Fehlende Kennungen und unterschiedliche Register getrennt erklären',
            async run() {
                const files = await Promise.all(['test-uncertainty.xml', 'atlas/humboldt-gauss.xml'].map(async name => {
                    const response = await fetch('data/' + name);
                    return new File([await response.blob()], name.split('/').pop());
                }));
                const { rows, failures } = await importAtlasSources({ files }, new Map());
                assert(!failures.length, 'XML geladen');
                const stage = document.createElement('div');
                const context = mountAtlasContexts(stage, {});
                const compare = key => {
                    const selection = rows.filter(r => r.file === 'humboldt-gauss.xml' || r.key === key);
                    context.update(selection, { view: 'overlap' });
                    return stage.querySelector('.overlap__summary');
                };
                assert(compare('020').textContent.includes('keine GND-'), 'fehlende Kennungen');
                const mixed = compare('001');
                assert(mixed.textContent.includes('zwischen den Registern'), 'abweichende Register');
                assert(!mixed.querySelector('button'), 'keine inaktiven Rollen');
                const separate = compare('013');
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
