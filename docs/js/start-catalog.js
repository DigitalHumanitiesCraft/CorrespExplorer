import { openCatalogueIndex, searchCatalogueIndex } from './catalogue-index.js';

const form = document.getElementById('start-catalogue');
const input = document.getElementById('start-catalogue-query');
const list = document.getElementById('start-catalogue-options');
const status = document.getElementById('start-catalogue-status');
const limit = 6;
let index;
let loadState = 'idle';
let dismissed = false;
let options = [];
let active = -1;

function setActive(next) {
    list.children[active]?.setAttribute('aria-selected', 'false');
    active = next;
    if (active < 0) {
        input.removeAttribute('aria-activedescendant');
        return;
    }
    const option = list.children[active];
    option.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
}

function closeSuggestions() {
    setActive(-1);
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
}

function openResult(entry) {
    const url = new URL(form.action);
    url.searchParams.set('import', 'catalog');
    url.searchParams.set('q', input.value.trim());
    url.searchParams.set('catalogSource', entry.source);
    location.assign(url);
}

function renderSuggestions() {
    closeSuggestions();
    const query = input.value.trim();
    if (dismissed || query.length < 2 || document.activeElement !== input) {
        status.textContent = '';
        return;
    }
    if (!index) {
        status.textContent = loadState === 'loading'
            ? 'Bestandsverzeichnis wird geladen …'
            : 'Das Verzeichnis ist gerade nicht verfügbar. Öffnen Sie den Katalog, um es erneut zu versuchen.';
        return;
    }
    const matches = searchCatalogueIndex(index, query);
    options = matches.slice(0, limit);
    list.replaceChildren(...options.map((entry, position) => {
        const option = document.createElement('li');
        option.id = 'start-catalogue-option-' + position;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        const title = document.createElement('strong');
        title.textContent = entry.title;
        option.append(title);
        if (entry.provider) {
            const provider = document.createElement('small');
            provider.textContent = entry.provider;
            option.append(provider);
        }
        option.addEventListener('click', () => openResult(entry));
        return option;
    }));
    status.textContent = matches.length === 0 ? 'Keine Bestände gefunden.'
        : matches.length > options.length ? options.length + ' von ' + matches.length + ' Vorschlägen.'
            : matches.length + (matches.length === 1 ? ' Vorschlag.' : ' Vorschläge.');
    list.hidden = options.length === 0;
    input.setAttribute('aria-expanded', String(!list.hidden));
}

function ensureIndex() {
    if (loadState !== 'idle') return;
    loadState = 'loading';
    openCatalogueIndex().then(value => {
        index = value.entries;
        loadState = 'ready';
    }).catch(() => {
        // The form and browse link still reach the catalogue when the suggestions fail.
        loadState = 'error';
    }).finally(renderSuggestions);
}

input.setAttribute('role', 'combobox');
input.setAttribute('aria-autocomplete', 'list');
input.setAttribute('aria-controls', list.id);
input.setAttribute('aria-expanded', 'false');
input.addEventListener('input', () => {
    dismissed = false;
    ensureIndex();
    renderSuggestions();
});
input.addEventListener('focus', () => {
    dismissed = false;
    if (loadState === 'error') loadState = 'idle';
    ensureIndex();
    renderSuggestions();
});
input.addEventListener('blur', () => {
    closeSuggestions();
    status.textContent = '';
});

list.addEventListener('mousedown', event => event.preventDefault());
input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && (!list.hidden || loadState === 'loading')) {
        event.preventDefault();
        dismissed = true;
        closeSuggestions();
        status.textContent = '';
        return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (list.hidden) {
        dismissed = false;
        renderSuggestions();
    }
    if (list.hidden) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? (active + 1) % options.length
        : active < 0 ? options.length - 1 : (active - 1 + options.length) % options.length;
    setActive(next);
});

form.addEventListener('submit', event => {
    if (list.hidden || active < 0 || document.activeElement !== input) return;
    event.preventDefault();
    openResult(options[active]);
});
