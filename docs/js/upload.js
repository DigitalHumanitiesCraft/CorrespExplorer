import { fetchListedFiles } from './corpus-list.js';
// Upload Component - Handles CMIF file upload and URL loading
// Parses CMIF-XML and stores data for visualization

import { addTableCoordinates, datasetImportNotices, importCMIF, parseCMIFFiles } from './cmif-parser.js';
import { saveDataset } from './session-dataset.js';
import { isCorrespSearchUrl } from './correspsearch-api.js';
import { summarizeCorpus } from './research-paths.js';
import { enrichPersonsBatch } from './wikidata-enrichment.js';
import { resolveGeoNamesCoordinates, applyCoordinatesToData, analyzeCoordinateNeeds } from './geonames-enrichment.js';
import { openModal, closeModal, enableModalKeyboard, isAllowedJsonPath } from './utils.js';
import { VIEWS, LETTER_FEATURES } from './constants.js';
import { initStartFigure, showOwnDataset } from './start-figures.js';

// DOM Elements
let uploadZone, fileInput, urlInput, urlSubmit;
let errorMessage, loadingState, loadingText;
let datasetCards;

// Config modal elements
let configModal;

// Pending data for configuration
let pendingData = null;
let pendingSourceInfo = null;

// Aborted when the dialog closes, so a running enrichment neither redirects nor touches cleared state
let enrichmentController = null;
let sourceController = null;

// The element that started loading; it is hidden while loading, so focus returns to it explicitly
let lastTrigger = null;

// verification/serve_local_corpus.py mounts a corpus under data/local and binds to the loopback
// interface only, so the file list can exist only on a loopback host
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// Initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

async function init() {
    // Cache DOM elements
    uploadZone = document.getElementById('upload-zone');
    fileInput = document.getElementById('file-input');
    urlInput = document.getElementById('url-input');
    urlSubmit = document.getElementById('url-submit');
    errorMessage = document.getElementById('error-message');
    loadingState = document.getElementById('loading-state');
    loadingText = document.getElementById('loading-text');
    datasetCards = document.querySelectorAll('.dataset-card');
    if (!uploadZone) {
        fileInput.addEventListener('change', async () => {
            const files = [...fileInput.files];
            fileInput.value = '';
            if (!files.length) return;
            lastTrigger = fileInput;
            fileInput.disabled = true;
            try {
                if (!configModal) {
                    const response = await fetch('index.html');
                    if (!response.ok) throw new Error('Importdialog konnte nicht geladen werden.');
                    const template = new DOMParser().parseFromString(await response.text(), 'text/html');
                    configModal = document.importNode(template.getElementById('config-modal'), true);
                    document.body.append(configModal);
                    bindConfigModal();
                }
                await processFiles(files);
            } catch (error) {
                showError(error.message);
            } finally {
                fileInput.disabled = false;
            }
        });
        return;
    }
    const preview = document.getElementById('classic-preview');
    const startParams = new URLSearchParams(location.search);
    let figureReady = false;
    function openPreview() {
        if (figureReady || !preview.open) return;
        figureReady = true;
        showLocalDataset();
        initStartFigure({ openOwn: (view, feat) => openOwnData(view, feat) });
    }
    preview.addEventListener('toggle', openPreview);
    const previewLink = location.hash === '#classic-preview' ||
        ['dataset', 'letter', 'demo'].some(key => startParams.has(key));
    preview.open = previewLink || startParams.has('files') || startParams.has('notice');
    openPreview();
    if (previewLink && !startParams.has('files')) {
        requestAnimationFrame(() => preview.scrollIntoView({ block: 'start' }));
    }
    document.getElementById('own-open').addEventListener('click', () => openOwnData());

    // Config modal
    configModal = document.getElementById('config-modal');

    setupEventListeners();
    enableModalKeyboard();

    if (startParams.get('files')) {
        // The figure links a view of a local edition through here, so view and feat pass on
        loadFileList(startParams.get('files'), { view: startParams.get('view'), feat: startParams.get('feat') });
    } else if (startParams.get('notice') === 'dataset-missing') {
        // explore.html sends links here whose dataset lay only in the sender's tab
        showError('Der Link gehört zu einem Datensatz, der nur im Browser der teilenden Person geladen war (eigene Datei oder correspSearch-Abfrage). Laden Sie den Datensatz hier erneut.');
    }
}

function setupEventListeners() {
    // File input change
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    uploadZone.addEventListener('dragover', handleDragOver);
    uploadZone.addEventListener('dragleave', handleDragLeave);
    uploadZone.addEventListener('drop', handleDrop);

    // The drop zone is the <label> of the file input, so a click opens the picker without a handler

    // URL submit
    urlSubmit.addEventListener('click', handleUrlSubmit);
    urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleUrlSubmit();
        }
    });

    // Dataset cards
    datasetCards.forEach(card => {
        card.addEventListener('click', () => handleDatasetSelect(card));
        // A native button activates on Enter and Space by itself; a role="button" element needs it
        if (card.tagName !== 'BUTTON') {
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleDatasetSelect(card);
                }
            });
        }
    });

    bindConfigModal();
}

function bindConfigModal() {
    if (configModal) {
        const closeBtn = configModal.querySelector('.modal-close');
        const skipBtn = document.getElementById('config-skip-btn');
        const startBtn = document.getElementById('config-start-btn');

        if (closeBtn) closeBtn.addEventListener('click', hideConfigModal);
        if (skipBtn) skipBtn.addEventListener('click', handleConfigSkip);
        if (startBtn) startBtn.addEventListener('click', handleConfigStart);

        configModal.addEventListener('click', (e) => {
            if (e.target === configModal) hideConfigModal();
        });
    }
}

// Drag and drop handlers
function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        lastTrigger = fileInput;
        processFiles([...files]);
    }
}

// File select handler
function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        lastTrigger = fileInput;
        processFiles([...files]);
    }
    // Without the reset, choosing the same file again fires no change event
    e.target.value = '';
}

// URL submit handler
async function handleUrlSubmit() {
    const url = urlInput.value.trim();
    lastTrigger = urlInput;

    if (!url) {
        showError('Bitte geben Sie eine URL ein.');
        return;
    }

    if (!isValidUrl(url)) {
        showError('Bitte geben Sie eine gültige URL ein.');
        return;
    }

    const isApi = isCorrespSearchUrl(url);
    await runSourceImport(isApi ? 'Lade von correspSearch API...' : 'Lade CMIF von URL...',
        signal => importCMIF(url, (loaded, total) => {
            if (!signal.aborted) updateLoadingText(total ? `Lade Briefe... ${loaded} von ${total}` : `Lade Briefe... ${loaded}`);
        }, { signal }),
        (data, signal) => presentDataset(data, { type: isApi ? 'correspsearch' : 'url', source: url }, signal));
}

// A corpus mounted under data/local appears as a choice of the figure where its file list
// exists. The published site carries no such list and is never served from a loopback host, so
// it does not ask for the list and the choice stays hidden there.
async function showLocalDataset() {
    const card = document.getElementById('local-dataset');
    const choice = document.getElementById('local-dataset-choice');
    if (!card || !choice || !LOOPBACK_HOSTS.has(window.location.hostname)) return;
    try {
        const response = await fetch(card.dataset.files);
        if (!response.ok) return;
        const files = (await response.json())?.files;
        if (!Array.isArray(files) || files.length === 0) return;
        choice.classList.remove('hidden');
    } catch {
        // No local corpus: the choice stays hidden
    }
}

// Dataset card handler: a card names either a file list (data-files) or pre-processed JSON (data-json)
async function handleDatasetSelect(card) {
    lastTrigger = card;
    hideError();
    // An edition published as many files, named by a file list
    if (card.dataset.files) return loadFileList(card.dataset.files);
    const jsonUrl = card.dataset.json;
    if (jsonUrl) {
        // Pre-processed JSON goes to explore.html by path, which bypasses the sessionStorage size limit
        const params = new URLSearchParams();
        params.set('json', jsonUrl);
        params.set('view', 'overview');
        window.location.href = `explore.html?${params.toString()}`;
    }
}

/**
 * Load an edition published as many files from a file list: a JSON document under data/ with
 * {"files": ["a.xml", ...]}, names relative to the list. The path obeys the same rule as ?json=,
 * and a file name may not leave the folder of the list.
 */
async function loadFileList(listPath, { view = null, feat = null } = {}) {
    if (!isAllowedJsonPath(listPath)) {
        showError('Die Dateiliste muss ein relativer Pfad unter data/ mit der Endung .json sein.');
        return;
    }
    await runSourceImport('Lade Dateiliste...', async signal => {
        const hashes = [];
        const { texts, names, skipped } = await fetchListedFiles(listPath, (done, total) => {
            if (!signal.aborted) updateLoadingText(`Lade Dateien... ${done} von ${total}`);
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
    hideError();
    showLoading(label);
    try {
        const data = await load(request.signal);
        request.signal.throwIfAborted();
        await show(data, request.signal);
    } catch (error) {
        if (request.signal.aborted) return;
        showError(`Fehler beim Laden: ${error.message}`);
        hideLoading();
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
    await runSourceImport(singleFile ? `Verarbeite ${files[0].name}...` : `Verarbeite ${files.length} Dateien...`,
        signal => singleFile ? importCMIF(files[0], null, { signal }) : parseCMIFFiles(files, (done, total) => {
            if (done % 10 === 0 || done === total) updateLoadingText(`Verarbeite Dateien... ${done} von ${total}`);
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
            return presentDataset(data, {
                type: 'file', identity, source: singleFile ? files[0].name : `${data.meta.title} (${data.meta.files.loaded} Dateien)`
            }, signal);
        });
}

// One's own data, once read: the figure takes them as a further choice and shows which parts of
// the model they fill; the dialog that leads into the explorer opens at once as before, and
// "Im Explorer öffnen" brings it back after it was closed
let ownData = null;

async function presentDataset(data, sourceInfo, signal) {
    await showConfigDialog(data, sourceInfo, signal);
    signal?.throwIfAborted();
    ownData = { data, sourceInfo };
    try {
        if (uploadZone) showOwnDataset(data, ownName(data, sourceInfo));
    } catch (error) {
        // The figure is an addition; the way into the explorer must not depend on it.
        console.error('Start figure could not show the loaded data:', error);
    }
}

// The name of one's own holding in the choice: the title of the file, else its name or address
function ownName(data, sourceInfo) {
    const name = (data.meta?.title || sourceInfo?.source || 'Eigene Daten').trim();
    return name.length > 40 ? `${name.slice(0, 39)}…` : name;
}

function openOwnData(view = null, feat = null) {
    if (!ownData) return;
    lastTrigger = document.activeElement;
    showConfigDialog(ownData.data, { ...ownData.sourceInfo, view, feat });
}

// Show configuration dialog
async function showConfigDialog(data, sourceInfo, signal) {
    await addTableCoordinates(data);
    signal?.throwIfAborted();
    hideLoading();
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
export function estimateSeconds(places, persons) {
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
function hideConfigModal() {
    enrichmentController?.abort();
    enrichmentController = null;

    closeModal(configModal);
    resetConfigProgress();

    pendingData = null;
    pendingSourceInfo = null;

    if (lastTrigger?.isConnected) lastTrigger.focus();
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

    // Local copies: hideConfigModal clears the pending state while the requests below await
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
        showError(`Datensatz zu groß für Browser-Speicher (${data.letters?.length || 0} Briefe). Bitte verwenden Sie einen kleineren Datensatz oder das vorprozessierte HSA.`);
        hideConfigModal();
        return;
    }

    // The overview unless a link of the start figure asked for a view (and a feature filter); both
    // values are checked against the known lists
    const params = new URLSearchParams();
    params.set('view', VIEWS.includes(sourceInfo?.view) ? sourceInfo.view : 'overview');
    const features = (sourceInfo?.feat || '').split(',').filter(key => LETTER_FEATURES.some(f => f.key === key));
    if (features.length) params.set('feat', features.join(','));
    window.location.href = `explore.html?${params.toString()}`;
}

// Persons with a GND or VIAF ID, the authorities the Wikidata lookup supports
function extractEnrichablePersons(letters) {
    const persons = new Map();
    letters.forEach(letter => {
        [letter.sender, ...(letter.recipients || [letter.recipient])].forEach(person => {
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

// UI helpers: the entries give way to the loading state, switched by the hidden class
function setInputSectionsHidden(hidden) {
    document.querySelectorAll('.figure-bar, .model').forEach(el => el.classList.toggle('hidden', hidden));
}

function showLoading(text) {
    loadingState.classList.add('active');
    setInputSectionsHidden(true);
    if (text) {
        loadingText.textContent = text;
    }
}

function hideLoading() {
    loadingState.classList.remove('active');
    setInputSectionsHidden(false);
}

function updateLoadingText(text) {
    loadingText.textContent = text;
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('active');
}

function hideError() {
    errorMessage.classList.remove('active');
    errorMessage.textContent = '';
}

function isValidUrl(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
}
