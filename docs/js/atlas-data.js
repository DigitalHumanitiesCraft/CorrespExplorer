import { parseCMIF } from './cmif-parser.js';
import { isCorrespSearchUrl, fetchFromCorrespSearchUrl } from './correspsearch-api.js';
import { NO_LANGUAGE } from './constants.js';
import { axisYear, buildIndices, csvCell, datedYearRange, letterRecipients, letterSenders, personKey, placeKey, safeUrl } from './utils.js';
import { CSV_BOM, LETTER_EXPORT_COLUMNS, datasetToJson, letterExportRow } from './export.js';

const TRIANGLE = [
    ['humboldt-gauss.xml', 'https://correspsearch.net/storage/avhumboldt/Gauss.xml', '118554700', '104234644'],
    ['humboldt-bessel.xml', 'https://correspsearch.net/storage/avhumboldt/Bessel.xml', '118554700', '118510215'],
    ['gauss-bessel.xml', 'https://tueditions.ulb.tu-darmstadt.de/g/pa000018-0019', '104234644', '118510215']
];
const HSA = 'https://gams.uni-graz.at/context:hsa/CMIF';
const SCHOENBACH = 'https://raw.githubusercontent.com/acdh-oeaw/schoenbach/main/cmif_schoenbach.xml';
const EXTERNAL_COLUMNS = ['atlas_edition','atlas_source','atlas_provider','atlas_file','atlas_licence','atlas_letter_number','atlas_coordinate_source','atlas_map_status'];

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
    const licence = safeUrl(dataset.meta?.licence?.url || dataset.meta?.teiHeader?.licenceTarget);
    const provider = dataset.meta?.sourceProvider || dataset.meta?.publishers?.map(item => item.name).filter(Boolean).join(', ')
        || dataset.meta?.teiHeader?.publisher || '';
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
            series:grouping??letter.language?.code??NO_LANGUAGE,
            year:axisYear(letter),
            date:letter.datePrecision==='range'&&letter.dateTo?letter.date+'–'+letter.dateTo:letter.date,
            originalDate:letter.dateText, datePrecision:letter.datePrecision, dateCertainty:letter.dateCertainty,
            from:senders.length?senders.map(name).join(', '):'Unbekannt',to:recipients.length?recipients.map(name).join(', '):'Unbekannt',
            senders,recipients,
            mentions:letter.mentions?.persons||[], topics:letter.mentions?.subjects||[],
            geo:geo || coordinateKey, place:sendingPlace?.name, placeUncertain:Boolean(sendingPlace?.inferred||sendingPlace?.cert==='low'),
            url:safeUrl(letter.url)||null, source, bib:letter.sourceCitation||dataset.meta?.sourceReference||collection,
            key:briefNumber(letter),coordinate,collection,licence,provider,file,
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

export async function importAtlasSources({ files = [], queries = [] }, cache, existing = [], onProgress, signal) {
    const rows = [], failures = [], partial = [], incomplete = [];
    const importedKeys = new Set(existing.map(row => row.importKey).filter(Boolean));
    const start = existing.length ? Math.max(...new Set(existing.map(row => Number(row.series)))) + 1 : 0;
    const sources = [...files.map(file => ({ input: file, title: file.name, file: file.name })),
        ...queries.map(query => ({ input: query.url, title: query.title, source: query.source, provider: query.provider }))];
    for (const [index, entry] of sources.entries()) {
        const progress = (loaded, total) => onProgress?.(entry.title, index + 1, sources.length, loaded, total);
        progress();
        try {
            if (signal?.aborted) throw signal.reason;
            const metadataAPI = typeof entry.input === 'string' && isCorrespSearchUrl(entry.input);
            let importKey = typeof entry.input === 'string' ? new URL(entry.input).href : null;
            if (!importKey && crypto.subtle) {
                const hash = await crypto.subtle.digest('SHA-256', await entry.input.arrayBuffer());
                importKey = 'sha256:' + [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2,'0')).join('');
            }
            if (importKey && importedKeys.has(importKey)) {
                partial.push(entry.title + ': bereits geladen.');
                continue;
            }
            const dataset = metadataAPI
                ? await fetchFromCorrespSearchUrl(entry.input, progress, { signal, keepPartial: true })
                : await parseCMIF(entry.input, null, { merge: false, sourceReferences: true });
            if (signal?.aborted) throw signal.reason;
            const usable = dataset.letters.filter(letter => letter.url || letter.sourceKey || letter.signature || letter.date || letter.dateText
                || letter.place_sent?.name || letter.places_received?.length || letter.sender?.name || letter.recipient?.name);
            if (!usable.length) throw new Error('Die Quelle enthält keine nutzbaren Briefnachweise.');
            if (usable.length !== dataset.letters.length) partial.push(entry.title + ': leere Briefnachweise übersprungen.');
            const source = safeUrl(entry.source) || safeUrl(dataset.meta?.cmifUrl)
                || (entry.file ? null : safeUrl(entry.input));
            const loaded = rowsOf({ ...dataset, letters: usable, meta: { ...dataset.meta, sourceProvider: entry.provider } }, source, entry.title, String(start + index), cache, entry.file, metadataAPI ? entry.title : '');
            for (const row of loaded) rows.push({ ...row, importKey });
            if (importKey) importedKeys.add(importKey);
            if (dataset.meta?.incomplete) {
                const total = dataset.meta.total_hits;
                const coverage = total ? usable.length + ' von ' + total : String(usable.length);
                incomplete.push(entry.title + ': ' + coverage + ' Nachweisen geladen. Eine Folgeseite war nicht erreichbar. Der Bestand ist unvollständig.');
            }
            if (dataset.meta?.truncated) partial.push(entry.title + ': ' + usable.length + ' Treffer geladen. Zeitraum eingrenzen, um die Abfrage zu vervollständigen.');
        } catch (error) {
            if (signal?.aborted) throw error;
            failures.push({ title: entry.title, message: error.message });
        }
    }
    return { rows, failures, partial, incomplete };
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
    if (!Number.isInteger(row.year) || !['day', 'month'].includes(row.datePrecision)) return '';
    const month = row.date?.slice(0, 7) || '';
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && Number(month.slice(0, 4)) === row.year ? month : '';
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

export function exportAtlasRows(rows,status,filters,type) {
    const provenance=row=>({
        atlas_edition:row.bib,atlas_source:row.source,atlas_provider:row.provider,atlas_file:row.file,atlas_licence:row.licence,atlas_letter_number:row.key,
        atlas_coordinate_source:row.coordinate?.source,atlas_map_status:status(row)
    });
    if(type==='csv'){
        const columns=[...LETTER_EXPORT_COLUMNS,...EXTERNAL_COLUMNS];
        const values=rows.map(row=>{
            const flat={...letterExportRow(row.letter),...provenance(row)};
            return columns.map(key=>csvCell(flat[key])).join(',');
        });
        return CSV_BOM+[columns.join(','),...values].join('\r\n');
    }
    const letters=rows.map(row=>({...row.letter,atlas:provenance(row)}));
    const result=JSON.parse(datasetToJson(letters,{indices:buildIndices(letters)}));
    result.atlasFilters=filters;
    return JSON.stringify(result,null,2);
}
