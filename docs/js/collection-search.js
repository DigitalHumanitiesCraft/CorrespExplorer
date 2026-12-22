// Collection search on the Atlas entry: text to correspSearch queries.
// The correspSearch API v2.0 has no name or full-text search; it filters by authority URIs
// (s = person, c = CMIF file, d = period). This module maps typed text onto such URIs from three
// sources, counts each candidate with the API and opens the composed query in the Atlas
// (atlas.html?source=..., the existing import path with its fetch limit).
//
// Before all of that it looks among the persons of the bundled Hugo Schuchardt Archiv
// (data/atlas/archive-persons.json, preprocessing/build_archive_persons.mjs), with those who are only
// mentioned there. Such a hit needs no request and opens the profile of the person in the explorer.
//
// Further sources: the bundled CMIF directory of correspSearch (catalogue-index.js), the GND persons with
// letters in correspSearch (data/atlas/correspsearch-persons.json, built from the correspSearch
// BEACON list and lobid-gnd by preprocessing/build_correspsearch_persons.py) and the VIAF persons
// of the Hugo Schuchardt Archiv (data/atlas/people.json). Typed text stays in the browser; only
// counts and queries go to correspsearch.net (about.html says so).

import { openCatalogueIndex, searchCatalogueIndex } from './catalogue-index.js';
import { createListbox } from './combobox.js';
import { foldText } from './utils.js';
import { formatNumber, plural } from './formatters.js';
import { API_DEFAULTS } from './constants.js';
// All correspSearch requests share the paced client of the import (token bucket, retry on 429).
import { fetchWithRetry as paced } from './correspsearch-api.js';

const API = 'https://correspsearch.net/api/v2.0/tei-json.xql';
const MAX_PERSONS = 6;
const MAX_FILES = 3;
const MAX_ARCHIVE = 5;
const ARCHIVE_VIEW = 'explore.html?json=data/hsa-letters.json&view=persons&person=';
const PARALLEL = 2;


const root = document.getElementById('collection-search');
const input = document.getElementById('collection-search-query');
const list = document.getElementById('collection-search-options');
const status = document.getElementById('collection-search-status');
const panel = document.getElementById('collection-search-detail');
const intro = document.getElementById('collection-search-intro');
const field = input.parentElement;

const counts = new Map();
let people;
let persons;
let archive;
let request;
let options = [];
let chosen = null;
let role = '';
let decade = null;
let profile = null;
let openFirst = false;

const element = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
};

function apiUrl(params) {
    const url = new URL(API);
    for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
    return url.href;
}

// The hit count stands in notesStmt/note ("1-10 of 499 hits"); a query without hits has no note.
async function count(params, signal, retries = 3) {
    const url = apiUrl(params);
    if (!counts.has(url)) {
        counts.set(url, paced(url, signal, retries).then(async response => {
            if (!response.ok) throw new Error('correspSearch antwortet mit Fehler ' + response.status + '.');
            const data = await response.json();
            const note = data?.teiHeader?.fileDesc?.notesStmt?.note;
            const match = typeof note === 'string' ? note.match(/of\s+(\d+)\s+hits/i) : null;
            return { total: match ? Number(match[1]) : 0, data };
        }).catch(error => {
            counts.delete(url);
            throw error;
        }));
    }
    return counts.get(url);
}

// Runs tasks with at most PARALLEL requests at a time, so a search never floods the API.
async function limited(tasks, onResult = () => {}) {
    const results = new Array(tasks.length);
    let next = 0;
    const worker = async () => {
        while (next < tasks.length) {
            const index = next++;
            results[index] = await tasks[index]().catch(error => error);
            onResult(index, results[index]);
        }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, tasks.length) }, worker));
    return results;
}

async function loadPeople() {
    people ??= fetch(new URL('../data/atlas/people.json', import.meta.url)).then(r => r.ok ? r.json() : [])
        .then(rows => rows.map(([label, uri]) => {
            const name = label.replace(/\s*\((GND|VIAF)[^)]*\)\s*$/, '');
            return { kind: 'person', name, detail: '', uri, fold: foldText(name) };
        })).catch(() => []);
    return people;
}

async function loadArchive() {
    archive ??= fetch(new URL('../data/atlas/archive-persons.json', import.meta.url)).then(r => r.ok ? r.json() : [])
        .then(rows => rows.map(([name, key, letters, mentions]) => ({
            kind: 'archive', name, key, letters, mentions, fold: foldText(name), href: ARCHIVE_VIEW + encodeURIComponent(key),
            total: letters + mentions, detail: letters && mentions ? 'in ' + plural(mentions, 'weiterem Brief', 'weiteren Briefen') + ' genannt' : ''
        }))).catch(() => []);
    return archive;
}

async function loadPersons() {
    persons ??= fetch(new URL('../data/atlas/correspsearch-persons.json', import.meta.url))
        .then(r => r.ok ? r.json() : { persons: [] })
        .then(data => data.persons.map(([name, detail, gnd, letters]) => ({
            kind: 'person', name, detail, gnd, letters, uri: 'http://d-nb.info/gnd/' + gnd, fold: foldText(name)
        }))).catch(() => []);
    return persons;
}

// Without letter counts for every person, the candidates to count are ranked by how well the name
// matches (surname equal to a typed word, then the name starting with the input) and then by how
// richly the GND describes the person (life dates and occupations). This is a heuristic: the
// correspSearch count decides the final order among the counted candidates.
// A person who also appears in a collection bundled with the Atlas (the HSA index) ranks higher:
// typing "Hugo" then counts Hugo Schuchardt before the many sparsely documented Hugos.
function rankPersons(rows, tokens, bundled = new Set()) {
    const phrase = tokens.join(' ');
    const score = row => {
        const surname = row.fold.split(',')[0].trim();
        return (tokens.includes(surname) ? 4 : 0) + (row.fold.startsWith(phrase) ? 2 : 0) + (bundled.has(row.fold) ? 2 : 0)
            + (/\d{3,4}/.test(row.detail) ? 1 : 0) + Math.min(row.detail.length, 120) / 240;
    };
    return rows.map(row => [score(row), row]).sort((a, b) => b[0] - a[0]).map(([, row]) => row);
}

function queryFor(item, { withRole = true, period = decade } = {}) {
    const key = item.kind === 'person' ? 's' : 'c';
    const value = item.kind === 'person' && withRole && role ? item.uri + '::' + role : item.uri;
    return { [key]: value, d: period ? period + '-' + (period + 9) : '' };
}

const box = createListbox(input, list);
const setActive = next => box.setActive(next);
const closeList = () => box.close();

function countText(item) {
    if (item.kind === 'archive') return item.letters ? plural(item.letters, 'Brief', 'Briefe')
        : 'nur erwähnt, in ' + plural(item.mentions, 'Brief', 'Briefen');
    if (item.total === undefined) return 'zählt …';
    return item.total === null ? 'Briefzahl offen' : plural(item.total, 'Brief', 'Briefe');
}

function setBusy(busy) {
    field.setAttribute('aria-busy', String(busy));
}

// Persons and collections are two groups of the listbox, each with a visible label, because a
// first reader could not tell them apart in one list. Options keep one running index for the
// keyboard, since `options` lists persons before collections.
const GROUPS = [['archive', 'Hugo Schuchardt Archiv'], ['person', 'Personen in correspSearch, über viele Editionen'], ['file', 'Bestände in correspSearch']];

function renderOption(item, index) {
    const option = element('li', { id: 'collection-search-option-' + index, className: 'collection-search__option' },
        element('span', {}, element('strong', {}, item.name), item.detail ? element('small', {}, ' ' + item.detail) : ''),
        element('span', { className: 'collection-search__count' }, countText(item)));
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.toggleAttribute('data-pending', item.total === undefined);
    option.addEventListener('click', () => choose(item));
    return option;
}

function renderList() {
    if (openFirst && options.length) {
        openFirst = false;
        choose(options[0]);
        return;
    }
    list.replaceChildren(...GROUPS.flatMap(([kind, label]) => {
        const members = options.map((item, index) => [item, index]).filter(([item]) => item.kind === kind);
        if (!members.length) return [];
        const labelId = 'collection-search-group-' + kind;
        const inner = element('ul', { className: 'collection-search__group-list' }, ...members.map(([item, index]) => renderOption(item, index)));
        inner.setAttribute('role', 'none');
        const group = element('li', { className: 'collection-search__group' },
            element('span', { id: labelId, className: 'collection-search__group-label' }, label), inner);
        group.setAttribute('role', 'group');
        group.setAttribute('aria-labelledby', labelId);
        return [group];
    }));
    list.hidden = !options.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
}

async function search() {
    request?.abort();
    const query = input.value.trim();
    if (query.length < 3) {
        options = [];
        closeList();
        setBusy(false);
        status.textContent = '';
        if (document.activeElement === input) showIntro();
        return;
    }
    request = new AbortController();
    const { signal } = request;
    status.textContent = 'Suche …';
    setBusy(true);
    hideIntro();
    let held = [];
    let heldTotal = 0;
    const heldText = () => (heldTotal > held.length ? held.length + ' von ' + heldTotal + ' Treffern' : plural(held.length, 'Treffer', 'Treffer')) + ' im Hugo Schuchardt Archiv';
    try {
        const folded = foldText(query);
        const tokens = folded.split(/\s+/).filter(Boolean);
        const matches = row => tokens.every(token => row.fold.includes(token));
        const inArchive = (await loadArchive()).filter(matches).sort((a, b) => b.total - a.total);
        heldTotal = inArchive.length;
        held = inArchive.slice(0, MAX_ARCHIVE);
        if (signal.aborted) return;
        if (held.length) {
            options = held;
            renderList();
        }
        const [catalogue, local, persons] = await Promise.all([
            openCatalogueIndex().then(index => searchCatalogueIndex(index.entries, query)).catch(() => []),
            loadPeople().then(rows => rows.filter(matches)),
            loadPersons().then(rows => rows.filter(matches))
        ]);
        const gnd = rankPersons(persons, tokens, new Set(local.map(person => person.fold)));
        // Pool to count. The register stores a letter count per person (build_correspsearch_counts.py),
        // which orders the matches directly. Without it, the best name matches and a few richly
        // described persons whose surname differs are counted, so "Hugo" also reaches Hugo Schuchardt.
        const surnameHit = row => tokens.includes(row.fold.split(',')[0].trim());
        const stored = persons.length > 0 && persons.every(row => Number.isInteger(row.letters));
        const named = stored ? [] : gnd.filter(surnameHit).slice(0, 4);
        const remote = stored
            ? persons.filter(row => row.letters > 0).sort((a, b) => b.letters - a.letters).slice(0, 10)
            : [...named, ...gnd.filter(row => !surnameHit(row)).slice(0, 10 - named.length)];
        const unique = new Map();
        // A person of the HSA index (VIAF) and the same name from the GND count as one; the GND
        // entry stays, because correspSearch harmonises persons to GND.
        const gndNames = new Set(remote.map(person => foldText(person.name)));
        for (const person of [...remote, ...local.filter(person => !gndNames.has(person.fold))]) {
            if (!unique.has(person.uri)) unique.set(person.uri, person);
        }
        // Some registered titles carry a Windows-1252 dash as C1 control character (U+0097).
        const clean = text => String(text).replace(/\u0097/g, '–').replace(/[\u0080-\u009f]/g, '');
        const files = catalogue.slice(0, 6).map(entry => ({ kind: 'file', name: clean(entry.title), detail: entry.provider ? 'bereitgestellt von ' + clean(entry.provider) : '', uri: entry.source }));
        const candidates = [...[...unique.values()].slice(0, 10), ...files.slice(0, MAX_FILES)];
        // The hits appear at once; their counts fill in as correspSearch answers, then the list is
        // sorted by letters. Two attempts per hit: a single rate-limit answer is waited out, a
        // service that stays down is reported after a few seconds.
        if (signal.aborted) return;
        candidates.forEach(item => { item.total = undefined; });
        options = [...held, ...candidates];
        renderList();
        status.textContent = 'Briefe werden in correspSearch gezählt …';
        const totals = await limited(candidates.map(item => () => count(queryFor(item, { withRole: false, period: null }), signal, 2)),
            (index, result) => {
                if (signal.aborted) return;
                const item = candidates[index];
                item.total = result instanceof Error ? null : result?.total ?? 0;
                const row = document.getElementById('collection-search-option-' + options.indexOf(item));
                if (row) {
                    row.querySelector('.collection-search__count').textContent = countText(item);
                    row.removeAttribute('data-pending');
                }
            });
        if (signal.aborted) return;
        if (totals.length && totals.every(result => result instanceof Error)) throw totals[0];
        // A failed count stays open (null): the hit remains selectable, its profile retries.
        candidates.forEach((item, index) => { item.total = totals[index] instanceof Error ? null : totals[index]?.total ?? 0; });
        const uncounted = totals.filter(result => result instanceof Error).length;
        const found = candidates.filter(item => item.total === null || item.total > 0);
        const byCount = (a, b) => (b.total ?? -1) - (a.total ?? -1);
        options = [
            ...held,
            ...found.filter(item => item.kind === 'person').sort(byCount).slice(0, MAX_PERSONS),
            ...found.filter(item => item.kind === 'file').sort(byCount).slice(0, MAX_FILES)
        ];
        renderList();
        setActive(-1);
        setBusy(false);
        const outside = options.length - held.length;
        status.textContent = options.length
            ? [held.length && heldText(),
                (outside || !held.length) && plural(outside, 'Treffer', 'Treffer') + ' mit Briefen in correspSearch'].filter(Boolean).join(', ')
                + (outside ? '.' : '. In correspSearch kein Treffer.')
            : 'Kein Treffer für „' + query + '“, weder im Hugo Schuchardt Archiv noch in correspSearch. In correspSearch sind nur Personen mit Normdatensatz (GND oder VIAF) und registrierte Briefverzeichnisse zu finden.';
        if (uncounted) status.textContent += ' ' + plural(uncounted, 'Treffer ließ', 'Treffer ließen') + ' sich nicht zählen.';
    } catch (error) {
        if (signal.aborted) return;
        setBusy(false);
        if (held.length) {
            options = held;
            renderList();
        } else closeList();
        status.textContent = (held.length ? heldText() + '. ' : '') + 'correspSearch ist gerade nicht erreichbar. Eigene CMIF-Dateien lassen sich weiter öffnen.';
    }
}

// The API sorts by date with undated letters last: the first and the last page bound the period.
function datesOf(data) {
    const descriptions = data?.teiHeader?.profileDesc?.correspDesc;
    return [descriptions].flat().filter(Boolean).flatMap(description => [description.correspAction].flat())
        .filter(action => action?.type === 'sent').flatMap(action => [action.date].flat())
        .map(date => Number(String(date?.when || date?.from || date?.notBefore || date?.to || date?.notAfter || '').slice(0, 4)))
        .filter(Number.isInteger).filter(year => year > 0);
}

async function loadProfile(item, signal) {
    const base = queryFor(item, { period: null });
    const first = await count(base, signal);
    if (!first.total) return { total: 0, decades: [] };
    const perPage = Math.max(1, [first.data?.teiHeader?.profileDesc?.correspDesc].flat().filter(Boolean).length);
    const lastPage = Math.ceil(first.total / perPage);
    const pages = [first.data];
    for (let page = lastPage; page > 1 && page >= lastPage - 1; page--) {
        const response = await paced(apiUrl({ ...base, x: String(page) }), signal);
        if (response.ok) pages.push(await response.json());
        if (datesOf(pages.at(-1)).length) break;
    }
    const years = pages.flatMap(datesOf);
    if (!years.length) return { total: first.total, decades: [] };
    const from = Math.floor(Math.min(...years) / 10) * 10;
    const to = Math.floor(Math.max(...years) / 10) * 10;
    const starts = [];
    for (let year = from; year <= to; year += 10) starts.push(year);
    const results = await limited(starts.map(start => () => count(queryFor(item, { period: start }), signal)));
    // A failed count stays unknown (null); it is never shown as zero.
    return { total: first.total, decades: starts.map((start, index) => ({
        start, total: results[index] instanceof Error ? null : results[index]?.total ?? null })) };
}

async function choose(item) {
    if (item.href) {
        location.assign(item.href);
        return;
    }
    chosen = item;
    role = '';
    decade = null;
    profile = null;
    input.value = item.name;
    closeList();
    status.textContent = '';
    await refresh();
}

async function refresh() {
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    const item = chosen;
    renderDetail(true);
    try {
        profile = await loadProfile(item, signal);
        if (signal.aborted || item !== chosen) return;
        renderDetail(false);
    } catch (error) {
        if (signal.aborted) return;
        panel.replaceChildren(element('p', { className: 'collection-search__note' }, 'correspSearch ist gerade nicht erreichbar.'));
    }
}

function selectedTotal() {
    if (!profile) return null;
    if (decade === null) return profile.total;
    return profile.decades.find(entry => entry.start === decade)?.total ?? 0;
}

function renderDetail(loading) {
    panel.hidden = false;
    const heading = element('h2', { className: 'collection-search__name', id: 'collection-search-name' }, chosen.name);
    const head = element('div', { className: 'collection-search__head' }, heading);
    if (chosen.kind === 'person') {
        const group = element('div', { className: 'collection-search__roles' });
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Rolle');
        for (const [value, label] of [['', 'alle'], ['sent', 'schreibt'], ['received', 'erhält']]) {
            const button = element('button', { type: 'button' }, label);
            button.setAttribute('aria-pressed', String(role === value));
            button.addEventListener('click', () => {
                if (role === value) return;
                role = value;
                decade = null;
                refresh().then(() => panel.querySelector('.collection-search__roles [aria-pressed="true"]')?.focus());
            });
            group.append(button);
        }
        head.append(group);
    }
    const body = [head];
    if (loading || !profile) {
        body.push(element('p', { className: 'collection-search__note' }, 'Briefe je Jahrzehnt werden gezählt …'));
        panel.setAttribute('aria-busy', 'true');
        panel.replaceChildren(...body);
        return;
    }
    panel.removeAttribute('aria-busy');
    const peak = Math.max(1, ...profile.decades.map(entry => entry.total ?? 0));
    const bars = element('div', { className: 'collection-search__decades' });
    bars.setAttribute('role', 'group');
    bars.setAttribute('aria-label', 'Briefe je Jahrzehnt, Auswahl des Zeitraums');
    for (const entry of profile.decades) {
        const known = entry.total !== null;
        const label = entry.start + 'er: ' + (known ? plural(entry.total, 'Brief', 'Briefe') : 'nicht gezählt');
        const button = element('button', { type: 'button', className: 'collection-search__decade', title: label, disabled: !entry.total },
            element('span', { className: 'collection-search__value' }, known ? formatNumber(entry.total) : '?'),
            element('span', { className: 'collection-search__bar' }),
            element('span', { className: 'collection-search__year' }, entry.start + 'er'));
        button.style.setProperty('--share', String((entry.total ?? 0) / peak));
        button.toggleAttribute('data-unknown', !known);
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', String(decade === entry.start));
        button.dataset.start = String(entry.start);
        button.addEventListener('click', () => {
            decade = decade === entry.start ? null : entry.start;
            renderDetail(false);
            panel.querySelector(`.collection-search__decade[data-start="${entry.start}"]`)?.focus();
        });
        bars.append(button);
    }
    if (profile.decades.length) body.push(bars);
    if (profile.decades.some(entry => entry.total === null)) {
        const retry = element('button', { type: 'button', className: 'collection-search__retry' }, 'Erneut zählen');
        retry.addEventListener('click', () => refresh());
        body.push(element('p', { className: 'collection-search__note' }, 'Ein Teil der Jahrzehnte ließ sich nicht zählen. ', retry));
    } else {
        const dated = profile.decades.reduce((sum, entry) => sum + entry.total, 0);
        if (profile.total > dated) body.push(element('p', { className: 'collection-search__note' }, plural(profile.total - dated, 'Brief', 'Briefe') + ' ohne Datum'));
        // correspSearch counts a letter with a date range in every decade it touches, so the
        // decades can add up to more than the total; then no undated remainder can be named.
        if (dated > profile.total) body.push(element('p', { className: 'collection-search__note' }, 'Briefe mit Datumsspanne zählen in jedem berührten Jahrzehnt.'));
    }
    const total = selectedTotal();
    const url = apiUrl(queryFor(chosen));
    const shown = new URL(url);
    const copy = element('button', { type: 'button', className: 'collection-search__copy', title: 'API-Abfrage kopieren' });
    copy.setAttribute('aria-label', 'API-Abfrage kopieren');
    copy.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
    copy.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(url);
            status.textContent = 'API-Abfrage kopiert.';
        } catch {
            status.textContent = 'Kopieren nicht möglich. Die Abfrage steht in der Zeile daneben.';
        }
    });
    const code = element('code', { className: 'collection-search__query', title: 'Abfrage an die correspSearch-API: s Person, c CMIF-Datei, d Zeitraum, ::sent und ::received Rolle' },
        shown.pathname.split('/').pop() + decodeURIComponent(shown.search));
    const limit = API_DEFAULTS.correspSearchMaxLetters;
    const open = element('a', { className: 'collection-search__open' },
        total > limit ? 'Erste ' + formatNumber(limit) + ' von ' + plural(total, 'Brief', 'Briefen') + ' im Atlas öffnen'
            : plural(total, 'Brief', 'Briefe') + ' im Atlas öffnen');
    open.href = 'atlas.html?source=' + encodeURIComponent(url);
    if (!total) open.removeAttribute('href');
    body.push(element('div', { className: 'collection-search__actions' },
        element('span', { className: 'collection-search__api' },
            element('span', { className: 'collection-search__api-label' }, 'API-Abfrage'), code, copy), open));
    panel.replaceChildren(...body);
}

// The overview names what the search covers, with its real sizes and a few starting points.
const EXAMPLES = [['Archiv', 'Saussure'], ['Archiv', 'Spitzer'], ['Archiv', 'Urquijo'], ['Personen', 'Goethe'], ['Personen', 'Humboldt'], ['Personen', 'Schuchardt'],
    ['Bestände', 'Schnitzler'], ['Bestände', 'Weber'], ['Bestände', 'Bullinger']];
let introBuilt = false;
async function buildIntro() {
    if (introBuilt) return;
    introBuilt = true;
    const [gnd, catalogue] = await Promise.all([loadPersons(), openCatalogueIndex().catch(() => ({ entries: [] }))]);
    const group = (title, text, kind) => {
        const chips = EXAMPLES.filter(([k]) => k === kind).map(([, term]) => {
            const chip = element('button', { type: 'button', className: 'collection-search__example' }, term);
            chip.addEventListener('mousedown', event => event.preventDefault());
            chip.addEventListener('click', () => {
                input.value = term;
                input.focus();
                search();
            });
            return chip;
        });
        return element('div', { className: 'collection-search__intro-group' },
            element('strong', {}, title), element('span', {}, text), element('span', { className: 'collection-search__examples' }, ...chips));
    };
    intro.replaceChildren(
        group('Hugo Schuchardt Archiv', formatNumber((await loadArchive()).length) + ' Personen, die schreiben, Briefe erhalten oder darin genannt sind.', 'Archiv'),
        group('Personen', formatNumber(gnd.length) + ' Korrespondierende mit Briefen in correspSearch, nach Namen.', 'Personen'),
        group('Bestände', formatNumber(catalogue.entries.length) + ' registrierte Briefverzeichnisse, nach Titel oder Anbieter.', 'Bestände'));
}
function showIntro() {
    if (input.value.trim().length >= 3) return;
    buildIntro().then(() => { if (document.activeElement === input || intro.contains(document.activeElement)) intro.hidden = false; });
}
function hideIntro() {
    intro.hidden = true;
}
input.addEventListener('focus', showIntro);
input.addEventListener('blur', event => { if (!intro.contains(event.relatedTarget)) hideIntro(); });
intro.addEventListener('focusout', event => { if (event.relatedTarget !== input && !intro.contains(event.relatedTarget)) hideIntro(); });
intro.addEventListener('keydown', event => { if (event.key === 'Escape') { hideIntro(); input.focus(); } });

input.setAttribute('role', 'combobox');
input.setAttribute('aria-autocomplete', 'list');
input.setAttribute('aria-controls', list.id);
input.setAttribute('aria-expanded', 'false');
let timer;
input.addEventListener('input', () => {
    openFirst = false;
    clearTimeout(timer);
    options = [];
    closeList();
    timer = setTimeout(search, 300);
});
input.addEventListener('focus', () => { if (options.length && input.value.trim() !== chosen?.name) renderList(); });
list.addEventListener('mousedown', event => event.preventDefault());
input.addEventListener('blur', closeList);
input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && (!list.hidden || !intro.hidden)) {
        event.preventDefault();
        closeList();
        hideIntro();
        return;
    }
    if (event.key === 'Enter') {
        event.preventDefault();
        // Without a chosen hit Enter opens the first one; before the list stands it waits for it
        if (!list.hidden && options.length) choose(options[Math.max(0, box.active)]);
        else openFirst = input.value.trim().length >= 3;
        return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (list.hidden && options.length) renderList();
    if (list.hidden) return;
    event.preventDefault();
    box.move(event.key, options.length);
});
root.addEventListener('submit', event => event.preventDefault());

// The search field in the header of a holding hands over what is no name of a holding
const handedOver = new URLSearchParams(location.search).get('suche');
if (handedOver) {
    input.value = handedOver;
    input.focus();
    search();
}
