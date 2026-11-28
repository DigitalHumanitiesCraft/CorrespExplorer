import { formatNumber, plural } from './formatters.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const charts = new WeakMap();
const keys = 'Pfeiltasten erkunden die Jahre. Umschalt und Pfeiltasten erweitern den Zeitraum. Eingabe übernimmt die Auswahl.';

function svg(tag, attributes = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
}

function aggregate(rows, first, last) {
    const years = new Map();
    for (const { year, series } of rows) {
        if (!Number.isInteger(year) || year < first || year > last) continue;
        if (!years.has(year)) years.set(year, { total: 0, segments: new Map() });
        const { segments } = years.get(year);
        segments.set(series, (segments.get(series) || 0) + 1);
        years.get(year).total++;
    }
    return years;
}

function axisStep(span, target) {
    const ideal = Math.max(1, span / target);
    const magnitude = 10 ** Math.floor(Math.log10(ideal));
    return ([1, 2, 5, 10].find(step => step * magnitude >= ideal) || 10) * magnitude;
}

function renderPlot(figure, { years, series, first, last, period, selectedYear }) {
    const width = figure.clientWidth;
    const height = figure.clientHeight;
    if (!width || !height) return null;
    const left = 50;
    const right = width - 20;
    const top = 28;
    const bottom = height - 32;
    const band = Math.max(right - left, 1) / (last - first + 1);
    const x = year => left + (year - first) * band;
    const itemPeak = Math.max(1, ...Array.from(years.values(), ({ total }) => total));
    const step = axisStep(itemPeak, 5);
    const peak = Math.ceil(itemPeak / step) * step;
    const scale = (bottom - top) / peak;
    const yearTicks = axisStep(last - first, Math.max(2, Math.floor((right - left) / 64)));
    const axis = svg('g', { class: 'atlas-time__axis' });
    axis.append(svg('text', { x: left, y: 15 }, 'Briefnachweise'));
    for (let tick = 0; tick <= peak; tick += step) {
        const y = bottom - tick * scale;
        axis.append(svg('line', { x1: left, x2: right, y1: y, y2: y }));
        axis.append(svg('text', { x: left - 9, y: y + 4, 'text-anchor': 'end' }, formatNumber(tick)));
    }
    const tickYears = new Set([first, last]);
    for (let year = Math.ceil(first / yearTicks) * yearTicks; year <= last; year += yearTicks) {
        if ((year - first) * band >= 44 && (last - year) * band >= 44) tickYears.add(year);
    }
    for (const year of tickYears) {
        axis.append(svg('text', { x: x(year) + band / 2, y: bottom + 19, 'text-anchor': 'middle' }, year));
    }

    const bars = svg('g');
    const colors = new Map(series.map(([id, , color]) => [id, color]));
    const seriesOrder = new Map(series.map(([id], index) => [id, index]));
    for (const [year, { segments }] of years) {
        const outside = year < period[0] || year > period[1];
        const bar = svg('g', { class: outside ? 'atlas-time__bar--outside' : 'atlas-time__bar', 'data-year': year });
        const barWidth = Math.min(68, band > 3 ? band - 1.2 : band);
        let y = bottom;
        for (const [id, count] of [...segments].sort(([a], [b]) => (seriesOrder.get(a) ?? Infinity) - (seriesOrder.get(b) ?? Infinity))) {
            const extent = count * scale;
            y -= extent;
            bar.append(svg('rect', {
                x: x(year) + (band - barWidth) / 2, y, width: barWidth, height: extent,
                fill: colors.get(id) || 'var(--color-data)'
            }));
        }
        bars.append(bar);
    }

    const selected = svg('rect', { class: 'atlas-time__selection', y: top, height: bottom - top });
    const cursor = svg('rect', { class: 'atlas-time__cursor', x: left, y: top, width: 0, height: bottom - top, hidden: '' });
    const narrowed = period[0] > first || period[1] < last;
    if (narrowed) {
        selected.setAttribute('x', x(period[0]));
        selected.setAttribute('width', x(period[1] + 1) - x(period[0]));
    } else selected.setAttribute('hidden', '');
    figure.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const chosen = Number.isInteger(selectedYear) && selectedYear >= first && selectedYear <= last
        ? svg('line', { class: 'atlas-time__chosen', x1: x(selectedYear), x2: x(selectedYear + 1), y1: bottom, y2: bottom })
        : null;
    figure.replaceChildren(axis, selected, bars, ...(chosen ? [chosen] : []), cursor);
    return { left, right, band, cursor, x };
}

function createChart(stage) {
    const figure = svg('svg', {
        class: 'atlas-time__figure', tabindex: '0', role: 'group', 'aria-label': 'Briefnachweise pro Jahr',
        'aria-describedby': 'atlas-time-instructions atlas-time-current'
    });
    const instruction = document.createElement('p');
    instruction.id = 'atlas-time-instructions';
    instruction.className = 'atlas-time__instructions';
    instruction.textContent = 'Jahr anklicken oder Zeitraum ziehen.';
    const keyboard = document.createElement('span');
    keyboard.className = 'atlas-time__keyboard';
    keyboard.textContent = keys;
    instruction.append(keyboard);
    const current = document.createElement('p');
    current.id = 'atlas-time-current';
    current.className = 'atlas-time__current';
    current.setAttribute('aria-live', 'polite');
    stage.replaceChildren(figure, current, instruction);
    let state, geometry, drag, active, rangeStart;

    function announce(first, last = first) {
        if (first === last) {
            current.textContent = first + ': ' + plural(state.years.get(first)?.total || 0, 'Nachweis', 'Nachweise');
            return;
        }
        let count = 0;
        for (const [year, value] of state.years) if (year >= first && year <= last) count += value.total;
        current.textContent = first + '–' + last + ': ' + plural(count, 'Nachweis', 'Nachweise');
    }

    function describeSelection() {
        if (!state.years.size) {
            current.textContent = state.empty
                ? 'Keine Briefe für diese Auswahl.'
                : 'In dieser Auswahl kann keinem Brief ein Versandjahr zugewiesen werden.';
            return;
        }
        if (state.period[0] !== state.first || state.period[1] !== state.last) announce(...state.period);
        else current.textContent = '';
    }

    function showCursor(first, last = first) {
        if (!geometry || !state.years.size) return;
        const [from, to] = first <= last ? [first, last] : [last, first];
        geometry.cursor.removeAttribute('hidden');
        geometry.cursor.setAttribute('x', geometry.x(from));
        geometry.cursor.setAttribute('width', Math.max(2, geometry.x(to + 1) - geometry.x(from)));
        announce(from, to);
    }

    function clearCursor() {
        geometry?.cursor.setAttribute('hidden', '');
        if (state) describeSelection();
    }

    function repaint() {
        if (!state) return;
        if (!state.years.size) {
            geometry = null;
            describeSelection();
            return;
        }
        geometry = renderPlot(figure, state);
        if (state.years.size && document.activeElement === figure && active !== undefined) showCursor(rangeStart ?? active, active);
        else describeSelection();
    }

    function update({ rows, yearRange, period, series, selectedYear, selectPeriod }) {
        const [first, last] = yearRange;
        if (!Number.isInteger(first) || !Number.isInteger(last) || first > last) {
            figure.setAttribute('hidden', '');
            current.textContent = 'Für diesen Bestand ist kein Zeitraum angegeben.';
            instruction.hidden = true;
            state = null;
            return;
        }
        const min = Math.max(first, Math.min(last, period?.[0] ?? first));
        const max = Math.max(min, Math.min(last, period?.[1] ?? last));
        state = { first, last, period: [min, max], series, selectPeriod, years: aggregate(rows, first, last), selectedYear, empty: !rows.length };
        active = Number.isInteger(selectedYear) && selectedYear >= first && selectedYear <= last
            ? selectedYear : document.activeElement === figure && active >= first && active <= last ? active : min;
        figure.toggleAttribute('hidden', !state.years.size);
        instruction.hidden = !state.years.size;
        repaint();
    }

    function at(event) {
        if (!geometry || !state?.years.size) return null;
        const x = event.clientX - figure.getBoundingClientRect().left;
        if (!drag && (x < geometry.left || x > geometry.right)) return null;
        return Math.max(state.first, Math.min(state.last, state.first + Math.floor((x - geometry.left) / geometry.band)));
    }

    figure.addEventListener('pointerdown', event => {
        const year = at(event);
        if (event.button !== 0 || year === null || !event.isPrimary) return;
        active = year;
        rangeStart = undefined;
        drag = { pointerId: event.pointerId, first: year };
        figure.focus({ preventScroll: true });
        figure.setPointerCapture(event.pointerId);
        showCursor(year);
        event.preventDefault();
    });

    figure.addEventListener('pointermove', event => {
        if (drag && drag.pointerId !== event.pointerId) return;
        const year = at(event);
        if (year === null) return;
        showCursor(drag?.first ?? year, year);
    });

    figure.addEventListener('pointerup', event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const year = at(event) ?? drag.first;
        const [first, last] = year < drag.first ? [year, drag.first] : [drag.first, year];
        drag = undefined;
        active = year;
        state.selectPeriod(first, last);
    });

    figure.addEventListener('pointercancel', () => {
        drag = undefined;
        clearCursor();
    });
    figure.addEventListener('pointerleave', () => { if (!drag) clearCursor(); });
    figure.addEventListener('focus', () => { if (state) showCursor(active); });
    figure.addEventListener('blur', clearCursor);

    figure.addEventListener('keydown', event => {
        if (!state?.years.size) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const first = rangeStart ?? active;
            rangeStart = undefined;
            state.selectPeriod(Math.min(first, active), Math.max(first, active));
            return;
        }
        if (event.key === 'Escape') {
            rangeStart = undefined;
            clearCursor();
            return;
        }
        const targets = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: state.first, End: state.last };
        if (!Object.hasOwn(targets, event.key)) return;
        event.preventDefault();
        rangeStart = event.shiftKey ? rangeStart ?? active : undefined;
        active = Math.max(state.first, Math.min(state.last, targets[event.key]));
        showCursor(rangeStart ?? active, active);
    });

    new ResizeObserver(repaint).observe(figure);
    return update;
}

export function renderAtlasTime(stage, options) {
    if (!charts.has(stage)) charts.set(stage, createChart(stage));
    charts.get(stage)(options);
}
