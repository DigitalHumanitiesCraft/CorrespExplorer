// Test Suite: Demo
// The network of the tutorial dataset data/demo-showcase.xml, the fixture of the parser and the
// views since the tutorial itself was retired, and the escaped table of its text alternative

import { parseCMIF } from '../cmif-parser.js';
import { NETWORK_DEFAULTS } from '../constants.js';
import { defaultNetworkThreshold } from '../views/network-view.js';
import { buildContemporariesNetwork, buildCorrespondenceNetwork, buildTopicsNetwork, findEgo, networkWithoutEgo } from '../network-model.js';
import { personKey } from '../utils.js';
import { renderDataTable } from '../views/view-support.js';
import { assert } from './test-runner.js';

const DEMO_DATASET_URL = 'data/demo-showcase.xml';

export const DemoTests = {
    name: 'Demo',

    tests: [
        {
            name: 'Netzwerk: Standardschwelle des Tutorial-Datensatzes ergibt Verbindungen',
            async run() {
                const { letters } = await parseCMIF(DEMO_DATASET_URL);
                const builders = { correspondence: buildCorrespondenceNetwork, contemporaries: buildContemporariesNetwork, topics: buildTopicsNetwork };
                const ceilings = { correspondence: NETWORK_DEFAULTS.minLetters, contemporaries: NETWORK_DEFAULTS.minYears, topics: NETWORK_DEFAULTS.minCooccurrence };

                for (const [type, build] of Object.entries(builders)) {
                    const threshold = defaultNetworkThreshold(letters, type, ceilings[type]);
                    assert(threshold >= 1 && threshold <= ceilings[type], `${type}: Schwelle ${threshold} ausserhalb 1..${ceilings[type]}`);
                    const links = build(letters, threshold, NETWORK_DEFAULTS.maxNodes).links.length;
                    assert(links > 0, `${type}: Standardschwelle ${threshold} ergibt ein leeres Netzwerk`);
                    if (threshold < ceilings[type]) {
                        const above = build(letters, threshold + 1, NETWORK_DEFAULTS.maxNodes).links.length;
                        assert(above === 0, `${type}: Schwelle ${threshold + 1} hätte noch ${above} Verbindungen und wäre der bessere Standard`);
                    }
                }
            }
        },

        {
            // US-11, decision E8: edges are letters between two persons, counted in both directions
            name: 'Netzwerk Briefwechsel: Kante zählt die Briefe zwischen Absender und Empfänger',
            async run() {
                const { letters } = await parseCMIF(DEMO_DATASET_URL);
                const all = buildCorrespondenceNetwork(letters, 1, 10000);
                assert(all.links.length > 0, 'Tutorial-Datensatz sollte Briefwechsel enthalten');
                for (const link of all.links.slice(0, 5)) {
                    const between = letters.filter(l => {
                        const pair = [personKey(l.sender), personKey(l.recipient)];
                        return pair.includes(link.source) && pair.includes(link.target);
                    });
                    assert(link.count === between.length, `${link.sourceName} und ${link.targetName}: ${link.count} statt ${between.length} Briefe`);
                    assert(link.forward + link.backward === link.count, 'Richtungen ergeben nicht die Summe');
                }
                const strongest = all.links[0].count;
                const filtered = buildCorrespondenceNetwork(letters, strongest, 10000);
                assert(filtered.links.every(l => l.count >= strongest), 'Mindestzahl der Briefe nicht eingehalten');
                assert(filtered.links.length >= 1 && filtered.links.length <= all.links.length, 'Filter nach Mindestzahl wirkungslos');
            }
        },

        {
            // The text alternatives of the charts print names from the data; they must stay text
            name: 'Textalternative: Tabelle des Netzwerks escaped Namen aus test-hostile.xml',
            async run() {
                const { letters } = await parseCMIF('data/test-hostile.xml');
                const { links } = buildCorrespondenceNetwork(letters, 1, 1000);
                assert(links.length > 0, 'Fixture sollte Briefwechsel enthalten');
                const host = document.createElement('div');
                renderDataTable(host, {
                    caption: 'Verbindungen',
                    columns: ['Person', 'Person', 'Briefe'],
                    rows: links.map(l => [l.sourceName, l.targetName, l.count])
                });
                assert(host.querySelectorAll('tbody tr').length === links.length, 'Eine Zeile je Verbindung');
                assert(!host.querySelector('tbody img, tbody b'), 'Markup aus den Daten wurde als HTML eingefügt');
                assert(host.textContent.includes('<img src=x onerror=alert(1)>') || host.textContent.includes('<b>bold</b>'), 'Name sollte als Text erscheinen');
                renderDataTable(host, { caption: '', columns: [], rows: [] });
                assert(host.innerHTML === '', 'Ohne Zeilen bleibt der Platz leer');
            }
        },

        {
            name: 'Tabelle: Jahre bleiben ohne Tausenderpunkt, Anzahlen erhalten ihn',
            run() {
                const host = document.createElement('div');
                renderDataTable(host, {
                    caption: 'Orte',
                    columns: ['Ort', 'Briefe', 'Erstes Jahr', 'Letztes Jahr'],
                    rawColumns: ['Erstes Jahr', 'Letztes Jahr'],
                    rows: [['Graz', 1234, 1874, 1927]]
                });
                const cells = [...host.querySelectorAll('tbody td')].map(td => td.textContent);
                assert(cells[0] === '1.234', `Anzahl als „${cells[0]}“ statt „1.234“`);
                assert(cells[1] === '1874' && cells[2] === '1927', `Jahre als „${cells[1]}“ und „${cells[2]}“`);
            }
        },

        {
            // An ego-centred dataset: the dominant person is found, hiding it keeps only the
            // relations between the others, and organisations stay distinguishable from persons
            name: 'Netzwerk: Ego des Datensatzes, Verbindungen ohne Ego, Organisationen als Knotenart',
            async run() {
                const { letters } = await parseCMIF('data/test-letter-records.xml');
                const ego = findEgo(letters);
                const muster = letters[0].sender;
                assert(ego && ego.id === personKey(muster), `Ego sollte ${muster.name} sein, ist ${ego?.name}`);
                assert(ego.count === 3 && ego.total === letters.length, `Ego an 3 von ${letters.length} Briefen, gezählt ${ego.count}`);

                const full = buildCorrespondenceNetwork(letters, 1, Infinity);
                const org = full.nodes.find(n => n.name === 'Verlag Probe');
                assert(org?.isOrganization === true, 'Der Verlag ist als Organisation markiert');
                assert(full.nodes.filter(n => n.isOrganization).length === 1, 'Nur der Verlag ist Organisation');

                const others = networkWithoutEgo(full, ego.id, 50);
                assert(others.links.every(l => l.source !== ego.id && l.target !== ego.id), 'Keine Kante des Ego bleibt');
                assert(others.links.length === full.links.filter(l => l.source !== ego.id && l.target !== ego.id).length,
                    'Alle Kanten zwischen anderen Personen bleiben');
                assert(others.links.length > 0, 'Fixture hat Verbindungen ohne Ego');
                const linked = new Set(others.links.flatMap(l => [l.source, l.target]));
                assert(others.nodes.every(n => linked.has(n.id)), 'Ohne Ego bleibt kein Knoten ohne Kante');
                assert(networkWithoutEgo(full, ego.id, 1).nodes.length === 0, 'Ein einzelner Knoten hat keine Kante und entfällt');

                const { letters: hostile } = await parseCMIF('data/test-hostile.xml');
                const egoHostile = findEgo(hostile);
                assert(!egoHostile || egoHostile.count * 2 >= hostile.length, 'Ego nur bei mindestens der Hälfte der Briefe');
            }
        }
    ]
};
