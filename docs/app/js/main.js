// Connects data, state, address and the parts of the page. The state is the only choice there is.
import { expandArchive } from './archive.js';
import { readAddress, writeAddress } from './address.js';
import { button, make } from './dom.js';
import { createFigure } from './figure.js';
import { LISTS, NONE, NO_CHOICE, chosenLetters, datePeriod, frequencies, isChosen, isoDay, longestPause, oneSide, openHolding, spokenName, surname } from './holding.js';
import { LANGUAGES, counted, dateText, firstLanguage, language, languageName, length, number, t, useLanguage } from './language.js';
import { ORDERS, yearOnly } from './layout.js';
import { showLetter, showList } from './panel.js';
import { createSearch } from './search.js';

// The width below which app.css shows the reduced version, without numbers by decade and labels in the rows
const onPhone = () => matchMedia('(max-width: 760px)').matches;
const $ = id => document.getElementById(id);
const NATIVE = { de: 'Deutsch', en: 'English' };
let holding = null;
let state = null;
let unknown = [];
let steps = 0;
const scrolls = new Map();

const address = () => writeAddress(state, language, holding);

/** Every change goes through here: one step in the history, one drawing of all parts. */
function change(next) {
    scrolls.set(location.search, $('rows').scrollTop);
    const from = state.letter;
    state = { ...state, ...next };
    unknown = [];
    steps++;
    history.pushState({ steps }, '', address());
    render({ animate: true, from });
}
const choose = (part, { alone = false } = {}) => change({ choice: { ...(alone ? NO_CHOICE : state.choice), ...part }, letter: null });
const open = letter => change({ letter });
const addPerson = key => choose({ persons: [...state.choice.persons, key] });
function stepBack() {
    if (steps > 0) history.back();
    else if (state.letter !== null) change({ letter: null });
    else if (isChosen(state.choice)) choose(NO_CHOICE);
}

const figure = createFigure({ choose, open, addPerson });
const search = createSearch({ choose, addPerson, getState: () => ({ holding, state }) });

const listed = (names, word) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names.at(-1)}`);
const periodText = ({ from, to }) => t.span(dateText(from), dateText(to));

/** The parts of the sentence that names the choice, each with the change that takes it away. */
function sentence(choice) {
    const h = t.heading;
    const ego = holding.ego && spokenName(holding.ego.name);
    const person = key => spokenName(holding.nameOf(key));
    const parts = [];
    const [one] = choice.persons;
    const oneWay = holding.ego && choice.persons.length === 1 && choice.senders.length === 1
        && [one, holding.ego.key].includes(choice.senders[0]);
    if (oneWay) {
        const fromEgo = choice.senders[0] === holding.ego.key;
        parts.push({ text: h.from(fromEgo ? ego : person(one)), without: { senders: [] } });
        parts.push({ text: h.to(fromEgo ? person(one) : ego), without: { persons: [], senders: [] } });
    } else {
        if (choice.persons.length) {
            const own = choice.persons.includes(holding.ego?.key);
            parts.push({ text: h.between(own ? null : ego, listed(choice.persons.map(person), t.and)), without: { persons: [] } });
        }
        if (choice.senders.length) parts.push({ text: h.from(listed(choice.senders.map(person), t.or)), without: { senders: [] } });
    }
    if (choice.topics.length) {
        const names = choice.topics.filter(k => k !== NONE).map(k => holding.topics.get(k).name);
        parts.push({ text: names.length ? h.topics(names.length, listed(names, t.or)) : h.noTopic, without: { topics: [] } });
    }
    if (choice.languages.length) parts.push({ text: h.languages(listed(choice.languages.map(k => languageName(k, holding.languages.get(k)?.name)), t.or)), without: { languages: [] } });
    if (choice.places.length) {
        const names = choice.places.filter(k => k !== NONE).map(k => holding.places.get(k).name);
        parts.push({ text: names.length ? h.places(listed(names, t.or)) : h.noPlace, without: { places: [] } });
    }
    if (choice.mentioned.length) parts.push({ text: h.mentioned(listed(choice.mentioned.map(person), t.or)), without: { mentioned: [] } });
    if (choice.from) parts.push({ text: h.period(periodText(choice), choice), without: { from: null, to: null } });
    if (choice.undated) parts.push({ text: h.undated, without: { undated: false } });
    return parts;
}

/** The one or two sentences that keep a reader from a wrong conclusion about this choice. */
function reservations(choice, chosen) {
    const notes = [];
    if (choice.from) {
        const { start } = datePeriod(choice.from);
        const { end } = datePeriod(choice.to);
        const uncertain = chosenLetters(holding, { ...choice, from: null, to: null }).filter(i => {
            const p = holding.facts[i].period;
            return !p || (p.end > p.start && !chosen.has(i) && p.start <= end && p.end >= start);
        });
        if (uncertain.length && LISTS.some(list => choice[list].length)) notes.push(counted(t.undatedNote, uncertain.length));
    }
    if (!chosen.size) return [t.nothing, ...notes];
    if (choice.mentioned.length) notes.push(t.mentionNote);
    if (choice.topics.length && !choice.topics.includes(NONE)) {
        const base = chosenLetters(holding, { ...choice, topics: [] });
        const without = frequencies(holding, base, 'topics').without;
        if (without) notes.push(t.topicNote(number(base.length - without), number(base.length), !onPhone()));
    }
    if (!choice.from && !choice.undated && LISTS.some(list => list !== 'persons' && choice[list].length)) {
        const without = [...chosen].filter(i => !holding.facts[i].period).length;
        if (without) notes.push(counted(t.withoutYear, without));
    }
    if (choice.places.length && !choice.places.includes(NONE)) {
        const without = frequencies(holding, chosenLetters(holding, { ...choice, places: [] }), 'places').without;
        if (without) notes.push(t.placeNote(number(without)));
    }
    if (choice.persons.length === 1 && !choice.senders.length) {
        const side = oneSide(holding, choice.persons[0]);
        if (side) notes.push((side === 'above' ? t.onlyFrom : t.onlyTo)(surname(holding.ego.name)));
    }
    if (choice.persons.length === 1 && !choice.from && !choice.undated) {
        const pause = longestPause([...chosen].map(i => holding.facts[i].period));
        if (pause && pause.days > 180) notes.push(t.pause(length(pause.days), dateText(isoDay(pause.before.end)), dateText(isoDay(pause.after.start))));
    }
    return notes;
}
function head(chosen, window_) {
    const { choice, letter } = state;
    const heading = $('heading');
    const note = $('note');
    if (letter !== null) {
        const l = holding.letters[letter];
        const text = t.heading.letter(spokenName(l.sender?.name || ''), spokenName(l.recipient?.name || ''), dateText(l.date));
        heading.replaceChildren(text);
        if (window_) {
            const wide = window_.to - window_.from > 60;
            const total = window_.count;
            const rest = wide ? 0 : yearOnly(holding, window_, letter).length;
            // On a phone the boxes are too narrow for a number
            note.replaceChildren([counted(wide ? t.daysWide : t.days, total), wide || onPhone() ? '' : t.dayNumber, rest ? counted(t.yearOnly, rest) : ''].filter(Boolean).join(' '));
        } else note.replaceChildren(t.letter.precision.unknown);
        document.title = `${text}, ${t.title.app}`;
        return;
    }
    const parts = isChosen(choice) ? sentence(choice) : [];
    const total = counted(t.letters, chosen.size);
    if (parts.length) {
        heading.replaceChildren(total, ...parts.flatMap(({ text, without }) => {
            const label = t.remove(text);
            return [text, button('×', () => choose(without), { class: 'remove', 'aria-label': label, title: label })];
        }));
        const notes = reservations(choice, chosen);
        // One part of a choice has its own cross, a second way to clear it would only repeat that
        note.replaceChildren(notes.join(' '), parts.length > 2 ? button(t.clear, () => choose(NO_CHOICE), { class: 'link' }) : '');
    } else {
        const { min, max } = holding.years;
        heading.replaceChildren(total + `${t.heading.whole(holding.ego && spokenName(holding.ego.name))}, ${t.span(String(min), String(max))}`);
        note.replaceChildren([t.read, onPhone() && holding.ego ? t.legendPhone(surname(holding.ego.name)) : '', t.imprecise, holding.unnamed.length ? t.unnamed(number(holding.unnamed.length)) : ''].filter(Boolean).join(' '));
    }
    if (unknown.length) note.prepend(make('strong', { role: 'alert' }, t.unknownValue(unknown.join(', '))), ' ');
    document.title = `${heading.firstChild.textContent}${parts.map(p => p.text).join('')}, ${t.title.app}`;
}

function controls() {
    const { choice } = state;
    $('band-title').textContent = isChosen(choice) && state.letter === null ? t.bandChosen : t.bandTitle;
    $('years-to').textContent = t.to;
    $('from-year').value = choice.from?.slice(0, 4) ?? holding.years.min;
    $('to-year').value = choice.to?.slice(0, 4) ?? holding.years.max;
    $('from-year').setAttribute('aria-label', t.fromYear);
    $('to-year').setAttribute('aria-label', t.toYear);
    const close = state.letter !== null && holding.facts[state.letter].period;
    document.querySelector('.band').hidden = Boolean(close);
    $('order-label').textContent = close ? (holding.ego ? t.legendDays(surname(holding.ego.name)) : '') : t.order;
    $('order').hidden = Boolean(close);
    $('order').replaceChildren(...ORDERS.filter(order => order !== 'share' || isChosen(choice)).map(order => make('option', { value: order, selected: order === state.order }, t.orders[order])));
}

function frame() {
    document.documentElement.lang = language;
    $('skip').textContent = t.skip;
    $('holding').textContent = 'Hugo Schuchardt Archiv';
    $('source').textContent = t.source;
    $('keyboard').textContent = t.keyboard;
    $('languages').setAttribute('aria-label', t.language);
    $('languages').replaceChildren(...LANGUAGES.map(code => button(NATIVE[code], () => {
        useLanguage(code, { remember: true });
        history.replaceState(history.state, '', address());
        frame();
        render({ keepScroll: true });
        $('languages').querySelector('[aria-pressed="true"]').focus();
    }, { lang: code, 'aria-pressed': String(code === language) })));
    search.label();
}

function render(options = {}) {
    controls();
    const panel = $('panel');
    const chosenNow = isChosen(state.choice) || state.letter !== null;
    panel.hidden = !chosenNow;
    $('strip').hidden = chosenNow;
    const { chosen, placed, window: window_ } = figure.show(holding, state, options);
    head(chosen, window_ && { ...window_, count: placed.reduce((n, r) => n + r.marks.length, 0) });
    if (state.letter !== null) {
        const back = isChosen(state.choice) ? counted(t.backToList, chosenLetters(holding, state.choice).length) : t.whole;
        showLetter(panel, holding, state.letter, back, { choose, open, back: () => change({ letter: null }) });
    } else if (chosenNow) showList(panel, holding, state, [...chosen], { choose, open });
    // The control that was used can be gone with the redrawing, the focus then goes to what it opened
    if (options.animate && (!document.activeElement || document.activeElement === document.body)) {
        (state.letter !== null ? $('letter-back') : panel.querySelector(`[data-letter="${options.from}"]`) || $('heading')).focus({ preventScroll: options.from === undefined });
    }
    if (options.animate) $('live').textContent = $('heading').textContent.replaceAll('×', '');
}

function changeYears() {
    const read = (id, fallback) => { const v = $(id).value.trim(); return /^\d{4}$/.test(v) ? Number(v) : fallback; };
    const { min, max } = holding.years;
    const values = [read('from-year', min), read('to-year', max)].sort((a, b) => a - b);
    if (values[0] <= min && values[1] >= max) choose({ from: null, to: null });
    else choose({ from: String(values[0]), to: String(values[1]), undated: false });
}
for (const id of ['from-year', 'to-year']) {
    $(id).addEventListener('change', changeYears);
    $(id).addEventListener('keydown', event => { if (event.key === 'Enter') event.target.blur(); });
}
$('order').addEventListener('change', event => change({ order: event.target.value }));
$('brand').addEventListener('click', event => { event.preventDefault(); change({ choice: NO_CHOICE, letter: null, order: 'count' }); });
addEventListener('keydown', event => { if (event.key === 'Escape' && holding && !event.defaultPrevented) stepBack(); });
addEventListener('popstate', event => {
    if (!holding) return;
    steps = event.state?.steps ?? 0;
    const from = state.letter;
    ({ state, unknown } = readAddress(location.search, holding));
    const code = new URLSearchParams(location.search).get('lang');
    if (LANGUAGES.includes(code) && code !== language) { useLanguage(code); frame(); }
    render({ animate: true, from });
    $('rows').scrollTop = scrolls.get(location.search) ?? 0;
});
let resizing;
addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => holding && render({ keepScroll: true }), 80); });

useLanguage(firstLanguage(new URLSearchParams(location.search).get('lang')));
document.documentElement.lang = language;
$('note').textContent = t.loading;
try {
    const response = await fetch('../data/hsa-compact.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    holding = openHolding(expandArchive(await response.json()));
    ({ state, unknown } = readAddress(location.search, holding));
    history.replaceState({ steps: 0 }, '', location.search || location.pathname);
    frame();
    render();
    document.fonts.ready.then(() => render({ keepScroll: true }));
    document.documentElement.dataset.ready = 'true';
} catch (error) {
    console.error(error);
    $('note').replaceChildren(make('strong', { role: 'alert' }, t.loadError));
}
