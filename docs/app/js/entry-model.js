// The editions listed by correspSearch, the people they belong to, and the search in both.
// preprocessing/build_entry.py writes the data. An edition is named by the address of its file.
const FOLDER = new URL('../data/entry/', import.meta.url);
const RULER = /Herzog|König|Kaiser|Kronprinz|Bischof|Kurfürst|Graf\b|Fürst|^geb\./;

async function json(name) {
    const response = await fetch(new URL(name, FOLDER));
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response.json();
}

/** Umlauts and accents folded, so that "goethe" and "Göthe" or "Chezy" and "Chézy" meet. */
export const fold = text => text.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/\p{M}/gu, '');
const wordsOf = text => ` ${fold(text).replace(/[^\p{L}\p{N}]+/gu, ' ')}`;

/** "Goethe, Johann Wolfgang von" as "Johann Wolfgang von Goethe"; titles of rulers stay as they are. */
export function natural(name) {
    const plain = name.replace(/^Kf\. /, 'Kurfürst ').replace(/\s*\([^)]*\)|\s*\[[^\]]*\]/g, '').trim() || name;
    const parts = plain.split(',').map(part => part.trim()).filter(Boolean);
    if (parts.length === 2 && !RULER.test(parts[1])) return `${parts[1]} ${parts[0]}`;
    return parts.join(', ');
}

/** File names as titles become the two correspondents or lose their underscores. */
export function titleOf(edition, and) {
    if (!edition.title.includes('_')) return edition.title;
    if (edition.persons === 2 && edition.main.length === 2) {
        return `${natural(edition.main[0][0])} ${and} ${natural(edition.main[1][0])}`;
    }
    return edition.title.replace(/_/g, ' ');
}

export const lastYear = edition => edition.first === null ? null : edition.first + edition.years.length - 1;
export const offAxis = edition => edition.noYear + edition.farYears;

/** A person in an address. One known only by name is meant within the edition named beside it. */
export const keyOf = (key, name) => key || `name:${name}`;

/** Builds the model from the content of editions.json and stage.json. `readPersons` gives persons.json. */
export function createModel({ editions, unavailable, retrieved }, stage, readPersons) {
    const bySource = new Map(editions.map(edition => [edition.source, edition]));
    const first = editions.reduce((year, e) => e.first === null ? year : Math.min(year, e.first), Infinity);
    const last = editions.reduce((year, e) => Math.max(year, lastYear(e) ?? year), -Infinity);

    const people = stage.people.map((person, i) => {
        // What the person wrote lies above what came in, where editions separate the two
        const wrote = ({ main: [[, letters, written]] }) => written / letters;
        const list = person.editions.map(source => bySource.get(source)).sort((a, b) => wrote(b) - wrote(a));
        const years = new Uint32Array(last - first + 1);
        for (const edition of list) edition.years.forEach((n, k) => { years[edition.first + k - first] += n; });
        const from = years.findIndex(Boolean), to = years.findLastIndex(Boolean);
        return {
            ...person, i, list,
            letters: list.reduce((n, e) => n + e.letters, 0),
            from: from < 0 ? null : from + first,
            to: to < 0 ? null : to + first,
            /** Letters of one year. */
            at: year => years[year - first] || 0
        };
    });
    const ownerOf = new Map(people.flatMap(person => person.editions.map(source => [source, person])));

    let persons;
    /** All persons are many, so they are loaded for a search only. */
    const everybody = () => persons ??= readPersons().then(({ sources, persons: rows }) => rows.map(([key, name, ...list]) => ({
        key: keyOf(key, name), named: !key, name: natural(name), written: name,
        list: list.map(([number, letters]) => [sources[number], letters]),
        letters: list.reduce((n, entry) => n + entry[1], 0),
        words: wordsOf(`${name} ${natural(name)}`)
    }))).catch(error => { persons = null; throw error; });

    const titles = editions.map(edition => ({ edition, words: wordsOf(`${edition.title} ${edition.provider}`) }))
        .sort((a, b) => b.edition.letters - a.edition.letters);
    const missing = unavailable.map(file => ({ file, words: wordsOf(`${file.title} ${file.provider}`) }));

    return {
        editions, unavailable, retrieved, people, links: stage.links, ownerOf, first, last, everybody,
        edition: source => bySource.get(source) ?? null,

        /** The person of an address, or null. A name counts only within the edition it stands in. */
        async person(key, source = null) {
            const found = (await everybody()).find(person => person.key === key
                && (person.named ? person.list[0][0] === source : true));
            return found ?? null;
        },

        lettersIn(from, to) {
            let sum = 0;
            for (const person of people) for (let year = from; year <= to; year++) sum += person.at(year);
            return sum;
        },

        /** "1848", "1780-1820" or "1780 bis 1820" within the years of the letters, else null. */
        period(text) {
            const match = text.trim().match(/^(\d{4})(?:\s*(?:-|–|bis|to)\s*(\d{4}))?$/);
            if (!match) return null;
            const from = Number(match[1]), to = Number(match[2] ?? match[1]);
            return from <= to && to >= first && from <= last ? [Math.max(from, first), Math.min(to, last)] : null;
        },

        async search(text) {
            const asked = wordsOf(text).split(' ').filter(Boolean);
            if (!asked.length) return { persons: [], editions: [], missing: [] };
            const fits = entry => asked.every(word => entry.words.includes(` ${word}`));
            return {
                persons: (await everybody()).filter(fits),
                editions: titles.filter(fits).map(entry => entry.edition),
                missing: missing.filter(fits).map(entry => entry.file)
            };
        }
    };
}

let loaded;
/** The model of the shipped data, read once. A failure is not kept, so the next step tries again. */
export function loadModel() {
    loaded ??= Promise.all([json('editions.json'), json('stage.json')])
        .then(([data, stage]) => createModel(data, stage, () => json('persons.json')))
        .catch(error => { loaded = null; throw error; });
    return loaded;
}
