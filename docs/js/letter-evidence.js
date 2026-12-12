import { formatDateWithPrecision, formatSingleDate } from './formatters.js';
import { escapeHtml, isKnownPlace, safeUrl, sourceDates } from './utils.js';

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
    const name = place.inferred ? '[' + label + ']' : label;
    const hint = [place.inferred && 'Von der Edition erschlossen.', place.cert === 'low' && 'Von der Edition als unsicher markiert.']
        .filter(Boolean).join(' ');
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

export function renderLetterEvidence(letter, { edition, source, provider, licence, coordinateSource, dateDecision } = {}) {
    const dates = sourceDates(letter);
    const variants = dates.length > 1 ? dates.map(value =>
        escapeHtml(/^\d{4}-\d{2}-\d{2}$/.test(value) ? formatSingleDate(value) : value)).join(' / ') : '';
    const dateNote = [variants && 'Mehrere Datierungen. Für die Auswertung gilt die erste Angabe.', datedNote(letter), letter.dateInferred && 'Von der Edition erschlossen.',
        letter.dateCertainty === 'low' && 'Von der Edition als unsicher markiert.'].filter(Boolean).join(' ');
    const date = dateDecision
        ? '<div data-evidence-field="date-readings">' + renderDateReadings(dateDecision.readings, dateDecision.choice) + '</div>'
        : formatDateWithPrecision(letter) + note(dateNote);
    const places = letter.places_received || [];
    const editionLink = externalLink(letter.url, 'Brief in der Edition öffnen', 'edition') ||
        '<span data-evidence-status="no-edition">Kein Editionslink angegeben.</span>';
    const links = [
        externalLink(source, 'Metadatenquelle öffnen', 'metadata'),
        externalLink(letter.textUrl, 'TEI-Volltext öffnen', 'text'),
        externalLink(licence, 'Lizenz der Metadaten', 'licence')
    ].filter(Boolean);
    const dateWording = letter.dateWording && letter.dateWording !== letter.dateText &&
        (letter.dateImplausible || letter.datePrecision !== 'day') ? letter.dateWording : '';
    const missingLicence = letter.file && !safeUrl(licence) ? field('Metadatenlizenz', 'Kein Lizenzlink angegeben.') : '';
    const origins = missingLicence + field('Edition', escapeHtml(letter.sourceCitation || edition), 'edition') +
        field('Datenanbieter', escapeHtml(provider), 'provider') +
        field('Briefnummer', escapeHtml(letter.sourceKey), 'number') +
        field('Signatur', escapeHtml(letter.signature), 'signature') +
        field('Herkunftsdatei', escapeHtml(letter.file), 'file') +
        field('Koordinatenquelle', escapeHtml(coordinateSource), 'coordinates');
    return '<div class="letter-evidence"><dl class="letter-evidence__fields">' +
        field('Versanddatum', date, 'date') +
        field('Datierungen der Quelle', variants, 'source-dates') +
        field('Ergänztes Datum', escapeHtml(letter.dateSupplied)) +
        field('Datum im Brief', escapeHtml(dateWording)) +
        field('Absendeort', placeValue(letter.place_sent), 'origin') +
        field('Ortsangabe im Brief', escapeHtml(letter.placeText), 'origin-wording') +
        field(places.length === 1 ? 'Empfangsort' : 'Empfangsorte', places.map(placeValue).join(', '), 'destination') +
        '</dl><div class="letter-evidence__links">' + editionLink + '</div>' +
        (origins ? '<dl class="letter-evidence__fields">' + origins + '</dl>' : '') +
        (links.length ? '<div class="letter-evidence__links">' + links.join('') + '</div>' : '') +
        '</div>';
}
