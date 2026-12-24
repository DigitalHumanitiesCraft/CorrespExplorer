// Search of public letter holdings in the dialog "Briefdaten öffnen": text to correspSearch queries.
// upload.js loads this module when the dialog opens; the registers follow when the field is used.
// The correspSearch API v2.0 has no name or full-text search; it filters by authority URIs
// (s = person, c = CMIF file, d = period). This module maps typed text onto such URIs from three
// sources, counts each candidate with the API and hands the composed query to the import.
//
// Before all of that it looks among the correspondents of the bundled Hugo Schuchardt Archiv
// (data/atlas/archive-persons.json, preprocessing/build_archive_persons.mjs). Such a hit needs no
// request and opens the profile of the person in the explorer.
//
// Further sources: the bundled CMIF directory of correspSearch (catalogue-index.js), the GND persons with
// letters in correspSearch (data/atlas/correspsearch-persons.json, built from the correspSearch
// BEACON list and lobid-gnd by preprocessing/build_correspsearch_persons.py) and the VIAF persons
// of the Hugo Schuchardt Archiv (data/atlas/people.json). Typed text stays in the browser; only
// counts and queries go to correspsearch.net (the dialog and about.html say so).

import { openCatalogueIndex, searchCatalogueIndex } from './catalogue-index.js';
import { createListbox } from './combobox.js';
import { foldText } from './utils.js';
import { formatNumber, plural } from './formatters.js';
import { API_DEFAULTS } from './constants.js';
// All correspSearch requests share the paced client of the import (token bucket, retry on 429).
import { fetchWithRetry as paced } from './correspsearch-api.js';

const API = 'https://correspsearch.net/api/v2.0/tei-json.xql';
const MAX_PERSONS = 5;
const MAX_FILES = 3;
const MAX_ARCHIVE = 3;
const ARCHIVE_VIEW = 'explore.html?json=data/hsa-letters.json&view=persons&person=';
const PARALLEL = 2;
const LAST_YEAR = 2100;

const root = document.getElementById('collection-search');
const input = document.getElementById('collection-search-query');
const list = document.getElementById('collection-search-options');
const status = document.getElementById('collection-search-status');
const panel = document.getElementById('collection-search-detail');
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
let openQuery = () => {};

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
        // Who is only mentioned has no letters to open; the persons list of the explorer finds them
        .then(rows => rows.filter(([, , letters]) => letters).map(([name, key, letters, mentions]) => ({
            kind: 'archive', name, key, letters, mentions, fold: foldText(name), href: ARCHIVE_VIEW + encodeURIComponent(key),
            total: letters, detail: mentions ? 'in ' + plural(mentions, 'weiterem Brief', 'weiteren Briefen') + ' genannt' : ''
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
// A person who also appears in the bundled archive (the HSA index) ranks higher:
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
    if (item.total === undefined) return 'zählt …';
    return item.total === null ? 'Briefzahl offen' : plural(item.total, 'Brief', 'Briefe');
}

function setBusy(busy) {
    field.setAttribute('aria-busy', String(busy));
}

// Persons and collections are two groups of the listbox, each with a visible label, because a
// first reader could not tell them apart in one list. Options keep one running index for the
// keyboard, since `options` lists persons before collections.
const GROUPS = [['archive', 'Im Hugo Schuchardt Archiv, öffnet das Profil der Person'], ['person', 'Personen in correspSearch, über viele Editionen'], ['file', 'Editionen in correspSearch']];

function renderOption(item, index) {
    const option = element('li', { id: 'collection-search-option-' + index, className: 'collection-search__option' },
        element('span', {}, element('strong', {}, item.name), item.detail ? element('small', {}, ' ' + item.detail.split('; ').slice(0, 2).join(', ')) : ''),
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
    if (!list.hidden) list.scrollIntoView({ block: 'nearest' });
}

async function search() {
    request?.abort();
    const query = input.value.trim();
    if (query.length < 3) {
        options = [];
        closeList();
        setBusy(false);
        status.textContent = '';
        return;
    }
    request = new AbortController();
    const { signal } = request;
    status.textContent = 'Suche …';
    setBusy(true);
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
        // service that stays down is named with the first failure and given up after all hits.
        if (signal.aborted) return;
        candidates.forEach(item => { item.total = undefined; });
        options = [...held, ...candidates];
        renderList();
        status.textContent = 'Briefe werden in correspSearch gezählt …';
        let answered = false;
        const totals = await limited(candidates.map(item => () => count(queryFor(item, { withRole: false, period: null }), signal, 2)),
            (index, result) => {
                if (signal.aborted) return;
                const item = candidates[index];
                item.total = result instanceof Error ? null : result?.total ?? 0;
                answered ||= !(result instanceof Error);
                if (!answered) status.textContent = 'correspSearch antwortet nicht, neuer Versuch …';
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
            : 'Kein Treffer für „' + query + '“, weder im Hugo Schuchardt Archiv noch in correspSearch. In correspSearch sind nur Personen mit Normdatensatz (GND oder VIAF) und registrierte Editionen zu finden.';
        if (uncounted) status.textContent += ' ' + plural(uncounted, 'Treffer ließ', 'Treffer ließen') + ' sich nicht zählen.';
    } catch (error) {
        if (signal.aborted) return;
        setBusy(false);
        if (held.length) {
            options = held;
            renderList();
        } else closeList();
        status.textContent = (held.length ? heldText() : 'Kein Treffer im Hugo Schuchardt Archiv')
            + '. correspSearch ist gerade nicht erreichbar, versuchen Sie es später erneut.';
    }
}

function datesOf(data) {
    const descriptions = data?.teiHeader?.profileDesc?.correspDesc;
    return [descriptions].flat().filter(Boolean).flatMap(description => [description.correspAction].flat())
        .filter(action => action?.type === 'sent').flatMap(action => [action.date].flat())
        .map(date => Number(String(date?.when || date?.from || date?.notBefore || date?.to || date?.notAfter || '').slice(0, 4)))
        .filter(Number.isInteger).filter(year => year > 0);
}

// The API sorts by date with undated letters last, so the first page and the last dated one bound
// the period. How many letters carry a date says a query over every year.
async function loadProfile(item, signal) {
    const base = queryFor(item, { period: null });
    const first = await count(base, signal);
    if (!first.total) return { total: 0, decades: [] };
    const perPage = Math.max(1, [first.data?.teiHeader?.profileDesc?.correspDesc].flat().filter(Boolean).length);
    const { total: dated } = await count({ ...base, d: '1000-' + LAST_YEAR }, signal);
    const undated = first.total - dated;
    const pages = [first.data];
    const lastPage = Math.ceil(dated / perPage);
    if (lastPage > 1) {
        const response = await paced(apiUrl({ ...base, x: String(lastPage) }), signal);
        if (!response.ok) throw new Error('correspSearch antwortet mit Fehler ' + response.status + '.');
        pages.push(await response.json());
    }
    const years = pages.flatMap(datesOf);
    if (!years.length) return { total: first.total, undated, decades: [] };
    const from = Math.floor(Math.min(...years) / 10) * 10;
    let to = Math.floor(Math.max(...years) / 10) * 10;
    // For large result sets the API leaves its last pages empty (34,315 letters of Goethe, 2026-12-24);
    // then the last decade is the latest one from which on it still counts letters
    if (lastPage > 1 && !datesOf(pages.at(-1)).length) {
        let beyond = LAST_YEAR;
        while (beyond - to > 10) {
            const middle = to + Math.ceil((beyond - to) / 20) * 10;
            const { total } = await count({ ...base, d: middle + '-' + LAST_YEAR }, signal);
            if (total) to = middle;
            else beyond = middle;
        }
    }
    const starts = [];
    for (let year = from; year <= to; year += 10) starts.push(year);
    const results = await limited(starts.map(start => () => count(queryFor(item, { period: start }), signal)));
    // A failed count stays unknown (null); it is never shown as zero.
    return { total: first.total, undated, decades: starts.map((start, index) => ({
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
        panel.replaceChildren(element('p', { className: 'collection-search__note' }, 'correspSearch ist gerade nicht erreichbar, versuchen Sie es später erneut.'));
    }
}

function selectedTotal() {
    if (!profile) return null;
    if (decade === null) return profile.total;
    return profile.decades.find(entry => entry.start === decade)?.total ?? 0;
}

function renderDetail(loading) {
    panel.hidden = false;
    panel.setAttribute('aria-label', chosen.name);
    const body = [];
    if (chosen.kind === 'person') {
        const group = element('div', { className: 'collection-search__roles' });
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Rolle');
        for (const [value, label] of [['', 'alle Briefe'], ['sent', 'von der Person'], ['received', 'an die Person']]) {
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
        body.push(group);
    }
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
    if (profile.decades.length) body.push(element('p', { className: 'collection-search__note' }, 'Briefe je Jahrzehnt. Ein Balken wählt sein Jahrzehnt aus, ein zweiter Klick hebt die Wahl auf.'), bars);
    if (profile.decades.some(entry => entry.total === null)) {
        const retry = element('button', { type: 'button', className: 'collection-search__retry' }, 'Erneut zählen');
        retry.addEventListener('click', () => refresh());
        body.push(element('p', { className: 'collection-search__note' }, 'Ein Teil der Jahrzehnte ließ sich nicht zählen. ', retry));
    } else {
        const dated = profile.decades.reduce((sum, entry) => sum + entry.total, 0);
        if (profile.undated > 0 && decade === null) body.push(element('p', { className: 'collection-search__note' }, plural(profile.undated, 'Brief', 'Briefe') + ' ohne Datum'));
        // correspSearch counts a letter with a date range in every decade it touches, so the
        // decades can add up to more than the total
        if (dated > profile.total - profile.undated) body.push(element('p', { className: 'collection-search__note' }, 'Ein Brief, dessen Datum über mehrere Jahrzehnte reicht, zählt in jedem davon.'));
    }
    const total = selectedTotal();
    const limit = API_DEFAULTS.correspSearchMaxLetters;
    const open = element('button', { type: 'button', className: 'btn btn-primary collection-search__open', disabled: !total },
        total > limit ? 'Erste ' + formatNumber(limit) + ' von ' + plural(total, 'Brief', 'Briefen') + ' laden'
            : plural(total, 'Brief', 'Briefe') + ' laden');
    open.addEventListener('click', () => openQuery(apiUrl(queryFor(chosen)), holdingName()));
    body.push(open);
    panel.replaceChildren(...body);
    open.scrollIntoView({ block: 'nearest' });
}

// The API returns no title for a query, so the holding is named by what was searched
function holdingName() {
    const who = chosen.kind === 'person'
        ? { '': 'Briefe von und an ', sent: 'Briefe von ', received: 'Briefe an ' }[role] + chosen.name : chosen.name;
    return who + (decade === null ? '' : ', ' + decade + '–' + (decade + 9));
}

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
    panel.hidden = true;
    timer = setTimeout(search, 300);
});
// The registers are large, so they load with the first use of the field and not with the dialog
input.addEventListener('focus', () => {
    loadArchive();
    loadPeople();
    loadPersons();
    openCatalogueIndex().catch(() => {});
}, { once: true });
list.addEventListener('mousedown', event => event.preventDefault());
input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !list.hidden) {
        // The first Escape closes the hits, the next one the dialog
        event.preventDefault();
        event.stopPropagation();
        closeList();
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

/**
 * @param {function(string, string): void} open - takes the address of the query and a name for the holding
 * @param {boolean} submitted - whether Enter was pressed while this module was still loading
 */
export function connectCollectionSearch(open, submitted = false) {
    openQuery = open;
    openFirst = submitted && input.value.trim().length >= 3;
    // Typed or focused while this module was still loading
    if (document.activeElement === input) input.dispatchEvent(new Event('focus'));
    if (input.value.trim()) search();
}

export function resetCollectionSearch() {
    request?.abort();
    clearTimeout(timer);
    chosen = profile = null;
    options = [];
    root.reset();
    closeList();
    setBusy(false);
    status.textContent = '';
    panel.hidden = true;
}
