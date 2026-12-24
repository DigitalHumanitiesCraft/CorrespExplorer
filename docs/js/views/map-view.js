// Map view: the sending or receiving places of the filtered letters as clustered circles on a MapLibre map,
// places and clusters coloured by their dominant language, with a popup per place. The map and
// its external basemap are created when the view is first shown.

import { LANGUAGE_COLORS, MAP_DEFAULTS, NO_LANGUAGE, languageLabel } from '../constants.js';
import { languageCategory, languageColor } from '../selection-ui.js';
import { isInBasket } from '../basket.js';
import { axisYear, escapeHtml, ignoreMissingStyleImages, prefersReducedMotion, showToast, namedPersons, isUnnamedPerson, placeCoordinates } from '../utils.js';
import { PLACE_ROLES, letterPlaces, placeHints } from '../place-model.js';
import { mapFrame } from '../mini-figures.js';
import { formatNumber as fmt, unnamedNote } from '../formatters.js';
import { elements } from '../dom-cache.js';
import { readTokens, toggleBasketButton } from './view-support.js';

let deps = {};
// MapLibre manages its own state, so the instance stays outside the state manager
let map;
let handlersSetup = false;
let mapInitialized = false;
// 'uniform' (single colour) or 'language' (by dominant language)
let mapColorMode = 'language';

/**
 * @param {Object} dependencies
 * @param {Function} dependencies.getPlaceAggregation - places of the filtered letters, from aggregateLettersByPlace
 * @param {Function} dependencies.getRole - 'sent' or 'received'
 * @param {Function} dependencies.getAllLetters
 * @param {Function} dependencies.applyPlaceFilter - in the role shown
 * @param {Function} dependencies.applyPersonFilter
 * @param {Function} dependencies.revealLetters - opens the letters of the selection below the map
 * @param {Function} dependencies.renderLanguageKey - draws the shared language key into a host
 */
export function initMapView(dependencies) {
    deps = dependencies;
    bindMapControls();
}

// Redraw the markers after the aggregation changed; before the map has loaded, its load handler
// draws the current aggregation itself. The key follows with the render of the view (resizeMap)
export function updateMapPlaces() {
    if (!map || !mapInitialized) return;
    renderPlaceMarkers(deps.getPlaceAggregation());
}

/**
 * Show the map: the first call creates it, so style and tiles of the external basemap are
 * requested only when a reader opens the map (ADR-006); later calls let it measure its container,
 * which it can only while visible
 */
export function resizeMap() {
    deps.renderLanguageKey?.(elements.getById('map-key'));
    if (!map) createMap(); else map.resize();
    if (fitPending) fitMapPlaces();
}

let fitPending = false;

/** Move the map to the places of the role shown, after a change between sent and received */
export function fitMapPlaces() {
    // A hidden map has no size to fit into; it catches up when it is shown
    fitPending = Boolean(map) && !map.getContainer().clientWidth;
    if (fitPending) return;
    const extent = map && mapExtent(Object.values(deps.getPlaceAggregation()));
    // Without a movement, because the heading above can change the height of the map at the same
    // moment and MapLibre stops a movement when it is resized
    if (extent) map.fitBounds(extent, { ...FIT, animate: false });
}

// The sides leave room for the buttons that lie on the map
const FIT = { padding: { top: 48, bottom: 48, left: 64, right: 64 }, maxZoom: 8 };
// A far-off place gives way only with at most this share of the letters
const FAR_SHARE = 0.2;

/**
 * The extent the map opens on, as [[west, south], [east, north]]: the places within the frame of
 * most letters (mapFrame), and of these a single place gives way whose absence would halve the
 * extent. The places outside stay on the map and are one button away.
 * @param {Array<{lat: number, lon: number, letter_count: number}>} places
 * @returns {[[number, number], [number, number]]|null}
 */
export function mapExtent(places) {
    const frame = mapFrame(places.map(p => [p.lat, p.lon, p.letter_count]));
    if (!frame) return null;
    let inside = places.filter(p => p.lat >= frame.latMin && p.lat <= frame.latMax && p.lon >= frame.lonMin && p.lon <= frame.lonMax);
    const total = inside.reduce((sum, p) => sum + p.letter_count, 0);
    const ends = list => {
        const lats = list.map(p => p.lat);
        const lons = list.map(p => p.lon);
        return [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]];
    };
    const size = list => {
        const [[west, south], [east, north]] = ends(list);
        return Math.max((east - west) * Math.cos((south + north) / 360 * Math.PI), north - south);
    };
    while (inside.length > 3) {
        const [[west, south], [east, north]] = ends(inside);
        const far = inside.filter(p => p.letter_count <= total * FAR_SHARE && (p.lon === west || p.lon === east || p.lat === south || p.lat === north))
            .map(p => inside.filter(other => other !== p))
            .find(rest => size(rest) < size(inside) / 2);
        if (!far) break;
        inside = far;
    }
    return ends(inside);
}

// Aggregate letters by their place in one role for the map; places are keyed with placeKey (ADR-001),
// so a place without GeoNames id still appears when its index entry carries coordinates
export function aggregateLettersByPlace(letters, placesIndex, role = 'sent') {
    const places = {};
    const personsHere = PLACE_ROLES[role].persons;

    letters.forEach(letter => letterPlaces(letter, role).forEach((named, placeId) => {
        const at = placeCoordinates(named, placesIndex);
        if (!at) return;

        if (!places[placeId]) {
            places[placeId] = {
                id: placeId,
                name: named.name || placeId,
                ...at,
                letter_count: 0,
                unnamedLetters: 0,
                years: new Set(),
                senderCounts: {},
                languages: new Set(),
                languageCounts: {},
                letterIds: []
            };
        }

        places[placeId].letter_count++;
        places[placeId].letterIds.push(letter.id);
        if (personsHere(letter).some(isUnnamedPerson)) places[placeId].unnamedLetters++;
        const year = axisYear(letter);
        if (year !== null) places[placeId].years.add(year);
        for (const [senderId, sender] of namedPersons(letter, personsHere)) {
            places[placeId].senderCounts[senderId] ??= { count: 0, name: sender.name || senderId };
            places[placeId].senderCounts[senderId].count++;
        }
        if (letter.language?.code) {
            const langCode = letter.language.code;
            places[placeId].languages.add(langCode);
            places[placeId].languageCounts[langCode] = (places[placeId].languageCounts[langCode] || 0) + 1;
        }
    }));

    // Convert Sets to arrays and calculate the top senders
    Object.values(places).forEach(place => {
        place.years = Array.from(place.years).sort();
        place.languages = Array.from(place.languages);
        // Sort senders by letter count (descending), include ID for linking
        place.topSenders = Object.entries(place.senderCounts)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 5)
            .map(([id, data]) => ({ name: data.name, count: data.count, id }));
        place.senderCount = Object.keys(place.senderCounts).length;
    });

    return places;
}

// Map styles; the light style is the default (design.md, Karte), dark stays one click away
let currentMapStyle = 'light';

// OpenFreeMap needs no API key; its styles carry the OpenFreeMap/OpenMapTiles/OSM attribution
// (CARTO raster tiles now return an "API key required" placeholder)
const mapStyles = {
    'light': 'https://tiles.openfreemap.org/styles/positron',
    'dark': 'https://tiles.openfreemap.org/styles/dark'
};

function createMap() {
    const extent = mapExtent(Object.values(deps.getPlaceAggregation()));

    map = new maplibregl.Map({
        container: 'map',
        style: mapStyles[currentMapStyle],
        // Europe where the selection has no place to show
        ...(extent ? { bounds: extent, fitBoundsOptions: FIT } : { center: [10, 50], zoom: 4 }),
        locale: {
            'Map.Title': 'Karte der Orte',
            'NavigationControl.ZoomIn': 'Hineinzoomen',
            'NavigationControl.ZoomOut': 'Herauszoomen',
            'NavigationControl.ResetBearing': 'Nach Norden ausrichten'
        }
    });

    ignoreMissingStyleImages(map);

    // design.md, Karte: the light basemap shows beige land and light-blue water. The paint of the
    // loaded OpenFreeMap style is changed in place, so no further style or tile is fetched
    map.on('style.load', () => {
        if (currentMapStyle === 'light') applyPaperBasemap(map);
    });

    // top-left, because the layer and colour buttons (.map-controls) sit top-right
    map.addControl(new maplibregl.NavigationControl(), 'top-left');

    // Fallback without the basemap service: a plain background keeps the place markers usable
    let usingFallbackStyle = false;
    map.on('error', () => {
        if (mapInitialized || usingFallbackStyle || map.isStyleLoaded()) return;
        usingFallbackStyle = true;
        const background = readTokens({ bg: '--color-bg-light' }).bg;
        map.setStyle({
            version: 8,
            sources: {},
            layers: [{ id: 'background', type: 'background', paint: { 'background-color': background } }]
        });
        showToast('Grundkarte nicht erreichbar, Orte werden ohne Kartenhintergrund gezeigt');
    });

    map.on('load', () => {
        renderPlaceMarkers(deps.getPlaceAggregation());
        updateLayerSwitcherButton(currentMapStyle);
        mapInitialized = true;
    });
}

// The two buttons in the corner of the map work before the map exists; they act on it once it does
function bindMapControls() {
    elements.getById('layer-switcher')?.addEventListener('click', () => {
        if (!map) return;
        currentMapStyle = (currentMapStyle === 'light') ? 'dark' : 'light';
        setMapStyle(currentMapStyle);
    });
    elements.mapColorToggle?.addEventListener('click', toggleMapColorMode);
    elements.getById('map-all-places')?.addEventListener('click', () => {
        const places = Object.values(deps.getPlaceAggregation());
        if (!map || !places.length) return;
        const bounds = new maplibregl.LngLatBounds();
        places.forEach(p => bounds.extend([p.lon, p.lat]));
        map.fitBounds(bounds, { ...FIT, animate: !prefersReducedMotion() });
    });
}

// Land layers of the Positron style that take the paper colour; missing layers are skipped,
// so a changed upstream style degrades to its own colours instead of failing
const PAPER_LAND_LAYERS = ['background', 'park', 'landuse_residential', 'landcover_wood', 'road_area_pier'];

function applyPaperBasemap(targetMap) {
    const land = readTokens({ land: '--color-map-land' }).land;
    for (const id of PAPER_LAND_LAYERS) {
        const layer = targetMap.getLayer(id);
        if (layer) targetMap.setPaintProperty(id, layer.type === 'background' ? 'background-color' : 'fill-color', land);
    }
    if (targetMap.getLayer('water')) targetMap.setPaintProperty('water', 'fill-color', readTokens({ water: '--color-map-water' }).water);
}

function setMapStyle(styleKey) {
    const styleUrl = mapStyles[styleKey];
    if (!styleUrl) return;

    // Before the change, because the layers are carried over with the paint they have
    updateMapColors();
    // setStyle replaces the whole style, so the data sources and their layers are carried over
    map.setStyle(styleUrl, {
        transformStyle: (previous, next) => {
            if (!previous) return next;
            const ownSources = Object.keys(previous.sources).filter(id => !(id in next.sources));
            return {
                ...next,
                sources: {
                    ...next.sources,
                    ...Object.fromEntries(ownSources.map(id => [id, previous.sources[id]]))
                },
                layers: [...next.layers, ...previous.layers.filter(layer => ownSources.includes(layer.source))]
            };
        }
    });

    updateLayerSwitcherButton(styleKey);
}

function updateLayerSwitcherButton(styleKey) {
    const layerSwitcherBtn = elements.getById('layer-switcher');
    if (layerSwitcherBtn) {
        layerSwitcherBtn.innerHTML = (styleKey === 'light') ? '<i class="fas fa-moon" aria-hidden="true"></i>' : '<i class="fas fa-sun" aria-hidden="true"></i>';
        layerSwitcherBtn.title = (styleKey === 'light') ? 'Dunklen Kartenlayer aktivieren' : 'Hellen Kartenlayer aktivieren';
    }
}

// The language categories of the page (rule 11): each place carries its letters per category as
// properties n0, n1, ..., which the clusters sum, so a cluster takes the colour of the category with
// the most letters, as a single place does (design.md, rule 5)
const categories = () => Object.keys(LANGUAGE_COLORS);

/**
 * Letters of a place per language category, in the order of categories()
 * @param {Object} place - from aggregateLettersByPlace
 * @param {string[]} order
 * @returns {number[]}
 */
function placeCategoryCounts(place, order) {
    const counts = order.map(() => 0);
    let withLanguage = 0;
    Object.entries(place.languageCounts).forEach(([code, n]) => {
        const index = order.indexOf(languageCategory(code));
        if (index >= 0) counts[index] += n;
        withLanguage += n;
    });
    const none = order.indexOf(NO_LANGUAGE);
    if (none >= 0) counts[none] += place.letter_count - withLanguage;
    return counts;
}

// Convert place aggregation to GeoJSON
function placesToGeoJSON(places) {
    const features = [];
    const order = categories();

    Object.values(places).forEach(place => {
        const counts = placeCategoryCounts(place, order);
        // The first of the largest counts, so ties go to the earlier category of the page order
        const dominant = order[counts.indexOf(Math.max(...counts))] || NO_LANGUAGE;
        const langColor = languageColor(dominant);

        features.push({
            type: 'Feature',
            geometry: {
                type: 'Point',
                coordinates: [place.lon, place.lat]
            },
            properties: {
                id: place.id,
                name: place.name,
                letter_count: place.letter_count,
                sender_count: place.senderCount,
                unnamed_letters: place.unnamedLetters,
                language_count: place.languages.length,
                year_min: place.years.length > 0 ? Math.min(...place.years) : null,
                year_max: place.years.length > 0 ? Math.max(...place.years) : null,
                top_senders: JSON.stringify(place.topSenders),
                languages: place.languages.join(', '),
                language_color: langColor,
                ...Object.fromEntries(counts.map((n, i) => [`n${i}`, n]))
            }
        });
    });

    return {
        type: 'FeatureCollection',
        features: features
    };
}

// Render place markers on map
function renderPlaceMarkers(places) {
    const geojson = placesToGeoJSON(places);

    if (map.getSource('places')) {
        map.getSource('places').setData(geojson);
    } else {
        map.addSource('places', {
            type: 'geojson',
            data: geojson,
            cluster: true,
            clusterMaxZoom: MAP_DEFAULTS.clusterMaxZoom,
            clusterRadius: MAP_DEFAULTS.clusterRadius,
            clusterProperties: {
                'total_letters': ['+', ['get', 'letter_count']],
                ...Object.fromEntries(categories().map((_, i) => [`n${i}`, ['+', ['get', `n${i}`]]]))
            }
        });
    }

    if (!map.getLayer('places-clusters')) {
        addMapLayers();
    }

    if (!handlersSetup) {
        setupEventHandlers();
        handlersSetup = true;
    }
}

// Add map layers
function addMapLayers() {
    const { outline } = readTokens({ outline: '--color-bg' });

    // Cluster layer: in the colour of the language with the most letters among its places
    map.addLayer({
        id: 'places-clusters',
        type: 'circle',
        source: 'places',
        filter: ['has', 'point_count'],
        paint: {
            'circle-color': getClusterColorExpression(),
            'circle-radius': [
                'step',
                ['get', 'total_letters'],
                15,
                50, 20,
                200, 25,
                500, 30,
                1000, 35
            ],
            'circle-opacity': clusterOpacity(),
            'circle-stroke-width': 2,
            'circle-stroke-color': outline
        }
    });

    // Cluster count label
    map.addLayer({
        id: 'places-cluster-count',
        type: 'symbol',
        source: 'places',
        filter: ['has', 'point_count'],
        layout: {
            'text-field': ['number-format', ['get', 'total_letters'], { locale: 'de-DE' }],
            'text-font': ['Noto Sans Regular'],
            'text-size': 12
        },
        paint: clusterLabelPaint()
    });

    // Individual place markers - color by language or uniform
    map.addLayer({
        id: 'places-layer',
        type: 'circle',
        source: 'places',
        filter: ['!', ['has', 'point_count']],
        paint: {
            'circle-color': getMapCircleColorExpression(),
            'circle-radius': [
                'interpolate',
                ['linear'],
                ['get', 'letter_count'],
                1, 6,
                10, 10,
                50, 14,
                200, 18,
                500, 22
            ],
            'circle-stroke-width': 2,
            'circle-stroke-color': outline,
            'circle-opacity': 0.85
        }
    });
}

// Get the circle color expression based on current color mode
function getMapCircleColorExpression() {
    if (mapColorMode === 'uniform') {
        return readTokens({ data: '--color-data' }).data;
    }

    // A place carries the colour of its dominant category as a property
    return ['get', 'language_color'];
}

/**
 * The colour of a cluster: the category whose summed letters are largest, ties going to the earlier
 * category of the page order; in the uniform mode the data colour
 * @returns {Array|string} MapLibre expression
 */
function getClusterColorExpression() {
    if (mapColorMode === 'uniform') return readTokens({ data: '--color-data' }).data;
    const order = categories();
    const n = i => ['get', `n${i}`];
    const cases = ['case'];
    order.forEach((key, i) => {
        // Larger than every earlier category and not smaller than every later one
        const wins = order.map((_, j) => (j === i ? null : [j < i ? '>' : '>=', n(i), n(j)])).filter(Boolean);
        cases.push(wins.length ? ['all', ...wins] : true, languageColor(key));
    });
    cases.push(languageColor('other'));
    return cases;
}

// A translucent circle takes the ground of the dark map, or lightens the one dark data colour, and its
// number loses contrast
const clusterOpacity = () => (mapColorMode === 'uniform' || currentMapStyle === 'dark' ? 0.95 : 0.7);

// Ink on a paper halo stays legible on every language colour of the clusters; on the one dark data
// colour it is paper on that colour
function clusterLabelPaint() {
    const { ink, paper, data } = readTokens({ ink: '--color-text', paper: '--color-bg', data: '--color-data' });
    const uniform = mapColorMode === 'uniform';
    return {
        'text-color': uniform ? paper : ink,
        'text-halo-color': uniform ? data : paper,
        'text-halo-width': 1.5
    };
}

// Update map marker colors when color mode changes
function updateMapColors() {
    if (!map || !map.getLayer('places-layer')) return;

    map.setPaintProperty('places-layer', 'circle-color', getMapCircleColorExpression());
    map.setPaintProperty('places-clusters', 'circle-color', getClusterColorExpression());
    map.setPaintProperty('places-clusters', 'circle-opacity', clusterOpacity());
    Object.entries(clusterLabelPaint()).forEach(([name, value]) => map.setPaintProperty('places-cluster-count', name, value));
}

// Toggle map color mode
function toggleMapColorMode() {
    mapColorMode = (mapColorMode === 'language') ? 'uniform' : 'language';
    updateMapColors();
    // The key stays the language filter but explains no colour of the map any more
    elements.getById('map-key').classList.toggle('view-key--colourless', mapColorMode === 'uniform');

    // The accessible name stays "Nach Sprache einfärben", aria-pressed carries the state
    const btn = elements.mapColorToggle;
    if (btn) {
        const byLanguage = mapColorMode === 'language';
        btn.setAttribute('aria-pressed', String(byLanguage));
        btn.innerHTML = byLanguage ? '<i class="fas fa-palette" aria-hidden="true"></i>' : '<i class="fas fa-circle" aria-hidden="true"></i>';
        btn.title = byLanguage ? 'Einheitliche Farbe verwenden' : 'Nach Sprache einfärben';
    }
}

// Setup event handlers
function setupEventHandlers() {
    // Click on individual place
    map.on('click', 'places-layer', (e) => {
        const props = e.features[0].properties;
        showPlacePopup(e.lngLat, props);
    });

    // Click on cluster
    map.on('click', 'places-clusters', (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['places-clusters'] });
        if (!features.length) return;

        const clusterId = features[0].properties.cluster_id;
        const source = map.getSource('places');

        source.getClusterExpansionZoom(clusterId)
            .then(zoom => {
                map.easeTo({
                    center: features[0].geometry.coordinates,
                    zoom: zoom
                });
            });
    });

    // Hover effects
    map.on('mouseenter', 'places-layer', () => {
        map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'places-layer', () => {
        map.getCanvas().style.cursor = '';
    });

    map.on('mouseenter', 'places-clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'places-clusters', () => {
        map.getCanvas().style.cursor = '';
    });
}

// Show popup for a place
function showPlacePopup(lngLat, props) {
    const yearRange = props.year_min && props.year_max
        ? (props.year_min === props.year_max ? `${props.year_min}` : `${props.year_min}–${props.year_max}`)
        : 'unbekannt';
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const received = deps.getRole() === 'received';
    const hint = placeHints(deps.getAllLetters()).get(props.id);
    const languageNames = (props.languages || '').split(', ').filter(Boolean).map(languageLabel).join(', ');

    // Basket toggle state
    const placeId = props.id;
    const inBasket = isInBasket('places', placeId);

    // Parse top senders from JSON - make them clickable
    let topSendersHtml = '';
    if (props.top_senders) {
        try {
            const topSenders = JSON.parse(props.top_senders);
            if (topSenders.length > 0) {
                const senderItems = topSenders.map(s => {
                    const personId = s.id || '';
                    if (personId) {
                        return `<li><a href="#" class="popup-person-link" data-person-id="${escapeHtml(personId)}">${escapeHtml(s.name)}</a> <span class="popup-sender-count">(${fmt(s.count)})</span></li>`;
                    }
                    return `<li>${escapeHtml(s.name)} <span class="popup-sender-count">(${fmt(s.count)})</span></li>`;
                }).join('');
                const moreText = props.sender_count > 5 ? `<li class="popup-more">... und ${fmt(props.sender_count - 5)} weitere</li>` : '';
                const unnamed = props.unnamed_letters ? `<li class="popup-more">${unnamedNote(props.unnamed_letters, received ? 'ungenanntem Empfänger' : 'ungenanntem Absender')}</li>` : '';
                topSendersHtml = `
                    <div class="popup-top-senders">
                        <p class="popup-label">${received ? 'Häufigste Empfänger' : 'Häufigste Absender'}:</p>
                        <ul>${senderItems}${moreText}${unnamed}</ul>
                    </div>
                `;
            }
        } catch (e) {
            // Fallback if JSON parsing fails
        }
    }

    const html = `
        <div class="popup popup-place" data-place-id="${escapeHtml(placeId)}">
            <div class="popup-header">
                <h3>${escapeHtml(props.name)}${hint ? ` <span class="place-hint">${escapeHtml(hint)}</span>` : ''}</h3>
                <button type="button" class="popup-basket-toggle ${inBasket ? 'in-basket' : ''}"
                        data-type="places" data-id="${escapeHtml(placeId)}"
                        aria-label="Ort im Wissenskorb" aria-pressed="${inBasket}"
                        title="${inBasket ? 'Aus Korb entfernen' : 'Zum Korb hinzufügen'}">
                    <i class="fas fa-star" aria-hidden="true"></i>
                </button>
            </div>
            <div class="popup-stats">
                <p><strong>${fmt(props.letter_count)}</strong> ${props.letter_count === 1 ? 'Brief' : 'Briefe'} ${received ? `an ${plural(props.sender_count, 'Empfänger', 'Empfänger')}` : `von ${plural(props.sender_count, 'Absender', 'Absendern')}`}</p>
                <p class="popup-year-range">${yearRange}</p>
                ${topSendersHtml}
                ${languageNames ? `<p class="popup-languages"><small>Sprachen: ${escapeHtml(languageNames)}</small></p>` : ''}
            </div>
            <div class="popup-actions">
                <button type="button" class="popup-action-btn popup-show-letters" data-place-id="${escapeHtml(placeId)}">
                    <i class="fas fa-envelope" aria-hidden="true"></i> Briefe anzeigen
                </button>
            </div>
        </div>
    `;

    const popup = new maplibregl.Popup()
        .setLngLat(lngLat)
        .setHTML(html)
        .addTo(map);

    // Setup event handlers after popup is added to DOM
    setupPopupEventHandlers(popup);
}

// Setup event handlers for place popup
function setupPopupEventHandlers(popup) {
    const popupEl = popup.getElement();
    if (!popupEl) return;

    popupEl.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        popup.remove();
        map.getCanvas().focus();
    });

    // Basket toggle
    const basketBtn = popupEl.querySelector('.popup-basket-toggle');
    if (basketBtn) {
        basketBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleBasketButton(basketBtn, basketBtn.dataset.type, basketBtn.dataset.id);
        });
    }

    // Show letters button
    const showLettersBtn = popupEl.querySelector('.popup-show-letters');
    if (showLettersBtn) {
        showLettersBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const placeId = showLettersBtn.dataset.placeId;
            popup.remove();
            deps.applyPlaceFilter(placeId);
            deps.revealLetters();
        });
    }

    // Clickable person links
    const personLinks = popupEl.querySelectorAll('.popup-person-link');
    personLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const personId = link.dataset.personId;
            popup.remove();
            deps.applyPersonFilter(personId);
            deps.revealLetters();
        });
    });
}
