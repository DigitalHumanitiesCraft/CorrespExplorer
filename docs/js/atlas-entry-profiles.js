import { formatNumber, plural } from './formatters.js';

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
                result.append(mark('circle', {
                    cx: x + band / 2, cy: bottom - index * unit, r: 4,
                    class: selected ? 'examples__focus-year' : ''
                }));
            }
        } else {
            result.append(mark('rect', {
                x, y: bottom - height, width: band * .78, height,
                class: selected ? 'examples__focus-year' : ''
            }));
        }
        if (selected) result.append(mark('line', {
            x1: x, x2: x + band, y1: bottom + 3, y2: bottom + 3,
            class: 'examples__selection-line'
        }));
        const hit = mark('rect', {
            x, y: top, width: band, height: bottom - top + 5,
            'data-preview-value': year, class: 'examples__hit'
        });
        hit.append(mark('title', {}, year + ' (' + plural(count, 'Briefnachweis', 'Briefnachweise') + ')'));
        result.append(hit);
    }
    const focused = years.find(([year]) => year === focusYear);
    const selection = focused ? ' Einstieg: ' + focused[0] + ', ' + plural(focused[1], 'Briefnachweis', 'Briefnachweise') + '.' : '';
    return {
        result,
        summary: 'Briefnachweise je Versandjahr. Höchster Jahreswert: ' + peakYear + ', ' + plural(peak, 'Nachweis', 'Nachweise') + '.' + selection
    };
}

function comparisonFigure(profile, activeReading) {
    const result = chart(96);
    const { year, readings } = profile;
    const peak = Math.max(...readings.map(reading => reading.count));
    const common = Math.min(...readings.map(reading => reading.count));
    const start = 148;
    const gap = Math.min(27, 130 / Math.max(1, peak));
    for (const [index, reading] of readings.entries()) {
        const y = 23 + index * 31;
        const label = reading.id === 'cmif' ? 'CMIF' : 'Editionsanmerkung';
        if (reading.id === activeReading) result.append(mark('rect', {
            x: 0, y: y - 12, width: 319, height: 24, rx: 3, class: 'examples__selection-band'
        }));
        result.append(mark('text', { x: 6, y: y + 4 }, label));
        for (let position = 0; position < reading.count; position++) {
            const x = start + gap * position;
            const added = position >= common;
            result.append(mark('circle', {
                cx: x, cy: y, r: 5.5, class: added ? 'examples__comparison-reading' : ''
            }));
            if (added) result.append(mark('path', {
                d: 'M' + (x - 2.4) + ' ' + y + 'h4.8 M' + x + ' ' + (y - 2.4) + 'v4.8',
                class: 'examples__addition-sign'
            }));
        }
        result.append(mark('text', { x: 312, y: y + 4, 'text-anchor': 'end' }, reading.count));
        result.append(mark('rect', {
            x: 0, y: y - 12, width: 320, height: 24, 'data-preview-value': reading.id, class: 'examples__hit'
        }));
    }
    result.append(mark('text', { x: 0, y: 88 }, 'Hugo Schuchardt Archiv'));
    return { result, summary: 'Briefnachweise ' + year + '. ' + readings.map(reading => reading.label + ': ' + reading.count).join('. ') };
}

function mountProfile(host, profile) {
    const item = host.closest('li');
    const link = item.querySelector('a');
    const base = new URL(link.href);
    const actions = item.querySelector('.examples__actions');
    const select = document.createElement('select');
    const comparison = Boolean(profile.readings);
    const title = item.querySelector('h3').textContent;
    select.setAttribute('aria-label', (comparison ? 'Datierung' : 'Versandjahr') + ' für ' + title);
    if (comparison) {
        for (const reading of profile.readings) {
            select.add(new Option(reading.id === 'cmif' ? 'CMIF-Datierung' : 'Editionsanmerkung', reading.id));
        }
    } else {
        select.add(new Option('Gesamtbestand', ''));
        for (const [year] of profile.years) select.add(new Option(year, year));
        if (profile.years.some(([year]) => String(year) === host.dataset.focusYear)) {
            select.value = host.dataset.focusYear;
        }
    }
    actions.prepend(select);
    const status = document.createElement('span');
    status.className = 'sr';
    status.setAttribute('role', 'status');
    actions.append(status);
    const description = document.createElement('span');
    description.className = 'sr';
    host.append(description);

    function update() {
        const value = select.value;
        const url = new URL(base);
        let count, figure;
        if (comparison) {
            count = profile.readings.find(reading => reading.id === value).count;
            url.searchParams.set('dateReading', value);
            figure = comparisonFigure(profile, value);
        } else {
            if (value) {
                count = profile.years.find(([year]) => year === Number(value))[1];
                url.searchParams.set('from', value);
                url.searchParams.set('to', value);
            } else {
                count = profile.years.reduce((total, [, amount]) => total + amount, profile.undated ?? 0);
                url.searchParams.delete('from');
                url.searchParams.delete('to');
            }
            figure = yearsFigure(profile.years, value ? Number(value) : null);
        }
        host.querySelector('svg')?.remove();
        host.prepend(figure.result);
        description.textContent = figure.summary;
        link.href = url.href;
        const action = formatNumber(count) + (count === 1 ? ' Brief im Atlas' : ' Briefe im Atlas');
        link.querySelector('[data-preview-action]').textContent = action;
        status.textContent = action;
    }
    select.addEventListener('change', update);
    host.addEventListener('click', event => {
        const value = event.target.closest('[data-preview-value]')?.dataset.previewValue;
        if (value === undefined || select.value === value) return;
        select.value = value;
        update();
    });
    update();
    host.hidden = false;
}

async function renderProfiles() {
    const response = await fetch(new URL('../data/atlas/example-profiles.json', import.meta.url));
    if (!response.ok) return;
    const profiles = await response.json();
    for (const host of document.querySelectorAll('[data-entry-profile]')) {
        const profile = profiles[host.dataset.entryProfile];
        if (!profile?.years?.length && !profile?.readings?.length) continue;
        mountProfile(host, profile);
    }
    document.querySelector('.examples__guide').hidden = !document.querySelector('[data-entry-profile]:not([hidden])');
}

if (!new URLSearchParams(location.search).size) {
    renderProfiles().catch(() => {
        // The examples remain direct links when the profiles cannot be loaded.
    });
}
