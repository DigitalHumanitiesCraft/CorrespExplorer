// Proposed start page: find a person, then see that person's letters year by year with the places,
// subjects and single letters beside them. Without a person the most frequent correspondents stand as
// rows below all letters on one time axis, so a reader without a name has something to open. The letters are read only
// once a person is chosen; the search uses the small register of the archive.
import { createListbox } from '/js/combobox.js';
import { formatNumber as fmt, formatSingleDate, plural } from '/js/formatters.js';
import { axisYear, escapeHtml, foldText, isKnownPlace, letterRecipients, letterSenders, mentionKeyIn, personKey, placeKey, safeUrl, subjectsByKey } from '/js/utils.js';

const $ = id => document.getElementById(id);
const MAX_HITS = 7;
const RANKED = 6;
const PAGE = 200;
// The source does not tell a mention in the letter from one in the commentary of the edition
const NOTES = 'evtl. nur in Fußnoten';
const json = path => fetch(path).then(response => {
    if (!response.ok) throw new Error('Die Daten sind gerade nicht erreichbar.');
    return response.json();
});
const natural = name => name.split(/,\s+/, 2).reverse().join(' ');
const short = name => name.split(',')[0];
const START = { title: $('title').textContent, about: $('about').textContent };

const register = json('data/atlas/archive-persons.json').then(rows => rows.map(([name, key, letters, mentions]) =>
    ({ name, key, letters, mentions, fold: foldText(name) })));
let archive;
const letters = () => (archive ??= json('data/hsa-letters.json').then(data => ({ all: data.letters, keyOf: mentionKeyIn(data.letters) })));

/* Search */
const input = $('query');
const list = $('hits');
const box = createListbox(input, list);
let hits = [];
async function search() {
    const tokens = foldText(input.value).split(/\s+/).filter(Boolean);
    const rows = await register;
    const found = input.value.trim().length < 2 ? [] : rows.filter(row => tokens.every(token => row.fold.includes(token)))
        .sort((a, b) => b.letters - a.letters || b.mentions - a.mentions);
    hits = found.slice(0, MAX_HITS);
    box.setActive(-1);
    list.replaceChildren(...hits.map((hit, i) => {
        const item = document.createElement('li');
        item.id = 'hit-' + i;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', 'false');
        item.innerHTML = `<strong>${escapeHtml(natural(hit.name))}</strong><span>${hit.letters ? plural(hit.letters, 'Brief', 'Briefe') : 'nur erwähnt'}</span>`;
        item.addEventListener('click', () => go(hit.key));
        return item;
    }));
    list.hidden = !hits.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
    $('status').textContent = input.value.trim().length >= 2 && !hits.length ? 'Im Archiv ist niemand mit diesem Namen verzeichnet.' : '';
}
input.setAttribute('role', 'combobox');
input.setAttribute('aria-controls', 'hits');
input.setAttribute('aria-expanded', 'false');
input.addEventListener('input', search);
input.addEventListener('blur', () => box.close());
list.addEventListener('mousedown', event => event.preventDefault());
input.addEventListener('keydown', event => {
    if (event.key === 'Escape') box.close();
    if (['ArrowDown', 'ArrowUp'].includes(event.key) && hits.length && !list.hidden) {
        event.preventDefault();
        box.move(event.key, hits.length);
    }
});
$('search').addEventListener('submit', async event => {
    event.preventDefault();
    const chosen = box.active;
    if (chosen < 0) await search();
    if (hits.length) go(hits[Math.max(0, chosen)].key);
});

/* Address: one parameter names the person, so Back and a shared link work */
const address = key => 'vorschlag/' + (key ? '?person=' + encodeURIComponent(key) : '');
function go(key) {
    history.pushState(null, '', address(key));
    route();
}
addEventListener('popstate', route);

/* All letters per year, and below them the most frequent correspondents on the same axis and scale */
const TOTAL_HEIGHT = 130;
async function drawMost() {
    const { from, to, letters: total, years, persons } = await json('vorschlag/most-letters.json');
    const span = to - from + 1;
    const [peakYear, peak] = Object.entries(years).sort((a, b) => b[1] - a[1])[0];
    const unit = TOTAL_HEIGHT / peak;
    // A single letter keeps one pixel, otherwise its year would look empty
    const bars = counts => {
        const height = Math.ceil(Math.max(...Object.values(counts)) * unit);
        return `<svg viewBox="0 0 ${span * 10} ${height}" height="${height}" preserveAspectRatio="none" aria-hidden="true">${Object.entries(counts).map(([year, n]) => {
            const size = Math.max(1, n * unit);
            return `<rect x="${(year - from) * 10 + 1}" y="${height - size}" width="8" height="${size}"/>`;
        }).join('')}</svg>`;
    };
    const place = year => 100 * (year - from) / span + '%';
    $('most').innerHTML = `<a class="total" href="explore.html?json=data/hsa-letters.json&amp;view=overview" aria-label="Übersicht über alle ${fmt(total)} Briefe">
            <span>Briefe je Jahr, am meisten ${peakYear} (${fmt(peak)}). Darunter die fünf häufigsten Briefpartner.</span>${bars(years)}</a>
        <div class="most-ticks" aria-hidden="true">${[1880, 1900, 1920].map(year => `<span style="inset-inline-start:${place(year + 0.5)}">${year}</span>`).join('')}</div>`
        + persons.map(p => `<a class="most-row" href="${address(p.key)}" data-key="${escapeHtml(p.key)}" style="--start:${place(Math.min(...Object.keys(p.years)))}">
        <span class="most-name">${escapeHtml(natural(p.name))}, ${plural(p.letters, 'Brief', 'Briefe')}</span>${bars(p.years)}</a>`).join('');
    $('most').addEventListener('click', event => {
        const row = event.target.closest('[data-key]');
        if (!row || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        go(row.dataset.key);
    });
}

/* One person */
let view = null;

function collect({ all, keyOf }, key) {
    const own = [];
    const named = [];
    for (const letter of all) {
        const from = letterSenders(letter).some(p => personKey(p) === key);
        const to = !from && letterRecipients(letter).some(p => personKey(p) === key);
        if (from || to) own.push({ letter, side: from ? 'from' : 'to', year: axisYear(letter) });
        else if (letter.mentions?.persons?.some(p => keyOf(p) === key)) named.push({ letter, side: 'named', year: axisYear(letter) });
    }
    return { own, named };
}

async function showPerson(key) {
    const person = (await register).find(p => p.key === key);
    if (!person) {
        $('status').textContent = 'Im Archiv ist niemand mit dieser Kennung verzeichnet.';
        return;
    }
    const name = natural(person.name);
    $('title').textContent = name;
    document.title = name + ', CorrespExplorer';
    $('about').textContent = 'Briefe werden geladen …';
    const source = await letters();
    if (new URLSearchParams(location.search).get('person') !== key) return;
    const { own, named } = collect(source, key);
    const count = side => own.filter(entry => entry.side === side).length;
    const [from, to] = [count('from'), count('to')];
    const undated = own.filter(entry => entry.year === null).length;
    const side = (n, way, who, other) => (n ? `${plural(n, 'Brief', 'Briefe')} ${way} ${who}` : `keiner ${way} ${other} im Archiv`);
    const parts = [side(from, 'von', name, short(person.name)), side(to, 'an', name, short(person.name))];
    if (!from) parts.reverse();
    $('about').textContent = own.length
        ? parts.join(', ') + '.' + (undated ? ` Bei ${plural(undated, 'Brief', 'Briefen')} fehlt das Jahr.` : '')
        : `Keine Briefe von oder an ${name} im Archiv. ${plural(named.length, 'Brief nennt', 'Briefe nennen')} den Namen, ${NOTES}.`;
    view = { person, own, named, picks: {}, all: {}, shown: PAGE };
    $('person').hidden = false;
    $('compare').href = 'explore.html?json=data/hsa-letters.json&view=comparison&person=' + encodeURIComponent(key);
    $('compare').hidden = !own.length;
    draw();
}

const placeOf = ({ letter }) => (isKnownPlace(letter.place_sent) ? { key: placeKey(letter.place_sent), label: letter.place_sent.name } : null);
const pickTest = {
    year: (entry, pick) => entry.year === pick.value && (pick.named ? entry.side === 'named' : entry.side !== 'named'),
    place: (entry, pick) => entry.side !== 'named' && placeOf(entry)?.key === pick.value,
    topic: (entry, pick) => entry.side !== 'named' && subjectsByKey(entry.letter).has(pick.value)
};
const picked = (kind, value, named = false) => view.picks[kind]?.value === value && Boolean(view.picks[kind].named) === named;
// Year, place and subject hold together, one of each; the same choice again releases it
function choose(pick) {
    if (!pick) view.picks = {};
    else if (picked(pick.kind, pick.value, Boolean(pick.named))) delete view.picks[pick.kind];
    // Places and subjects belong to the own letters, so a year of the letters of others stands alone
    else if (pick.named) view.picks = { year: pick };
    else view.picks = { ...(view.picks.year?.named ? {} : view.picks), [pick.kind]: pick };
    view.shown = PAGE;
    draw();
}

// The letters under every choice but one kind, whose own marks then stay comparable
function lettersUnder(except) {
    const { own, named, picks } = view;
    const active = Object.values(picks).filter(pick => pick.kind !== except);
    if (!active.length) return own.length ? own : named;
    return [...own, ...named].filter(entry => active.every(pick => pickTest[pick.kind](entry, pick)));
}

function draw() {
    const { own } = view;
    const chosen = lettersUnder();
    const focused = document.activeElement?.dataset?.id;
    drawFigure(chosen);
    const topicsOf = entry => [...subjectsByKey(entry.letter)].map(([key, subject]) => ({ key, label: subject.label }));
    drawRanks($('places'), 'place', own, entry => [placeOf(entry)]);
    drawRanks($('topics'), 'topic', own, topicsOf);
    for (const id of ['places', 'topics']) $(id).parentElement.hidden = !$(id).childElementCount;
    drawLetters(chosen);
    if (focused) document.querySelector(`[data-id="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
}

function tallyBy(entries, valuesOf) {
    const counts = new Map();
    for (const entry of entries) {
        for (const value of valuesOf(entry)) {
            if (!value) continue;
            const known = counts.get(value.key) || { ...value, n: 0 };
            known.n++;
            counts.set(value.key, known);
        }
    }
    return counts;
}

// The order is that of all letters, so a row stays in place; pale is all, full the selection
function drawRanks(host, kind, own, valuesOf) {
    const rows = [...tallyBy(own, valuesOf).values()].sort((a, b) => b.n - a.n);
    const now = tallyBy(lettersUnder(kind), valuesOf);
    const open = view.all[kind];
    host.replaceChildren(...rows.slice(0, open ? rows.length : RANKED).map(({ key, label, n }) => {
        const part = now.get(key)?.n || 0;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'rank';
        button.dataset.id = kind + key;
        button.style.setProperty('--whole', 100 * n / rows[0].n + '%');
        button.style.setProperty('--share', 100 * part / rows[0].n + '%');
        button.setAttribute('aria-pressed', String(picked(kind, key)));
        button.innerHTML = `<span>${escapeHtml(label)}</span><span>${fmt(part)}</span>`;
        button.addEventListener('click', () => choose({ kind, value: key, label }));
        return button;
    }));
    if (rows.length <= RANKED) return;
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'all';
    more.dataset.id = 'all' + kind;
    more.textContent = open ? 'Weniger' : `Alle ${fmt(rows.length)}`;
    more.addEventListener('click', () => { view.all[kind] = !open; draw(); });
    host.append(more);
}

function drawFigure(chosen) {
    const host = $('figure');
    const { own, named, picks, person } = view;
    const pick = Object.keys(picks).length > 0;
    const scope = own.length ? own : named;
    const dated = scope.map(entry => entry.year).filter(year => year !== null);
    if (!dated.length) {
        host.textContent = 'Keiner dieser Briefe hat ein Jahr.';
        return;
    }
    // The years of the exchange itself; mentions outside them are counted in words, because one early
    // footnote would otherwise push the letters into a corner of the figure
    const first = Math.min(...dated);
    const last = Math.max(...dated);
    const years = last - first + 1;
    const width = host.clientWidth;
    const step = width / years;
    const tally = (entries, side) => {
        const result = new Map();
        for (const entry of entries) if (entry.side === side && entry.year !== null) result.set(entry.year, (result.get(entry.year) || 0) + 1);
        return result;
    };
    const rows = own.length ? [['from', -1], ['to', 1], ['named', -1]] : [['named', -1]];
    const all = Object.fromEntries(rows.map(([side]) => [side, tally(scope === own ? [...own, ...named] : named, side)]));
    const lit = Object.fromEntries(rows.map(([side]) => [side, tally(chosen, side)]));
    const max = side => Math.max(0, ...[...all[side]].filter(([year]) => year >= first && year <= last).map(([, n]) => n));
    const space = width < 600 ? 190 : 230;
    const unit = Math.min(12, space / Math.max(1, rows.reduce((sum, [side]) => sum + max(side), 0)));
    const barWidth = Math.min(48, step * 0.84);
    const x = year => (year - first) * step + (step - barWidth) / 2;
    const name = short(person.name);
    let y = 0;
    let out = '';
    const ticks = [];
    const every = [1, 2, 5, 10, 20].find(n => n * step >= 48) || 50;
    // Every year answers, also one without letters: a gap says so instead of staying silent
    const verb = { from: 'von', to: 'an', named: 'nennen' };
    const peak = side => [...all[side]].filter(([year]) => year >= first && year <= last).sort((a, b) => b[1] - a[1])[0]?.[0];
    const band = (side, base, dir) => Array.from({ length: years }, (_, i) => first + i).map(year => {
        const n = all[side].get(year) || 0;
        const on = pick ? lit[side].get(year) || 0 : side === 'named' && own.length ? n : lit[side].get(year) || 0;
        const bar = (amount, extra) => amount ? `<rect class="${side === 'named' ? 'named' : 'own'}${extra}" x="${x(year)}" y="${dir < 0 ? base - amount * unit : base}" width="${barWidth}" height="${amount * unit}"/>` : '';
        const chosenYear = picked('year', year, side === 'named');
        const text = n ? `${year}: ${plural(n, 'Brief', 'Briefe')} ${verb[side]} ${name}` : `${year}: kein Brief ${side === 'named' ? 'nennt' : verb[side]} ${name}, soweit das Archiv datiert ist`;
        const size = max(side) * unit;
        // One stop of the Tab key per row, the arrow keys walk its years
        const tab = year === (picks.year && Boolean(picks.year.named) === (side === 'named') ? picks.year.value : peak(side)) ? 0 : -1;
        return `<g role="button" tabindex="${tab}" data-id="${side}${year}" data-year="${year}" data-side="${side}" data-named="${side === 'named' ? 1 : ''}" aria-pressed="${chosenYear}" aria-label="${escapeHtml(text)}">
            <title>${escapeHtml(text)}</title><rect class="hit" x="${(year - first) * step + 1}" y="${dir < 0 ? base - size : base}" width="${Math.max(step - 2, 1)}" height="${size}"/>${on < n ? bar(n, ' faint') : ''}${bar(on, '')}${year === peak(side) || chosenYear ? `<text class="count" x="${(year - first + 0.5) * step}" y="${dir < 0 ? base - n * unit - 5 : base + n * unit + 14}" text-anchor="middle">${fmt(n)}</text>` : ''}</g>`;
    }).join('');
    const label = (text, at) => `<text class="label" x="0" y="${at}">${escapeHtml(text)}</text>`;
    const axisLine = at => `<line class="axis" x1="0" x2="${width}" y1="${at}" y2="${at}"/>`;
    if (own.length) {
        // Letters from the person stand on the line, letters to the person hang from it
        y += (max('from') ? 38 : 2) + max('from') * unit;
        const line = y;
        if (max('from')) out += label('Briefe von ' + name + ' je Jahr', 14);
        out += axisLine(line) + band('from', line, -1) + band('to', line, 1);
        y += max('to') * unit;
        if (max('to')) { y += 36; out += label('Briefe an ' + name + ' je Jahr', y - 2); }
        ticks.push(y += 20);
        y += 14;
    }
    if (all.named.size) {
        const outside = named.filter(entry => entry.year !== null && (entry.year < first || entry.year > last)).length;
        const inside = named.length - outside;
        const says = `${fmt(inside)} ${inside === 1 ? 'Brief anderer nennt' : 'Briefe anderer nennen'} ${width < 600 && name.length > 18 ? 'den Namen' : name}`;
        const lines = width < 600 ? [says, NOTES] : [`${says} in diesen Jahren, ${NOTES} der Edition`];
        y += (own.length ? 18 + 20 * lines.length : 20) + max('named') * unit;
        out += (own.length && inside ? lines.map((line, i) => label(line, y - max('named') * unit - 24 - 20 * (lines.length - 1 - i))).join('') : '') + axisLine(y) + band('named', y, -1);
        if (!own.length) ticks.push(y += 20);
    }
    const years_ = Array.from({ length: years }, (_, i) => first + i).filter(year => (year % every === 0 && (every === 1 || ((year - first + 0.5) * step >= 20 && (last - year + 0.5) * step >= 20))) || years < 4);
    out += ticks.map(at => years_.map(year => {
        const cx = (year - first + 0.5) * step;
        return `<text x="${cx}" y="${at - 4}" text-anchor="${cx < 18 ? 'start' : cx > width - 18 ? 'end' : 'middle'}">${year}</text>`;
    }).join('')).join('');
    host.innerHTML = `<svg width="${width}" height="${y + 4}" role="group" aria-label="Briefe je Jahr">${out}</svg>`;
}

const pickOf = element => ({ kind: 'year', value: Number(element.dataset.year), named: Boolean(element.dataset.named) });
$('figure').addEventListener('click', event => {
    const mark = event.target.closest('[data-year]');
    if (mark) choose(pickOf(mark));
});
$('figure').addEventListener('keydown', event => {
    const mark = event.target.closest('[data-year]');
    if (!mark) return;
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        choose(pickOf(mark));
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    $('figure').querySelector(`[data-id="${mark.dataset.side}${Number(mark.dataset.year) + step}"]`)?.focus();
});

function drawLetters(chosen) {
    const { picks, shown, own, person } = view;
    const sorted = [...chosen].sort((a, b) => (a.letter.date || '9999').localeCompare(b.letter.date || '9999'));
    const { year, place, topic } = picks;
    // The heading says which letters stand here, those of the exchange or those of others
    $('letters-title').textContent = (sorted.length ? plural(sorted.length, 'Brief', 'Briefe') : 'Kein Brief')
        + (year ? ` aus ${year.value}` : '') + (place ? ` von ${place.label}` : '') + (topic ? ` zu ${topic.label}` : '')
        + (year?.named || !own.length ? `, ${sorted.length === 1 ? 'nennt' : 'nennen'} ${short(person.name)}` : '');
    $('release').hidden = !Object.keys(picks).length;
    const names = people => people.map(p => natural(p.name || 'unbekannt')).join(', ') || 'unbekannt';
    const pair = letter => `${names(letterSenders(letter))} an ${names(letterRecipients(letter))}`;
    // The page already says who wrote to whom when all own letters agree in it; only letters of others then name both
    const same = new Set(own.map(({ letter }) => pair(letter))).size === 1 ? pair(own[0].letter) : null;
    $('letters').innerHTML = sorted.slice(0, shown).map(({ letter }) => {
        const place = isKnownPlace(letter.place_sent) ? letter.place_sent.name : 'ohne Ort';
        return `<li><a href="${escapeHtml(safeUrl(letter.url) || '#')}" target="_blank" rel="noopener" title="In der Edition lesen" aria-label="Brief in der Edition öffnen, neuer Tab: ${escapeHtml(names(letterSenders(letter)))}, ${escapeHtml(letter.date || 'ohne Datum')}">
            <span class="to">${escapeHtml(letter.date ? formatSingleDate(letter.date) : 'ohne Datum')}</span><span>${escapeHtml(pair(letter) === same ? place : `${pair(letter)}, ${place}`)}</span></a></li>`;
    }).join('') + (sorted.length > shown ? '<li><button class="more" type="button">Weitere zeigen</button></li>' : '');
    $('letters').querySelector('.more')?.addEventListener('click', () => { view.shown += PAGE; drawLetters(chosen); });
    if (shown === PAGE) $('letters').scrollTop = 0;
}
$('release').addEventListener('click', () => choose(null));
new ResizeObserver(() => { if (view && !$('person').hidden) draw(); }).observe($('figure'));

function route() {
    const key = new URLSearchParams(location.search).get('person');
    document.body.classList.toggle('has-person', Boolean(key));
    $('most').hidden = Boolean(key);
    $('person').hidden = true;
    $('compare').hidden = true;
    $('status').textContent = '';
    input.value = '';
    box.close();
    view = null;
    if (key) {
        scrollTo(0, 0);
        $('title').focus({ preventScroll: true });
        showPerson(key).catch(error => { $('about').textContent = ''; $('status').textContent = error.message; });
        return;
    }
    $('title').textContent = START.title;
    $('about').textContent = START.about;
    document.title = 'CorrespExplorer';
}
drawMost().catch(() => { $('most').hidden = true; });
route();
// A name sent before this script ran arrives in the address and is looked up now
const sent = new URLSearchParams(location.search).get('name');
if (sent) {
    input.value = sent;
    search().then(() => { if (hits.length) go(hits[0].key); });
}
