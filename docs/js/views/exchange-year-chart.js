import { axisYear, letterRecipients, letterSenders, personKey } from '../utils.js';
import { plural } from '../formatters.js';

function groupLetters(letters) {
    const byYear = new Map();
    const seen = new Set();
    for (const letter of letters) {
        const key = letter.id || letter;
        if (seen.has(key)) continue;
        seen.add(key);
        const year = axisYear(letter);
        if (!byYear.has(year)) byYear.set(year, []);
        byYear.get(year).push(letter);
    }
    return byYear;
}

function svgNode(name, attributes, parent, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [attribute, value] of Object.entries(attributes)) node.setAttribute(attribute, value);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
}

const letterCount = n => plural(n, 'Brief', 'Briefe');
const chartResizes = new WeakMap();

export function renderExchangeYearChart(container, { rows, selectedYear, onSelectYear, onOpenLetters }) {
    chartResizes.get(container)?.disconnect();
    const series = rows.map(row => ({ ...row, byYear: groupLetters(row.letters) }));
    const years = [...new Set(series.flatMap(row => [...row.byYear.keys()]))]
        .filter(Number.isInteger).sort((a, b) => a - b);
    const first = years[0];
    const last = years.at(-1);
    let year = Number.isInteger(selectedYear) && selectedYear >= first && selectedYear <= last ? selectedYear : last;
    const peak = Math.max(1, ...series.flatMap(row => years.map(y => row.byYear.get(y)?.length || 0)));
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
        const row = series[rowIndex];
        const letters = row.byYear.get(bucketYear) || [];
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = title;
        button.disabled = !letters.length;
        if (bucketYear !== null && row.centreKey && letters.length) {
            let outgoing = 0;
            let incoming = 0;
            for (const letter of letters) {
                const senders = letterSenders(letter).map(personKey);
                const recipients = letterRecipients(letter).map(personKey);
                outgoing += Number(senders.includes(row.centreKey) && recipients.includes(row.partnerKey));
                incoming += Number(senders.includes(row.partnerKey) && recipients.includes(row.centreKey));
            }
            const direction = document.createElement('small');
            direction.className = 'exchange-years__direction';
            direction.textContent = outgoing + ' von ' + row.centreName + ', ' + incoming + ' an ' + row.centreName;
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
        const xOf = (y, row) => left + step * (y - first + 0.5) + (row === 0 ? depthShift : 0);
        const baseOf = row => row === 0 ? 141 : 287;
        const maxHeight = 105;
        const svg = svgNode('svg', { viewBox: '0 0 ' + width + ' 327', 'aria-hidden': 'true' }, viewport);
        svg.style.minWidth = (narrow ? width : Math.max(620, width * 0.72)) + 'px';
        const leftBack = left + depthShift;
        svgNode('polygon', { points: [[leftBack,141],[leftBack+plotWidth,141],[left+plotWidth,287],[left,287]].join(' '), class: 'exchange-years__floor' }, svg);
        const xSelected = xOf(year, 1);
        svgNode('line', { x1: xSelected + depthShift, y1: 141, x2: xSelected, y2: 287, class: 'exchange-years__guide' }, svg);
        const usedYears = new Set([first, last, year]);
        const decade = span > 100 ? 50 : span > 40 ? 10 : span > 12 ? 5 : 1;
        for (let y = Math.ceil(first / decade) * decade; y <= last; y += decade) usedYears.add(y);
        svgNode('text', { x: narrow ? width-3 : leftBack-6, y: 18, 'text-anchor': narrow?'end':'start', class: 'exchange-years__unit' }, svg, 'Briefe');
        for (const [rowIndex, row] of series.entries()) {
            const base = baseOf(rowIndex);
            const origin = left + (rowIndex === 0 ? depthShift : 0);
            svgNode('line', { x1: origin, y1: base, x2: origin + plotWidth, y2: base, class: 'exchange-years__axis' }, svg);
            svgNode('line', { x1: origin, y1: base-maxHeight, x2: origin, y2: base, class: 'exchange-years__axis' }, svg);
            svgNode('text', { x: origin - 5, y: base-maxHeight+4, 'text-anchor':'end', class: 'exchange-years__tick' }, svg, ceiling);
            svgNode('text', { x: origin - 5, y: base+4, 'text-anchor':'end', class: 'exchange-years__tick' }, svg, 0);
            const names = narrow ? [row.label] : row.label.split(/\s*↔\s*/);
            const rowName = svgNode('text', { x: 2, y: narrow ? base-122 : base-60, class: 'exchange-years__name' }, svg);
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
                const letters = row.byYear.get(y);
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
                if (y === year) svgNode('text', { x, y:top-depth-6, 'text-anchor':'middle', class:'exchange-years__value' }, svg, letters.length);
            }
            if (!row.byYear.has(year)) svgNode('text', {x:xOf(year,rowIndex), y:base-6, 'text-anchor':'middle', class:'exchange-years__value'}, svg, 0);
            bucketButton(rowIndex, year, actions, row.label + ' — ' + letterCount(row.byYear.get(year)?.length || 0));
        }
        for (const y of [...usedYears].sort((a,b)=>a-b)) {
            if (y !== year && Math.abs(y-year)*step < 39) continue;
            if (y !== first && y !== last && y !== year && Math.min(y-first,last-y)*step < 39) continue;
            svgNode('text', {x:xOf(y,1), y:314, 'text-anchor':'middle',class:y===year?'exchange-years__value':'exchange-years__tick'}, svg, y);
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
    if (years.length) {
        controls.append(quote);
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
    const outside = series.filter(row => row.byYear.has(null));
    if (outside.length) {
        const other = document.createElement('div');
        other.className = 'exchange-years__outside';
        other.append('Ohne eindeutiges Jahr ');
        series.forEach((row,i) => {
            if (row.byYear.has(null)) bucketButton(i, null, other, row.label + ' (' + row.byYear.get(null).length + ')');
        });
        figure.append(other);
    }
}
