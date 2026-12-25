// The letters of one person from all editions that have them, opened as one holding. A letter keeps its edition,
// whose name, licence and address belong to it wherever it is shown, kept or saved.
import { mergeDatasets } from '../../js/cmif-parser.js';
import { failure, letterRecipients, letterSenders, parseAuthorityRef } from '../../js/utils.js';
import { letterKeys } from './explorer-model.js';
import { loadModel } from './entry-model.js';
import { openHolding } from './holding.js';

/** Stands in an address before the authority record of the person. */
export const PERSON = 'person:';
/** So many editions are read at once. */
const AT_ONCE = 6;

/** As the index of the editions writes an address, preprocessing/count_cmif_directory.py. */
const plain = address => address.trim().split(' ')[0].replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
/** Whether a party of a letter is the person of a record. */
function isRecord(record) {
    const { type, id } = parseAuthorityRef(`https://${record}`);
    return party => (type === 'unknown' ? Boolean(party?.rawRef) && plain(party.rawRef) === record : party?.authority === type && party.id === id);
}
/** A record the import does not know as an authority is written in several ways, which would be several persons. */
function underOneName(letter, record, isPerson, edition) {
    const same = party => (isPerson(party) && !party.id ? { ...party, localRef: `https://${record}` }
        // The same short number means another person in another edition
        : party?.localRef?.startsWith('#') ? { ...party, localRef: edition + party.localRef } : party);
    const { sender, senders, recipient, recipients } = letter;
    return { ...letter, sender: same(sender), recipient: same(recipient), ...(senders && { senders: senders.map(same) }), ...(recipients && { recipients: recipients.map(same) }) };
}

/** `open(source)` reads an edition, `progress(read, all)` is told after each. An edition that cannot be read is named in meta.files.skipped. */
export async function openPerson(source, open, { signal, progress } = {}) {
    const key = source.slice(PERSON.length), model = await loadModel(), person = await model.person(key);
    if (!person || person.named) throw failure('noLetters', source);
    const isPerson = isRecord(key), list = person.list.map(([one]) => one), read = new Map(), skipped = [];
    const next = list.values();
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        for (const one of next) {
            try {
                read.set(one, await open(one, { signal }));
            } catch (error) {
                signal?.throwIfAborted();
                console.warn(error);
                skipped.push({ name: model.edition(one).title, reason: error.message });
            }
            progress?.(read.size + skipped.length, list.length);
        }
    }));
    const origins = new Map(), parts = [];
    for (const one of list.filter(source => read.has(source))) {
        const data = read.get(one), keys = letterKeys(openHolding(data)), own = [];
        data.letters.forEach((letter, i) => {
            if (![...letterSenders(letter), ...letterRecipients(letter)].some(isPerson)) return;
            own.push({ ...underOneName(letter, key, isPerson, one), file: one, origin: { key: keys[i], letter } });
        });
        if (!own.length) continue;
        parts.push({ meta: data.meta, letters: own });
        origins.set(one, { meta: data.meta, sourceInfo: data.sourceInfo, count: own.length });
    }
    if (!parts.length) throw failure(skipped.length ? 'noEditions' : 'noLetters', source);
    // Equal shelfmarks of two editions are no sign of one letter, so nothing is merged across them
    const { letters, indices, meta } = mergeDatasets(parts, { total: list.length, skipped, origins: [] }, false);
    return {
        letters, indices, origins,
        meta: { title: person.name, publishers: [], editors: [], files: meta.files, date_range: meta.date_range, uncertainty: meta.uncertainty },
        sourceInfo: { type: 'person', source }
    };
}
