// Keep uploads in the current tab. Small datasets retain the existing JSON format.
const KEY = 'cmif-data';
const PREFIX = 'gzip:';

export async function saveDataset(data, signal) {
    const json = JSON.stringify(data);
    signal?.throwIfAborted();
    try {
        sessionStorage.setItem(KEY, json);
        return;
    } catch (error) {
        if (error.name !== 'QuotaExceededError' || !globalThis.CompressionStream ||
            !globalThis.DecompressionStream) throw error;
    }

    // Replace the previous upload only after compression succeeds.
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    signal?.throwIfAborted();
    sessionStorage.setItem(KEY, PREFIX + btoa(binary));
}

export async function readDataset() {
    const value = sessionStorage.getItem(KEY);
    if (!value) return null;
    if (!value.startsWith(PREFIX)) return JSON.parse(value);
    const bytes = Uint8Array.from(atob(value.slice(PREFIX.length)), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).json();
}
