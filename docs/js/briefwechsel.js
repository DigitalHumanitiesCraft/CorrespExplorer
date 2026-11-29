import { exchangeYears, indexExchanges } from './exchange-analysis.js';
import { letterRecipients, letterSenders, personAuthority } from './utils.js';
import { formatDateWithPrecision } from './formatters.js';

const people = [
    { id: '34446283', name: 'Georges Lacombe' },
    { id: '18030027', name: 'Julio de Urquijo Ybarra' }
];
const hub = '261931943';
const chart = document.querySelector('#chart');
const results = document.querySelector('#results');
const place = document.querySelector('#place');
const topic = document.querySelector('#topic');
let holding, rows, years, peak;
const yearInput = document.querySelector('#compare-year');
let comparisonYear;
let selected = null;
let returnControl = null;

function element(tag, text, cls) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
}
const pairs = people.map(person => [hub, person.id]);

function viafParticipant(person) {
    const authority = personAuthority(person);
    return authority?.authority === 'viaf' ? { key: String(authority.id) } : null;
}

function exchangesOf(letters) {
    const indexed = indexExchanges(letters, { identify: viafParticipant, pairs });
    return people.map(person => exchangeYears(indexed, hub, person.id));
}

function topics(letter) { return (letter.mentions?.subjects || []).map(s => s.label).filter(Boolean); }
function matchesFilters(letter) {
    return (!place.value || letter.place_sent?.name === place.value) &&
        (!topic.value || topics(letter).includes(topic.value));
}

function directionText(bucket) {
    const both = bucket?.both ? ', ' + bucket.both + ' in beiden Richtungen' : '';
    return (bucket?.forward || 0) + ' von Schuchardt, ' + (bucket?.reverse || 0) + ' an Schuchardt' + both;
}
function openBucket(i, year, button) {
    if (year !== null && year !== comparisonYear) setYear(year);
    selected = { i, year };
    returnControl = button;
    chart.querySelectorAll('[aria-pressed="true"]').forEach(el => el.setAttribute('aria-pressed','false'));
    button.setAttribute('aria-pressed','true');
    showRecords();
    results.querySelector('h2').focus();
}
function showRecords() {
    results.replaceChildren();
    if (!selected) return;
    const {i, year} = selected;
    const records = rows[i].get(year)?.rows || [];
    const heading = element('h2', people[i].name + ', ' + (year ?? 'Ohne eindeutiges Jahr') + ' (' + records.length + ')');
    heading.tabIndex = -1;
    const back = element('button','Zurück zum gewählten Jahr','back-to-plot');
    back.onclick = () => {
        if (returnControl?.isConnected) returnControl.focus();
        else yearInput.focus();
    };
    if (year === null) back.textContent = 'Zurück zur Auswahl';
    results.append(heading,back);
    for (const letter of [...records].sort((a, b) => (a.date || '').localeCompare(b.date || ''))) {
        const item = element('div',undefined,'record');
        item.dataset.letter = letter.id;
        const details = element('details');
        item.append(details);
        const summary = element('summary');
        const date = element('span');
        date.innerHTML = formatDateWithPrecision(letter);
        const from = letterSenders(letter).map(p => p.name).filter(Boolean).join(', ');
        const to = letterRecipients(letter).map(p => p.name).join(', ');
        summary.append(date, document.createTextNode('  ' + from + ' → ' + to));
        const detail = element('div', undefined,'detail');
        detail.append(element('p','Absendeort: ' + (letter.place_sent?.name || 'unbekannt')));
        if (topics(letter).length) detail.append(element('p','Registerthemen: ' + topics(letter).join(', ')));
        if (letter.url && /^https?:\/\//i.test(letter.url)) {
            const link = element('a','Brief im Archiv öffnen');
            link.href = letter.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; item.append(link);
        }
        details.append(summary,detail); results.append(item);
    }
}
function updateYearSummary(section, i, row) {
    const bucket = row.get(comparisonYear);
    const count = bucket?.rows.length || 0;
    const button = section.querySelector('.year-records');
    button.textContent = count + (count === 1 ? ' Brief öffnen' : ' Briefe öffnen');
    button.setAttribute('aria-label', people[i].name + ', ' + comparisonYear + ' – ' + button.textContent);
    button.disabled = count === 0;
    section.querySelector('.year-directions').textContent = directionText(bucket);
    const ticks = section.querySelectorAll('.ticks span');
    ticks.forEach((tick, index) => {
        const year = years[index];
        const current = year === comparisonYear;
        const usual = index === 0 || index === years.length - 1 ||
            (year % 5 === 0 && index > 1 && index < years.length - 2);
        tick.textContent = current || (usual && Math.abs(year - comparisonYear) > 1) ? year : '';
        tick.classList.toggle('current-tick', current);
    });
    for (const bin of section.querySelectorAll('.bin')) {
        if (Number(bin.dataset.year) === comparisonYear) bin.setAttribute('aria-current', 'true');
        else bin.removeAttribute('aria-current');
    }
}

function setYear(year) {
    comparisonYear = year;
    yearInput.value = year;
    const url = new URL(location.href);
    url.searchParams.set('year', year);
    history.replaceState(null, '', url);
    for (const [i, section] of chart.querySelectorAll('.plot').entries()) {
        updateYearSummary(section, i, rows[i]);
    }
}

function render() {
    chart.replaceChildren();
    people.forEach((person,i) => {
        const row = rows[i];
        const section = element('section',undefined,'plot');
        section.style.setProperty('--years',years.length);
        const summary = element('div',undefined,'summary');
        const total = [...row.values()].reduce((sum, bucket) => sum + bucket.rows.length, 0);
        summary.append(element('h2',person.name),element('span',total + ' Briefe insgesamt'));
        const undated = row.get(null)?.rows.length || 0;
        if (undated) {
            const btn = element('button',undated + ' ohne Jahr auf der Achse','undated');
            btn.onclick = () => openBucket(i,null,btn);
            btn.setAttribute('aria-pressed',String(selected?.i === i && selected.year === null));
            summary.append(btn);
        }
        const bins = element('div',undefined,'years'), ticks = element('div',undefined,'ticks');
        years.forEach(year => {
            const bucket = row.get(year);
            const btn = element('button',undefined,'bin');
            btn.dataset.year = year;
            btn.disabled = !bucket;
            btn.title = year + ': ' + directionText(bucket);
            btn.setAttribute('aria-label',person.name + ', ' + btn.title);
            btn.setAttribute('aria-pressed',String(selected?.i === i && selected.year === year));
            btn.onclick = () => openBucket(i,year,btn);
            for (const [cls,count] of [['out', bucket?.forward || 0], ['in', bucket?.reverse || 0]]) {
                const bar = element('i',undefined,cls); bar.style.height = (100*count/peak) + '%'; btn.append(bar);
            }
            bins.append(btn);
            ticks.append(element('span'));
        });
        const reading = element('div', undefined, 'year-reading');
        const directions = element('span', undefined, 'year-directions');
        const records = element('button', undefined, 'year-records');
        records.setAttribute('aria-controls', 'results');
        records.onclick = () => openBucket(i, comparisonYear, records);
        reading.append(directions, records);
        section.append(summary, reading, bins);
        if (i === people.length - 1) section.append(ticks);
        updateYearSummary(section, i, row);
        chart.append(section);
    });
    showRecords();
}
async function init() {
    const response = await fetch('data/hsa-letters.json');
    if (!response.ok) throw new Error();
    const { letters } = await response.json();
    rows = exchangesOf(letters);
    holding = [...new Set(rows.flatMap(row => [...row.values()].flatMap(bucket => bucket.rows)))];
    const dated = rows.flatMap(row => [...row.keys()].filter(Number.isInteger));
    const first = Math.min(...dated), last = Math.max(...dated);
    years = Array.from({length:last-first+1},(_,i) => first+i);
    peak = Math.max(1, ...rows.flatMap(row => years.flatMap(year => {
        const bucket = row.get(year);
        return bucket ? [bucket.forward, bucket.reverse] : [];
    })));
    const requested = Number(new URL(location.href).searchParams.get('year'));
    comparisonYear = years.includes(requested) ? requested : (years.includes(1913) ? 1913 : first);
    yearInput.min = first;
    yearInput.max = last;
    yearInput.value = comparisonYear;
    yearInput.disabled = false;
    yearInput.oninput = () => {
        const year = yearInput.valueAsNumber;
        if (!years.includes(year) || year === comparisonYear) return;
        selected = null;
        chart.querySelectorAll('[aria-pressed="true"]').forEach(el => el.setAttribute('aria-pressed','false'));
        setYear(year);
        showRecords();
    };
    yearInput.onblur = () => { yearInput.value = comparisonYear; };
    yearInput.onkeydown = event => {
        if (event.key === 'Enter') yearInput.blur();
    };
    document.querySelector('#scale').textContent = '0–' + peak + ' Briefe je Richtung und Jahr';
    for (const [select,values] of [[place, holding.map(letter => letter.place_sent?.name)], [topic, holding.flatMap(topics)]]) {
        for (const value of [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b,'de'))) select.add(new Option(value,value));
        select.onchange = () => {
            const active = [place.value,topic.value].filter(Boolean);
            document.querySelector('#filter-title').textContent = active.length ? 'Filter: ' + active.join(', ') : 'Filtern';
            rows = exchangesOf(holding.filter(matchesFilters));
            render();
        };
    }
    render();
}
init().catch(() => { results.textContent = 'Die Briefdaten konnten nicht geladen werden. Bitte laden Sie die Seite erneut.'; });
