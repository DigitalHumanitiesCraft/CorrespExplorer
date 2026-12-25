// The one search field of the entry: persons, editions, years and web addresses.
import { make } from './dom.js';
import { lastYear, titleOf } from './entry-model.js';
import { editions, letters, span } from './entry-panels.js';
import { counted, t } from './language.js';
import { go } from './route.js';

const MOST = 60;                    // rows of one kind
const PERSONS_BEFORE_EDITIONS = 12; // so that the editions stay in sight

/** signal ends the listeners on the window. */
export function createSearch(field, box, model, { signal }) {
    let acts = [], marked = -1, asked = 0;

    function hide() {
        box.hidden = true;
        field.setAttribute('aria-expanded', 'false');
        field.removeAttribute('aria-activedescendant');
        marked = -1;
        asked++;    // an answer that is still on its way finds nobody waiting
    }
    function mark(i) {
        marked = i;
        for (const node of box.querySelectorAll('[id]')) node.setAttribute('aria-selected', String(node.id === `hit${i}`));
        if (i < 0) return;
        field.setAttribute('aria-activedescendant', `hit${i}`);
        box.querySelector(`#hit${i}`).scrollIntoView({ block: 'nearest' });
    }
    function choose(i) {
        const step = acts[i];
        hide();
        field.value = '';
        field.blur();
        go(step);
    }
    /** A row that leads somewhere, or one that only says something. */
    function row(step, ...cells) {
        if (!step) return make('div', { role: 'option', 'aria-disabled': 'true' }, ...cells);
        const i = acts.push(step) - 1;
        return make('div', { role: 'option', id: `hit${i}`, 'aria-selected': 'false', on: { click: () => choose(i) } }, ...cells);
    }
    const cell = text => make('span', {}, text);

    async function look() {
        const text = field.value.trim();
        if (!text) return hide();
        const turn = ++asked;
        const found = await model.search(text);
        if (turn !== asked) return;
        acts = [];
        const years = model.period(text), rows = [];
        if (/^https?:\/\/\S+$/i.test(text)) rows.push(row({ source: text }, make('b', {}, text), cell(t.entry.load)));
        if (years) rows.push(row({ years: years.join('-') }, make('b', {}, span(...years)), cell(letters(model.lettersIn(...years)))));
        const first = found.persons.slice(0, found.editions.length ? PERSONS_BEFORE_EDITIONS : MOST);
        for (const person of first) {
            const step = person.list.length === 1 ? { person: person.key, edition: person.list[0][0] } : { person: person.key };
            rows.push(row(step, make('b', {}, person.name), cell(editions(person.list.length)), cell(letters(person.letters))));
        }
        const morePersons = found.persons.length - first.length, moreEditions = found.editions.length - MOST;
        if (morePersons > 0) rows.push(row(null, make('i', {}, counted(t.entry.otherPersons, morePersons))));
        for (const edition of found.editions.slice(0, MOST)) {
            rows.push(row({ edition: edition.source }, make('i', {}, titleOf(edition, t.entry.and)),
                cell(span(edition.first, lastYear(edition))), cell(letters(edition.letters))));
        }
        if (moreEditions > 0) rows.push(row(null, make('i', {}, counted(t.entry.otherEditions, moreEditions))));
        for (const file of found.missing) rows.push(row(null, make('i', {}, file.title), cell(t.entry.unreachable)));
        if (!rows.length) rows.push(row(null, make('i', {}, t.entry.nothing)));
        box.replaceChildren(...rows);
        box.scrollTop = 0;
        box.hidden = false;
        field.setAttribute('aria-expanded', 'true');
        mark(acts.length ? 0 : -1);
    }
    const lookSafely = () => look().catch(error => {
        console.warn(error);
        acts = [];
        box.replaceChildren(row(null, make('i', {}, t.entry.noData)));
        box.hidden = false;
    });

    field.addEventListener('input', lookSafely);
    field.addEventListener('focus', () => { model.everybody().catch(() => {}); if (field.value) lookSafely(); });
    field.addEventListener('keydown', event => {
        const steps = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (steps && acts.length && !box.hidden) { event.preventDefault(); mark((marked + steps + acts.length) % acts.length); }
        if (event.key === 'Enter' && marked >= 0 && !box.hidden) { event.preventDefault(); choose(marked); }
        if (event.key === 'Escape' && (field.value || !box.hidden)) {
            event.preventDefault();
            event.stopPropagation();
            field.value = '';
            hide();
        }
    });
    addEventListener('pointerdown', event => { if (!event.target.closest?.('#search')) hide(); }, { signal });
    return { hide };
}
