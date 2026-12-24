import { formatDateWithPrecision, formatSingleDate } from './formatters.js';
import { escapeHtml, fieldCertainties, isKnownPlace, safeUrl, sourceDates } from './utils.js';

export function letterEvidenceSource(meta = {}, sourceInfo = null, file = '') {
    if (meta.files?.loaded > 1) {
        const origins = meta.files.origins?.filter(origin => origin.file === file) || [];
        return origins.length === 1 ? letterEvidenceSource(origins[0]) : {};
    }
    const header = meta.teiHeader || {};
    const remoteSource = ['url', 'correspsearch'].includes(sourceInfo?.type) ? sourceInfo.source : '';
    return {
        edition: meta.sourceReference || header.bibl || (meta.title !== 'Untitled' ? meta.title : ''),
        source: meta.cmifUrl || header.cmifUrl || remoteSource,
        provider: meta.sourceProvider || meta.publishers?.map(item => item.name).filter(Boolean).join(', ') || header.publisher,
        licence: meta.licence?.url || header.licenceTarget
    };
}

const precisionNotes = {
    year: 'Nur das Jahr ist angegeben.',
    month: 'Nur der Monat ist angegeben.',
    range: 'Die Edition gibt einen Zeitraum an.'
};

function datedNote(letter) {
    if (letter.dateImplausible) return 'Das Jahr liegt weit außerhalb des Bestands.';
    if (letter.dateBound) return 'Die Edition gibt nur eine zeitliche Grenze an.';
    if (!letter.date) return letter.dateText ? 'Das Datum ist nur als Text angegeben.' : '';
    return Object.hasOwn(precisionNotes, letter.datePrecision) ? precisionNotes[letter.datePrecision] : '';
}

function note(text) {
    return text ? ' <small class="letter-evidence__note">' + text + '</small>' : '';
}

function placeValue(place) {
    if (!isKnownPlace(place)) return 'Unbekannt';
    const label = escapeHtml(place.name || place.ref) || 'Unbekannt';
    const href = place.geonames_id ? 'https://www.geonames.org/' + encodeURIComponent(place.geonames_id) : '';
    if (place.evidence === 'conjecture') return (href ? externalLink(href, label) : label) + ' (vermutet)';
    const name = place.inferred ? '[' + label + ']' : label;
    const hint = place.inferred ? 'Von der Edition erschlossen.' : '';
    return (href ? externalLink(href, name) : name) + note(hint);
}

function externalLink(url, html, kind = '') {
    const href = safeUrl(url);
    return href ? '<a' + (kind ? ' data-evidence-link="' + kind + '"' : '') +
        ' href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + html + '</a>' : '';
}

function field(label, html, key = '') {
    return html ? '<dt>' + label + '</dt><dd' + (key ? ' data-evidence-field="' + key + '"' : '') + '>' + html + '</dd>' : '';
}

function renderDateReadings(readings, chosen) {
    return readings.map(({ id, date, label, source }) =>
        '<div>' + escapeHtml(formatSingleDate(date)) + ' (' + externalLink(source, escapeHtml(label)) + ')' +
        (id === chosen ? note('Für die Auswertung gewählt.') : '') + '</div>'
    ).join('');
}

const actionLabels = new Map([
    ['redirected', 'Umleitung'], ['forwarded', 'Weiterleitung'], ['transmitted', 'Übermittlung'],
    ['delivered', 'Zustellung'], ['in_transit', 'Unterwegs'], ['arrived', 'Ankunft']
]);

function qualified(value, attributes) {
    if (!value) return '';
    const hint = attributes?.evidence === 'conjecture' ? ' (vermutet)' :
        attributes?.cert === 'low' ? ' (unsicher)' : '';
    return escapeHtml(value) + hint;
}

// Compare only unambiguous German day-month-year wordings, without choosing a reading.
export function conflictingDay(value, text) {
    const parts = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/.exec(text?.trim());
    if (!parts || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    return value !== [parts[3], parts[2].padStart(2, '0'), parts[1].padStart(2, '0')].join('-');
}

// A wording in the old calendar names another day than the converted date beside it
export function namesCalendar(text) {
    return /julian|old style|alten stils/i.test(text || '');
}

function actionDate(element) {
    const a = element.attributes;
    const day = value => /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatSingleDate(value) : value;
    const start = a.from || a.notBefore;
    const end = a.to || a.notAfter;
    const interval = start && end ? day(start) + ' – ' + day(end) :
        start ? 'ab ' + day(start) : end ? 'bis ' + day(end) : '';
    // A question mark in the edition's wording may be the only indication of uncertainty.
    const wording = element.text || '';
    const value = day(a.when) || interval;
    const label = qualified(value || wording, a);
    if (!value || !wording) return label;
    const differs = wording.replace(/\s/g, '') !== value.replace(/\s/g, '');
    if ((interval && differs) || conflictingDay(a.when, wording)) {
        const bare = wording.replace(/[\s\[\]?]/g, '');
        if (a.evidence === 'conjecture' && bare === value.replace(/\s/g, '')) return label;
        return label + note('Wortlaut ' + escapeHtml(wording));
    }
    return wording.includes('?') && !a.evidence ? escapeHtml(wording) : label;
}

function transmission(action, personLink) {
    const label = actionLabels.get(action.type) || 'Handlung (' + escapeHtml(action.type) + ')';
    const persons = action.persons.map(personLink).join('; ');
    const places = action.placeElements?.map(p => qualified(p.text, p.attributes)).filter(Boolean).join('; ');
    const dates = action.dateElements?.map(actionDate).filter(Boolean).join(' / ');
    const parts = [persons, places || escapeHtml(action.place || ''), dates || escapeHtml(action.date || '')];
    const missing = action.type === 'redirected' && !persons && !parts[2]
        ? note('Person und Datum nicht angegeben') : '';
    return field(label, (parts.filter(Boolean).join(', ') || 'ohne Angabe') + missing, 'transmission');
}

export function renderLetterEvidence(letter, { edition, source, provider, licence, coordinateSource, dateDecision } = {},
    personLink = person => escapeHtml(person.name)) {
    const dates = sourceDates(letter);
    const variants = dates.length > 1 ? dates.map(value =>
        escapeHtml(/^\d{4}-\d{2}-\d{2}$/.test(value) ? formatSingleDate(value) : value)).join(' / ') : '';
    const dateNote = [variants && 'Mehrere Datierungen. Für die Auswertung gilt die erste Angabe.', datedNote(letter), letter.dateInferred && 'Von der Edition erschlossen.',
        letter.dateCertainty === 'low' && 'Von der Edition als unsicher markiert.'].filter(Boolean).join(' ');
    const date = dateDecision
        ? '<div data-evidence-field="date-readings">' + renderDateReadings(dateDecision.readings, dateDecision.choice) + '</div>'
        : formatDateWithPrecision(letter) + note(dateNote);
    const places = letter.places_received || [];
    const editionLink = externalLink(letter.url, 'Brief in der Edition öffnen (neuer Tab)', 'edition') ||
        '<span data-evidence-status="no-edition">Kein Editionslink angegeben.</span>';
    const links = [
        externalLink(source, 'Metadatenquelle öffnen', 'metadata'),
        externalLink(letter.textUrl, 'TEI-Volltext öffnen', 'text'),
        externalLink(licence, 'Lizenz der Metadaten', 'licence')
    ].filter(Boolean);
    const dateWording = letter.dateWording && letter.dateWording !== letter.dateText &&
        (letter.dateImplausible || letter.datePrecision !== 'day' || namesCalendar(letter.dateWording) || conflictingDay(letter.date, letter.dateWording))
        ? letter.dateWording : '';
    const missingLicence = letter.file && !safeUrl(licence) ? field('Metadatenlizenz', 'Kein Lizenzlink angegeben.') : '';
    const origins = field('Edition', escapeHtml(letter.sourceCitation || edition), 'edition') +
        field('Datenanbieter', escapeHtml(provider), 'provider') +
        field('Herkunftsdatei', escapeHtml(letter.file), 'file');
    const references = (origins ? '<dl class="letter-evidence__fields">' + origins + '</dl>' : '') +
        (links.length ? '<div class="letter-evidence__links">' + links.join('') + '</div>' : '');
    return '<div class="letter-evidence"><dl class="letter-evidence__fields">' +
        field('Sicherheit laut Edition', fieldCertainties(letter).map(({ field, name, cert }) => {
            const role = { sender: 'Absender', recipient: 'Empfänger', place_sent: 'Absendeort',
                places_received: 'Empfangsort', placeAlternatives: 'Alternativer Absendeort' }[field];
            const grade = new Map([['medium', 'mittel'], ['low', 'gering'], ['high', 'hoch']]).get(cert) || cert;
            return role + ' ' + escapeHtml(name) + ' (' + escapeHtml(grade) + ')';
        }).join('<br>'), 'certainty') +
        field('Versanddatum', date, 'date') +
        field('Datierungen der Quelle', variants, 'source-dates') +
        field('Ergänztes Datum', escapeHtml(letter.dateSupplied)) +
        field('Datumswortlaut', escapeHtml(dateWording)) +
        field('Absendeort', placeValue(letter.place_sent), 'origin') +
        field('Ortsangabe im Brief', escapeHtml(letter.placeText), 'origin-wording') +
        (letter.furtherActions || []).map(action => transmission(action, personLink)).join('') +
        // Said also when absent: without it a reader takes the place of an answer for the place of receipt
        field(places.length > 1 ? 'Empfangsorte' : 'Empfangsort', places.map(placeValue).join(', ') || 'in der Quelle nicht verzeichnet', 'destination') +
        field('Empfangsdatum', (letter.receivedDates || []).map(d =>
            (d.record ? escapeHtml(d.record) + ' — ' : '') + actionDate(d)).filter(Boolean).join('<br>'), 'received-date') +
        field('Briefnummer', escapeHtml(letter.sourceKey), 'number') +
        field('Signatur', escapeHtml(letter.signature), 'signature') +
        field('Koordinatenquelle', escapeHtml(coordinateSource), 'coordinates') + missingLicence +
        '</dl><div class="letter-evidence__links">' + editionLink + '</div>' +
        (references ? '<details><summary>Quellen und Lizenz</summary>' + references + '</details>' : '') +
        '</div>';
}
