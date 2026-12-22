import { indexExchanges } from './exchange-analysis.js';
import { formatNumber } from './formatters.js';
import { foldText } from './utils.js';
import { authorityKey, reviewRoles } from './atlas-role-review.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PAGE_SIZE = 60;
const UNKNOWN_NAME = /^(?:\[?N\.?\s*N\.?\]?|unbekannt|unknown|unidentified|\?+)(?:\s*\/\s*(?:unbekannt|unknown|unidentified))?$/i;
const byLabel = new Intl.Collator('de', { sensitivity: 'base' });
const normalise = value => foldText(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function participant(person, row) {
    const name = typeof person?.name === 'string' ? person.name.trim() : '';
    if (!name || person.precision === 'unknown' || UNKNOWN_NAME.test(name)) return null;
    const authority = authorityKey(person);
    if (!authority && person.precision === 'partial') return null;
    const scope = row.source || row.importKey || row.file || row.collection;
    if (!authority && !scope) return null;
    const key = authority
        ? JSON.stringify(['authority', ...authority.split(':')])
        : JSON.stringify(['local', scope, person.localRef || name]);
    const [surname, givenName] = name.split(/,\s+/, 2);
    return { key, name: givenName ? givenName + ' ' + surname : name, sourceLabel: authority ? '' : row.collection || row.file || '' };
}

function participants(people, row, identify) {
    return [...new Map((people || []).map(person => identify(person, row))
        .filter(Boolean).map(person => [person.key, person])).values()];
}

function exchangeIdentity(rows) {
    const { blocked } = reviewRoles(rows);
    return (person, row) => {
        // Direct comparison blocks both occurrences of a key shared by both sides.
        if (blocked.get(row)?.has('senders/' + authorityKey(person))) return null;
        return participant(person, row);
    };
}

export function hasAtlasExchanges(rows) {
    const identify = exchangeIdentity(rows);
    return rows.some(row => {
        const senders = participants(row.senders, row, identify);
        const recipients = participants(row.recipients, row, identify);
        return senders.some(sender => recipients.some(recipient => sender.key !== recipient.key));
    });
}

export function atlasExchangePairs(rows) {
    const pairs = indexExchanges(rows, { identify: exchangeIdentity(rows), letterOf: row => row.letter });
    const labels = new Map();
    for (const pair of pairs.values()) {
        const years = [...pair.years.keys()].filter(Number.isInteger).sort((a, b) => a - b);
        const names = pair.people.map(person => person.name).sort(byLabel.compare);
        pair.label = names.join(' ↔ ');
        labels.set(pair.label, (labels.get(pair.label) || 0) + 1);
        pair.search = normalise(names.join(' '));
        pair.firstYear = years[0] ?? null;
        pair.lastYear = years.at(-1) ?? null;
    }
    for (const pair of pairs.values()) {
        const sources = [...new Set(pair.people.map(person => person.sourceLabel).filter(Boolean))];
        pair.scopeLabel = labels.get(pair.label) > 1 ? sources.join(', ') : '';
        if (pair.scopeLabel) pair.label += ' (' + pair.scopeLabel + ')';
    }
    return [...pairs.values()].sort((a, b) => b.count - a.count || byLabel.compare(a.label, b.label)
        || a.key.localeCompare(b.key));
}

function make(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function svgNode(tag, fields, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(fields)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
}

function optionLabel(pair) {
    let label = pair.label + ' (' + formatNumber(pair.count);
    if (pair.firstYear !== null) {
        label += ', ' + pair.firstYear + (pair.firstYear === pair.lastYear ? '' : '–' + pair.lastYear);
    } else label += ', ohne eindeutiges Jahr';
    return label + ')';
}

function personOrientation(pairs) {
    if (pairs.length < 2) return null;
    return pairs[0].people.find(person => pairs[1].people.some(other => other.key === person.key))?.key || null;
}

function orient(pair, firstKey) {
    const [a, b] = pair.people;
    const reversed = firstKey ? b.key === firstKey : byLabel.compare(a.name, b.name) > 0;
    const [first, second] = reversed ? [b, a] : [a, b];
    return {
        pair, first, second,
        outgoing: reversed ? 'reverse' : 'forward',
        incoming: reversed ? 'forward' : 'reverse'
    };
}

function textForYear(series, bucket) {
    const { first, second, outgoing, incoming } = series;
    const forward = formatNumber(bucket?.[outgoing] || 0);
    const reverse = formatNumber(bucket?.[incoming] || 0);
    const both = bucket?.both ? ', ' + formatNumber(bucket.both) + ' in beiden Richtungen' : '';
    return first.name + ' → ' + second.name + ' ' + forward + ', ' + second.name + ' → ' + first.name + ' ' + reverse + both;
}

function renderPlot(plot, series, firstYear, lastYear, selectedYear, onOpen) {
    if (firstYear === undefined) {
        plot.replaceChildren();
        return;
    }
    const width = Math.max(280, plot.clientWidth || 660);
    const halfHeight = width < 540 ? 27 : 42;
    const laneGap = series.length === 2 ? 24 : 11;
    const laneHeight = 2 * halfHeight + laneGap + 11;
    const height = series.length * laneHeight + 24;
    const left = 36;
    const right = width - 29;
    const span = lastYear - firstYear + 1;
    const step = (right - left) / span;
    const max = Math.max(1, ...series.flatMap(({ pair }) => [...pair.years]
        .filter(([year]) => year !== null).flatMap(([, row]) => [row.forward, row.reverse, row.both])));
    const unit = 10 ** Math.floor(Math.log10(max));
    const scale = Math.ceil(max / unit) * unit;
    const position = year => left + (year - firstYear + 0.5) * step;
    const svg = svgNode('svg', { viewBox: '0 0 ' + width + ' ' + height, 'aria-hidden': 'true' });
    const barWidth = Math.min(26, Math.max(0.5, step * 0.75));
    if (selectedYear !== null) {
        svg.append(svgNode('rect', {
            x: position(selectedYear) - step / 2, y: 1, width: step, height: height - 27, class: 'atlas-exchanges__focus'
        }));
    }
    series.forEach((item, index) => {
        const baseline = halfHeight + laneGap + index * laneHeight;
        if (series.length === 2) {
            svg.append(svgNode('text', { x: left, y: baseline - halfHeight - 10, class: 'atlas-exchanges__lane-label' }, index ? 'B' : 'A'));
        }
        const above = svgNode('line', { x1: left, x2: right, y1: baseline - halfHeight, y2: baseline - halfHeight, class: 'atlas-exchanges__guide' });
        const below = svgNode('line', { x1: left, x2: right, y1: baseline + halfHeight, y2: baseline + halfHeight, class: 'atlas-exchanges__guide' });
        const axis = svgNode('line', { x1: left, x2: right, y1: baseline, y2: baseline, class: 'atlas-exchanges__axis' });
        svg.append(above, below, axis);
        if (index === 0) {
            for (const [value, y] of [[scale, baseline - halfHeight], [0, baseline], [scale, baseline + halfHeight]]) {
                svg.append(svgNode('text', { x: left - 5, y: y + 4, 'text-anchor': 'end', class: 'atlas-exchanges__axis-label' },
                    formatNumber(value)));
            }
        } else {
            svg.append(svgNode('text', { x: left - 5, y: baseline + 4, 'text-anchor': 'end', class: 'atlas-exchanges__axis-label' }, '0'));
        }
        for (const [year, bin] of item.pair.years) {
            if (year === null) continue;
            const x = position(year);
            const column = svgNode('g', { class: 'atlas-exchanges__column', 'data-year': year, 'data-series': index });
            column.append(svgNode('title', {}, year + ', ' + textForYear(item, bin)));
            const forward = bin[item.outgoing] / scale * halfHeight;
            const reverse = bin[item.incoming] / scale * halfHeight;
            const bounds = { x: x - barWidth / 2, width: barWidth };
            if (forward) column.append(svgNode('rect', { ...bounds, y: baseline - forward, height: forward, class: 'atlas-exchanges__outgoing' }));
            if (reverse) column.append(svgNode('rect', { ...bounds, y: baseline, height: reverse, class: 'atlas-exchanges__incoming' }));
            if (bin.both) column.append(svgNode('circle', {
                cx: x, cy: baseline, r: 1 + Math.min(barWidth * 0.3, bin.both / scale * 7), class: 'atlas-exchanges__both'
            }));
            column.append(svgNode('rect', {
                x: x - step / 2, width: step, y: baseline - halfHeight - 3, height: halfHeight * 2 + 6, class: 'atlas-exchanges__hit'
            }));
            column.addEventListener('click', () => onOpen(item.pair, year));
            svg.append(column);
        }
    });

    const target = span / Math.max(1, Math.floor((right - left) / 68));
    const decade = 10 ** Math.floor(Math.log10(target));
    const interval = Math.max(1, decade * ([1, 2, 5, 10].find(value => value * decade >= target) || 10));
    const ticks = [firstYear];
    for (let year = Math.ceil(firstYear / interval) * interval; year < lastYear; year += interval) {
        if (position(year) - position(ticks.at(-1)) >= 46 && position(lastYear) - position(year) >= 46) ticks.push(year);
    }
    if (lastYear !== firstYear) ticks.push(lastYear);
    for (const year of ticks) {
        svg.append(svgNode('text', { x: position(year), y: height - 9, 'text-anchor': 'middle', class: 'atlas-exchanges__axis-label' }, year));
    }
    plot.replaceChildren(svg);
}

export function mountAtlasExchanges(stage, { openRecords, onStateChange, hasWorkspaceHeading = false }) {
    const title = make('h1', 'Briefwechsel');
    title.id = 'atlas-exchanges-heading';
    const controls = make('div', undefined, 'atlas-exchanges__controls');
    const search = make('input');
    search.type = 'search';
    search.id = 'atlas-exchange-search';
    search.autocomplete = 'off';
    const primary = make('select');
    primary.id = 'atlas-exchange-primary';
    const yearPicker = make('input');
    yearPicker.id = 'atlas-exchange-year';
    yearPicker.type = 'number';
    yearPicker.inputMode = 'numeric';
    yearPicker.step = '1';
    yearPicker.required = true;
    const makeLabel = (caption, field) => {
        const label = make('label', caption);
        label.htmlFor = field.id;
        label.append(field);
        return label;
    };
    const show = make('button', 'Anzeigen');
    show.id = 'atlas-exchange-show';
    const compare = make('button', 'Vergleichen');
    compare.id = 'atlas-exchange-compare';
    const more = make('button', 'Weitere Briefwechsel');
    for (const button of [show, compare, more]) button.type = 'button';
    const pickerActions = make('div', undefined, 'atlas-exchanges__picker-actions');
    pickerActions.append(show, compare, more);
    controls.append(makeLabel('Korrespondierende suchen', search), makeLabel('Briefwechsel wählen', primary), pickerActions);
    const result = make('section', undefined, 'atlas-exchanges__result');
    result.setAttribute('aria-label', 'Schreibrichtung und Jahresnachweise');
    const plot = make('div', undefined, 'atlas-exchanges__plot');
    const key = make('p', 'Briefe nach Schreibrichtung', 'atlas-exchanges__key');
    const rowsOfEvidence = make('div', undefined, 'atlas-exchanges__evidence');
    const yearLabel = makeLabel('Jahr', yearPicker);
    const empty = make('p', undefined, 'atlas-exchanges__empty');
    const searchStatus = make('p', undefined, 'atlas-exchanges__empty');
    searchStatus.setAttribute('role', 'status');
    const chartControls = make('div', undefined, 'atlas-exchanges__chart-controls');
    chartControls.append(yearLabel, key);
    result.append(chartControls, plot, rowsOfEvidence);
    if (!hasWorkspaceHeading) stage.append(title);
    stage.append(controls, searchStatus, result, empty);
    stage.classList.add('atlas-exchanges');
    stage.setAttribute('aria-labelledby', hasWorkspaceHeading ? 'reading-title' : title.id);

    let pairs = [], pairIndex = new Map(), selected = [], focusedYear = null;
    let years = [], series = [], previousRows, limit = PAGE_SIZE;
    let sourceParams = {};

    function updateActions() {
        const key = primary.value;
        show.disabled = !key || key === selected[0]?.key;
        compare.disabled = !key || selected.some(pair => pair.key === key);
        compare.hidden = pairs.length < 2;
        // The picker names a candidate while the figure keeps the exchange shown; say which is which
        const pending = !show.disabled && !compare.disabled;
        result.toggleAttribute('data-pending', pending);
        searchStatus.textContent = !key && search.value.trim() ? 'Keine passenden Briefwechsel.'
            : pending ? 'Gezeigt ist noch ' + selected.map(pair => pair.label).join(' und ') + '. „Anzeigen“ wechselt.' : '';
    }

    function renderOptions() {
        const tokens = normalise(search.value).split(' ').filter(Boolean);
        const matching = pairs.filter(pair => tokens.every(token => pair.search.includes(token)));
        const visible = new Map(matching.slice(0, limit).map(pair => [pair.key, pair]));
        if (!tokens.length) for (const pair of selected) visible.set(pair.key, pair);
        const options = [...visible.values()];
        const candidate = [primary.value, selected[0]?.key].find(key => visible.has(key));
        primary.replaceChildren(...options.map(pair => new Option(optionLabel(pair), pair.key)));
        primary.disabled = !options.length;
        primary.value = candidate || options[0]?.key || '';
        updateActions();
        more.hidden = matching.length <= limit;
    }

    function openedTitle(item, year) {
        return item.label + ', ' + (year === null ? 'ohne eindeutiges Jahr' : year);
    }

    function openYear(pair, year) {
        const bucket = pair.years.get(year);
        if (!bucket) return;
        openRecords(bucket.rows, openedTitle(pair, year));
    }

    function draw() {
        renderPlot(plot, series, years[0], years.at(-1), focusedYear, (pair, year) => {
            selectYear(year);
            const button = [...rowsOfEvidence.querySelectorAll('button[data-year]')]
                .find(control => control.dataset.pair === pair.key && control.dataset.year === String(year));
            button?.focus({ preventScroll: true });
            openYear(pair, year);
        });
    }

    function renderEvidence() {
        rowsOfEvidence.replaceChildren(...series.map((item, index) => {
            const { pair, first, second } = item;
            const shortName = first.name + ' ↔ ' + second.name;
            const name = pair.scopeLabel ? shortName + ' (' + pair.scopeLabel + ')' : shortName;
            const heading = make('h2', (series.length === 2 ? (index ? 'B  ' : 'A  ') : '') + name);
            const section = make('section', undefined, 'atlas-exchanges__pair');
            const bin = pair.years.get(focusedYear);
            section.append(heading);
            if (focusedYear !== null) {
                const summary = make('div', undefined, 'atlas-exchanges__directions');
                summary.append(make('span', 'Oben ' + first.name + ' → ' + second.name + ' ' + formatNumber(bin?.[item.outgoing] || 0)),
                    make('span', 'Unten ' + second.name + ' → ' + first.name + ' ' + formatNumber(bin?.[item.incoming] || 0)));
                if (bin?.both) summary.append(make('span', 'Beide Richtungen ' + formatNumber(bin.both)));
                section.append(summary);
            }
            const actions = make('div', undefined, 'atlas-exchanges__actions');
            for (const year of new Set([focusedYear, null])) {
                const bucket = pair.years.get(year);
                if (!bucket?.rows.length) continue;
                const label = year === null ? formatNumber(bucket.rows.length) + ' ohne eindeutiges Jahr'
                    : 'Briefe für ' + year + ' öffnen (' + formatNumber(bucket.rows.length) + ')';
                const button = make('button', label, 'atlas-exchanges__records');
                button.type = 'button';
                button.dataset.pair = pair.key;
                button.dataset.year = year === null ? '' : year;
                button.setAttribute('aria-label', label + ', ' + pair.label);
                button.addEventListener('click', () => openYear(pair, year));
                actions.append(button);
            }
            if (index === 1) {
                const remove = make('button', undefined, 'atlas-exchanges__records');
                remove.setAttribute('aria-label', 'Vergleich entfernen');
                remove.dataset.atlasTip = 'Vergleich entfernen';
                const icon = svgNode('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
                icon.append(svgNode('path', { d: 'm6 6 12 12M18 6 6 18' }));
                remove.append(icon);
                remove.type = 'button';
                remove.id = 'atlas-exchange-remove';
                remove.addEventListener('click', () => {
                    // The picker still holds the removed pair, and a search used to find that pair can
                    // hide the remaining one from the options. Clear the search and point the picker back.
                    search.value = '';
                    primary.value = selected[0].key;
                    render({ pair: selected[0].key, year: focusedYear });
                    emit();
                    primary.focus({ preventScroll: true });
                });
                actions.append(remove);
            }
            section.append(actions);
            return section;
        }));
    }

    function emit() {
        const [first, second] = selected;
        sourceParams = { pair: first?.key || '', comparePair: second?.key || '', year: focusedYear };
        // The letters of the chosen year in the shown exchanges, for the main action (ADR-014).
        const yearRows = focusedYear === null ? [] : [...new Map(selected.flatMap(pair => pair.years.get(focusedYear)?.rows ?? [])
            .map(row => [row.id, row])).values()];
        onStateChange?.({ ...sourceParams, yearRows });
    }

    function selectYear(year) {
        focusedYear = year;
        yearPicker.value = String(year);
        renderEvidence();
        draw();
        emit();
    }

    function render(params) {
        const first = pairIndex.get(params.pair) || pairs[0];
        const second = pairIndex.get(params.comparePair);
        selected = [first, second === first ? null : second].filter(Boolean);
        const shared = personOrientation(selected);
        series = selected.map(pair => orient(pair, shared));
        // ADR-015: the shared person stands on top in both rows, and the key says so.
        const sharedName = shared ? series[0].first.name : '';
        key.textContent = sharedName ? 'Briefe nach Schreibrichtung, oben in beiden Reihen ' + sharedName + ' als gemeinsame Person'
            : 'Briefe nach Schreibrichtung';
        years = [...new Set(selected.flatMap(pair => [...pair.years.keys()]))].filter(Number.isInteger).sort((a, b) => a - b);
        const requestedYear = params.year === null || params.year === undefined || params.year === '' ? null : Number(params.year);
        const firstYear = years[0];
        const lastYear = years.at(-1);
        focusedYear = Number.isInteger(requestedYear) && requestedYear >= firstYear && requestedYear <= lastYear
            ? requestedYear : lastYear ?? null;
        result.hidden = !selected.length;
        controls.hidden = !selected.length;
        empty.hidden = Boolean(selected.length);
        empty.textContent = 'In dieser Auswahl gibt es keine Briefe mit zwei zuweisbaren Beteiligten.';
        key.hidden = !years.length;
        plot.hidden = !years.length;
        yearLabel.hidden = !years.length;
        yearPicker.min = firstYear === undefined ? '' : String(firstYear);
        yearPicker.max = lastYear === undefined ? '' : String(lastYear);
        yearPicker.value = focusedYear === null ? '' : String(focusedYear);
        renderOptions();
        renderEvidence();
        draw();
    }

    search.addEventListener('input', () => {
        limit = PAGE_SIZE;
        renderOptions();
    });
    search.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        if (!show.disabled) show.click();
    });
    more.addEventListener('click', () => {
        limit += PAGE_SIZE;
        renderOptions();
        if (more.hidden) primary.focus();
    });
    primary.addEventListener('change', updateActions);
    show.addEventListener('click', () => {
        const second = selected[1]?.key;
        const comparePair = primary.value === second ? selected[0]?.key : second;
        render({ pair: primary.value, comparePair, year: focusedYear });
        emit();
        primary.focus({ preventScroll: true });
    });
    compare.addEventListener('click', () => {
        render({ pair: selected[0]?.key, comparePair: primary.value, year: focusedYear });
        emit();
        primary.focus({ preventScroll: true });
    });
    const enterYear = () => {
        const year = yearPicker.valueAsNumber;
        if (yearPicker.reportValidity() && Number.isInteger(year) && year !== focusedYear) selectYear(year);
    };
    yearPicker.addEventListener('change', enterYear);
    yearPicker.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            enterYear();
        }
    });

    if ('ResizeObserver' in globalThis) {
        const resize = new ResizeObserver(draw);
        resize.observe(plot);
    }

    return {
        update(rows, params = sourceParams) {
            if (rows !== previousRows) {
                pairs = atlasExchangePairs(rows);
                pairIndex = new Map(pairs.map(pair => [pair.key, pair]));
                previousRows = rows;
            }
            sourceParams = params;
            render(params);
        }
    };
}
