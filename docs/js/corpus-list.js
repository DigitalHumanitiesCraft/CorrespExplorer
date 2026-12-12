import { httpErrorMessage } from './utils.js';

/**
 * Fetch every file a file list names: a JSON document {"files": ["a.xml", …]} with names relative
 * to the list. Shared by the figure and by upload.js, which opens the same edition.
 * @param {string} listPath
 * @param {function(number, number): void} [onProgress]
 * @param {{signal?: AbortSignal, keepPartial?: boolean, onBytes?: function(ArrayBuffer): Promise<void>}} [options]
 * @returns {Promise<{texts: string[], names: string[], skipped: object[]}>}
 */
export async function fetchListedFiles(listPath, onProgress = null, { signal, keepPartial = false, onBytes } = {}) {
    const response = await fetch(listPath, { signal });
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
    const loadedNames = [];
    const skipped = [];
    for (let i = 0; i < names.length; i++) {
        const name = names[i];
        try {
            const fileResponse = await fetch(new URL(encodeURIComponent(name), base), { signal });
            if (!fileResponse.ok) throw new Error(httpErrorMessage(fileResponse.status, fileResponse.statusText));
            const bytes = await fileResponse.arrayBuffer();
            if (onBytes) await onBytes(bytes);
            texts.push(new TextDecoder().decode(bytes));
            loadedNames.push(name);
        } catch (error) {
            signal?.throwIfAborted();
            if (!keepPartial) throw new Error(name + ': ' + error.message, { cause: error });
            skipped.push({ name, reason: error.message });
        }
        if (onProgress && (i % 10 === 0 || i === names.length - 1)) onProgress(i + 1, names.length);
    }
    return { texts, names: loadedNames, skipped };
}
