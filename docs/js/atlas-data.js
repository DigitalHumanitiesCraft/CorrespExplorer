import { datasetImportNotices, importCMIF, parseCMIF } from './cmif-parser.js';
import { isCorrespSearchUrl } from './correspsearch-api.js';
import { letterEvidenceSource } from './letter-evidence.js';
import { letterMonth } from './letter-filters.js';
import { NO_LANGUAGE } from './constants.js';
import { axisYear, buildIndices, csvCell, datedYearRange, letterRecipients, letterSenders, parseAuthorityRef, personAuthority, personKey, placeKey, safeUrl } from './utils.js';
import { CSV_BOM, letterColumns, datasetToJson, letterExportRow } from './export.js';

const TRIANGLE = [
    ['humboldt-gauss.xml', 'https://correspsearch.net/storage/avhumboldt/Gauss.xml', '118554700', '104234644'],
    ['humboldt-bessel.xml', 'https://correspsearch.net/storage/avhumboldt/Bessel.xml', '118554700', '118510215'],
    ['gauss-bessel.xml', 'https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0019', '104234644', '118510215']
];
const HSA = 'https://gams.uni-graz.at/context:hsa/CMIF';
const SCHOENBACH = 'https://raw.githubusercontent.com/acdh-oeaw/schoenbach/main/cmif_schoenbach.xml';
// atlas_uid names a letter across collections: letter ids repeat between editions, the source does not.
const EXTERNAL_COLUMNS = ['atlas_edition','atlas_source','atlas_provider','atlas_file','atlas_licence','atlas_letter_number','atlas_coordinate_source','atlas_map_status','atlas_uid'];
const DATE_DECISION_COLUMNS = [
    'atlas_date_cmif', 'atlas_date_cmif_source', 'atlas_date_alternative', 'atlas_date_alternative_source',
    'atlas_date_applied', 'atlas_date_decision'
];

async function loadJson(url) {
    const response = await fetch(url);
    if(!response.ok) throw new Error(`${url} konnte nicht geladen werden`);
    return response.json();
}

const name = person => person?.name?.split(', ').reverse().join(' ') || 'Unbekannt';
const briefNumber = letter => letter.sourceKey || '';
const pairHas = (group,id) => group.some(person => person.authority==='gnd' && String(person.id)===id);
function matchesPair(letter,a,b) {
    const senders=letterSenders(letter), recipients=letterRecipients(letter);
    return pairHas(senders,a)&&pairHas(recipients,b)||pairHas(senders,b)&&pairHas(recipients,a);
}

function rowsOf(dataset, source, fallback, grouping, cache, file = '', displayTitle = '') {
    const title = dataset.meta?.title;
    const collection = displayTitle || (title && title !== 'Untitled' ? title : fallback);
    const { edition, licence, provider } = letterEvidenceSource(dataset.meta);
    // A printed number can identify different letters within one source.
    // Qualify collisions before filtering so a subset keeps the same IDs.
    const counts = new Map();
    for (const letter of dataset.letters) {
        counts.set(letter.id, (counts.get(letter.id) || 0) + 1);
    }
    return dataset.letters.map((letter,index)=>{
        const sendingPlace=letter.place_sent;
        const geo=String(sendingPlace?.geonames_id||'');
        const cataloguePlace = placeKey(sendingPlace);
        const hasCoordinates = Number.isFinite(sendingPlace?.lat) && Number.isFinite(sendingPlace?.lon);
        const location = cache.get(geo) || (hasCoordinates ? { lat: sendingPlace.lat, lon: sendingPlace.lon, source: sendingPlace.coordinateSource || 'Datensatz' } : null);
        const coordinate=location && Number.isFinite(location.lat) && Number.isFinite(location.lon) &&
            Math.abs(location.lat)<=90 && Math.abs(location.lon)<=180 ? location : null;
        const coordinateKey = coordinate ? [cataloguePlace, coordinate.lat, coordinate.lon].join('|') : '';
        const senders=letterSenders(letter), recipients=letterRecipients(letter);
        return {
            id:grouping===null?letter.id:grouping+':'+(briefNumber(letter)||letter.id)+'#'+index,
            ...(counts.get(letter.id) > 1 && { sourcePosition: index + 1 }),
            series:grouping??letter.language?.code??NO_LANGUAGE,
            year:axisYear(letter),
            date:letter.datePrecision==='range'&&letter.dateTo?letter.date+'–'+letter.dateTo:letter.date,
            originalDate:letter.dateText, datePrecision:letter.datePrecision, dateCertainty:letter.dateCertainty,
            from:senders.length?senders.map(name).join(', '):'Unbekannt',to:recipients.length?recipients.map(name).join(', '):'Unbekannt',
            senders,recipients,
            mentions:letter.mentions?.persons||[], topics:letter.mentions?.subjects||[],
            geo:geo || coordinateKey, place:sendingPlace?.name, placeUncertain:Boolean(sendingPlace?.inferred||['low','medium'].includes(sendingPlace?.cert)),
            url:safeUrl(letter.url)||null, source, bib:letter.sourceCitation||dataset.meta?.sourceReference||collection,
            key:briefNumber(letter),coordinate,collection,licence:safeUrl(licence),provider:provider||'',file,edition,
            letter:file ? {...letter,file} : letter,
            cataloguePlace
        };
    });
}

export async function describeAtlasSource(url) {
    const original = new URL(url).searchParams.get('c');
    if (!original) return null;
    const catalogue = await loadJson('data/atlas/catalog.json').catch(() => null);
    return catalogue?.entries?.find(entry => entry.source === original) || null;
}

export async function openAtlasData() {
    const resources = await Promise.allSettled([
        loadJson('data/geonames_coordinates.json'),
        loadJson('data/atlas/geonames.json'),
        loadJson('vendor/natural-earth/countries-110m.geo.json')
    ]);
    const [table, extra, land] = resources.map(resource => resource.status === 'fulfilled' ? resource.value : null);
    const cache = new Map(Object.entries(table?.coordinates || {}).map(([id,entry]) => [
        id, { lat: entry.lat, lon: entry.lon, label: entry.label_de || entry.label,
            source: (entry.source || table.meta?.default_source) === 'geonames' ? 'GeoNames' : 'Wikidata' }
    ]));
    for (const [id, entry] of Object.entries(extra || {})) if (!cache.has(id)) cache.set(id, entry);
    return { cache, land: land || { features: [] } };
}

export async function openAtlasExample(id, cache) {
    if (id === 'hsa') return rowsOf(await loadJson('data/hsa-letters.json'), HSA, 'Hugo Schuchardt Archiv', null, cache);
    if (id === 'schoenbach') {
        const dataset = await parseCMIF('data/schoenbach.xml', null, { merge: false, sourceReferences: true });
        return rowsOf(dataset, SCHOENBACH, 'Nachlass Schönbach', null, cache);
    }
    const correspondences = await Promise.all(TRIANGLE.map(([file]) => parseCMIF('data/atlas/' + file, null, { merge: false, sourceReferences: true })));
    return correspondences.flatMap((dataset, i) => {
        const [, source, a, b] = TRIANGLE[i];
        return rowsOf({ ...dataset, letters: dataset.letters.filter(letter => matchesPair(letter, a, b)) }, source, 'Korrespondenz', String(i), cache);
    });
}

export async function openSchoenbachComparison(cache) {
    const evidence = await loadJson('data/atlas/schoenbach-evidence.json');
    const sources = await Promise.all(evidence.sources.map(async source => {
        const ref = parseAuthorityRef(source.identifier);
        if (!ref || ref.type === 'unknown') throw new Error('Ungültige Normdatenkennung für ' + source.title + '.');
        const matches = person => {
            const authority = personAuthority(person);
            return authority?.authority === ref.type && String(authority.id) === ref.id;
        };
        const raw = await openAtlasExample(source.dataset, cache);
        const records = raw.filter(row => [...row.senders, ...row.recipients].some(matches))
            .map(row => ({ ...row, series: source.dataset }));
        if (!records.length) throw new Error('Keine Briefe für ' + source.title + ' im Schönbach-Vergleich.');
        return { ...source, label: ref.type.toUpperCase() + ' ' + ref.id, records, matches, source: records[0].source };
    }));
    const rows = sources.flatMap(source => source.records);
    const { record, indexedDate, readings } = evidence.dateConflict;
    const conflict = rows.find(row => row.url === record && row.letter.date === indexedDate);
    if (conflict) conflict.dateReadings = readings;
    // Only the curated comparison explicitly identifies a single person in
    // both sources. Uploaded collections cannot imply a crosswalk this way.
    const refs = sources.map(s => parseAuthorityRef(s.identifier));
    const viaf = refs.find(ref => ref.type === 'viaf');
    const gnd = refs.find(ref => ref.type === 'gnd');
    const link = safeUrl(evidence.authoritySource);
    const concordance = viaf && gnd && link ? {
        mapping: new Map([['viaf:' + viaf.id, 'gnd:' + gnd.id]]),
        hashes: [], ambiguous: new Set(), authoritySource: link,
        lifeSource: safeUrl(evidence.lifeSource),
        deaths: new Map(refs.map(ref => [ref.type + ':' + ref.id, evidence.deathYear]))
    } : null;
    return { rows, comparison: { ...evidence, sources, conflict, concordance } };
}

export function applyAtlasDateReading(row, readingId) {
    const readings = row.dateReadings;
    const reading = readings.find(item => item.id === readingId) ?? readings[0];
    const dateDecision = { choice: reading.id, appliedDate: reading.date, readings };
    if (reading.date === row.letter.date) return { ...row, dateDecision };

    // Use an analysis copy so the imported date remains available for export.
    const year = Number(reading.date.slice(0, 4));
    return {
        ...row, date: reading.date, year, sourceLetter: row.letter,
        letter: { ...row.letter, date: reading.date, year }, dateDecision
    };
}

export function savedPage(meta, loaded) {
    if (!meta.hitRange) return null;
    const url = new URL(meta.cmifUrl);
    const [first, last, total] = meta.hitRange;
    const page = Number(url.searchParams.get('x') ?? 1);
    if (![page, first, last, total].every(Number.isSafeInteger) || page < 1 || first < 1 ||
        last > total || last - first + 1 !== loaded || url.searchParams.getAll('x').length > 1 ||
        (page === 1) !== (first === 1)) {
        throw new Error('Trefferbereich und Inhalt der gespeicherten Seite stimmen nicht überein.');
    }
    url.searchParams.delete('x');
    return { query: url.href, page, first, last, total };
}

function pageLabel(query, rows) {
    const params = new URL(query).searchParams;
    const ref = parseAuthorityRef(params.get('s'));
    if (!ref || ref.type === 'unknown' || params.size !== 1) return 'correspSearch / ' + (params.toString() || 'Abfrage');
    const names = new Map();
    for (const row of rows) {
        for (const person of [...row.senders, ...row.recipients]) {
            if (person.authority === ref.type && person.id === ref.id && person.name) {
                names.set(person.name, (names.get(person.name) || 0) + 1);
            }
        }
    }
    const label = [...names].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'de'))[0]?.[0];
    return 'correspSearch / ' + (label || ref.type.toUpperCase() + ' ' + ref.id);
}

export async function importAtlasSources({ files = [], queries = [] }, cache, existing = [], onProgress, signal) {
    const rows = [], failures = [], partial = [], incomplete = [], imports = [];
    const batches = [];
    // Multiple query slices may share a source. A local file has no such slice contract.
    const existingSources = new Set(existing.map(row => row.source).filter(Boolean));
    const localSources = new Set(existing.filter(row => row.file && row.source).map(row => row.source));
    const repeated = new Set();
    const importedKeys = new Set(existing.map(row => row.importKey).filter(Boolean));
    const start = existing.length ? Math.max(...new Set(existing.map(row => Number(row.series)))) + 1 : 0;
    const sources = [...files.map(file => ({ input: file, title: file.name, file: file.name })),
        ...queries.map(query => ({ input: query.url, title: query.title || query.url, source: query.source, provider: query.provider }))];
    for (const [index, entry] of sources.entries()) {
        const progress = (loaded, total) => onProgress?.(entry.title, index + 1, sources.length, loaded, total);
        progress();
        const request = typeof entry.input === 'string' ? safeUrl(entry.input) || null : null;
        const origin = { title: entry.title, source: safeUrl(entry.source) || request, request, file: entry.file || null };
        try {
            signal?.throwIfAborted();
            if (typeof entry.input === 'string' && !request) throw new Error('Die Quelle braucht eine HTTP- oder HTTPS-Adresse.');
            let importKey = request ? new URL(request).href : null;
            if (typeof entry.input !== 'string' && crypto.subtle) {
                const hash = await crypto.subtle.digest('SHA-256', await entry.input.arrayBuffer());
                importKey = 'sha256:' + [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2,'0')).join('');
            }
            signal?.throwIfAborted();
            if (importKey && importedKeys.has(importKey)) {
                const reason = 'Bereits geladen.';
                partial.push(entry.title + ': ' + reason);
                imports.push({ ...origin, status: 'skipped', loaded: 0, total: null, notices: [reason] });
                continue;
            }
            const dataset = await importCMIF(entry.input, progress, { merge: false, signal });
            const source = safeUrl(entry.source) || safeUrl(dataset.meta?.cmifUrl) || request;
            const notices = datasetImportNotices(dataset);
            const loaded = dataset.letters.length;
            const total = dataset.meta.total_hits ??
                (dataset.meta.incomplete || dataset.meta.truncated ? null : loaded + (dataset.meta.skippedRecords || 0));
            const page = entry.file && savedPage(dataset.meta, loaded);
            const details = { ...origin, source, status: notices.length ? 'partial' : 'complete', loaded, total, notices,
                ...(page && { page }) };
            const collectionTitle = request && isCorrespSearchUrl(request) ? entry.title : '';
            const collected = rowsOf({ ...dataset, meta: { ...dataset.meta, sourceProvider: entry.provider } },
                source, entry.title, String(start + index), cache, entry.file, collectionTitle);
            if (source && collected.length) {
                if (existingSources.has(source)) repeated.add(source);
                existingSources.add(source);
                if (entry.file) localSources.add(source);
            }
            batches.push({ collected, importKey, details });
            imports.push(details);
            if (importKey) importedKeys.add(importKey);
        } catch (error) {
            signal?.throwIfAborted();
            failures.push({ title: entry.title, message: error.message });
            imports.push({ ...origin, status: 'failed', loaded: 0, total: null, notices: [error.message] });
        }
    }
    // Recompute coverage across all loaded pages, including incremental imports.
    const queriesByUrl = new Map();
    function addPage(details, row, collected) {
        const part = details?.page;
        if (!part) return;
        if (!queriesByUrl.has(part.query)) {
            queriesByUrl.set(part.query, { series: row.series, pages: [], label: collected ? null : row.collection, rows: [] });
        }
        const group = queriesByUrl.get(part.query);
        group.pages.push(part);
        if (collected && !group.label) for (const item of collected) group.rows.push(item);
    }
    const seen = new Set();
    for (const row of existing) {
        if (row.importStatus?.page && !seen.has(row.importStatus)) {
            seen.add(row.importStatus);
            addPage(row.importStatus, row);
        }
    }
    for (const { details, collected } of batches) {
        if (!repeated.has(details.source)) addPage(details, collected[0], collected);
    }
    const pageWarnings = [];
    for (const [query, group] of queriesByUrl) {
        const pages = group.pages.sort((a, b) => a.page - b.page);
        group.label ??= pageLabel(query, group.rows);
        const total = pages[0].total;
        group.conflict = pages.some((part, i) => part.total !== total || (i > 0 &&
            (part.page === pages[i - 1].page || part.first <= pages[i - 1].last)));
        const loaded = pages.reduce((sum, part) => sum + part.last - part.first + 1, 0);
        if (!group.conflict && (loaded !== total || pages.at(-1).page !== pages.length)) {
            const missing = [];
            for (let i = 0; i <= pages.length; i++) {
                const from = i ? pages[i - 1].last + 1 : 1;
                const to = i < pages.length ? pages[i].first - 1 : total;
                if (from <= to) missing.push(from === to ? String(from) : from + '–' + to);
            }
            const gap = missing.length ? ' Fehlende Treffer ' + missing.join(', ') + '.' : ' Seitenfolge unvollständig.';
            pageWarnings.push(group.label + ': ' + loaded + ' von ' + total + ' Treffern.' + gap);
        }
    }
    // Decide after reading the batch so file order never selects the winning version.
    for (const { collected, importKey, details } of batches) {
        const { source, title } = details;
        const group = queriesByUrl.get(details.page?.query);
        if (group?.conflict || (collected.length && repeated.has(source) && localSources.has(source))) {
            const message = group?.conflict ? 'Die Trefferbereiche der Abfrage überschneiden oder widersprechen sich.'
                : 'Mehrere Eingaben nennen dieselbe Quellenadresse. Bitte je Quelle nur eine Fassung laden.';
            failures.push({ title, message });
            details.status = 'failed';
            details.loaded = 0;
            details.notices.push(message);
            continue;
        }
        for (const row of collected) {
            if (group) {
                row.series = group.series;
                row.collection = group.label;
                row.id = group.series + ':page-' + details.page.page + ':' + row.id.slice(row.id.indexOf(':') + 1);
            }
            rows.push({ ...row, importKey, importStatus: details });
        }
        incomplete.push(...details.notices.map(notice => title + ': ' + notice));
    }
    if (rows.length) incomplete.push(...failures.map(failure => failure.title + ': ' + failure.message));
    return { rows, failures, partial, incomplete, imports, pageWarnings };
}

export function authorityOptions(rows, role) {
    const options=new Map();
    for(const row of rows) {
        for(const person of row[role]) {
            const key=personKey(person);
            if(key)options.set(key,name(person));
        }
    }
    return [...options].sort((a,b)=>a[1].localeCompare(b[1],'de'));
}

export function atlasViewProfile(rows, sites, spacetimeSites = sites) {
    let located = 0;
    let joint = 0;
    const mappedSites = new Set();
    const spacetimeYearsBySite = new Map();
    const years = new Set();
    let months = false;
    for (const row of rows) {
        if (Number.isInteger(row.year)) {
            years.add(row.year);
            months ||= Boolean(atlasMonth(row));
        }
        if (!row.coordinate || !sites.has(row.geo)) continue;
        located++;
        mappedSites.add(row.geo);
        if (Number.isInteger(row.year) && spacetimeSites.has(row.geo)) {
            joint++;
            if (!spacetimeYearsBySite.has(row.geo)) spacetimeYearsBySite.set(row.geo, new Set());
            spacetimeYearsBySite.get(row.geo).add(row.year);
        }
    }
    // Keep small sets in the chronology. A map or cube should support comparison.
    const map = located >= 10 && mappedSites.size >= 2;
    const repeatedSites = [...spacetimeYearsBySite.values()].filter(siteYears => siteYears.size > 1).length;
    const spacetime = map && joint >= 10 && repeatedSites >= 2;
    const time = years.size === 0 ? 'records' : rows.length <= 12 ? 'chronology'
        : years.size === 1 ? (months ? 'months' : 'chronology') : 'years';
    return { time, map, spacetime, year: years.size === 1 ? [...years][0] : null };
}

export function atlasMonth(row) {
    return letterMonth(row.letter);
}

export function fitImportedData(rows) {
    const years=datedYearRange(rows.map(r=>r.letter));
    let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
    for(const {coordinate} of rows){
        if(!coordinate)continue;
        west=Math.min(west,coordinate.lon);
        east=Math.max(east,coordinate.lon);
        south=Math.min(south,coordinate.lat);
        north=Math.max(north,coordinate.lat);
    }
    const bounds=Number.isFinite(west)?[
        Math.max(-180,west-4),Math.min(180,east+4),
        Math.max(-90,south-3),Math.min(90,north+3)
    ]:[-13,31,35,58];
    const range=years?[years.min,years.max]:[1850,1950];
    return {bounds,years:range};
}

function exportDateDecision(decision) {
    if (!decision) return {};
    const [original, alternative] = decision.readings;
    return {
        atlas_date_cmif: original.date, atlas_date_cmif_source: original.source,
        atlas_date_alternative: alternative.date, atlas_date_alternative_source: alternative.source,
        atlas_date_applied: decision.appliedDate, atlas_date_decision: decision.choice
    };
}

export function atlasUid(row, meta) {
    return (row.source||row.file||meta?.id||'')+'#'+(row.sourceLetter??row.letter).id
            + (row.sourcePosition ? '#row=' + row.sourcePosition : '');
}

// Preserve the original record and the applied reading when an Atlas selection
// becomes a local working corpus. Distinct sources can reuse a letter id.
export async function atlasSelection(rows, filters, title) {
    const meta = { title: 'Auswahl aus ' + title, id: filters.dataset };
    const provenance = atlasProvenance(meta, row => row.coordinate ? 'mapped' : 'coordinates', true);
    const ids = new Set();
    const letters = rows.map(row => {
        const letter = row.sourceLetter ?? row.letter;
        const id = row.id;
        if (ids.has(id) || !id) throw new Error('Ambiguous Atlas record');
        ids.add(id);
        return {
            ...row.letter, id,
            atlas: { ...provenance(row), originalId: letter.id, originalDate: letter.date,
                ...(row.dateDecision && { dateDecision: row.dateDecision }),
                ...(row.importStatus && { import: row.importStatus }) },
            ...(row.coordinate && row.letter.place_sent && { place_sent: {
                ...row.letter.place_sent, lat: row.coordinate.lat, lon: row.coordinate.lon,
                coordinateSource: row.coordinate.source
            } })
        };
    });
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(letters)));
    const identity = [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
    return {
        letters, indices: buildIndices(letters), meta: { ...meta, atlasFilters: filters },
        loadedAt: new Date().toISOString(), sourceInfo: { type: 'file', identity, atlasSelection: true }
    };
}

function atlasProvenance(meta, status, recordIds) {
    return row => ({
        ...(recordIds && {atlas_record_id:row.id}), atlas_edition:row.bib,atlas_source:row.source,atlas_provider:row.provider,atlas_file:row.file,atlas_licence:row.licence,atlas_letter_number:row.key,
        atlas_coordinate_source:row.coordinate?.source,atlas_map_status:status(row),
        atlas_uid:atlasUid(row, meta)
    });
}

export function exportAtlasRows(rows, status, filters, type, { meta = null, source = null, imports = [], recordIds = false } = {}) {
    const provenance = atlasProvenance(meta, status, recordIds);
    if(type==='csv'){
        const columns = letterColumns([...EXTERNAL_COLUMNS, ...(recordIds ? ['atlas_record_id'] : []),
            ...(filters.dateReading ? DATE_DECISION_COLUMNS : [])],
            rows.some(row => (row.sourceLetter ?? row.letter).objectPids?.length) ? ['atlas_object_pids'] : []);
        const values=rows.map(row=>{
            const flat = { ...letterExportRow(row.sourceLetter ?? row.letter), ...provenance(row),
                atlas_object_pids: (row.sourceLetter ?? row.letter).objectPids?.join('; '),
                ...exportDateDecision(row.dateDecision) };
            return columns.map(key=>csvCell(flat[key])).join(',');
        });
        return CSV_BOM+[columns.join(','),...values].join('\r\n');
    }
    const letters = rows.map(row => ({
        ...(row.sourceLetter ?? row.letter), atlas: {
            ...provenance(row), ...(row.importStatus && { import: row.importStatus }),
            ...(row.dateDecision && { dateDecision: row.dateDecision })
        }
    }));
    const indices = buildIndices(letters);
    // Atlas also resolves places from its coordinate cache. Keep that evidence
    // in the derived index without rewriting the source letter.
    for (const row of rows) {
        const key = placeKey(row.letter.place_sent);
        if (row.coordinate && key && Object.hasOwn(indices.places, key)) {
            indices.places[key].lat = row.coordinate.lat;
            indices.places[key].lon = row.coordinate.lon;
        }
    }
    const result = JSON.parse(datasetToJson(letters, { meta, indices, source }));
    result.atlasFilters = filters;
    if (imports.length) result.atlasImport = imports;
    return JSON.stringify(result,null,2);
}
