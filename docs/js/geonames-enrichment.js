// GeoNames Coordinate Enrichment - Resolves GeoNames IDs to coordinates via Wikidata SPARQL
// Uses Wikidata as intermediary: GeoNames ID (P1566) → Coordinates (P625)

import { placeCoordinates } from './utils.js';

const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const USER_AGENT = 'CorrespExplorer/1.0 (https://github.com/DigitalHumanitiesCraft/CorrespExplorer)';
const BATCH_SIZE = 50; // Wikidata recommendation
const CACHE_KEY = 'correspexplorer_geonames_cache';
const CACHE_TTL_DAYS = 7;

/**
 * Execute SPARQL query against Wikidata
 * @param {string} query - SPARQL query
 * @returns {Promise<Object>} Query results
 */
async function sparqlQuery(query) {
    const url = `${WIKIDATA_SPARQL_ENDPOINT}?query=${encodeURIComponent(query)}&format=json`;

    const response = await fetch(url, {
        headers: {
            'Accept': 'application/sparql-results+json',
            'User-Agent': USER_AGENT
        }
    });

    if (!response.ok) {
        throw new Error(`Wikidata SPARQL error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
}

/**
 * Resolve GeoNames IDs to coordinates via Wikidata in batches
 * @param {Array<string>} geonamesIds - Array of GeoNames IDs
 * @param {Function} onProgress - Progress callback (loaded, total)
 * @param {AbortSignal} [signal] - Stops before the next batch, e.g. when the upload dialog is closed
 * @returns {Promise<Object>} Map of geonamesId -> {lat, lon, name}
 */
export async function resolveGeoNamesCoordinates(geonamesIds, onProgress = null, signal = null) {
    const results = {};
    const total = geonamesIds.length;
    const failures = { wikidata: 0, geonames: 0 };
    let processed = 0;

    // Check cache first
    const cache = loadCache();
    const uncachedIds = [];

    for (const id of geonamesIds) {
        if (cache[id]) {
            results[id] = cache[id];
            processed++;
        } else {
            uncachedIds.push(id);
        }
    }

    if (onProgress && processed > 0) {
        onProgress(processed, total);
    }

    // Process uncached IDs in batches
    for (let i = 0; i < uncachedIds.length; i += BATCH_SIZE) {
        if (signal?.aborted) break;
        const batch = uncachedIds.slice(i, i + BATCH_SIZE);

        const batchResults = await resolveBatch(batch).catch(error => {
            console.error('Error resolving GeoNames batch:', error);
            return null;
        });
        // Two failures in a row: the service is away, and the rest would only wait for it
        failures.wikidata = batchResults ? 0 : failures.wikidata + 1;
        if (failures.wikidata >= 2) break;

        for (const [id, coords] of Object.entries(batchResults || {})) {
            results[id] = coords;
            cache[id] = coords; // Update cache
        }

        // Wikidata often keeps only one of several GeoNames numbers of a town, so Zurich or Bern can
        // be missing there; GeoNames knows every number of its own
        const unknown = batchResults ? batch.filter(id => !batchResults[id]) : [];
        const known = batch.length - unknown.length;
        let done = 0;
        let asked = 0;
        await Promise.all(Array.from({ length: 4 }, async () => {
            while (asked < unknown.length && !signal?.aborted && failures.geonames < MAX_GEONAMES_FAILURES) {
                const id = unknown[asked++];
                try {
                    const coords = await askGeoNames(id, signal);
                    if (coords) results[id] = cache[id] = coords;
                } catch {
                    failures.geonames++;
                }
                onProgress?.(processed + known + ++done, total);
            }
        }));

        processed += batch.length;
        if (onProgress) {
            onProgress(processed, total);
        }

        // Rate limiting: Wikidata recommends max 1 request/second
        if (i + BATCH_SIZE < uncachedIds.length) {
            await sleep(1500);
        }
    }

    // Save updated cache
    saveCache(cache);

    if (!Object.keys(results).length && (failures.wikidata || failures.geonames) && !signal?.aborted) {
        throw new Error('Wikidata und GeoNames antworten nicht');
    }
    return results;
}

/**
 * Resolve a batch of GeoNames IDs via Wikidata SPARQL
 * @param {Array<string>} geonamesIds - Batch of GeoNames IDs
 * @returns {Promise<Object>} Map of geonamesId -> {lat, lon, name}
 */
async function resolveBatch(geonamesIds) {
    const results = {};

    // Build VALUES clause for batch query
    const values = geonamesIds.map(id => `"${id}"`).join(' ');

    const query = `
        SELECT ?geonamesId ?lat ?lon ?label ?labelDe WHERE {
            VALUES ?geonamesId { ${values} }
            ?place wdt:P1566 ?geonamesId .
            ?place p:P625 ?coordStatement .
            ?coordStatement psv:P625 ?coordNode .
            ?coordNode wikibase:geoLatitude ?lat .
            ?coordNode wikibase:geoLongitude ?lon .
            OPTIONAL { ?place rdfs:label ?label . FILTER(LANG(?label) = "en") }
            OPTIONAL { ?place rdfs:label ?labelDe . FILTER(LANG(?labelDe) = "de") }
        }
    `;

    const response = await sparqlQuery(query);
    for (const binding of response.results?.bindings || []) {
        results[binding.geonamesId.value] = {
            lat: parseFloat(binding.lat.value),
            lon: parseFloat(binding.lon.value),
            name: binding.labelDe?.value || binding.label?.value || null
        };
    }
    return results;
}

// GeoNames is asked for one place at a time; after this many failures it counts as away
const MAX_GEONAMES_FAILURES = 4;

// The coordinates of one place, null where GeoNames has none; throws when the service fails
async function askGeoNames(id, signal) {
    const limit = AbortSignal.timeout(10_000);
    const response = await fetch(`https://sws.geonames.org/${encodeURIComponent(id)}/about.rdf`,
        { signal: signal ? AbortSignal.any([signal, limit]) : limit });
    if (response.status === 429 || response.status >= 500) throw new Error(`GeoNames: ${response.status}`);
    if (!response.ok) return null;
    const rdf = new DOMParser().parseFromString(await response.text(), 'application/xml');
    const value = tag => rdf.getElementsByTagNameNS('*', tag)[0]?.textContent;
    const lat = parseFloat(value('lat'));
    const lon = parseFloat(value('long'));
    return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon, name: value('name') || null } : null;
}

/**
 * Enrich data object with resolved coordinates
 * @param {Object} data - Parsed CMIF data
 * @param {Object} coordinates - Map of geonamesId -> {lat, lon, name}
 * @returns {Object} Enriched data
 */
export function applyCoordinatesToData(data, coordinates) {
    // Enrich letters
    for (const letter of data.letters) {
        for (const place of [letter.place_sent, ...letter.places_received || []]) {
            const coords = coordinates[place?.geonames_id];
            if (coords && !placeCoordinates(place)) {
                place.lat = coords.lat;
                place.lon = coords.lon;
            }
        }
    }

    // Enrich places index
    for (const [id, place] of Object.entries(data.indices.places)) {
        const coords = coordinates[id];
        if (coords && !placeCoordinates(place)) {
            place.lat = coords.lat;
            place.lon = coords.lon;
        }
    }

    return data;
}

/**
 * Analyze which places need coordinate resolution
 * @param {Object} data - Parsed CMIF data
 * @returns {Object} Statistics about places and coordinates
 */
export function analyzeCoordinateNeeds(data) {
    const stats = {
        totalPlaces: 0,
        withCoordinates: 0,
        withGeoNamesId: 0,
        needsResolution: 0,
        geonamesIdsToResolve: []
    };

    if (!data.indices?.places) {
        return stats;
    }

    for (const place of Object.values(data.indices.places)) {
        stats.totalPlaces++;

        if (placeCoordinates(place)) {
            stats.withCoordinates++;
        } else if (place.geonames_id) {
            // The index key of a place without GeoNames reference is its name, which Wikidata cannot resolve
            stats.withGeoNamesId++;
            stats.needsResolution++;
            stats.geonamesIdsToResolve.push(place.geonames_id);
        }
    }

    // The place index holds sending places only; the map shows receiving places as well
    const known = new Set(Object.values(data.indices.places).map(place => place.geonames_id).filter(Boolean));
    for (const place of (data.letters || []).flatMap(letter => letter.places_received || [])) {
        const id = place.geonames_id;
        if (!id || known.has(id)) continue;
        known.add(id);
        stats.totalPlaces++;
        if (placeCoordinates(place)) {
            stats.withCoordinates++;
        } else {
            stats.withGeoNamesId++;
            stats.needsResolution++;
            stats.geonamesIdsToResolve.push(id);
        }
    }

    return stats;
}

/**
 * Load coordinate cache from localStorage
 * @returns {Object} Cached coordinates
 */
function loadCache() {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (!cached) return {};

        const data = JSON.parse(cached);

        // Check if cache is expired
        if (data.timestamp) {
            const age = Date.now() - data.timestamp;
            const maxAge = CACHE_TTL_DAYS * 24 * 60 * 60 * 1000;

            if (age > maxAge) {
                localStorage.removeItem(CACHE_KEY);
                return {};
            }
        }

        return data.coordinates || {};
    } catch (error) {
        console.error('Error loading GeoNames cache:', error);
        return {};
    }
}

/**
 * Save coordinate cache to localStorage
 * @param {Object} coordinates - Coordinates to cache
 */
function saveCache(coordinates) {
    try {
        const data = {
            coordinates,
            timestamp: Date.now()
        };
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error('Error saving GeoNames cache:', error);
    }
}

/**
 * Sleep helper for rate limiting
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
