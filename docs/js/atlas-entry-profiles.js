import { formatNumber } from './formatters.js';

const namespace = 'http://www.w3.org/2000/svg';

function mark(name, attributes, text) {
    const element = document.createElementNS(namespace, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    if (text !== undefined) element.textContent = text;
    return element;
}

function chart(height) {
    return mark('svg', { viewBox: '0 0 320 ' + height, 'aria-hidden': 'true', focusable: 'false' });
}

function yearsFigure(years, focusYear) {
    const result = chart(96);
    const first = years[0][0];
    const last = years.at(-1)[0];
    const [peakYear, peak] = years.reduce((best, entry) => entry[1] > best[1] ? entry : best);
    const left = 32;
    const right = 294;
    const top = 19;
    const bottom = 70;
    const band = (right - left) / (last - first + 1);
    const unit = (bottom - top) / peak;
    const showLetters = years.reduce((sum, [, count]) => sum + count, 0) <= 12;
    result.append(
        mark('text', { x: right, y: 10, 'text-anchor': 'end' }, 'Briefe'),
        mark('text', { x: left - 5, y: top + 4, 'text-anchor': 'end' }, formatNumber(peak)),
        mark('text', { x: left - 5, y: bottom + 4, 'text-anchor': 'end' }, '0'),
        mark('text', { x: left, y: 88 }, first),
        mark('line', { x1: left, x2: right, y1: top, y2: top }),
        mark('line', { x1: left, x2: right, y1: bottom, y2: bottom })
    );
    if (first !== last) result.append(mark('text', { x: right, y: 88, 'text-anchor': 'end' }, last));
    for (const [year, count] of years) {
        const height = unit * count;
        const x = left + (year - first) * band;
        const selected = year === focusYear;
        if (showLetters) {
            for (let index = 1; index <= count; index++) {
                result.append(mark('circle', { cx: x + band / 2, cy: bottom - index * unit, r: 4 }));
            }
        } else {
            result.append(mark('rect', {
                x, y: bottom - height, width: band * .78, height,
                class: selected ? 'examples__focus-year' : ''
            }));
        }
        if (selected) result.append(mark('text', {
            x: x + band / 2, y: 88, 'text-anchor': 'middle', class: 'examples__focus-label'
        }, year + ' (' + formatNumber(count) + ')'));
    }
    const focused = years.find(([year]) => year === focusYear);
    const selection = focused ? ' Einstieg: ' + focused[0] + ', ' + formatNumber(focused[1]) + ' Briefnachweise.' : '';
    return {
        result,
        summary: 'Briefnachweise je Versandjahr. Höchster Jahreswert: ' + peakYear + ', ' + formatNumber(peak) + ' Nachweise.' + selection
    };
}

function comparisonFigure(profile) {
    const result = chart(96);
    const { year, readings } = profile;
    const peak = Math.max(...readings.map(reading => reading.count));
    const common = Math.min(...readings.map(reading => reading.count));
    const start = 148;
    const gap = Math.min(27, 130 / Math.max(1, peak));
    for (const [index, reading] of readings.entries()) {
        const y = 23 + index * 31;
        const label = reading.id === 'cmif' ? 'CMIF' : 'Editionsanmerkung';
        result.append(mark('text', { x: 0, y: y + 4 }, label));
        for (let position = 0; position < reading.count; position++) {
            result.append(mark('circle', {
                cx: start + gap * position, cy: y, r: 5.5,
                class: position >= common ? 'examples__comparison-reading' : ''
            }));
        }
        result.append(mark('text', { x: 312, y: y + 4, 'text-anchor': 'end' }, reading.count));
    }
    result.append(mark('text', { x: 0, y: 88 }, 'Hugo Schuchardt Archiv'));
    return { result, summary: 'Briefnachweise ' + year + '. ' + readings.map(reading => reading.label + ': ' + reading.count).join('. ') };
}

async function renderProfiles() {
    const response = await fetch(new URL('../data/atlas/example-profiles.json', import.meta.url));
    if (!response.ok) return;
    const profiles = await response.json();
    for (const host of document.querySelectorAll('[data-entry-profile]')) {
        const profile = profiles[host.dataset.entryProfile];
        if (!profile?.years?.length && !profile?.readings?.length) continue;
        const { result, summary } = profile.readings ? comparisonFigure(profile) : yearsFigure(profile.years, Number(host.dataset.focusYear));
        const description = document.createElement('span');
        description.className = 'sr';
        description.textContent = summary;
        host.append(result, description);
        host.hidden = false;
    }
    document.querySelector('.examples__scale').hidden = !document.querySelector('[data-entry-profile]:not([hidden])');
}

if (!new URLSearchParams(location.search).size) {
    renderProfiles().catch(() => {
        // The examples remain direct links when the profiles cannot be loaded.
    });
}
