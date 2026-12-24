// Which view an address opens in the loaded holding. Views that were retired lead to the place that
// took over their content, and a view the holding has no data for leads to its nearest neighbour.
// Both happen here alone, for the first address and for every step of the history.

import { VIEWS } from './constants.js';

// What the holding lacks when a view has nothing to show
const MISSING = {
    letters: 'keine Briefe',
    persons: 'keine Angaben zu Personen',
    network: 'keine Angaben zu Personen',
    places: 'keine Angaben zu Orten',
    map: 'keine Orte mit Koordinaten',
    'place-years': 'keine Orte aus mehreren Jahren',
    timeline: 'keine Briefe mit Jahr',
    activity: 'keine Briefe mit Jahr',
    topics: 'keine Angaben zu Themen',
    comparison: 'nichts, was sich vergleichen ließe'
};

// Where a reader finds the closest answer instead, in this order; the overview always exists
const NEAREST = {
    network: ['persons', 'letters'],
    persons: ['letters'],
    map: ['places'],
    'place-years': ['places'],
    timeline: ['letters'],
    activity: ['letters'],
    comparison: ['letters']
};

const SHOWN = { overview: 'die Übersicht', letters: 'die Briefliste', persons: 'die Personenliste', places: 'die Ortsliste' };

/**
 * @param {URLSearchParams} address
 * @param {Object} holding - what the whole holding offers, whatever the filters
 * @param {function(string): boolean} holding.has - whether it has data for a view
 * @param {boolean} holding.hasMentions - whether any letter records mentioned persons
 * @param {{name: string}|null} holding.centre - the person on at least half of its letters (findEgo)
 * @returns {{params: URLSearchParams, notice: string}} the address to open, and one sentence where
 *   the reader gets something else than the address names
 */
export function resolveAddress(address, { has, hasMentions, centre }) {
    const params = new URLSearchParams(address);
    const asked = params.get('view');
    let notice = '';

    if (asked === 'questions') params.set('view', 'overview');
    // The former space-time figure
    if (asked === 'spacetime') params.set('view', 'place-years');
    if (asked === 'chronik') {
        params.set('view', 'letters');
        params.set('variant', 'chronik');
    }
    if (asked === 'mentions-flow') {
        params.set('view', 'persons');
        // The former view stood around one person, whom the person or the mention filter named; the
        // profile of that person now shows the same letters in its row of mentions
        if (hasMentions && !params.has('person')) {
            if (params.has('mention')) {
                params.set('person', params.get('mention'));
                params.delete('mention');
            } else params.set('sort', 'mentions-desc');
        }
        if (!hasMentions) {
            notice = `Dieser Bestand enthält keine Angaben zu erwähnten Personen. Gezeigt wird ${params.has('person') ? 'das Profil der Person' : SHOWN.persons}.`;
        }
    }

    const view = params.get('view');
    if (!VIEWS.includes(view)) params.set('view', 'overview');
    else if (!has(view)) {
        const nearest = (NEAREST[view] || []).find(has) || 'overview';
        params.set('view', nearest);
        params.delete('variant');
        notice = `Dieser Bestand enthält ${MISSING[view]}. Gezeigt wird ${SHOWN[nearest]}.`;
    }

    if (params.get('view') === 'network') {
        const variant = params.get('variant');
        if (variant === 'whole' && centre) {
            params.delete('variant');
            notice = `${centre.count === centre.total ? 'Alle Briefe' : `${centre.count.toLocaleString('de-DE')} von ${centre.total.toLocaleString('de-DE')} Briefen`} sind von oder an ${centre.name}, deshalb gibt es kein Gesamtnetz. Gezeigt werden die Briefpartner.`;
        } else if (variant === 'mentions' && !hasMentions) {
            params.delete('variant');
            notice = 'Dieser Bestand enthält keine Angaben zu erwähnten Personen. Gezeigt werden die Briefpartner.';
        }
    }
    return { params, notice };
}
