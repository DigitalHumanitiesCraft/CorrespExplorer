// The entry: all editions listed by correspSearch as the people who wrote and received their letters.
// The address holds what is chosen: edition=<address of the file>, person=<authority record>, years=1780-1820,
// show=own, sources or undated, all=1 for a whole list. A value nobody knows leads to the plain entry.
import { copies } from './copies.js';
import { make } from './dom.js';
import { keyOf, loadModel, natural, offAxis, titleOf } from './entry-model.js';
import { editionPanel, editions, letters, ownPanel, periodPanel, personPanel, persons, sourcesPanel, span, undatedPanel } from './entry-panels.js';
import { createSearch } from './entry-search.js';
import { PANEL, createStage } from './entry-stage.js';
import { counted, language, t } from './language.js';
import { follow, go, href, query } from './route.js';
import { ARCHIVE } from './sources.js';

const PHONE = '(max-width: 760px)';
const PHONE_STAGE = 1400;   // px, on a phone the picture goes on below the screen
const SHOWS = ['own', 'sources', 'undated'];
const $ = id => document.getElementById(id);
const byLetters = (a, b) => b[1] - a[1];

export function createEntry({ openOwn }) {
    const ending = new AbortController(), { signal } = ending;
    const small = matchMedia(PHONE);
    // Back in the entry the keyboard starts at its title, on a freshly loaded page it starts at the top
    let shown = document.documentElement.dataset.ready ? '' : null;
    let model = null, held = null, stage = null, search = null;
    let turn = 0, size = '', typed = '', dragged = 0;

    const read = () => {
        const asked = query();
        return Object.fromEntries(['edition', 'person', 'years', 'show', 'all', 'source'].map(key => [key, asked.get(key)]));
    };
    /** One step back, or to the plain entry where a link led straight here. */
    function back() {
        if (!Object.values(read()).some(Boolean)) return;
        if (history.state?.from) history.back(); else go({}, { replace: true });
    }

    /** The edition's own server lets the browser read the file, or a copy ships with the application. */
    const openable = ({ source, direct }) => direct || held.has(source);

    const offTheAxis = () => model.editions.filter(offAxis).map(edition => [edition, offAxis(edition)]).sort(byLetters);
    const whole = () => ({ from: model.first, to: model.last, picked: null });
    const actions = { back, hint: edition => stage.hint(edition && model.ownerOf.get(edition.source).i) };

    /** What an address shows: {view, panel, zoomed}, or null when it names nothing known. */
    async function viewOf(state) {
        if (state.edition) {
            const edition = model.edition(state.edition);
            return edition && viewOfEdition(edition, state.person);
        }
        if (state.person) {
            const person = await model.person(state.person);
            return person && viewOfPerson(person, state);
        }
        if (state.show && !SHOWS.includes(state.show)) return null;
        const none = { ...whole(), picked: new Map(), person: null, labels: [] };
        if (state.show === 'own') return { view: none, panel: ownPanel({ openOwn, openAddress, typed, back }) };
        if (state.show === 'sources') return { view: none, panel: sourcesPanel(model.editions, model.retrieved, actions) };
        if (state.show === 'undated') {
            const rows = offTheAxis(), sources = rows.map(([edition]) => edition.source);
            return {
                view: { ...none, picked: new Map(sources.map(source => [source, false])), labels: sources.map(source => model.ownerOf.get(source).i) },
                panel: undatedPanel(rows, state, actions)
            };
        }
        if (state.years) {
            const years = model.period(state.years);
            if (!years) return null;
            const [from, to] = years;
            return { view: { from, to, picked: null }, panel: periodPanel(from, to, model.lettersIn(from, to), actions), zoomed: true };
        }
        return { view: whole(), panel: null };
    }

    async function viewOfEdition(edition, key) {
        const owner = model.ownerOf.get(edition.source);
        const ties = owner.many ? [] : [...stage.partners[owner.i]].sort(byLetters);
        const picked = new Map(ties.flatMap(([i]) => model.people[i].editions.map(source => [source, false])));
        picked.set(edition.source, true);
        let sought = null;
        if (key && !edition.main.some(([name, , , known]) => keyOf(known, name) === key)) {
            const person = await model.person(key, edition.source);
            const entry = person?.list.find(([source]) => source === edition.source);
            if (entry) sought = { name: person.written, letters: entry[1], key, editions: person.list.length };
        }
        return {
            view: { ...whole(), picked, person: owner.i, labels: ties.map(([i]) => i), ties },
            panel: editionPanel(edition, { openable: openable(edition), sought, back })
        };
    }

    function viewOfPerson(person, state) {
        const rows = person.list.map(([source, n]) => [model.edition(source), n]).sort(byLetters);
        const self = model.people.find(one => !one.many && one.key === person.key) ?? null;
        const mates = new Map();
        for (const [{ source }, n] of rows) {
            const owner = model.ownerOf.get(source);
            if (owner !== self) mates.set(owner.i, Math.max(mates.get(owner.i) ?? 0, n));
        }
        const ties = [...mates].sort(byLetters);
        const picked = new Map(rows.map(([{ source }]) => [source, model.ownerOf.get(source) === self]));
        return {
            view: { ...whole(), picked, person: self?.i ?? null, labels: ties.map(([i]) => i), ties },
            panel: personPanel(person, rows, state, actions)
        };
    }

    function openAddress(address) {
        typed = address;
        go({ source: address });
    }

    /** The person of a form, or their edition where there is only one. */
    function openPerson(i) {
        const person = model.people[i];
        go(person.many || person.in === 1 ? { edition: person.editions[0] } : { person: person.key });
    }

    function tip(what, x, y) {
        const box = $('tip');
        box.hidden = !what;
        if (!what) return;
        if (typeof what === 'string') box.textContent = what;
        else {
            const [edition] = what.list, pair = what.list.length === 1 && edition.persons === 2;
            const name = pair ? edition.main.map(([one]) => natural(one)).join(` ${t.entry.and} `)
                : what.many ? titleOf(edition, t.entry.and) : natural(what.name);
            const years = span(what.from, what.to);
            const facts = what.many ? [letters(what.letters), persons(edition.persons), years]
                : what.in === 1 ? [letters(what.letters), years] : [letters(what.all), editions(what.in)];
            box.replaceChildren(make('b', {}, name), facts.join(', '));
        }
        const { width, height } = box.getBoundingClientRect();
        box.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, x + 14))}px`;
        box.style.top = `${y + 20 + height > innerHeight ? y - height - 12 : y + 18}px`;
    }

    function words() {
        for (const [id, text] of [['own', t.entry.own], ['file', t.entry.own], ['stays', t.entry.stays],
            ['example', t.entry.example], ['sample', t.entry.archive], ['title', t.entry.title]]) $(id).textContent = text;
        for (const [id, state] of [['own', { show: 'own' }], ['file', { show: 'own' }], ['sample', { source: ARCHIVE }],
            ['undated', { show: 'undated' }]]) {
            $(id).href = href(state);
            $(id).onclick = follow(state);
        }
        $('q').placeholder = t.entry.search;
        $('q').setAttribute('aria-label', t.entry.search);
        $('picture').setAttribute('aria-label', t.entry.stage);
        $('sum').textContent = t.entry.total(letters(model.editions.reduce((n, e) => n + e.letters, 0)), editions(model.editions.length));
        $('undated').textContent = t.entry.amongThem(counted(t.entry.offAxis, model.editions.reduce((n, e) => n + offAxis(e), 0)));
    }

    /** Gives the picture the size of the page. True when that changed. */
    function fit() {
        const width = document.documentElement.clientWidth;
        const height = small.matches ? PHONE_STAGE : Math.round($('page').getBoundingClientRect().height);
        if (size === `${width}x${height}`) return false;
        size = `${width}x${height}`;
        $('stage').style.height = small.matches ? `${height}px` : '';
        stage.resize(width, height, small.matches);
        return true;
    }

    async function load() {
        [model, held] = await Promise.all([loadModel(), copies()]);
        if (signal.aborted) return;
        stage = createStage($('stage'), model, {
            onPerson: openPerson, tip,
            onPeriod: (from, to) => go({ years: `${from}-${to}` }),
            name: person => typeof person.short === 'string' ? person.short : person.short[language],
            // Where the picture leaves out more than a quarter of the letters, the name says so
            note: (person, view) => {
                const n = person.list.reduce((sum, edition) => sum + edition.noYear, 0);
                return view.from === model.first && view.to === model.last && n * 4 > person.letters ? `+ ${counted(t.entry.noYear, n)}` : '';
            },
            scale: n => counted(t.entry.perYear, n)
        });
        search = createSearch($('q'), $('hits'), model, { signal });
    }

    async function show() {
        const mine = ++turn, state = read(), address = href(state, '');
        $('stage').setAttribute('aria-busy', 'true');
        try {
            if (!stage) await load();
            if (mine !== turn || signal.aborted) return;
            words();
            const next = await viewOf(state);
            if (mine !== turn || signal.aborted) return;
            if (!next) return go({}, { replace: true });
            render(next, address);
        } catch (error) {
            if (mine !== turn || signal.aborted) return;
            console.warn(error);
            $('title').textContent = t.entry.noData;
            $('info').replaceChildren(make('p', { role: 'alert' }, t.entry.noData));
        }
        $('stage').removeAttribute('aria-busy');
    }

    function render({ view, panel, zoomed = false }, address) {
        // The same address again is another language or another size of the window, no step of the reader
        const step = shown !== null && shown !== address;
        shown = address;
        search.hide();
        const { classList } = document.body, beside = Boolean(panel) && !zoomed;
        $('info').replaceChildren(...(panel?.nodes ?? []).filter(Boolean));
        classList.toggle('panel', beside);
        classList.toggle('zoomed', zoomed);
        panel?.drawn?.();
        const title = $('info').querySelector('h1') ?? $('title');
        document.title = `${title.textContent} – ${t.title.app}`;
        fit();
        stage.show({ ...view, left: beside && !small.matches ? PANEL : 0 }, !step);
        if (!step) return;
        if (small.matches) scrollTo(0, 0);
        title.focus({ preventScroll: true });
    }

    const carriesFile = event => event.dataTransfer?.types.includes('Files');
    const endDrag = () => { dragged = 0; document.body.classList.remove('dragging'); };
    addEventListener('dragenter', event => {
        if (!carriesFile(event)) return;
        dragged++;
        document.body.classList.add('dragging');
        if (read().show !== 'own') go({ show: 'own' });
    }, { signal });
    addEventListener('dragleave', event => { if (carriesFile(event) && --dragged <= 0) endDrag(); }, { signal });
    addEventListener('dragover', event => { if (carriesFile(event)) event.preventDefault(); }, { signal });
    addEventListener('drop', event => {
        if (!carriesFile(event)) return;
        event.preventDefault();
        endDrag();
        if (event.dataTransfer.files.length) openOwn(event.dataTransfer.files);
    }, { signal });
    addEventListener('keydown', event => { if (event.key === 'Escape' && !event.defaultPrevented) back(); }, { signal });
    addEventListener('resize', () => { if (stage && fit()) show(); }, { signal });

    return {
        show,
        remove() {
            ending.abort();
            stage?.remove();
            document.body.classList.remove('panel', 'zoomed', 'dragging');
            $('tip').hidden = true;
        },
        /** Where everything lies on the picture, for the checks. */
        state: () => stage?.state()
    };
}
