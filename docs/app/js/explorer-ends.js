// The two ends of the chosen years: a handle at each end of the axis to drag or move with the arrow keys, and
// its year below it to type.
import { make } from './dom.js';
import { t } from './language.js';
import { inYears, without } from './explorer-state.js';

const FIELD = 42;
const STEPS = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };

export function createEnds(page, { figure, foot }) {
    const { m, $ } = page, [first, last] = m.span ?? [0, 0];
    const clamp = (year, from, to) => Math.max(from, Math.min(to, year));
    let drag = null;

    /** The years at both ends: the chosen ones, or those of the axis that have letters. */
    const free = () => { const [d0, d1] = page.whole; return [Math.max(d0, first), Math.min(d1 - 1, last)]; };
    const now = () => { const { start, end } = page.state; return start ? [Number(start.slice(0, 4)), Number(end.slice(0, 4))] : free(); };
    /** Both ends where the axis ends mean all years. */
    const patchOf = ([from, to]) => { const [a, b] = free(); return from <= a && to >= b ? without('time') : inYears(from, to); };
    /** The end that moves stops at the other one. */
    const moved = (side, year) => { const years = now(); years[side] = side ? clamp(year, years[0], last) : clamp(year, first, years[1]); return years; };
    const set = years => page.go({ ...page.state, ...patchOf(years), letter: null, list: false }, { replace: page.state.start !== null });

    const ends = [0, 1].map(side => {
        const grip = make('div', { class: 'grip', role: 'slider', tabIndex: 0 });
        const field = make('input', { class: 'year', type: 'text', inputMode: 'numeric', maxLength: 4, autocomplete: 'off' });
        const yearAt = event => { const { geo } = figure(); return Math.round(geo.d0 + (event.clientX - $('years').getBoundingClientRect().left - geo.x0) / geo.w) - side; };
        grip.addEventListener('pointerdown', event => {
            grip.setPointerCapture(event.pointerId);
            // The axis stands still under the hand, also where it was stretched to reach chosen years
            page.held = page.wanted;
            drag = { before: page.state, years: null };
        });
        grip.addEventListener('pointermove', event => {
            if (!drag) return;
            const years = moved(side, yearAt(event));
            if (String(years) === String(now())) return;
            drag.years = years;
            page.preview({ ...page.state, ...patchOf(years), letter: null, list: false });
        });
        const drop = keep => () => {
            if (!drag) return;
            const { before, years } = drag;
            drag = page.held = null;
            // The whole drag is one step in the history
            page.state = before;
            if (keep && years) page.go({ ...before, ...patchOf(years), letter: null, list: false });
            else if (years) page.preview(before);
        };
        grip.addEventListener('pointerup', drop(true));
        grip.addEventListener('pointercancel', drop(false));
        grip.addEventListener('keydown', event => {
            const year = event.key === 'Home' ? first : event.key === 'End' ? last : STEPS[event.key] && now()[side] + STEPS[event.key];
            if (year === undefined) return;
            event.preventDefault();
            set(moved(side, year));
        });
        field.addEventListener('keydown', event => {
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); set(moved(side, now()[side] + STEPS[event.key])); }
            else if (event.key === 'Enter') enter();
            else if (event.key === 'Escape' && field.value !== String(now()[side])) { event.stopPropagation(); place(); }
        });
        field.addEventListener('focus', () => field.select());
        field.addEventListener('change', () => enter());
        /** A year without letters changes nothing. Beyond the other end the typed year takes both. */
        function enter() {
            const year = Number(field.value), years = now();
            if (!/^\d{3,4}$/.test(field.value.trim()) || year < first || year > last) { place(); return; }
            if (year === years[side]) return;
            years[side] = year;
            set(years[0] > years[1] ? [year, year] : years);
        }
        return { grip, field };
    });
    if (first < last) $('time').append(...ends.flatMap(({ grip, field }) => [grip, field]));

    /** Puts handles and fields where the axis stands and gives the middles of the fields. */
    function place() {
        if (first >= last) return [];
        const { geo, H } = figure(), years = now();
        const at = years.map((year, side) => clamp(geo.x(year + side), geo.x0, geo.x1));
        // The years stand under their handles and give way to each other
        const apart = Math.max(0, FIELD + 6 - (at[1] - at[0])) / 2, middles = [at[0] - apart, at[1] + apart];
        const { offsetLeft } = $('years');
        ends.forEach(({ grip, field }, side) => {
            grip.style.left = `${offsetLeft + at[side]}px`;
            grip.style.height = `${H - foot + 4}px`;
            grip.setAttribute('aria-valuenow', years[side]);
            field.style.left = `${offsetLeft + middles[side] - FIELD / 2}px`;
            field.style.width = `${FIELD}px`;
            field.style.top = `${H - 22}px`;
            field.value = years[side];
        });
        return middles;
    }
    return {
        place,
        words() {
            ends.forEach(({ grip, field }, side) => {
                const label = side ? t.explorer.lastYear : t.explorer.firstYear;
                for (const node of [grip, field]) node.setAttribute('aria-label', label);
                grip.setAttribute('aria-valuemin', first);
                grip.setAttribute('aria-valuemax', last);
            });
        }
    };
}
