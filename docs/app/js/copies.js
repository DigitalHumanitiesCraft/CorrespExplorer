// Copies of editions whose own server refuses a page on another site. preprocessing/
// build_edition_copies.py packs them unchanged, so they pass through the same import as any file.
import { importCMIF } from '../../js/cmif-parser.js';
import { withPlaces } from './places.js';

const FOLDER = new URL('../data/editions/', import.meta.url);
let index;

async function read(name, signal) {
    const response = await fetch(new URL(name, FOLDER), { signal });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response;
}

/** The copies by the address of their edition. Empty where the application ships without copies. */
export function copies() {
    index ??= read('index.json').then(response => response.json()).then(
        ({ retrieved, copies: list }) => new Map(list.map(copy => [copy.source, { ...copy, retrieved }])),
        () => new Map()
    );
    return index;
}

/** The letters of a copy, with its source and the day of the copy, or null when there is none. */
export async function openCopy(source, { signal } = {}) {
    const copy = (await copies()).get(source);
    if (!copy) return null;
    const packed = await read(copy.file, signal);
    const xml = await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).text();
    const data = await importCMIF(xml.replace(/^\uFEFF/, ''), null, { signal });
    data.sourceInfo = { type: 'copy', source, retrieved: copy.retrieved };
    return withPlaces(data);
}
