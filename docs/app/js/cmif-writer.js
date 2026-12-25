// Writes letters as CMIF, the TEI format they were read from. Everything the import of the published
// application takes from a CMIF file is written so that it reads the same again; collected_check.py does so.
import { safeUrl } from '../../js/utils.js';

const TEI = 'http://www.tei-c.org/ns/1.0';
const AUTHORITIES = {
    viaf: 'https://viaf.org/viaf/', gnd: 'https://d-nb.info/gnd/', lc: 'http://id.loc.gov/authorities/names/', bnf: 'https://data.bnf.fr/ark:/12148/', unknown: ''
};
/** Fields a single TEI edition can hold in the record around a letter, and for which CMIF has no place. */
const WITHOUT_PLACE = ['signature', 'objectPids', 'records'];

// Characters XML cannot hold at all are left out
const plain = text => String(text ?? '').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '');
const text = value => plain(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r/g, '&#13;');
const quoted = value => text(value).replace(/"/g, '&quot;').replace(/\t/g, '&#9;').replace(/\n/g, '&#10;');

/** `content` is a list of elements already written, or false for those that are missing. */
function element(name, attributes = {}, ...content) {
    const inside = content.flat().filter(one => one !== false && one !== null).join('');
    const set = Object.entries(attributes).filter(([, value]) => value !== null && value !== undefined && value !== '').map(([key, value]) => ` ${key}="${quoted(value)}"`).join('');
    return inside ? `<${name}${set}>${inside}</${name}>` : `<${name}${set}/>`;
}
/** An element as the source had it, with all its attributes. */
const original = (name, { text: words, attributes }) => element(name, Object.fromEntries(Object.entries(attributes).filter(([key]) => !key.startsWith('xmlns'))), text(words));

const personAddress = ({ rawRef, id, authority }) => rawRef || (id ? (AUTHORITIES[authority] ?? '') + id : null);
const placeAddress = ({ ref, geonames_id: id }) => ref || (id ? `https://www.geonames.org/${id}` : null);
// Says no more than the import knows: that the editors, not the letter, are the source
const inferred = one => (one.inferred && !one.evidence ? '#inferred' : null);

function person(one) {
    const ref = personAddress(one);
    return element(one.isOrganization ? 'orgName' : 'persName', { ref, corresp: one.localRef === ref ? null : one.localRef, cert: one.cert, ana: inferred(one) }, text(one.name));
}
const place = one => element('placeName', { type: one.type, ref: placeAddress(one), evidence: one.evidence, cert: one.cert, ana: inferred(one) }, text(one.name));

function dates(letter) {
    if (letter.dateElements) return letter.dateElements.map(one => original('date', one));
    const { date, dateTo, dateBound, datePrecision: precision } = letter;
    const words = letter.dateYearless ? letter.dateWording ?? '' : letter.dateText ?? letter.dateWording ?? '';
    const when = !date ? (letter.dateYearless ? { when: letter.dateYearless } : {})
        : dateBound ? { [dateBound]: date }
            : precision === 'range' ? (date === dateTo ? { notBefore: date, notAfter: dateTo } : { from: date, to: dateTo })
                : dateTo ? (precision === 'unknown' ? { to: dateTo } : { when: date, to: dateTo })
                    : precision === 'unknown' ? { from: date } : { when: date };
    return [
        date || words || letter.dateYearless || letter.dateCertainty ? element('date', { ...when, cert: letter.dateCertainty, ana: letter.dateInferred ? '#inferred' : null }, text(words)) : false,
        letter.dateSupplied ? element('date', { ana: '#supplied' }, text(letter.dateSupplied)) : false
    ];
}

function sent(letter) {
    const content = [
        (letter.senders || [letter.sender]).filter(Boolean).map(person),
        letter.place_sent && place(letter.place_sent),
        (letter.placeAlternatives || []).map(place),
        letter.placeText ? element('placeName', { type: 'original' }, text(letter.placeText)) : null,
        letter.postmark ? element('placeName', { type: 'postmark' }, text(letter.postmark)) : null,
        dates(letter),
        (letter.addresses || [letter.address]).filter(Boolean).map(one => element('address', {}, element('addrLine', {}, text(one))))
    ].flat().filter(Boolean);
    return content.length > 0 && element('correspAction', { type: 'sent' }, content);
}

/** Several actions of receiving keep their number, since the import counts them. */
function received(letter) {
    const people = (letter.recipients || [letter.recipient]).filter(Boolean), days = letter.receivedDates || [];
    const last = Math.max(1, ...people.map(one => one.receivedAction || 1), ...days.map(one => one.action));
    return Array.from({ length: last }, (_, i) => i + 1).map(action => {
        const content = [
            ...people.filter(one => (one.receivedAction || 1) === action).map(person),
            ...(action === 1 ? (letter.places_received || []).map(place) : []),
            ...days.filter(one => one.action === action).map(one => original('date', one))
        ];
        return (content.length > 0 || last > 1) && element('correspAction', { type: 'received' }, content);
    });
}

const further = action => element('correspAction', { type: action.type === 'unbenannt' ? null : action.type }, action.persons.map(person),
    (action.placeElements || []).map(one => original('placeName', one)), (action.dateElements || []).map(one => original('date', one)));

function note({ language, mentions = {}, textUrl }) {
    const ref = (type, target, label, cert = null) => element('ref', { type: `cmif:${type}`, target, cert }, text(label));
    const refs = [
        ...(language ? [language, ...(language.further || [])] : []).map(({ code, label }) => ref('hasLanguage', code, label)),
        ...(mentions.persons || []).map(one => ref('mentionsPerson', personAddress(one), one.name, one.cert)),
        ...(mentions.places || []).map(one => ref('mentionsPlace', placeAddress(one), one.name)),
        ...(mentions.orgs || []).map(one => ref('mentionsOrg', personAddress(one), one.name)),
        ...(mentions.subjects || []).map(one => ref('mentionsSubject', one.uri, one.label)),
        ...(mentions.bibls || []).map(one => ref('mentionsBibl', one.uri, one.title)),
        textUrl && ref('isAvailableAsTEIfile', textUrl, '')
    ].filter(Boolean);
    return refs.length > 0 && element('note', {}, refs);
}

function description(letter, source) {
    const numbered = /^letter-\d+$/.test(letter.id || '');
    // An identifier that is no web address stands in the same place, as it did in the source
    const ref = letter.url || (!letter.sourceKey && !numbered ? letter.id : null);
    return element('correspDesc', { ref, key: letter.sourceKey, source: `#${source}` },
        sent(letter), received(letter), (letter.furtherActions || []).map(further), note(letter));
}

/** The citation of an edition. An address in its text is a link again. */
function citation(id, words, url = '') {
    const at = url ? words.indexOf(url) : -1;
    const link = url && element('ref', { target: url }, at < 0 ? [] : text(url));
    return element('bibl', { 'xml:id': id, type: url ? 'online' : null }, at < 0 ? [text(words), link || false] : [text(words.slice(0, at)), link, text(words.slice(at + url.length))]);
}

const publishersOf = meta => (meta.publishers?.length ? meta.publishers : [{ name: meta.teiHeader?.publisher || meta.publisher, url: null }]).filter(one => one.name);

/** Names of the fields with content that CMIF has no place for. */
export const lostInCmif = groups => WITHOUT_PLACE.filter(name => groups.some(group => group.letters.some(({ letter }) => letter[name]?.length)));

/**
 * @param {object[]} groups - letters by holding as collection.all() gives them, `choice` in words
 * @param {string} exported - ISO date of the file
 */
export function toCmif(groups, exported) {
    const citations = new Map();
    const cite = (words, url) => {
        const key = `${words}\n${url || ''}`;
        if (!citations.has(key)) citations.set(key, { id: `source-${citations.size + 1}`, words, url });
        return citations.get(key).id;
    };
    const letters = groups.flatMap(({ meta, title, letters: list }) => {
        const url = safeUrl(meta.sourceUrl), whole = meta.sourceReference || meta.teiHeader?.bibl || title;
        return list.map(({ letter }) => description(letter, letter.sourceCitation && letter.sourceCitation !== whole ? cite(letter.sourceCitation, '') : cite(whole, url)));
    });
    const publishers = [...new Map(groups.flatMap(group => publishersOf(group.meta)).map(one => [one.name, one])).values()];
    const licences = [...new Set(groups.map(group => group.licence))];
    // One licence for all is stated for the file, several are stated with their letters only
    const licence = licences.length === 1 && licences[0];
    return `<?xml version="1.0" encoding="UTF-8"?>\n${element('TEI', { xmlns: TEI }, '\n', element('teiHeader', {}, '\n',
        element('fileDesc', {},
            element('titleStmt', {}, element('title', {}, text(groups.map(group => group.title).join('; ')))), '\n',
            element('publicationStmt', {}, publishers.map(one => element('publisher', {}, one.url ? element('ref', { target: one.url }, text(one.name)) : text(one.name))),
                licence ? element('availability', {}, element('licence', { target: safeUrl(licence) || null }, text(licence))) : false,
                element('date', { when: exported })), '\n',
            element('notesStmt', {}, groups.map(group => element('note', { type: 'holding' },
                text([group.title, group.address, group.licence, group.retrieved, group.choice].filter(Boolean).join(' | '))))), '\n',
            element('sourceDesc', {}, [...citations.values()].map(({ id, words, url }) => citation(id, words, url)))), '\n',
        element('profileDesc', {}, '\n', letters.map(one => `${one}\n`)), '\n'), '\n',
    element('text', {}, element('body', {}, element('p'))), '\n')}\n`;
}
