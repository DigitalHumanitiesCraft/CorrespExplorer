// correspSearch API Integration
// Loads correspSearch API v2.0 TEI-JSON URLs (https://correspsearch.net/en/api.html) and
// transforms the result into the internal format of cmif-parser.js

import { parseAuthorityRef, parseGeoNamesRef, safeUrl, classifyDate, cleanId, buildIndices, failure } from './utils.js';
import { API_DEFAULTS } from './constants.js';
import { languageCodes } from './language-codes.js';

const list = value => Array.isArray(value) ? value : value == null ? [] : [value];

/**
 * Check if a URL is a correspSearch API URL
 * @param {string} url - URL to check
 * @returns {boolean}
 */
export function isCorrespSearchUrl(url) {
    try {
        const { protocol, hostname, pathname } = new URL(url);
        return /^https?:$/.test(protocol) && /(^|\.)correspsearch\.net$/i.test(hostname) && pathname.startsWith('/api/');
    } catch {
        return false;
    }
}

/**
 * Load letters from a correspSearch API URL.
 * The API pages its results with x = 1..n. A URL that already carries x loads only that page;
 * otherwise pages are followed while notesStmt/relatedItem names a next page, up to
 * API_DEFAULTS.correspSearchMaxLetters letters. The page size is not assumed, because the
 * documentation (100) and the observed responses (10) differ.
 * @param {string} url - Full API URL
 * @param {Function} [onProgress] - Progress callback (loaded, totalHits)
 * @param {{signal?: AbortSignal}} [options] - Cancellation of the entire import
 * @returns {Promise<Object>} Parsed data in internal format
 */
export async function fetchFromCorrespSearchUrl(url, onProgress = null, { signal } = {}) {
    signal?.throwIfAborted();
    const urlObj = new URL(url);

    // The paging and the transform read the TEI-JSON structure; an XML endpoint would fail later
    // with an unrelated JSON error, so it is named here
    if (/tei-xml\.xql$/i.test(urlObj.pathname)) {
        throw failure('teiXml', 'Diese correspSearch-URL liefert TEI-XML. CorrespExplorer liest die correspSearch-API im JSON-Format: Bitte ersetzen Sie "tei-xml.xql" durch "tei-json.xql" und laden Sie erneut.');
    }

    if (urlObj.searchParams.has('x')) {
        return datasetFromPages([await fetchPage(urlObj.toString(), signal)]);
    }

    const maxLetters = API_DEFAULTS.correspSearchMaxLetters;
    const pages = [];
    let letterCount = 0;
    let totalHits = null;
    let truncated = false;
    let incomplete = false;

    for (let page = 1; ; page++) {
        urlObj.searchParams.set('x', String(page));
        let data, pageLetters;
        try {
            data = await fetchPage(urlObj.toString(), signal);
            pageLetters = extractLettersFromResponse(data).length;
        } catch (error) {
            signal?.throwIfAborted();
            if (letterCount === 0) throw error;
            incomplete = true;
            break;
        }
        if (pageLetters === 0 && letterCount > 0) {
            incomplete = true;
            break;
        }
        pages.push(data);
        letterCount += pageLetters;
        totalHits ??= parseTotalHits(data);

        if (onProgress) onProgress(letterCount, totalHits);

        if (pageLetters === 0 || !hasNextPage(data)) break;
        if (letterCount >= maxLetters) {
            truncated = true;
            break;
        }
    }

    signal?.throwIfAborted();
    const result = datasetFromPages(pages);
    result.meta.total_hits = totalHits;
    result.meta.truncated = truncated;
    if (incomplete) result.meta.incomplete = true;
    return result;
}

async function fetchPage(url, signal) {
    const response = await fetchWithRetry(url, signal);
    if (!response.ok) {
        throw failure('http', `correspSearch-API antwortet mit Fehler ${response.status}. Bitte prüfen Sie die Parameter der URL.`, { status: response.status });
    }
    try {
        return await response.json();
    } catch (error) {
        console.error('correspSearch response is not JSON:', error);
        throw failure('notCmif', 'Die Antwort der correspSearch-API ist kein JSON. Bitte verwenden Sie eine URL auf tei-json.xql.');
    }
}

/**
 * The correspSearch query a shared link carries as cs=, or null when the dataset did not come from
 * the API. Only addresses isCorrespSearchUrl accepts qualify, so a link cannot make the explorer
 * load an arbitrary address (decision E3 of 2026-11-05).
 * @param {{type?: string, source?: string}|null} sourceInfo
 * @returns {string|null}
 */
export function correspSearchShareUrl(sourceInfo) {
    // The import dialog marks API queries as correspsearch, other URLs as url
    const source = ['correspsearch', 'url'].includes(sourceInfo?.type) ? sourceInfo.source : null;
    return source && isCorrespSearchUrl(source) ? source : null;
}

/**
 * Read the hit count from notesStmt/note ("1-10 of 87 hits")
 */
function parseTotalHits(data) {
    const note = data?.teiHeader?.fileDesc?.notesStmt?.note;
    const match = typeof note === 'string' ? note.match(/of\s+(\d+)\s+hits/i) : null;
    return match ? parseInt(match[1], 10) : null;
}

/**
 * The API names the following page in notesStmt/relatedItem[@type="next"]
 */
function hasNextPage(data) {
    const related = data?.teiHeader?.fileDesc?.notesStmt?.relatedItem;
    const items = Array.isArray(related) ? related : (related ? [related] : []);
    return items.some(item => item?.type === 'next');
}

// correspSearch answers more than about twenty quick requests with 429 and without a CORS header,
// so the browser sees only a network error (measured 2026-11-29, knowledge/testing.md). Every
// request of this tool to correspsearch.net passes this token bucket: a burst of BURST requests,
// then one request every REFILL_MS. Import and collection search share it.
const BURST = 6;
const REFILL_MS = 600;
let tokens = BURST;
let refilled = performance.now();

function pause(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(signal.reason);
        const onAbort = () => { clearTimeout(timer); reject(signal.reason); };
        const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
        signal?.addEventListener('abort', onAbort, { once: true });
    });
}

async function takeToken(signal) {
    for (;;) {
        const now = performance.now();
        tokens = Math.min(BURST, tokens + (now - refilled) / REFILL_MS);
        refilled = now;
        if (tokens >= 1) {
            tokens -= 1;
            return;
        }
        await pause((1 - tokens) * REFILL_MS, signal);
    }
}

/**
 * Paced fetch against correspSearch with retries. A refused (429) or failed request waits
 * longer before the next attempt; abort propagates at once.
 */
export async function fetchWithRetry(url, signal, retries = 3) {
    for (let i = 0; i < retries; i++) {
        await takeToken(signal);
        try {
            const response = await fetch(url, {
                headers: {
                    'Accept': 'application/json'
                }, signal
            });
            if (response.status !== 429 || i === retries - 1) return response;
        } catch (error) {
            if (signal?.aborted) throw signal.reason;
            if (i === retries - 1) {
                // fetch rejects without detail on network and CORS failures (US-02 asks for a hint)
                console.error('correspSearch request failed:', error);
                throw failure('unreachable', `correspSearch ist nicht erreichbar (${new URL(url).hostname}). Möglich sind eine fehlende Netzwerkverbindung, eine vorübergehende Störung des Dienstes oder eine vom Browser blockierte Anfrage (CORS). Bitte versuchen Sie es später erneut oder laden Sie das Ergebnis als Datei herunter und verwenden Sie den Datei-Upload.`, { host: new URL(url).hostname });
            }
        }
        // A refusal empties the bucket, so the retry waits for fresh capacity.
        tokens = 0;
        await pause(3000 * (i + 1), signal);
    }
}

/**
 * Extract letters from various response formats
 */
function extractLettersFromResponse(data) {
    // TEI-JSON format with teiHeader
    if (data.teiHeader?.profileDesc?.correspDesc) {
        return Array.isArray(data.teiHeader.profileDesc.correspDesc)
            ? data.teiHeader.profileDesc.correspDesc
            : [data.teiHeader.profileDesc.correspDesc];
    }

    // Direct array of correspDesc
    if (Array.isArray(data)) {
        return data;
    }

    // Object with letters property
    if (data.letters) {
        return data.letters;
    }

    // Object with correspDesc property
    if (data.correspDesc) {
        return Array.isArray(data.correspDesc) ? data.correspDesc : [data.correspDesc];
    }

    return [];
}

/**
 * Dataset from the fetched API pages. Publisher and licence come from the teiHeader of the first
 * page, as the API states them (CC BY 4.0 at the time of writing, data.md).
 * @param {Array<Object>} pages - Parsed TEI-JSON responses
 * @returns {{letters: Array, indices: Object, meta: Object}}
 */
export function datasetFromPages(pages) {
    const csLetters = pages.flatMap(page => {
        const sources = list(page?.teiHeader?.fileDesc?.sourceDesc?.bibl);
        const byId = new Map(sources.filter(source => source?.id || source?.['xml:id'])
            .map(source => [source.id || source['xml:id'], source['#text'] || source.title?.['#text'] || source.title]));
        return extractLettersFromResponse(page).map(letter => ({ ...letter,
            sourceCitation: typeof letter?.source === 'string' ? byId.get(letter.source.replace(/^#/, '')) : null
        }));
    });
    // A query without hits is no dataset; the import dialog reports it instead of opening an empty explorer
    if (csLetters.length === 0) {
        throw failure('noLetters', 'Die correspSearch-Abfrage liefert keine Briefe. Bitte prüfen Sie die Parameter der URL, etwa Zeitraum, Person oder Ort.');
    }
    const result = transformToInternalFormat(csLetters, {});
    Object.assign(result.meta, headerMeta(pages[0]));
    return result;
}

/**
 * Publisher and licence from publicationStmt, in the shape the CMIF parser gives the overview
 */
function headerMeta(page) {
    const asList = value => (Array.isArray(value) ? value : (value ? [value] : []));
    const publicationStmt = page?.teiHeader?.fileDesc?.publicationStmt;
    const publishers = asList(publicationStmt?.publisher)
        .map(p => ({ name: p?.ref?.['#text'] || p?.['#text'] || (typeof p === 'string' ? p : null), url: safeUrl(p?.ref?.target) || null }))
        .filter(p => p.name);
    const licenceEl = asList(publicationStmt?.availability?.licence)[0];
    const licence = licenceEl ? { text: licenceEl['#text'] || licenceEl.target || '', url: safeUrl(licenceEl.target) || null } : null;
    return { publishers, licence };
}

/**
 * Transform correspSearch letters to internal format
 */
function transformToInternalFormat(csLetters, searchParams) {
    const letters = csLetters.map((csLetter, index) => transformLetter(csLetter, index)).filter(l => l !== null);
    const indices = buildIndices(letters);
    const meta = buildMeta(letters, searchParams);

    return { letters, indices, meta };
}

/**
 * Transform a single correspSearch letter to internal format
 */
function transformLetter(csLetter, index) {
    if (!csLetter) return null;

    // Handle different field naming conventions
    const actions = list(csLetter.correspAction);
    const sentActions = actions.filter(action => action.type === 'sent');
    const receivedActions = actions.filter(action => action.type === 'received');
    if (!sentActions.length) sentActions.push(csLetter.sent || { persName: csLetter.sender, placeName: csLetter.place, date: csLetter.date });
    if (!receivedActions.length) receivedActions.push(csLetter.received || { persName: csLetter.receiver || csLetter.addressee });
    const [sent] = sentActions;

    // Fallback id from result position, so ids stay stable across reloads and URL state
    const id = csLetter.ref || csLetter.key || csLetter.id || `cs-${index + 1}`;
    const url = safeUrl(csLetter.ref) || null;

    const actors = group => group.flatMap(action => {
        const names = [...list(action.persName), ...list(action.orgName)];
        return (names.length ? names.map(persName => ({ ...action, persName })) : [action])
            .map(extractPersonFromAction).filter(Boolean);
    });
    const senders = actors(sentActions), recipients = actors(receivedActions);
    const receivingPlaces = receivedActions.flatMap(action => list(action.placeName).map(placeName =>
        extractPlaceFromAction({ ...action, placeName }))).filter(Boolean);
    const notes = list(csLetter.note).flatMap(note => list(note?.ref));
    const textUrl = safeUrl(notes.find(ref => ref?.type?.includes('isAvailableAsTEIfile'))?.target);
    const language = notes.find(ref => ref?.type?.includes('hasLanguage') && languageCodes(ref.target).length);
    const [code] = languageCodes(language?.target);
    const mentions = notes.filter(ref => ref?.type?.includes('mentionsPerson')).map(ref => {
        const authority = parseAuthorityRef(ref.target);
        return { name: ref['#text'] || '', id: authority?.id || null, authority: authority?.type || null };
    });

    // Extract place
    const placeData = extractPlaceFromAction(sent);

    // Extract date
    const dateData = extractDateFromAction(sent, csLetter);

    return {
        id: cleanId(id),
        url,
        date: dateData.date,
        dateTo: dateData.dateTo,
        year: dateData.year,
        datePrecision: dateData.precision,
        dateCertainty: dateData.certainty,
        sender: senders[0] || null,
        recipient: recipients[0] || null,
        ...(senders.length > 1 && { senders }),
        ...(recipients.length > 1 && { recipients }),
        place_sent: placeData,
        ...(receivingPlaces.length && { places_received: receivingPlaces }),
        ...(csLetter.key && { sourceKey: String(csLetter.key) }),
        ...(typeof csLetter.sourceCitation === 'string' && { sourceCitation: csLetter.sourceCitation }),
        ...(textUrl && { textUrl }),
        language: code ? { code, label: language['#text'] || code } : null,
        mentions: { subjects: [], persons: mentions, places: [] }
    };
}

/**
 * Extract person data from correspAction
 */
function extractPersonFromAction(action) {
    if (!action) return null;

    // Handle persName as object or string
    let name, ref;

    if (action.persName) {
        if (typeof action.persName === 'string') {
            name = action.persName;
            ref = action.ref || null;
        } else if (Array.isArray(action.persName)) {
            // Multiple persons - take first
            const first = action.persName[0];
            name = first['#text'] || first._ || first.name || first;
            ref = first.ref || null;
        } else {
            name = action.persName['#text'] || action.persName._ || action.persName.name || action.persName;
            ref = action.persName.ref || null;
        }
    } else if (action.name) {
        name = action.name;
        ref = action.ref || null;
    } else if (typeof action === 'string') {
        name = action;
        ref = null;
    } else {
        return null;
    }

    if (!name || typeof name !== 'string') return null;

    const authority = parseAuthorityRef(ref);

    return {
        name: name.trim(),
        id: authority?.id || null,
        authority: authority?.type || null
    };
}

/**
 * Extract place data from correspAction
 */
function extractPlaceFromAction(action) {
    if (!action) return null;

    let name, ref;

    if (action.placeName) {
        if (typeof action.placeName === 'string') {
            name = action.placeName;
            ref = action.placeRef || null;
        } else if (Array.isArray(action.placeName)) {
            const first = action.placeName[0];
            name = first['#text'] || first._ || first.name || first;
            ref = first.ref || null;
        } else {
            name = action.placeName['#text'] || action.placeName._ || action.placeName.name || action.placeName;
            ref = action.placeName.ref || null;
        }
    } else if (action.place) {
        if (typeof action.place === 'string') {
            name = action.place;
        } else {
            name = action.place.name || action.place['#text'] || action.place;
            ref = action.place.ref || null;
        }
    } else {
        return null;
    }

    if (!name || typeof name !== 'string') return null;

    const geonames = parseGeoNamesRef(ref);

    return {
        name: name.trim(),
        geonames_id: geonames?.id || null,
        lat: null,
        lon: null
    };
}

/**
 * Extract date from correspAction or letter, with the precision rules of the CMIF parser
 */
function extractDateFromAction(action, letter) {
    let dateObj = action?.date || letter?.date;
    if (Array.isArray(dateObj)) dateObj = dateObj[0];
    if (!dateObj) return classifyDate({});

    if (typeof dateObj === 'string') return classifyDate({ when: dateObj });

    return classifyDate({
        when: dateObj.when || dateObj['@when'],
        from: dateObj.from || dateObj['@from'],
        to: dateObj.to || dateObj['@to'],
        notBefore: dateObj.notBefore || dateObj['@notBefore'],
        notAfter: dateObj.notAfter || dateObj['@notAfter'],
        cert: dateObj.cert || dateObj['@cert']
    });
}

/**
 * Build metadata
 */
function buildMeta(letters, searchParams) {
    const years = letters.map(l => l.year).filter(y => y !== null);
    const uniquePlaces = new Set(letters.map(l => l.place_sent?.geonames_id || l.place_sent?.name).filter(Boolean));
    const uniqueSenders = new Set(letters.map(l => l.sender?.id || l.sender?.name).filter(Boolean));
    const uniqueRecipients = new Set(letters.map(l => l.recipient?.id || l.recipient?.name).filter(Boolean));

    let title = 'correspSearch Ergebnisse';
    if (searchParams.correspondent) {
        title = `Korrespondenz: ${searchParams.correspondent}`;
    }

    return {
        title,
        publisher: 'correspSearch',
        source: 'correspSearch API v2.0',
        total_letters: letters.length,
        unique_senders: uniqueSenders.size,
        unique_recipients: uniqueRecipients.size,
        unique_places: uniquePlaces.size,
        date_range: {
            min: years.length > 0 ? Math.min(...years) : null,
            max: years.length > 0 ? Math.max(...years) : null
        },
        generated: new Date().toISOString()
    };
}
