import { foldText } from './utils.js';

let loading;

function words(text) {
    return foldText(text).match(/[\p{L}\p{N}]+/gu) || [];
}

function indexEntry(entry) {
    if (typeof entry?.title !== 'string' || !entry.title.trim() || typeof entry.source !== 'string') return null;
    try {
        const source = new URL(entry.source);
        if (!['http:', 'https:'].includes(source.protocol) || source.username || source.password) return null;
    } catch {
        return null;
    }
    const provider = typeof entry.provider === 'string' ? entry.provider : '';
    const titleSearch = words(entry.title).join(' ');
    const providerSearch = words(provider).join(' ');
    return { title: entry.title, provider, source: entry.source, titleSearch, providerSearch };
}

export function openCatalogueIndex() {
    if (!loading) {
        loading = fetch(new URL('../data/atlas/catalog.json', import.meta.url)).then(async response => {
            if (!response.ok) throw new Error('Der Katalog ist gerade nicht verfügbar.');
            const data = await response.json();
            if (!Array.isArray(data.entries)) throw new Error('Das Bestandsverzeichnis fehlt.');
            return { retrieved: data.retrieved, entries: data.entries.map(indexEntry).filter(Boolean) };
        }).catch(error => {
            loading = null;
            throw error;
        });
    }
    return loading;
}

export function searchCatalogueIndex(entries, query) {
    const tokens = words(query);
    if (!tokens.length) return query.trim() ? [] : entries;
    const matches = entry => tokens.every(token => entry.titleSearch.includes(token) || entry.providerSearch.includes(token));
    const phrase = tokens.join(' ');
    const rank = title => {
        if (title === phrase) return 0;
        if (title.startsWith(phrase)) return 1;
        if (title.includes(phrase)) return 2;
        return tokens.every(token => title.includes(token)) ? 3 : 4;
    };
    return entries.filter(matches).sort((first, second) => rank(first.titleSearch) - rank(second.titleSearch));
}
