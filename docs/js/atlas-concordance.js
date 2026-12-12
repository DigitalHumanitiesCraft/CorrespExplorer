// The concordance is local to this selection of sources. Never modify letter records.
export async function readConcordances(files) {
    const candidates = new Map(), years = new Map(), hashes = [];
    if (!files.length || files.reduce((n,f) => n + f.size, 0) > 16000000) {
        throw Error('Bitte JSON-Dateien mit zusammen höchstens 16 MB auswählen.');
    }
    const invalid = () => { throw Error('Erwartet wird JSON mit records, VIAF-Zuordnungen oder GND-Sterbejahren.'); };
    for (const file of files) {
        const bytes = await file.arrayBuffer();
        let data, text;
        let parsedKeys = -1; // The reviver also visits the root wrapper.
        try {
            text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
            data = JSON.parse(text, function (_, value) {
                if (!Array.isArray(this)) parsedKeys++;
                return value;
            });
        } catch { invalid(); }
        // JSON.parse silently overwrites duplicate keys. Count member names in
        // valid input, consuming entire strings so quoted colons do not count.
        let writtenKeys = 0;
        for (const [token] of text.matchAll(/"(?:\\.|[^"\\])*"\s*:?/g)) {
            if (token.endsWith(':')) writtenKeys++;
        }
        if (writtenKeys !== parsedKeys) throw Error('Doppelte JSON-Schlüssel. Mehrere Ziele bitte als Liste angeben.');
        if (!data?.records || typeof data.records !== 'object' || Array.isArray(data.records)) invalid();
        let links = 0;
        for (const [id, value] of Object.entries(data.records)) {
            if (/^gnd:\d+(?:-?[0-9X])?$/.test(id) && value?.death != null) {
                for (const date of [value.death].flat()) {
                    if (!years.has(id)) years.set(id, new Set());
                    const year = typeof date === 'string' && /^([1-9]\d{3})(?:-\d{2}(?:-\d{2})?)?$/.exec(date);
                    years.get(id).add(year ? Number(year[1]) : null);
                    if (year) links++;
                }
                continue;
            }
            if (!id.startsWith('viaf:')) continue;
            if (!/^viaf:\d+$/.test(id)) invalid();
            for (const rec of [value].flat()) {
                if (!rec || typeof rec !== 'object' || Array.isArray(rec)) invalid();
                if (rec.gnd == null) continue;
                for (const number of [rec.gnd].flat()) {
                    if (typeof number !== 'string' || !/^\d+(?:-?[0-9X])?$/.test(number)) invalid();
                    if (!candidates.has(id)) candidates.set(id, new Set());
                    candidates.get(id).add('gnd:' + number);
                    links++;
                }
            }
        }
        if (!links) invalid();
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        hashes.push([...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join(''));
    }
    const mapping = new Map(), ambiguous = new Set();
    for (const [id, options] of candidates) {
        if (options.size === 1) mapping.set(id, [...options][0]);
        else ambiguous.add(id);
    }
    const deaths = new Map();
    for (const [id, values] of years) {
        if (values.size === 1 && !values.has(null)) deaths.set(id, [...values][0]);
    }
    return { mapping, ambiguous, deaths, hashes: hashes.sort() };
}

export function concordanceControl(state, refresh) {
    const section = document.createElement('details');
    section.className = 'overlap__coverage';
    const title = document.createElement('summary');
    title.textContent = 'VIAF und GND abgleichen';
    const help = document.createElement('p');
    help.textContent = 'Alle Zuordnungsdateien gemeinsam auswählen. Nur VIAF-Kennungen mit genau einem GND-Ziel werden umgerechnet. Bei GND-Einträgen mit death wird das Sterbejahr mit dem Versandjahr verglichen. Die Dateien bleiben im Browser und gelten bis zum Wechsel der Daten oder zum Neuladen.';
    const example = document.createElement('code');
    example.textContent = '{"records":{"viaf:261931943":{"gnd":"118611046"}}}';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.multiple = true;
    input.setAttribute('aria-label', 'Lokale Zuordnungsdateien (JSON)');
    const status = document.createElement('p');
    status.setAttribute('role','status');
    input.onchange = async () => {
        if (!input.files.length) return;
        input.disabled = true;
        try {
            const result = await readConcordances([...input.files]);
            if (!section.isConnected) return;
            state.data = result;
            state.active = result.mapping.size > 0;
            refresh();
        } catch (error) {
            input.value = '';
            status.textContent = error.message;
        } finally {
            input.disabled = false;
        }
    };
    section.append(title, help, example, input, status);
    if (state.data) {
        const remove = document.createElement('button');
        remove.textContent = 'Zuordnung entfernen';
        remove.onclick = () => {
            state.data = null;
            state.active = false;
            refresh();
        };
        section.append(remove);
    }
    return section;
}
