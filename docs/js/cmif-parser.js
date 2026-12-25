// CMIF Parser - Browser-based XML parsing for Correspondence Metadata Interchange Format
// Parses CMIF-XML files and converts them to the internal JSON structure
// Also handles correspSearch API responses (TEI-JSON format)

import { isCorrespSearchUrl, fetchFromCorrespSearchUrl } from './correspsearch-api.js';
import { parseAuthorityRef, parseGeoNamesRef, safeUrl, classifyDate, cleanId, buildIndices, isUnknownPlaceName, isUnnamedPerson, httpErrorMessage, failure, letterRecipients } from './utils.js';
import { LANGUAGE_LABELS } from './constants.js';

const TEI_NS = 'http://www.tei-c.org/ns/1.0';

/**
 * Two slips of published files leave every element outside the TEI namespace: the namespace written
 * with https (Spohr Briefe), and a root that binds it only to a prefix no element uses (Bullinger
 * Digital). Both state TEI, so they are read as TEI.
 * @param {string} xml
 * @returns {string}
 */
function normalizeTeiNamespace(xml) {
    return xml
        .replace(/(\sxmlns(?::[\w.-]+)?\s*=\s*["'])https:\/\/www\.tei-c\.org\/ns\/1\.0(?=["'])/g, `$1${TEI_NS}`)
        .replace(/<TEI(\s[^>]*)>/, (tag, attributes) =>
            attributes.includes(TEI_NS) && !/\sxmlns\s*=/.test(attributes) ? `<TEI xmlns="${TEI_NS}"${attributes}>` : tag);
}

/**
 * Parse a CMIF source (File, URL, or XML string)
 * @param {File|string} source - File object, URL string, or XML string
 * @param {Function} [onProgress] - Progress callback for correspSearch API
 * @returns {Promise<Object>} Parsed data with letters, indices, and meta
 */
export async function parseCMIF(source, onProgress = null, { merge = true, sourceReferences = false, signal } = {}) {
    signal?.throwIfAborted();
    let xmlString;

    if (source instanceof File) {
        xmlString = await source.text();
    } else if (typeof source !== 'string') {
        throw new TypeError('parseCMIF erwartet eine Datei, eine URL oder einen XML-String');
    } else if (source.trimStart().startsWith('<')) {
        xmlString = source;
    } else if (/^https?:\/\//i.test(source)) {
        // Check if this is a correspSearch API URL
        if (isCorrespSearchUrl(source)) {
            return await fetchFromCorrespSearchUrl(source, onProgress, { signal });
        }

        try {
            const response = await fetch(source, { signal });
            if (!response.ok) {
                throw failure('http', httpErrorMessage(response.status, response.statusText), { status: response.status });
            }
            xmlString = await response.text();
        } catch (fetchError) {
            signal?.throwIfAborted();
            // fetch rejects with a TypeError for unknown hosts, missing network and CORS alike;
            // the browser does not tell them apart, so the message names all three
            if (fetchError.name === 'TypeError') {
                const hostname = new URL(source).hostname;
                throw failure('unreachable', `${hostname} ist nicht erreichbar: Die Adresse existiert nicht, die Netzwerkverbindung fehlt oder der Server erlaubt keine Anfragen aus dem Browser (CORS). Prüfen Sie die URL, sonst laden Sie die Datei herunter und öffnen sie von Ihrem Rechner.`, { host: hostname });
            }
            throw fetchError;
        }
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(source)) {
        throw failure('scheme', `Nicht unterstütztes URL-Schema: ${source.split(':')[0]}`);
    } else {
        // Relative URL (local file path like 'data/test.xml')
        try {
            const response = await fetch(source, { signal });
            if (!response.ok) {
                throw new Error(httpErrorMessage(response.status, response.statusText));
            }
            xmlString = await response.text();
        } catch (fetchError) {
            signal?.throwIfAborted();
            throw new Error(`Fehler beim Laden der lokalen Datei: ${fetchError.message}`);
        }
    }

    signal?.throwIfAborted();
    if (!xmlString || !xmlString.trim()) {
        throw failure('empty', 'Die Datei ist leer. Bitte wählen Sie eine CMIF-Datei mit Briefdaten aus.');
    }

    const parser = new DOMParser();
    let doc = parser.parseFromString(xmlString, 'application/xml');
    // Only a file without a single letter in the TEI namespace is repaired, so a valid one stays as is
    if (!doc.querySelector('parsererror') && !doc.getElementsByTagNameNS(TEI_NS, 'correspDesc').length) {
        const repaired = normalizeTeiNamespace(xmlString);
        if (repaired !== xmlString) doc = parser.parseFromString(repaired, 'application/xml');
    }

    const parseError = doc.querySelector('parsererror');
    if (parseError) {
        // The browser's parser text is English and technical; it stays in the console for debugging
        console.error('CMIF XML parser error:', parseError.textContent);
        if (/^\s*(<!doctype html|<html[\s>])/i.test(xmlString)) {
            throw failure('webpage', 'Das ist eine Webseite und keine CMIF-Datei. Gebraucht wird die Adresse der XML-Datei selbst.');
        }
        // Chrome and Safari write "line 3", Firefox "Line Number 3"
        const line = parseError.textContent.match(/line (?:number )?(\d+)/i)?.[1];
        throw failure('xml', `Die Datei ist kein gültiges XML${line ? `, der Fehler steht in Zeile ${line}` : ''}. Sie lässt sich erst lesen, wenn er in der Quelle behoben ist.`, { line });
    }

    const records = extractLetters(doc);
    if (sourceReferences) attachSourceReferences(doc, records);
    const letters = flagImplausibleYears(merge ? mergeRecords(records) : records);
    const indices = buildIndices(letters);
    const meta = extractMeta(doc, letters);

    return { letters, indices, meta };
}

// A printed edition may supply a letter number and a bibliography instead of a URL.
function attachSourceReferences(doc, letters) {
    const descriptions = doc.getElementsByTagNameNS(TEI_NS, 'correspDesc');
    const citations = new Map([...doc.getElementsByTagNameNS(TEI_NS, 'sourceDesc')]
        .flatMap(source => [...source.getElementsByTagNameNS(TEI_NS, 'bibl')])
        .filter(bibl => xmlId(bibl))
        .map(bibl => [xmlId(bibl), citationText(bibl)]));
    for (let index = 0; index < letters.length; index++) {
        const desc = descriptions[index];
        const key = desc.getAttribute('key') || xmlId(desc);
        const cited = desc.getAttribute('source')?.replace(/^#/, '');
        const textUrl = safeUrl(noteRefs(directChildren(desc, 'note'))
            .find(ref => ref.getAttribute('type')?.includes('isAvailableAsTEIfile'))?.getAttribute('target'));
        if (textUrl) letters[index].textUrl = textUrl;
        // A bundle PID in the TEI header says nothing about an individual record.
        const record = enclosingRecord(desc);
        if (record?.localName === 'biblFull') {
            const pids = ['fileDesc', 'sourceDesc', 'msDesc', 'msIdentifier', 'altIdentifier', 'idno']
                .reduce((nodes, tag) => nodes.flatMap(node => directChildren(node, tag)), [record])
                .filter(node => node.getAttribute('type') === 'PID')
                .map(node => cleanText(node.textContent)).filter(Boolean);
            if (pids.length) letters[index].objectPids = pids;
        }
        if (key) letters[index].sourceKey = key;
        if (cited && citations.has(cited)) letters[index].sourceCitation = citations.get(cited);
    }
}

function recordSummary(letter) {
    return {
        id: letter.id,
        sender: letter.sender?.name || null,
        recipients: letterRecipients(letter).map(r => r.name),
        place: letter.place_sent?.name || null,
        ...(letter.places_received && { places_received: letter.places_received }),
        ...(letter.receivedDates && { receivedDates: letter.receivedDates }),
        date: letter.date || letter.dateText || null
    };
}

/**
 * An edition may describe the same letter in several records, for instance once in the file of
 * each correspondent. Records that share a shelfmark and a date become one letter; records without
 * a date join them where all dated records of the shelfmark agree. Where the dates disagree (a
 * shelfmark can stand for a bundle of letters, or one record has a slip of the century), each
 * date makes its own letter, records without a date stay apart because nothing says which letter
 * they describe, and every letter of the shelfmark names the others in `sharedSignature`.
 * A merged letter keeps every record in `records`, and `recordsDiffer` says that they disagree on
 * sender, recipients or place. Nothing is decided between them: the first record with a date
 * leads, and the others only fill what it lacks.
 * @param {Array} letters
 * @returns {Array}
 */
function mergeRecords(letters) {
    const groups = new Map();
    for (const letter of letters) {
        if (!letter.signature) continue;
        if (!groups.has(letter.signature)) groups.set(letter.signature, []);
        groups.get(letter.signature).push(letter);
    }
    // Each record maps to the letter that replaces it, or to null where it joined another
    const replacement = new Map();
    for (const group of groups.values()) {
        if (group.length < 2) continue;
        const dates = [...new Set(group.map(l => l.date).filter(Boolean))];
        const parts = dates.length > 1
            ? [...dates.map(date => group.filter(l => l.date === date)), ...group.filter(l => !l.date).map(l => [l])]
            : [group];
        const results = parts.map(part => (part.length > 1 ? mergePart(part) : { ...part[0] }));
        if (parts.length > 1) {
            for (const letter of results) {
                letter.sharedSignature = results.filter(other => other !== letter)
                    .map(other => ({ id: other.id, date: other.date || other.dateText || null }));
            }
        }
        parts.forEach((part, i) => part.forEach((record, j) => replacement.set(record, j === 0 ? results[i] : null)));
    }
    return letters.flatMap(l => (replacement.has(l) ? (replacement.get(l) ? [replacement.get(l)] : []) : [l]));
}

// Fields one record fills from another where the leading record lacks them. The inferred mark
// travels inside place_sent, so a place shows as inferred exactly when the record it came from
// marks it; placeAlternatives belong to that place and come with it
const FILLED_FIELDS = ['placeText', 'postmark', 'address', 'url', 'language', 'dateSupplied'];

// One letter from records that share a shelfmark and do not contradict each other's date
function mergePart(group) {
    const lead = group.find(l => l.date) || group[0];
    const distinct = pick => new Set(group.map(pick).filter(Boolean)).size > 1;
    const letter = { ...lead, records: group.map(recordSummary) };
    const received = new Map(group.flatMap(l => l.places_received || []).map(p => [JSON.stringify(p), p]));
    if (received.size) letter.places_received = [...received.values()];
    const receipts = group.flatMap(l => (l.receivedDates || []).map(d => ({ ...d, record: l.id })));
    if (receipts.length) letter.receivedDates = receipts;
    for (const other of group) {
        if (other === lead) continue;
        for (const field of FILLED_FIELDS) {
            if (!letter[field] && other[field]) {
                letter[field] = other[field];
                if (field === 'address' && other.addresses) letter.addresses = other.addresses;
            }
        }
        if (!letter.place_sent && other.place_sent) {
            letter.place_sent = other.place_sent;
            if (other.placeAlternatives) letter.placeAlternatives = other.placeAlternatives;
        }
        // The date in words comes with its own mark; a dated lead keeps the mark of its date
        if (!letter.date && !letter.dateText && other.dateText) {
            letter.dateText = other.dateText;
            letter.dateCertainty = other.dateCertainty;
            if (other.dateInferred) letter.dateInferred = true;
            else delete letter.dateInferred;
        }
        // Recipients are filled only where the leading record names none at all; a record
        // with one recipient has no `recipients` and must not take another record's list
        if (!letter.recipient && other.recipient) {
            letter.recipient = other.recipient;
            if (other.recipients) letter.recipients = other.recipients;
        }
    }
    // Compared by what a reader sees: one record with and one without authority id for the
    // same name do not disagree
    if (distinct(l => l.sender?.name) ||
        distinct(l => letterRecipients(l).map(r => r.name).sort().join('|')) ||
        distinct(l => l.place_sent?.name) || distinct(l => l.places_received?.map(p => p.name).sort().join('|'))) {
        letter.recordsDiffer = true;
    }
    return letter;
}

/**
 * Letters of different files that agree on identified sender, identified recipients and day may
 * be one message described by two holdings, for instance by the edition of the sender and by the
 * archive of the recipient. The agreement proves nothing: inside one file it also stands for two
 * letters of one day or for a letter and its enclosure. So only letters of different files are
 * paired, nothing is merged, and each letter names the others in `parallels`.
 * @param {Array} letters - letters with `file`
 */
function markParallels(letters) {
    const personId = person => person?.id ? `${person.authority}:${person.id}` : null;
    const groups = new Map();
    for (const letter of letters) {
        const ids = [personId(letter.sender), ...letterRecipients(letter).map(personId).sort()];
        if (!letter.file || letter.datePrecision !== 'day' || ids.length < 2 || ids.includes(null)) continue;
        const key = [letter.date, ...ids].join('|');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(letter);
    }
    for (const group of groups.values()) {
        if (new Set(group.map(l => l.file)).size < 2) continue;
        for (const letter of group) {
            letter.parallels = group.filter(other => other.file !== letter.file).map(other => ({ id: other.id, file: other.file }));
        }
    }
}

/**
 * Years far from all others are slips of the source, such as a two-digit year expanded into the
 * wrong century. Where a gap of GAP_YEARS or more separates a tail of less than a twentieth of
 * the dated letters from the rest, the tail is flagged `dateImplausible` and loses its `year`, so
 * it stands with the undated letters instead of stretching every time axis. The date itself is
 * shown as the source gives it; the tool corrects nothing (project.md, scope).
 * @param {Array} letters
 * @returns {Array} the same letters, flagged in place
 */
function flagImplausibleYears(letters) {
    const GAP_YEARS = 40;
    // A span states its own width and is no slip; year bars already leave it out (decision E5)
    const dated = letters.filter(l => Number.isInteger(l.year) && l.datePrecision !== 'range');
    const years = [...new Set(dated.map(l => l.year))].sort((a, b) => a - b);
    let cut = null;
    for (let i = 1; i < years.length; i++) {
        if (years[i] - years[i - 1] >= GAP_YEARS && (!cut || years[i] - years[i - 1] > cut.gap)) {
            cut = { gap: years[i] - years[i - 1], below: years[i - 1], above: years[i] };
        }
    }
    if (!cut) return letters;
    const upper = dated.filter(l => l.year >= cut.above);
    const lower = dated.filter(l => l.year <= cut.below);
    const tail = upper.length <= lower.length ? upper : lower;
    if (tail.length * 20 >= dated.length) return letters;
    for (const letter of tail) {
        letter.dateImplausible = true;
        letter.year = null;
    }
    return letters;
}

/**
 * Load a source for either workspace and retain its references. The raw parser remains available
 * to corpus tools that deliberately inspect every correspDesc, even empty entries.
 */
export async function importCMIF(source, onProgress = null, { merge = true, signal } = {}) {
    if (source instanceof File && !/\.xml$/i.test(source.name) && !source.type.includes('xml')) {
        throw failure('notXml', `„${source.name}“ ist keine XML-Datei. CMIF-Dateien enden auf .xml.`);
    }
    const data = await parseCMIF(source, onProgress, { merge, sourceReferences: true, signal });
    signal?.throwIfAborted();
    const letters = data.letters.filter(letter => letter.url || letter.sourceKey || letter.signature ||
        letter.date || letter.dateText || letter.place_sent?.name || letter.places_received?.length ||
        letter.receivedDates?.length || letter.furtherActions?.length ||
        letter.sender?.name || letter.recipient?.name);
    if (!letters.length) throw failure('noLetters', 'Die Quelle enthält keine nutzbaren Briefe.');
    if (source instanceof File) letters.forEach(letter => { letter.file = source.name; });
    const skipped = data.letters.length - letters.length;
    if (skipped) {
        data.letters = letters;
        data.indices = buildIndices(letters);
        data.meta.total_letters = letters.length;
        data.meta.skippedRecords = skipped;
    }
    return data;
}

export function datasetImportNotices(data) {
    const { meta = {}, letters = [] } = data;
    const num = value => value.toLocaleString('de-DE');
    const notices = [];
    if (meta.incomplete || meta.truncated) {
        const coverage = num(letters.length) + (meta.total_hits ? ' von ' + num(meta.total_hits) : '');
        const reason = meta.incomplete
            ? 'Eine Folgeseite war nicht erreichbar. Der Bestand ist unvollständig.'
            : 'Das Ladelimit ist erreicht. Grenzen Sie den Zeitraum für eine vollständigere Abfrage ein.';
        notices.push(coverage + ' Briefe geladen. ' + reason);
    }
    for (const { name, reason } of meta.files?.skipped || []) {
        notices.push('Datei „' + name + '“ übersprungen. ' + reason);
    }
    if (meta.skippedRecords) notices.push(num(meta.skippedRecords) + ' leere Einträge übersprungen.');
    return notices;
}

/**
 * Parse several files as one dataset, for editions that publish one TEI file per correspondence.
 * A file without letters or without valid XML is skipped and named in meta.files, the others
 * load. Letter ids are made unique across files.
 * @param {File[]|string[]} sources - Files or XML strings
 * @param {Function} [onProgress] - Called with (done, total)
 * @param {string[]} [names] - Names of the sources, where they are no File objects
 * @param {{merge?: boolean, signal?: AbortSignal, forImport?: boolean, skippedFiles?: object[]}} [options]
 * @returns {Promise<Object>} Parsed data with letters, indices and meta
 */
export async function parseCMIFFiles(sources, onProgress = null, names = null, options = {}) {
    const { merge = true, signal, forImport = false, skippedFiles = [] } = options;
    const parts = [];
    const skipped = [...skippedFiles];
    const origins = [];
    const total = sources.length + skippedFiles.length;
    const parse = forImport ? importCMIF : parseCMIF;
    for (let i = 0; i < sources.length; i++) {
        const name = names?.[i] || sources[i].name || `Datei ${i + 1}`;
        // Manifest bodies are documents. A body that resembles a URL must never be fetched.
        const original = sources[i];
        const source = typeof original === 'string' ? new File([original], name, { type: 'application/xml' }) : original;
        try {
            // Records are merged once, across all files
            const part = await parse(source, null, { merge: false, signal });
            // Imported records name their file, including the lone entry of a manifest.
            if (forImport || sources.length > 1) part.letters.forEach(letter => { letter.file = name; });
            parts.push(part);
            if (forImport) {
                const { title, sourceReference, cmifUrl, publishers, licence } = part.meta;
                origins.push({ file: name, title, sourceReference, cmifUrl, publishers, licence });
            }
        } catch (error) {
            signal?.throwIfAborted();
            skipped.push({ name, reason: error.message });
        }
        onProgress?.(i + 1, sources.length);
    }
    signal?.throwIfAborted();
    if (parts.length === 0) {
        const first = skipped[0];
        throw new Error((`Keine der ${total} Dateien enthält Briefe. ` + (first ? first.name + ': ' + first.reason : '')).trim());
    }
    return mergeDatasets(parts, { total, skipped, origins }, merge);
}

// A value all parts share, else null
function sharedValue(values) {
    const distinct = new Set(values.map(v => JSON.stringify(v ?? null)));
    return distinct.size === 1 ? values[0] ?? null : null;
}

// The value most parts carry; series titles vary by typos across the files of one edition
function mostCommon(values) {
    const counts = new Map();
    values.filter(Boolean).forEach(v => counts.set(v, (counts.get(v) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

/**
 * Join parsed datasets into one. The header of the joined dataset states only what all files
 * share; the title falls back to the series title, then to the number of files.
 */
function mergeDatasets(parts, files, merge) {
    const seen = new Map();
    let letters = [];
    for (const part of parts) {
        for (const letter of part.letters) {
            // Fallback ids (letter-1) repeat in every file; a suffix keeps each letter addressable
            const count = (seen.get(letter.id) || 0) + 1;
            seen.set(letter.id, count);
            letters.push(count === 1 ? letter : { ...letter, id: `${letter.id}~${count}` });
        }
    }

    const recordCount = letters.reduce((sum, l) => sum + (l.records?.length || 1), 0);
    if (merge) letters = mergeRecords(letters);
    markParallels(letters);
    // The files were flagged one by one; the joined dataset is judged as a whole
    for (const letter of letters) {
        if (!letter.dateImplausible) continue;
        delete letter.dateImplausible;
        letter.year = parseInt(letter.date.substring(0, 4), 10);
    }
    flagImplausibleYears(letters);

    const metas = parts.map(p => p.meta);
    const first = metas[0];
    const skippedRecords = metas.reduce((count, meta) => count + (meta.skippedRecords || 0), 0);
    const years = letters.map(l => l.year).filter(y => y !== null);
    const publishers = [...new Map(metas.flatMap(m => m.publishers).map(p => [p.name, p])).values()];
    const editors = [...new Map(metas.flatMap(m => m.editors).map(e => [e.name, e])).values()];
    const title = parts.length === 1
        ? first.title
        : sharedValue(metas.map(m => m.title)) || mostCommon(metas.map(m => m.seriesTitle)) || `${parts.length} Dateien`;

    return {
        letters,
        indices: buildIndices(letters),
        meta: {
            ...first,
            title,
            editors,
            publishers,
            publicationDate: sharedValue(metas.map(m => m.publicationDate)),
            licence: sharedValue(metas.map(m => m.licence)),
            cmifUrl: parts.length === 1 ? first.cmifUrl : null,
            sourceReference: sharedValue(metas.map(m => m.sourceReference)),
            sourceUrl: sharedValue(metas.map(m => m.sourceUrl)),
            total_letters: letters.length,
            unique_senders: new Set(letters.map(l => l.sender?.name).filter(Boolean)).size,
            unique_recipients: new Set(letters.map(l => l.recipient?.name).filter(Boolean)).size,
            unique_places: new Set(letters.map(l => l.place_sent?.geonames_id).filter(Boolean)).size,
            date_range: { min: years.length ? Math.min(...years) : null, max: years.length ? Math.max(...years) : null },
            uncertainty: calculateUncertaintyStats(letters),
            files: {
                total: files.total, loaded: parts.length, skipped: files.skipped, records: recordCount,
                ...(files.origins.length && { origins: files.origins })
            },
            ...(skippedRecords && { skippedRecords })
        }
    };
}

/**
 * Extract all letters (correspDesc elements) from the document
 */
function extractLetters(doc) {
    const correspDescs = doc.getElementsByTagNameNS(TEI_NS, 'correspDesc');
    if (correspDescs.length === 0) {
        const root = doc.documentElement;
        throw failure(root.namespaceURI === TEI_NS ? 'noLetters' : 'notCmif', root.namespaceURI === TEI_NS
            ? 'Die Datei ist TEI, beschreibt aber keine Briefe: Es fehlt das Element correspDesc.'
            : `Die Datei ist XML, aber kein CMIF: Gebraucht wird das Wurzelelement TEI im TEI-Namensraum, gefunden wurde ${root.nodeName}${root.namespaceURI ? '' : ' ohne Namensraum'}.`);
    }
    const letters = [];

    for (let i = 0; i < correspDescs.length; i++) {
        const letter = extractLetter(correspDescs[i], i);
        if (letter) {
            letters.push(letter);
        }
    }

    return letters;
}

/**
 * Extract a single letter from a correspDesc element
 */
function extractLetter(desc, index) {
    // TEI that describes each letter in its own record (biblFull, bibl, msDesc) carries the id on
    // that record instead of on correspDesc. The position is the last fallback, so ids stay
    // stable across reloads and URL state
    const record = enclosingRecord(desc);
    const id = desc.getAttribute('ref') || desc.getAttribute('key') || xmlId(desc) || xmlId(record) || `letter-${index + 1}`;
    const url = safeUrl(desc.getAttribute('ref')) || null;

    // A source may give each sender an action of its own and the date or place in only one of them
    const sentActions = getCorrespActions(desc, 'sent');

    const receivedActions = getCorrespActions(desc, 'received');
    // Like receivedDates, count actions from one within this description.
    const recipients = receivedActions.flatMap((action, index) => {
        const people = extractPersons(action);
        if (receivedActions.length > 1) {
            for (const person of people) person.receivedAction = index + 1;
        }
        return people;
    });
    const receivedDates = receivedActions.flatMap((action, index) =>
        directChildren(action, 'date').map(el => ({ action: index + 1, ...sourceElement(el) })));
    const receivedPlaces = receivedActions.flatMap(action => directChildren(action, 'placeName'))
        .filter(el => !isPostmark(el))
        .map(el => ({ ...readPlaceName(el), ...(el.getAttribute('ref') && { ref: el.getAttribute('ref') }),
            ...(el.getAttribute('type') && { type: el.getAttribute('type') }) }))
        .filter(place => place.name || place.ref);
    const recipient = recipients[0] || null;
    const { sender, senders } = extractSenders(sentActions, recipients);
    const { place: placeSent, postmark, placeText, alternatives } = extractPlace(sentActions);
    const dateInfo = extractDate(sentActions);
    const addresses = extractAddresses(desc);
    const signature = extractSignature(record);

    // The notes of the letter itself; a note inside a correspAction belongs to that action
    const notes = directChildren(desc, 'note');
    const language = extractLanguage(notes) || extractTextLanguage(record);
    const mentions = extractMentions(notes);
    const furtherActions = extractFurtherActions(desc);

    return {
        id: cleanId(id),
        url,
        date: dateInfo.date,
        dateTo: dateInfo.dateTo,
        year: dateInfo.year,
        datePrecision: dateInfo.precision,
        dateCertainty: dateInfo.certainty,
        // Optional fields exist only where the source carries them, so plain CMIF letters keep
        // their shape
        ...(dateInfo.inferred && { dateInferred: true }),
        ...(dateInfo.text && { dateText: dateInfo.text }),
        ...(dateInfo.wording && { dateWording: dateInfo.wording }),
        ...(dateInfo.elements && { dateElements: dateInfo.elements }),
        ...(dateInfo.bound && { dateBound: dateInfo.bound }),
        ...(dateInfo.supplied && { dateSupplied: dateInfo.supplied }),
        sender,
        ...(senders.length > 1 && { senders }),
        recipient,
        ...(recipients.length > 1 && { recipients }),
        place_sent: placeSent,
        ...(receivedPlaces.length && { places_received: receivedPlaces }),
        ...(receivedDates.length && { receivedDates }),
        ...(alternatives?.length && { placeAlternatives: alternatives }),
        ...(placeText && { placeText }),
        ...(postmark && { postmark }),
        // The first address as before; a letter with several keeps all of them in `addresses`
        ...(addresses.length && { address: addresses[0] }),
        ...(addresses.length > 1 && { addresses }),
        ...(signature && { signature }),
        ...(furtherActions.length && { furtherActions }),
        language,
        mentions
    };
}

/**
 * Actions of a letter besides sending and receiving, such as type="forwarded". They are kept as
 * the source states them, with their persons and with a place or date only where the action
 * carries its own. Only an independent sending or receiving role makes a correspondent.
 * @returns {Array<{type: string, persons: Array, place?: string, date?: string, placeElements?: Array, dateElements?: Array}>}
 */
function extractFurtherActions(desc) {
    return [...desc.getElementsByTagNameNS(TEI_NS, 'correspAction')]
        .filter(action => !['sent', 'received'].includes(action.getAttribute('type')))
        .map(action => {
            const place = extractPlace(action).place?.name;
            const places = directChildren(action, 'placeName');
            const date = extractDate(action, { preserveSingle: true });
            return {
                type: (action.getAttribute('type') || '').trim() || 'unbenannt',
                persons: extractPersons(action),
                ...(places.length && { placeElements: places.map(sourceElement) }),
                ...(date.elements && { dateElements: date.elements }),
                ...(place && { place }),
                ...((date.date || date.text) && { date: date.date || date.text })
            };
        });
}

// Preserve qualifiers such as evidence="conjecture" beside a normalized value.
function sourceElement(el) {
    return {
        text: cleanText(el.textContent),
        attributes: Object.fromEntries([...el.attributes].map(attr => [attr.name, attr.value]))
    };
}

const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const RECORD_ELEMENTS = new Set(['biblFull', 'bibl', 'biblStruct', 'msDesc']);

function xmlId(el) {
    return el?.getAttributeNS(XML_NS, 'id') || null;
}

// Nearest ancestor that describes this one letter, or null in a plain CMIF list
function enclosingRecord(desc) {
    for (let el = desc.parentElement; el; el = el.parentElement) {
        if (el.namespaceURI === TEI_NS && RECORD_ELEMENTS.has(el.localName)) return el;
    }
    return null;
}

// Shelfmark of the letter from its own record (idno type="signature" or "shelfmark")
function extractSignature(record) {
    if (!record) return null;
    for (const idno of record.getElementsByTagNameNS(TEI_NS, 'idno')) {
        const type = (idno.getAttribute('type') || '').toLowerCase();
        if (type === 'signature' || type === 'shelfmark') return cleanText(idno.textContent) || null;
    }
    return null;
}

function cleanText(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
}

// Editions write a <ref> straight after the citation ("November 2022<ref>https://…</ref>"),
// so plain textContent glues date and URL together. Each ref keeps its text, set off by spaces.
function citationText(bibl) {
    const copy = bibl.cloneNode(true);
    for (const ref of [...copy.getElementsByTagNameNS(TEI_NS, 'ref')]) ref.replaceWith(' ' + ref.textContent + ' ');
    return cleanText(copy.textContent);
}

// Takes one element or, for the actions of one type, several in document order
function directChildren(parents, localName) {
    return [parents ?? []].flat().flatMap(parent => [...parent.children])
        .filter(el => el.namespaceURI === TEI_NS && el.localName === localName);
}

/**
 * Whether the source marks a value as supplied by the editors rather than read from the letter:
 * TEI @evidence, a @type or @ana token such as supplied, deduced, inferred or conjecture, or the
 * editorial convention of square brackets around the whole value. Such a value is shown as
 * inferred and never as secured (uncertainty-specification.md). An unmarked value is taken as the
 * edition gives it, with the precision of its attribute; the tool adds no doubt of its own.
 */
function isInferred(el) {
    if (el.hasAttribute('evidence')) return true;
    const tokens = `${el.getAttribute('type') || ''} ${el.getAttribute('ana') || ''}`.toLowerCase();
    if (/\b(supplied|deduced|inferred|conjectur\w*|erschlossen)\b/.test(tokens)) return true;
    return /^\[[^\]]+\]$/.test(cleanText(el.textContent));
}

/**
 * Postal addresses written on the letter (every address inside correspDesc), each as one text.
 * The parts of an address (addrLine, street, postCode, settlement and others) are joined with a
 * comma; an address without parts is its text. An address is never the sending place or date.
 * @returns {string[]}
 */
function extractAddresses(desc) {
    return [...desc.getElementsByTagNameNS(TEI_NS, 'address')].map(address => {
        const parts = [...address.children].map(el => cleanText(el.textContent)).filter(Boolean);
        return parts.length ? parts.join(', ') : cleanText(address.textContent);
    }).filter(Boolean);
}

/**
 * Get correspAction element by type
 */
function getCorrespActions(desc, type) {
    return [...desc.getElementsByTagNameNS(TEI_NS, 'correspAction')].filter(action => action.getAttribute('type') === type);
}

/**
 * Determine person precision level
 * Levels: identified (has authority), named (name only), partial ([NN] in name), unknown
 */
function getPersonPrecision(name, authority) {
    if (!name) return 'unknown';

    const trimmedName = name.trim();

    // Check if completely unknown
    if (isUnnamedPerson({ name })) {
        return 'unknown';
    }

    // Check if partially known (contains [NN] or similar)
    if (/\[NN\]|\[N\.N\.\]|\[\?\]/.test(trimmedName)) {
        return 'partial';
    }

    // Has authority reference = identified
    if (authority) {
        return 'identified';
    }

    // Has name but no authority = named
    return 'named';
}

// "Surname, Forename" for names split into child elements, else the text with collapsed whitespace
function personName(el) {
    const surname = cleanText(directChildren(el, 'surname')[0]?.textContent);
    const forename = cleanText(directChildren(el, 'forename')[0]?.textContent);
    if (surname && forename) return `${surname}, ${forename}`;
    return cleanText(el.textContent);
}

function personFromElement(el) {
    const ref = (el.getAttribute('ref') || '').trim();
    const name = personName(el);
    // A reference inside the edition (#id), to a system parseAuthorityRef() does not know (such as
    // Wikidata) or to an authority without a number (a bare https://viaf.org/viaf/) is no
    // authority record: the person stays "named", and the reference is kept so the source value
    // is not lost (data.md, Normdaten und Anschlüsse)
    const parsed = parseAuthorityRef(ref);
    const authority = parsed && parsed.type !== 'unknown' ? parsed : null;
    // @corresp links a person to the register of the edition, with or without an authority record
    const local = (el.getAttribute('corresp') || '').trim() || (ref && !authority ? ref : '');
    const cert = el.getAttribute('cert');
    const evidence = {
        ...(ref && { rawRef: ref }),
        ...(local && { localRef: local }),
        ...(cert && { cert })
    };
    if (el.localName === 'orgName') {
        return {
            name,
            id: authority?.id || null,
            authority: authority?.type || null,
            isOrganization: true,
            precision: authority ? 'identified' : 'named',
            ...evidence
        };
    }
    return {
        name,
        id: authority?.id || null,
        authority: authority?.type || null,
        precision: getPersonPrecision(name, authority),
        ...evidence
    };
}

/**
 * All persons and organisations of a correspAction in document order
 * Precision levels: identified, named, partial, unknown
 */
function extractPersons(action) {
    if (!action) return [];
    return [...action.children]
        .filter(el => el.namespaceURI === TEI_NS && (el.localName === 'persName' || el.localName === 'orgName'))
        .map(personFromElement);
}

/**
 * The sender of a letter and everyone the source names as sending it. A record may name a person
 * and an organisation together. Someone who is also the recipient of the same record did not
 * write to themselves while another sender stands beside them, so the others come first; among
 * those a person stands before an organisation.
 * @returns {{sender: Object|null, senders: Array}}
 */
function extractSenders(actions, recipients) {
    const all = actions.flatMap(extractPersons);
    const key = p => p.id || p.name;
    const received = new Set(recipients.map(key));
    const others = all.filter(p => !received.has(key(p)));
    const pool = others.length ? others : all;
    return { sender: pool.find(p => !p.isOrganization) || pool[0] || null, senders: all };
}

/**
 * Determine place precision level
 * Levels: exact (has GeoNames), region (name only, no GeoNames), unknown
 */
function getPlacePrecision(name, geonamesId) {
    if (!name) return 'unknown';

    const trimmedName = name.trim();

    // Check if unknown
    if (isUnknownPlaceName(trimmedName)) {
        return 'unknown';
    }

    // Has GeoNames reference = can be geolocated (exact after coordinate enrichment)
    if (geonamesId) {
        return 'exact';
    }

    // Has name but no GeoNames = region (cannot be precisely located)
    return 'region';
}

const isPostmark = el => /^post(mark|alstamp|stempel)$/i.test(el.getAttribute('type') || '');

function placeNameOf(el) {
    return cleanText(el.textContent).replace(/^\[([^\]]+)\]$/, '$1');
}

function readPlaceName(el) {
    const name = placeNameOf(el);
    const geonames = parseGeoNamesRef(el.getAttribute('ref'));
    return {
        name,
        geonames_id: geonames?.id || null,
        precision: getPlacePrecision(name, geonames?.id),
        ...(el.getAttribute('evidence') && { evidence: el.getAttribute('evidence') }),
        ...(el.getAttribute('cert') && { cert: el.getAttribute('cert') }),
        ...(isInferred(el) && { inferred: true })
    };
}

/**
 * Sending place and postmark of a correspAction. A placeName of type postmark is the stamp, not
 * the place of writing, and one of type original repeats the wording of the letter; the sending
 * place is the first untyped placeName, else the first that is no postmark. Further places of
 * sending with another name are kept as `alternatives`, so a source that names two is not cut
 * to one. Only the action's own children count: a placeName inside an address is part of the
 * address.
 * Precision levels: exact, region, unknown
 * @returns {{place: Object|null, postmark: string|null, placeText?: string|null, alternatives?: Array}}
 */
function extractPlace(action) {
    if (!action) return { place: null, postmark: null };

    const placeNames = directChildren(action, 'placeName');
    const stamps = [
        ...placeNames.filter(isPostmark),
        ...directChildren(action, 'note').filter(isPostmark)
    ].map(el => cleanText(el.textContent)).filter(Boolean);
    const postmark = [...new Set(stamps)].join(', ') || null;

    const candidates = placeNames.filter(el => !isPostmark(el));
    const isOriginal = el => /^original$/i.test(el.getAttribute('type') || '');
    const placeName = candidates.find(el => !el.getAttribute('type')) || candidates.find(el => !isOriginal(el));
    if (!placeName) {
        // Only the wording stands in the source, often a full address: it is kept as text and
        // makes no place of its own beside "London" or "Salzburg"
        const wording = candidates.find(isOriginal);
        return { place: null, postmark, placeText: wording ? cleanText(wording.textContent) || null : null };
    }

    // Brackets are the marker, not part of the name, so "[Wien]" and "Wien" are one place
    const place = readPlaceName(placeName);

    // A repeat of the chosen name, as in a second language, is no alternative
    const alternatives = [];
    for (const el of candidates) {
        const other = placeNameOf(el);
        if (el === placeName || isOriginal(el) || !other || other === place.name || alternatives.some(a => a.name === other)) continue;
        alternatives.push({
            name: other,
            geonames_id: parseGeoNamesRef(el.getAttribute('ref'))?.id || null,
            ...(el.getAttribute('cert') && { cert: el.getAttribute('cert') }),
            ...(isInferred(el) && { inferred: true })
        });
    }

    return {
        place: { ...place, lat: null, lon: null },
        postmark,
        alternatives
    };
}

/**
 * Extract date information from correspAction with precision detection
 * Precision levels: day, month, year, range, unknown
 * Certainty: the explicit @cert value, or null if the source gives none
 * A source may repeat the date per language; the first element with a machine-readable value
 * counts. A date given only as text keeps that text, so the letter is not shown as undated.
 * A sibling date element that the source marks as supplied keeps its wording as `supplied`.
 * The value read stays as the edition gives it: whether it is itself an editorial fill-in is for
 * the edition to say, so it is neither marked inferred nor coarsened. Only the action's own
 * children count: a date inside an address belongs to the address.
 */
function extractDate(action, { preserveSingle = false } = {}) {
    const dateEls = directChildren(action, 'date');
    const DATE_ATTRS = ['when', 'from', 'to', 'notBefore', 'notAfter'];
    const hasValue = el => DATE_ATTRS.some(a => el.getAttribute(a));
    const dateEl = dateEls.find(hasValue) || dateEls[0];
    if (!dateEl) return classifyDate({});

    // A time of day adds nothing to the day the tool shows; 1900-06-15T10:00 is that day
    const value = name => (dateEl.getAttribute(name) || '').replace(/^(\d{4}-\d{2}-\d{2})T.*$/, '$1') || null;
    const info = classifyDate({
        when: value('when'),
        from: value('from'),
        to: value('to'),
        notBefore: value('notBefore'),
        notAfter: value('notAfter'),
        cert: dateEl.getAttribute('cert')
    });
    const content = cleanText(dateEl.textContent);
    const text = !content || isNoDate(content) ? info.text || null : content;
    const supplied = dateEls.find(el => el !== dateEl && !hasValue(el) && isInferred(el)
        && !isNoDate(cleanText(el.textContent)) && cleanText(el.textContent) !== content);
    return {
        ...info,
        // A second wording can differ even when the bounds agree. Preserve the order
        // without assigning a second year or interpreting the edition's notation.
        elements: preserveSingle || dateEls.length > 1 ? dateEls.map(el => ({
            selected: el === dateEl,
            ...sourceElement(el)
        })) : null,
        // A placeholder for no date shows nothing, so nothing is shown as inferred
        inferred: (info.date || text) ? isInferred(dateEl) : false,
        text: !info.date && text ? text : null,
        // The wording behind a machine-readable date, shown where that date is implausible
        wording: info.date && text ? text : null,
        supplied: supplied ? cleanText(supplied.textContent) : null
    };
}

/**
 * Whether the text of a date element says that there is no date ("ohne Datum", "o. D.", "s.d.",
 * "[Date Unknown]"). Such a text is no date in words, also in square brackets.
 * @param {string} text
 * @returns {boolean}
 */
export function isNoDate(text) {
    const inner = cleanText(text).replace(/^\[(.*)\]$/, '$1').trim();
    return /^(ohne Datum|undatiert|unbekannt|Datum unbekannt|o\. ?D\.?|n\. ?d\.?|s\. ?d\.?|sine dato|no date|undated|unknown|date unknown)$/i.test(inner);
}

// ISO 639-2 codes of record descriptions, mapped to the codes of the label table
const LANGUAGE_CODES_639_2 = {
    ger: 'de', deu: 'de', eng: 'en', fre: 'fr', fra: 'fr', ita: 'it', spa: 'es', por: 'pt',
    lat: 'la', hun: 'hu', dut: 'nl', nld: 'nl', cze: 'cs', ces: 'cs', pol: 'pl', rus: 'ru',
    swe: 'sv', dan: 'da', nor: 'no', yid: 'yi', heb: 'he'
};

/**
 * Language of a letter described as a record: the first language of msContents/textLang
 */
function extractTextLanguage(record) {
    const textLang = record?.getElementsByTagNameNS(TEI_NS, 'textLang')[0];
    if (!textLang) return null;
    const lang = textLang.getElementsByTagNameNS(TEI_NS, 'lang')[0];
    const raw = (lang?.getAttributeNS(XML_NS, 'lang') || lang?.getAttribute('xml:lang') || textLang.getAttribute('mainLang') || '').toLowerCase();
    if (!raw) return null;
    const code = LANGUAGE_CODES_639_2[raw] || raw;
    // The table names the languages it knows; for any other code the name of the source stands
    // with the code, because a source can pair a code with the name of another language
    const named = cleanText(lang?.textContent || '');
    return { code, label: LANGUAGE_LABELS[code] || (named ? `${named} (${raw})` : code) };
}

// The ref elements of the letter's notes, in document order
function noteRefs(notes) {
    return notes.flatMap(note => [...note.getElementsByTagNameNS(TEI_NS, 'ref')]);
}

/**
 * Language of the letter from the first hasLanguage ref of its notes
 * @param {Element[]} notes - notes that are direct children of correspDesc
 */
function extractLanguage(notes) {
    for (const ref of noteRefs(notes)) {
        const type = ref.getAttribute('type') || '';
        if (type.includes('hasLanguage')) {
            const target = ref.getAttribute('target');
            const code = extractLanguageCode(target);
            // The edition's own label (ref text) names codes outside the shared table
            return {
                code,
                label: LANGUAGE_LABELS[code] || ref.textContent.trim() || code
            };
        }
    }
    return null;
}

/**
 * Mentions (subjects, persons, places, orgs, bibls) from the notes of the letter
 * @param {Element[]} notes - notes that are direct children of correspDesc
 */
function extractMentions(notes) {
    const mentions = {
        subjects: [],
        persons: [],
        places: [],
        orgs: [],
        bibls: []
    };

    for (const ref of noteRefs(notes)) {
        const type = ref.getAttribute('type') || '';
        const target = ref.getAttribute('target');
        const label = ref.textContent.trim();

        if (type.includes('mentionsSubject')) {
            mentions.subjects.push({
                uri: target,
                label,
                category: categorizeSubject(target)
            });
        } else if (type.includes('mentionsPerson')) {
            const authority = parseAuthorityRef(target);
            mentions.persons.push({
                name: label,
                ...(target?.trim() && { rawRef: target.trim() }),
                ...(ref.getAttribute('cert') && { cert: ref.getAttribute('cert') }),
                id: authority?.id || null,
                authority: authority?.type || null
            });
        } else if (type.includes('mentionsPlace')) {
            const geonames = parseGeoNamesRef(target);
            mentions.places.push({
                name: label,
                geonames_id: geonames?.id || null
            });
        } else if (type.includes('mentionsOrg')) {
            const authority = parseAuthorityRef(target);
            mentions.orgs.push({
                name: label,
                id: authority?.id || null,
                authority: authority?.type || null
            });
        } else if (type.includes('mentionsBibl')) {
            mentions.bibls.push({
                title: label,
                uri: target
            });
        }
    }

    return mentions;
}

/**
 * Extract language code from target
 */
function extractLanguageCode(target) {
    if (!target) return null;

    // Direct code (de, fr, en, etc.)
    if (/^[a-z]{2,3}$/.test(target)) {
        return target;
    }

    // Lexvo URL
    const lexvoMatch = target.match(/lexvo\.org\/id\/iso639-3\/([a-z]{3})/);
    if (lexvoMatch) return lexvoMatch[1];

    // BCP 47 named as a web address, as in the Gauss and Bessel edition; region and script are dropped
    const bcpMatch = target.match(/\/bcp47\/([a-z]{2,3})(?:-|$)/i);
    if (bcpMatch) return bcpMatch[1].toLowerCase();

    // HSA Language URL
    const hsaMatch = target.match(/hsa\.languages#L\.(\d+)/);
    if (hsaMatch) return `hsa-lang-${hsaMatch[1]}`;

    return target;
}

/**
 * Categorize subject by URI pattern
 */
function categorizeSubject(uri) {
    if (!uri) return 'unknown';

    if (uri.includes('lexvo.org')) return 'lexvo';
    if (uri.includes('hsa.subjects')) return 'hsa_subject';
    if (uri.includes('hsa.languages')) return 'hsa_language';

    return 'other';
}

/**
 * Calculate uncertainty statistics from letters
 */
function calculateUncertaintyStats(letters) {
    const dateStats = {
        day: 0,
        month: 0,
        year: 0,
        range: 0,
        unknown: 0,
        lowCertainty: 0,
        inferred: 0
    };

    const senderStats = {
        identified: 0,
        named: 0,
        partial: 0,
        unknown: 0,
        missing: 0
    };

    const recipientStats = {
        identified: 0,
        named: 0,
        partial: 0,
        unknown: 0,
        missing: 0
    };

    const placeStats = {
        exact: 0,
        region: 0,
        unknown: 0,
        missing: 0,
        inferred: 0
    };

    for (const letter of letters) {
        // Date statistics
        if (letter.datePrecision) {
            dateStats[letter.datePrecision] = (dateStats[letter.datePrecision] || 0) + 1;
        }
        if (letter.dateCertainty === 'low') {
            dateStats.lowCertainty++;
        }
        if (letter.dateInferred) {
            dateStats.inferred++;
        }

        // Sender statistics
        if (letter.sender) {
            senderStats[letter.sender.precision] = (senderStats[letter.sender.precision] || 0) + 1;
        } else {
            senderStats.missing++;
        }

        // Recipient statistics
        if (letter.recipient) {
            recipientStats[letter.recipient.precision] = (recipientStats[letter.recipient.precision] || 0) + 1;
        } else {
            recipientStats.missing++;
        }

        // Place statistics
        if (letter.place_sent) {
            placeStats[letter.place_sent.precision] = (placeStats[letter.place_sent.precision] || 0) + 1;
            if (letter.place_sent.inferred) placeStats.inferred++;
        } else {
            placeStats.missing++;
        }
    }

    return {
        dates: dateStats,
        senders: senderStats,
        recipients: recipientStats,
        places: placeStats
    };
}

/**
 * Extract metadata from document (full teiHeader)
 */
function extractMeta(doc, letters) {
    // titleStmt
    const titleStmt = doc.getElementsByTagNameNS(TEI_NS, 'titleStmt')[0];
    const title = titleStmt?.getElementsByTagNameNS(TEI_NS, 'title')[0]?.textContent.trim() || 'Untitled';
    // Editions with one file per correspondence name the whole in seriesStmt
    const seriesTitle = doc.getElementsByTagNameNS(TEI_NS, 'seriesStmt')[0]
        ?.getElementsByTagNameNS(TEI_NS, 'title')[0]?.textContent.trim() || null;

    // Editor(s) from titleStmt
    const editors = [];
    const editorEls = titleStmt?.getElementsByTagNameNS(TEI_NS, 'editor') || [];
    for (const editorEl of editorEls) {
        const emailEl = editorEl.getElementsByTagNameNS(TEI_NS, 'email')[0];
        const refAttr = editorEl.getAttribute('ref');
        // Get text content without email
        let name = editorEl.textContent.trim();
        if (emailEl) {
            name = name.replace(emailEl.textContent, '').trim();
        }
        editors.push({
            name,
            email: emailEl?.textContent.trim() || null,
            ref: safeUrl(refAttr) || null
        });
    }

    // publicationStmt
    const publicationStmt = doc.getElementsByTagNameNS(TEI_NS, 'publicationStmt')[0];

    // Publisher(s) - can be multiple, each can be text or contain ref
    const publishers = [];
    const publisherEls = publicationStmt?.getElementsByTagNameNS(TEI_NS, 'publisher') || [];
    for (const publisherEl of publisherEls) {
        const refEl = publisherEl.getElementsByTagNameNS(TEI_NS, 'ref')[0];
        if (refEl) {
            publishers.push({
                name: refEl.textContent.trim(),
                url: safeUrl(refEl.getAttribute('target')) || null
            });
        } else {
            publishers.push({
                name: cleanText(publisherEl.textContent),
                url: null
            });
        }
    }

    // Publication date
    const pubDateEl = publicationStmt?.getElementsByTagNameNS(TEI_NS, 'date')[0];
    const publicationDate = pubDateEl?.getAttribute('when') || pubDateEl?.textContent.trim() || null;

    // Licence
    const licenceEl = publicationStmt?.getElementsByTagNameNS(TEI_NS, 'licence')[0];
    const licence = licenceEl ? {
        text: licenceEl.textContent.trim(),
        url: safeUrl(licenceEl.getAttribute('target')) || null
    } : null;

    // CMIF URL (idno with type="url")
    const idnoEls = publicationStmt?.getElementsByTagNameNS(TEI_NS, 'idno') || [];
    let cmifUrl = null;
    for (const idno of idnoEls) {
        if (idno.getAttribute('type') === 'url') {
            cmifUrl = safeUrl(idno.textContent) || null;
            break;
        }
    }

    // A saved correspSearch XML page describes a result window, not a new edition.
    const notes = doc.getElementsByTagNameNS(TEI_NS, 'notesStmt')[0];
    const hitRange = isCorrespSearchUrl(cmifUrl) && notes && directChildren(notes, 'note')
        .map(note => note.textContent.trim().match(/^(\d+)-(\d+) of (\d+) hits?$/i)).find(Boolean);

    // sourceDesc/bibl - bibliographic reference with optional link
    const sourceDesc = doc.getElementsByTagNameNS(TEI_NS, 'sourceDesc')[0];
    const biblEl = sourceDesc?.getElementsByTagNameNS(TEI_NS, 'bibl')[0];
    let sourceReference = null;
    let sourceUrl = null;
    if (biblEl) {
        const biblRefEl = biblEl.getElementsByTagNameNS(TEI_NS, 'ref')[0];
        if (biblRefEl) {
            sourceUrl = safeUrl(biblRefEl.getAttribute('target')) || null;
        }
        sourceReference = citationText(biblEl);
    }

    // Letter statistics
    const years = letters.map(l => l.year).filter(y => y !== null);
    const minYear = years.length > 0 ? Math.min(...years) : null;
    const maxYear = years.length > 0 ? Math.max(...years) : null;

    const uniquePlaces = new Set(letters.map(l => l.place_sent?.geonames_id).filter(Boolean));
    const uniqueSenders = new Set(letters.map(l => l.sender?.name).filter(Boolean));
    const uniqueRecipients = new Set(letters.map(l => l.recipient?.name).filter(Boolean));

    // Calculate uncertainty statistics
    const uncertainty = calculateUncertaintyStats(letters);

    return {
        // Header metadata
        title,
        seriesTitle,
        editors,
        publishers,
        publicationDate,
        licence,
        cmifUrl,
        ...(hitRange && { hitRange: hitRange.slice(1).map(Number) }),
        sourceReference,
        sourceUrl,
        // Letter statistics
        total_letters: letters.length,
        unique_senders: uniqueSenders.size,
        unique_recipients: uniqueRecipients.size,
        unique_places: uniquePlaces.size,
        date_range: {
            min: minYear,
            max: maxYear
        },
        uncertainty,
        generated: new Date().toISOString()
    };
}

/**
 * Enrich places with coordinates from a coordinates cache
 * @param {Object} data - Parsed CMIF data
 * @param {Object} coordsCache - Object mapping geonames_id to {lat, lon}
 */
function enrichWithCoordinates(data, coordsCache) {
    for (const letter of data.letters) {
        for (const place of [letter.place_sent, ...letter.places_received || []]) {
            const coords = coordsCache[place?.geonames_id];
            if (coords) {
                place.lat = coords.lat;
                place.lon = coords.lon;
            }
        }
    }

    for (const [id, place] of Object.entries(data.indices.places)) {
        const coords = coordsCache[id];
        if (coords) {
            place.lat = coords.lat;
            place.lon = coords.lon;
        }
    }

    return data;
}

/**
 * Add coordinates from the prebuilt Wikidata/GeoNames table (data.md, Rechte und Lizenzen).
 * A missing table leaves the places without coordinates, the map then lists them as such.
 * @param {Object} data - Parsed CMIF data
 * @returns {Promise<Object>} the same data
 */
export async function addTableCoordinates(data) {
    try {
        const response = await fetch('data/geonames_coordinates.json');
        if (response.ok) {
            const { coordinates } = await response.json();
            enrichWithCoordinates(data, coordinates);
        }
    } catch (error) {
        console.warn('Coordinates table not available:', error);
    }
    return data;
}

/**
 * A dataset from a URL as the import dialog prepares it, coordinates from the table and no Wikidata
 * enrichment (ADR-006). The sourceInfo matches the import dialog, so the basket key stays the same.
 * @param {string} url - Bundled CMIF path or correspSearch API URL
 * @param {{type?: string, signal?: AbortSignal}} [options] - source type and cancellation
 * @returns {Promise<Object>}
 */
export async function loadUrlDataset(url, { type = 'url', signal } = {}) {
    const data = await addTableCoordinates(await importCMIF(url, null, { signal }));
    signal?.throwIfAborted();
    data.sourceInfo = { type, source: url };
    return data;
}
