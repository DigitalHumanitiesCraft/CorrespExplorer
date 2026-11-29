import { API_DEFAULTS } from './constants.js';

const endpoint = 'https://correspsearch.net/api/v2.0/tei-json.xql';
const gndNumber = '[0-9]{5,12}(?:-?X|-[0-9])?';
const bareGnd = new RegExp('^' + gndNumber + '$', 'i');
const paths = new Map([
    ['d-nb.info', new RegExp('^/gnd/' + gndNumber + '/?$', 'i')],
    ['viaf.org', /^\/viaf\/[0-9]+\/?$/],
    ['catalogue.bnf.fr', /^\/ark:\/12148\/cb[0-9a-z]+\/?$/i],
    ['id.loc.gov', /^\/authorities\/names\/[a-z0-9]+\/?$/i],
    ['id.ndl.go.jp', /^\/auth\/ndlna\/[0-9]+\/?$/]
]);
const roles = new Set(['sent', 'received']);

export function correspondentURI(text) {
    const value = text.trim();
    if (bareGnd.test(value)) return 'https://d-nb.info/gnd/' + value.toUpperCase();
    try {
        const url = new URL(value);
        const host = url.hostname.replace(/^www\./, '');
        if (!['https:', 'http:'].includes(url.protocol) || url.port || url.username || url.password
            || url.search || url.hash || !paths.get(host)?.test(url.pathname)) return '';
        return 'https://' + host + url.pathname.replace(/\/$/, '');
    } catch {
        return '';
    }
}

export function correspondenceQuery(people, from, to) {
    const terms = people.filter(({ uri }) => uri).map(({ uri, role }) => {
        const normalized = correspondentURI(uri);
        if (!normalized) throw new Error('Wählen Sie einen Namensvorschlag oder geben Sie eine Normdatenadresse ein.');
        return normalized + (roles.has(role) ? '::' + role : '');
    });
    if (!terms.length) throw new Error('Geben Sie mindestens eine Person an.');
    const url = new URL(endpoint);
    url.searchParams.set('s', [...new Set(terms)].join(','));
    if (from || to) {
        if (!/^\d{1,4}$/.test(from) || !/^\d{1,4}$/.test(to) || Number(from) < 1 || Number(to) < Number(from)) {
            throw new Error('Geben Sie zwei Jahre in aufsteigender Reihenfolge ein.');
        }
        url.searchParams.set('d', from.padStart(4, '0') + '-01-01-' + to.padStart(4, '0') + '-12-31');
    }
    return url;
}

function element(tag, properties = {}, ...children) {
    const node = Object.assign(document.createElement(tag), properties);
    node.append(...children);
    return node;
}

export function mountAtlasPeople(dialog) {
    const name = element('h2', { id: 'atlas-people-title' }, 'Personensuche');
    dialog.setAttribute('aria-labelledby', name.id);
    const close = element('button', { type: 'button', className: 'atlas-import-close', title: 'Schließen' }, '×');
    close.setAttribute('aria-label', 'Schließen');
    const suggestions = element('datalist', { id: 'atlas-people-suggestions' });
    const status = element('p', { className: 'atlas-people-status' });
    status.setAttribute('role', 'status');
    const candidates = new Map();
    let request;
    let trigger;

    function personField(label, roleLabel, required) {
        const input = element('input', { type: 'search', autocomplete: 'off', required });
        input.setAttribute('list', suggestions.id);
        input.setAttribute('aria-describedby', 'atlas-people-hint');
        const role = element('select', {},
            element('option', { value: '' }, 'Alle Rollen'),
            element('option', { value: 'sent' }, 'Absender'),
            element('option', { value: 'received' }, 'Empfänger'));
        role.setAttribute('aria-label', roleLabel);
        return {
            input, role, field: element('div', { className: 'atlas-person-field' },
                element('label', {}, label, input), role)
        };
    }

    const first = personField('Person oder Institution', 'Rolle der ersten Person', true);
    const second = personField('Zweite Person (optional)', 'Rolle der zweiten Person', false);
    const from = element('input', { type: 'number', min: '1', max: '9999' });
    const to = element('input', { type: 'number', min: '1', max: '9999' });
    const hint = element('p', { id: 'atlas-people-hint' },
        'Vorschläge aus dem Hugo Schuchardt Archiv. Alternativ GND-Nummer oder Normdatenadresse eingeben.');
    const cap = new Intl.NumberFormat('de-DE').format(API_DEFAULTS.correspSearchMaxLetters);
    const source = element('a', { href: 'https://correspsearch.net/de/suche.html', target: '_blank', rel: 'noopener noreferrer' }, 'Personen bei correspSearch finden');
    const form = element('form', { className: 'atlas-people-form' },
        hint, first.field, second.field, suggestions,
        element('fieldset', { className: 'atlas-person-years' }, element('legend', {}, 'Zeitraum (optional)'),
            element('label', {}, 'Ab Jahr', from), element('label', {}, 'Bis Jahr', to)),
        status, element('div', { className: 'atlas-people-actions' },
            element('button', { type: 'submit', className: 'atlas-import-primary' }, 'Briefnachweise laden'),
            element('p', { className: 'atlas-people-source' }, source,
                element('span', {}, 'Bis zu ' + cap + ' Nachweise je Abfrage'))));
    dialog.replaceChildren(element('div', { className: 'atlas-import-shell' },
        element('header', { className: 'atlas-import-head' }, name, close), form));

    form.addEventListener('submit', event => {
        event.preventDefault();
        try {
            const people = [first, second].map(({ input, role }) => ({
                uri: candidates.get(input.value) || input.value.trim(), role: role.value
            }));
            const query = correspondenceQuery(people, from.value, to.value);
            const target = new URL('atlas.html', document.baseURI);
            target.searchParams.set('source', query);
            location.assign(target);
        } catch (error) {
            status.textContent = error.message;
        }
    });
    close.onclick = () => dialog.close();
    dialog.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
    return {
        open(opener = document.activeElement) {
            trigger = opener;
            status.textContent = '';
            dialog.showModal();
            first.input.focus();
            request ??= fetch('data/atlas/people.json').then(response => {
                if (!response.ok) throw new Error('Namensvorschläge konnten nicht geladen werden.');
                return response.json();
            }).then(entries => {
                for (const [label, uri] of entries) candidates.set(label, uri);
                suggestions.replaceChildren(...Array.from(candidates.keys(), label => new Option(label, label)));
            }).catch(error => { status.textContent = error.message; request = null; });
        }
    };
}
