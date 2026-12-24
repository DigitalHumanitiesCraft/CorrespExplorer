// Places View
// Place browsing, filtering and coordinate resolution

import { axisYear, escapeHtml, debounce, showToast, namedPersons, lettersWithUnnamed, foldText, searchableText, placeCoordinates } from '../utils.js';
import { PLACE_ROLES, letterPlaces, placeHints } from '../place-model.js';
import { addEntityToBasket } from '../basket.js';
import { getPlacePrecisionClass, plural, unnamedNote } from '../formatters.js';
import { elements } from '../dom-cache.js';
import { LANGUAGE_COLORS, languageLabel } from '../constants.js';
import { countOf } from '../selection-ui.js';
import { renderDataTable } from './view-support.js';

// Module state
// The index of each role over the whole holding; placesIndex is the one of the role shown
let placeIndices = { sent: {}, received: {} };
let placesIndex = {};
let selectedPlaceId = null;
let placesSearchTerm = '';
let placesSortOrder = 'count-desc';

// Injected dependencies
let getFilteredLetters = null;
let getAllLetters = null;
let getDataIndices = null;
let getRole = () => 'sent';
let openPlaceLetters = null;
let onDetailChange = null;

export function placeDetail() {
    return selectedPlaceId;
}

export function restorePlaceDetail(params) {
    selectedPlaceId = params.get('placeDetail') || null;
}

/** The place whose detail the list opens with */
export function setPlaceDetail(key) {
    selectedPlaceId = key;
}

export function focusPlaceDetail() {
    if (!selectedPlaceId) return;
    const title = elements.getById('place-detail-title');
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: 'start' });
}

// Callbacks for data updates
let onDataUpdated = null;

/**
 * Initialize places view with dependencies
 */
export function initPlacesView(deps) {
    getFilteredLetters = deps.getFilteredLetters;
    getAllLetters = deps.getAllLetters;
    getDataIndices = deps.getDataIndices;
    getRole = deps.getRole;
    openPlaceLetters = deps.openPlaceLetters;
    onDetailChange = deps.onDetailChange;
    onDataUpdated = deps.onDataUpdated;

    buildPlacesIndex();

    const searchInput = elements.getById('place-search');
    const sortSelect = elements.getById('place-sort');

    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            placesSearchTerm = foldText(e.target.value);
            renderPlacesList();
        }, 300));
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            placesSortOrder = e.target.value;
            renderPlacesList();
        });
    }

    // Filter button
    const filterBtn = elements.getById('place-filter-btn');
    if (filterBtn) {
        filterBtn.addEventListener('click', () => {
            if (selectedPlaceId) openPlaceLetters(selectedPlaceId);
        });
    }

    // Add to basket button
    const addBasketBtn = elements.getById('place-add-basket-btn');
    if (addBasketBtn) {
        addBasketBtn.addEventListener('click', () => {
            if (!selectedPlaceId) return;
            showToast(addEntityToBasket('places', selectedPlaceId));
        });
    }

    // Resolve coordinates button
    const resolveBtn = elements.getById('resolve-coords-btn');
    if (resolveBtn) {
        resolveBtn.addEventListener('click', handleResolveCoordinates);
    }

}

function buildPlacesIndex() {
    for (const role of Object.keys(PLACE_ROLES)) placeIndices[role] = indexPlaces(getAllLetters(), getDataIndices().places, role);
}

/**
 * Index of the places of the given letters in one role, keyed with placeKey like the parser index and
 * the place filter of the state manager (ADR-001). Names stay as the source gives them: the tool
 * does not merge or normalise places (project.md, scope).
 * @param {Array} letters
 * `senders` are the named persons at the place: who sent from it, or in the role of receiving who
 * received there.
 * @param {Object} [sourceIndex] - dataIndices.places, the fallback for coordinates
 * @param {'sent'|'received'} [role]
 * @returns {Object<string, Object>}
 */
export function indexPlaces(letters, sourceIndex, role = 'sent') {
    const index = {};

    letters.forEach(letter => letterPlaces(letter, role).forEach((named, placeId) => {
        const hasCoordinates = Boolean(placeCoordinates(named, sourceIndex));

        if (!index[placeId]) {
            index[placeId] = {
                id: placeId,
                name: named.name || placeId,
                geonames_id: named.geonames_id,
                precision: named.precision || (hasCoordinates ? 'exact' : 'region'),
                hasCoordinates: false,
                letterCount: 0,
                senders: new Set(),
                years: []
            };
        }

        const place = index[placeId];
        place.letterCount++;
        place.hasCoordinates ||= hasCoordinates;
        const year = axisYear(letter);
        if (year !== null) place.years.push(year);
        for (const senderId of namedPersons(letter, PLACE_ROLES[role].persons).keys()) place.senders.add(senderId);
    }));

    // Sender count and year range over all letters describe the place itself in the list
    Object.values(index).forEach(place => {
        place.senderCount = place.senders.size;
        place.yearMin = place.years.length > 0 ? Math.min(...place.years) : null;
        place.yearMax = place.years.length > 0 ? Math.max(...place.years) : null;
    });
    return index;
}

/**
 * Whether the places of an index have coordinates: 'all', 'none' or 'mixed'. Only a mixed
 * dataset marks the single place without coordinates; where none has any, that is the normal
 * case and is said once for the whole list (design.md, Markierung nur an unsicheren Werten).
 * @param {Object<string, Object>} index - from indexPlaces
 * @returns {'all'|'none'|'mixed'}
 */
export function coordinateCoverage(index) {
    const places = Object.values(index);
    const located = places.filter(p => p.hasCoordinates).length;
    if (located === places.length) return 'all';
    return located === 0 ? 'none' : 'mixed';
}

/**
 * Letters per place in a letter set, with the number whose place the edition inferred, and the
 * letters without a known place in this role
 * @param {Array} letters
 * @param {'sent'|'received'} [role]
 * Senders and years are those of the given letters, so every number of a place row counts the
 * same selection (shared rule 7)
 * @returns {{counts: Object<string, {count: number, inferred: number, senders: Set<string>, yearMin: ?number, yearMax: ?number}>, withoutPlace: number}}
 */
export function countLettersByPlace(letters, role = 'sent') {
    const counts = {};
    let withoutPlace = 0;
    letters.forEach(letter => {
        const named = letterPlaces(letter, role);
        if (named.size === 0) withoutPlace++;
        named.forEach((place, key) => {
            const entry = counts[key] ||= { count: 0, inferred: 0, senders: new Set(), yearMin: null, yearMax: null };
            entry.count++;
            if (place.inferred) entry.inferred++;
            for (const senderId of namedPersons(letter, PLACE_ROLES[role].persons).keys()) entry.senders.add(senderId);
            const year = axisYear(letter);
            if (year !== null) {
                entry.yearMin = entry.yearMin === null ? year : Math.min(entry.yearMin, year);
                entry.yearMax = entry.yearMax === null ? year : Math.max(entry.yearMax, year);
            }
        });
    });
    return { counts, withoutPlace };
}

/**
 * Open inferred places through the same navigation step as the other place letters.
 */
function showInferredLetters(placeId) {
    const checkbox = document.querySelector('input[name="feature"][value="placeInferred"]');
    if (checkbox) openPlaceLetters(placeId, true);
}

/**
 * Letters of the current filter sent from one place or received there
 */
function filteredLettersOfPlace(placeId) {
    return getFilteredLetters().filter(l => letterPlaces(l, getRole()).has(placeId));
}

/**
 * Render the places list
 */
export function renderPlacesList() {
    const container = elements.placesList;
    if (!container) return;

    const role = getRole();
    placesIndex = placeIndices[role];
    updateMissingCoordinatesBanner();
    const { counts, withoutPlace } = countLettersByPlace(getFilteredLetters(), role);
    // The other role as a second figure, only where the holding names receiving places
    const otherRole = role === 'sent' ? 'received' : 'sent';
    const others = Object.keys(placeIndices.received).length ? countLettersByPlace(getFilteredLetters(), otherRole).counts : null;
    const hints = placeHints(getAllLetters());
    const words = role === 'sent' ? { one: 'Absender', many: 'Absender', other: 'empfangen' } : { one: 'Empfänger', many: 'Empfänger', other: 'abgesandt' };
    const coverage = coordinateCoverage(placesIndex);
    renderPlacesNote(coverage, Object.keys(counts).length, withoutPlace);

    let places = Object.values(placesIndex)
        .filter(place => counts[place.id]?.count > 0)
        .map(place => ({
            ...place,
            filteredCount: counts[place.id].count,
            otherCount: others?.[place.id]?.count || 0,
            hint: hints.get(place.id) || '',
            inferredCount: counts[place.id].inferred,
            senderCount: counts[place.id].senders.size,
            yearMin: counts[place.id].yearMin,
            yearMax: counts[place.id].yearMax
        }));

    // Apply search filter
    if (placesSearchTerm) {
        places = places.filter(place =>
            searchableText(`${place.name} ${place.hint}`).includes(placesSearchTerm)
        );
    }

    // Apply sort
    switch (placesSortOrder) {
        case 'count-desc':
            places.sort((a, b) => b.filteredCount - a.filteredCount);
            break;
        case 'count-asc':
            places.sort((a, b) => a.filteredCount - b.filteredCount);
            break;
        case 'name-asc':
            places.sort((a, b) => a.name.localeCompare(b.name, 'de'));
            break;
        case 'name-desc':
            places.sort((a, b) => b.name.localeCompare(a.name, 'de'));
            break;
    }

    // Missing coordinates are marked per place only where other places have them
    const markMissing = coverage === 'mixed';
    container.innerHTML = places.map(place => {
        const isActive = selectedPlaceId === place.id;
        const yearRange = place.yearMin && place.yearMax
            ? `${place.yearMin}–${place.yearMax}`
            : '';
        const precisionClass = markMissing ? getPlacePrecisionClass(place.precision) : '';
        const noCoordIcon = markMissing && !place.hasCoordinates ? ' <span class="place-nocoord">ohne Koordinaten</span>' : '';
        const meta = [plural(place.senderCount, words.one, words.many), yearRange,
            place.inferredCount > 0 ? `davon ${place.inferredCount} erschlossen` : '',
            place.otherCount > 0 ? `${place.otherCount.toLocaleString('de-DE')} ${words.other}` : ''].filter(Boolean).join(' | ');
        const hint = place.hint ? ` <span class="place-hint">${escapeHtml(place.hint)}</span>` : '';
        return `
            <div class="entity-card ${isActive ? 'active' : ''} ${precisionClass}" role="button" tabindex="0" aria-pressed="${isActive}" data-place-id="${escapeHtml(place.id)}">
                <div class="entity-card-info">
                    <div class="entity-card-name ${precisionClass}" title="${escapeHtml(place.name)}">${escapeHtml(place.name)}${hint}${noCoordIcon}</div>
                    <div class="entity-card-meta">${meta}</div>
                </div>
                <div class="entity-card-count">${place.filteredCount.toLocaleString('de-DE')}</div>
            </div>
        `;
    }).join('');

    // The table of the places at the place of every view's table, under one quiet link (rule 4)
    renderDataTable(elements.getById('places-table'), {
        caption: `${PLACE_ROLES[role].many} der Auswahl`,
        label: 'Orte als Tabelle',
        columns: ['Ort', role === 'sent' ? 'Briefe' : 'Empfangene Briefe', words.many, 'Erstes Jahr', 'Letztes Jahr', 'Koordinaten',
            ...(others ? [role === 'sent' ? 'Empfangene Briefe' : 'Abgesandte Briefe'] : [])],
        rawColumns: ['Erstes Jahr', 'Letztes Jahr'],
        rows: places.map(place => [`${place.name}${place.hint ? ` (${place.hint})` : ''}`, place.filteredCount, place.senderCount,
            place.yearMin ?? '', place.yearMax ?? '', place.hasCoordinates ? 'ja' : 'nein',
            ...(others ? [place.otherCount] : [])])
    });

    // Add click handlers
    container.querySelectorAll('.entity-card').forEach(card => {
        card.addEventListener('click', () => {
            const placeId = card.dataset.placeId;
            selectPlace(placeId);
        });
    });

    // The open detail follows the filter like the list, otherwise its numbers would contradict the list
    if (selectedPlaceId && Object.hasOwn(counts, selectedPlaceId)) {
        renderPlaceDetail(selectedPlaceId);
    } else {
        const invalid = Boolean(selectedPlaceId);
        clearPlaceDetail();
        if (invalid) onDetailChange();
    }
}

/**
 * One sentence each for what holds for the whole list instead of for single places: that no
 * place has coordinates, and how many letters name no sending place
 */
function renderPlacesNote(coverage, placeCount, withoutPlace) {
    const note = elements.getById('places-note');
    if (!note) return;
    const role = PLACE_ROLES[getRole()];
    const sentences = [];
    if (coverage === 'none' && placeCount > 0) {
        sentences.push(`Der Datensatz nennt für keinen seiner ${Object.keys(placesIndex).length.toLocaleString('de-DE')} ${role.many} Koordinaten. Die Orte stehen deshalb nur in dieser Liste, nicht auf der Karte.`);
    }
    if (withoutPlace > 0) {
        sentences.push(withoutPlace === 1
            ? `1 Brief nennt keinen bekannten ${role.one} und fehlt in dieser Liste.`
            : `${withoutPlace.toLocaleString('de-DE')} Briefe nennen keinen bekannten ${role.one} und fehlen in dieser Liste.`);
    }
    note.textContent = sentences.join(' ');
    note.classList.toggle('hidden', sentences.length === 0);
}

/**
 * Select a place and show its details
 */
function selectPlace(placeId) {
    if (!Object.hasOwn(placesIndex, placeId)) return;
    const changed = selectedPlaceId !== placeId;
    selectedPlaceId = placeId;

    document.querySelectorAll('.entity-card[data-place-id]').forEach(card => {
        const active = card.dataset.placeId === placeId;
        card.classList.toggle('active', active);
        card.setAttribute('aria-pressed', String(active));
    });

    renderPlaceDetail(placeId);
    if (changed) onDetailChange(true);
    focusPlaceDetail();
}

/**
 * Close the detail when the selected place has no letters under the current filter
 */
function clearPlaceDetail() {
    selectedPlaceId = null;
    elements.getById('place-detail-empty')?.classList.remove('hidden');
    elements.getById('place-detail-content')?.classList.add('hidden');
}

/**
 * Render the detail panel of a place from the filtered letters, so count, senders, years
 * and languages describe the same letter set
 */
function renderPlaceDetail(placeId) {
    const place = placesIndex[placeId];
    if (!place) return;

    const placeLetters = filteredLettersOfPlace(placeId);
    const filteredCount = placeLetters.length;
    const role = getRole();
    const personsHere = PLACE_ROLES[role].persons;

    const senders = new Map();
    const yearCounts = {};
    const languages = {};
    placeLetters.forEach(letter => {
        for (const [senderId, sender] of namedPersons(letter, personsHere)) {
            const entry = senders.get(senderId) || { name: sender.name || senderId, count: 0 };
            entry.count++;
            senders.set(senderId, entry);
        }
        const year = axisYear(letter);
        if (year !== null) yearCounts[year] = (yearCounts[year] || 0) + 1;
        if (letter.language?.code) {
            languages[letter.language.code] = (languages[letter.language.code] || 0) + 1;
        }
    });
    const topSenders = [...senders.values()].sort((a, b) => b.count - a.count).slice(0, 5);

    const emptyState = elements.getById('place-detail-empty');
    const content = elements.getById('place-detail-content');
    if (emptyState) emptyState.classList.add('hidden');
    if (content) content.classList.remove('hidden');

    const titleEl = elements.getById('place-detail-title');
    const countEl = elements.getById('place-detail-count');
    const hint = placeHints(getAllLetters()).get(placeId);
    if (titleEl) titleEl.innerHTML = `${escapeHtml(place.name)}${hint ? ` <span class="place-hint">${escapeHtml(hint)}</span>` : ''}`;
    elements.getById('place-top-title').textContent = role === 'sent' ? 'Häufigste Absender' : 'Häufigste Empfänger';
    // The basket analyses the letters sent from its places, so a place that only receives stays out
    elements.getById('place-add-basket-btn')?.classList.toggle('hidden', !Object.hasOwn(placeIndices.sent, placeId));
    if (countEl) {
        // The inferred number leads to exactly those letters, through the existing feature filter
        const inferredCount = placeLetters.filter(l => letterPlaces(l, role).get(placeId).inferred).length;
        const canShow = inferredCount > 0 && role === 'sent' && document.querySelector('input[name="feature"][value="placeInferred"]');
        // The one count form of the page: the letters of the place under the filter of all its letters
        const ofAll = countOf(filteredCount, place.letterCount, place.letterCount === 1 ? 'Brief' : 'Briefe', 'Briefen');
        countEl.innerHTML = escapeHtml(role === 'sent' ? ofAll : `${ofAll} empfangen`) + (inferredCount === 0 ? ''
            : canShow ? `, davon <button type="button" class="view-header__link place-inferred-btn" title="Briefe dieses Orts zeigen, deren Ort die Edition erschlossen hat">${inferredCount} erschlossen</button>`
            : `, davon ${inferredCount} erschlossen`);
        // The button is rebuilt with the count, so it is found in its container, not via the id cache
        countEl.querySelector('.place-inferred-btn')?.addEventListener('click', () => showInferredLetters(placeId));
    }

    const sendersContainer = elements.getById('place-top-senders');
    if (sendersContainer) {
        const maxCount = topSenders.length > 0 ? topSenders[0].count : 1;
        const unnamed = lettersWithUnnamed(placeLetters, personsHere).length;
        sendersContainer.innerHTML = topSenders.map(s => {
            const barWidth = (s.count / maxCount) * 100;
            return `<div class="entity-stat-row">
                <span class="entity-stat-name">${escapeHtml(s.name)}</span>
                <span class="entity-stat-count">${s.count}</span>
                <div class="entity-stat-bar">
                    <div class="entity-stat-bar-fill" style="width: ${barWidth}%"></div>
                </div>
            </div>`;
        }).join('') + (unnamed ? `<p class="no-data">${unnamedNote(unnamed, role === 'sent' ? 'ungenanntem Absender' : 'ungenanntem Empfänger')}</p>` : '');
    }

    const timelineContainer = elements.getById('place-timeline');
    // The line on letters without a year of the place shown before
    timelineContainer?.parentElement.querySelectorAll(':scope > :is(.no-data, .entity-mini-timeline__ends)').forEach(line => line.remove());
    timelineContainer?.classList.remove('entity-mini-timeline--apart');
    const years = Object.keys(yearCounts).map(Number);
    if (timelineContainer && years.length > 0) {
        const yearMin = Math.min(...years);
        const yearMax = Math.max(...years);
        const maxCount = Math.max(...Object.values(yearCounts));
        const bars = [];
        for (let y = yearMin; y <= yearMax; y++) {
            const count = yearCounts[y] || 0;
            const height = count > 0 ? Math.max(4, (count / maxCount) * 100) : 0;
            bars.push(`<div class="entity-mini-timeline-bar" style="height: ${height}%" title="${y}: ${count}"></div>`);
        }
        timelineContainer.innerHTML = bars.join('');
        timelineContainer.classList.toggle('entity-mini-timeline--apart', bars.length <= 40);
        const withoutYear = filteredCount - Object.values(yearCounts).reduce((sum, n) => sum + n, 0);
        if (withoutYear) {
            timelineContainer.insertAdjacentHTML('afterend', `<p class="no-data">dazu ${plural(withoutYear, 'Brief', 'Briefe')} ohne eindeutiges Jahr</p>`);
        }
        timelineContainer.insertAdjacentHTML('afterend', `<div class="entity-mini-timeline__ends"><span>${yearMin}</span>${yearMax > yearMin ? `<span>${yearMax}</span>` : ''}</div>`);
    } else if (timelineContainer) {
        timelineContainer.innerHTML = '<p class="no-data">Keine Zeitdaten</p>';
    }

    const languagesContainer = elements.getById('place-languages');
    if (languagesContainer) {
        // A dataset without language data would leave an empty section under its heading
        languagesContainer.closest('.entity-detail-section')?.classList.toggle('hidden', Object.keys(languages).length === 0);
        languagesContainer.innerHTML = Object.entries(languages)
            .sort((a, b) => b[1] - a[1])
            .map(([code, count]) => {
                const color = LANGUAGE_COLORS[code] || LANGUAGE_COLORS.other;
                return `<span class="entity-tag" style="border-left: 3px solid ${color}">${escapeHtml(languageLabel(code))} (${count})</span>`;
            }).join('');
    }

    const geonamesLink = elements.getById('place-geonames-link');
    if (geonamesLink && place.geonames_id) {
        geonamesLink.href = `https://www.geonames.org/${encodeURIComponent(place.geonames_id)}`;
        geonamesLink.style.display = '';
    } else if (geonamesLink) {
        geonamesLink.style.display = 'none';
    }

}

/**
 * Update missing coordinates banner in Places View
 */
function updateMissingCoordinatesBanner() {
    const banner = elements.getById('places-missing-coords-banner');
    const countSpan = elements.getById('places-missing-count');

    if (!banner || !countSpan) return;

    // All places missing on the map are counted; only those with a GeoNames id can be looked up
    const missing = Object.values(placesIndex).filter(p => !p.hasCoordinates);
    const missingCount = missing.length;
    // One request serves both roles, so changing between them asks for nothing again
    const missingIds = [...new Set(Object.values(placeIndices).flatMap(index => Object.values(index))
        .filter(p => !p.hasCoordinates).map(p => p.geonames_id).filter(Boolean))];

    if (missingCount > 0) {
        const total = Object.keys(placesIndex).length;
        countSpan.textContent = countOf(missingCount, total, missingCount === 1 && total === 1 ? 'Ort' : 'Orte', 'Orten');
        banner.classList.remove('hidden');
        banner.dataset.missingIds = JSON.stringify(missingIds);
        elements.getById('resolve-coords-btn')?.classList.toggle('hidden', missingIds.length === 0);
    } else {
        banner.classList.add('hidden');
    }
}

/**
 * Handle coordinate resolution button click
 */
async function handleResolveCoordinates() {
    const banner = elements.getById('places-missing-coords-banner');
    const btn = elements.getById('resolve-coords-btn');

    if (!banner || !btn) return;

    const missingIds = JSON.parse(banner.dataset.missingIds || '[]');

    if (missingIds.length === 0) {
        showToast('Keine Orte zum Auflösen gefunden');
        return;
    }

    // Disable button and show loading state
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Lade Koordinaten...';

    try {
        // Dynamically import the geonames enrichment module
        const { resolveGeoNamesCoordinates, applyCoordinatesToData } = await import('../geonames-enrichment.js');

        // Resolve coordinates
        const coordinates = await resolveGeoNamesCoordinates(missingIds, (loaded, total) => {
            btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${loaded}/${total}`;
        });

        // Apply coordinates to current data
        const allLetters = getAllLetters();
        const dataIndices = getDataIndices();
        const currentData = {
            letters: allLetters,
            indices: dataIndices
        };

        applyCoordinatesToData(currentData, coordinates);

        // Rebuild places index
        buildPlacesIndex();
        renderPlacesList();

        // Notify parent about data update
        if (onDataUpdated) {
            onDataUpdated(coordinates);
        }

        const resolvedCount = Object.keys(coordinates).length;
        showToast(resolvedCount === missingIds.length ? `Alle ${resolvedCount} Orte haben jetzt Koordinaten`
            : `Koordinaten gefunden für ${resolvedCount} von ${missingIds.length} Orten`);

    } catch (error) {
        console.error('Failed to resolve coordinates:', error);
        showToast(`Koordinaten nicht geladen: ${error.message}`);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-globe"></i> Koordinaten nachladen';
    }
}
