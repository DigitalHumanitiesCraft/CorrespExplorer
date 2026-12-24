import { plural } from '../formatters.js';

function svgNode(name, attributes, parent, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [attribute, value] of Object.entries(attributes)) node.setAttribute(attribute, value);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
}

const letterCount = n => plural(n, 'Brief', 'Briefe');
const chartResizes = new WeakMap();

/** Letters of one exchange within a span of years, both ends included, by year */
export function lettersOfPeriod(byYear, from, to) {
    return [...byYear].filter(([year]) => Number.isInteger(year) && year >= from && year <= to)
        .sort(([a], [b]) => a - b).flatMap(([, bucket]) => bucket.rows);
}

// A missing side decides how the density of an exchange is read, so the sum names it
function directionText(row, from, to) {
    if (!row.centreName) return '';
    const centre = row.centreName.split(',')[0];
    let out = 0;
    let back = 0;
    for (const [year, bucket] of row.byYear) {
        if (!Number.isInteger(year) || year < from || year > to) continue;
        out += bucket.forward;
        back += bucket.reverse;
    }
    if (!out && !back) return '';
    if (!out) return ', alle an ' + centre;
    if (!back) return ', alle von ' + centre;
    return ', ' + out + ' von und ' + back + ' an ' + centre;
}

/**
 * The year a comparison opens on: where the smallest of its exchanges has the most letters, among
 * equals the one with the most letters in all
 * @param {Array<{byYear: Map}>} rows
 * @param {number[]} years
 * @returns {number|undefined}
 */
export function openingYear(rows, years) {
    const score = year => {
        const counts = rows.map(row => row.byYear.get(year)?.rows.length || 0);
        return [Math.min(...counts), counts.reduce((a, b) => a + b, 0)];
    };
    return years.map(year => [year, ...score(year)]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || a[0] - b[0])[0]?.[0];
}

/**
 * @param {HTMLElement} container
 * @param {{rows: Array, selectedYear?: number, span?: number[]|null, onSelectYear?: Function, onOpenLetters: Function}} options -
 *   rows are the exchanges, one baseline each; span sets the first and last year of the axis;
 *   onPeriod(from, to) sets the period of the page, offered over the years of bounds
 */
export function renderExchangeYearChart(container, { rows, selectedYear, span: axis = null, bounds = null, onPeriod, onSelectYear, onOpenLetters }) {
    chartResizes.get(container)?.disconnect();
    const years = [...new Set(rows.flatMap(row => [...row.byYear.keys()]))]
        .filter(Number.isInteger).sort((a, b) => a - b);
    const first = axis ? axis[0] : years[0];
    const last = axis ? axis[1] : years.at(-1);
    let year = Number.isInteger(selectedYear) && selectedYear >= first && selectedYear <= last
        ? selectedYear : openingYear(rows, years.filter(y => y >= first && y <= last)) ?? last;
    const peak = Math.max(1, ...rows.flatMap(row => years.map(y => row.byYear.get(y)?.rows.length || 0)));
    const magnitude = 10 ** Math.floor(Math.log10(peak));
    const ceiling = Math.ceil(peak / magnitude) * magnitude;

    const figure = document.createElement('figure');
    figure.className = 'exchange-years';
    const controls = document.createElement('figcaption');
    const picker = document.createElement('select');
    const quote = document.createElement('label');
    quote.append('Vergleichsjahr ', picker);
    const viewport = document.createElement('div');
    viewport.className = 'exchange-years__plot';
    const actions = document.createElement('div');
    actions.className = 'exchange-years__actions';
    function bucketButton(rowIndex, bucketYear, parent, title) {
        const row = rows[rowIndex];
        const bucket = row.byYear.get(bucketYear);
        const letters = bucket?.rows || [];
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = title;
        button.disabled = !letters.length;
        if (bucketYear !== null && row.centreName && bucket) {
            const direction = document.createElement('small');
            direction.className = 'exchange-years__direction';
            const both = bucket.both ? ', ' + bucket.both + ' in beiden Richtungen' : '';
            direction.textContent = bucket.forward + ' von ' + row.centreName + ', ' +
                bucket.reverse + ' an ' + row.centreName + both;
            button.append(direction);
        }
        button.addEventListener('click', () => onOpenLetters(letters, { rowIndex, year: bucketYear, label: row.label }));
        parent.append(button);
    }

    function draw() {
        actions.replaceChildren();
        viewport.replaceChildren();
        // A separate baseline for each exchange keeps the rear columns visible at every height.
        const span = last - first + 1;
        const narrow = viewport.clientWidth > 0 && viewport.clientWidth < 620;
        const left = narrow ? 38 : 150;
        const depthShift = narrow ? 9 : 28;
        const width = narrow ? Math.max(viewport.clientWidth, span * 9 + 72) : Math.max(1060, span * 10 + 220);
        const plotWidth = width - left - (narrow ? 27 : 64);
        const step = plotWidth / span;
        // The rows step back in depth, the last one stands in front
        // Every column says its number where the columns are wide enough for it
        const everyValue = step >= 34;
        const shiftOf = row => rows.length > 1 ? depthShift * (rows.length - 1 - row) / (rows.length - 1) : 0;
        const xOf = (y, row) => left + step * (y - first + 0.5) + shiftOf(row);
        // Three rows share the height of two, so the last one stays on the screen
        const maxHeight = rows.length > 2 ? 66 : 105;
        const rowStep = maxHeight + (narrow ? 41 : 36);
        const back = maxHeight + 36;
        const baseOf = row => back + row * rowStep;
        const front = baseOf(rows.length - 1);
        const svg = svgNode('svg', { viewBox: '0 0 ' + width + ' ' + (front + 40), 'aria-hidden': 'true' }, viewport);
        svg.style.minWidth = (narrow ? width : Math.max(620, width * 0.72)) + 'px';
        const leftBack = left + depthShift;
        svgNode('polygon', { points: [[leftBack,back],[leftBack+plotWidth,back],[left+plotWidth,front],[left,front]].join(' '), class: 'exchange-years__floor' }, svg);
        const xSelected = xOf(year, rows.length - 1);
        svgNode('line', { x1: xSelected + depthShift, y1: back, x2: xSelected, y2: front, class: 'exchange-years__guide' }, svg);
        const usedYears = new Set([first, last, year]);
        const decade = span > 100 ? 50 : span > 40 ? 10 : span > 12 ? 5 : 1;
        for (let y = Math.ceil(first / decade) * decade; y <= last; y += decade) usedYears.add(y);
        svgNode('text', { x: narrow ? width-3 : leftBack-6, y: 18, 'text-anchor': narrow?'end':'start', class: 'exchange-years__unit' }, svg, 'Briefe');
        for (const [rowIndex, row] of rows.entries()) {
            const base = baseOf(rowIndex);
            const origin = left + shiftOf(rowIndex);
            svgNode('line', { x1: origin, y1: base, x2: origin + plotWidth, y2: base, class: 'exchange-years__axis' }, svg);
            svgNode('line', { x1: origin, y1: base-maxHeight, x2: origin, y2: base, class: 'exchange-years__axis' }, svg);
            svgNode('text', { x: origin - 5, y: base-maxHeight+4, 'text-anchor':'end', class: 'exchange-years__tick' }, svg, ceiling);
            svgNode('text', { x: origin - 5, y: base+4, 'text-anchor':'end', class: 'exchange-years__tick' }, svg, 0);
            const names = narrow ? [row.label] : row.label.split(/\s*↔\s*/);
            const rowName = svgNode('text', { x: 2, y: narrow ? base-maxHeight-17 : base-maxHeight*0.57, class: 'exchange-years__name' }, svg);
            svgNode('title', {}, rowName, row.label);
            for (const [i, name] of names.entries()) {
                const words = ((i ? '↔ ' : '') + name).split(/\s+/);
                const available = narrow ? width - 72 : left - 16;
                let line = svgNode('tspan', { x: 2, dy: i ? 18 : 0 }, rowName, '');
                for (const word of words) {
                    const previous = line.textContent;
                    line.textContent = previous ? previous + ' ' + word : word;
                    if (previous && !narrow && line.getComputedTextLength() > available && rowName.querySelectorAll('tspan').length < 4) {
                        line.textContent = previous;
                        line = svgNode('tspan', { x: 2, dy: 17 }, rowName, word);
                    }
                }
                // Controls below give the unabridged name even for a single very long token.
                while (line.getComputedTextLength() > available && line.textContent.length > 4) {
                    line.textContent = line.textContent.slice(0, -2).trimEnd() + '…';
                }
            }
            for (const y of years) {
                const letters = row.byYear.get(y)?.rows;
                if (!letters?.length) continue;
                const x = xOf(y, rowIndex);
                const height = maxHeight * letters.length / ceiling;
                const half = Math.min(24,step * 0.29);
                const depth = Math.min(6,half * 0.55);
                const group = svgNode('g', { class: 'exchange-years__bar' + (y === year ? ' is-selected' : ''), 'data-year': y, 'data-row': rowIndex }, svg);
                const top = base - height;
                svgNode('title', {}, group, row.label + ', ' + y + ', ' + letterCount(letters.length));
                svgNode('rect', { x: x-half, y: top, width: 2*half, height }, group);
                svgNode('polygon', { points: [[x-half,top],[x-half+depth,top-depth],[x+half+depth,top-depth],[x+half,top]].join(' '), class:'exchange-years__top' }, group);
                svgNode('polygon', { points: [[x+half,top],[x+half+depth,top-depth],[x+half+depth,base-depth],[x+half,base]].join(' '), class:'exchange-years__side' }, group);
                group.addEventListener('click', () => {
                    if (year !== y) selectYear(y);
                    onOpenLetters(letters, {rowIndex, year:y, label:row.label});
                });
                if (y === year || everyValue) svgNode('text', { x, y:top-depth-6, 'text-anchor':'middle', class: y === year ? 'exchange-years__value' : 'exchange-years__count' }, svg, letters.length);
            }
            for (let y = first; y <= last; y++) {
                if ((y === year || everyValue) && !row.byYear.get(y)?.rows.length) svgNode('text', {x:xOf(y,rowIndex), y:base-6, 'text-anchor':'middle', class: y === year ? 'exchange-years__value' : 'exchange-years__count'}, svg, 0);
            }
            bucketButton(rowIndex, year, actions, row.label + ' — ' + letterCount(row.byYear.get(year)?.rows.length || 0));
        }
        for (const y of [...usedYears].sort((a,b)=>a-b)) {
            if (y !== year && Math.abs(y-year)*step < 39) continue;
            if (y !== first && y !== last && y !== year && Math.min(y-first,last-y)*step < 39) continue;
            svgNode('text', {x:xOf(y,rows.length-1), y:front+27, 'text-anchor':'middle',class:y===year?'exchange-years__value':'exchange-years__tick'}, svg, y);
        }
        if (viewport.scrollWidth > viewport.clientWidth) {
            viewport.scrollLeft = xSelected * svg.getBoundingClientRect().width / width - viewport.clientWidth / 2;
        }
    }
    function selectYear(value) {
        year = value;
        picker.value = String(value);
        draw();
        onSelectYear?.(value);
    }
    figure.append(controls, viewport, actions);
    container.replaceChildren(figure);
    function periodSelect(edge, label) {
        const select = document.createElement('select');
        select.dataset.period = edge;
        select.setAttribute('aria-label', label);
        for (let y = Math.min(bounds[0], first); y <= Math.max(bounds[1], last); y++) select.add(new Option(String(y), String(y)));
        select.value = String(edge === 'from' ? first : last);
        select.addEventListener('change', () => {
            const chosen = Number(select.value);
            onPeriod(...(edge === 'from' ? [chosen, Math.max(chosen, last)] : [Math.min(chosen, first), chosen]));
            // The page draws the figure anew, the reader goes on from the same field
            container.querySelector('[data-period="' + edge + '"]')?.focus();
        });
        return select;
    }
    // How dense a contact was over some years is a sum that no single column shows. The two years are
    // those of the page's own filter, so no second period competes with it
    function periodSums() {
        const box = document.createElement('div');
        box.className = 'exchange-years__period';
        if (bounds && onPeriod) box.append('Zeitraum ', periodSelect('from', 'Zeitraum von'), ' bis ', periodSelect('to', 'Zeitraum bis'));
        else box.append(first + '–' + last + ' insgesamt ');
        rows.forEach((row, rowIndex) => {
            const letters = lettersOfPeriod(row.byYear, first, last);
            const button = document.createElement('button');
            button.type = 'button';
            button.disabled = !letters.length;
            button.textContent = (row.partnerName || row.label) + ': ' + letterCount(letters.length) + directionText(row, first, last);
            button.addEventListener('click', () => onOpenLetters(letters, { rowIndex, year: null, period: first + '–' + last, label: row.label }));
            box.append(button);
        });
        return box;
    }
    if (years.length) {
        controls.append(quote);
        if (last > first || onPeriod) viewport.before(periodSums());
        for (let y=first; y<=last; y++) picker.add(new Option(String(y), String(y)));
        picker.value = String(year);
        picker.addEventListener('change', () => selectYear(Number(picker.value)));
        draw();
        let measuredWidth = viewport.clientWidth;
        const resize = new ResizeObserver(() => {
            if (!figure.isConnected) { resize.disconnect(); return; }
            if (viewport.clientWidth && viewport.clientWidth !== measuredWidth) {
                measuredWidth = viewport.clientWidth;
                draw();
            }
        });
        resize.observe(viewport);
        chartResizes.set(container, resize);
    } else {
        controls.textContent = 'Keine Briefe mit eindeutigem Jahr in dieser Auswahl.';
    }
    const outside = rows.filter(row => row.byYear.has(null));
    if (outside.length) {
        const other = document.createElement('div');
        other.className = 'exchange-years__outside';
        other.append('Ohne eindeutiges Jahr ');
        rows.forEach((row,i) => {
            if (row.byYear.has(null)) bucketButton(i, null, other, row.label + ' (' + row.byYear.get(null).rows.length + ')');
        });
        figure.append(other);
    }
}
