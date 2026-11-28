import { safeUrl } from './utils.js';

function node(tag, text, attributes) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (attributes) Object.assign(element, attributes);
    return element;
}

export function mountAtlasRecords(dialog, { dateLabel, direction, fold, num }) {
    const heading = node('h2', 'Briefnachweise', { id: 'evidence-heading', tabIndex: -1 });
    const close = node('button', 'Schließen', { type: 'button' });
    close.onclick = () => dialog.close();
    const header = node('header');
    header.append(heading, close);
    const lookup = node('label', 'Metadaten durchsuchen');
    const search = node('input', '', { type: 'search', placeholder: 'Person, Ort, Datum oder Briefnummer' });
    lookup.append(search);
    const count = node('p');
    count.setAttribute('role', 'status');
    const table = node('table');
    const columns = table.createTHead().insertRow();
    for (const title of ['Datum', 'Absender → Empfänger', 'Absendeort', 'Edition']) {
        const cell = node('th', title);
        cell.scope = 'col';
        columns.append(cell);
    }
    const list = table.createTBody();
    const tableBox = node('div', '', { className: 'evidence-table' });
    tableBox.append(table);
    const more = node('button', 'Weitere Briefe anzeigen', { type: 'button' });
    const toolbar = node('div', '', { className: 'evidence-search' });
    toolbar.append(lookup, node('a', 'Volltext bei correspSearch suchen ↗', {
        href: 'https://correspsearch.net/en/search.html', target: '_blank', rel: 'noopener noreferrer'
    }));
    const overview = node('section');
    overview.append(toolbar, count, tableBox, more);
    const detail = node('section');
    dialog.append(header, overview, detail);
    let limit = 45, selection = [];

    function showRecord(row, trigger) {
        overview.hidden = true;
        detail.hidden = false;
        const back = node('button', 'Zur Brieftabelle', { type: 'button' });
        back.onclick = () => {
            detail.hidden = true;
            overview.hidden = false;
            trigger.focus({ preventScroll: true });
        };
        const title = node('h3', direction(row));
        const fields = node('dl', '', { className: 'evidence-fields' });
        const certainty = { year: 'Jahr', month: 'Monat', day: 'Tag', range: 'Zeitraum', unknown: 'Unbekannt' };
        for (const [label, value] of [
            ['Versanddatum', dateLabel(row)],
            ['Datierungsgenauigkeit', certainty[row.datePrecision]],
            ['Absendeort', row.place],
            ['Empfangsort', row.letter.places_received?.map(place => place.name).filter(Boolean).join(', ')],
            ['Edition', row.bib],
            ['Datenanbieter', row.provider],
            ['Briefnummer', row.key],
            ['Herkunftsdatei', row.file],
            ['Koordinatenquelle', row.coordinate?.source]
        ]) {
            if (value) fields.append(node('dt', label), node('dd', value));
        }
        if (row.dateCertainty === 'low' || row.placeUncertain) {
            fields.append(node('dt', 'Unsicherheit'), node('dd', 'Die Edition kennzeichnet Angaben als unsicher oder erschlossen.'));
        }
        const links = node('p', '', { className: 'evidence-links' });
        for (const [url, caption] of [
            [row.url, 'Originalbeleg ↗'], [row.source, 'Metadatenquelle ↗'],
            [row.letter.textUrl, 'TEI-Volltext ↗'], [row.licence, 'Lizenz ↗']
        ]) {
            const href = safeUrl(url);
            if (href) links.append(node('a', caption, { href, target: '_blank', rel: 'noopener noreferrer' }));
        }
        detail.replaceChildren(back, title, fields, links);
        back.focus();
    }

    function render() {
        const term = fold(search.value.trim());
        const matching = selection.filter(row => !term || row.search.includes(term));
        count.textContent = num(matching.length) + (matching.length === 1 ? ' Briefnachweis' : ' Briefnachweise');
        list.replaceChildren(...matching.slice(0, limit).map(({ row }) => {
            const tr = node('tr');
            const button = node('button', direction(row), { type: 'button' });
            button.dataset.record = row.id;
            button.onclick = () => showRecord(row, button);
            const principal = node('td');
            principal.append(button);
            tr.append(node('td', dateLabel(row)), principal, node('td', row.place || 'Unbekannt'),
                node('td', row.collection));
            return tr;
        }));
        more.hidden = matching.length <= limit;
    }

    search.oninput = () => { limit = 45; render(); };
    more.onclick = () => { limit += 45; render(); };
    return {
        open(rows, record = null, title = 'Briefnachweise') {
            heading.textContent = title;
            selection = rows.map(row => ({ row, search: fold([
                direction(row), dateLabel(row), row.place, row.key, row.bib,
                ...(row.letter.places_received || []).map(place => place.name)
            ].filter(Boolean).join(' ')) }));
            limit = 45;
            search.value = '';
            detail.hidden = true;
            overview.hidden = false;
            render();
            dialog.showModal();
            heading.focus();
            if (record) {
                const button = list.querySelector('[data-record="' + CSS.escape(record.id) + '"]');
                showRecord(record, button || search);
            }
        }
    };
}
