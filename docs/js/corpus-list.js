import { httpErrorMessage } from './utils.js';

/**
 * Fetch every file a file list names: a JSON document {"files": ["a.xml", …]} with names relative
 * to the list. Shared by the figure and by upload.js, which opens the same edition.
 * @param {string} listPath
 * @param {function(number, number): void} [onProgress]
 * @returns {Promise<{texts: string[], names: string[]}>}
 */
export async function fetchListedFiles(listPath, onProgress = null) {
    const response = await fetch(listPath);
    if (!response.ok) throw new Error(httpErrorMessage(response.status, response.statusText));
    const list = await response.json();
    const names = list?.files;
    if (!Array.isArray(names) || names.length === 0) throw new Error('Die Dateiliste nennt keine XML-Dateien.');
    for (const name of names) {
        // A manifest entry is one filename in the manifest directory, including Unicode and spaces.
        if (typeof name !== 'string' || !/^[^/\\:\x00-\x1f\x7f]+\.xml$/iu.test(name)) {
            throw new Error('Die Dateiliste enthält einen ungültigen XML-Dateinamen.');
        }
    }
    const base = new URL('.', response.url);
    const texts = [];
    for (let i = 0; i < names.length; i++) {
        const fileResponse = await fetch(new URL(encodeURIComponent(names[i]), base));
        if (!fileResponse.ok) throw new Error(names[i] + ': ' + httpErrorMessage(fileResponse.status, fileResponse.statusText));
        texts.push(await fileResponse.text());
        if (onProgress && (i % 10 === 0 || i === names.length - 1)) onProgress(i + 1, names.length);
    }
    return { texts, names };
}
