// Opens the letters of a holding, whatever they come from. Every source goes through the import of the
// published application, so its counting rules hold here too.
import { importCMIF, parseCMIFFiles } from '../../js/cmif-parser.js';
import { failure } from '../../js/utils.js';
import { expandArchive } from './archive.js';
import { openCopy } from './copies.js';
import { PERSON, openPerson } from './joined.js';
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
 * `person:` before an authority record stands for the letters of that person in all editions.
 * `sourceInfo` says which it was. Errors carry a `code`, their words are in de.js and en.js.
 */
export async function openSource(source, { signal, progress = null } = {}) {
    if (source === ARCHIVE) return openArchive(signal);
    if (source.startsWith(PERSON)) return openPerson(source, openSource, { signal, progress });
    if (!/^https?:\/\//i.test(source)) throw failure('scheme', source);
    const copy = await openCopy(source, { signal });
    if (copy) return copy;
    const data = await withPlaces(await importCMIF(source, progress, { signal }));
    data.sourceInfo = { type: 'url', source };
    return data;
}

/** Several files are one holding, for editions with a file for every exchange. Those without letters are named in meta.files.skipped. */
async function joinFiles(files, signal) {
    let data;
    try {
        data = await parseCMIFFiles(files, null, null, { forImport: true, signal });
    } catch (error) {
        signal?.throwIfAborted();
        throw failure('noFiles', error.message);
    }
    // Without a title of their own they are called by their names
    if (/^\d+ Dateien$/.test(data.meta.title)) data.meta.title = '';
    return data;
}

/** Files stay in the browser: they are read here and sent nowhere. */
export async function openFiles(files, { signal } = {}) {
    const data = await withPlaces(files.length > 1 ? await joinFiles(files, signal) : await importCMIF(files[0], null, { signal }));
    // Tells two files apart while the page is open, it stands in no address and in no storage
    data.sourceInfo = { type: 'file', source: OWN_FILE, name: files.map(file => file.name).filter(name => !data.meta.files?.skipped.some(one => one.name === name)).join(', '), identity: files.map(file => `${file.name}|${file.size}|${file.lastModified}`).join('\n') };
    return data;
}
