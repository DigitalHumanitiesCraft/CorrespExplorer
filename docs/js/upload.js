// Import of letter data in the explorer: files, a web address, a hit of the search for published
// letters (collection-search.js), files dropped on the page and a file list (?files=). The dialog
// "Briefdaten öffnen" takes the source and says what went wrong, the dialog "Bestand öffnen" shows
// the counts and offers additions before the data open.

import { fetchListedFiles } from './corpus-list.js';
import { addTableCoordinates, datasetImportNotices, importCMIF, parseCMIFFiles } from './cmif-parser.js';
import { saveDataset } from './session-dataset.js';
import { isCorrespSearchUrl } from './correspsearch-api.js';
import { summarizeCorpus } from './research-paths.js';
import { enrichPersonsBatch } from './wikidata-enrichment.js';
import { resolveGeoNamesCoordinates, applyCoordinatesToData, analyzeCoordinateNeeds } from './geonames-enrichment.js';
import { openModal, isAllowedJsonPath, letterParties } from './utils.js';
import { LETTER_FEATURES } from './constants.js';

const DEFAULT_PAGE = 'explore.html?json=data/hsa-letters.json&view=overview';

const dataModal = document.getElementById('data-modal');
const configModal = document.getElementById('config-modal');
const fileInput = document.getElementById('file-input');
const urlInput = document.getElementById('url-input');
const errorMessage = document.getElementById('error-message');
const loadingState = document.getElementById('loading-state');

// Read before explore.js writes the address anew
const startParams = new URLSearchParams(location.search);
// A file list is the dataset of the page itself, so without it there is nothing behind the dialog
const fileList = startParams.get('files');

// Pending data for configuration
let pendingData = null;
let pendingSourceInfo = null;

// Aborted when the dialog closes, so a running enrichment neither redirects nor touches cleared state
let enrichmentController = null;
let sourceController = null;
// The search module, loaded with the first opening of the dialog
let collectionSearch = null;
// Enter pressed before that module could answer it
let searchSubmitted = false;

init();

function init() {
    document.getElementById('open-data').addEventListener('click', openDataDialog);
    document.getElementById('file-choose').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
        const files = [...fileInput.files];
        // Without the reset, choosing the same file again fires no change event
        fileInput.value = '';
        if (files.length) processFiles(files);
    });
    document.getElementById('url-form').addEventListener('submit', event => {
        event.preventDefault();
        loadUrl(urlInput.value.trim());
    });
    // Bound here and not in the search module, or an early Enter would send the form and leave the page
    document.getElementById('collection-search').addEventListener('submit', event => {
        event.preventDefault();
        searchSubmitted = true;
    });
    // The message belongs to the way in that failed, not to a search begun after it
    document.getElementById('collection-search').addEventListener('input', hideError);
    dataModal.addEventListener('close', () => {
        searchSubmitted = false;
        sourceController?.abort();
        hideLoading();
        collectionSearch?.then(search => search?.resetCollectionSearch());
        leaveWithoutDataset();
    });

    document.getElementById('config-skip-btn').addEventListener('click', handleConfigSkip);
    document.getElementById('config-start-btn').addEventListener('click', handleConfigStart);
    configModal.addEventListener('close', () => {
        discardPending();
        leaveWithoutDataset();
    });
    acceptDroppedFiles();
    // After explore.js has set up the keyboard of the dialogs, which only notices what opens later
    document.addEventListener('DOMContentLoaded', openFromAddress, { once: true });
}

// ?files= names a holding of many files, ?notice= says why a shared link did not open
function openFromAddress() {
    if (fileList !== null) {
        loadFileList(fileList, { view: startParams.get('view'), feat: startParams.get('feat') });
    } else if (startParams.get('notice') === 'dataset-missing') {
        // explore.js sends links here whose dataset lay only in the sender's tab
        openDataDialog();
        showError('Der Link gehört zu Briefdaten, die nur im Browser der teilenden Person geöffnet waren. Öffnen Sie dieselbe Datei hier, um sie zu sehen.');
    }
}

function openDataDialog() {
    hideError();
    openModal(dataModal);
    collectionSearch ??= import('./collection-search.js').then(search => {
        search.connectCollectionSearch(loadUrl, searchSubmitted);
        return search;
    }).catch(error => {
        console.error('Collection search not loaded:', error);
        // The other two ways in stay usable; the next opening tries again
        collectionSearch = null;
    });
}

function leaveWithoutDataset() {
    if (fileList !== null) location.replace(DEFAULT_PAGE);
}

// Files dropped anywhere on the page. A dragged text or link keeps the behaviour of the browser.
function acceptDroppedFiles() {
    const mark = on => document.body.classList.toggle('drag-over', on);
    const carriesFiles = event => event.dataTransfer?.types.includes('Files');
    document.addEventListener('dragover', event => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        mark(true);
    });
    document.addEventListener('dragleave', event => {
        if (!event.relatedTarget) mark(false);
    });
    document.addEventListener('drop', event => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        mark(false);
        if (event.dataTransfer.files.length) processFiles([...event.dataTransfer.files]);
    });
}

/**
 * @param {string} url
 * @param {string} [name] - what a search hit is called; an address of one's own is its own name
 */
async function loadUrl(url, name = null) {
    if (!isWebAddress(url)) {
        showError('Bitte geben Sie eine vollständige Webadresse ein, die mit https:// beginnt.');
        urlInput.focus();
        return;
    }

    const isApi = isCorrespSearchUrl(url);
    await runSourceImport(isApi ? 'Briefe werden von correspSearch geladen' : 'Die Datei wird geladen',
        signal => importCMIF(url, (loaded, total) => {
            if (!signal.aborted) updateLoadingText(total ? `Briefe werden geladen, ${loaded} von ${total}` : `Briefe werden geladen, bisher ${loaded}`);
        }, { signal }),
        (data, signal) => {
            if (name) data.meta.title = name;
            return showConfigDialog(data, { type: isApi ? 'correspsearch' : 'url', source: url, name }, signal);
        });
}

/**
 * Load an edition published as many files from a file list: a JSON document under data/ with
 * {"files": ["a.xml", ...]}, names relative to the list. The path obeys the same rule as ?json=,
 * and a file name may not leave the folder of the list.
 */
async function loadFileList(listPath, { view = null, feat = null } = {}) {
    if (!isAllowedJsonPath(listPath)) {
        openDataDialog();
        showError('Die Dateiliste muss ein relativer Pfad unter data/ mit der Endung .json sein.');
        return;
    }
    await runSourceImport('Die Dateiliste wird geladen', async signal => {
        const hashes = [];
        const { texts, names, skipped } = await fetchListedFiles(listPath, (done, total) => {
            if (!signal.aborted) updateLoadingText(`Dateien werden geladen, ${done} von ${total}`);
        }, { signal, keepPartial: true, onBytes: async bytes => {
            if (crypto.subtle) hashes.push(await digestHex(bytes));
        } });
        const data = await parseCMIFFiles(texts, null, names, { signal, forImport: true, skippedFiles: skipped });
        const identity = await fileIdentity(hashes, data.meta.files.skipped.length);
        return { data, identity };
    }, ({ data, identity }, signal) => showConfigDialog(data, {
        type: 'file', identity, source: `${data.meta.title} (${data.meta.files.loaded} Dateien)`, view, feat
    }, signal));
}

async function runSourceImport(label, load, show) {
    sourceController?.abort();
    const request = new AbortController();
    sourceController = request;
    // A second source replaces one that waits in the dialog with the counts
    if (pendingData) {
        discardPending();
        configModal.classList.add('hidden');
    }
    openDataDialog();
    showLoading(label);
    try {
        const data = await load(request.signal);
        request.signal.throwIfAborted();
        await show(data, request.signal);
    } catch (error) {
        if (request.signal.aborted) return;
        hideLoading();
        // A bare status from the server gets the sentence it lacks
        showError(error.message.startsWith('HTTP') ? `Der Server antwortet mit ${error.message}.` : error.message);
    } finally {
        if (sourceController === request) sourceController = null;
    }
}

// A file name is not a version. Preserve order and multiplicity for multi-file imports.
async function digestHex(bytes) {
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(hash)].map(n => n.toString(16).padStart(2, '0')).join('');
}

async function fileIdentity(hashes, partial) {
    if (partial || !hashes.length) return 'session:' + crypto.getRandomValues(new Uint32Array(4)).join('-');
    if (hashes.length === 1) return 'sha256:' + hashes[0];
    return 'set-sha256:' + await digestHex(new TextEncoder().encode(hashes.join(':')));
}

async function processFiles(files) {
    files = Array.from(files);
    const singleFile = files.length === 1;
    await runSourceImport(singleFile ? `${files[0].name} wird gelesen` : `${files.length} Dateien werden gelesen`,
        signal => singleFile ? importCMIF(files[0], null, { signal }) : parseCMIFFiles(files, (done, total) => {
            if (!signal.aborted && (done % 10 === 0 || done === total)) updateLoadingText(`Dateien werden gelesen, ${done} von ${total}`);
        }, null, { signal, forImport: true }),
        async (data, signal) => {
            const hashes = [];
            if (crypto.subtle) {
                for (const file of files) {
                    signal.throwIfAborted();
                    hashes.push(await digestHex(await file.arrayBuffer()));
                }
            }
            const identity = await fileIdentity(hashes, data.meta.files?.skipped?.length);
            signal.throwIfAborted();
            return showConfigDialog(data, {
                type: 'file', identity, source: singleFile ? files[0].name : `${data.meta.title} (${data.meta.files.loaded} Dateien)`
            }, signal);
        });
}

// Show configuration dialog
async function showConfigDialog(data, sourceInfo, signal) {
    await addTableCoordinates(data);
    signal?.throwIfAborted();
    hideLoading();
    // Without the close event, which would abort this very import
    dataModal.classList.add('hidden');
    collectionSearch?.then(search => search?.resetCollectionSearch());
    pendingData = data;
    pendingSourceInfo = sourceInfo;

    const coordStats = analyzeCoordinateNeeds(data);

    // Count entities
    const letterCount = data.letters?.length || 0;
    // Counted like the explorer's overview, so the dialog and the explorer show the same figures
    const corpus = summarizeCorpus(data.letters || [], data.indices);
    const personCount = corpus.persons.size;
    const placeCount = corpus.places.size;
    const enrichableCount = extractEnrichablePersons(data.letters || []).length;

    // Update modal content
    document.getElementById('config-source').textContent = sourceInfo?.name || sourceInfo?.source || data.meta?.title || '';
    // A correspSearch query above the letter cap loads only its first pages
    document.getElementById('config-letters-count').textContent = data.meta?.truncated && data.meta.total_hits
        ? `${letterCount.toLocaleString('de-DE')} von ${data.meta.total_hits.toLocaleString('de-DE')}`
        : letterCount.toLocaleString('de-DE');
    document.getElementById('config-persons-count').textContent = personCount.toLocaleString('de-DE');
    document.getElementById('config-places-count').textContent = placeCount.toLocaleString('de-DE');
    const notices = datasetImportNotices(data);
    const importStatus = document.getElementById('config-import-status');
    importStatus.textContent = notices.join(' ');
    importStatus.classList.toggle('hidden', notices.length === 0);

    // Coordinate enrichment option
    const coordOption = document.getElementById('config-option-coordinates');
    const coordInfo = document.getElementById('enrich-coordinates-info');
    const coordCheckbox = document.getElementById('enrich-coordinates');

    // The hidden class is the only visibility switch (display:none !important in base.css)
    coordOption.classList.toggle('hidden', coordStats.needsResolution === 0);
    if (coordStats.needsResolution > 0) {
        coordInfo.textContent = `${countOf(coordStats.needsResolution, 'Ort', 'Orte')} noch ohne Koordinaten`;
        coordCheckbox.disabled = false;
        coordCheckbox.checked = true;
    }

    // Person enrichment option
    document.getElementById('enrich-persons-info').textContent = `${countOf(enrichableCount, 'Person', 'Personen')} mit Normdaten, auch später einzeln im Eintrag der Person ladbar`;

    // Disable person enrichment if no enrichable persons
    const personsCheckbox = document.getElementById('enrich-persons');
    if (enrichableCount === 0) {
        personsCheckbox.checked = false;
        personsCheckbox.disabled = true;
    } else {
        personsCheckbox.disabled = false;
        // Each person is a request of its own, and the entry of a person loads them on demand
        personsCheckbox.checked = false;
    }

    // How long the chosen additions take, said before the start and for every choice
    const startBtn = document.getElementById('config-start-btn');
    const showDuration = () => {
        const places = coordStats.needsResolution > 0 && coordCheckbox.checked ? coordStats.needsResolution : 0;
        const persons = personsCheckbox.checked ? enrichableCount : 0;
        const duration = document.getElementById('config-duration');
        startBtn.disabled = !places && !persons;
        duration.classList.toggle('hidden', startBtn.disabled);
        const seconds = estimateSeconds(places, persons);
        duration.textContent = `Dauert ${durationText(seconds)}.${seconds >= 60 ? ' Der Bestand lässt sich währenddessen jederzeit ohne Ergänzung öffnen.' : ''}`;
    };
    coordCheckbox.onchange = showDuration;
    personsCheckbox.onchange = showDuration;
    showDuration();

    resetConfigProgress();
    openModal(configModal);
}

const countOf = (n, one, many) => `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`;

// Wikidata answers places in batches of 50 with a pause between them, persons one by one,
// measured at about a second each with the archive of Constance de Salm
function estimateSeconds(places, persons) {
    return Math.ceil(places / 50) * 3 + persons;
}

export function durationText(seconds) {
    if (seconds < 10) return 'wenige Sekunden';
    if (seconds < 60) return 'weniger als eine Minute';
    const minutes = Math.round(seconds / 60);
    return minutes === 1 ? 'etwa eine Minute' : `etwa ${minutes} Minuten`;
}

// Back to the options view: progress hidden, action buttons shown
function resetConfigProgress() {
    document.getElementById('config-progress').classList.add('hidden');
    document.getElementById('config-progress-fill').style.width = '0%';
    document.getElementById('config-start-btn').classList.remove('hidden');
}

// Closing also cancels a running enrichment; its results are discarded
function discardPending() {
    enrichmentController?.abort();
    enrichmentController = null;
    resetConfigProgress();
    pendingData = null;
    pendingSourceInfo = null;
}

// Skip enrichment and go directly to visualization
function handleConfigSkip() {
    if (!pendingData) return;
    enrichmentController?.abort();
    enrichmentController = new AbortController();
    finalizeAndRedirect(pendingData, pendingSourceInfo, enrichmentController.signal);
}

// Start enrichment process
async function handleConfigStart() {
    if (!pendingData) return;

    // Local copies: closing the dialog clears the pending state while the requests below await
    const data = pendingData;
    const sourceInfo = pendingSourceInfo;
    enrichmentController?.abort();
    const controller = new AbortController();
    enrichmentController = controller;
    const { signal } = controller;

    const shouldEnrichCoords = document.getElementById('enrich-coordinates')?.checked;
    const shouldEnrichPersons = document.getElementById('enrich-persons')?.checked;

    if (!shouldEnrichCoords && !shouldEnrichPersons) {
        await finalizeAndRedirect(data, sourceInfo, signal);
        return;
    }

    // The way in without additions stays open while they load
    document.getElementById('config-start-btn').classList.add('hidden');
    document.getElementById('config-progress').classList.remove('hidden');

    const progressFill = document.getElementById('config-progress-fill');
    const progressText = document.getElementById('config-progress-text');

    // Step 1: Enrich coordinates (if requested)
    if (shouldEnrichCoords) {
        const coordStats = analyzeCoordinateNeeds(data);

        if (coordStats.needsResolution > 0) {
            try {
                progressText.textContent = 'Koordinaten werden geladen';

                const coordinates = await resolveGeoNamesCoordinates(
                    coordStats.geonamesIdsToResolve,
                    (loaded, total) => {
                        if (signal.aborted) return;
                        const percent = Math.round((loaded / total) * 50); // First 50% of progress
                        progressFill.style.width = `${percent}%`;
                        progressText.textContent = `Koordinaten ${loaded.toLocaleString('de-DE')} von ${total.toLocaleString('de-DE')} Orten`;
                    },
                    signal
                );
                if (signal.aborted) return;

                applyCoordinatesToData(data, coordinates);
                progressText.textContent = `${Object.keys(coordinates).length} Orte mit Koordinaten`;

            } catch (error) {
                if (signal.aborted) return;
                console.warn('Coordinate enrichment failed:', error);
                progressText.textContent = 'Koordinaten nicht erreichbar, der Bestand öffnet sich ohne sie';
            }

            await new Promise(resolve => setTimeout(resolve, 500));
            if (signal.aborted) return;
        }
    }

    // Step 2: Enrich persons (if requested)
    if (shouldEnrichPersons) {
        const persons = extractEnrichablePersons(data.letters || []);

        if (persons.length > 0) {
            try {
                const baseProgress = shouldEnrichCoords ? 50 : 0;

                const personsStart = performance.now();
                const enrichedMap = await enrichPersonsBatch(persons, (current, total) => {
                    if (signal.aborted) return;
                    const percent = baseProgress + Math.round((current / total) * (100 - baseProgress));
                    progressFill.style.width = `${percent}%`;
                    progressText.textContent = `Lebensdaten ${current.toLocaleString('de-DE')} von ${total.toLocaleString('de-DE')} Personen${current > 5 && total - current > 20 ? `, noch ${durationText((total - current) * (performance.now() - personsStart) / (current - 1) / 1000)}` : ''}`;
                }, signal);
                if (signal.aborted) return;

                // Store enrichment data in session storage for use by explore.js
                if (enrichedMap.size > 0) {
                    const enrichmentData = {};
                    enrichedMap.forEach((entry, authorityId) => {
                        enrichmentData[authorityId] = entry;
                    });
                    sessionStorage.setItem('person-enrichment', JSON.stringify(enrichmentData));
                }

                progressText.textContent = `${enrichedMap.size} Personen ergänzt`;

            } catch (error) {
                if (signal.aborted) return;
                console.warn('Person enrichment failed:', error);
                progressText.textContent = 'Lebensdaten nicht erreichbar, der Bestand öffnet sich ohne sie';
            }

            await new Promise(resolve => setTimeout(resolve, 500));
            if (signal.aborted) return;
        }
    }

    await finalizeAndRedirect(data, sourceInfo, signal);
}

// Store data and redirect to visualization
async function finalizeAndRedirect(data, sourceInfo, signal) {
    const storedData = {
        ...data,
        sourceInfo,
        loadedAt: new Date().toISOString()
    };

    try {
        await saveDataset(storedData, signal);
        if (signal.aborted) return;
    } catch (e) {
        if (signal.aborted) return;
        console.error('Could not store dataset in sessionStorage:', e);
        discardPending();
        configModal.classList.add('hidden');
        openDataDialog();
        showError(`Der Bestand ist mit ${(data.letters?.length || 0).toLocaleString('de-DE')} Briefen zu groß für den Speicher dieses Browsers. Öffnen Sie einen kleineren Ausschnitt.`);
        return;
    }

    // The overview unless the address of a file list asked for a view (and a feature filter). The
    // explorer checks the view against the holding (view-address.js)
    const params = new URLSearchParams();
    params.set('view', sourceInfo?.view || 'overview');
    const features = (sourceInfo?.feat || '').split(',').filter(key => LETTER_FEATURES.some(f => f.key === key));
    if (features.length) params.set('feat', features.join(','));
    window.location.href = `explore.html?${params.toString()}`;
}

// Persons with a GND or VIAF ID, the authorities the Wikidata lookup supports
function extractEnrichablePersons(letters) {
    const persons = new Map();
    letters.forEach(letter => {
        letterParties(letter).forEach(person => {
            if (person?.id && person?.authority && ['gnd', 'viaf'].includes(person.authority)) {
                if (!persons.has(person.id)) {
                    persons.set(person.id, {
                        name: person.name,
                        authority: person.authority,
                        authorityId: person.id
                    });
                }
            }
        });
    });
    return Array.from(persons.values());
}

function showLoading(text) {
    updateLoadingText(text);
    loadingState.classList.remove('hidden');
}

function hideLoading() {
    loadingState.classList.add('hidden');
}

function updateLoadingText(text) {
    document.getElementById('loading-text').textContent = text;
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
}

function hideError() {
    errorMessage.classList.add('hidden');
    errorMessage.textContent = '';
}

function isWebAddress(string) {
    try {
        return /^https?:$/.test(new URL(string).protocol);
    } catch {
        return false;
    }
}
