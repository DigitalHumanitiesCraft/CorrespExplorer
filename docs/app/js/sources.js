// Opens the letters of a holding, whatever they come from. Every source goes through the import of the
// published application, so its counting rules hold here too.
import { importCMIF } from '../../js/cmif-parser.js';
import { failure } from '../../js/utils.js';
import { expandArchive } from './archive.js';
import { openCopy } from './copies.js';
import { withPlaces } from './places.js';

/** The holding that ships with the application, by the name it has in an address. */
export const ARCHIVE = 'schuchardt';
/** Stands in the address for a file of the reader, which no link can carry. */
export const OWN_FILE = 'file';
const ARCHIVE_FILE = new URL('../../data/hsa-compact.json', import.meta.url);

async function openArchive(signal) {
    const response = await fetch(ARCHIVE_FILE, { signal });
    if (!response.ok) throw failure('http', `HTTP ${response.status}`, { status: response.status });
    const data = await withPlaces(expandArchive(await response.json()));
    data.sourceInfo = { type: 'archive', source: ARCHIVE };
    return data;
}

/**
 * The letters of a source: the archive, an edition listed by correspSearch, or any web address of a CMIF
 * file or a correspSearch query. A copy is used only where the edition's own server refuses the browser.
 * `sourceInfo` says which it was. Errors carry a `code`, their words are in de.js and en.js.
 */
export async function openSource(source, { signal, progress = null } = {}) {
    if (source === ARCHIVE) return openArchive(signal);
    if (!/^https?:\/\//i.test(source)) throw failure('scheme', source);
    const copy = await openCopy(source, { signal });
    if (copy) return copy;
    const data = await withPlaces(await importCMIF(source, progress, { signal }));
    data.sourceInfo = { type: 'url', source };
    return data;
}

/** A file stays in the browser: it is read here and sent nowhere. */
export async function openFile(file, { signal } = {}) {
    const data = await withPlaces(await importCMIF(file, null, { signal }));
    // Tells two files apart while the page is open, it stands in no address and in no storage
    data.sourceInfo = { type: 'file', source: OWN_FILE, name: file.name, identity: `${file.name}|${file.size}|${file.lastModified}` };
    return data;
}
