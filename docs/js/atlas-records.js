import { formatDateWithPrecision, formatSingleDate } from './formatters.js';
import { sourceDates } from './utils.js';
import { renderLetterEvidence } from './letter-evidence.js';

export function compareRecordDates(a, b) {
    const first = a.date || String(a.year ?? '');
    const second = b.date || String(b.year ?? '');
    return Number(!first) - Number(!second) || first.localeCompare(second) || a.id.localeCompare(b.id);
}

export function renderAtlasLetterEvidence(row) {
    return renderLetterEvidence(row.letter, {
        edition: row.edition || row.bib, source: row.source, provider: row.provider,
        licence: row.licence, coordinateSource: row.coordinate?.source, dateDecision: row.dateDecision
    });
}

function node(tag, text, attributes) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (attributes) Object.assign(element, attributes);
    return element;
}

export function mountAtlasRecords(dialog, { dateLabel, direction, fold, num, exportRows }) {
    const heading = node('h2', 'Briefe', { id: 'evidence-heading', tabIndex: -1 });
    const close = node('button', '×', { type: 'button', ariaLabel: 'Schließen', title: 'Schließen', className: 'evidence-close' });
    close.onclick = () => dialog.close();
    const header = node('header');
    header.append(heading, close);
    header.className = 'evidence-heading';
    const lookup = node('label');
    lookup.append(node('span', 'Metadaten durchsuchen', { className: 'sr' }));
    const search = node('input', '', { type: 'search', placeholder: 'Person, Ort, Datum oder Briefnummer' });
    lookup.append(search);
    const count = node('p');
    count.setAttribute('role', 'status');
    const shared = node('p', '', {className:'evidence-shared'});
    const table = node('table');
    const columns = table.createTHead().insertRow();
    const setColumns = () => {
        columns.replaceChildren();
        for (const title of ['Datum', 'Absender → Empfänger', ...(table.dataset.hasPlace === 'true' ? ['Absendeort'] : []), ...(table.dataset.hasEdition === 'true' ? ['Edition'] : [])]) {
            const cell = node('th', title);
            cell.scope = 'col';
            if (title === 'Datum') cell.setAttribute('aria-sort', 'ascending');
            columns.append(cell);
        }
    };
    const list = table.createTBody();
    const tableBox = node('div', '', { className: 'evidence-table' });
    tableBox.append(table);
    const more = node('button', 'Weitere Briefe anzeigen', { type: 'button' });
    const toolbar = node('div', '', { className: 'evidence-search' });
    toolbar.append(lookup, node('a', 'Volltext bei correspSearch suchen ↗', {
        href: 'https://correspsearch.net/en/search.html', target: '_blank', rel: 'noopener noreferrer'
    }));
    const overview = node('section');
    overview.append(toolbar, shared, count, tableBox, more);
    const detail = node('section');
    dialog.append(header, overview, detail);
    let limit = 45, selection = [];

    const inline = Boolean(exportRows);
    const outputs = node('div', '', { className: 'evidence-downloads' });
    let matchingRows = [];
    let returnTo;
    let openingScroll;
    if (inline) {
        toolbar.querySelector('a').remove();
        overview.insertBefore(outputs, tableBox);
        count.className = 'evidence-visible-count';
        outputs.append(count);
        outputs.setAttribute('role', 'group');
        outputs.setAttribute('aria-label', 'Briefauswahl und Export');
        for (const type of ['csv', 'json']) {
            const button = node('button', type.toUpperCase(), { type: 'button' });
            button.onclick = () => exportRows(type, matchingRows, heading.textContent, search.value.trim());
            outputs.append(button);
        }
        close.onclick = () => {
            dialog.close();
            const target = returnTo?.getClientRects().length ? returnTo : document.getElementById('open-evidence');
            target?.focus({preventScroll:true});
            if (openingScroll !== undefined) window.scrollTo({top:openingScroll,behavior:'instant'});
        };
        dialog.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                (detail.hidden ? close : detail.querySelector('button')).click();
            }
        });
    }
    function showRecord(row, trigger) {
        const pageScroll = window.scrollY;
        const savedScroll = dialog.scrollTop;
        const tableScroll = tableBox.scrollTop;
        overview.hidden = true;
        detail.hidden = false;
        const back = node('button', 'Zur Brieftabelle', { type: 'button' });
        back.onclick = () => {
            detail.hidden = true;
            overview.hidden = false;
            dialog.scrollTop = savedScroll;
            tableBox.scrollTop = tableScroll;
            trigger.focus({ preventScroll: true });
            if (inline) window.scrollTo({top:pageScroll,behavior:'instant'});
        };
        const title = node('h3', direction(row));
        const evidence = node('div');
        evidence.innerHTML = renderAtlasLetterEvidence(row);
        detail.replaceChildren(back, title, evidence.firstElementChild);
        back.focus();
    }

    function render() {
        const term = fold(search.value.trim().replace(/^0?(\d{1,2})\.0?(\d{1,2})\.(\d{4})$/, '$1.$2.$3'));
        const matching = selection.filter(row => !term || row.search.includes(term));
        matchingRows = matching.map(item => item.row);
        for (const button of outputs.querySelectorAll('button')) {
            button.disabled = !matchingRows.length;
            const scope = search.value.trim() ? 'Suchergebnis' : 'Briefauswahl';
            button.title = scope + ' als ' + button.textContent + ' exportieren (' + num(matchingRows.length) + ')';
        }
        // "45 von 59 angezeigt" read like a filter losing letters; the list is only paged.
        count.textContent = matching.length > limit ? num(matching.length) + ' Briefe, die ersten ' + num(limit) + ' in der Liste' : num(matching.length) + (matching.length === 1 ? ' Brief' : ' Briefe');
        list.replaceChildren(...matching.slice(0, limit).map(({ row }) => {
            const tr = node('tr');
            const button = node('button', direction(row), { type: 'button' });
            button.dataset.record = row.id;
            button.onclick = () => showRecord(row, button);
            const principal = node('td');
            principal.append(button);
            if (inline && row.letter.sourceKey) principal.append(node('small', 'Nr. ' + row.letter.sourceKey, {className:'reading-letter-number'}));
            const date = node('td');
            date.innerHTML = formatDateWithPrecision(row.letter);
            if (sourceDates(row.letter).length > 1) date.append(node('small', 'Mehrere Datierungen', {className:'reading-conflict'}));
            if (inline && row.dateDecision) date.append(node('small', (row.dateDecision.choice === 'cmif' ? 'CMIF-Datierung' : 'Datierung der Editionsanmerkung') + ' für Auswahl und Export', {className:'reading-conflict'}));
            tr.append(date, principal);
            if (table.dataset.hasPlace === 'true') tr.append(node('td', row.place || 'Unbekannt'));
            if (table.dataset.hasEdition === 'true') tr.append(node('td', row.collection || 'Unbekannt'));
            return tr;
        }));
        more.hidden = matching.length <= limit;
    }

    search.oninput = () => { limit = 45; render(); };
    more.onclick = () => {
        const firstNew = list.rows.length;
        limit += 45;
        render();
        list.rows[firstNew]?.querySelector('button').focus();
    };
    return {
        open(rows, record = null, title = 'Briefe', focus = true, opener = document.activeElement) {
            if (!dialog.open) {
                returnTo = opener;
                openingScroll = window.scrollY;
            }
            heading.textContent = title;
            selection = [...rows].sort(compareRecordDates).map(row => ({ row, search: fold([
                direction(row), dateLabel(row), formatSingleDate(row.letter.date), row.place, row.key, row.bib,
                row.letter.id, row.letter.dateWording, row.letter.dateText,
                ...sourceDates(row.letter).flatMap(value => /^\d{4}-\d{2}-\d{2}$/.test(value)
                    ? [value, formatSingleDate(value)] : [value]),
                ...(row.letter.places_received || []).map(place => place.name)
            ].filter(Boolean).join(' ')) }));
            const uniform = key => {
                const values = rows.map(row => row[key]);
                if (!values.length || values.some(value => !value)) return null;
                const distinct = [...new Set(values)];
                return distinct.length === 1 ? distinct[0] : null;
            };
            const place = uniform('place');
            const edition = uniform('collection');
            table.dataset.hasPlace = String(place === null);
            table.dataset.hasEdition = String(edition === null);
            setColumns();
            const contexts = [];
            if (place !== null) contexts.push(place);
            if (edition !== null) contexts.push(edition);
            shared.textContent = contexts.join(' | ');
            shared.hidden = !contexts.length;
            limit = 45;
            search.value = '';
            detail.hidden = true;
            overview.hidden = false;
            render();
            if (!dialog.open) {
                if (inline) dialog.show();
                else dialog.showModal();
            }
            if (focus) {
                tableBox.scrollTop = 0;
                heading.focus();
                const graphic = inline && dialog.previousElementSibling;
                if (graphic && dialog.getBoundingClientRect().top >= graphic.getBoundingClientRect().bottom) {
                    dialog.scrollIntoView({block: 'start'});
                }
            }
            if (record) {
                const button = list.querySelector('[data-record="' + CSS.escape(record.id) + '"]');
                showRecord(record, button || search);
            }
        }
    };
}
