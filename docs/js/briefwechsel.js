import { axisYear, letterRecipients } from './utils.js';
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
let rows, years, peak;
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
function viaf(person, id) { return person?.authority === 'viaf' && person.id === id; }

function directions(letter, partner) {
    const senders = letter.senders || [letter.sender];
    const recipients = letterRecipients(letter);
    if (senders.some(p => viaf(p, hub)) && recipients.some(p => viaf(p, partner))) return 'out';
    if (senders.some(p => viaf(p, partner)) && recipients.some(p => viaf(p, hub))) return 'in';
    return null;
}
function topics(letter) { return (letter.mentions?.subjects || []).map(s => s.label).filter(Boolean); }
function filtered(row) {
    return row.filter(({letter}) => (!place.value || letter.place_sent?.name === place.value) &&
        (!topic.value || topics(letter).includes(topic.value)));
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
    const records = filtered(rows[i]).filter(v => v.year === year);
    const heading = element('h2', people[i].name + ', ' + (year ?? 'Ohne eindeutiges Jahr') + ' (' + records.length + ')');
    heading.tabIndex = -1;
    const back = element('button','Zurück zum gewählten Jahr','back-to-plot');
    back.onclick = () => {
        if (returnControl?.isConnected) returnControl.focus();
        else yearInput.focus();
    };
    if (year === null) back.textContent = 'Zurück zur Auswahl';
    results.append(heading,back);
    for (const {letter} of records.sort((a,b) => (a.letter.date || '').localeCompare(b.letter.date || ''))) {
        const item = element('div',undefined,'record');
        item.dataset.letter = letter.id;
        const details = element('details');
        item.append(details);
        const summary = element('summary');
        const date = element('span');
        date.innerHTML = formatDateWithPrecision(letter);
        const from = (letter.senders || [letter.sender]).map(p => p?.name).filter(Boolean).join(', ');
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
    const bucket = row.filter(record => record.year === comparisonYear);
    const out = bucket.filter(record => record.direction === 'out').length;
    const button = section.querySelector('.year-records');
    button.textContent = bucket.length + (bucket.length === 1 ? ' Brief öffnen' : ' Briefe öffnen');
    button.setAttribute('aria-label', people[i].name + ', ' + comparisonYear + ' – ' + button.textContent);
    button.disabled = bucket.length === 0;
    section.querySelector('.year-directions').textContent =
        out + ' von Schuchardt, ' + (bucket.length - out) + ' an Schuchardt';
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
        updateYearSummary(section, i, filtered(rows[i]));
    }
}

function render() {
    chart.replaceChildren();
    people.forEach((person,i) => {
        const row = filtered(rows[i]);
        const section = element('section',undefined,'plot');
        section.style.setProperty('--years',years.length);
        const summary = element('div',undefined,'summary');
        summary.append(element('h2',person.name),element('span',row.length + ' Briefe insgesamt'));
        const undated = row.filter(v => v.year === null).length;
        if (undated) {
            const btn = element('button',undated + ' ohne Jahr auf der Achse','undated');
            btn.onclick = () => openBucket(i,null,btn);
            btn.setAttribute('aria-pressed',String(selected?.i === i && selected.year === null));
            summary.append(btn);
        }
        const bins = element('div',undefined,'years'), ticks = element('div',undefined,'ticks');
        years.forEach(year => {
            const bucket = row.filter(v => v.year === year);
            const out = bucket.filter(v => v.direction === 'out').length;
            const incoming = bucket.length - out;
            const btn = element('button',undefined,'bin');
            btn.dataset.year = year;
            btn.disabled = bucket.length === 0;
            btn.title = year + ': ' + out + ' von Schuchardt, ' + incoming + ' an Schuchardt';
            btn.setAttribute('aria-label',person.name + ', ' + btn.title);
            btn.setAttribute('aria-pressed',String(selected?.i === i && selected.year === year));
            btn.onclick = () => openBucket(i,year,btn);
            for (const [cls,count] of [['out',out],['in',incoming]]) {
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
    const {letters} = await response.json();
    rows = people.map(p => letters.flatMap(letter => {
        const direction = directions(letter,p.id);
        return direction ? [{letter,direction,year:axisYear(letter)}] : [];
    }));
    const dated = rows.flat().map(v => v.year).filter(Number.isInteger);
    const first = Math.min(...dated), last = Math.max(...dated);
    years = Array.from({length:last-first+1},(_,i) => first+i);
    peak = Math.max(1,...rows.flatMap(row => years.flatMap(year => ['in','out'].map(d => row.filter(v => v.year === year && v.direction === d).length))));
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
    for (const [select,values] of [[place,rows.flat().map(v => v.letter.place_sent?.name)], [topic,rows.flat().flatMap(v => topics(v.letter))]]) {
        for (const value of [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b,'de'))) select.add(new Option(value,value));
        select.onchange = () => {
            const active = [place.value,topic.value].filter(Boolean);
            document.querySelector('#filter-title').textContent = active.length ? 'Filter: ' + active.join(', ') : 'Filtern';
            render();
        };
    }
    render();
}
init().catch(() => { results.textContent = 'Die Briefdaten konnten nicht geladen werden. Bitte laden Sie die Seite erneut.'; });
