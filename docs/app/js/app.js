// The one page: an address without a source shows the entry, an address with one shows its letters.
import { collection } from './collection.js';
import { openHolding } from './holding.js';
import { LANGUAGES, counted, firstLanguage, language, number, t, useLanguage } from './language.js';
import { stateWithout } from './over.js';
import { follow, go, href, onRoute, query } from './route.js';
import { OWN_FILE, openFiles, openSource } from './sources.js';

const $ = id => document.getElementById(id);
const NATIVE = { de: 'Deutsch', en: 'English' };
// The code of a page is fetched when the page is first needed, so the entry does not wait for the figures of the letters
const PAGES = { entry: () => import('./entry.js').then(m => m.createEntry), explorer: () => import('./explorer.js').then(m => m.createExplorer) };
let page = null;
let kind = '';
let opened = null;      // source of the holding on the page
let shownData = null;   // its letters as they were read
let own = null;         // letters of the reader's own file, kept only while the page is open
let loading = null;
let panel = null;       // the collected letters, over either page
let drawn = null;       // address of what the page shows, without the panel
let help = null;        // the help, over either page
let about = null;       // the sources of the open holding, over the explorer
let wasOver = null;     // which of them was open
let problem = null;     // an error stays readable on the page it leads back to

function notice(text, alert = false) {
    const box = $('notice');
    box.hidden = !text;
    box.className = alert ? 'alert' : '';
    box.setAttribute('role', alert ? 'alert' : 'status');
    box.querySelector('p').textContent = text;
    const close = box.querySelector('button');
    close.hidden = !alert;
    close.setAttribute('aria-label', t.shell.close);
}
const words = error => {
    const say = t.shell.problems[error.code] || t.shell.problems.other;
    return typeof say === 'function' ? say(error) : say;
};

/** Puts one of the two pages into the document. The page before gives back what it holds. */
function mount(name, create, context) {
    page?.remove();
    kind = name;
    document.body.dataset.page = name;
    for (const place of ['bar', 'page']) $(place).replaceChildren($(`${name}-${place}`).content.cloneNode(true));
    $('foot-bar').replaceChildren();
    page = create(context);
}
async function showEntry() {
    const create = await PAGES.entry();
    if (query().get('source')) return;
    if (kind !== 'entry') mount('entry', create, { openOwn });
    opened = null;
    page.show();
}

function countCollected() {
    const n = collection.count(), state = { ...stateWithout(), collected: 1 };
    $('collected').hidden = !n;
    $('collected').textContent = counted((_, s) => t.collected.link(s), n);
    $('collected').href = href(state);
    $('collected').onclick = follow(state);
}
/** The code of the panel comes with its first opening. */
async function showCollected() {
    panel ??= (await import('./collected.js')).createPanel(() => own);
    if (overNow() === 'collected') panel.show();
}
async function showAbout() {
    about ??= (await import('./about.js')).createAbout();
    // A holding that could not be opened has led back to the entry meanwhile
    if (overNow() === 'about' && shownData) about.show(shownData, page.gaps?.() ?? []);
}

async function showHelp() {
    help ??= (await import('./help.js')).createHelp();
    if (overNow() === 'help') help.show();
}

/** What stands over the page. In the entry the sources are a panel of its own. */
function overNow() {
    const asked = query();
    return asked.has('help') ? 'help' : asked.has('collected') ? 'collected' : asked.has('source') && asked.get('show') === 'sources' ? 'about' : null;
}

function frame() {
    document.documentElement.lang = language;
    $('sources').textContent = t.shell.sources;
    $('to-help').textContent = t.help.link;
    const inside = query().has('source') ? stateWithout('collected', 'help') : {};
    for (const [id, parameters] of [['home', {}], ['sources', { ...inside, show: 'sources' }], ['to-help', { ...stateWithout('collected'), help: 1 }]]) {
        $(id).href = href(parameters);
        $(id).onclick = follow(parameters);
    }
    countCollected();
    const state = stateWithout();
    for (const link of $('ui').children) {
        link.href = href(state, link.lang);
        link.setAttribute('aria-label', NATIVE[link.lang]);
        if (link.lang === language) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
        link.onclick = event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            useLanguage(link.lang, { remember: true });
            history.replaceState(history.state, '', link.href);
            draw();
        };
    }
}

/** A link can name what the holding does not have. The page then shows the rest and says so. */
function showExplorer(missing = []) {
    const text = [missing.length && counted(t.shell.missing, missing.length) + missing.map(one => one.name).join(', '), page.show()].filter(Boolean).join(' ');
    if (text) notice(text, true);
}

async function drawPage() {
    loading?.abort();
    loading = null;
    const source = query().get('source');
    notice(problem ? words(problem) : '', Boolean(problem));
    problem = null;
    if (!source) return showEntry();
    if (source === opened) return showExplorer();

    const run = loading = new AbortController();
    notice(t.shell.loading);
    // Only the letters of a person come from several editions
    const progress = source.startsWith('person:') ? (read, all) => { if (loading === run) notice(t.shell.loadingEditions(number(read), number(all))); } : null;
    try {
        if (source === OWN_FILE && !own) throw Object.assign(new Error('own file'), { code: 'gone' });
        const [create, data] = await Promise.all([PAGES.explorer(), source === OWN_FILE ? own : openSource(source, { signal: run.signal, progress })]);
        const holding = openHolding(data);
        if (loading !== run) return;
        mount('explorer', create, { source, data, holding });
        opened = source;
        shownData = data;
        notice('');
        showExplorer(data.meta.files?.skipped);
    } catch (error) {
        if (loading !== run) return;
        console.warn(error);
        // Where the reader came from the entry, the page they chose on stays; a link leads to the plain entry
        problem = error;
        if (kind === 'entry' && history.state?.from) history.back();
        else go({}, { replace: true });
    }
    loading = null;
}

async function draw() {
    // The language chosen last stays, also on the pages the reader goes back to
    if (query().get('lang') !== language) {
        const state = query();
        state.set('lang', language);
        history.replaceState(history.state, '', `?${state}`);
    }
    frame();
    const state = query(), over = overNow(), turned = over !== wasOver;
    state.delete('collected');
    state.delete('help');
    if (state.has('source')) state.delete('show');
    wasOver = over;
    if (over !== 'collected') panel?.hide();
    if (over !== 'about') about?.hide();
    if (over !== 'help') help?.hide();
    // Opening and closing the panel leaves the page under it as it is, with what is scrolled in it
    if (!turned || drawn !== `${state}`) {
        drawn = `${state}`;
        await drawPage();
    }
    if (over === 'collected') await showCollected();
    if (over === 'about') await showAbout();
    if (over === 'help') await showHelp();
}

/** Reads the files of the reader and opens them as one holding. The letters never leave the browser. */
async function openOwn(files) {
    notice(t.shell.loading);
    try {
        own = await openFiles([...files]);
        opened = drawn = null;
        go({ source: OWN_FILE });
    } catch (error) {
        console.warn(error);
        notice(words(error), true);
    }
}

$('notice').querySelector('button').addEventListener('click', () => notice(''));
addEventListener('keydown', event => {
    if (event.key !== 'Escape' || $('notice').hidden || !$('notice').classList.contains('alert')) return;
    event.stopImmediatePropagation();
    notice('');
});

useLanguage(firstLanguage(query().get('lang')));
onRoute(draw);
collection.subscribe(countCollected);
await Promise.all(['400 14px Inter', '600 14px Inter', '700 26px Merriweather'].map(font => document.fonts.load(font)));
await draw();
document.documentElement.dataset.ready = 'true';
