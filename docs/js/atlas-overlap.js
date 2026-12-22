// Count authority identifiers, not names or ties. One source can attest
// both participation and mentions for the same key, even in one record.
import { concordanceControl } from './atlas-concordance.js';
import { atlasUid } from './atlas-data.js';
import { authorityKey, commonPointers, reviewRoles } from './atlas-role-review.js';
import { foldText, searchableText, downloadFile } from './utils.js';
import { formatNumber, plural } from './formatters.js';

export function roleIndex(records, mapping, blocked, roles = ['senders', 'recipients', 'mentions']) {
    const index = new Map();
    for (const row of records) {
        for (const role of roles) {
            for (const person of row[role] ?? []) {
                const original = authorityKey(person);
                if (!original || blocked?.get(row)?.has(role + '/' + original)) continue;
                const key = mapping?.get(original) ?? original;
                if (!index.has(key)) index.set(key, { name: person.name || key, originals: new Set(), parties: new Set(), senders: new Set(), recipients: new Set(), mentions: new Set() });
                const entry = index.get(key);
                entry.originals.add(original);
                entry[role].add(row);
                if (role !== 'mentions') entry.parties.add(row);
            }
        }
    }
    return index;
}

export function reviewedRoles(records, state, roles) {
    const mapping = state.active ? state.data.mapping : null;
    const review = reviewRoles(records, mapping, state.data?.deaths);
    return { ...review, index: roleIndex(records, mapping, review.blocked, roles) };
}

export function roleGroups(left, right) {
    const groups = [[], [], [], []];
    for (const [key, a] of left) {
        const b = right.get(key);
        if (!b) continue;
        const group = (a.parties.size ? 0 : 2) + (b.parties.size ? 0 : 1);
        groups[group].push({ key, a, b });
    }
    return groups;
}

function node(tag, label, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = 'overlap__' + cls;
    if (label != null) el.textContent = label;
    return el;
}

// Preserve the reviewed roles and mapping. A shared locator may describe a
// collection, so exclusion is a sensitivity check only.
export function pointerSensitivity(sets, links) {
    const left = new Set(links.flatMap(link => link.left));
    const right = new Set(links.flatMap(link => link.right));
    function role(entry, omitted) {
        for (const row of entry.parties) if (!omitted.has(row)) return 'party';
        for (const row of entry.mentions) if (!omitted.has(row)) return 'mention';
        return null;
    }
    return sets.flat().map(({key, a, b}) => ({
        key, left: role(a, left), right: role(b, right)
    })).filter(entry => entry.left && entry.right);
}

export function comparisonResult(remaining, labels, sets) {
    if (!remaining.length) return 'Keine gemeinsame Kennung';
    if (remaining.length > 1) {
        const both = remaining.filter(r => r.left === 'party' && r.right === 'party');
        return formatNumber(remaining.length) + ' gemeinsame Kennungen, davon ' + formatNumber(both.length) + ' beidseitig als Briefpartner belegt';
    }
    const {key, left, right} = remaining[0];
    const {a, b} = sets.flat().find(entry => entry.key === key);
    const name = [a.name, b.name].filter(value => value !== key).sort((x, y) => x.length - y.length)[0] || key;
    if (left === right) return name + (left === 'party' ? ' in beiden Beständen als Briefpartner belegt' : ' in beiden Beständen nur erwähnt');
    return name + ' – nur erwähnt in „' + labels[left === 'mention' ? 0 : 1] + '“, Briefpartner im anderen Bestand';
}

function reviewPanel(findings, links, labels, openRecords, remaining, sets) {
    const panel = node('details', null, 'coverage');
    const reasons = [];
    if (findings.length) reasons.push(plural(findings.length, 'Rollenbeleg ausgenommen', 'Rollenbelege ausgenommen'));
    if (links.length) {
        const count = plural(links.length, 'gemeinsamen Verweis', 'gemeinsame Verweise');
        reasons.unshift(sets.some(group => group.length)
            ? 'Gegenprobe ohne ' + count + '. ' + comparisonResult(remaining, labels, sets)
            : plural(links.length, 'gemeinsamer Verweis', 'gemeinsame Verweise'));
    }
    panel.append(node('summary', reasons.join('. ')));
    panel.classList.add('overlap__review');
    const evidence = (records, title) => {
        const button = node('button', title);
        button.onclick = () => openRecords(records, title, null, button);
        return button;
    };
    panel.addEventListener('toggle', () => {
        if (!panel.open || panel.childElementCount > 1) return;
        populate();
    });
    function populate() {
        if (findings.length) {
            panel.append(node('p', 'Andere Rollen und Erwähnungen zählen weiter.'));
            const rows = new Map();
            for (const finding of findings) {
                if (!rows.has(finding.row)) rows.set(finding.row, []);
                rows.get(finding.row).push(finding);
            }
            for (const [row, flags] of rows) {
                const line = node('p');
                const reference = String(row.key || row.letter.id).replace(/^o:hsa\.letter\.(\d+)$/, 'Brief $1');
                line.append(evidence([row], labels[flags[0].side] + ' / ' + reference));
                for (const f of flags) {
                    const role = f.role === 'senders' ? 'Versand' : 'Empfang';
                    const key = f.original === f.key ? f.key : f.original + ' → ' + f.key;
                    const reason = [];
                    if (f.same) reason.push('Kennung auf beiden Seiten');
                    if (f.death) reason.push('Briefjahr ' + row.year + ' nach Sterbejahr ' + f.death);
                    line.append(node('small', role + ' / ' + key + ' / ' + reason.join(', ')));
                }
                panel.append(line);
            }
        }
        if (links.length) {
            panel.append(node('p', 'Ein Verweis kann eine ganze Sammlung bezeichnen.'));
            for (const link of links) {
                const {url, citation, number} = link.locator;
                const line = node('p');
                const hsa = url?.match(/^https:\/\/gams\.uni-graz\.at\/o:hsa\.letter\.(\d+)$/);
                const locator = node('small', hsa ? 'Brief ' + hsa[1] : url || citation + ' / Nr. ' + number);
                if (url) locator.title = url;
                line.append(locator);
                for (const [i, records] of [link.left, link.right].entries()) {
                    const button = evidence(records, labels[i] + (records.length > 1 ? ' (' + formatNumber(records.length) + ')' : ''));
                    button.setAttribute('aria-label', labels[i] + ', ' + locator.textContent + ', ' + plural(records.length, 'Nachweis', 'Nachweise'));
                    line.append(button);
                }
                panel.append(line);
            }
        }
    }
    return panel;
}

function showEntries(host, entries, labels, headings, openRecords) {
    const field = node('input');
    field.type = 'search';
    field.placeholder = 'Name oder Normkennung';
    field.setAttribute('aria-label', field.placeholder);
    const heading = node('div', null, 'columns');
    heading.append(node('span', 'Person und Normkennung'), ...headings.map(label => node('span', label)));
    const list = node('ul', null, 'entries');
    const more = node('button', 'Weitere anzeigen', 'more');
    const ordered = entries.slice().sort((x, y) => x.a.name.localeCompare(y.a.name, 'de'));
    let matches, cursor;
    function append() {
        const start = cursor;
        for (const { key, a, b } of matches.slice(cursor, cursor + 20)) {
            const item = node('li');
            const name = node('div', null, 'person');
            name.append(node('strong', a.name === b.name ? a.name : a.name + ' / ' + b.name), node('small', key));
            item.append(name);
            for (const [i, role] of [a, b].entries()) {
                const cell = node('div', null, 'evidence');
                cell.setAttribute('role', 'group');
                cell.setAttribute('aria-label', labels[i]);
                for (const [label, rows] of [['Gesendet', role.senders], ['Empfangen', role.recipients], ['Erwähnt', role.mentions]]) {
                    if (!rows.size) continue;
                    const title = role.name + ' / ' + labels[i] + ' / ' + label;
                    const button = node('button', null);
                    button.append(node('span', label), node('strong', formatNumber(rows.size)));
                    button.setAttribute('aria-label', label + ', ' + plural(rows.size, 'Brief', 'Briefe') + ', ' + role.name + ', ' + labels[i]);
                    button.onclick = () => openRecords([...rows], title, null, button);
                    cell.append(button);
                }
                if (role.originals.size > 1 || !role.originals.has(key)) {
                    cell.append(node('small', [...role.originals].join(', ') + ' → ' + key));
                }
                item.append(cell);
            }
            list.append(item);
            cursor++;
        }
        const moveFocus = document.activeElement === more;
        more.hidden = cursor >= matches.length;
        if (moveFocus) list.children[start]?.querySelector('button')?.focus();
        if (!matches.length) list.append(node('li', 'Keine Treffer für diese Suche.'));
    }
    field.oninput = () => {
        const term = foldText(field.value.trim());
        matches = ordered.filter(p => searchableText([p.a.name, p.b.name, p.key, ...p.a.originals, ...p.b.originals].join(' ')).includes(term));
        cursor = 0;
        list.replaceChildren();
        append();
    };
    more.onclick = append;
    const unit = node('small', 'Jede Zahl öffnet die Briefe dieser Rolle. Ein Brief kann auch eine Erwähnung enthalten.');
    host.replaceChildren(field, unit, heading, list, more);
    field.oninput();
}

export function renderOverlap(groups, pair, onPair, openRecords, seriesLabels, state = {}) {
    const root = node('div', null, 'body');
    if (groups.length < 2) {
        root.append(node('p', 'Für den Vergleich müssen mindestens zwei Bestände in der Auswahl liegen.'));
        return root;
    }
    const mapping = state.active ? state.data.mapping : null;
    const reviews = groups.map(g => reviewedRoles(g.records, state));
    const raw = groups.map(g => roleIndex(g.records));
    const indices = reviews.map(review => review.index);
    let selectedPair = pair;
    function refresh() {
        const next = renderOverlap(groups, selectedPair, onPair, openRecords, seriesLabels, state);
        root.replaceWith(next);
        next.querySelector('.overlap__switch, .overlap__coverage summary')?.focus();
    }
    const labels = groups.map((g, i) => g.title || 'Bestand ' + (i + 1));
    const short = groups.map((group, i) => seriesLabels?.get(group.records[0].series) || labels[i]);
    const picker = node('div', null, 'picker');
    const pairs = node('select');
    pairs.setAttribute('aria-label', 'Bestandspaar');
    // Keep a single list for a small comparison. Avoid a quadratic list for large imports.
    if (groups.length <= 12) {
        for (let i = 0; i < groups.length; i++) {
            for (let j = i + 1; j < groups.length; j++) {
                pairs.add(new Option((i + 1) + '. ' + short[i] + ' × ' + (j + 1) + '. ' + short[j], i + '-' + j));
            }
        }
        if (groups.length === 2) picker.append(node('span', labels[0]), node('span', labels[1]));
        else picker.append(pairs);
        pairs.onchange = () => draw(...pairs.value.split('-').map(Number), true);
    }
    const selectors = groups.length <= 12 ? [] : ['Erster Bestand', 'Zweiter Bestand'].map(label => {
        const select = node('select');
        select.setAttribute('aria-label', label);
        short.forEach((value, i) => select.add(new Option((i + 1) + '. ' + value, String(i))));
        picker.append(select);
        return select;
    });
    const output = node('div', null, 'summary');
    output.setAttribute('aria-live', 'polite');
    const entries = node('div', null, 'detail');
    const chart = node('div', null, 'wheel');
    const lead = node('div', null, 'lead');
    const panel = node('div');
    panel.append(picker, output);
    lead.append(chart, panel);
    root.append(lead, entries);
    // The curated example fixes the identity and life record together.
    // A replacement mapping could silently remove its date check.
    if (!state.data?.authoritySource) panel.append(concordanceControl(state, refresh));

    // Keep pair selection usable even when the library is missing. Avoid
    // building a quadratic matrix for a large import.
    let ribbons;
    const d3 = window.d3;
    if (d3 && groups.length > 2 && groups.length <= 12) {
        const matrix = indices.map((a, i) => indices.map((b, j) => {
            if (i === j) return 0;
            let n = 0;
            for (const id of a.keys()) if (b.has(id)) n++;
            return n;
        }));
        if (matrix.some(row => row.some(Boolean))) {
            const links = d3.chord().padAngle(.065).sortSubgroups(d3.descending)(matrix);
            const svg = d3.select(chart).append('svg').attr('viewBox', '-220 -220 440 440').attr('aria-hidden', true);
            ribbons = svg.append('g').selectAll('path').data(links).join('path')
                .attr('d', d3.ribbon().radius(163))
                .on('click', (_, d) => draw(d.source.index, d.target.index, true));
            ribbons.append('title').text(d => labels[d.source.index] + ' × ' + labels[d.target.index] + ' / ' + d.source.value);
            const arcs = svg.append('g').selectAll('g').data(links.groups).join('g');
            arcs.append('path').attr('d', d3.arc().innerRadius(169).outerRadius(180))
                .append('title').text(d => labels[d.index]);
            const middle = d => (d.startAngle + d.endAngle) / 2;
            arcs.append('text').attr('x', d => Math.sin(middle(d)) * 199)
                .attr('y', d => -Math.cos(middle(d)) * 199).attr('dy', '.35em').text(d => d.index + 1);
            const key = node('ol', null, 'key');
            for (const label of short) key.append(node('li', label));
            chart.append(key);
        }
    }
    chart.hidden = !ribbons;

    function draw(i, j, notify) {
        if (i > j && groups.length <= 12) [i, j] = [j, i];
        pairs.value = i + '-' + j;
        const left = groups[i], right = groups[j];
        selectedPair = [left.identity, right.identity];
        ribbons?.classed('overlap__active', d =>
            (d.source.index === i && d.target.index === j) || (d.source.index === j && d.target.index === i))
            .filter('.overlap__active').raise();
        const sets = roleGroups(indices[i], indices[j]);
        const titles = [i, j].map(k => short[k] === 'Correspondence Metadata for Hugo Schuchardt Archive'
            ? 'Schuchardt-Archiv' : short[k].replace(/^correspSearch \/ (?=.)/, ''));
        const headings = titles[0] !== titles[1] ? titles : [labels[i], labels[j]];
        const total = sets.flat().length;
        selectors.forEach((select, k) => {
            select.value = String(k ? j : i);
            for (const option of select.options) option.disabled = Number(option.value) === (k ? i : j);
            select.title = labels[k ? j : i];
        });
        entries.replaceChildren();
        const count = node('p', null, 'total');
        count.append(node('strong', formatNumber(total)), total === 1 ? 'gemeinsame Normkennung' : 'gemeinsame Normkennungen');
        const roles = node('div', null, 'roles');
        const names = ['Briefpartner in beiden', 'Briefpartner im ersten, nur erwähnt im zweiten', 'Briefpartner im zweiten, nur erwähnt im ersten', 'In beiden nur erwähnt'];
        sets.forEach((items, k) => {
            const button = node('button');
            button.disabled = !items.length;
            button.append(node('span', names[k]), node('strong', formatNumber(items.length)));
            button.setAttribute('aria-expanded', 'false');
            button.onclick = () => {
                const opening = button.getAttribute('aria-expanded') === 'false';
                for (const other of roles.children) other.setAttribute('aria-expanded', String(opening && other === button));
                entries.replaceChildren();
                if (opening) {
                    const sources = [labels[i], labels[j]];
                    showEntries(entries, items, sources, headings, openRecords);
                    entries.querySelector('input').focus({ preventScroll: true });
                    entries.scrollIntoView({ block: 'nearest' });
                }
            };
            roles.append(button);
        });
        const coverage = [raw[i], raw[j]].map(index => {
            let gnd = 0;
            for (const id of index.keys()) if (id.startsWith('gnd:')) gnd++;
            return { gnd, viaf: index.size - gnd };
        });
        const [a, b] = coverage;
        const tools = node('div', null, 'actions');
        const findings = [i,j].flatMap((idx, side) => reviews[idx].findings.map(f => ({...f, side})));
        const pointers = commonPointers(left.records, right.records);
        const remaining = pointers.length ? pointerSensitivity(sets, pointers) : null;
        const flagged = findings.length || pointers.length;
        const directIndex = group => roleIndex(group.records, null, reviewRoles(group.records, null, state.data?.deaths).blocked);
        const direct = mapping ? roleGroups(directIndex(left), directIndex(right)).flat().length : total;
        const ambiguous = [...(state.data?.ambiguous ?? [])].filter(id => raw[i].has(id) || raw[j].has(id));
        if (state.data?.mapping.size) {
            const toggle = node('button', state.active ? 'Direkt vergleichen' : 'Zuordnung anwenden', 'switch');
            toggle.onclick = () => {
                state.active = !state.active;
                refresh();
            };

            const mode = state.active ? 'Mit Zuordnung. Direkter Vergleich ergibt ' + plural(direct, 'Treffer', 'Treffer') + '.' : 'Direkter Vergleich.';
            tools.append(node('span', mode), toggle);
        }
        if (ambiguous.length) tools.append(node('span', 'Mehrdeutige VIAF-Kennungen bleiben getrennt (' + ambiguous.length + ').'));
        if (state.data?.authoritySource) {
            const link = node('a', 'Normdatenbeleg');
            link.href = state.data.authoritySource;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            tools.append(link);
        }
        if (state.data?.lifeSource) {
            const link = node('a', 'Sterbejahr ' + state.data.deaths.values().next().value);
            link.href = state.data.lifeSource;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            tools.append(link);
        } else if (state.data?.deaths.size) {
            tools.append(node('span', 'Sterbejahre aus lokalen Daten berücksichtigt.'));
        }
        if (flagged) tools.append(reviewPanel(findings, pointers, headings, openRecords, remaining, sets));
        const save = node('button', 'Vergleich als JSON', 'export');
        save.onclick = () => {
            const ids = entry => ({
                parties: [...entry.parties].map(row => atlasUid(row)),
                senders: [...entry.senders].map(row => atlasUid(row)),
                recipients: [...entry.recipients].map(row => atlasUid(row)),
                mentions: [...entry.mentions].map(row => atlasUid(row))
            });
            const evidence = (entry, source) => ({
                ...ids(entry),
                original: [...entry.originals].map(key => ({ key, ...ids(source.get(key)) }))
            });
            const originals = [i,j].map(idx => roleIndex(groups[idx].records, null, reviews[idx].blocked));
            const report = {
                scope: 'collection-pair',
                // Use the effective groups after filtering, including a fallback pair.
                selection: [left, right].map(group => ({
                    identity: group.identity,
                    records: group.records.map(row => atlasUid(row)),
                    fileHashes: [...new Set(group.records.map(row => row.importKey)
                        .filter(key => key?.startsWith('sha256:')))].sort()
                })),
                mode: state.active ? 'single-gnd-candidate' : 'direct',
                concordanceSha256: state.data?.hashes ?? [], ambiguous,
                authoritySource: state.data?.authoritySource, lifeSource: state.data?.lifeSource,
                dates: [left,right].flatMap((group, side) => group.records.filter(row => row.dateDecision)
                    .map(row => ({side, uid: atlasUid(row), ...row.dateDecision}))),
                excluded: findings.map(({row, ...finding}) => ({...finding, uid: atlasUid(row), year: row.year})),
                rolesWithoutCommonPointers: remaining,
                commonPointers: pointers.map(link => ({
                    locator: link.locator, left: link.left.map(row => atlasUid(row)), right: link.right.map(row => atlasUid(row))
                })),
                sources: [left.title, right.title], direct,
                matches: sets.flatMap((entries, index) => entries.map(({ key, a, b }) => ({
                    key, roleGroup: ['both-parties', 'left-party', 'right-party', 'mentions-only'][index],
                    left: evidence(a, originals[0]), right: evidence(b, originals[1])
                })))
            };
            downloadFile(JSON.stringify(report, null, 2), 'vergleich.json', 'application/json');
        };
        tools.append(save);
        const note = node('details', null, 'coverage');
        note.append(node('summary', 'Welche Kennungen zählen?'));
        coverage.forEach(({gnd, viaf}, k) => {
            note.append(node('p', [labels[i], labels[j]][k] + '. GND ' + formatNumber(gnd) + ', VIAF ' + formatNumber(viaf)));
        });
        note.append(node('p', 'Eine Kennung zählt pro Bestand einmal. Wer schreibt oder empfängt, zählt als Briefpartner. Erwähnungen bleiben bei den Belegen sichtbar. Die Zahlen je Register beziehen sich auf die Quellen. Beim direkten Vergleich bleiben GND und VIAF getrennt.'));
        if (!total) {
            const explanation = findings.length ? 'Nach der Prüfung bleibt keine gemeinsame Kennung.'
                : !indices[i].size || !indices[j].size
                ? 'Mindestens eine Auswahl enthält keine GND- oder VIAF-Kennung für Personen.'
                : state.active ? 'Auch mit dieser Zuordnung gibt es keine gemeinsame Kennung.'
                : !(a.gnd && b.gnd || a.viaf && b.viaf)
                    ? 'Ein Bestand verwendet nur GND, der andere nur VIAF. Für den Vergleich fehlt die Zuordnung zwischen den Registern.'
                    : 'Keine Kennung stimmt direkt überein. Dieselbe Person kann in beiden Beständen unterschiedlich erfasst sein.';
            output.replaceChildren(count, node('p', explanation), note);
            if (tools.childElementCount) count.after(tools);
            if (notify) onPair([left.identity, right.identity]);
            return;
        }
        const band = node('div', null, 'band');
        band.setAttribute('aria-hidden', 'true');
        for (const group of sets) {
            const segment = node('span');
            segment.style.width = (total ? 100 * group.length / total : 0) + '%';
            band.append(segment);
        }
        output.replaceChildren(count, band, roles, note);
        if (tools.childElementCount) count.after(tools);
        if (notify) onPair([left.identity, right.identity]);
    }
    for (const select of selectors) select.onchange = () => draw(+selectors[0].value, +selectors[1].value, true);
    const selected = pair?.map(id => groups.findIndex(g => g.identity === id));
    if (selected?.length === 2 && selected.every(i => i >= 0) && selected[0] !== selected[1]) draw(...selected, false);
    else draw(0, 1, false);
    return root;
}
