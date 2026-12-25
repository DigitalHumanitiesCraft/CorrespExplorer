// The help and what stands behind the application, over either page. The signs are small pictures of what the
// views draw, in the same colours.
import { make } from './dom.js';
import { outward } from './entry-panels.js';
import { REST_COLOUR } from './explorer-model.js';
import { t } from './language.js';
import { createOver } from './over.js';

const REPOSITORY = 'https://github.com/DigitalHumanitiesCraft/CorrespExplorer';
const ADDRESSES = {
    imprint: 'https://dhcraft.org/imprint/', feedback: `${REPOSITORY}/issues`, code: REPOSITORY,
    method: 'https://dhcraft.org/Promptotyping/', format: 'https://correspsearch.net/de/dokumentation.html'
};
const BLUE = '#1f4478', RED = '#e2482d';
const draw = (tag, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
};
const rect = (x, y, width, height, fill) => draw('rect', { x, y, width, height, fill });
const dot = (cx, cy, r, fill) => draw('circle', { cx, cy, r, fill });
/** In a field of 44 by 28. */
const SIGNS = {
    bars: () => [[6, 6, 4], [15, 10, 8], [24, 13, 11], [33, 7, 6]].flatMap(([x, up, down]) => [rect(x, 14 - up, 7, up, BLUE), rect(x, 14, 7, down, RED)]).concat(rect(2, 13.5, 40, 1, '#14263d')),
    squares: () => [0, 1, 2].flatMap(x => [0, 1, 2].filter(y => y < 3 - x).map(y => rect(12 + x * 7, 18 - y * 7, 5, 5, BLUE))),
    circle: () => [dot(22, 14, 11, BLUE), draw('path', { d: 'M22,14V3A11,11,0,0,1,32.5,17.4Z', fill: RED })],
    way: () => [draw('path', { d: 'M5,19Q22,2,40,11Q23,7,9,25Z', fill: BLUE, opacity: 0.66 })],
    ring: () => [draw('circle', { cx: 22, cy: 14, r: 5, fill: '#fff', stroke: '#55636f', 'stroke-width': 1.6 })],
    faint: () => [dot(14, 10, 3, '#c0cad0'), dot(27, 17, 5, '#c0cad0')],
    rest: () => [rect(16, 8, 12, 12, REST_COLOUR)],
    others: () => [rect(8, 13.5, 28, 1, '#14263d'), rect(12, 5, 7, 5, REST_COLOUR), rect(12, 10, 7, 4, BLUE), rect(21, 7, 7, 3, REST_COLOUR), rect(21, 10, 7, 4, RED)],
    form: () => [draw('path', { d: 'M3,14H10L15,10L20,12L26,5L32,8L36,14L32,20L26,23L20,16L15,18L10,14Z', fill: BLUE }), rect(2, 13.5, 9, 1, BLUE)],
    handle: () => [rect(21.5, 2, 1, 16, '#14263d'), draw('rect', { x: 17.5, y: 12, width: 9, height: 14, rx: 2.5, fill: '#fff', stroke: '#14263d' })],
    plus: () => [draw('path', { d: 'M22,8V20M16,14H28', stroke: '#14263d', 'stroke-width': 1.8 })],
    cross: () => [draw('path', { d: 'M17.5,9.5L26.5,18.5M26.5,9.5L17.5,18.5', stroke: '#14263d', 'stroke-width': 1.8 })]
};
const signOf = name => {
    const picture = draw('svg', { viewBox: '0 0 44 28', width: 44, height: 28, 'aria-hidden': 'true' });
    picture.append(...SIGNS[name]());
    return picture;
};

export function createHelp() {
    const over = createOver('help', { panel: 'help', title: 'help-title', body: 'help-parts' });
    return {
        show() {
            const words = t.help, part = (title, texts) => make('section', {}, make('h2', {}, title), texts.map(text => make('p', {}, text)));
            over.title.textContent = words.title;
            over.cross.setAttribute('aria-label', t.entry.back);
            over.body.replaceChildren(
                make('section', {}, make('h2', {}, words.signs), make('ul', { class: 'signs' }, Object.keys(SIGNS).map(name => make('li', {}, signOf(name), make('span', {}, words.sign[name]))))),
                part(words.choosing, words.choosingText), part(words.keeping, words.keepingText), part(words.counting, words.countingText), part(words.files, words.filesText), part(words.project, [words.projectText]),
                make('ul', { class: 'links' }, Object.entries(ADDRESSES).map(([name, address]) => make('li', {}, outward(address, words.links[name]))))
            );
            over.open();
        },
        hide: over.hide
    };
}
