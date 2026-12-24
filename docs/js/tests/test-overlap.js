import { metadataCoverage } from '../atlas-coverage.js';
import { assert } from './test-runner.js';
import { parseCMIF } from '../cmif-parser.js';
import { parseAuthorityRef } from '../utils.js';
import { savedPage, openSchoenbachComparison, applyAtlasDateReading, importAtlasSources, openAtlasData, openAtlasExample, exportAtlasRows } from '../atlas-data.js';
import { coverageDetails, uniqueSourceRecords, mountAtlasContexts } from '../atlas-contexts.js';
import { authorityKey, reviewRoles } from '../atlas-role-review.js';
import { roleIndex, roleGroups, pointerSensitivity, comparisonResult } from '../atlas-overlap.js';

export const OverlapTests = {
    name: 'Atlas – Quellenvergleich',
    setup() {},
    tests: [
        {
            name: 'Objektkennung und Konvolut bleiben beim Export getrennt',
            async run() {
                const xml = `<TEI xmlns="http://www.tei-c.org/ns/1.0">
                    <teiHeader><fileDesc><publicationStmt><idno type="PID">o:szd.korrespondenzen.alberts-margot</idno></publicationStmt></fileDesc></teiHeader>
                    <text><body><listBibl><biblFull xml:id="SZDKOR.alberts-margot.1">
                    <fileDesc><sourceDesc><msDesc><msIdentifier><idno type="signature">SZ-SAM/AK.1</idno>
                    <altIdentifier><idno type="PID">o:szd.377</idno></altIdentifier>
                    </msIdentifier></msDesc></sourceDesc></fileDesc>
                    <profileDesc><correspDesc type="toZweig"/></profileDesc>
                    </biblFull></listBibl></body></text></TEI>`;
                const file = new File([xml], 'szd.korrespondenzen.alberts-margot.xml');
                const {rows} = await importAtlasSources({files: [file]}, new Map());
                const output = type => exportAtlasRows(rows, () => '', {}, type);
                const [letter] = JSON.parse(output('json')).letters;
                assert(letter.objectPids?.join() === 'o:szd.377' && !letter.url, 'Objektverweis ohne Brief-URL');
                const [header, record] = output('csv').trimEnd().split('\r\n');
                assert(header.endsWith(',atlas_object_pids,further_actions_json,received_dates,field_certainties,person_roles_json,senders_all') &&
                    record.endsWith(',"o:szd.377","","","","",""'), 'Objektkennung und leere Handlung im CSV');
            }
        },
        {
            name: 'Ein gemeinsamer Verweis allein belegt keine weitere Überlieferung',
            run() {
                // Both snapshots describe Boltzmann no. 258, 25 March 1890.
                const a = { senders: [{authority: 'gnd', id: '118513109'}],
                    recipients: [{authority: 'gnd', id: '118580213'}] };
                const b = { ...a };
                const sets = roleGroups(roleIndex([a]), roleIndex([b]));
                assert(sets[0].length === 2, 'zwei gemeinsame Kennungen');
                assert(pointerSensitivity(sets, [{left: [a], right: [b]}]).length === 0, 'ohne 258');
                assert(pointerSensitivity(sets, []).length === 2, 'ursprünglicher Vergleich bleibt erhalten');
            }
        },
        {
            name: 'Nach Ausschluss der geteilten Briefe bleibt im Archiv die Erwähnung',
            run() {
                // Projection after concordance, HSA 12443, 10246 and Meinong key 42.
                const person = {authority: 'gnd', id: '118580213'};
                const letter = {senders: [person]};
                const copy = {senders: [person]};
                const sets = roleGroups(roleIndex([letter, {senders: [person]}]),
                    roleIndex([copy, {mentions: [person]}]));
                const [entry] = pointerSensitivity(sets, [{left: [letter], right: [copy]}]);
                assert(entry.key === 'gnd:118580213' && entry.left === 'party' && entry.right === 'mention',
                    'Die Rolle muss nach dem Ausschluss neu bestimmt werden.');
                const labels = ['Meinong, Alexius', 'Schuchardt-Archiv'];
                assert(comparisonResult([entry], labels, sets).includes('nur erwähnt in „Schuchardt-Archiv“'), 'rechte Seite');
                const reversed = pointerSensitivity(roleGroups(roleIndex([copy, {mentions: [person]}]),
                    roleIndex([letter, {senders: [person]}])), [{left: [copy], right: [letter]}]);
                assert(comparisonResult(reversed, labels.reverse(), sets).includes('nur erwähnt in „Schuchardt-Archiv“'), 'linke Seite');
            }
        },
        {
            name: 'Gespeicherte Meinong-Seiten teilen die Abfrage und behalten ihre Trefferbereiche',
            run() {
                const cmifUrl = 'https://correspsearch.net/api/v2.0/tei-xml.xql?s=http://d-nb.info/gnd/118580213';
                const first = savedPage({ cmifUrl, hitRange: [1, 10, 45] }, 10);
                const end = { cmifUrl: cmifUrl + '&x=5', hitRange: [41, 45, 45] };
                const last = savedPage(end, 5);
                assert(first.query === last.query && last.page === 5 && last.first === 41, 'Seitenbezug');
                assert(!savedPage({ cmifUrl }, 10), 'keine Zusammenführung ohne Bereich');
                let rejected = false;
                try { savedPage(end, 4); } catch { rejected = true; }
                assert(rejected, 'verkürzte Seite zurückweisen');
            }
        },
        {
            name: 'Eine beidseitige Kennung erzeugt keine gemeinsame Korrespondenz',
            run() {
                // Minimal role projection of key 618 and L.2675 in the 2026-11-11 CMIF snapshots.
                const person = { authority: 'gnd', id: '118757709', name: 'Eduard Sueß' };
                const rows = [
                    { source: 'https://gams.uni-graz.at/context:bom/CMIF', key: '618', letter: { id: '618' },
                      senders: [person], recipients: [{ ...person, name: 'Ludwig Boltzmann (Tatsächlich vermutlich von Lang)' }] },
                    { source: 'https://gams.uni-graz.at/context:rollett/CMI', key: 'L.2675', letter: { id: 'L.2675' },
                      senders: [{ ...person, name: 'Suess, Eduard' }],
                      recipients: [{ authority: 'gnd', id: '119034557', name: 'Rollett, Alexander' }] }
                ];
                const stage = document.createElement('div');
                mountAtlasContexts(stage, {}).update(rows, { view: 'collections', sourceRows: rows });
                assert(stage.textContent.includes('Keine gemeinsame Kennung'), 'kein Treffer allein durch 618');
                assert(reviewRoles(rows).findings.length === 2, 'beide Rollen bleiben prüfbar');
            }
        },
        {
            name: 'Zwei sichere Versandtage desselben Briefs verlangen Prüfung',
            async run() {
                // CMIF H0020421, both dates explicitly have high certainty.
                const attributes = ['1848-07-25', '1848-07-28'].map(when => ({ when, cert: 'high' }));
                const letter = { date: attributes[0].when, datePrecision: 'day', dateCertainty: 'high',
                    dateElements: attributes.map(a => ({ attributes: a })) };
                assert(metadataCoverage([{ letter }])[0].buckets.review.length === 1, 'abweichende Tage');
                const { letters } = await parseCMIF('data/test-letter-records.xml');
                assert(letters[0].dateElements.length === 2 &&
                    metadataCoverage([{ letter: letters[0] }])[0].buckets.day.length === 1, 'gleiches Datum in zwei Sprachen');
            }
        },
        {
            name: 'Lokale Fassungen einer Quelle werden unabhängig von der Reihenfolge getrennt',
            async run() {
                const load = files => importAtlasSources({ files }, new Map());
                const xml = await (await fetch('data/atlas/humboldt-gauss.xml')).blob();
                const original = new File([xml], 'humboldt-gauss.xml');
                const variant = new File([xml, '\n'], original.name);
                const other = new File([await (await fetch('data/atlas/humboldt-bessel.xml')).blob()], 'humboldt-bessel.xml');
                const baseline = await load([original]);
                assert(baseline.rows.length === 54, 'Ausgangsbestand mit Eintrag ohne Schlüssel');
                for (const files of [[original, variant], [variant, original]]) {
                    const result = await load([...files, other]);
                    assert(result.failures.length === 2, 'keine automatische Wahl');
                    assert(result.imports.slice(0, 2).every(r => r.loaded === 0 && r.status === 'failed'), 'Importbericht');
                    assert(result.rows.length === 109 && result.rows.every(r => r.file === other.name), 'unabhängiger Bestand');
                    assert(result.incomplete.length, 'Teilergebnis ausgewiesen');
                }
                const add = await importAtlasSources({ files: [variant] }, new Map(), baseline.rows);
                assert(!add.rows.length && add.failures.length === 1 && baseline.rows.length === 54, 'geladene Fassung bleibt');
                const duplicate = await load([original, original]);
                assert(duplicate.rows.length === 54 && duplicate.imports[1].status === 'skipped', 'identische Datei nur einmal');
            }
        },
        {
            name: 'Brief 8307 behält sein Verzeichnisdatum, die Lesart entscheidet über den Rollenbeleg',
            async run() {
                const {cache} = await openAtlasData();
                const {comparison, rows} = await openSchoenbachComparison(cache);
                const stage = document.createElement('div');
                const context = mountAtlasContexts(stage, {});
                context.update(rows, {view: 'overlap', comparison, sourceRows: rows});
                assert(!stage.querySelector('input[type=file]'), 'kuratiertes Sterbejahr bleibt an die Zuordnung gebunden');
                assert(stage.querySelector('.overlap__review'), 'Prüfhinweis vorhanden');
                stage.querySelector('.overlap__switch').click();
                assert(stage.querySelector('.overlap__review'), 'Sterbejahr gilt auch im Direktvergleich');
                const {mapping, deaths} = comparison.concordance;
                const original = comparison.conflict;
                const indexed = applyAtlasDateReading(original, 'cmif');
                const alternative = applyAtlasDateReading(original, 'editorial-note');
                for (const row of [indexed,alternative]) {
                    assert(metadataCoverage([row])[0].buckets.review[0] === row, 'Datierungskonflikt bleibt sichtbar');
                }
                const result = reviewRoles([indexed], mapping, deaths);
                assert(result.findings.length === 1 && result.findings[0].death === 1911, 'Versand nach Sterbejahr');
                const key = 'gnd:116859989';
                assert(!roleIndex([indexed], mapping, result.blocked).get(key)?.parties.size, 'zweifelhafte Rolle fehlt');
                const other = reviewRoles([alternative], mapping, deaths);
                assert(!other.findings.length && roleIndex([alternative], mapping, other.blocked).get(key)?.parties.size === 1, 'Versand im Jahr 1900');
                assert(original.letter.date === '1919-02-25' && alternative.sourceLetter === original.letter, 'Quelldatum bewahrt');
            }
        },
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
                assert(!mixed.querySelector('.overlap__roles button'), 'keine inaktiven Rollen');
                assert(mixed.querySelector('.overlap__export'), 'Leerer Paarvergleich bleibt exportierbar');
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
            name: 'Erschließung öffnet genau die Briefe jeder Teilmenge',
            async run() {
                const {cache} = await openAtlasData();
                const rows = await openAtlasExample('triangle', cache);
                for (const source of uniqueSourceRecords(rows).values()) {
                    const records = [...source.values()];
                    let opened;
                    const details = coverageDetails(records, 'Bestand', subset => { opened = subset; });
                    details.open = true;
                    details.dispatchEvent(new Event('toggle'));
                    const buttons = [...details.querySelectorAll('button')];
                    for (const {label, buckets} of metadataCoverage(records)) {
                        const seen = new Set();
                        for (const expected of Object.values(buckets)) {
                            const button = buttons.shift();
                            assert(button.disabled === !expected.length, label);
                            opened = undefined;
                            button.click();
                            if (!expected.length) {
                                assert(!opened, 'Leere Gruppe geschlossen');
                                continue;
                            }
                            assert(opened?.length === expected.length && opened.every((r,i) => r === expected[i]), label);
                            for (const row of opened) seen.add(row);
                        }
                        assert(seen.size === records.length, label);
                    }
                    assert(!buttons.length, 'Keine weiteren Zahlen');
                }
            }
        },
        {
            name: 'Drei Briefwechsel, eine gemeinsame Kennung je Paar und getrennte Briefnummern',
            async run() {
                const { cache } = await openAtlasData();
                const rows = await openAtlasExample('triangle', cache);
                for (const {label, buckets} of metadataCoverage(rows)) {
                    const all = Object.values(buckets).flat();
                    assert(all.length === rows.length && new Set(all).size === rows.length, label);
                }
                const groups = [...uniqueSourceRecords(rows).values()].map(g => roleIndex([...g.values()]));
                assert(groups.length === 3, 'Quellen getrennt');
                const [both, ...others] = roleGroups(groups[0], groups[1]);
                assert(both.length === 1 && both[0].key === 'gnd:118554700', 'Humboldt');
                assert(!others.flat().length, 'keine weiteren Rollen');
                const { a, b } = both[0];
                assert(a.parties.size === 53 && b.parties.size === 106, 'Belege je Quelle');
                for (const entry of [a, b]) {
                    for (const role of ['senders', 'recipients']) {
                        const expected = [...entry.parties].filter(row => row[role].some(person =>
                            authorityKey(person) === both[0].key));
                        assert(expected.length === entry[role].size && expected.every(row => entry[role].has(row)), role);
                    }
                }
                const stage = document.createElement('div');
                let opened;
                const view = mountAtlasContexts(stage, {openRecords: records => { opened = records; }});
                const seriesLabels = new Map([['0', 'Humboldt–Gauß'], ['1', 'Humboldt–Bessel'], ['2', 'Gauß–Bessel']]);
                view.update(rows, {view: 'overlap', seriesLabels});
                stage.querySelector('.overlap__roles button').click();
                assert(stage.querySelector('.overlap__export'), 'Direkter Vergleich ohne Prüfhinweis ist exportierbar');
                const columns = [...stage.querySelectorAll('.overlap__columns span')].slice(1);
                assert(columns.map(c => c.textContent).join('/') === 'Humboldt–Gauß/Humboldt–Bessel', 'Bestandstitel je Spalte');
                const buttons = [...stage.querySelectorAll('.overlap__evidence button')];
                const sets = [a.senders, a.recipients, b.senders, b.recipients];
                assert(buttons.length === sets.length, 'Vier Rollenbelege');
                buttons.forEach((button, index) => {
                    const role = index % 2 ? 'Empfangen' : 'Gesendet';
                    assert(button.querySelector('span').textContent === role, role);
                    opened = null;
                    button.click();
                    const expected = sets[index];
                    assert(opened?.length === expected.size && [...expected].every(row => opened.includes(row)), role);
                });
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
