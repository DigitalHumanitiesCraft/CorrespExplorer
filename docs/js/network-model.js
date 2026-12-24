// Networks as data: who wrote to whom, contemporaries, topics, and the circle around one person with
// its geometry. No DOM, no state, no import of a view, so every view and the basket page can use it.

import { axisYear, personKey, letterSenders, letterRecipients, letterParties, namedPersons, lettersWithUnnamed, isUnnamedPerson, subjectsByKey } from './utils.js';

/**
 * The sender-recipient pairs of a letter, each pair once: every sender with every recipient, but
 * nobody with those who sent or received the letter beside them, no letter to oneself and no
 * placeholder.
 * @param {Object} letter
 * @returns {Array<{a: string, b: string, forward: boolean, backward: boolean}>} keys in order, with
 *   the direction a to b (forward) and b to a (backward)
 */
export function letterPairs(letter) {
    const pairs = new Map();
    for (const from of namedPersons(letter, letterSenders).keys()) {
        for (const to of namedPersons(letter, letterRecipients).keys()) {
            if (from === to) continue;
            const [a, b] = from < to ? [from, to] : [to, from];
            const pair = pairs.get(`${a}|${b}`) || { a, b, forward: false, backward: false };
            if (from === a) pair.forward = true; else pair.backward = true;
            pairs.set(`${a}|${b}`, pair);
        }
    }
    return [...pairs.values()];
}

/**
 * Build the correspondence network (US-11): persons as nodes, an edge joins sender and recipient
 * and counts their letters in both directions. Only pairs with at least minLetters letters are
 * kept, then at most maxNodes persons by their letters in the dataset.
 * @param {Array} letters
 * @param {number} minLetters
 * @param {number} maxNodes
 */
export function buildCorrespondenceNetwork(letters, minLetters, maxNodes) {
    const personInfo = new Map();
    const pairs = new Map();
    const touch = (key, person, year) => {
        if (!personInfo.has(key)) {
            personInfo.set(key, { id: key, name: person.name || key, letterCount: 0, firstYear: null, isOrganization: Boolean(person.isOrganization) });
        }
        const info = personInfo.get(key);
        info.letterCount++;
        if (year && (info.firstYear === null || year < info.firstYear)) info.firstYear = year;
    };

    letters.forEach(letter => {
        namedPersons(letter).forEach((person, key) => touch(key, person, axisYear(letter)));
        // Every sender is joined with every recipient, but not with those who sent it beside them
        for (const { a, b, forward, backward } of letterPairs(letter)) {
            if (!pairs.has(`${a}|${b}`)) pairs.set(`${a}|${b}`, { source: a, target: b, count: 0, forward: 0, backward: 0 });
            const pair = pairs.get(`${a}|${b}`);
            pair.count++;
            if (forward) pair.forward++;
            if (backward) pair.backward++;
        }
    });

    const strong = [...pairs.values()].filter(p => p.count >= minLetters);
    const active = new Set(strong.flatMap(p => [p.source, p.target]));
    let shown = [...personInfo.values()].filter(p => active.has(p.id));
    if (shown.length > maxNodes) {
        shown = shown.sort((x, y) => y.letterCount - x.letterCount).slice(0, maxNodes);
    }
    const shownIds = new Set(shown.map(p => p.id));
    const links = strong
        .filter(p => shownIds.has(p.source) && shownIds.has(p.target))
        .sort((x, y) => y.count - x.count)
        .map(p => ({
            ...p,
            sourceName: personInfo.get(p.source).name,
            targetName: personInfo.get(p.target).name
        }));

    return {
        nodes: shown.map(p => ({ id: p.id, name: p.name, total: p.letterCount, firstYear: p.firstYear, isOrganization: p.isOrganization })),
        links,
        networkType: 'correspondence',
        stats: {
            totalPersons: personInfo.size,
            totalConnections: pairs.size,
            displayedPersons: shown.length,
            displayedConnections: links.length
        }
    };
}

/**
 * Build contemporaries network: persons who correspond in the same years
 */
export function buildContemporariesNetwork(letters, minYears, maxNodes) {
    // Years and letter counts per sender
    const personInfo = new Map();
    let withoutYear = 0;

    letters.forEach(letter => {
        const year = axisYear(letter);
        if (year === null) {
            withoutYear++;
            return;
        }
        namedPersons(letter, letterSenders).forEach((sender, senderId) => {
            if (!sender.name) return;
            if (!personInfo.has(senderId)) {
                personInfo.set(senderId, {
                    id: senderId,
                    name: sender.name,
                    years: new Set(),
                    letterCount: 0,
                    firstYear: year,
                    lastYear: year,
                    isOrganization: Boolean(sender.isOrganization)
                });
            }
            const info = personInfo.get(senderId);
            info.years.add(year);
            info.letterCount++;
            info.firstYear = Math.min(info.firstYear, year);
            info.lastYear = Math.max(info.lastYear, year);
        });
    });

    // Pair comparison over year bitmasks: comparing Sets pair by pair took seconds with a few
    // thousand senders. Only persons active in at least minYears years can have an edge.
    const persons = Array.from(personInfo.values()).filter(p => p.years.size >= minYears);
    const firstYear = Math.min(...persons.map(p => p.firstYear));
    const words = persons.length > 0 ? Math.ceil((Math.max(...persons.map(p => p.lastYear)) - firstYear + 1) / 32) : 0;
    persons.forEach(p => {
        p.mask = new Uint32Array(words);
        p.years.forEach(y => { p.mask[(y - firstYear) >> 5] |= 1 << ((y - firstYear) & 31); });
    });
    const shared = (a, b) => {
        let count = 0;
        for (let w = 0; w < words; w++) {
            let v = a.mask[w] & b.mask[w];
            while (v) { v &= v - 1; count++; }
        }
        return count;
    };

    // First pass counts edges and marks persons with at least one edge, without building edges
    let totalConnections = 0;
    const active = new Set();
    for (let i = 0; i < persons.length; i++) {
        for (let j = i + 1; j < persons.length; j++) {
            if (shared(persons[i], persons[j]) >= minYears) {
                totalConnections++;
                active.add(persons[i]);
                active.add(persons[j]);
            }
        }
    }

    // Shown are the persons with an edge, at most maxNodes of them by letter count
    // Keep the index order before the stable sort, so ties resolve as before
    let shownPersons = persons.filter(p => active.has(p));
    if (shownPersons.length > maxNodes) {
        shownPersons.sort((a, b) => b.letterCount - a.letterCount);
        shownPersons = shownPersons.slice(0, maxNodes);
    }

    const filteredEdges = [];
    for (let i = 0; i < shownPersons.length; i++) {
        for (let j = i + 1; j < shownPersons.length; j++) {
            const p1 = shownPersons[i];
            const p2 = shownPersons[j];
            const sharedYears = [...p1.years].filter(y => p2.years.has(y));
            if (sharedYears.length >= minYears) {
                filteredEdges.push({
                    source: p1.id,
                    target: p2.id,
                    sourceName: p1.name,
                    targetName: p2.name,
                    sharedYears: sharedYears.length,
                    yearRange: [Math.min(...sharedYears), Math.max(...sharedYears)]
                });
            }
        }
    }
    filteredEdges.sort((a, b) => b.sharedYears - a.sharedYears);

    const nodes = shownPersons.map(p => ({
        id: p.id,
        name: p.name,
        total: p.letterCount,
        yearsActive: p.years.size,
        firstYear: p.firstYear,
        lastYear: p.lastYear,
        isOrganization: p.isOrganization
    }));

    return {
        nodes,
        links: filteredEdges,
        networkType: 'contemporaries',
        stats: {
            totalPersons: personInfo.size,
            totalConnections,
            displayedPersons: nodes.length,
            displayedConnections: filteredEdges.length,
            withoutYear
        }
    };
}

/**
 * Build topic co-occurrence network
 */
export function buildTopicsNetwork(letters, minCooccurrence, maxNodes) {
    const topicInfo = new Map();
    const cooccurrence = new Map();

    letters.forEach(letter => {
        if (!letter.mentions?.subjects?.length) return;
        const subjects = subjectsByKey(letter);
        // A single subject contributes to the node total even without a co-occurrence.
        for (const [sid, s] of subjects) {
            if (!topicInfo.has(sid)) {
                topicInfo.set(sid, {
                    id: sid,
                    label: s.label || sid,
                    letterCount: 0
                });
            }
            topicInfo.get(sid).letterCount++;
        }

        const keys = [...subjects.keys()];
        for (let i = 0; i < keys.length; i++) {
            for (let j = i + 1; j < keys.length; j++) {
                const s1 = keys[i];
                const s2 = keys[j];
                const edgeKey = JSON.stringify([s1, s2].sort());
                if (!cooccurrence.has(edgeKey)) {
                    cooccurrence.set(edgeKey, {
                        source: s1,
                        target: s2,
                        sourceName: topicInfo.get(s1).label,
                        targetName: topicInfo.get(s2).label,
                        count: 0
                    });
                }
                cooccurrence.get(edgeKey).count++;
            }
        }
    });

    // Filter by minimum co-occurrence
    let filteredEdges = Array.from(cooccurrence.values())
        .filter(e => e.count >= minCooccurrence);
    filteredEdges.sort((a, b) => b.count - a.count);

    // Get active topics
    const activeTopicIds = new Set();
    filteredEdges.forEach(e => {
        activeTopicIds.add(e.source);
        activeTopicIds.add(e.target);
    });

    let nodes = Array.from(topicInfo.values())
        .filter(t => activeTopicIds.has(t.id))
        .map(t => ({
            id: t.id,
            name: t.label,
            total: t.letterCount
        }));

    // Limit to top nodes
    if (nodes.length > maxNodes) {
        nodes.sort((a, b) => b.total - a.total);
        const topNodeIds = new Set(nodes.slice(0, maxNodes).map(n => n.id));
        nodes = nodes.filter(n => topNodeIds.has(n.id));
        filteredEdges = filteredEdges.filter(e =>
            topNodeIds.has(e.source) && topNodeIds.has(e.target)
        );
    }

    return {
        nodes,
        links: filteredEdges,
        networkType: 'topics',
        stats: {
            totalTopics: topicInfo.size,
            totalConnections: cooccurrence.size,
            displayedTopics: nodes.length,
            displayedConnections: filteredEdges.length
        }
    };
}

// A person on at least this share of the letters makes the dataset ego-centred: its network is a
// star around that person, and the relations between the others need to be announced
const EGO_SHARE = 0.5;

/**
 * The person who takes part in most letters, if that is at least half of them
 * @param {Array} letters
 * @returns {{id: string, name: string, count: number, total: number}|null}
 */
export function findEgo(letters) {
    const counts = new Map();
    letters.forEach(letter => {
        namedPersons(letter).forEach((person, key) => {
            const entry = counts.get(key) || { id: key, name: person.name || key, count: 0 };
            entry.count++;
            counts.set(key, entry);
        });
    });
    let top = null;
    counts.forEach(entry => { if (!top || entry.count > top.count) top = entry; });
    return top && letters.length > 0 && top.count >= letters.length * EGO_SHARE
        ? { ...top, total: letters.length }
        : null;
}

/**
 * The network without one person: its edges go, persons left without any edge go too, and the
 * node limit applies to the rest. Built from the unlimited network, so hiding the ego frees its
 * place for persons who are linked to someone else.
 * @param {{nodes: Array, links: Array}} data
 * @param {string} egoId
 * @param {number} maxNodes
 */
export function networkWithoutEgo(data, egoId, maxNodes) {
    const linkedIds = links => new Set(links.flatMap(l => [l.source, l.target]));
    let links = data.links.filter(l => l.source !== egoId && l.target !== egoId);
    let linked = linkedIds(links);
    let nodes = data.nodes.filter(n => n.id !== egoId && linked.has(n.id));
    if (nodes.length > maxNodes) {
        nodes = [...nodes].sort((a, b) => b.total - a.total).slice(0, maxNodes);
        const shown = new Set(nodes.map(n => n.id));
        links = links.filter(l => shown.has(l.source) && shown.has(l.target));
        linked = linkedIds(links);
        nodes = nodes.filter(n => linked.has(n.id));
    }
    return { ...data, nodes, links };
}

const EGO_MARGIN = 4;
// Room outside the rim for the year ticks and their labels
const EGO_TICK_ROOM = 34;
// From the rim to the ring of mentioned persons, and that ring's rows
const EGO_BAND_GAP = { wide: 28, narrow: 21 };
const EGO_BAND_STEP = 5;
const EGO_BAND_ROWS = { wide: 4, narrow: 2 };
// Radians of the rim between the last and the first year; holds the correspondents without
// any dated letter
export const EGO_GAP = 0.24;
const EGO_NARROW = 600;

// Time of a letter as a fractional year, or null without a usable year
function letterTime(letter) {
    const year = axisYear(letter);
    if (year === null) return null;
    const m = /^(\d{1,4})-(\d{2})(?:-(\d{2}))?/.exec(letter.date || '');
    if (!m || Number(m[1]) !== year) return year;
    return year + (Number(m[2]) - 1) / 12 + (Number(m[3] || 1) - 1) / 366;
}

/**
 * The person with most correspondents, the default centre of the ego network. In an ego-centred
 * archive that is the person the archive is built around. Ties go to more letters, then the name.
 * @param {Array} letters
 * @returns {{id: string, name: string, partners: number, letters: number}|null}
 */
export function mostConnectedPerson(letters) {
    const people = new Map();
    letters.forEach(letter => {
        namedPersons(letter).forEach((person, key) => {
            if (!people.has(key)) people.set(key, { id: key, name: person.name || key, partners: new Set(), letters: 0 });
            people.get(key).letters++;
        });
        letterPairs(letter).forEach(({ a, b }) => {
            people.get(a).partners.add(b);
            people.get(b).partners.add(a);
        });
    });
    let best = null;
    people.forEach(p => {
        if (!best || p.partners.size > best.partners.size ||
            (p.partners.size === best.partners.size && (p.letters > best.letters ||
                (p.letters === best.letters && p.name.localeCompare(best.name, 'de') < 0)))) best = p;
    });
    return best ? { id: best.id, name: best.name, partners: best.partners.size, letters: best.letters } : null;
}

/**
 * The ego network of one person in the given letters.
 * Correspondents ("correspondence"): the persons who wrote to the centre or received a letter
 * from it, with their letters, both directions, first and last date. Chords: letters between two
 * correspondents. Mentioned persons ("mentions"): persons named in the letters of the centre's
 * correspondence who are not correspondents of the centre. A mention links the letter's writer
 * to the person named, never two persons named together, which would invent a relation.
 * @param {Array} letters - letters under all filters except the person filter
 * @param {string} centreId - personKey of the centre
 */
export function buildEgoNetwork(letters, centreId) {
    const info = new Map();
    const note = (key, person) => {
        if (!info.has(key)) info.set(key, { id: key, name: person?.name || key, isOrganization: Boolean(person?.isOrganization) });
    };
    // Persons who send or receive a letter in these letters; the others are known only by mention
    const correspondents = new Set();
    const partners = new Map();
    const centreLetters = [];
    letters.forEach(letter => {
        const parties = letterParties(letter);
        parties.forEach((person, key) => { correspondents.add(key); note(key, person); });
        if (!parties.has(centreId)) return;
        centreLetters.push(letter);
        // The partner is the other side of a sender-recipient pair, as in the whole network;
        // two senders or two recipients of the same letter did not write to each other
        const time = letterTime(letter);
        letterPairs(letter).filter(({ a, b }) => a === centreId || b === centreId).forEach(({ a, b, forward, backward }) => {
            const key = a === centreId ? b : a;
            const p = partners.get(key) || { letters: 0, toCentre: 0, fromCentre: 0, first: null, firstYear: null, lastYear: null };
            p.letters++;
            if (a === centreId ? forward : backward) p.fromCentre++;
            if (a === centreId ? backward : forward) p.toCentre++;
            if (time !== null) {
                if (p.first === null || time < p.first) p.first = time;
                const year = Math.floor(time);
                if (p.firstYear === null || year < p.firstYear) p.firstYear = year;
                if (p.lastYear === null || year > p.lastYear) p.lastYear = year;
            }
            partners.set(key, p);
        });
    });

    // Mentions in the centre's letters: by whom (writer) and in whose exchange with the centre
    const mentioned = new Map();
    const links = new Map();
    centreLetters.forEach(letter => {
        const writers = [...namedPersons(letter, letterSenders).keys()];
        const others = letterPairs(letter).flatMap(({ a, b }) => (a === centreId ? [b] : b === centreId ? [a] : []));
        const seen = new Set();
        (letter.mentions?.persons || []).forEach(person => {
            const key = personKey(person);
            if (!key || key === centreId || seen.has(key) || isUnnamedPerson(person)) return;
            seen.add(key);
            note(key, person);
            const m = mentioned.get(key) || { letters: 0, partners: new Map() };
            m.letters++;
            others.forEach(partner => m.partners.set(partner, (m.partners.get(partner) || 0) + 1));
            mentioned.set(key, m);
            for (const writer of writers) {
                if (writer === key) continue;
                const linkKey = `${writer}>${key}`;
                links.set(linkKey, { writer, mentioned: key, letters: (links.get(linkKey)?.letters || 0) + 1 });
            }
        });
    });

    const byName = (a, b) => a.name.localeCompare(b.name, 'de') || (a.id < b.id ? -1 : 1);
    const inner = [...partners].map(([id, p]) => ({
        ...info.get(id), ...p, ring: 'inner', writesLetters: true, mentions: mentioned.get(id)?.letters || 0
    })).sort((a, b) => b.letters - a.letters || byName(a, b));
    const outer = [...mentioned].filter(([id]) => !partners.has(id)).map(([id, m]) => ({
        ...info.get(id),
        ring: 'outer',
        mentions: m.letters,
        writesLetters: correspondents.has(id),
        // The correspondents in whose exchange with the centre the person is named, which place it
        partners: [...m.partners].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    })).sort((a, b) => b.mentions - a.mentions || byName(a, b));

    // Letters between two correspondents, which the circle shows as chords
    const chords = new Map();
    letters.forEach(letter => {
        letterPairs(letter).forEach(({ a, b, forward, backward }) => {
            if (!partners.has(a) || !partners.has(b)) return;
            const key = `${a}|${b}`;
            const c = chords.get(key) || { key, a, b, letters: 0, aToB: 0, bToA: 0 };
            c.letters++;
            if (forward) c.aToB++;
            if (backward) c.bToA++;
            chords.set(key, c);
        });
    });

    const secondLevel = new Set([...partners.keys(), ...mentioned.keys()]);
    return {
        centre: { ...(info.get(centreId) || { id: centreId, name: centreId, isOrganization: false }), ring: 'centre', letters: centreLetters.length, writesLetters: true },
        inner,
        outer,
        // Letters of the centre with a placeholder on the other side or beside it
        unnamedLetters: lettersWithUnnamed(centreLetters).length,
        chords: [...chords.values()].sort((x, y) => y.letters - x.letters || (x.key < y.key ? -1 : 1)),
        mentionLinks: [...links.values()],
        counts: {
            correspondence: partners.size,
            mentions: secondLevel.size,
            // Persons of the second level who neither send nor receive a letter here
            hollow: [...secondLevel].filter(id => !correspondents.has(id)).length,
            onlyMentioned: outer.length
        }
    };
}

/**
 * Geometry of the circle: centre, rim radius R, inner radius r0 of the strongest correspondent,
 * and the ring of mentioned persons outside the year ticks. The ring is reserved whenever the
 * data have mentions, so switching the level never rescales the circle.
 * @param {number} width
 * @param {number} height
 * @param {{hasOuter: boolean}} options
 */
export function egoGeometry(width, height, { hasOuter }) {
    const narrow = width < EGO_NARROW;
    const size = narrow ? 'narrow' : 'wide';
    const cx = width / 2;
    const cy = height / 2;
    const room = Math.min(cx, cy) - EGO_MARGIN;
    const bandRows = EGO_BAND_ROWS[size];
    const outerRoom = hasOuter ? EGO_BAND_GAP[size] + EGO_BAND_STEP * bandRows + 4 : EGO_TICK_ROOM;
    const R = Math.max(50, room - outerRoom);
    return {
        width, height, cx, cy, R, narrow, size, hasOuter,
        r0: R * 0.14,
        bandR0: R + EGO_BAND_GAP[size],
        bandRows,
        bandStep: EGO_BAND_STEP
    };
}

export const polar = (g, radius, angle) => ({ x: g.cx + radius * Math.sin(angle), y: g.cy - radius * Math.cos(angle) });

/**
 * Scales of the circle from the correspondents: angle from the first dated letter, distance from
 * the number of letters, mark radius with an area that grows with the letters
 */
function egoScales(model, g) {
    const firsts = model.inner.map(p => p.first).filter(t => t !== null);
    const t0 = firsts.length ? Math.min(...firsts) : 0;
    const t1 = firsts.length ? Math.max(...firsts) : 1;
    const sweep = 2 * Math.PI - EGO_GAP;
    const span = t1 - t0;
    const maxN = Math.max(2, ...model.inner.map(p => p.letters));
    return {
        t0, t1, sweep,
        angle: t => (span > 0 ? ((t - t0) / span) * sweep : sweep / 2),
        distance: n => g.r0 + (g.R - g.r0) * (1 - Math.log(Math.max(1, n)) / Math.log(maxN)),
        markRadius: n => Math.max(2, (g.narrow ? 7 : 9) * Math.sqrt(n / maxN)),
        maxN
    };
}

/**
 * Positions of the circle. A correspondent sits at the angle of its first dated letter and at
 * the distance of its letter count; where two marks would cover each other, the later one moves
 * inwards, never past the distance of one letter more, so distance stays monotonic in letters.
 * Without room there it moves along its ring; `angle` keeps the exact value and `moved` counts these.
 * Correspondents without a dated letter sit in the gap of the rim. Mentioned persons form rows
 * outside the rim near the correspondents in whose exchange they are named. The correspondents
 * depend only on themselves, so the second level never moves them.
 * @returns {{pos: Map<string, {x: number, y: number, r: number, angle: number, ring: string}>, scales: Object, moved: number}}
 */
export function egoLayout(model, g) {
    const scales = egoScales(model, g);
    const pos = new Map([[model.centre.id, { x: g.cx, y: g.cy, r: g.narrow ? 6 : 8, angle: 0, ring: 'centre' }]]);
    const cell = 12;
    const grid = new Map();
    const cellKey = (i, j) => `${i},${j}`;
    const free = (x, y, r, apart = q => q.r + r + 0.8) => {
        const reach = Math.ceil((r + 10) / cell);
        const ci = Math.floor(x / cell);
        const cj = Math.floor(y / cell);
        for (let i = ci - reach; i <= ci + reach; i++) {
            for (let j = cj - reach; j <= cj + reach; j++) {
                for (const q of grid.get(cellKey(i, j)) || []) {
                    if (Math.hypot(q.x - x, q.y - y) < apart(q)) return false;
                }
            }
        }
        return true;
    };
    const occupy = p => {
        const key = cellKey(Math.floor(p.x / cell), Math.floor(p.y / cell));
        grid.set(key, [...(grid.get(key) || []), p]);
    };
    occupy(pos.get(model.centre.id));
    // No room inwards: along the ring to the nearer side, only until both marks are seen, since every
    // step changes the year the angle tells. The distance stays exact
    let moved = 0;
    const besideMark = (d, angle, r) => {
        // The gap of the undated marks and the axis of the dated ones stay apart
        const [from, to] = angle > scales.sweep ? [scales.sweep, 2 * Math.PI] : [0, scales.sweep];
        for (let arc = 1; arc <= 4 * r + 4; arc++) {
            for (const side of [1, -1]) {
                const turned = angle + side * arc / d;
                if (turned < from || turned > to) continue;
                const at = polar(g, d, turned);
                if (free(at.x, at.y, r, q => 1.2 * Math.max(q.r, r))) {
                    moved++;
                    return at;
                }
            }
        }
        return null;
    };

    const undated = model.inner.filter(p => p.first === null);
    const undatedAngle = new Map(undated.map((p, i) => [p.id, scales.sweep + EGO_GAP * ((i + 1) / (undated.length + 1))]));
    // Strongest first, so the few heavy marks keep their exact place
    model.inner.forEach(p => {
        const angle = p.first === null ? undatedAngle.get(p.id) : scales.angle(p.first);
        const r = scales.markRadius(p.letters);
        const outerD = scales.distance(p.letters);
        const innerD = p.letters >= scales.maxN ? g.r0 * 0.6 : scales.distance(p.letters + 1);
        let placed = null;
        const step = Math.max(1.5, r);
        for (let d = outerD; d > innerD + 0.25; d -= step) {
            const at = polar(g, d, angle);
            if (free(at.x, at.y, r)) {
                placed = at;
                break;
            }
        }
        const at = placed || besideMark(outerD, angle, r) || polar(g, outerD, angle);
        const entry = { x: at.x, y: at.y, r, angle, ring: 'inner' };
        pos.set(p.id, entry);
        occupy(entry);
    });

    // Mentioned persons: angle of the exchanges they are named in, then rows outside the rim
    const outer = model.outer.map(p => {
        let sx = 0;
        let sy = 0;
        (p.partners || []).forEach(([id, n]) => {
            const a = pos.get(id)?.angle;
            if (a === undefined) return;
            sx += n * Math.sin(a);
            sy += n * Math.cos(a);
        });
        let angle = Math.atan2(sx, sy);
        if (angle < 0) angle += 2 * Math.PI;
        return { p, angle };
    }).sort((a, b) => a.angle - b.angle || (a.p.id < b.p.id ? -1 : 1));
    const rowEnd = new Array(g.bandRows).fill(-Infinity);
    outer.forEach(({ p, angle }) => {
        const r = 2.2;
        let row = rowEnd.findIndex((end, i) => angle - end >= (2 * r + 1.5) / (g.bandR0 + i * g.bandStep));
        if (row < 0) row = rowEnd.indexOf(Math.min(...rowEnd));
        rowEnd[row] = angle;
        const at = polar(g, g.bandR0 + row * g.bandStep, angle);
        pos.set(p.id, { x: at.x, y: at.y, r, angle, ring: 'outer' });
    });
    return { pos, scales, moved };
}

const LABEL_MAX_CHARS = 26;

export function labelText(name) {
    return name.length > LABEL_MAX_CHARS ? `${name.slice(0, LABEL_MAX_CHARS - 1)}…` : name;
}

/**
 * Name labels where they fit: horizontal, beside the mark, over no mark, no other label and none
 * of the reserved boxes (centre name, ring labels, year labels), inside the figure. Correspondents
 * stay inside the year ticks, so the ring of mentioned persons never runs under a name.
 * @param {Array} people - in order of priority
 * @param {Map} pos - from egoLayout
 * @param {Object} g - from egoGeometry
 * @param {function(string): number} measure - text width in pixels
 * @param {{limit: number, reserved: Array, fontPx: number, outside?: number, inside?: number}} options
 * @returns {Map<string, {text: string, anchor: string, x: number, y: number, box: Object}>}
 */
export function placeEgoLabels(people, pos, g, measure, { limit, reserved = [], fontPx = 12, outside = 0, inside = Infinity }) {
    const placed = [...reserved];
    const result = new Map();
    const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    // The many marks of one or two letters do not block a name: its halo covers them, and they
    // stay reachable for the pointer because labels take no pointer events
    const marks = [...pos.entries()].filter(([, m]) => m.r > 2.5 || m.ring === 'centre');
    const hitsMark = (box, ownId) => marks.some(([id, m]) => id !== ownId &&
        m.x + m.r > box.x0 && m.x - m.r < box.x1 && m.y + m.r > box.y0 && m.y - m.r < box.y1);
    const corners = box => [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]]
        .map(([x, y]) => Math.hypot(x - g.cx, y - g.cy));
    let tried = 0;
    for (const p of people) {
        if (result.size >= limit || tried > limit * 6) break;
        tried++;
        const m = pos.get(p.id);
        if (!m) continue;
        const text = labelText(p.name);
        const w = measure(text);
        const gap = m.r + 3;
        const right = m.x >= g.cx;
        let sides;
        if (outside > 0) {
            // Beyond a ring the name stands further out on the same ray
            const at = polar(g, outside + 4, m.angle);
            const sin = Math.sin(m.angle);
            const anchor = sin > 0.2 ? 'start' : sin < -0.2 ? 'end' : 'middle';
            const y = at.y + (anchor === 'middle' ? (Math.cos(m.angle) > 0 ? -fontPx * 0.5 : fontPx * 0.5) : 0);
            sides = [0, -1, 1].map(k => ({ anchor, x: at.x, y: y + k * fontPx }));
        } else {
            const near = right ? 'start' : 'end';
            const far = right ? 'end' : 'start';
            const dx = right ? gap : -gap;
            sides = [
                { anchor: near, x: m.x + dx, y: m.y },
                { anchor: near, x: m.x + dx, y: m.y - fontPx * 0.8 },
                { anchor: near, x: m.x + dx, y: m.y + fontPx * 0.8 },
                { anchor: far, x: m.x - dx, y: m.y },
                { anchor: 'middle', x: m.x, y: m.y - gap - fontPx * 0.45 },
                { anchor: 'middle', x: m.x, y: m.y + gap + fontPx * 0.45 }
            ];
            // Where the strong marks crowd the middle, a name may stand a little away, joined to
            // its mark by a short leader
            for (const shift of [22, 44]) {
                for (const k of [0, -1, 1, -2, 2]) {
                    sides.push({ anchor: near, x: m.x + dx + (right ? shift : -shift), y: m.y + k * fontPx * 1.1, leader: true });
                }
            }
        }
        for (const c of sides) {
            const x0 = c.anchor === 'start' ? c.x : c.anchor === 'end' ? c.x - w : c.x - w / 2;
            const box = { x0, x1: x0 + w, y0: c.y - fontPx * 0.6, y1: c.y + fontPx * 0.6 };
            if (box.x0 < 2 || box.x1 > g.width - 2 || box.y0 < 2 || box.y1 > g.height - 2) continue;
            const reach = corners(box);
            if (Math.max(...reach) > inside || Math.min(...reach) < outside) continue;
            if (placed.some(b => overlaps(b, box)) || hitsMark(box, p.id)) continue;
            placed.push(box);
            const leader = c.leader ? { x1: m.x, y1: m.y, x2: c.anchor === 'start' ? box.x0 - 2 : box.x1 + 2, y2: c.y } : null;
            result.set(p.id, { text, anchor: c.anchor, x: c.x, y: c.y, box, leader });
            break;
        }
    }
    return result;
}

/**
 * The order in which the chords are drawn, from the fewest letters to the most. SVG gives the
 * pointer to the element drawn last, so where the hit strokes of a broad and a narrow chord
 * overlap, the broad chord under the pointer wins; drawn the other way round, a click on a broad
 * chord often opened the narrow one beside it.
 * @param {Array<{key: string, letters: number}>} chords
 * @returns {Array} a new array; ties keep a fixed order by key
 */
export function chordPaintOrder(chords) {
    return [...chords].sort((x, y) => x.letters - y.letters || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
}

/**
 * Width of the invisible stroke that takes the pointer for a chord: at least 10px, so a thin
 * chord stays reachable, and always wider than the drawn line
 * @param {number} drawn - stroke width of the visible chord in px
 * @returns {number}
 */
export function chordHitWidth(drawn) {
    return Math.max(10, drawn + 6);
}
