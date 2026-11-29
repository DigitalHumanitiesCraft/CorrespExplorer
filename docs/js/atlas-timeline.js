import { formatNumber, plural } from './formatters.js';
import { atlasMonth } from './atlas-data.js';

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const fullMonth = new Intl.DateTimeFormat('de', { month: 'long', timeZone: 'UTC' });

export function renderAtlasMonths(stage, { rows, year, selected, selectMonth }) {
    const previous = stage.querySelector('[role="listbox"]:focus')?.getAttribute('aria-activedescendant');
    const counts = Array(12).fill(0);
    for (const row of rows) {
        const month = atlasMonth(row);
        if (month && row.year === year) counts[Number(month.slice(5)) - 1]++;
    }
    const heading = document.createElement('h1');
    heading.textContent = 'Briefnachweise ' + year;
    const chart = document.createElement('div');
    chart.className = 'atlas-months';
    chart.tabIndex = 0;
    chart.setAttribute('role', 'listbox');
    chart.setAttribute('aria-label', 'Versandmonate ' + year);
    chart.setAttribute('aria-orientation', 'horizontal');
    const available = [];
    const peak = Math.max(1, ...counts);
    for (const [index, count] of counts.entries()) {
        const key = year + '-' + String(index + 1).padStart(2, '0');
        const button = document.createElement('div');
        button.id = 'atlas-month-' + key;
        button.dataset.month = key;
        button.setAttribute('role', 'option');
        button.setAttribute('aria-disabled', String(count === 0));
        button.setAttribute('aria-selected', String(selected === key));
        const label = fullMonth.format(new Date(Date.UTC(2000, index, 1)));
        button.setAttribute('aria-label', label + ' ' + year + ', ' + plural(count, 'Nachweis', 'Nachweise'));
        const barHeight = count / peak * 100;
        const name = document.createElement('span');
        name.textContent = MONTHS[index];
        const value = document.createElement('span');
        value.textContent = formatNumber(count);
        const track = document.createElement('span');
        track.className = 'atlas-months__track';
        const bar = svg('svg', { viewBox: '0 0 4 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
        bar.append(svg('rect', { x: 0, y: 100 - barHeight, width: 4, height: barHeight }));
        track.append(bar);
        button.append(value, track, name);
        if (count) {
            available.push(button);
            button.onclick = () => {
                chart.focus();
                setActive(button);
                selectMonth(key === selected ? '' : key);
            };
        }
        chart.append(button);
    }
    function setActive(option) {
        chart.querySelector('[data-cursor]')?.removeAttribute('data-cursor');
        if (!option) return;
        option.dataset.cursor = '';
        chart.setAttribute('aria-activedescendant', option.id);
    }

    function currentOption() {
        return chart.querySelector('[data-cursor]');
    }

    setActive(available.find(option => option.id === previous || option.dataset.month === selected) || available[0]);
    chart.addEventListener('keydown', event => {
        if (event.key === 'Escape' && selected) {
            event.preventDefault();
            selectMonth('');
            return;
        }
        if (!available.length) return;
        const index = available.indexOf(currentOption());
        const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: available.length - 1 };
        if (Object.hasOwn(targets, event.key)) {
            event.preventDefault();
            setActive(available[Math.min(available.length - 1, Math.max(0, targets[event.key]))]);
        } else if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            currentOption()?.click();
        }
    });
    const instruction = document.createElement('p');
    instruction.className = 'atlas-months__instruction';
    instruction.textContent = 'Monat anklicken, um die Briefauswahl einzugrenzen.';
    stage.replaceChildren(heading, chart, instruction);
    if (previous) chart.focus({ preventScroll: true });
}

function dateExtent(value) {
    const parts = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(value || '');
    if (!parts) return null;
    const [, y, m, d] = parts;
    const year = Number(y);
    const month = Number(m || 1) - 1;
    const first = Date.UTC(year, month, Number(d || 1));
    if (d && new Date(first).getUTCDate() !== Number(d)) return null;
    const last = d ? first : m ? Date.UTC(year, month + 1, 0) : Date.UTC(year, 11, 31);
    return [first, last];
}

function eventExtent(row) {
    if (row.letter.dateBound || row.letter.dateImplausible) return null;
    if (row.datePrecision === 'range') {
        const [from, to] = (row.date || '').split('–').map(dateExtent);
        return from && to && from[0] <= to[1] ? [from[0], to[1]] : null;
    }
    return ['day', 'month', 'year'].includes(row.datePrecision) ? dateExtent(row.date) : null;
}

function chronologyPlot(events, { dateLabel, direction, openRecord }) {
    const chart = document.createElement('div');
    chart.className = 'atlas-events';
    const groups = new Map();
    for (const event of events) {
        const key = direction(event.row);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(event);
    }
    const firstYear = new Date(Math.min(...events.map(event => event.extent[0]))).getUTCFullYear();
    const lastYear = new Date(Math.max(...events.map(event => event.extent[1]))).getUTCFullYear();
    const firstDay = Date.UTC(firstYear, 0, 1);
    const span = Date.UTC(lastYear + 1, 0, 1) - firstDay;
    const position = timestamp => 100 * (timestamp - firstDay) / span;
    const axis = document.createElement('div');
    axis.className = 'atlas-events__axis';
    const ticks = [firstYear];
    const step = axisStep(lastYear - firstYear + 1, 5);
    for (let year = Math.ceil((firstYear + 1) / step) * step; year < lastYear; year += step) {
        if (position(Date.UTC(year, 0, 1)) > 12 && position(Date.UTC(lastYear, 0, 1)) - position(Date.UTC(year, 0, 1)) > 12) ticks.push(year);
    }
    if (lastYear !== firstYear) ticks.push(lastYear);
    for (const year of ticks) {
        const tick = document.createElement('span');
        tick.textContent = year;
        tick.style.left = position(Date.UTC(year, 0, 1)) + '%';
        axis.append(tick);
    }
    chart.append(axis);
    for (const [name, group] of groups) {
        const label = document.createElement('p');
        label.className = 'atlas-events__label';
        label.textContent = name;
        const tracks = document.createElement('div');
        tracks.className = 'atlas-events__track';
        const lastRight = [];
        for (const { row, extent: [first, last] } of group.sort((a, b) => a.extent[0] - b.extent[0])) {
            const left = position(first);
            const right = position(last);
            const free = lastRight.findIndex(previous => left - previous >= 8);
            const index = free < 0 ? lastRight.length : free;
            lastRight[index] = right;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'atlas-event';
            button.dataset.record = row.id;
            button.toggleAttribute('data-interval', first !== last);
            button.style.setProperty('--event-left', left + '%');
            button.style.setProperty('--event-width', right - left + '%');
            button.style.setProperty('--event-track', index);
            const caption = [dateLabel(row), name, row.place].filter(Boolean).join(', ');
            button.setAttribute('aria-label', caption);
            button.title = caption;
            button.onclick = () => {
                button.focus({ preventScroll: true });
                openRecord(row);
            };
            tracks.append(button);
        }
        tracks.style.setProperty('--event-tracks', lastRight.length);
        const lane = document.createElement('div');
        lane.className = 'atlas-events__lane';
        lane.append(label, tracks);
        chart.append(lane);
    }
    return chart;
}

export function renderAtlasChronology(stage, rows, { title, timeline, dateLabel, direction, openRecord }) {
    const heading = document.createElement('h1');
    heading.textContent = title;
    const list = document.createElement('ol');
    list.className = 'atlas-chronology';
    const ordered = [...rows].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.id.localeCompare(b.id));
    for (const row of ordered.slice(0, 12)) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.record = row.id;
        const date = document.createElement('span');
        date.textContent = dateLabel(row);
        const names = document.createElement('strong');
        names.textContent = direction(row);
        button.append(date, names);
        if (row.place) {
            const place = document.createElement('span');
            place.className = 'atlas-chronology__place';
            place.textContent = row.place;
            button.append(place);
        }
        button.onclick = () => {
            button.focus({ preventScroll: true });
            openRecord(row);
        };
        item.append(button);
        list.append(item);
    }
    const events = timeline
        ? ordered.flatMap(row => {
            const extent = eventExtent(row);
            return extent ? [{ row, extent }] : [];
        }) : [];
    if (events.length) {
        const chart = chronologyPlot(events, { dateLabel, direction, openRecord });
        const detail = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Briefliste';
        detail.append(summary, list);
        const note = document.createElement('p');
        note.className = 'atlas-months__instruction';
        const partial = events.some(({ extent }) => extent[0] !== extent[1]);
        const missing = ordered.length - events.length;
        note.textContent = (partial ? 'Ein Punkt bezeichnet einen Tag, eine Linie einen Datumsbereich.' : 'Ein Punkt steht für einen Brief. Öffnen Sie ihn für den Beleg.')
            + (missing ? ' Nachweise ohne zuweisbaren Zeitraum stehen in der Briefliste.' : '');
        stage.replaceChildren(heading, chart, note, detail);
    } else stage.replaceChildren(heading, list);
    if (ordered.length === 0 || ordered.length > list.childElementCount) {
        const note = document.createElement('p');
        note.textContent = ordered.length ? 'Alle Nachweise sind unter „Briefe“ zugänglich.' : 'Keine Briefe für diese Auswahl.';
        stage.append(note);
    }
}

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

function renderPlot(figure, { years, topicYears, series, first, last, period, selectedYear, splitSeries, annotateYear }) {
    const width = figure.clientWidth;
    const height = figure.clientHeight;
    if (!width || !height) return null;
    const left = 50;
    const right = width - 20;
    const top = 40;
    const bottom = height - 32;
    const band = Math.max(right - left, 1) / (last - first + 1);
    const x = year => left + (year - first) * band;
    const itemPeak = Math.max(1, ...Array.from(years.values(), ({ total }) => total));
    const step = axisStep(itemPeak, 5);
    const peak = Math.ceil(itemPeak / step) * step;
    const scale = (bottom - top) / peak;
    const yearTicks = axisStep(last - first, Math.max(2, Math.floor((right - left) / 64)));
    const axis = svg('g', { class: 'atlas-time__axis' });
    axis.append(svg('text', { x: left, y: 15 }, 'Briefnachweise je Versandjahr'));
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
    for (const [year, { segments, total }] of years) {
        const outside = year < period[0] || year > period[1];
        const bar = svg('g', { class: outside ? 'atlas-time__bar--outside' : 'atlas-time__bar', 'data-year': year });
        const barWidth = Math.min(68, band > 3 ? band - 1.2 : band);
        let y = bottom;
        const breakdown = splitSeries
            ? [...segments].sort(([a], [b]) => (seriesOrder.get(a) ?? Infinity) - (seriesOrder.get(b) ?? Infinity))
            : [[null, total]];
        for (const [id, count] of breakdown) {
            const extent = count * scale;
            y -= extent;
            bar.append(svg('rect', {
                x: x(year) + (band - barWidth) / 2, y, width: barWidth, height: extent,
                fill: colors.get(id) || 'var(--color-data)'
            }));
        }
        const matches = topicYears?.get(year)?.total;
        if (matches) {
            const centre = x(year) + band / 2;
            const extent = Math.max(1, barWidth / 2);
            const position = bottom - matches * scale;
            bar.append(svg('rect', {
                class: 'atlas-time__topic', x: centre - extent, width: extent * 2,
                y: position - 1, height: 2
            }));
        }
        bars.append(bar);
    }

    const selected = svg('rect', { class: 'atlas-time__selection', y: top, height: bottom - top });
    const cursor = svg('rect', { class: 'atlas-time__cursor', x: left, y: top, width: 0, height: bottom - top, hidden: '' });
    const narrowed = period[0] > first || period[1] < last;
    if (narrowed && period[0] !== period[1]) {
        selected.setAttribute('x', x(period[0]));
        selected.setAttribute('width', x(period[1] + 1) - x(period[0]));
    } else selected.setAttribute('hidden', '');
    figure.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const markedYear = selectedYear ?? (period[0] === period[1] ? period[0] : null);
    figure.replaceChildren(axis, selected, bars, cursor);
    if (Number.isInteger(markedYear) && markedYear >= first && markedYear <= last) {
        figure.append(svg('line', {
            class: 'atlas-time__chosen', x1: x(markedYear), x2: x(markedYear + 1), y1: bottom, y2: bottom
        }));
        if (annotateYear) {
            const total = years.get(markedYear)?.total ?? 0;
            const count = topicYears ? topicYears.get(markedYear)?.total ?? 0 : total;
            const label = markedYear + ' (' + plural(count, 'Brief', 'Briefe') + (topicYears ? ' zum Thema' : '') + ')';
            const centre = x(markedYear) + band / 2;
            const tip = bottom - count * scale;
            const caption = svg('text', {
                class: 'atlas-time__chosen-label', x: centre, y: Math.max(top - 6, tip - 10),
                'text-anchor': 'middle', 'aria-hidden': 'true'
            }, label);
            figure.append(caption);
            const halfLabel = caption.getComputedTextLength() / 2;
            caption.setAttribute('x', Math.min(width - halfLabel - 4, Math.max(halfLabel + 4, centre)));
        }
    }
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
    const yearLabel = document.createElement('label');
    yearLabel.className = 'atlas-time__year-choice';
    const yearCaption = document.createElement('span');
    yearCaption.textContent = 'Versandjahr';
    yearLabel.append(yearCaption);
    const yearChoice = document.createElement('select');
    yearChoice.setAttribute('aria-label', 'Versandjahr auswählen');
    yearLabel.append(yearChoice);
    const toolbar = document.createElement('div');
    toolbar.className = 'atlas-time__tools';
    const modes = document.createElement('div');
    modes.className = 'atlas-time__modes';
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Diagrammdarstellung');
    const totalButton = document.createElement('button');
    const seriesButton = document.createElement('button');
    for (const button of [totalButton, seriesButton]) button.type = 'button';
    totalButton.textContent = 'Gesamt';
    totalButton.setAttribute('aria-pressed', 'true');
    seriesButton.setAttribute('aria-pressed', 'false');
    modes.append(totalButton, seriesButton);
    toolbar.append(yearLabel, modes);
    const legend = document.createElement('ul');
    legend.className = 'atlas-time__legend';
    legend.hidden = true;
    stage.replaceChildren(toolbar, legend, figure, current, instruction);
    yearChoice.onchange = () => {
        if (yearChoice.value) state.selectPeriod(Number(yearChoice.value), Number(yearChoice.value));
    };
    let state, geometry, drag, active, rangeStart;
    let splitSeries = false;
    function updateLegend() {
        const items = [];
        if (state && splitSeries) {
            const present = new Set([...state.years.values()].flatMap(({segments}) => [...segments.keys()]));
            for (const [key, label, color] of state.series) {
                if (!present.has(key)) continue;
                const item = document.createElement('li');
                const swatch = document.createElement('span');
                swatch.style.backgroundColor = color;
                swatch.setAttribute('aria-hidden', 'true');
                item.append(swatch, label);
                items.push(item);
            }
        }
        legend.replaceChildren(...items);
        legend.hidden = !items.length;
    }

    function setMode(split) {
        splitSeries = split;
        state.splitSeries = split;
        totalButton.setAttribute('aria-pressed', String(!split));
        seriesButton.setAttribute('aria-pressed', String(split));
        updateLegend();
        repaint();
    }
    totalButton.onclick = () => setMode(false);
    seriesButton.onclick = () => setMode(true);

    function announce(first, last = first, redundant = false) {
        current.toggleAttribute('data-redundant', redundant);
        let count = 0, matches = 0;
        for (const [year, value] of state.years) {
            if (year < first || year > last) continue;
            count += value.total;
            matches += state.topicYears?.get(year)?.total || 0;
        }
        const label = first === last ? String(first) : first + '–' + last;
        current.textContent = label + ': ' + plural(count, 'Nachweis', 'Nachweise')
            + (state.topicYears ? ', ' + formatNumber(matches) + ' zum Thema' : '');
    }

    function describeSelection() {
        if (!state.years.size) {
            current.removeAttribute('data-redundant');
            current.textContent = state.empty
                ? 'Keine Briefe für diese Auswahl.'
                : 'In dieser Auswahl kann keinem Brief ein Versandjahr zugewiesen werden.';
            return;
        }
        const [from, to] = state.period;
        if (from === to && state.annotateYear) announce(from, to, true);
        else if (from !== to && state.showPeriod && (from !== state.first || to !== state.last)) announce(from, to);
        else {
            current.removeAttribute('data-redundant');
            current.textContent = '';
        }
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

    function update({
        rows, topicRows, showPeriod, yearRange, period, series, seriesLabel = 'Nach Gruppen', selectedYear, selectPeriod,
        annotateYear = true
    }) {
        const [first, last] = yearRange;
        if (!Number.isInteger(first) || !Number.isInteger(last) || first > last) {
            figure.setAttribute('hidden', '');
            current.removeAttribute('data-redundant');
            current.textContent = 'Für diesen Bestand ist kein Zeitraum angegeben.';
            instruction.hidden = true;
            toolbar.hidden = true;
            legend.hidden = true;
            state = null;
            return;
        }
        const min = Math.max(first, Math.min(last, period?.[0] ?? first));
        const max = Math.max(min, Math.min(last, period?.[1] ?? last));
        state = {
            first, last, period: [min, max], series, selectPeriod, selectedYear, showPeriod, splitSeries, annotateYear, empty: !rows.length,
            years: aggregate(rows, first, last),
            topicYears: topicRows ? aggregate(topicRows, first, last) : null
        };
        active = Number.isInteger(selectedYear) && selectedYear >= first && selectedYear <= last
            ? selectedYear : document.activeElement === figure && active >= first && active <= last ? active : min;
        figure.toggleAttribute('hidden', !state.years.size);
        instruction.hidden = !state.years.size;
        toolbar.hidden = !state.years.size;
        seriesButton.textContent = seriesLabel;
        const choices = [...state.years.keys()];
        if (min === max && !state.years.has(min)) choices.push(min);
        choices.sort((a, b) => a - b);
        const placeholder = new Option('Jahr wählen', '');
        placeholder.disabled = true;
        yearChoice.replaceChildren(placeholder, ...choices.map(year => new Option(String(year), String(year))));
        yearChoice.value = min === max ? String(min) : '';
        updateLegend();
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
