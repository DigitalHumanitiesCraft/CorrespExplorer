// The address is the state of the page. Every step goes through here, so back, forward and a copied
// link lead to the same view. The language is part of every address, so a link opens as it was sent.
import { language } from './language.js';

let run = () => {};

/** `draw` is called after every step and whenever the reader goes back or forward. */
export function onRoute(draw) {
    run = draw;
    addEventListener('popstate', () => run());
}

export const query = () => new URLSearchParams(location.search);

/** The address of a state, for links. Values are strings or lists of strings, null is left out. */
export function href(parameters = {}, code = language) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(parameters)) for (const one of [value].flat()) if (one !== null && one !== undefined) search.append(key, one);
    search.set('lang', code);
    return `?${search}`;
}

/** One step forward. `replace` adds no step to the history. */
export function go(parameters, { replace = false } = {}) {
    const to = href(parameters);
    if (to === location.search) return run();
    history[replace ? 'replaceState' : 'pushState']({ from: replace ? history.state?.from : location.search }, '', to);
    run();
}

/** Closing something is a step back where the page before is the one it leads to, so back never reopens it. */
export function closeTo(parameters) {
    const before = new URLSearchParams(history.state?.from || '');
    before.set('lang', language);
    if (history.state?.from && `?${before}` === href(parameters)) history.back();
    else go(parameters);
}

/** For a link that also works inside the page: a click with a key held down stays with the browser. */
export const follow = parameters => event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    go(parameters);
};
