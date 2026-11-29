import { MAP_DEFAULTS } from './constants.js';
import { ignoreMissingStyleImages } from './utils.js';
import { readTokens } from './views/view-support.js';

const DETAIL_STYLE = 'https://tiles.openfreemap.org/styles/positron';
const EMPTY_DATA = { type: 'FeatureCollection', features: [] };
const LAND_SOURCE = 'atlas-natural-earth';
const PLACE_SOURCE = 'atlas-place-data';
const SELECTED_SOURCE = 'atlas-selected-data';
const PLACES = 'atlas-place-circles';
const CLUSTERS = 'atlas-cluster-circles';
const PLACE_LABELS = 'atlas-place-labels';
const CLUSTER_LABELS = 'atlas-cluster-labels';
const SELECTED_PLACE = 'atlas-selected-place';
const NAME_IMAGE = 'atlas-name:';
const COUNT_IMAGE = 'atlas-count:';
const COUNT_FORMAT = new Intl.NumberFormat('de-DE');
const MAX_LATITUDE = 85.051129;
const MERCATOR_SCALE_AT_ZOOM_ZERO = 512 / 360;
const STYLE_TIMEOUT = 8000;
const MIN_RADIUS = 4;
const MIN_CLUSTER_RADIUS = 11;
const CLUSTER_RADIUS = 18;
const RADIUS_SCALE = 0.55;
const CLUSTER_RADIUS_SCALE = 0.42;
const TOKENS = {
    land: '--color-map-land', water: '--color-map-water', coast: '--color-border-control',
    text: '--color-text', paper: '--color-bg', data: '--color-data',
    selected: '--color-primary-dark', font: '--font-base'
};

function overviewStyle(land, colors) {
    return {
        version: 8,
        sources: {
            [LAND_SOURCE]: {
                type: 'geojson', data: land,
                attribution: '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>'
            }
        },
        layers: [
            { id: 'atlas-water', type: 'background', paint: { 'background-color': colors.water } },
            { id: 'atlas-land', type: 'fill', source: LAND_SOURCE, paint: { 'fill-color': colors.land } },
            {
                id: 'atlas-borders', type: 'line', source: LAND_SOURCE,
                paint: { 'line-color': colors.coast, 'line-opacity': 0.48, 'line-width': 0.7 }
            }
        ]
    };
}

function placeData(places) {
    return {
        type: 'FeatureCollection',
        features: places.filter(({ lat, lon, count }) =>
            Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180
            && Number.isFinite(count) && count > 0
        ).map(({ id, name, lat, lon, count }) => {
            const labelGap = Math.ceil(Math.max(MIN_RADIUS, RADIUS_SCALE * Math.sqrt(count))) + 3;
            return {
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [lon, lat] },
                properties: { placeId: id, name, count, label: NAME_IMAGE + labelGap + ':' + (name || id) }
            };
        })
    };
}

function addPlaceLayers(map, data, selection, colors) {
    const isCluster = ['has', 'point_count'];
    const isPlace = ['!', isCluster];
    const radius = ['max', MIN_RADIUS, ['*', RADIUS_SCALE, ['sqrt', ['get', 'count']]]];
    map.addSource(PLACE_SOURCE, {
        type: 'geojson', data, cluster: true,
        clusterMaxZoom: MAP_DEFAULTS.clusterMaxZoom, clusterRadius: CLUSTER_RADIUS,
        clusterProperties: { letterCount: ['+', ['get', 'count']] }
    });
    map.addLayer({
        id: PLACES, type: 'circle', source: PLACE_SOURCE, filter: isPlace,
        paint: {
            'circle-radius': radius, 'circle-color': colors.data,
            'circle-opacity': 0.82, 'circle-stroke-width': 1, 'circle-stroke-color': colors.paper
        }
    });
    map.addLayer({
        id: CLUSTERS, type: 'circle', source: PLACE_SOURCE, filter: isCluster,
        paint: {
            'circle-radius': ['max', 4, ['min', 34, ['*', CLUSTER_RADIUS_SCALE, ['sqrt', ['get', 'letterCount']]]]],
            'circle-color': colors.paper, 'circle-opacity': 0.8,
            'circle-stroke-width': 1.5, 'circle-stroke-color': colors.data
        }
    });
    // Keep the outline at the opened place even if zooming out folds it into a cluster.
    map.addSource(SELECTED_SOURCE, { type: 'geojson', data: selection });
    map.addLayer({
        id: SELECTED_PLACE, type: 'circle', source: SELECTED_SOURCE,
        paint: {
            'circle-radius': ['+', 3, radius], 'circle-opacity': 0,
            'circle-stroke-width': 2, 'circle-stroke-color': colors.selected
        }
    });
    map.addLayer({
        id: PLACE_LABELS, type: 'symbol', source: PLACE_SOURCE, filter: isPlace,
        layout: {
            'icon-image': ['get', 'label'], 'icon-anchor': 'top',
            'icon-pitch-alignment': 'viewport', 'icon-padding': 1,
            'symbol-sort-key': ['-', ['get', 'count']]
        }
    });
    map.addLayer({
        id: CLUSTER_LABELS, type: 'symbol', source: PLACE_SOURCE, filter: isCluster,
        layout: {
            'icon-image': ['concat', COUNT_IMAGE, ['to-string', ['get', 'letterCount']]],
            'icon-pitch-alignment': 'viewport',
            'icon-padding': 2,
            'symbol-sort-key': ['-', ['get', 'letterCount']]
        }
    });
}

function addLabelImage(map, canvas, id, colors) {
    const isCount = id.startsWith(COUNT_IMAGE);
    if ((!isCount && !id.startsWith(NAME_IMAGE)) || map.hasImage(id)) return;
    const value = id.slice(isCount ? COUNT_IMAGE.length : NAME_IMAGE.length);
    const separator = value.indexOf(':');
    const count = isCount ? Number(value) : 0;
    const label = isCount ? COUNT_FORMAT.format(count) : value.slice(separator + 1);
    const top = isCount ? 0 : Number(value.slice(0, separator));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Local label images let MapLibre place text without fetching glyphs for archive place names.
    const font = (isCount ? '700 12px ' : '700 13px ') + colors.font;
    ctx.font = font;
    const labelWidth = Math.min(200, Math.ceil(ctx.measureText(label).width)) + 6;
    // Include the ring in its label image so collision detection keeps the two together.
    const radius = isCount ? Math.max(MIN_CLUSTER_RADIUS, labelWidth / 2, Math.min(34, CLUSTER_RADIUS_SCALE * Math.sqrt(count))) : 0;
    const width = isCount ? Math.ceil(radius * 2) + 4 : labelWidth;
    const height = isCount ? width : top + 17;
    const pixelRatio = 2;
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    ctx.scale(pixelRatio, pixelRatio);
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textY = isCount ? height / 2 : top + 8.5;
    if (isCount) {
        ctx.beginPath();
        ctx.arc(width / 2, textY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = colors.paper;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = colors.data;
        ctx.stroke();
    } else {
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = colors.paper;
        ctx.strokeText(label, width / 2, textY, width - 6);
    }
    ctx.fillStyle = colors.text;
    ctx.fillText(label, width / 2, textY, width - 6);
    map.addImage(id, ctx.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio });
}

function mapBounds(bounds) {
    if (bounds?.length !== 4 || !bounds.every(Number.isFinite)) return null;
    const [west, east, south, north] = bounds;
    return [[west, clampLatitude(south)], [east, clampLatitude(north)]];
}

function clampLatitude(value) {
    return Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, value));
}

/**
 * Mount the Atlas 2D renderer. Atlas owns host visibility and the keyboard route to place records.
 * @param {HTMLElement} container
 * @param {{onPlace?: Function, onMove?: Function, onAvailability?: Function, onBasemap?: Function}} callbacks
 */
export function mountAtlasMap(container, { onPlace, onMove, onAvailability, onBasemap } = {}) {
    let map, colors, availability, bounds, pendingView, libraryRequest;
    let land = EMPTY_DATA, data = EMPTY_DATA, places;
    let visible = false, refit = true, styleTimeout, detailReady = false, detailFailed = false;
    let selected = null, selection = EMPTY_DATA;
    let wantedMode = 'overview', mode = 'overview', styleRevision = 0, clusterRevision = 0;

    function notifyMove(event) {
        // Resizing fires a move event before the resize handler applies the pending camera.
        if (visible && !pendingView && (!refit || !bounds)) onMove?.(Boolean(event?.originalEvent || event?.atlasUserMove));
    }

    function reportAvailability(next) {
        if (availability === next) return;
        availability = next;
        onAvailability?.(next);
    }

    function failMap() {
        clearTimeout(styleTimeout);
        map?.remove();
        map = null;
        container.replaceChildren();
        reportAvailability(false);
    }

    function updateCamera() {
        if (!map || !visible) return false;
        const size = Math.min(container.clientWidth, container.clientHeight);
        if (size < 2) return false;
        if (pendingView) {
            const { center, scale } = pendingView;
            const zoom = Math.log2(scale) - Math.log2(MERCATOR_SCALE_AT_ZOOM_ZERO);
            pendingView = null;
            map.jumpTo({ center, zoom: Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), zoom)) });
        } else if (bounds && refit) {
            refit = false;
            map.fitBounds(bounds, {
                padding: Math.min(72, Math.floor(size * 0.11)), maxZoom: 12, duration: 0
            });
        } else return false;
        return true;
    }

    function switchStyle(nextMode, unavailable = false) {
        clearTimeout(styleTimeout);
        const revision = ++styleRevision;
        mode = nextMode;
        detailReady = false;
        detailFailed = unavailable;
        styleTimeout = setTimeout(() => {
            if (mode === 'detail') detailUnavailable(revision);
            else failMap();
        }, STYLE_TIMEOUT);
        try {
            const style = mode === 'detail' ? DETAIL_STYLE : overviewStyle(land, colors);
            map.setStyle(style, { diff: false });
        } catch {
            if (mode === 'detail') detailUnavailable(revision);
            else failMap();
        }
    }

    function detailUnavailable(revision) {
        if (!map || mode !== 'detail' || revision !== styleRevision) return;
        wantedMode = 'overview';
        switchStyle('overview', true);
    }

    function featureAt(point) {
        const layers = [CLUSTERS, PLACES, CLUSTER_LABELS, PLACE_LABELS].filter(id => map.getLayer(id));
        return layers.length ? map.queryRenderedFeatures(point, { layers })[0] : null;
    }

    async function pick(event) {
        const feature = featureAt(event.point);
        if (!feature) return;
        const { cluster_id: cluster, placeId } = feature.properties;
        if (cluster === undefined) {
            onPlace?.(placeId);
            return;
        }
        const source = map.getSource(PLACE_SOURCE);
        const revision = clusterRevision;
        let zoom;
        try { zoom = await source.getClusterExpansionZoom(cluster); }
        catch { return; } // A filter or style change can retire the cluster during expansion.
        if (!visible || revision !== clusterRevision || source !== map?.getSource(PLACE_SOURCE)) return;
        map.easeTo({ center: feature.geometry.coordinates, zoom }, { atlasUserMove: true });
    }

    function createMap() {
        const lib = globalThis.maplibregl;
        if (!lib) {
            failMap();
            return;
        }

        colors = readTokens(TOKENS);
        try {
            map = new lib.Map({
                container, style: overviewStyle(land, colors), renderWorldCopies: false,
                dragRotate: false, touchPitch: false, maxPitch: 0, maxZoom: 18,
                locale: { 'Map.Title': 'Karte der Absendeorte' }
            });
        } catch {
            failMap();
            return;
        }

        map.touchZoomRotate.disableRotation();
        map.keyboard.disableRotation();
        const labelCanvas = document.createElement('canvas');
        map.on('styleimagemissing', event => addLabelImage(map, labelCanvas, event.id, colors));
        ignoreMissingStyleImages(map);
        map.on('style.load', () => {
            addPlaceLayers(map, data, selection, colors);
            if (mode === 'overview') {
                clearTimeout(styleTimeout);
                reportAvailability(true);
                if (mode === 'overview' && wantedMode === 'detail' && visible) switchStyle('detail');
                else if (mode === 'overview') onBasemap?.('overview', detailFailed);
            }
            notifyMove();
        });
        map.on('idle', () => {
            if (mode !== 'detail' || detailReady || !map.getSource(PLACE_SOURCE)) return;
            clearTimeout(styleTimeout);
            detailReady = true;
            onBasemap?.('detail');
        });
        map.on('error', () => {
            if (mode !== 'detail') return;
            const revision = styleRevision;
            queueMicrotask(() => detailUnavailable(revision));
        });
        map.on('webglcontextlost', () => queueMicrotask(failMap));
        map.on('move', notifyMove);
        map.on('resize', () => { if (!updateCamera()) notifyMove(); });
        map.on('click', pick);
        map.on('mousemove', event => {
            const feature = featureAt(event.point);
            const canvas = map.getCanvas();
            canvas.style.cursor = feature ? 'pointer' : '';
            if (!feature) {
                canvas.removeAttribute('title');
                return;
            }
            const { letterCount, point_count: placeCount, count, name } = feature.properties;
            const caption = placeCount
                ? COUNT_FORMAT.format(letterCount) + ' Briefnachweise an ' + COUNT_FORMAT.format(placeCount) + ' Orten. Klick vergrößert den Ausschnitt.'
                : name + ', ' + COUNT_FORMAT.format(count) + ' Briefnachweise. Klick öffnet die Briefe.';
            if (canvas.title !== caption) canvas.title = caption;
        });
        map.on('mouseout', () => {
            const canvas = map.getCanvas();
            canvas.style.cursor = '';
            canvas.removeAttribute('title');
        });
        styleTimeout = setTimeout(failMap, STYLE_TIMEOUT);
    }

    function project(lon, lat) {
        if (!map || !visible || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 90) return null;
        const point = map.project([lon, lat]);
        return Number.isFinite(point.x) && Number.isFinite(point.y) ? [point.x, point.y] : null;
    }

    function syncSelection() {
        const feature = selected === null ? null : data.features.find(item => item.properties.placeId === selected);
        selection = feature ? { type: 'FeatureCollection', features: [feature] } : EMPTY_DATA;
        map?.getSource(SELECTED_SOURCE)?.setData(selection);
    }

    return {
        configure({ bounds: nextBounds, land: nextLand }) {
            bounds = mapBounds(nextBounds);
            land = nextLand?.type === 'FeatureCollection' ? nextLand : EMPTY_DATA;
            pendingView = null;
            clusterRevision++;
            map?.getSource(LAND_SOURCE)?.setData(land);
            refit = true;
            updateCamera();
        },
        setPlaces(nextPlaces) {
            if (places === nextPlaces) return;
            places = nextPlaces;
            data = placeData(places);
            clusterRevision++;
            map?.getSource(PLACE_SOURCE)?.setData(data);
            syncSelection();
        },
        setSelected(placeId) {
            const next = placeId ?? null;
            if (selected === next) return;
            selected = next;
            syncSelection();
        },
        setBasemap(nextMode) {
            wantedMode = nextMode === 'detail' ? 'detail' : 'overview';
            if (visible && map && mode !== wantedMode && (availability || mode === 'detail')) switchStyle(wantedMode);
        },
        show() {
            visible = true;
            if (availability === false) return;
            if (!globalThis.maplibregl) {
                libraryRequest ??= import('../vendor/maplibre-gl/maplibre-gl.js')
                    .then(() => { if (visible && !map) createMap(); })
                    .catch(failMap);
                return;
            }
            if (!map) createMap();
            if (!map) return;
            map.resize();
            if (availability && mode !== wantedMode) switchStyle(wantedMode);
        },
        hide() {
            visible = false;
            clusterRevision++;
            map?.stop();
        },
        reset() {
            pendingView = null;
            clusterRevision++;
            refit = true;
            updateCamera();
        },
        captureView() {
            if (!map || !visible || pendingView || (refit && bounds)) return null;
            return {
                center: map.getCenter().toArray(),
                scale: MERCATOR_SCALE_AT_ZOOM_ZERO * 2 ** map.getZoom()
            };
        },
        restoreView(view) {
            const { center, scale } = view ?? {};
            if (!Array.isArray(center) || center.length !== 2 || !Number.isFinite(scale) || scale <= 0) return;
            const [lon, lat] = center;
            if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
            pendingView = {
                center: [Math.max(-180, Math.min(180, lon)), clampLatitude(lat)],
                scale
            };
            refit = false;
            clusterRevision++;
            updateCamera();
        },
        project,
        contains(lon, lat) {
            const point = project(lon, lat);
            return Boolean(point && point[0] >= 0 && point[0] <= container.clientWidth
                && point[1] >= 0 && point[1] <= container.clientHeight);
        }
    };
}
