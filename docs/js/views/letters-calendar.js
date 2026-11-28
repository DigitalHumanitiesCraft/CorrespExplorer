import { axisYear, escapeHtml } from '../utils.js';

const months = Array.from({ length: 12 }, (_, month) =>
    new Intl.DateTimeFormat('de', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, month, 1)));
const fullDate = new Intl.DateTimeFormat('de', { dateStyle: 'long', timeZone: 'UTC' });

// A partial date can qualify a year without qualifying any particular day in it.
export function calendarBuckets(letters) {
    const years = new Map();
    const outside = [];
    for (const letter of letters) {
        const year = axisYear(letter);
        if (year === null) {
            outside.push(letter);
            continue;
        }
        if (!years.has(year)) years.set(year, { total: 0, days: new Map(), partial: [] });
        const group = years.get(year);
        group.total++;
        const { days, partial } = group;
        const stamp = letter.date;
        const parsed = letter.datePrecision === 'day' && /^\d{4}-\d{2}-\d{2}$/.test(stamp) && new Date(stamp + 'T00:00:00Z');
        if (!parsed || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== stamp || parsed.getUTCFullYear() !== year) {
            partial.push(letter);
            continue;
        }
        if (!days.has(stamp)) days.set(stamp, []);
        days.get(stamp).push(letter);
    }
    return { years, outside };
}

function monthRows(year, days, centreKey, directionOf) {
    const peak = Math.max(1, ...Array.from(days.values(), letters => letters.length));
    return months.map((month, index) => {
        const length = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
        const offset = (new Date(Date.UTC(year, index, 1)).getUTCDay() + 6) % 7;
        const cells = [];
        for (let day = 1; day <= length; day++) {
            const iso = [year, String(index + 1).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
            const n = days.get(iso)?.length || 0;
            const dayLabel = '<span class="lc-date">' + day + '</span>';
            if (!n) {
                cells.push('<span class="lc-blank" aria-hidden="true">' + dayLabel + '</span>');
                continue;
            }
            let label = fullDate.format(new Date(iso)) + ', ' + n + (n === 1 ? ' Brief' : ' Briefe');
            let bars = '';
            if (centreKey) {
                let sent = 0, received = 0;
                for (const letter of days.get(iso)) {
                    const direction = directionOf(letter, centreKey)?.dir;
                    if (direction === 'to') sent++;
                    if (direction === 'from') received++;
                }
                const other = n - sent - received;
                label += ', ' + received + ' eingehend, ' + sent + ' ausgehend' + (other ? ', ' + other + ' ohne Beteiligung' : '');
                bars = '<span class="lc-bars" aria-hidden="true" style="--received:' + (100 * received / peak) + '%;--sent:' + (100 * sent / peak) + '%"></span>';
            }
            cells.push('<button type="button" class="lc-day" data-calendar-key="' + iso + '" data-multiple="' + (n > 1) + '" aria-pressed="false" aria-label="' + label + '" title="' + label + '">' + dayLabel + '<span class="lc-count">' + n + '</span>' + bars + '</button>');
        }
        return '<div class="lc-month"><span class="lc-month-name">' + month + '</span><div class="lc-week" aria-hidden="true"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div><div class="lc-days" style="--offset:' + (offset + 1) + '">' + cells.join('') + '</div></div>';
    }).join('');
}

export function mountCalendar(anchor, { directionOf, renderEvidence, bindRows, clearEvidence, onDayChange }) {
    const host = document.createElement('details');
    host.className = 'letter-calendar';
    host.innerHTML = '<summary>Briefkalender</summary><div class="lc-body"></div>';
    anchor.before(host);
    const body = host.querySelector('.lc-body');
    let letters = [], centre = null, year = null, direction = '', lastTarget;
    let buckets, selectedKey, evidence, sourceButton;
    let sharedDay = null, dirty = true;
    function changeDay(day, navigate) {
        if (day === sharedDay) return;
        sharedDay = day;
        onDayChange?.(day, day ? direction : '', navigate);
    }
    function render(focusEvidence = false) {
        if (!host.open && !sharedDay) {
            dirty = true;
            return;
        }
        dirty = false;
        if (evidence) clearEvidence(evidence.querySelector('.lc-evidence-list'));
        const focused = document.activeElement?.dataset.calendarControl;
        const selected = centre && direction ? letters.filter(l => directionOf(l, centre.key)?.dir === direction) : letters;
        buckets = calendarBuckets(selected);
        const years = [...buckets.years.keys()].sort((a, b) => b - a);
        if (sharedDay) {
            const dayYear = Number(sharedDay.slice(0, 4));
            if (buckets.years.get(dayYear)?.days.has(sharedDay)) {
                year = dayYear;
                host.open = true;
            } else {
                changeDay(null, false);
                if (!host.open) {
                    dirty = true;
                    return;
                }
            }
        }
        if (!years.includes(year)) year = years[0] ?? null;
        const options = years.map(y => '<option' + (y === year ? ' selected' : '') + '>' + y + '</option>').join('');
        const named = centre && letters.some(l => directionOf(l, centre.key));
        const yearControl = years.length > 1 ? '<label>Jahr <select data-calendar-control="year">' + options + '</select></label>' : year ? '<strong>' + year + '</strong>' : '';
        const choices = named ? '<label>Bezug zu ' + escapeHtml(centre.name) + ' <select data-calendar-control="direction"><option value="">Alle Briefe</option><option value="from">Eingehend</option><option value="to">Ausgehend</option></select></label>' : '';
        const legend = named ? '<span class="lc-legend"><span class="lc-in">eingehend</span><span class="lc-out">ausgehend</span></span>' : '';
        const group = buckets.years.get(year);
        const summary = group ? `${group.total} ${group.total === 1 ? 'Brief' : 'Briefe'} im Jahr ${year}, ${group.total - group.partial.length} mit genauem Tag` : '';
        const loose = (key, n, label) => n ? '<button type="button" class="lc-loose" data-calendar-key="' + key + '" aria-pressed="false">' + label + ' (' + n + ')</button>' : '';
        const axis = '<div class="lc-axis" aria-hidden="true"><span>Tag im Monat</span><div>' + Array.from({length: 31}, (_, i) => '<span>' + (i + 1) + '</span>').join('') + '</div></div>';
        body.innerHTML = '<div class="lc-controls">' + yearControl + choices + '</div>' +
            (group ? '<div class="lc-unit">' + summary + ' ' + legend + '</div><div class="lc-plot" aria-label="Briefanzahl je Kalendertag">' + axis + monthRows(year, group.days, named ? centre.key : null, directionOf) + '</div>' : '') +
            '<div class="lc-partial">' + loose('partial', group?.partial.length, 'Ohne genauen Tag in ' + year) + loose('outside', buckets.outside.length, 'Ohne eindeutiges Jahr') + '</div>' +
            (!selected.length ? '<p>Keine Briefe in dieser Auswahl.</p>' : '') +
            '<section class="lc-evidence" hidden><h3 tabindex="-1"></h3><button type="button" class="lc-loose" data-calendar-back>Zurück zum Kalender</button><div class="lc-evidence-list" id="lc-evidence-list"></div></section>';
        selectedKey = null;
        evidence = body.querySelector('.lc-evidence');
        bindRows(evidence.querySelector('.lc-evidence-list'));
        const directionSelect = body.querySelector('[data-calendar-control="direction"]');
        if (directionSelect) directionSelect.value = direction;
        if (sharedDay) showEvidence(body.querySelector('[data-calendar-key="' + sharedDay + '"]'), focusEvidence);
        if (focused) body.querySelector('[data-calendar-control="' + focused + '"]')?.focus();
    }
    body.addEventListener('change', event => {
        if (event.target.dataset.calendarControl === 'year') year = Number(event.target.value);
        else if (event.target.dataset.calendarControl === 'direction') direction = event.target.value;
        changeDay(null, true);
        render();
    });
    body.addEventListener('click', event => {
        if (event.target.closest('[data-calendar-back]')) {
            if (sourceButton) {
                sourceButton.setAttribute('aria-pressed', 'false');
                evidence.hidden = true;
                selectedKey = null;
                changeDay(null, true);
                sourceButton.focus();
            }
            return;
        }
        const button = event.target.closest('[data-calendar-key]');
        if (!button) return;
        const key = button.dataset.calendarKey;
        body.querySelector('[data-calendar-key][aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        if (key === selectedKey) {
            selectedKey = null;
            evidence.hidden = true;
            changeDay(null, true);
            return;
        }
        changeDay(button.classList.contains('lc-day') ? key : null, true);
        showEvidence(button, true);
    });
    function showEvidence(button, focus) {
        const key = button.dataset.calendarKey;
        selectedKey = key;
        sourceButton = button;
        button.setAttribute('aria-pressed', 'true');
        const group = buckets.years.get(year);
        const hits = key === 'outside' ? buckets.outside : key === 'partial' ? group.partial : group.days.get(key);
        const title = evidence.querySelector('h3');
        title.textContent = button.getAttribute('aria-label') || button.textContent;
        evidence.hidden = false;
        renderEvidence(evidence.querySelector('.lc-evidence-list'), hits, centre);
        if (focus) title.focus();
    }
    host.addEventListener('toggle', () => {
        if (host.open && dirty) render();
        if (!host.open) {
            dirty = true;
            changeDay(null, true);
        }
    });
    return (current, person, targetYear, day = null, dayDirection = '', focus = false) => {
        letters = current;
        if (person?.key !== centre?.key) direction = '';
        centre = person;
        host.hidden = !letters.length;
        if (lastTarget !== targetYear && targetYear != null) {
            year = targetYear;
            direction = '';
            host.open = true;
        }
        lastTarget = targetYear;
        sharedDay = day;
        if (day) {
            direction = centre ? dayDirection : '';
            if (direction !== dayDirection) onDayChange?.(day, direction, false);
        }
        render(focus);
    };
}
