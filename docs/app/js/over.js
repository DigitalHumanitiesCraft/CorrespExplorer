// A panel over either page. It stands in the address by a parameter, so opening and closing it are steps.
import { button, make } from './dom.js';
import { closeTo, query } from './route.js';

/** The state of the page as it is, less the parameters named. */
export function stateWithout(...names) {
    const state = Object.fromEntries([...new Set(query().keys())].map(key => [key, query().getAll(key)]));
    for (const name of ['lang', ...names]) delete state[name];
    return state;
}

/** @param {string} parameter - what closing takes out of the address
 *  @param {{panel: string, title: string, body: string}} ids */
export function createOver(parameter, ids) {
    const close = () => closeTo(stateWithout(parameter));
    const title = make('h1', { id: ids.title, tabIndex: -1 }), cross = button('×', close), body = make('div', { id: ids.body, class: 'body' });
    const dialog = make('dialog', {
        id: ids.panel, class: 'over', 'aria-labelledby': title.id, on: {
            cancel: event => { event.preventDefault(); close(); },
            click: event => { if (event.target === dialog) close(); },
            // The pages take back a step of their own with Escape, here it is this panel
            keydown: event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } }
        }
    }, make('header', {}, title, cross), body);
    document.body.append(dialog);
    return {
        dialog, title, body, cross,
        open() { if (!dialog.open) { dialog.showModal(); title.focus(); body.scrollTop = 0; } },
        hide() { if (dialog.open) dialog.close(); }
    };
}
