// Letters the reader keeps, across holdings. They stay in this browser and are sent nowhere. A letter of an
// own file may hold private data, so it is kept in memory only and is gone with the page.
import { safeUrl } from '../../js/utils.js';

const STORED = 'correspexplorer-collection';
const VERSION = 1;
/** With all their data so many letters take up about half of what a browser stores for one site. */
export const LIMIT = 2000;

/** What a kept letter needs to know of its holding, for its link, its licence and the files. */
export function describeHolding({ meta = {}, sourceInfo }) {
    const { type, source, name = '', identity = '', retrieved = null } = sourceInfo;
    const { teiHeader: header } = meta;
    const archive = type === 'archive', own = type === 'file';
    const terms = safeUrl(archive ? header?.licenceTarget : meta.licence?.url);
    const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
    return {
        id: own ? `file:${identity || name}` : source,
        source, type,
        title: clean(archive ? meta.source.replace(/ CMIF$/, '') : meta.title || name),
        address: archive ? safeUrl(header?.cmifUrl) : own ? name : source,
        // Some files name an address of a licence that does not exist, then their word for it counts
        licence: terms && !terms.includes('null') ? terms : clean(meta.licence?.text),
        retrieved: retrieved || (archive ? meta.generated.slice(0, 10) : own ? null : new Date().toISOString().slice(0, 10)),
        meta
    };
}

/** Letters in the holdings they belong to. Those of a person come from several editions, each with its own licence and with
    the name the letter has there. `entries` are pairs of key and letter. */
export function byOrigin(data, entries) {
    if (!data.origins) return [{ data, entries }];
    const groups = new Map();
    for (const [, { origin, file }] of entries) {
        if (!groups.has(file)) groups.set(file, { data: data.origins.get(file), entries: [] });
        groups.get(file).entries.push([origin.key, origin.letter]);
    }
    return [...groups.values()];
}

const isHolding = one => Boolean(one && typeof one.id === 'string' && typeof one.source === 'string' && one.meta && typeof one.meta === 'object'
    && Array.isArray(one.letters) && one.letters.every(entry => Array.isArray(entry) && typeof entry[0] === 'string' && entry[1] && typeof entry[1] === 'object'));

/** @param {{storage?: () => Storage, limit?: number}} [options] - the storage is asked for each time, since it can be refused */
export function createCollection({ storage = () => globalThis.localStorage, limit = LIMIT } = {}) {
    let holdings = new Map();
    let stored = new Set();     // what the browser has kept, by holding and letter
    let foreign = false;        // written by a later version, which must not be overwritten
    const listeners = new Set();
    const mark = (id, key) => `${id}\n${key}`;
    /** Of an open holding, or of one in all() that is named by its id. */
    const idOf = holding => (typeof holding === 'string' ? holding : describeHolding(holding).id);
    const count = () => [...holdings.values()].reduce((sum, one) => sum + one.letters.size, 0);
    const tell = () => { for (const run of [...listeners]) run(); };

    function read() {
        stored = new Set();
        foreign = false;
        let saved = null;
        try { saved = JSON.parse(storage()?.getItem(STORED) ?? 'null'); } catch { /* switched off or damaged: begin empty */ }
        if (saved?.version > VERSION) foreign = true;
        else if (saved?.version === VERSION && Array.isArray(saved.holdings)) {
            for (const { letters, ...holding } of saved.holdings.filter(isHolding)) {
                holdings.set(holding.id, { ...holding, letters: new Map(letters) });
                for (const [key] of letters) stored.add(mark(holding.id, key));
            }
        }
    }

    /** Writes the letters for which `wanted` is true. False where the browser has no room or refuses. */
    function write(wanted) {
        const list = [...holdings.values()].filter(one => one.type !== 'file')
            .map(one => ({ ...one, letters: [...one.letters].filter(([key]) => wanted(mark(one.id, key))) })).filter(one => one.letters.length);
        try {
            if (list.length) storage().setItem(STORED, JSON.stringify({ version: VERSION, holdings: list }));
            else storage().removeItem(STORED);
        } catch { return false; }
        stored = new Set(list.flatMap(one => one.letters.map(([key]) => mark(one.id, key))));
        return true;
    }
    function save() {
        // Without room for all, those already stored stay, less what was taken out
        if (!foreign && !write(() => true)) { const before = stored; write(one => before.has(one)); }
        tell();
    }

    read();
    globalThis.addEventListener?.('storage', event => {
        if (event.key !== STORED && event.key !== null) return;
        // Another tab has changed the collection. What only this page holds stays.
        const before = holdings, kept = stored;
        holdings = new Map();
        read();
        for (const [id, one] of before) {
            const own = [...one.letters].filter(([key]) => !kept.has(mark(id, key)));
            if (!own.length) continue;
            if (!holdings.has(id)) holdings.set(id, { ...one, letters: new Map() });
            for (const [key, letter] of own) holdings.get(id).letters.set(key, letter);
        }
        tell();
    });

    return {
        limit,
        has: (holding, key) => Boolean(holdings.get(idOf(holding))?.letters.has(key)),
        /** `data` is the open holding with its `sourceInfo`, `key` the name of the letter in an address. */
        add(data, key, letter) { return this.addAll(data, [[key, letter]]); },
        /** @returns {{added: number, refused: number}} `refused` counts the letters beyond the limit */
        addAll(data, entries) {
            const holding = describeHolding(data), known = holdings.get(holding.id)?.letters;
            const fresh = new Map(entries.filter(([key]) => !known?.has(key)));
            const taken = [...fresh].slice(0, Math.max(0, limit - count()));
            if (taken.length) {
                if (!known) holdings.set(holding.id, { ...holding, letters: new Map() });
                for (const [key, letter] of taken) holdings.get(holding.id).letters.set(key, letter);
                save();
            }
            return { added: taken.length, refused: fresh.size - taken.length };
        },
        remove(holding, key) {
            const id = idOf(holding), letters = holdings.get(id)?.letters;
            if (!letters?.delete(key)) return false;
            if (!letters.size) holdings.delete(id);
            save();
            return true;
        },
        count,
        /** The holdings in the order they were first used. `stored` says whether a letter outlives the page. */
        all: () => [...holdings.values()].map(({ letters, ...one }) => ({
            ...one, letters: [...letters].map(([key, letter]) => ({ key, letter, stored: stored.has(mark(one.id, key)) }))
        })),
        clear() { holdings = new Map(); save(); },
        /** @returns {function(): void} ends the subscription */
        subscribe(run) { listeners.add(run); return () => listeners.delete(run); }
    };
}

export const collection = createCollection();
