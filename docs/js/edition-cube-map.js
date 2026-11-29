import { countryRings, drawSpacetimeScene, groupSpaceTimeRows } from './spacetime-renderer.js';

const REGIONAL = [8.5, 19, 45.7, 52];
const SERIES = [['HSA', 'Hugo Schuchardt Archiv', '#2c5282'], ['Nachlass', 'Nachlass Schönbach', '#ad5135']];
const DEFAULT_CAMERA = { yaw: -0.25, pitch: 0.31, zoom: 1, dx: 0, dy: 0, top: false };

function fitExtent(records) {
    const xs = records.map(row => row.lon);
    const ys = records.map(row => row.lat);
    const [west, east, south, north] = REGIONAL;
    return [
        Math.min(west, ...xs) - 0.5, Math.max(east, ...xs) + 0.5,
        Math.min(south, ...ys) - 0.5, Math.max(north, ...ys) + 0.5
    ];
}

export function mountEditionMap(svg, records, land, onPick) {
    const byId = new Map(records.map(row => [row.id, row]));
    const all = fitExtent(records);
    const recordYears = records.map(row => row.year);
    const years = records.length ? [
        Math.floor(Math.min(...recordYears) / 5) * 5,
        Math.ceil(Math.max(...recordYears) / 5) * 5
    ] : [1875, 1920];
    let camera = { ...DEFAULT_CAMERA }, selected = null, drag = null, frame = 0;
    let config, context, scenePoints;

    function setBounds(bounds) {
        const [west, east, south, north] = bounds;
        const visible = records.filter(row => row.lon >= west && row.lon <= east
            && row.lat >= south && row.lat <= north);
        const knownPlaces = new Map(visible.map(row => [row.geo, { name: row.place, lon: row.lon, lat: row.lat }]));
        config = { bounds, years, series: SERIES, labels: [...knownPlaces.values()].map(site => site.name) };
        context = { ...groupSpaceTimeRows(visible), knownPlaces, floorRings: countryRings(land.features, bounds) };
    }

    function draw() {
        const width = svg.clientWidth;
        const height = svg.clientHeight;
        if (width < 100 || height < 100) return;
        const compact = width < 760;
        // Leave room for the evidence panel on wide screens; on narrow screens it sits below.
        const viewport = { width: compact ? width : width * 0.76, height };
        svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
        const focused = document.activeElement?.closest('#map [data-record]');
        const focusKey = focused ? focused.dataset.geo + '|' + focused.dataset.year : null;
        const record = byId.get(selected);
        const point = record && context.knownPlaces.has(record.geo) ? record : null;
        scenePoints = drawSpacetimeScene(svg, {
            camera, viewport, config, ...context, point,
            axisLabel: 'Sending year', countLabel: 'records', countLabelOne: 'record', controlsId: 'record-panel',
            selectionLabel: (site, year) => site.name + ' ' + year
        });
        for (const [key, mark] of scenePoints) {
            const rows = context.buckets.get(key).rows;
            mark.dataset.record = rows[0].id;
            mark.tabIndex = 0;
        }
        if (focusKey) (scenePoints.get(focusKey) || svg).focus({ preventScroll: true });
    }

    function redraw() {
        if (frame) return;
        frame = requestAnimationFrame(() => { frame = 0; draw(); });
    }

    function pick(target) {
        const mark = target.closest?.('[data-record]');
        if (!mark) return false;
        onPick(context.buckets.get(mark.dataset.geo + '|' + mark.dataset.year).rows);
        return true;
    }

    function tilt(delta) {
        camera.pitch = Math.max(0.15, Math.min(1.43, camera.pitch + delta));
    }

    const api = {
        select(id) { selected = id; draw(); },
        rotate(delta) { camera.yaw += delta; draw(); },
        zoom(factor) { camera.zoom = Math.max(0.55, Math.min(2.6, camera.zoom * factor)); draw(); },
        fit() { setBounds(all); camera.zoom = 1; draw(); },
        regional() { setBounds(REGIONAL); camera = { ...DEFAULT_CAMERA }; draw(); }
    };

    svg.addEventListener('click', event => { if (!drag?.moved) pick(event.target); });
    svg.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, yaw: camera.yaw, pitch: camera.pitch, moved: false };
    });
    svg.addEventListener('pointermove', event => {
        if (!drag || !(event.buttons & 1)) return;
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 3) return;
        drag.moved = true;
        if (!svg.hasPointerCapture(event.pointerId)) svg.setPointerCapture(event.pointerId);
        camera.yaw = drag.yaw + dx * 0.008;
        camera.pitch = drag.pitch;
        tilt(dy * 0.006);
        redraw();
    });
    svg.addEventListener('pointerup', () => { setTimeout(() => { drag = null; }, 0); });
    svg.addEventListener('pointercancel', () => { drag = null; });
    svg.addEventListener('keydown', event => {
        if ((event.key === 'Enter' || event.key === ' ') && pick(event.target)) {
            event.preventDefault();
            return;
        }
        switch (event.key) {
            case 'ArrowLeft': api.rotate(-0.12); break;
            case 'ArrowRight': api.rotate(0.12); break;
            case 'ArrowUp': tilt(0.08); draw(); break;
            case 'ArrowDown': tilt(-0.08); draw(); break;
            case '+':
            case '=': api.zoom(1.15); break;
            case '-': api.zoom(1 / 1.15); break;
            default: return;
        }
        event.preventDefault();
    });

    setBounds(REGIONAL);
    new ResizeObserver(redraw).observe(svg);
    draw();
    return api;
}
