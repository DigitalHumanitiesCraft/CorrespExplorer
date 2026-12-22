import { authorityKey } from './atlas-role-review.js';
import { isKnownPlace, sourceDates } from './utils.js';

function dateBucket({letter, dateDecision, dateReadings}) {
    const {date, dateTo, datePrecision, dateCertainty, dateImplausible} = letter;
    // 9999 denotes an unknown year in the Rollett CMIF. Keep the source value for inspection.
    if (date === '9999' || (!date && !letter.dateText)) return 'missing';
    if (dateImplausible || sourceDates(letter).length > 1 || dateReadings?.length > 1 || dateDecision?.readings?.length > 1 ||
        ['low','medium'].includes(dateCertainty) || !date) return 'review';
    const valid = value => {
        if (typeof value !== 'string' || !/^\d{4}(-\d{2}){0,2}$/.test(value)) return false;
        const day = value + (value.length === 4 ? '-01-01' : value.length === 7 ? '-01' : '');
        const parsed = new Date(day);
        return Number.isFinite(parsed.valueOf()) && parsed.toISOString().startsWith(day);
    };
    if (!valid(date) || (dateTo && (!valid(dateTo) ||
        dateTo.slice(0, date.length) < date.slice(0, dateTo.length)))) return 'review';
    return datePrecision === 'day' && date.length === 10 && !letter.dateBound && !dateTo ? 'day' : 'coarse';
}

function partyBucket(row) {
    const from = (row.senders ?? []).map(authorityKey);
    const to = (row.recipients ?? []).map(authorityKey);
    const keys = [...from,...to];
    if (!keys.some(Boolean)) return 'missing';
    if (from.some(key => key && to.includes(key))) return 'conflict';
    return from.length && to.length && keys.every(Boolean) ? 'both' : 'partial';
}

// Each dimension partitions the same records independently. No private annotations enter the counts.
// Whether the source records mentions at all is a matter of all its letters, not of a selection.
export function metadataCoverage(rows, recordsMentions = rows.some(row => row.mentions?.length)) {
    const dimensions = [
        ['Datierung', dateBucket, {day:'Tagesgenau', coarse:'Monat, Jahr oder Zeitraum', review:'Zu prüfen', missing:'Ohne Datum oder mit Platzhalter 9999'}],
        ['GND oder VIAF der Briefpartner', partyBucket, {both:'Alle Beteiligten mit Kennung', partial:'Unvollständig', conflict:'Gleiche Kennung auf beiden Seiten', missing:'Keine Kennung'}],
        ['Absendeort', row => !isKnownPlace(row.letter.place_sent) ? 'missing' : row.placeUncertain ? 'review' : 'named',
            {named:'Angegeben', review:'Unsicher oder erschlossen', missing:'Ohne Ortsangabe'}],
        ['Personenerwähnungen', row => row.mentions?.length ? 'present' : 'missing',
            {present:'Verzeichnet', missing: recordsMentions ? 'Keine verzeichnet' : 'In dieser Quelle nicht enthalten'}]
    ];
    return dimensions.map(([label, classify, labels]) => {
        const buckets = Object.fromEntries(Object.keys(labels).map(key => [key, []]));
        for (const row of rows) buckets[classify(row)].push(row);
        return {label, labels, buckets};
    });
}
