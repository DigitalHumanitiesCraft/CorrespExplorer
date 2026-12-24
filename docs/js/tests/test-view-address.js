// Test suite: which view an address opens. The holdings are described by what they contain, the
// addresses are those older versions of the explorer wrote.

import { assert } from './test-runner.js';
import { resolveAddress } from '../view-address.js';
import { VIEWS } from '../constants.js';

const CENTRE = { name: 'Weber, Carl Maria von', count: 6337, total: 10623 };
const holding = ({ without = [], hasMentions = true, centre = null } = {}) => ({ has: view => !without.includes(view), hasMentions, centre });
const open = (query, options) => {
    const { params, notice } = resolveAddress(new URLSearchParams(query), holding(options));
    return { query: params.toString(), view: params.get('view'), params, notice };
};

export const ViewAddressTests = {
    name: 'Adressen der Ansichten',

    tests: [
        {
            name: 'Jede vorhandene Ansicht öffnet sich unverändert und ohne Hinweis',
            run() {
                for (const view of VIEWS) {
                    const result = open(`view=${view}&person=18030027&yearMin=1900`);
                    assert(result.query === `view=${view}&person=18030027&yearMin=1900` && !result.notice, result.query);
                }
            }
        },
        {
            name: 'Frühere Adressen führen mit Filtern und Person an den neuen Ort',
            run() {
                assert(open('view=questions').view === 'overview', 'Fragen');
                assert(open('view=spacetime&place=2778067&year=1913').query === 'view=place-years&place=2778067&year=1913', 'Raum-Zeit');
                assert(open('view=chronik&layout=compact&year=1900').query === 'view=letters&layout=compact&year=1900&variant=chronik', 'Chronik');
                assert(open('view=mentions-flow&person=1&langs=fr').query === 'view=persons&person=1&langs=fr', 'Erwähnungen einer Person');
                assert(open('view=mentions-flow&mention=1&langs=fr').query === 'view=persons&langs=fr&person=1', 'Filter Erwähnung');
                assert(open('view=mentions-flow').query === 'view=persons&sort=mentions-desc', 'ohne Person');
                assert(!open('view=chronik').notice && !open('view=mentions-flow').notice, 'der neue Ort braucht keinen Hinweis');
            }
        },
        {
            name: 'Fehlen die Daten, nennt jede Ansicht den Grund und öffnet die nächste',
            run() {
                for (const view of VIEWS.filter(v => v !== 'overview')) {
                    const result = open(`view=${view}&year=1900`, { without: [view] });
                    assert(result.view !== view && result.params.get('year') === '1900', `${view} führt zu ${result.view}`);
                    assert(/^Dieser Bestand enthält .+\. Gezeigt wird die .+\.$/.test(result.notice), result.notice);
                }
                assert(open('view=spacetime', { without: ['place-years'] }).view === 'places', 'nur ein Jahr');
                assert(open('view=map', { without: ['map', 'places'] }).view === 'overview', 'ohne Orte');
                assert(open('view=topics', { without: ['topics'] }).notice === 'Dieser Bestand enthält keine Angaben zu Themen. Gezeigt wird die Übersicht.', 'Themen');
                const mentions = open('view=mentions-flow&person=1', { hasMentions: false });
                assert(mentions.query === 'view=persons&person=1' && mentions.notice.includes('erwähnten Personen'), mentions.notice);
            }
        },
        {
            name: 'Gesamtnetz nur ohne zentrale Person, Erwähnte nur mit Erwähnungen',
            run() {
                assert(open('view=network&variant=whole').params.get('variant') === 'whole', 'ohne zentrale Person');
                const central = open('view=network&variant=whole&person=1', { centre: CENTRE });
                assert(central.query === 'view=network&person=1' && central.notice.startsWith('6.337 von 10.623 Briefen sind von oder an Weber, Carl Maria von, '), central.notice);
                assert(open('view=network&variant=mentions').params.get('variant') === 'mentions', 'mit Erwähnungen');
                assert(open('view=network&variant=mentions', { hasMentions: false }).notice, 'ohne Erwähnungen mit Hinweis');
            }
        }
    ]
};
