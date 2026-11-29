import { axisYear, letterRecipients, letterSenders, personKey } from './utils.js';

const getPerson = person => ({ key: personKey(person), name: person?.name });
const getRecord = record => record;
const pairKey = (first, second) => JSON.stringify(first < second ? [first, second] : [second, first]);

/** Index original records by correspondence, year, and recorded roles.
 * The caller supplies participant identity within its collection or workspace.
 * Object identity keeps independently supplied edition records distinct even if their local IDs agree.
 */
export function indexExchanges(records, { identify = getPerson, letterOf = getRecord, pairs } = {}) {
    const requested = pairs && new Set(pairs.map(([first, second]) => pairKey(first, second)));
    const index = new Map();
    for (const record of new Set(records)) {
        const letter = letterOf(record);
        const senders = letterSenders(letter).map(person => identify(person, record)).filter(person => person?.key);
        const recipients = letterRecipients(letter).map(person => identify(person, record)).filter(person => person?.key);
        const roles = new Map();
        for (const sender of senders) {
            for (const recipient of recipients) {
                if (sender.key === recipient.key) continue;
                const forward = sender.key < recipient.key;
                const key = pairKey(sender.key, recipient.key);
                if (requested && !requested.has(key)) continue;
                if (!index.has(key)) {
                    const people = forward ? [sender, recipient] : [recipient, sender];
                    index.set(key, { key, people, count: 0, years: new Map() });
                }
                const direction = roles.get(key) || new Set();
                direction.add(forward ? 'forward' : 'reverse');
                roles.set(key, direction);
            }
        }
        if (!roles.size) continue;
        const year = axisYear(letter);
        for (const [key, direction] of roles) {
            const exchange = index.get(key);
            if (!exchange.years.has(year)) exchange.years.set(year, { rows: [], forward: 0, reverse: 0, both: 0 });
            const bucket = exchange.years.get(year);
            bucket.rows.push(record);
            bucket[direction.size === 2 ? 'both' : direction.values().next().value]++;
            exchange.count++;
        }
    }
    return index;
}

/** Read the buckets with forward measured from the caller's first participant. */
export function exchangeYears(index, first, second) {
    const years = index.get(pairKey(first, second))?.years || new Map();
    if (first < second) return years;
    return new Map([...years].map(([year, bucket]) => [
        year, { ...bucket, forward: bucket.reverse, reverse: bucket.forward }
    ]));
}
