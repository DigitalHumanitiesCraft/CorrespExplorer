import { API_DEFAULTS } from './constants.js';
import { openCatalogueIndex, searchCatalogueIndex } from './catalogue-index.js';

const INVENTORY = 'https://correspsearch.net/en/data.html?view=cmiFiles';
const API = 'https://correspsearch.net/api/v2.0/tei-json.xql';
const PAGE_SIZE = 15;
const INVALID_YEAR_RANGE = 'Zwei Jahre in aufsteigender Reihenfolge eingeben.';

function element(tag, properties = {}, ...children) {
    const node = Object.assign(document.createElement(tag), properties);
    node.append(...children);
    return node;
}

function disclosureIcon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(svg.namespaceURI, 'path');
    line.setAttribute('d', path);
    svg.append(line);
    return svg;
}

function sourceURL(input) {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        throw new Error('Eine öffentliche HTTP- oder HTTPS-Adresse eingeben.');
    }
    return url;
}

function yearRange(first, last) {
    if (!first && !last) return null;
    if (!first || !last || Number(first) > Number(last)) {
        throw new Error(INVALID_YEAR_RANGE);
    }
    return String(Number(first)).padStart(4, '0') + '-01-01-' + String(Number(last)).padStart(4, '0') + '-12-31';
}

function queryOf(entry, dates) {
    const url = new URL(API);
    url.searchParams.set('c', entry.source);
    if (dates) url.searchParams.set('d', dates);
    return { url: url.href, title: entry.title, source: entry.source, provider: entry.provider };
}

/**
 * Builds the import dialog. The workspace owns loaded data and may reject onLoad.
 */
export function mountAtlasCatalog({ dialog, onLoad }) {
    const title = element('h2', { id: 'atlas-import-title' }, 'Bestand öffnen');
    const close = element('button', { type: 'button', className: 'atlas-import-close', title: 'Schließen' }, '×');
    close.setAttribute('aria-label', 'Schließen');
    const actions = element('nav', { className: 'atlas-import-modes' });
    actions.setAttribute('aria-label', 'Art des Imports');
    const panes = element('div', { className: 'atlas-import-panes' });
    const status = element('p', { className: 'atlas-import-status' });
    status.setAttribute('role', 'status');
    const layout = element('div', { className: 'atlas-import-shell' },
        element('header', { className: 'atlas-import-head' }, title, close), actions, panes, status);
    dialog.setAttribute('aria-labelledby', title.id);
    dialog.replaceChildren(layout);

    const search = element('input', { type: 'search', id: 'atlas-catalog-search', placeholder: 'z. B. Hugo Schuchardt' });
    const from = element('input', { type: 'number', min: '1', max: '9999', id: 'atlas-catalog-from' });
    const to = element('input', { type: 'number', min: '1', max: '9999', id: 'atlas-catalog-to' });
    const summary = element('p', { className: 'atlas-catalog-summary' });
    summary.setAttribute('aria-live', 'polite');
    const list = element('ul', { className: 'atlas-catalog-list' });
    list.setAttribute('aria-label', 'Gefundene Briefverzeichnisse');
    const more = element('button', { type: 'button', className: 'atlas-import-more', hidden: true }, 'Weitere anzeigen');
    const selectedSummary = element('p', { className: 'atlas-catalog-selected' });
    selectedSummary.setAttribute('aria-live', 'polite');
    const load = element('button', { type: 'submit', className: 'atlas-import-primary', disabled: true }, 'Bestände laden');
    const scope = element('p', { className: 'atlas-catalog-scope', id: 'atlas-catalog-limit' },
        'Bis zu ' + new Intl.NumberFormat('de-AT').format(API_DEFAULTS.correspSearchMaxLetters)
        + ' Nachweise je API-Abfrage. Bei großen Beständen den Zeitraum eingrenzen.');
    from.setAttribute('aria-describedby', scope.id);
    to.setAttribute('aria-describedby', scope.id);
    const yearsLabel = element('span', { hidden: true });
    const rangeLabel = element('summary', { ariaLabel: 'Zeitraum eingrenzen' },
        disclosureIcon('M4 6h16v14H4zM8 4v4m8-4v4M4 10h16'), yearsLabel);
    rangeLabel.dataset.tooltip = 'Zeitraum eingrenzen';
    const range = element('details', { className: 'atlas-catalog-range' }, rangeLabel,
        element('div', { className: 'atlas-catalog-years' },
            element('label', { htmlFor: from.id }, 'Ab Jahr', from),
            element('label', { htmlFor: to.id }, 'Bis Jahr', to)));
    const external = element('a', { href: INVENTORY, target: '_blank', rel: 'noopener noreferrer' }, 'Verzeichnis bei correspSearch');
    const help = element('details', { className: 'atlas-catalog-help' },
        element('summary', { id: 'atlas-catalog-scope', ariaLabel: 'Quelle und Abrufgrenze' },
            disclosureIcon('M12 11v5m0-8v.01M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0')),
        scope, element('p', { className: 'atlas-catalog-source' }, external));
    help.querySelector('summary').dataset.tooltip = 'Quelle und Abrufgrenze';
    const catalog = element('form', { className: 'atlas-catalog-form', id: 'atlas-import-catalog' },
        element('div', { className: 'atlas-catalog-controls' },
            element('label', { htmlFor: search.id }, 'Titel oder Datenanbieter', search), range),
        summary, list, more,
        element('div', { className: 'atlas-catalog-submit' }, help, selectedSummary, load));

    const files = element('input', { type: 'file', multiple: true, required: true, id: 'atlas-import-files-input',
        accept: '.xml,.cmif,.tei,text/xml,application/xml' });
    const fileForm = element('form', { id: 'atlas-import-files', className: 'atlas-simple-import' },
        element('label', { htmlFor: files.id }, 'CMIF- oder TEI-Dateien', files),
        element('button', { type: 'submit', className: 'atlas-import-primary' }, 'Dateien laden'));
    const address = element('input', { type: 'url', required: true, spellcheck: false, id: 'atlas-import-address' });
    const urlForm = element('form', { id: 'atlas-import-url', className: 'atlas-simple-import' },
        element('label', { htmlFor: address.id }, 'Adresse einer CMIF-Datei oder API-Abfrage', address),
        element('button', { type: 'submit', className: 'atlas-import-primary' }, 'Adresse laden'));
    panes.append(catalog, fileForm, urlForm);

    const modes = new Map([
        ['catalog', { panel: catalog, field: search, label: 'correspSearch' }],
        ['files', { panel: fileForm, field: files, label: 'Dateien' }],
        ['url', { panel: urlForm, field: address, label: 'URL' }]
    ]);
    let entries;
    let catalogueRequest;
    let launchSource;
    let currentMode;
    let opener;
    let busy = false;
    let visibleCount = PAGE_SIZE;
    const selected = new Map();

    function updateSelection() {
        const n = selected.size;
        selectedSummary.textContent = n + (n === 1 ? ' Bestand gewählt' : ' Bestände gewählt');
        load.textContent = n ? n + (n === 1 ? ' Bestand laden' : ' Bestände laden') : 'Bestände laden';
        load.disabled = n === 0 || busy;
    }

    function renderResults() {
        if (!entries) return;
        let hits = searchCatalogueIndex(entries, search.value.trim());
        const featured = selected.get(launchSource);
        if (featured) hits = [featured, ...hits.filter(entry => entry.source !== launchSource)];
        summary.textContent = hits.length ? hits.length + (hits.length === 1 ? ' Bestand' : ' Bestände') : 'Keine Bestände gefunden.';
        list.replaceChildren(...hits.slice(0, visibleCount).map(entry => {
            const checkbox = element('input', { type: 'checkbox', value: entry.source, checked: selected.has(entry.source) });
            checkbox.addEventListener('change', () => {
                if (checkbox.checked) selected.set(entry.source, entry);
                else selected.delete(entry.source);
                updateSelection();
            });
            const heading = element('strong', {}, entry.title);
            const body = element('span', { className: 'atlas-catalog-label' }, heading);
            if (entry.provider) body.append(element('small', {}, entry.provider));
            return element('li', {}, element('label', {}, checkbox, body));
        }));
        more.hidden = hits.length <= visibleCount;
    }

    async function loadCatalogue() {
        if (entries || catalogueRequest) return;
        summary.textContent = 'Bestandsverzeichnis wird geladen …';
        catalogueRequest = openCatalogueIndex();
        try {
            const data = await catalogueRequest;
            entries = data.entries;
            const date = new Date(data.retrieved);
            if (Number.isFinite(date.valueOf())) {
                external.textContent = 'Verzeichnis bei correspSearch (' +
                    new Intl.DateTimeFormat('de-AT', { dateStyle: 'medium', timeZone: 'UTC' }).format(date) + ')';
            }
            preselectSource();
            renderResults();
        } catch {
            summary.textContent = 'Der Katalog ist gerade nicht verfügbar. Das Verzeichnis bleibt bei correspSearch erreichbar.';
        } finally {
            catalogueRequest = null;
        }
    }

    function preselectSource() {
        if (!entries || !launchSource) return;
        const entry = entries.find(item => item.source === launchSource);
        if (entry) selected.set(entry.source, entry);
        updateSelection();
    }

    function setMode(mode) {
        currentMode = modes.has(mode) ? mode : 'catalog';
        for (const [name, { panel, button }] of modes) {
            panel.hidden = name !== currentMode;
            button.setAttribute('aria-pressed', name === currentMode);
        }
        if (!busy) status.textContent = '';
        modes.get(currentMode).field.focus();
        if (currentMode === 'catalog') loadCatalogue();
    }

    async function submit(form, payload) {
        if (busy) return;
        busy = true;
        form.querySelectorAll('input, button').forEach(control => { control.disabled = true; });
        for (const { button } of modes.values()) button.disabled = true;
        const task = new AbortController();
        const abort = () => task.abort();
        dialog.addEventListener('close', abort, { once: true });
        dialog.setAttribute('aria-busy', 'true');
        status.textContent = 'Die Auswahl wird geladen …';
        try {
            await onLoad({ ...payload, signal: task.signal, progress: message => { status.textContent = message; } });
            dialog.removeEventListener('close', abort);
            if (dialog.open) dialog.close();
        } catch (error) {
            status.textContent = error.message || 'Die Auswahl konnte nicht geladen werden.';
        } finally {
            dialog.removeEventListener('close', abort);
            busy = false;
            form.querySelectorAll('input, button').forEach(control => { control.disabled = false; });
            for (const { button } of modes.values()) button.disabled = false;
            dialog.removeAttribute('aria-busy');
            updateSelection();
        }
    }

    for (const [name, mode] of modes) {
        mode.button = element('button', { type: 'button' }, mode.label);
        mode.button.addEventListener('click', () => setMode(name));
        actions.append(mode.button);
    }
    for (const field of [from, to]) field.addEventListener('input', () => {
        let label = '';
        if (from.value || to.value) {
            label = !from.value || !to.value || Number(from.value) > Number(to.value)
                ? 'Prüfen' : from.value === to.value ? from.value : from.value + '–' + to.value;
        }
        yearsLabel.textContent = label;
        yearsLabel.hidden = !label;
        rangeLabel.ariaLabel = label ? 'Zeitraum ' + label : 'Zeitraum eingrenzen';
        rangeLabel.dataset.tooltip = rangeLabel.ariaLabel;
        range.classList.toggle('atlas-catalog-range--active', Boolean(from.value || to.value));
        if (status.textContent === INVALID_YEAR_RANGE &&
            ((!from.value && !to.value) || (from.value && to.value && Number(from.value) <= Number(to.value)))) {
            status.textContent = '';
        }
    });
    search.addEventListener('input', () => {
        launchSource = null;
        visibleCount = PAGE_SIZE;
        renderResults();
    });
    more.addEventListener('click', () => {
        const next = visibleCount;
        visibleCount += PAGE_SIZE;
        renderResults();
        list.children[next]?.querySelector('input')?.focus();
    });
    catalog.addEventListener('submit', event => {
        event.preventDefault();
        try {
            const dates = yearRange(from.value, to.value);
            if (selected.size) submit(catalog, { queries: [...selected.values()].map(entry => queryOf(entry, dates)) });
        } catch (error) {
            status.textContent = error.message;
            range.open = true;
            (!from.value ? from : to).focus();
        }
    });
    fileForm.addEventListener('submit', event => {
        event.preventDefault();
        if (files.files.length) submit(fileForm, { files: [...files.files] });
    });
    urlForm.addEventListener('submit', event => {
        event.preventDefault();
        try {
            const url = sourceURL(address.value);
            if (url.hostname === 'correspsearch.net' && url.pathname === '/api/v2.0/tei-xml.xql') {
                url.pathname = '/api/v2.0/tei-json.xql';
            }
            submit(urlForm, { queries: [{ url: url.href }] });
        } catch {
            status.textContent = 'Eine öffentliche HTTP- oder HTTPS-Adresse eingeben.';
            address.focus();
        }
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { if (opener instanceof HTMLElement) opener.focus(); });

    return {
        open(mode = 'catalog', { query, source } = {}) {
            if (mode === 'catalog' && (query != null || source != null)) {
                search.value = typeof query === 'string' ? query.trim() : '';
                launchSource = typeof source === 'string' ? source : null;
                visibleCount = PAGE_SIZE;
                preselectSource();
                renderResults();
            }
            if (!dialog.open) {
                opener = document.activeElement;
                dialog.showModal();
            }
            setMode(mode);
        }
    };
}
