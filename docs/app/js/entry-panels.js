// What stands beside the picture once something is chosen. Each function returns the nodes of one panel.
import { button, make } from './dom.js';
import { keyOf, lastYear, natural, offAxis, titleOf } from './entry-model.js';
import { counted, dateText, number, t } from './language.js';
import { PERSON } from './joined.js';
import { ARCHIVE } from './sources.js';
import { follow, href } from './route.js';

const SHOWN = 10;       // rows of a list before the rest is named in one
const LICENCES = [
    [/zero|cc0/i, 'CC0'], [/by-sa\/([\d.]+)/, 'CC BY-SA $1'], [/by\/([\d.]+)/, 'CC BY $1'], [/licenses\/by\//, 'CC BY']
];

export const letters = n => counted(t.entry.letters, n);
export const editions = n => counted(t.entry.editions, n);
export const persons = n => counted(t.entry.persons, n);
export const span = (from, to) => from === null ? t.entry.undated : from === to ? `${from}` : `${from}–${to}`;
export const link = (state, properties, ...children) =>
    make('a', { ...properties, href: href(state), on: { ...properties.on, click: follow(state) } }, ...children);
export const outward = (address, text) => make('a', { href: address, rel: 'noopener' }, text);
const heading = (text, title) => make('h1', { tabIndex: -1, title }, text);
const facts = (...list) => make('div', { class: 'facts' }, list.map(text => make('span', {}, text)));
export const terms = pairs => make('dl', {}, pairs.flatMap(([term, value]) => [make('dt', {}, term), make('dd', {}, value)]));
const closing = back => button('×', back, { id: 'close', ariaLabel: t.entry.back, title: t.entry.back });
const sum = (list, value) => list.reduce((n, one) => n + value(one), 0);
/** The letters that the time axis cannot show, by their reason. */
const lost = (noYear, farYears) =>
    [noYear && counted(t.entry.noYear, noYear), farYears && counted(t.entry.farYears, farYears)].filter(Boolean);

export function licenceOf(address) {
    for (const [pattern, name] of LICENCES) {
        const match = address?.match(pattern);
        if (match) return name.replace('$1', match[1] ?? '');
    }
    return address || t.entry.noLicence;
}

/** The letters of an edition per year. draw() needs the box in the document. */
function profile(edition) {
    const most = Math.max(...edition.years), high = Math.min(166, 24 + most * 10);
    const canvas = make('canvas'), box = make('div', { id: 'profile' }, canvas);
    canvas.style.height = `${high}px`;
    box.style.height = `${high + 22}px`;
    const put = (text, x, y) => {
        const node = make('span', {}, text);
        box.append(node);
        node.style.left = `${Math.max(0, Math.min(canvas.clientWidth - node.offsetWidth, x))}px`;
        node.style.top = `${y}px`;
        return node;
    };
    const draw = () => {
        const width = canvas.clientWidth, density = devicePixelRatio || 1, g = canvas.getContext('2d');
        // Few years and few letters stay small: one letter is no wall
        const w = Math.min(14, width / edition.years.length), unit = Math.min(10, (high - 23) / most);
        const end = w * edition.years.length, peak = edition.years.indexOf(most);
        canvas.width = width * density;
        canvas.height = high * density;
        g.scale(density, density);
        g.fillStyle = '#a9b5be';
        g.fillRect(0, high - 1, end, 1);
        g.fillStyle = '#c93a22';
        edition.years.forEach((n, i) => {
            const tall = Math.max(1.5, n * unit);
            if (n) g.fillRect(i * w, high - 1 - tall, w - (w > 3 ? 1 : 0), tall);
        });
        put(`${edition.first + peak}: ${number(most)}`, peak * w, high - 22 - most * unit);
        const start = put(`${edition.first}`, 0, high + 4), stop = put(`${lastYear(edition)}`, end - 34, high + 4);
        if (stop.offsetLeft < start.offsetWidth + 8) stop.style.left = `${start.offsetWidth + 8}px`;
    };
    return { box, draw };
}

/** sought: the person who led here, where they are none of the main persons: {name, letters, key, editions} */
export function editionPanel(edition, { openable, sought, back }) {
    const title = titleOf(edition, t.entry.and), chart = edition.years.length > 1 ? profile(edition) : null;
    const rows = edition.main.map(([name, n, , key, inEditions]) => ({ name, letters: n, key, editions: inEditions }));
    if (sought) rows.push(sought);
    const most = rows[0]?.letters;
    const row = person => {
        const name = natural(person.name), bar = make('i');
        bar.style.width = `${person.letters / most * 100}%`;
        const cells = [make('b', {}, name), bar, make('span', {}, number(person.letters))];
        // Whoever occurs in further editions leads there
        return person.editions > 1
            ? link({ person: person.key }, { title: `${name}, ${editions(person.editions)}` }, ...cells)
            : make('div', { title: name }, ...cells);
    };
    const licence = edition.licence?.trim(), readable = /^https?:/.test(licence) && !/null/.test(licence);
    return {
        nodes: [
            closing(back), heading(title, title === edition.title ? null : edition.title),
            facts(letters(edition.letters), span(edition.first, lastYear(edition)), persons(edition.persons)),
            openable ? link({ source: edition.source }, { class: 'go' }, t.entry.open) : make('p', { class: 'shut' }, t.entry.shut),
            chart?.box,
            edition.first !== null && offAxis(edition) ? make('p', { class: 'lost' }, lost(edition.noYear, edition.farYears).join(', ')) : null,
            make('div', { class: 'rows' }, rows.map(row)),
            terms([
                [t.entry.provider, outward(edition.source, edition.provider || edition.source)],
                [t.entry.licence, readable ? outward(licence, licenceOf(licence)) : licenceOf(licence)]
            ])
        ],
        drawn: chart?.draw
    };
}

/** rows: [[edition, letters]]. The ground of a row is the share of these letters in the edition. */
function editionList(rows, state, { hint }) {
    const cut = !state.all && rows.length > SHOWN + 1, rest = cut ? rows.slice(SHOWN) : [];
    const pointing = edition => ({
        pointerenter: () => hint(edition), pointerleave: () => hint(null), focus: () => hint(edition), blur: () => hint(null)
    });
    return make('div', { class: 'list' },
        (cut ? rows.slice(0, SHOWN) : rows).map(([edition, n]) => {
            const node = link({ person: state.person, edition: edition.source }, { on: pointing(edition) },
                make('b', {}, titleOf(edition, t.entry.and)), make('span', {}, span(edition.first, lastYear(edition))),
                make('span', {}, t.entry.share(number(n), number(edition.letters))));
            node.style.setProperty('--part', `${n / edition.letters * 100}%`);
            return node;
        }),
        rest.length ? link({ ...state, all: '1' }, { class: 'rest' },
            `${counted(t.entry.otherEditions, rest.length)}, ${letters(sum(rest, row => row[1]))}`) : null);
}

export const personPanel = (person, rows, state, { hint, back }) => ({
    nodes: [closing(back), heading(person.name), facts(letters(person.letters), editions(rows.length)),
        person.named || rows.length < 2 ? null : link({ source: `${PERSON}${person.key}` }, { class: 'go' }, t.entry.openAll), editionList(rows, state, { hint })]
});

export const undatedPanel = (rows, state, { hint, back }) => ({
    nodes: [
        closing(back), heading(counted(t.entry.offAxis, sum(rows, row => row[1]))),
        facts(...lost(sum(rows, ([e]) => e.noYear), sum(rows, ([e]) => e.farYears)), editions(rows.length)),
        editionList(rows, state, { hint })
    ]
});

export const periodPanel = (from, to, n, { back }) => ({
    nodes: [closing(back), heading(letters(n)), make('p', {}, span(from, to))]
});

/** typed keeps an address that could not be opened, so that it can be corrected. */
export function ownPanel({ openOwn, openAddress, typed, back }) {
    const file = make('input', {
        type: 'file', accept: '.xml,application/xml,text/xml', hidden: true, multiple: true, ariaLabel: t.entry.choose,
        on: { change: () => { if (file.files.length) openOwn(file.files); } }
    });
    const address = make('input', { type: 'url', name: 'address', placeholder: t.entry.address, ariaLabel: t.entry.address, required: true, value: typed });
    return {
        nodes: [
            closing(back), heading(t.entry.own),
            make('div', { id: 'drop' }, button(t.entry.choose, () => file.click(), { class: 'go' }), file, make('p', {}, t.entry.stays)),
            make('form', { id: 'load', on: { submit: event => { event.preventDefault(); openAddress(address.value.trim()); } } },
                address, make('button', {}, t.entry.load)),
            terms([[t.entry.example, link({ source: ARCHIVE }, {}, t.entry.archive)]])
        ]
    };
}

/** What the application itself is made of. */
export const partsUsed = () => [
    [t.entry.coordinates, outward('https://www.geonames.org', 'GeoNames, CC BY 4.0')],
    [t.entry.outlines, outward('https://www.naturalearthdata.com', `Natural Earth, ${t.entry.publicDomain}`)],
    [t.entry.typefaces, 'Inter, Merriweather, OFL 1.1'],
    [t.entry.program, outward('https://d3js.org', 'D3, ISC')]
];

export function sourcesPanel(list, retrieved, { back }) {
    const licences = new Map();
    for (const { licence } of list) licences.set(licenceOf(licence), (licences.get(licenceOf(licence)) ?? 0) + 1);
    return {
        nodes: [closing(back), heading(t.entry.sources), terms([
            [t.entry.letterData, outward('https://correspsearch.net', 'correspSearch')],
            [t.entry.retrieved, dateText(retrieved)],
            ...[...licences].sort((a, b) => b[1] - a[1]).map(([name, n]) => [name, editions(n)]),
            ...partsUsed()
        ])]
    };
}
