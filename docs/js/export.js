// Letter export as CSV and JSON (US-21, US-22). One column set for every page that exports
// letters, so the header stays the same and an empty selection still yields a header row.

import { csvCell, fieldCertainties, letterRecipients, letterSenders } from './utils.js';
import { summarizeCorpus } from './research-paths.js';

// Columns are only appended, so spreadsheets and scripts built on the earlier order keep working.
// The columns after 'url' carry what a source records about the transmission of a letter.
const BASE_COLUMNS = [
    'id', 'date', 'date_to', 'year', 'date_precision', 'date_certainty',
    'sender_name', 'sender_id', 'sender_authority', 'sender_precision',
    'recipient_name', 'recipient_id', 'recipient_authority', 'recipient_precision',
    'place_name', 'place_geonames', 'place_precision',
    'language', 'url',
    'date_text', 'date_inferred', 'date_implausible', 'place_inferred',
    'recipients_all', 'signature', 'postmark', 'address', 'records', 'records_differ',
    'date_bound', 'sender_local_ref', 'recipient_local_ref', 'further_actions', 'file', 'parallels',
    'date_supplied', 'place_alternatives', 'addresses_all', 'shared_signature', 'places_received', 'places_received_geonames',
    'topics'
];

// Keep the existing Atlas columns at their original offsets as well.
export function letterColumns(extra = [], afterDates = []) {
    return [...BASE_COLUMNS, ...extra, 'date_wording', 'date_elements', ...afterDates, 'further_actions_json', 'received_dates', 'field_certainties', 'person_roles_json', 'senders_all'];
}
export const LETTER_EXPORT_COLUMNS = letterColumns();

// Several persons in one cell; a semicolon, because names are written "Surname, Forename"
const RECIPIENT_SEPARATOR = '; ';

/**
 * One flat export row of a letter, keyed by LETTER_EXPORT_COLUMNS
 * @param {Object} letter
 * @returns {Object}
 */
export function letterExportRow(letter) {
    const grades = fieldCertainties(letter);
    const roles = {
        sent: letterSenders(letter),
        received: letterRecipients(letter),
        mentioned: letter.mentions?.persons || []
    };
    return {
        id: letter.id,
        date: letter.date,
        date_to: letter.dateTo || '',
        year: letter.year,
        date_precision: letter.datePrecision || '',
        date_certainty: letter.dateCertainty || '',
        sender_name: letter.sender?.name || '',
        sender_id: letter.sender?.id || '',
        // The id alone does not say whether it is a GND or a VIAF number
        sender_authority: letter.sender?.authority || '',
        sender_precision: letter.sender?.precision || '',
        recipient_name: letter.recipient?.name || '',
        recipient_id: letter.recipient?.id || '',
        recipient_authority: letter.recipient?.authority || '',
        recipient_precision: letter.recipient?.precision || '',
        place_name: letter.place_sent?.name || '',
        place_geonames: letter.place_sent?.geonames_id || '',
        place_precision: letter.place_sent?.precision || '',
        language: letter.language?.code || '',
        url: letter.url || '',
        date_text: letter.dateText || '',
        date_wording: letter.dateWording || '',
        date_elements: letter.dateElements ? JSON.stringify(letter.dateElements) : '',
        // Flags say true or false, so an empty cell never stands for "not inferred"
        date_inferred: Boolean(letter.dateInferred),
        // The year is withheld as a slip of the source; date keeps what the source wrote
        date_implausible: Boolean(letter.dateImplausible),
        place_inferred: Boolean(letter.place_sent?.inferred),
        senders_all: letterSenders(letter).map(s => s?.name || '').join(RECIPIENT_SEPARATOR),
        recipients_all: letterRecipients(letter).map(r => r?.name || '').join(RECIPIENT_SEPARATOR),
        signature: letter.signature || '',
        postmark: letter.postmark || '',
        address: letter.address || '',
        // Number of source records merged into this letter, 1 for a letter described once
        records: letter.records?.length || 1,
        records_differ: Boolean(letter.recordsDiffer),
        // notBefore or notAfter where the source gives one bound and no date
        date_bound: letter.dateBound || '',
        // Id of the person in the register of the edition
        sender_local_ref: letter.sender?.localRef || '',
        recipient_local_ref: letter.recipient?.localRef || '',
        // "forwarded: Name; Name" per action besides sending and receiving
        person_roles_json: Object.values(roles).some(group => group.length) ? JSON.stringify(roles) : '',
        field_certainties: grades.length ? JSON.stringify(grades) : '',
        received_dates: letter.receivedDates?.length ? JSON.stringify(letter.receivedDates) : '',
        further_actions_json: letter.furtherActions?.length ? JSON.stringify(letter.furtherActions) : '',
        further_actions: (letter.furtherActions || [])
            .map(a => `${a.type}: ${a.persons.map(p => p.name).join(RECIPIENT_SEPARATOR)}`).join(' | '),
        file: letter.file || '',
        // Ids of letters in other files with the same identified sender, recipients and day
        parallels: (letter.parallels || []).map(p => p.id).join(RECIPIENT_SEPARATOR),
        // Wording of a date element the source marks as supplied, beside the date read
        date_supplied: letter.dateSupplied || '',
        // Further places of sending the source names beside place_name
        place_alternatives: (letter.placeAlternatives || []).map(p => p.name).join(RECIPIENT_SEPARATOR),
        // Every address where the letter has more than one; addresses contain commas, hence " | "
        addresses_all: (letter.addresses || []).join(' | '),
        // Ids of letters kept apart under the same shelfmark because their dates differ
        shared_signature: (letter.sharedSignature || []).map(s => s.id).join(RECIPIENT_SEPARATOR),
        places_received: (letter.places_received || []).map(p => p.inferred ? `[${p.name || p.ref}]` : p.name || p.ref).join(RECIPIENT_SEPARATOR),
        places_received_geonames: (letter.places_received || []).map(p => p.geonames_id || '').join(RECIPIENT_SEPARATOR),
        // Topics the edition assigns (mentionsSubject), by label
        topics: (letter.mentions?.subjects || []).map(s => s.label).filter(Boolean).join(RECIPIENT_SEPARATOR)
    };
}

// Byte order mark: Excel reads a UTF-8 CSV without it in the system code page and breaks umlauts
// (not verified in Excel itself)
export const CSV_BOM = '\uFEFF';

/**
 * CSV with BOM and header row; every cell passes csvCell (quoting, formula guard)
 * @param {Array} letters
 * @returns {string}
 */
export function lettersToCsv(letters) {
    const rows = letters.map(letter => {
        const row = letterExportRow(letter);
        return LETTER_EXPORT_COLUMNS.map(column => csvCell(row[column] ?? '')).join(',');
    });
    return CSV_BOM + [LETTER_EXPORT_COLUMNS.join(','), ...rows].join('\n');
}

/**
 * Whole data structure of a letter list as JSON (US-22, decision E8 of 2026-11-05): the letters as
 * the explorer holds them, with mentions, precision and certainty, the indices of persons, places
 * and subjects counted from the same letters (personKey, placeKey, as the lists count), and the
 * dataset metadata with its source. The CSV keeps the flat rows for spreadsheets.
 * @param {Array} letters - filtered letters
 * @param {{meta?: Object, source?: Object, indices?: Object, filters?: Object, exported?: string}} [context] - indices give
 *   the coordinates that preprocessed datasets keep in their place index
 * @returns {string}
 */
export function datasetToJson(letters, { meta = null, source = null, indices = {}, filters, exported = new Date().toISOString() } = {}) {
    const corpus = summarizeCorpus(letters, indices);
    const index = (map, extra) => [...map.values()]
        .sort((a, b) => b.count - a.count)
        .map(entry => ({ key: entry.key, name: entry.name, letters: entry.count, ...extra(entry) }));
    return JSON.stringify({
        format: 'CorrespExplorer JSON export',
        exported,
        dataset: meta,
        source,
        ...(filters === undefined ? {} : { filters }),
        letterCount: letters.length,
        letters,
        indices: {
            persons: index(corpus.persons, e => ({ identified: e.identified })),
            places: index(corpus.places, e => ({ located: e.located })),
            subjects: index(corpus.subjects, () => ({}))
        }
    }, null, 2);
}
