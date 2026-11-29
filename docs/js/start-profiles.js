import { formatNumber, plural } from './formatters.js';

const SVG = 'http://www.w3.org/2000/svg';

function svgNode(tag, attributes) {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
}

function renderProfile(entry, { years, undated }) {
    const [first] = years[0];
    const [last] = years.at(-1);
    const [peakYear, peakCount] = years.reduce((maximum, year) => year[1] > maximum[1] ? year : maximum);
    const link = entry.querySelector('.start-example__profile');
    const example = entry.querySelector('.start-example__name');
    const address = new URL(example.href);
    address.searchParams.set('view', 'time');
    address.searchParams.set('from', peakYear);
    address.searchParams.set('to', peakYear);

    const width = 320;
    const height = 64;
    const step = width / (last - first + 1);
    const svg = svgNode('svg', { viewBox: '0 0 320 64', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    for (const [year, count] of years) {
        const size = count / peakCount * height;
        svg.append(svgNode('rect', {
            x: (year - first) * step, y: height - size, width: step * .8, height: size,
            class: year === peakYear ? 'start-example__peak' : 'start-example__bar'
        }));
    }
    const range = entry.querySelector('.start-example__range');
    range.textContent = first === last ? String(first) : first + '–' + last;
    const label = entry.querySelector('.start-example__year');
    label.textContent = peakYear + ' (' + formatNumber(peakCount) + ') →';
    link.prepend(svg);
    link.href = address;
    link.setAttribute('aria-label', example.textContent.trim() + ', ' + peakYear + ': ' +
        plural(peakCount, 'Briefnachweis', 'Briefnachweise') + ' öffnen');
    if (undated) {
        const coverage = entry.querySelector('.start-example__coverage');
        coverage.textContent = formatNumber(undated) + ' ohne Jahreszuordnung';
        range.after(coverage);
        coverage.hidden = false;
        link.setAttribute('aria-describedby', coverage.id);
    }
    link.hidden = false;
}

async function showProfiles() {
    const response = await fetch('data/atlas/example-profiles.json');
    if (!response.ok) throw new Error('Example profiles are unavailable.');
    const profiles = await response.json();
    for (const entry of document.querySelectorAll('[data-start-example]')) {
        const profile = profiles[entry.dataset.startExample];
        if (profile?.years.length) renderProfile(entry, profile);
    }
}

showProfiles().catch(() => {
    // The three direct entry links still work when the profiles are unavailable.
});
