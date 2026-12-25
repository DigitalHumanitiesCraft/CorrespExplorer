// The kept letters as a panel over both pages, and the controls with which the explorer keeps and saves letters.
import { letterRecipients, letterSenders } from '../../js/utils.js';
import { collection, describeHolding } from './collection.js';
import { button, make } from './dom.js';
import { licenceOf } from './entry-panels.js';
import { letterDate } from './explorer-words.js';
import { spokenName } from './holding.js';
import { counted, dateText, number, t } from './language.js';
import { closeTo, follow, href, query } from './route.js';
import { FORMATS, lostInCmif, save } from './save.js';

/** Runs with every change of the collection for as long as the element is in the page. */
function whileShown(node, run) {
    const end = collection.subscribe(() => (node.isConnected ? run() : end()));
}

/** The three forms a list can be saved in. `groups` is asked for when the reader saves. */
function saving(groups, words) {
    const say = t.collected, lost = lostInCmif(groups());
    return make('span', { class: 'saving' }, make('span', {}, say.save),
        Object.entries(FORMATS).map(([format, name]) => button(name, () => save(format, groups(), words()), { ariaLabel: say.saveAs(name) })),
        lost.length ? make('span', { class: 'lost' }, say.without(lost.map(name => say.fields[name]).join(', '))) : null);
}

/** Keeps one letter or gives it back. `data` is the open holding, `key` the name of the letter in an address. */
export function keepControl(data, key, letter) {
    const node = button('', () => { if (collection.has(data, key)) collection.remove(data, key); else collection.add(data, key, letter); }, { class: 'keep' });
    const show = () => {
        const kept = collection.has(data, key), full = !kept && collection.count() >= collection.limit;
        node.textContent = t.collected[full ? 'full' : kept ? 'kept' : 'keep'];
        node.setAttribute('aria-pressed', String(kept));
        node.disabled = full;
    };
    show();
    whileShown(node, show);
    return node;
}

/** Keeps or saves a whole list. `entries` are pairs of key and letter, `choice` the chosen values in words. */
export function listControls(data, entries, choice = []) {
    const state = query();
    for (const name of ['lang', 'collected', 'letter', 'view', 'list', 'sort']) state.delete(name);
    const group = { ...describeHolding(data), choice: choice.join('; '), at: data.sourceInfo.type === 'file' ? '' : `?${state}`, letters: entries.map(([key, letter]) => ({ key, letter })) };
    const all = button('', () => collection.addAll(data, entries), { class: 'keep' });
    const show = () => {
        const missing = entries.filter(([key]) => !collection.has(group.id, key)).length;
        // A part of a list is never kept in place of the whole
        const full = missing > collection.limit - collection.count();
        all.textContent = full ? t.collected.room(number(collection.limit)) : t.collected[missing ? 'keepAll' : 'keptAll'];
        all.disabled = full || !missing;
    };
    show();
    whileShown(all, show);
    return [all, saving(() => [group], () => [group.title, ...choice])];
}

const names = people => people.map(one => spokenName(one?.name || '')).filter(Boolean).join(', ') || t.collected.unknown;
const inTime = (a, b) => (a.letter.date || '9').localeCompare(b.letter.date || '9') || (a.key < b.key ? -1 : 1);

/** `own` gives the open file of the reader, whose letters no address can lead to once another file is open. */
export function createPanel(own) {
    const close = () => { const state = Object.fromEntries([...new Set(query().keys())].map(key => [key, query().getAll(key)])); delete state.lang; delete state.collected; closeTo(state); };
    const title = make('h1', { id: 'collected-title', tabIndex: -1 }), body = make('div', { id: 'collected-letters' }), foot = make('div', { id: 'collected-foot' });
    const cross = button('×', close);
    const dialog = make('dialog', {
        id: 'collection', 'aria-labelledby': title.id, on: {
            cancel: event => { event.preventDefault(); close(); },
            click: event => { if (event.target === dialog) close(); },
            // The pages take back a step of their own with Escape, here it is this panel
            keydown: event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } }
        }
    }, make('header', {}, title, cross), body, foot);
    document.body.append(dialog);

    function row(holding, reachable, { key, letter }) {
        const who = `${names(letterSenders(letter))} → ${names(letterRecipients(letter))}`, day = letterDate(letter);
        const state = { source: holding.source, letter: key }, content = [make('span', {}, who), make('time', {}, day)];
        return make('li', {}, reachable ? make('a', { href: href(state), on: { click: follow(state) } }, content) : make('div', {}, content),
            button('×', event => {
                const at = [...body.querySelectorAll('li button')].indexOf(event.currentTarget);
                collection.remove(holding.id, key);
                ([...body.querySelectorAll('li button')].slice(0, at + 1).at(-1) || title).focus();
            }, { ariaLabel: t.collected.remove(`${who}, ${day}`) }));
    }

    function section(holding) {
        const say = t.collected, file = own(), isOwn = holding.type === 'file';
        const reachable = !isOwn || Boolean(file && describeHolding(file).id === holding.id);
        const state = { source: holding.source }, licence = holding.licence && (/^http/.test(holding.licence) ? licenceOf(holding.licence) : holding.licence);
        const about = [counted(say.letters, holding.letters.length), isOwn ? say.ownFile : licence, holding.retrieved && say.copy(dateText(holding.retrieved)),
            holding.letters.some(one => !one.stored) && say.fleeting].filter(Boolean);
        return make('section', {},
            make('h2', {}, reachable ? make('a', { href: href(state), on: { click: follow(state) } }, holding.title) : holding.title),
            make('p', {}, about.join(', ')),
            make('ol', {}, [...holding.letters].sort(inTime).map(one => row(holding, reachable, one))));
    }

    function draw() {
        const say = t.collected, groups = collection.all(), scroll = body.scrollTop;
        title.textContent = say.title;
        cross.setAttribute('aria-label', say.close);
        body.replaceChildren(...groups.map(section));
        if (!groups.length) body.append(make('p', { class: 'none' }, say.none));
        body.scrollTop = scroll;
        let asked = false;
        const clear = button(say.clear, () => {
            if (asked) { collection.clear(); title.focus(); return; }
            asked = true;
            clear.textContent = say.sure(counted(say.letters, collection.count()));
        }, { class: 'clear' });
        clear.addEventListener('blur', () => { asked = false; clear.textContent = say.clear; });
        foot.replaceChildren(...(groups.length ? [saving(() => collection.all(), () => [say.title, ...(groups.length === 1 ? [groups[0].title] : [])]), clear] : []));
    }
    collection.subscribe(() => { if (dialog.open) draw(); });

    return {
        show() {
            draw();
            if (!dialog.open) { dialog.showModal(); title.focus(); body.scrollTop = 0; }
        },
        hide() { if (dialog.open) dialog.close(); }
    };
}
