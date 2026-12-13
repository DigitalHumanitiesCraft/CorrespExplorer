import { formatNumber, plural } from './formatters.js';

function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
}

function share(year, first, last) {
    return (100 * (year - first + .5) / (last - first + 1)) + '%';
}

function atlasYearUrl(base, year) {
    const address = new URL(base);
    if (address.pathname.endsWith('/explore.html')) {
        address.searchParams.set('view', 'timeline');
        address.searchParams.set('year', year);
        return address.href;
    }
    address.searchParams.set('view', 'time');
    address.searchParams.set('from', year);
    address.searchParams.set('to', year);
    return address.href;
}

function renderAxis(axis, first, last) {
    const years = [first];
    for (let year = Math.ceil((first + 10) / 20) * 20; year <= last - 10; year += 20) years.push(year);
    years.push(last);
    for (const [index, year] of years.entries()) {
        const label = node('span', year, 'start-timeline__tick');
        label.style.setProperty('--year-position', share(year, first, last));
        label.dataset.edge = index === 0 ? 'start' : index === years.length - 1 ? 'end' : '';
        if (index % 2 && index < years.length - 1) label.classList.add('start-timeline__tick--minor');
        axis.append(label);
    }
}

function renderRow(row, profile, first, last) {
    const collection = row.querySelector('.start-example__name');
    const track = row.querySelector('.start-example__track');
    const picker = row.querySelector('select');
    const notices = row.querySelector('.start-example__coverage');
    const name = collection.textContent.trim();
    track.setAttribute('aria-label', 'Versandjahre im Bestand ' + name);

    if (profile.undated) {
        notices.textContent = formatNumber(profile.undated) + ' ohne eindeutiges Jahr';
        notices.hidden = false;
    }

    const peak = profile.years.reduce((best, entry) => entry[1] > best[1] ? entry : best)[0];
    const maximum = Math.max(...profile.years.map(([, count]) => count));
    const peakLink = row.querySelector('.year-peak');
    if (peakLink) {
        const total = profile.years.reduce((sum, [, count]) => sum + count, profile.undated || 0);
        notices.textContent = plural(total, 'Brief', 'Briefe') + ', ' + formatNumber(profile.undated) + ' ohne Jahr';
        notices.hidden = false;
        peakLink.textContent = 'Spitzenjahr ' + peak + ' mit ' + plural(maximum, 'Brief', 'Briefen');
        peakLink.href = atlasYearUrl(collection.href, peak);
        peakLink.hidden = false;
    }
    const marks = profile.years.map(([year, count]) => {
        const url = atlasYearUrl(collection.href, year);
        const countLabel = plural(count, 'Brief', 'Briefe') + ' für ' + year;
        const mark = node('a', null, 'start-example__year');
        mark.href = url;
        mark.tabIndex = year === peak ? 0 : -1;
        mark.dataset.year = year;
        mark.dataset.count = count;
        mark.style.setProperty('--year-share', (100 * count / maximum) + '%');
        mark.dataset.label = countLabel;
        if (year - first < 24) mark.dataset.edge = 'start';
        if (last - year < 24) mark.dataset.edge = 'end';
        mark.setAttribute('aria-label', name + ', ' + countLabel + ' öffnen');
        mark.style.setProperty('--year-position', share(year, first, last));
        picker.add(new Option(year + ' (' + formatNumber(count) + ')', url));
        return mark;
    });

    track.append(...marks);
    track.addEventListener('focusin', event => {
        if (!marks.includes(event.target)) return;
        for (const mark of marks) mark.tabIndex = mark === event.target ? 0 : -1;
    });
    track.addEventListener('keydown', event => {
        const index = marks.indexOf(event.target);
        if (index < 0) return;
        const next = {
            ArrowLeft: Math.max(0, index - 1),
            ArrowRight: Math.min(marks.length - 1, index + 1),
            Home: 0,
            End: marks.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        marks[next].focus();
    });
    picker.setAttribute('aria-label', 'Versandjahr im Bestand ' + name + ' öffnen');
    picker.addEventListener('change', () => {
        if (picker.value) location.assign(picker.value);
    });
    window.addEventListener('pageshow', () => { picker.selectedIndex = 0; });
    track.hidden = false;
    picker.hidden = false;
}

async function showProfiles() {
    const response = await fetch('data/atlas/example-profiles.json');
    if (!response.ok) throw new Error('Example profiles are unavailable.');
    const profiles = await response.json();
    const rows = [...document.querySelectorAll('[data-start-example]')];
    const series = rows.map(row => profiles[row.dataset.startExample]);
    if (series.some(profile => !profile?.years.length)) return;
    const first = Math.min(...series.map(profile => profile.years[0][0]));
    const last = Math.max(...series.map(profile => profile.years.at(-1)[0]));
    const axis = document.querySelector('.start-timeline__ticks');
    axis.closest('.start-timeline').style.setProperty('--timeline-years', last - first + 1);
    renderAxis(axis, first, last);
    rows.forEach((row, index) => renderRow(row, series[index], first, last));
    document.querySelector('.start-timeline__axis').hidden = false;
}

showProfiles().catch(() => {
    // Direct holding links still work when the time series is unavailable.
});
