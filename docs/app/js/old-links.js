// Turns an address of the published application into one of this application. The published pages stay as
// they are until the release, then their redirects call fromOldAddress().
import { parseAuthorityRef, safeUrl } from '../../js/utils.js';
import { ARCHIVE } from './sources.js';

const ARCHIVE_FILE = 'data/hsa-letters.json';
/** The person on one side of nearly every letter of the archive, by VIAF number. */
const SCHUCHARDT = '261931943';
const API = 'https://correspsearch.net/api/';
/** The page briefwechsel.html always compared Lacombe and Urquijo. */
const PAIR = ['34446283', '18030027'];
/** The examples of the retired atlas. Its three exchanges around Humboldt are editions of the entry. */
const EXAMPLES = {
    hsa: { source: ARCHIVE },
    triangle: { person: 'd-nb.info/gnd/118554700' },
    schoenbach: { source: 'https://raw.githubusercontent.com/acdh-oeaw/schoenbach/main/cmif_schoenbach.xml' },
    'schoenbach-comparison': { source: ARCHIVE, person: '7520092' }
};
const ATLAS_YEARS = ['1859', '1927'];
const PAGES = ['index.html', 'start.html', 'explore.html', 'compare.html', 'briefwechsel.html', 'wissenskorb.html', 'atlas.html'];

// A figure of the same letters, where nothing it is about is chosen yet
const FIGURES = {
    persons: 'persons', network: 'persons', 'mentions-flow': 'persons', comparison: 'persons', exchanges: 'persons', connections: 'persons',
    places: 'map', map: 'map', 'place-years': 'map', spacetime: 'map', space: 'map', topics: 'topics'
};
/** Choices without a counterpart here, whatever their value. */
const WITHOUT = ['precise', 'known', 'located', 'search'];
const ATLAS_WITHOUT = ['receiving', 'series', 'dateReading', 'pair', 'comparePair', 'open'];
const CHOICES = ['yearMin', 'yearMax', 'year', 'undated', 'langs', 'person', 'partner', 'mention', 'subject', 'place', 'receiving', 'feat', 'letter', 'day',
    'calendarYear', 'calendarDay', 'compareA', 'compareB', 'compareC', 'compareYear', 'placeDetail', ...WITHOUT];

const isoDay = date => date.toISOString().slice(0, 10);
const lastOfMonth = month => isoDay(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)));
const placeKey = key => key?.replace(/^name:/, '') || null;
const list = text => [...new Set((text || '').split(',').filter(Boolean))];

/** First and last day of "1913", "1913-02" or "1913-02-04", or null. */
function days(text) {
    if (/^\d{1,4}$/.test(text || '')) { const year = text.padStart(4, '0'); return [`${year}-01-01`, `${year}-12-31`]; }
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(text || '')) return [`${text}-01`, lastOfMonth(text)];
    const date = /^\d{4}-\d{2}-\d{2}$/.test(text || '') ? new Date(text) : null;
    return date && !Number.isNaN(date.getTime()) && isoDay(date) === text ? [text, text] : null;
}

/** The choice as it grows. Several periods narrow each other, as the filters of the published pages did. */
class Choice {
    lost = new Set();
    parameters = {};
    period = null;

    lose(params, ...names) { for (const name of names) if (params.get(name)) this.lost.add(name); }

    within(period, ...names) {
        const [from, to] = period && this.period ? [[this.period[0], period[0]].sort()[1], [this.period[1], period[1]].sort()[0]] : period || [];
        if (!period || from > to || this.parameters.undated) for (const name of names) this.lost.add(name);
        else this.period = [from, to];
    }

    close() {
        if (!this.period) return;
        let [start, end] = this.period;
        if (start.endsWith('-01-01') && end.endsWith('-12-31')) [start, end] = [start.slice(0, 4), end.slice(0, 4)];
        else if (start.endsWith('-01') && end === lastOfMonth(end.slice(0, 7))) [start, end] = [start.slice(0, 7), end.slice(0, 7)];
        Object.assign(this.parameters, { start, end: end === start ? null : end });
    }
}

/** The person nearly all letters of a source are from or to, as far as the address of the source says so. */
function centreOf(source) {
    if (source === ARCHIVE) return SCHUCHARDT;
    const asked = source?.startsWith(API) ? new URL(source).searchParams.getAll('s') : [];
    return asked.length === 1 && !asked[0].includes(',') ? parseAuthorityRef(asked[0])?.id ?? null : null;
}

/** Letters of an own file cannot be named by an address, so the reader is led to where files are opened. */
const ownFile = (params, names) => ({ parameters: { show: 'own' }, lost: ['source', ...names.filter(name => params.get(name))] });

function readTime(choice, params) {
    const feat = list(params.get('feat'));
    const plain = params.get('undated') !== '1' && feat.includes('undated');
    if (params.get('undated') === '1' || plain) choice.parameters.undated = 1;
    if (feat.length > (plain ? 1 : 0)) choice.lost.add('feat');
    const [first, last] = ['yearMin', 'yearMax'].map(name => params.get(name));
    // One end alone never was a filter
    if (/^\d+$/.test(first || '') && /^\d+$/.test(last || '')) choice.within(Number(first) <= Number(last) && days(first) && days(last) ? [days(first)[0], days(last)[1]] : null, 'yearMin', 'yearMax');
    if (params.get('year')) choice.within(days(params.get('year')), 'year');
}

function readExplorer(params, source) {
    const choice = new Choice(), { parameters } = choice;
    const view = params.get('view') || 'overview';
    readTime(choice, params);
    if (view === 'letters' && params.get('day')) {
        choice.within(days(params.get('day')), 'day');
        if (['from', 'to'].includes(params.get('dayDirection'))) parameters.direction = params.get('dayDirection');
    }
    if (view === 'activity') {
        const day = params.get('calendarDay') || '', week = day.match(/^week-(\d{4}-\d{2}-\d{2})$/)?.[1];
        if (/^\d{4}$/.test(params.get('calendarYear') || '')) choice.within(days(params.get('calendarYear')), 'calendarYear');
        if (day) choice.within(week && days(week) ? [week, isoDay(new Date(Date.parse(week) + 6 * 86400000))] : days(day), 'calendarDay');
    }

    const centre = centreOf(source), person = params.get('person'), partner = params.get('partner');
    if (person) {
        parameters.person = [person === centre && partner ? partner : person];
        // Without a known centre the page decides, once it has the letters
        if (partner && partner !== person && ![person, partner].includes(centre)) { if (centre) choice.lost.add('partner'); else parameters.with = partner; }
    }
    parameters.mentions = params.get('mention');
    parameters.topic = params.get('subject');
    const place = placeKey(params.get('place')) || (view === 'places' ? placeKey(params.get('placeDetail')) : null);
    if (place) parameters.place = [place];
    // The places of receipt are the ends of ways here
    if (params.get('receiving')) parameters.route = [`~${placeKey(params.get('receiving'))}`];
    if (params.has('langs')) {
        parameters['letter-language'] = list(params.get('langs'));
        if (!parameters['letter-language'].length) choice.lost.add('langs');
    }

    if (view === 'comparison') {
        const mode = params.get('compareMode');
        const sides = ['compareA', 'compareB', 'compareC'].filter(name => params.get(name));
        if (mode === 'periods') {
            const [from, to] = (params.get('compareA') || '').split('-');
            if (sides.length) choice.within(days(from) && days(to) ? [days(from)[0], days(to)[1]] : null, sides[0]);
            choice.lose(params, ...sides.slice(1));
        } else {
            const key = mode === 'places' ? 'place' : 'person';
            const values = sides.map(name => placeKey(params.get(name))).filter(value => value !== centre);
            // A chosen person or place beside the comparison held for all its sides
            if (parameters[key]) choice.lose(params, ...sides); else if (values.length) parameters[key] = values;
        }
        if (params.get('compareYear')) choice.within(days(params.get('compareYear')), 'compareYear');
    }

    choice.lose(params, ...WITHOUT);
    if (params.get('placeRole') === 'received' && !parameters.route) choice.lost.add('placeRole');
    // A ranking by mentions is not offered
    if (view === 'mentions-flow' && !person && !parameters.mentions) choice.lost.add('view');
    if (params.get('variant') === 'mentions') choice.lost.add('variant');
    choice.close();
    parameters.letter = params.get('letter');
    finish(parameters, view, view === 'letters' || view === 'chronik' || params.get('drawer') === '1');
    return { parameters: { source, ...parameters }, lost: [...choice.lost] };
}

/** The figure to be opened large, or the list, where the choice does not already lead to the letters. */
function finish(parameters, view, letters) {
    const figure = FIGURES[view];
    const taken = { persons: parameters.person || parameters.mentions, map: parameters.place, topics: parameters.topic };
    const chosen = ['person', 'mentions', 'topic', 'place', 'route', 'letter-language', 'direction', 'start', 'undated'].some(key => [parameters[key]].flat().some(Boolean));
    if (parameters.letter) return;
    if (letters) { if (!chosen) parameters.list = 1; }
    else if (figure && !taken[figure]) parameters.view = figure;
}

function readAtlas(params) {
    const source = params.get('source'), example = params.get('dataset');
    if (params.get('import')) return { parameters: ['catalog', 'people'].includes(params.get('import')) ? {} : { show: 'own' }, lost: params.get('q') ? ['q'] : [] };
    const start = source?.startsWith(API) ? { source } : EXAMPLES[example || (source || !params.get('view') ? '' : 'hsa')];
    if (!start) return source || example ? ownFile(params, []) : { parameters: {}, lost: [] };
    const choice = new Choice(), { parameters } = choice;
    Object.assign(parameters, start.person && { person: [start.person] });
    const names = ['from', 'to', 'day', 'month', 'collectionYear', 'year', 'place', 'comparePlace', 'geo', 'mention', 'topic', 'language', 'sender', 'recipient', 'record'];
    // The entry and the examples made of several files have no letters to choose from
    if (!start.source) {
        choice.lose(params, ...names, ...ATLAS_WITHOUT);
        return { parameters: start, lost: [...choice.lost] };
    }
    const [from, to] = [params.get('from'), params.get('to')];
    // The atlas wrote its whole period into every address
    if (from && to && !(example === 'hsa' && from <= ATLAS_YEARS[0] && to >= ATLAS_YEARS[1])) {
        choice.within(days(from) && days(to) ? [days(from)[0], days(to)[1]] : null, 'from', 'to');
    }
    for (const name of ['month', 'day', ...(params.get('view') === 'collections' ? ['collectionYear'] : []), ...(params.get('geo') ? ['year'] : [])]) {
        if (params.get(name)) choice.within(days(params.get(name)), name);
    }
    const places = ['place', 'comparePlace'].map(name => placeKey(params.get(name))).filter(Boolean), geo = params.get('geo');
    if (geo && places.length && !places.includes(geo)) choice.lost.add('geo');
    else if (geo || places.length) parameters.place = geo ? [geo] : places;
    parameters.mentions = params.get('mention');
    parameters.topic = params.get('topic');
    if (params.get('language')) parameters['letter-language'] = [params.get('language')];
    const centre = centreOf(start.source);
    for (const [name, own, other] of [['sender', 'from', 'to'], ['recipient', 'to', 'from']]) {
        const key = params.get(name);
        if (!key) continue;
        // Without a central person a side cannot be named from outside
        if (!centre || (parameters.direction && parameters.direction !== (key === centre ? own : other)) || (key !== centre && parameters.person)) choice.lost.add(name);
        if (key !== centre && !parameters.person) parameters.person = [key];
        if (centre) parameters.direction ??= key === centre ? own : other;
    }
    choice.lose(params, ...ATLAS_WITHOUT);
    choice.close();
    if (start.source === ARCHIVE) parameters.letter = params.get('record');
    else choice.lose(params, 'record');
    finish(parameters, params.get('view') || '', false);
    return { parameters: { source: start.source, ...parameters }, lost: [...choice.lost] };
}

/** A shared basket. An address names all letters of its persons or of its places, or one letter. */
function readBasket(params, source) {
    const decode = part => { try { return params.get('basket_v') === '2' ? decodeURIComponent(part) : part; } catch { return part; } };
    const [letters, persons, places] = ['basket_letters', 'basket_persons', 'basket_places'].map(name => list(params.get(name)).map(decode));
    const parameters = { source }, lost = [];
    if (persons.length) parameters.person = persons;
    else if (places.length) parameters.place = places;
    else if (letters.length === 1) [parameters.letter] = letters;
    else if (!letters.length) parameters.collected = 1;
    if (persons.length && places.length) lost.push('basket_places');
    if (letters.length && !parameters.letter) lost.push('basket_letters');
    return { parameters, lost, letters };
}

/** Where the letters of an address come from: a source of this application, null for none, or undefined for one it cannot open. */
function sourceOf(params) {
    const [kind, ...rest] = (params.get('basket_dataset') || '').split(':'), named = rest.join(':');
    const file = params.get('json') ?? (kind === 'preprocessed' ? named : null);
    if (file !== null) return file.replace(/^\.\//, '') === ARCHIVE_FILE ? ARCHIVE : undefined;
    if (params.has('files') || kind === 'file') return undefined;
    const query = params.get('cs') ?? (named || null);
    if (query === null) return null;
    return (params.has('cs') ? query.startsWith(API) : safeUrl(query)) ? query : undefined;
}

function read(page, params) {
    if (page === 'compare.html') return { parameters: {}, lost: [] };
    if (page === 'atlas.html') return readAtlas(params);
    if (page === 'briefwechsel.html') {
        const choice = new Choice();
        choice.parameters.person = PAIR;
        if (params.get('year')) choice.within(days(params.get('year')), 'year');
        choice.close();
        return { parameters: { source: ARCHIVE, ...choice.parameters }, lost: [...choice.lost] };
    }
    const source = sourceOf(params);
    if (source === undefined) return ownFile(params, [...CHOICES, 'basket_letters', 'basket_persons', 'basket_places']);
    if (page === 'wissenskorb.html') return readBasket(params, source);
    const asked = ['view', 'drawer', ...CHOICES].some(name => params.has(name));
    if (page !== 'explore.html') {
        // The start pages opened the archive whenever nothing else was named
        if (!source && !asked) return params.has('dataset') ? readAtlas(params) : { parameters: {}, lost: [] };
        return readExplorer(params, source || ARCHIVE);
    }
    // Without a source these were letters another tab held, or nothing and then the archive
    return !source && asked ? ownFile(params, CHOICES) : readExplorer(params, source || ARCHIVE);
}

/**
 * @param {string} address of a page of the published application, absolute or relative
 * @returns {{to: string, lost: string[], letters: string[]}|null} `to` is the query of docs/app/. `lost` names
 *   the parameters of the old address that decided which letters were shown and have no counterpart,
 *   "source" where the letters themselves were an own file. How a view was drawn is not reported. `letters` are
 *   the letters of a shared basket, which no address can name. Null for a page without a successor.
 */
export function fromOldAddress(address) {
    const { pathname, searchParams } = new URL(address, 'https://digitalhumanitiescraft.github.io/CorrespExplorer/');
    const page = pathname.split('/').at(-1) || 'index.html';
    if (!PAGES.includes(page)) return null;
    const { parameters, lost, letters = [] } = read(page, searchParams);
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(parameters)) for (const one of [value].flat()) if (one !== null && one !== undefined) search.append(key, one);
    return { to: `?${search}`, lost, letters };
}
