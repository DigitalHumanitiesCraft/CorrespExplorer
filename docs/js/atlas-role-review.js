// Preserve the original records and mark only the disputed role in each letter.
import { personAuthority } from './utils.js';

export function authorityKey(person) {
    const ref = personAuthority(person);
    const scheme = ref?.authority?.toLowerCase();
    const id = String(ref?.id ?? '').trim();
    if (person.isOrganization || person.precision === 'unknown' || !['gnd', 'viaf'].includes(scheme) || !id) return null;
    return scheme + ':' + id;
}

export function reviewRoles(records, mapping, deaths) {
    const blocked = new Map(), findings = [];
    for (const row of records) {
        const parties = [];
        for (const role of ['senders', 'recipients']) {
            for (const person of row[role] ?? []) {
                const original = authorityKey(person);
                if (original) parties.push({role, original, key: mapping?.get(original) ?? original});
            }
        }
        const disputed = new Set();
        for (const {role, original, key} of parties) {
            const same = parties.some(other => other.role !== role && other.key === key);
            const death = deaths?.get(key);
            const late = role === 'senders' && Number.isInteger(death) && Number.isInteger(row.year) && row.year > death;
            if ((!same && !late) || disputed.has(role + '/' + original)) continue;
            disputed.add(role + '/' + original);
            findings.push({row, role, original, key, same, death: late ? death : null});
        }
        if (disputed.size) blocked.set(row, disputed);
    }
    return {blocked, findings};
}

// Identical links can also point to a whole edition. Preserve both records
// and expose the common pointer without claiming that the letters coincide.
export function commonPointers(left, right) {
    const links = new Map();
    function pointer(row) {
        if (row.url) return {url: row.url};
        // A series title or an unscoped number is not a bibliographic locator.
        const citation = row.letter?.sourceCitation;
        return citation && row.key ? {citation, number: row.key} : null;
    }
    for (const row of left) {
        const locator = pointer(row);
        if (!locator) continue;
        const id = JSON.stringify(locator);
        if (!links.has(id)) links.set(id, {locator, left: [], right: []});
        links.get(id).left.push(row);
    }
    for (const row of right) links.get(JSON.stringify(pointer(row)))?.right.push(row);
    return [...links.values()].filter(link => link.right.length);
}
