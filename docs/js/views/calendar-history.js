// Time alternatives share the letter register's date semantics and the time axis's exchange index.
import { axisYear, escapeHtml, letterRecipients, letterSenders } from '../utils.js';
import { formatDateWithPrecision, formatNumber, formatPersonName, formatPlaceName, plural } from '../formatters.js';
import { languageLabel } from '../constants.js';
import { calendarBuckets } from './letters-calendar.js';
import { sortLetters } from './letters-view.js';
import { contextText, correspondenceContext, lifeDatesOf, openEnrichmentModal, personAge } from './chronik-view.js';
import { renderDataTable } from './view-support.js';
import { findEgo } from '../network-model.js';
import { letterSide } from './timeline-view.js';

const count = n => plural(n, 'Brief', 'Briefe');
const dateLabel = new Intl.DateTimeFormat('de', { dateStyle: 'full', timeZone: 'UTC' });
const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
// Until 1700 a source may count by the Julian or the Gregorian calendar and seldom says which, so
// an older day gets no weekday
const WEEKDAYS_FROM = 1700;
const longDate = new Intl.DateTimeFormat('de', { dateStyle: 'long', timeZone: 'UTC' });
export const dayLabel = date => (date.getUTCFullYear() < WEEKDAYS_FROM ? longDate : dateLabel).format(date);
const weekday = date => (date.getUTCDay() + 6) % 7;
const DAY_MS = 86400000;

/** Monday of the week that holds an ISO day, as ISO day */
export function mondayOf(iso) {
    const date = new Date(iso);
    return new Date(date.getTime() - weekday(date) * DAY_MS).toISOString().slice(0, 10);
}

const shortDay = new Intl.DateTimeFormat('de', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const longDay = new Intl.DateTimeFormat('de', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekLabel = monday => `Woche vom ${shortDay.format(new Date(monday))} bis ${longDay.format(new Date(monday).getTime() + 6 * DAY_MS)}`;

const centres = new WeakMap();
function centreOf(letters) {
    if (!centres.has(letters)) centres.set(letters, findEgo(letters));
    return centres.get(letters);
}

function names(people, letter) {
    return people.map(person => {
        const name = formatPersonName(person.name, person.precision);
        const life = lifeDatesOf(person);
        if (!life) return name;
        const age = axisYear(letter) === null ? null : personAge(person, letter);
        return name + ' <small>' + escapeHtml(life) + (age === null ? '' : ', ca. ' + age + ' Jahre') + '</small>';
    }).join(', ') || 'Unbekannt';
}

function entry(letter, index, layout) {
    const senders = letterSenders(letter);
    const recipients = letterRecipients(letter);
    const place = letter.place_sent;
    const where = formatPlaceName(place?.name, place?.precision, place?.inferred);
    const when = formatDateWithPrecision(letter);
    const context = senders.length === 1 && recipients.length === 1 && layout !== 'compact'
        ? contextText(correspondenceContext(letter)) : '';
    const from = names(senders, letter);
    const to = names(recipients, letter);
    const parties = layout === 'timeline'
        ? `<span class="ch-from">Von ${from}</span><span class="ch-to">an ${to}</span>`
        : `<span class="ch-parties">${from} an ${to}</span>`;
    return `<button type="button" class="ch-entry" data-record="${index}" aria-haspopup="dialog">
        <span class="ch-date">${when}${where ? ', ' + where : ''}${letter.language?.code ? ', ' + escapeHtml(languageLabel(letter.language.code)) : ''}</span>
        ${parties}
        ${context ? '<span class="ch-context">' + escapeHtml(context) + '</span>' : ''}
    </button>`;
}

function letterList(container, letters, showLetterDetail, layout) {
    // A multi-year range has no unique year, even when its first bound is sortable.
    const dated = [];
    const outside = [];
    for (const letter of sortLetters(letters, 'date-asc')) {
        const year = axisYear(letter);
        if (year === null) outside.push(letter);
        else dated.push(letter);
    }
    const sorted = dated.concat(outside);
    const list = document.createElement('div');
    list.className = 'ch-list';
    list.dataset.layout = layout;
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'ch-action';
    let index = 0;
    let lastYear;
    function append() {
        const start = index;
        const end = Math.min(start + 50, sorted.length);
        const rows = [];
        for (; index < end; index++) {
            const letter = sorted[index];
            const year = axisYear(letter);
            if (layout && year !== lastYear) {
                rows.push(`<div class="ch-year">${year ?? 'Ohne eindeutiges Jahr'}</div>`);
                lastYear = year;
            }
            rows.push(entry(letter, index, layout || 'compact'));
        }
        list.insertAdjacentHTML('beforeend', rows.join(''));
        more.hidden = index >= sorted.length;
        more.textContent = 'Weitere Briefe (' + formatNumber(sorted.length - index) + ')';
        if (start) list.querySelector('[data-record="' + start + '"]').focus();
    }
    list.onclick = event => {
        const button = event.target.closest('[data-record]');
        if (button) showLetterDetail(sorted[button.dataset.record]);
    };
    more.onclick = append;
    container.replaceChildren(list, more);
    append();
}

function chronicle({ host, letters, params, onChange, showLetterDetail, publicSource }, events) {
    const modes = new Map([['cards', 'Karten'], ['compact', 'Kompakt'], ['timeline', 'Zweispaltig']]);
    let layout = modes.has(params.get('layout')) ? params.get('layout') : 'cards';
    host.innerHTML = `<div class="ch-toolbar">
        <h2 class="visually-hidden">Chronik</h2>
        <div class="ch-controls" role="group" aria-label="Darstellung der Chronik">
        ${[...modes].map(([key, label]) => publicSource
            ? `<a data-layout="${key}">${label}</a>`
            : `<button type="button" data-layout="${key}">${label}</button>`).join('')}
        </div>
        <button type="button" class="ch-action" data-enrich>Lebensdaten aus Wikidata</button>
    </div><div class="ch-records"></div>`;
    const links = host.querySelectorAll('.ch-controls [data-layout]');
    const render = () => {
        links.forEach(link => {
            if (!publicSource) {
                link.setAttribute('aria-pressed', String(link.dataset.layout === layout));
                return;
            }
            const url = new URL(location.href);
            url.searchParams.set('layout', link.dataset.layout);
            link.href = url.href;
            if (link.dataset.layout === layout) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        letterList(host.querySelector('.ch-records'), letters, showLetterDetail, layout);
    };
    links.forEach(link => {
        link.onclick = event => {
            if (publicSource && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button)) return;
            event.preventDefault();
            if (layout === link.dataset.layout) return;
            layout = link.dataset.layout;
            onChange({ layout });
            render();
        };
    });
    host.querySelector('[data-enrich]').onclick = openEnrichmentModal;
    host.addEventListener('lifedates', render, events);
    render();
}

// Each quarter starts at its real weekday. UTC arithmetic avoids local-midnight shifts.
function quarter(year, first, days, whole, weeks) {
    const start = new Date(Date.UTC(year, first, 1));
    const offset = weekday(start);
    const parts = (year < WEEKDAYS_FROM ? [] : [0, 6]).map(i => `<text x="0" y="${38 + i * 21}">${weekdays[i].slice(0, 2)}</text>`);
    parts.push('<text x="0" y="187" class="ch-week-name"><title>Briefe je Woche</title>Wo</text>');
    for (let date = start, i = offset; date.getUTCMonth() < first + 3 && date.getUTCFullYear() === year; i++) {
        const x = 26 + Math.floor(i / 7) * 21;
        const y = 24 + i % 7 * 21;
        const key = date.toISOString().slice(0, 10);
        if (date.getUTCDate() === 1) parts.push(`<text x="${x}" y="15">${months[date.getUTCMonth()]}</text>`);
        const n = days.get(key)?.length || 0;
        const level = Math.min(4, n);
        const label = dayLabel(date) + ', ' + count(n);
        const action = n ? `role="button" tabindex="-1" data-date="${key}" data-count="${n}" aria-label="${label}"` : 'aria-hidden="true"';
        const background = whole?.has(key) && !n ? 'excluded' : level;
        parts.push(`<rect x="${x}" y="${y}" width="19" height="19" class="ch-level-${background}" ${action}><title>${label}</title></rect>`);
        parts.push(`<text x="${x + 9.5}" y="${y + 13}" class="ch-day${level > 2 ? ' ch-day--dark' : ''}" aria-hidden="true">${date.getUTCDate()}</text>`);
        // The week under its column; by keyboard a day leads to its week (choose)
        if (i % 7 === 0 || date.getUTCDate() === 1 && date.getUTCMonth() === first) {
            const monday = mondayOf(key);
            const total = weeks.get(monday)?.length || 0;
            if (total) parts.push(`<g class="ch-week" data-hit="week-${monday}" aria-hidden="true"><title>${weekLabel(monday)}, ${count(total)}</title><rect x="${x}" y="174" width="19" height="18"/><text x="${x + 9.5}" y="187">${total}</text></g>`);
        }
        date.setUTCDate(date.getUTCDate() + 1);
    }
    return `<svg viewBox="0 0 322 194" role="group" aria-label="${months[first]} bis ${months[first + 2]} ${year}">${parts.join('')}</svg>`;
}

function calendar({host, letters, allLetters, params, onChange, showLetterDetail}, events) {
    const {years, outside} = calendarBuckets(letters);
    const whole = letters.length === allLetters.length ? years : calendarBuckets(allLetters).years;
    const ordered = [...years.keys()].sort((a, b) => a - b);
    const days = new Map();
    const monthly = [];
    let busiest;
    let peak;
    let busiestMonth;
    const weeks = new Map();
    const yearPeaks = new Map();
    const centre = centreOf(allLetters);
    const centreName = centre?.name.split(',')[0];
    for (const year of ordered) {
        const group = years.get(year);
        if (!busiest || group.total > years.get(busiest).total) busiest = year;
        const sums = months.map(() => 0);
        const inclusive = months.map(() => 0);
        for (const [iso, hits] of [...group.days].sort(([a],[b]) => a.localeCompare(b))) {
            days.set(iso, hits);
            const monday = mondayOf(iso);
            if (!weeks.has(monday)) weeks.set(monday, []);
            weeks.get(monday).push(...hits);
            if (!yearPeaks.has(year) || hits.length > days.get(yearPeaks.get(year)).length) yearPeaks.set(year, iso);
            if (!peak || hits.length > days.get(peak).length) peak = iso;
            sums[Number(iso.slice(5, 7)) - 1] += hits.length;
        }
        for (const letter of group.partial) {
            if (letter.datePrecision === 'month' && /^\d{4}-(0[1-9]|1[0-2])$/.test(letter.date)) {
                inclusive[Number(letter.date.slice(5)) - 1]++;
            }
        }
        sums.forEach((value, i) => {
            const n = value + inclusive[i];
            if (n && (!busiestMonth || n > busiestMonth.n)) busiestMonth = {label: months[i] + ' ' + year, n};
        });
        monthly.push([String(year), ...sums, group.total - group.partial.length]);
    }
    const requested = params.get('calendarYear') || params.get('calendarDay')?.slice(0, 4);
    let year = requested === 'all' && ordered.length > 1 ? 'all' : years.has(Number(requested)) ? Number(requested)
        : peak ? Number(peak.slice(0, 4)) : busiest;
    const buttonFor = (key, label) => `<button type="button" class="ch-action" data-hit="${key}">${label}</button>`;
    host.innerHTML = `<div class="ch-toolbar"><h2 class="visually-hidden">Briefkalender</h2>
        ${ordered.length ? `<div class="ch-controls">
            <button type="button" data-step="-1" aria-label="Vorheriges Jahr">←</button>
            <select id="activity-year-select" aria-label="Kalenderjahr">${ordered.map(y => `<option value="${y}">${y}</option>`).join('')}
                ${ordered.length > 1 ? '<option value="all">Alle Jahre</option>' : ''}</select>
            <button type="button" data-step="1" aria-label="Nächstes Jahr">→</button>
        </div>` : ''}
        ${peak ? '<span class="ch-peak"></span>' : 'Kein genauer Tag belegt'}
        ${peak ? `<span class="ch-scale">Briefe je Tag ${['0','1','2','3','4+'].map((n,i) => `<i class="ch-level-${i}"></i>${n}`).join(' ')}</span><span class="ch-scale">Unterste Zeile (Wo): Briefe der ganzen Woche, ein Klick öffnet sie</span>` : ''}
    </div>
    <div class="ch-calendar"></div>
    <div class="ch-info"></div>
    <section class="ch-results" hidden></section>
    <div id="activity-table"></div>`;
    const calendar = host.querySelector('.ch-calendar');
    const select = host.querySelector('select');
    const results = host.querySelector('.ch-results');
    const details = host.querySelector('.ch-info');
    let groups;
    let active;
    let origin;
    const change = (newYear, key = '') => {
        year = newYear;
        onChange({calendarYear: String(year ?? ''), calendarDay: key});
    };
    function choose(key, focus) {
        const entry = groups.get(key);
        if (!entry || !entry.letters.length) return;
        active = key;
        host.querySelectorAll('[data-hit], [data-date]').forEach(node => {
            node.setAttribute('aria-pressed', String((node.dataset.hit || node.dataset.date) === key));
        });
        results.hidden = false;
        // The direction is a reading of this list, not a filter of the other views
        const sides = centre ? [['out', 'von ' + centreName], ['in', 'an ' + centreName]]
            .map(([side, label]) => ({ side, label, letters: entry.letters.filter(letter => letterSide(letter, centre.id) === side) }))
            .filter(part => part.letters.length && part.letters.length < entry.letters.length) : [];
        const monday = /^\d{4}-\d{2}-\d{2}$/.test(key) ? mondayOf(key) : null;
        const week = monday && weeks.get(monday)?.length > entry.letters.length ? weeks.get(monday).length : 0;
        results.innerHTML = `<div class="ch-toolbar"><h3 tabindex="-1">${entry.label}, ${count(entry.letters.length)}</h3>
            ${week ? buttonFor('week-' + monday, 'Ganze Woche (' + week + ')') : ''}
            ${sides.length ? `<div class="ch-controls" role="group" aria-label="Richtung">
                <button type="button" data-side="" aria-pressed="true">Alle</button>${sides.map(part =>
                    `<button type="button" data-side="${part.side}" aria-pressed="false">${escapeHtml(part.label)} (${part.letters.length})</button>`).join('')}</div>` : ''}
            <button type="button" class="ch-action" data-close>Zum Kalender</button></div><div class="ch-records"></div>`;
        const records = results.querySelector('.ch-records');
        letterList(records, entry.letters, showLetterDetail);
        results.querySelectorAll('[data-side]').forEach(button => {
            button.onclick = () => {
                results.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
                letterList(records, sides.find(part => part.side === button.dataset.side)?.letters || entry.letters, showLetterDetail);
            };
        });
        if (focus) {
            const heading = results.querySelector('h3');
            heading.focus({preventScroll: true});
            heading.scrollIntoView({block: 'start'});
        }
    }
    function render() {
        active = null;
        groups = new Map();
        results.hidden = true;
        results.replaceChildren();
        const displayed = year === 'all' ? ordered : year ? [year] : [];
        const byDay = weekdays.map(() => []);
        const partial = [];
        let precise = 0;
        let early = 0;
        for (const y of displayed) {
            partial.push(...years.get(y).partial);
            for (const [iso, hits] of years.get(y).days) {
                const date = new Date(iso);
                groups.set(iso, {label: dayLabel(date), letters: hits});
                precise += hits.length;
                if (y < WEEKDAYS_FROM) early += hits.length;
                else for (const letter of hits) byDay[weekday(date)].push(letter);
            }
        }
        for (const [monday, hits] of weeks) groups.set('week-' + monday, { label: weekLabel(monday), letters: hits });
        const shownPeak = year === 'all' ? peak : yearPeaks.get(year);
        const peakHost = host.querySelector('.ch-peak');
        if (peakHost) peakHost.innerHTML = shownPeak
            ? buttonFor(shownPeak, 'Meiste Briefe am ' + dayLabel(new Date(shownPeak)) + ' (' + days.get(shownPeak).length + ')') : '';
        if (select) select.value = String(year);
        host.querySelectorAll('[data-step]').forEach(btn => {
            const i = ordered.indexOf(year);
            btn.disabled = i === -1 || !ordered[i + Number(btn.dataset.step)];
        });
        const panels = displayed.filter(y => years.get(y).days.size);
        let written = 0;
        calendar.replaceChildren();
        const next = document.createElement('button');
        next.className = 'ch-action';
        next.type = 'button';
        calendar.append(next);
        function appendYears() {
            const block = panels.slice(written, written + 4);
            for (const y of block) {
                const title = year === 'all' ? `<div class="ch-year">${y}</div>` : '';
                const charts = [0,3,6,9].map(m => quarter(y, m, years.get(y).days, whole.get(y)?.days, weeks));
                next.insertAdjacentHTML('beforebegin', title + '<div class="ch-grids">' + charts.join('') + '</div>');
            }
            const first = calendar.querySelector('[data-date^="' + block[0] + '-"]');
            if (first && !written) first.tabIndex = 0;
            if (first && written) move(first);
            written += block.length;
            next.hidden = written >= panels.length;
            next.textContent = 'Weitere Jahre (' + (panels.length - written) + ')';
        }
        next.onclick = appendYears;
        appendYears();
        const maximum = Math.max(...byDay.map(bucket => bucket.length));
        const distribution = byDay.map((hits, i) => {
            const key = 'weekday-' + i;
            groups.set(key, { label: weekdays[i], letters: hits });
            return `<button type="button" data-hit="${key}" ${hits.length ? '' : 'disabled'} aria-label="${weekdays[i]}, ${count(hits.length)}">
                ${weekdays[i].slice(0,2)} <span>${formatNumber(hits.length)}</span>
                <span aria-hidden="true" class="ch-line" style="--ch-fraction:${hits.length / (maximum || 1)}"></span>
            </button>`;
        });
        groups.set('partial', {label: 'Ohne genauen Tag' + (year !== 'all' && year ? ' in ' + year : ''), letters: partial});
        groups.set('outside', {label: 'Ohne eindeutiges Jahr in der Auswahl', letters: outside});
        const loose = ['partial','outside'].filter(key => groups.get(key).letters.length)
            .map(key => buttonFor(key, groups.get(key).label + ' (' + formatNumber(groups.get(key).letters.length) + ')'));
        const peaks = busiest && years.size > 1 ? 'Höchste Briefzahl aller Jahre: ' + busiest + ' (' + formatNumber(years.get(busiest).total) + ')' +
            (busiestMonth ? ', aller Monate: ' + busiestMonth.label + ' (' + formatNumber(busiestMonth.n) + ')' : '') : '';
        details.innerHTML = `${precise ? `<div class="ch-legend">${count(precise)} mit genauem Tag
            ${whole !== years ? '<span><i class="ch-level-excluded"></i>außerhalb der Auswahl</span>' : ''}</div>
            ${maximum ? `<div class="ch-weekdays" role="group" aria-label="Briefe nach Wochentag">${distribution.join('')}</div>` : ''}
            ${early ? `<p>${count(early)} vor 1700 ohne Wochentag, weil die Quellen julianisch oder gregorianisch datieren.</p>` : ''}` : ''}
            <div class="ch-links">${loose.join('')}</div>
            ${peaks ? '<p>' + peaks + '</p>' : ''}`;
        host.querySelectorAll('[data-hit], [data-date]').forEach(node => node.setAttribute('aria-pressed','false'));
    }
    function move(node) {
        calendar.querySelector('[data-date][tabindex="0"]')?.setAttribute('tabindex','-1');
        node.setAttribute('tabindex','0');
        node.focus();
    }
    function close() {
        active = null;
        change(year);
        results.hidden = true;
        host.querySelectorAll('[aria-pressed="true"]').forEach(node => node.setAttribute('aria-pressed','false'));
        if (origin && host.contains(origin)) origin.focus();
        else (select || host.querySelector('[data-hit]'))?.focus();
    }
    host.addEventListener('click', event => {
        const button = event.target.closest('[data-hit], [data-date], [data-step], [data-close]');
        if (!button) return;
        if (button.hasAttribute('data-close')) return close();
        if (button.dataset.step) {
            change(ordered[ordered.indexOf(year) + Number(button.dataset.step)]);
            render();
            if (button.disabled) select.focus();
            return;
        }
        const key = button.dataset.hit || button.dataset.date;
        if (active === key) return close();
        origin = button;
        change(year, key);
        choose(key, true);
    }, events);
    host.addEventListener('keydown', event => {
        if (event.key === 'Escape' && active) return close();
        const node = event.target.closest('[data-date]');
        if (!node) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            node.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            return;
        }
        if (!['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const cells = [...calendar.querySelectorAll('[data-date]')];
        const index = cells.indexOf(node);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? cells.length - 1
            : index + (['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 1);
        if (cells[next]) move(cells[next]);
    }, events);
    if (select) select.onchange = () => {
        change(select.value === 'all' ? 'all' : Number(select.value));
        render();
    };
    render();
    choose(params.get('calendarDay'), Boolean(params.get('calendarDay')));
    renderDataTable(host.querySelector('#activity-table'), {
        caption: 'Briefe mit genauem Tag nach Monat in der gesamten Auswahl',
        columns: ['Jahr', ...months, 'Summe'], rows: monthly, limit: monthly.length,
        label: 'Monate als Tabelle'
    });
}

const handlers = new WeakMap();

export function renderHistory(options) {
    const {host, mode, letters} = options;
    handlers.get(host)?.abort();
    const controller = new AbortController();
    handlers.set(host, controller);
    const events = {signal: controller.signal};
    if (!letters.length) {
        host.textContent = 'Keine Briefe in dieser Auswahl.';
        return;
    }
    if (mode === 'chronik') chronicle(options, events);
    else calendar(options, events);
}
