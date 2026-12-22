import { formatNumber, formatSingleDate, plural } from './formatters.js';
import { foldText, searchableText, isKnownPlace, personAuthority, safeUrl } from './utils.js';

import { authorityKey } from './atlas-role-review.js';
import { metadataCoverage } from './atlas-coverage.js';
import { renderOverlap, reviewedRoles } from './atlas-overlap.js';

const SVG = 'http://www.w3.org/2000/svg';
const compareText = new Intl.Collator('de');
const PAGE_SIZE = 20;

function sourceKey(row) {
    return row.importStatus?.page?.query || row.source || row.importKey || JSON.stringify([row.series, row.collection]);
}

function recordKey(row) {
    // Separate result positions can describe the same letter. Keep both descriptions.
    if (row.importStatus?.page) return row.id;
    if (row.sourcePosition) return JSON.stringify(['occurrence', row.letter.id, row.sourcePosition]);
    if (row.url) return JSON.stringify(['url', row.bib, row.url, row.key]);
    if (row.key) return JSON.stringify(['edition', row.bib, row.key]);
    const id = row.letter?.id;
    // Position-based identifiers repeat when the same source is loaded in different slices.
    return id && !/^(?:letter|cs)-\d+$/.test(id) ? 'local:' + id : 'row:' + row.id;
}

export function uniqueSourceRecords(rows) {
    const bySource = new Map();
    for (const row of rows) {
        const source = sourceKey(row);
        if (!bySource.has(source)) bySource.set(source, new Map());
        const records = bySource.get(source);
        const record = recordKey(row);
        if (!records.has(record)) records.set(record, row);
    }
    return bySource;
}

function personLabel(person) {
    const name = person.name?.trim();
    if (name) return name;
    const ref = personAuthority(person);
    return ref ? ref.authority.toUpperCase() + ' ' + ref.id : '';
}

function mentionedPersonKey(person, row) {
    const identity = authorityKey(person);
    if (identity) return identity;
    const label = personLabel(person);
    if (!label || /^(?:\[?unbekannt\]?|unknown|\[?\?\]?)$/i.test(label)) return null;
    // A local register pointer or a spelling can only identify a mention within its own source.
    return JSON.stringify([row.source || sourceKey(row), person.localRef || label]);
}

function placeIdentity(place, row) {
    if (place.geonames_id) return 'geonames:' + place.geonames_id;
    return JSON.stringify([row.source || sourceKey(row), place.ref || place.name]);
}

function endpoints(row) {
    const from = row.letter?.place_sent;
    if (!isKnownPlace(from)) return [];
    return (row.letter?.places_received ?? []).filter(place => place.type !== 'original' && isKnownPlace(place)).map(to => ({
        key: JSON.stringify([placeIdentity(from, row), placeIdentity(to, row)]),
        label: (from.name || 'GeoNames ' + from.geonames_id) + ' → ' + (to.name || 'GeoNames ' + to.geonames_id),
        uncertain: row.placeUncertain || from.inferred || to.inferred || [from, to].some(p => ['low', 'medium'].includes(p.cert))
    }));
}

export function atlasContextCapabilities(rows) {
    return {
        collections: new Set(rows.map(sourceKey)).size > 1,
        mentions: rows.some(row => (row.mentions ?? []).some(person => mentionedPersonKey(person, row))),
        places: rows.some(row => endpoints(row).length > 0)
    };
}

function collectionsOf(rows, references = []) {
    const countsBySource = uniqueSourceRecords(rows);
    const inputs = references.length
        ? references.map(ref => [countsBySource.get(ref.source), ref])
        : [...countsBySource.values()].map(group => [group]);
    return inputs.map(([group, ref]) => {
        const years = new Map();
        const undated = [];
        const records = group ? [...group.values()] : [];
        const { collection, provider, source } = ref
            ? { collection: ref.title, provider: '', source: ref.source } : records[0];
        // The catalogue includes legacy typographic control codes in some source titles.
        const title = collection?.replace(/\u0096/g, '–').replace(/\u0097/g, '—');
        for (const row of records) {
            if (!Number.isInteger(row.year)) {
                undated.push(row);
                continue;
            }
            if (!years.has(row.year)) years.set(row.year, []);
            years.get(row.year).push(row);
        }
        return { title, provider, source: records[0]?.importStatus?.page?.query || source, identity: ref?.source || sourceKey(records[0]), records, years, undated, dataset: ref?.dataset, matches: ref?.matches };
    });
}

function sharedCorrespondents(collections) {
    const identities = new Map();
    for (const [index, group] of collections.entries()) {
        const review = reviewedRoles(group.records, {}, ['senders', 'recipients']);
        for (const [identity, { name, parties }] of review.index) {
            if (!identities.has(identity)) identities.set(identity, { identity, name, sources: new Map() });
            identities.get(identity).sources.set(index, parties);
        }
    }
    return [...identities.values()].filter(person => person.sources.size > 1).sort((a, b) =>
        b.sources.size - a.sources.size || compareText.compare(a.name, b.name));
}

function contextGroups(rows, kind) {
    const groups = new Map();
    for (const records of uniqueSourceRecords(rows).values()) {
        for (const row of records.values()) {
            const entries = kind === 'mentions'
                ? (row.mentions ?? []).map(person => ({
                    key: mentionedPersonKey(person, row), label: personLabel(person)
                }))
                : endpoints(row);
            const seen = new Set();
            for (const entry of entries) {
                if (!entry.key || seen.has(entry.key)) continue;
                seen.add(entry.key);
                if (!groups.has(entry.key)) groups.set(entry.key, { label: entry.label, rows: [], uncertain: 0 });
                const group = groups.get(entry.key);
                group.rows.push(row);
                if (entry.uncertain) group.uncertain++;
            }
        }
    }
    return [...groups.values()].sort((a, b) =>
        b.rows.length - a.rows.length || compareText.compare(a.label, b.label));
}

function element(tag, value, className) {
    const result = document.createElement(tag);
    if (value !== undefined) result.textContent = value;
    if (className) result.className = className;
    return result;
}

function svgNode(tag, attributes) {
    const result = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attributes)) result.setAttribute(key, value);
    return result;
}

function profile(group, axis, year, showYear = false) {
    const height = 36;
    const span = axis.last - axis.first + 1;
    const bars = svgNode('svg', {
        viewBox: '0 0 ' + span + ' ' + height,
        preserveAspectRatio: 'none',
        'aria-hidden': 'true',
        class: 'atlas-contexts__profile'
    });
    if (showYear) {
        const x = year - axis.first + 0.44;
        bars.append(svgNode('line', { x1: x, x2: x, y1: 0, y2: height, class: 'atlas-contexts__year-mark' }));
    }
    for (const [date, records] of group.years) {
        const barHeight = records.length * (height - 2) / axis.peak;
        bars.append(svgNode('rect', {
            x: date - axis.first,
            y: height - barHeight,
            width: 0.88,
            height: barHeight,
            class: date === year ? 'atlas-contexts__bar--selected' : 'atlas-contexts__bar'
        }));
    }
    return bars;
}

function evidenceButton(rows, label, title, openRecords) {
    const button = element('button', label, 'atlas-contexts__link');
    button.type = 'button';
    button.setAttribute('aria-label', label + ', ' + title);
    button.addEventListener('click', () => openRecords(rows, title));
    return button;
}

function summaryButton(rows, title, openRecords) {
    return rows.length
        ? evidenceButton(rows, plural(rows.length, 'Brief', 'Briefe') + ' öffnen', title, openRecords)
        : element('span', '0 Briefe');
}

function profileAxis(collections, validYears) {
    return validYears.length ? {
        first: validYears[0],
        last: validYears.at(-1),
        peak: collections.reduce((peak, group) => {
            for (const records of group.years.values()) peak = Math.max(peak, records.length);
            return peak;
        }, 1)
    } : null;
}

export function coverageDetails(rows, title, openRecords, recordsMentions) {
    const details = element('details', undefined, 'atlas-coverage');
    details.append(element('summary', 'Erschließung prüfen'));
    details.addEventListener('toggle', () => {
        if (!details.open || details.children.length > 1) return;
        details.append(element('p', plural(rows.length, 'Brief', 'Briefe') +
            ' in dieser Auswahl. Pro Merkmal zählt jeder Brief einmal. Die Prüfung erfasst nur die geladenen Angaben. Im Text können weitere Personen vorkommen.'));
        for (const {label, labels, buckets} of metadataCoverage(rows, recordsMentions)) {
            const group = element('div');
            group.append(element('strong', label));
            for (const [key, records] of Object.entries(buckets)) {
                const name = labels[key];
                const count = formatNumber(records.length);
                const button = element('button');
                button.type = 'button';
                button.disabled = !records.length;
                button.append(element('span', name), element('b', count));
                const caption = [title,label,name].join(' / ');
                button.setAttribute('aria-label', caption + ', ' + plural(records.length, 'Brief', 'Briefe'));
                button.onclick = () => openRecords(records, caption, null, button);
                group.append(button);
            }
            details.append(group);
        }
    });
    return details;
}

function renderProfiles(collections, validYears, selectedYear, openRecords, changeYear, sourceRows = []) {
    const withMentions = new Set(sourceRows.filter(row => row.mentions?.length).map(sourceKey));
    const section = element('div', undefined, 'atlas-contexts__profiles');
    const axis = profileAxis(collections, validYears);

    if (axis) {
        const label = element('label', 'Vergleichsjahr');
        label.htmlFor = 'atlas-context-year';
        const field = element('select');
        field.id = 'atlas-context-year';
        for (const year of validYears) field.add(new Option(String(year), String(year)));
        field.value = String(selectedYear);
        field.addEventListener('change', () => changeYear(Number(field.value)));
        const controls = element('div', undefined, 'atlas-contexts__tools');
        const scale = element('span', axis.first + (axis.first === axis.last ? '' : '–' + axis.last) +
            ', bis ' + formatNumber(axis.peak) + ' je Jahr', 'atlas-contexts__muted');
        controls.append(label, field, scale);
        section.append(controls);
    } else {
        const hasUndated = collections.some(group => group.undated.length > 0);
        section.append(element('p', hasUndated
            ? 'Für diese Auswahl sind nur Briefe ohne Jahreszuordnung dokumentiert.'
            : 'Diese Auswahl enthält keine Briefe.'));
    }

    const list = element('ul', undefined, 'atlas-contexts__list');
    list.setAttribute('role', 'list');
    for (const group of collections) {
        const source = element('li', undefined, 'atlas-contexts__source');
        const heading = element('div', undefined, 'atlas-contexts__source-name');
        const href = safeUrl(group.source);
        if (href) {
            const link = element('a', group.title || 'Bestand');
            link.href = href;
            heading.append(link);
        } else {
            heading.append(element('span', group.title || 'Bestand'));
        }
        heading.append(evidenceButton(group.records, plural(group.records.length, 'Brief', 'Briefe'),
            group.title || 'Bestand', openRecords));
        if (group.provider) heading.append(element('small', group.provider));
        source.append(heading);
        if (axis) {
            const marks = element('div', undefined, 'atlas-contexts__marks');
            const bars = profile(group, axis, selectedYear);
            for (const rect of bars.querySelectorAll('rect')) {
                const year = axis.first + Number(rect.getAttribute('x'));
                const count = group.years.get(year).length;
                const hint = svgNode('title', {});
                hint.textContent = year + ' / ' + plural(count, 'Brief', 'Briefe');
                rect.append(hint);
                rect.style.cursor = 'pointer';
                rect.addEventListener('click', () => changeYear(year));
            }
            marks.append(bars);
            source.append(marks);
        }
        const evidence = element('div', undefined, 'atlas-contexts__evidence');
        const title = group.title || 'Bestand';
        if (axis) {
            evidence.append(summaryButton(group.years.get(selectedYear) ?? [], title + ', ' + selectedYear, openRecords));
        }
        if (group.undated.length) {
            const undatedLabel = plural(group.undated.length, 'Brief', 'Briefe') + ' ohne Einzeljahr öffnen';
            evidence.append(evidenceButton(group.undated, undatedLabel, title + ' / ohne Einzeljahr', openRecords));
        }
        source.append(evidence);
        if (group.records.length) source.append(coverageDetails(group.records, title, openRecords, withMentions.has(sourceKey(group.records[0])) || undefined));
        list.append(source);
    }
    section.append(list);
    return section;
}

function renderIdentity(comparison) {
    const identity = element('p', undefined, 'atlas-contexts__identity');
    const links = comparison.sources.map(ref => [ref.label, ref.identifier]);
    links.push(['Zuordnung der Deutschen Nationalbibliothek', comparison.authoritySource]);
    for (const [label, url] of links) {
        const href = safeUrl(url);
        if (!href) continue;
        const link = element('a', label);
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        identity.append(link);
    }
    return identity;
}

function renderDateConflict(row, openRecords, onDateReadingChange) {
    const section = element('section', undefined, 'atlas-contexts__date-conflict');
    const controls = element('fieldset');
    controls.append(element('legend', 'Datierung für die Auswertung'));
    for (const { id, date, label: sourceLabel, source } of row.dateReadings) {
        const option = element('div', undefined, 'atlas-contexts__date-option');
        const label = element('label');
        const input = element('input');
        input.type = 'radio';
        input.name = 'atlas-date-reading';
        input.value = id;
        input.checked = id === row.dateDecision.choice;
        input.addEventListener('change', () => onDateReadingChange(id));
        label.append(input, formatSingleDate(date));
        option.append(label);
        const href = safeUrl(source);
        if (href) {
            const link = element('a', id === 'cmif' ? 'CMIF-Briefverzeichnis' : sourceLabel);
            link.id = 'atlas-date-source-' + id;
            input.setAttribute('aria-describedby', link.id);
            link.href = href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            option.append(' (', link, ')');
        }
        controls.append(option);
    }
    section.append(controls, evidenceButton([row], 'Betroffenen Brief öffnen', 'Datierungswiderspruch', openRecords));
    return section;
}


function comparisonIcon(kind) {
    const icon = svgNode('svg', {
        viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5',
        'aria-hidden': 'true', focusable: 'false', class: 'atlas-contexts__icon'
    });
    const shape = kind === 'calendar'
        ? 'M4 4h12v13H4z M4 8h12 M7 2v4 M13 2v4 M8 12h4'
        : 'M7 5h10 M7 10h10 M7 15h10 M3 5h1 M3 10h1 M3 15h1';
    icon.append(svgNode('path', { d: shape, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    return icon;
}

function mountEditionComparison(stage, title, { comparison, groups, changeYear, openRecords, onDateReadingChange, syncEdition }) {
    const header = element('header', undefined, 'atlas-contexts__comparison-head');
    const toolbar = element('div', undefined, 'atlas-contexts__tools');
    const yearLabel = element('label', 'Vergleichsjahr');
    const yearPicker = element('select');
    yearPicker.id = 'atlas-context-year';
    yearLabel.htmlFor = yearPicker.id;
    yearPicker.addEventListener('change', () => changeYear(Number(yearPicker.value)));
    const authority = element('details', undefined, 'atlas-contexts__authority');
    authority.append(element('summary', 'Normdaten'), renderIdentity(comparison));
    toolbar.append(yearLabel, yearPicker, authority);
    header.append(title, toolbar);

    const list = element('ul', undefined, 'atlas-contexts__list atlas-contexts__comparison');
    list.setAttribute('role', 'list');
    const empty = element('p');
    const scale = element('p', undefined, 'atlas-contexts__scale');
    stage.replaceChildren(header, empty, list, scale);

    const rows = groups.map(group => {
        const item = element('li', undefined, 'atlas-contexts__edition');
        const heading = element('div', undefined, 'atlas-contexts__edition-head');
        const identity = element('div', undefined, 'atlas-contexts__edition-id');
        const link = element('a', group.title);
        link.href = safeUrl(group.source);
        const totals = element('details', undefined, 'atlas-contexts__totals');
        const total = element('summary');
        const roles = element('p');
        totals.append(total, roles);
        identity.append(link, totals);
        const actions = element('div', undefined, 'atlas-contexts__edition-actions');
        const selected = element('button', undefined, 'atlas-contexts__link atlas-contexts__selected-count');
        selected.type = 'button';
        const count = element('span');
        const mobileYear = element('span', undefined, 'atlas-contexts__selected-year');
        selected.append(comparisonIcon('records'), count, mobileYear);
        const zero = element('span', '0', 'atlas-contexts__zero-count');
        const zeroYear = element('span', undefined, 'atlas-contexts__selected-year');
        zero.append(zeroYear);
        const dateToggle = element('button', undefined, 'atlas-contexts__link atlas-contexts__date-toggle');
        dateToggle.type = 'button';
        dateToggle.hidden = true;
        dateToggle.append(comparisonIcon('calendar'), 'Datierung');
        dateToggle.setAttribute('aria-label', 'Datierung prüfen');
        dateToggle.setAttribute('aria-controls', 'atlas-edition-date');
        dateToggle.setAttribute('aria-expanded', 'false');
        actions.append(dateToggle, selected, zero);
        heading.append(identity, actions);
        const marks = element('div', undefined, 'atlas-contexts__marks');
        const undated = element('div');
        item.append(heading, marks, undated);
        list.append(item);

        let yearRecords = [];
        let yearTitle;
        let conflict;
        let datePanel;
        selected.addEventListener('click', () => openRecords(yearRecords, yearTitle, group.dataset));
        dateToggle.addEventListener('click', () => {
            datePanel.hidden = !datePanel.hidden;
            dateToggle.setAttribute('aria-expanded', String(!datePanel.hidden));
        });

        return (group, axis, year, datedConflict) => {
            total.textContent = formatNumber(group.records.length) + ' gesamt';
            const countRole = key => group.records.filter(row => row[key].some(group.matches)).length;
            roles.textContent = formatNumber(countRole('senders')) + ' als Absender, ' +
                formatNumber(countRole('recipients')) + ' als Empfänger';
            yearRecords = group.years.get(year) ?? [];
            yearTitle = group.title + ', ' + year;
            syncEdition?.(group.dataset, yearRecords, yearTitle);
            count.textContent = formatNumber(yearRecords.length);
            mobileYear.textContent = zeroYear.textContent = ' in ' + year;
            const label = plural(yearRecords.length, 'Brief', 'Briefe') + ' für ' + year;
            // The name starts with the visible text ("4 in 1900") so voice control can address it.
            selected.setAttribute('aria-label', formatNumber(yearRecords.length) + ' in ' + year + ' öffnen: ' + label + ', ' + group.title);
            selected.title = label + ' öffnen';
            selected.hidden = !yearRecords.length;
            zero.hidden = !axis || yearRecords.length > 0;
            marks.hidden = !axis;
            if (axis) {
                const graph = profile(group, axis, year, true);
                if (stage.closest('.reading-workspace')) {
                    for (const rect of graph.querySelectorAll('rect')) {
                        const markYear = Number(rect.getAttribute('x')) + axis.first;
                        rect.style.cursor = 'pointer';
                        rect.addEventListener('click', () => {
                            changeYear(markYear);
                            selected.focus({preventScroll:true});
                            selected.click();
                        });
                    }
                }
                marks.replaceChildren(graph);
            }
            undated.replaceChildren();
            undated.hidden = !group.undated.length;
            if (group.undated.length) {
                const label = plural(group.undated.length, 'Brief', 'Briefe') + ' ohne Einzeljahr öffnen';
                undated.append(evidenceButton(group.undated, label, group.title + ' / ohne Einzeljahr', openRecords));
            }
            if (datedConflict && datedConflict.series === group.dataset) {
                conflict = datedConflict;
                if (!datePanel) {
                    datePanel = renderDateConflict(conflict, (_, evidenceTitle) => openRecords([conflict], evidenceTitle), onDateReadingChange);
                    datePanel.id = 'atlas-edition-date';
                    datePanel.hidden = true;
                    item.append(datePanel);
                    dateToggle.hidden = false;
                }
                for (const input of datePanel.querySelectorAll('input[type="radio"]')) {
                    input.checked = input.value === conflict.dateDecision.choice;
                }
            }
        };
    });

    let previousYears = '';
    return (groups, years, year, datedConflict) => {
        const key = years.join(',');
        if (key !== previousYears) {
            yearPicker.replaceChildren(...years.map(value => new Option(String(value), String(value))));
            previousYears = key;
        }
        yearPicker.value = String(year);
        yearPicker.disabled = !years.length;
        empty.hidden = years.length > 0;
        empty.textContent = groups.some(group => group.undated.length)
            ? 'Für diese Auswahl sind nur Briefe ohne Jahreszuordnung dokumentiert.'
            : 'Diese Auswahl enthält keine Briefe.';
        const axis = profileAxis(groups, years);
        scale.hidden = !axis;
        if (axis) {
            scale.replaceChildren(element('span', axis.first), element('span', 'bis ' +
                formatNumber(axis.peak) + ' Briefe / Jahr'), element('span', axis.last));
        }
        for (const [index, updateRow] of rows.entries()) updateRow(groups[index], axis, year, datedConflict);
    };
}

function renderShared(collections, openRecords) {
    const people = sharedCorrespondents(collections);
    if (!people.length) return element('p',
        'Keine gemeinsame Kennung für Versand oder Empfang nach der Rollenprüfung.', 'atlas-contexts__muted');
    const section = element('section', undefined, 'atlas-contexts__shared');
    section.append(element('h2', 'Gemeinsame Korrespondierende'));
    const list = element('ul', undefined, 'atlas-contexts__list');
    list.setAttribute('role', 'list');
    const more = element('button', 'Weitere anzeigen', 'atlas-contexts__more');
    more.type = 'button';
    let visible = 0;
    function appendPeople() {
        const next = people.slice(visible, visible + PAGE_SIZE);
        for (const person of next) {
            const row = element('li', undefined, 'atlas-contexts__row');
            const records = [...person.sources.values()].flatMap(group => [...group]);
            const name = element('span', person.name);
            const [scheme, id] = person.identity.split(':');
            const scope = collections.length > 2 ? ', ' + plural(person.sources.size, 'Bestand', 'Bestände') : '';
            name.append(element('small', scheme.toUpperCase() + ' ' + id + scope));
            row.append(name, summaryButton(records, person.name, openRecords));
            list.append(row);
        }
        visible += next.length;
        more.hidden = visible >= people.length;
        if (document.activeElement === more) list.children[visible - next.length]?.querySelector('button')?.focus();
    }
    more.onclick = appendPeople;
    appendPeople();
    section.append(list, more);
    return section;
}

function renderConnections(groups, kind, openRecords) {
    const body = element('div', undefined, 'atlas-contexts__connections');
    if (!groups.length) {
        const subject = kind === 'mentions' ? 'Personenerwähnungen' : 'Ortsverbindungen';
        body.append(element('p', 'Für diese Auswahl sind keine ' + subject + ' dokumentiert.'));
        return body;
    }

    const search = element('input');
    search.type = 'search';
    search.id = 'atlas-context-search';
    const label = element('label', kind === 'mentions' ? 'Erwähnte Personen suchen' : 'Ortsverbindungen suchen');
    label.htmlFor = search.id;
    const tools = element('div', undefined, 'atlas-contexts__tools');
    tools.hidden = groups.length <= PAGE_SIZE;
    tools.append(label, search);
    const list = element('ul', undefined, 'atlas-contexts__list');
    list.setAttribute('role', 'list');
    const more = element('button', 'Weitere anzeigen', 'atlas-contexts__more');
    more.type = 'button';
    const message = element('p', 'Keine Übereinstimmung.', 'atlas-contexts__muted');
    message.setAttribute('role', 'status');
    let limit = PAGE_SIZE;

    function render() {
        const tokens = foldText(search.value).split(/[\s,→]+/).filter(Boolean);
        const matching = tokens.length ? groups.filter(group => {
            const name = searchableText(group.label);
            return tokens.every(token => name.includes(token));
        }) : groups;
        list.replaceChildren(...matching.slice(0, limit).map(group => {
            const item = element('li', undefined, 'atlas-contexts__row');
            const name = element('span', group.label);
            if (group.uncertain) name.append(element('small', formatNumber(group.uncertain) + ' mit unsicherer Ortsangabe'));
            const button = summaryButton(group.rows, group.label, openRecords);
            if (kind === 'mentions') {
                button.textContent = plural(group.rows.length, 'Brief', 'Briefe');
                button.append(document.createTextNode(' →'));
            }
            item.append(name, button);
            return item;
        }));
        more.hidden = matching.length <= limit;
        message.hidden = matching.length > 0;
    }
    search.addEventListener('input', () => {
        limit = PAGE_SIZE;
        render();
    });
    more.addEventListener('click', () => {
        const firstNew = limit;
        limit += PAGE_SIZE;
        render();
        list.children[firstNew]?.querySelector('button')?.focus();
    });
    render();
    body.append(tools, list, message, more);
    return body;
}

export function mountAtlasContexts(stage, { openRecords, onPair, onYearChange, onDateReadingChange, syncEdition }) {
    let currentRows;
    let currentOptions;
    let kind = 'mentions';
    let activeComparison;
    let updateComparison;
    let concordance = {};

    function update(rows, { view = 'collections', capabilities = atlasContextCapabilities(rows),
        comparison, collectionYear, datedConflict, overlapPair, seriesLabels, sourceRows } = {}) {
        if (concordance.sourceRows !== sourceRows) {
            concordance = { sourceRows, data: comparison?.concordance, active: Boolean(comparison?.concordance) };
        }
        currentRows = rows;
        currentOptions = { view, capabilities, comparison, collectionYear, datedConflict, overlapPair, seriesLabels, sourceRows };
        if (view !== 'collections' || !comparison) activeComparison = undefined;
        if (view === 'overlap') {
            const title = element('h1', 'Verflechtungen');
            title.id = 'atlas-contexts-heading';
            stage.replaceChildren(title);
            if (comparison && datedConflict) {
                const conflict = renderDateConflict(datedConflict, openRecords, onDateReadingChange);
                const included = rows.includes(datedConflict);
                conflict.prepend(element('p', 'Brief ' + datedConflict.letter.id + (included
                    ? ' liegt in der Auswahl.' : ' liegt außerhalb der Auswahl.')));
                stage.append(conflict);
            }
            stage.append(renderOverlap(collectionsOf(rows), overlapPair, onPair, openRecords, seriesLabels, concordance));
            return;
        }
        if (view === 'collections') {
            const groups = collectionsOf(rows, comparison?.sources);
            const title = element('h1', comparison ? comparison.person + ' in zwei Editionen' : 'Bestände vergleichen');
            title.id = 'atlas-contexts-heading';
            if (groups.length < 2) {
                stage.replaceChildren(title, element('p', 'Für den Vergleich müssen mindestens zwei Bestände in der Auswahl liegen.'));
                return;
            }
            const years = [...new Set(groups.flatMap(group => [...group.years.keys()]))].sort((a, b) => a - b);
            let year = collectionYear ?? comparison?.year;
            if (!years.includes(year)) {
                const coverage = date => groups.filter(group => group.years.has(date)).length;
                year = years.reduce((best, date) => coverage(date) > coverage(best) ? date : best, years[0] ?? null);
            }
            const changeYear = value => {
                onYearChange?.(value);
                update(currentRows, { ...currentOptions, collectionYear: value });
                stage.querySelector('#atlas-context-year')?.focus();
            };
            if (comparison) {
                if (activeComparison !== comparison) {
                    updateComparison = mountEditionComparison(stage, title, { comparison, groups, changeYear, openRecords, onDateReadingChange, syncEdition });
                    activeComparison = comparison;
                }
                updateComparison(groups, years, year, datedConflict);
            } else {
                const profiles = renderProfiles(groups, years, year, openRecords, changeYear, currentOptions.sourceRows);
                stage.replaceChildren(title, profiles, renderShared(groups, openRecords));
            }
            return;
        }

        const modes = [['mentions', 'Erwähnungen'], ['places', 'Ortsverbindungen']]
            .filter(([mode]) => capabilities[mode]);
        if (!modes.some(([mode]) => mode === kind)) kind = modes[0]?.[0] ?? 'mentions';
        const title = element('h1', modes.length > 1 ? 'Zusammenhänge' : (modes[0]?.[1] ?? 'Zusammenhänge'));
        title.id = 'atlas-contexts-heading';
        const controls = element('div', undefined, 'atlas-contexts__tools');
        if (modes.length > 1) {
            controls.setAttribute('role', 'group');
            controls.setAttribute('aria-label', 'Zusammenhang wählen');
            for (const [mode, label] of modes) {
                const button = element('button', label, 'atlas-contexts__mode');
                button.type = 'button';
                button.dataset.mode = mode;
                button.setAttribute('aria-pressed', String(mode === kind));
                button.onclick = () => {
                    kind = mode;
                    update(currentRows, currentOptions);
                    stage.querySelector('[data-mode="' + mode + '"]')?.focus();
                };
                controls.append(button);
            }
        }
        const definition = element('p', kind === 'mentions'
            ? 'Jede Zeile zählt die Briefe, in denen die Person erwähnt wird. Sie kann im selben Brief auch selbst schreiben oder angeschrieben werden.'
            : 'Pro Verbindung zählen die Briefe mit belegtem Absende- und Empfangsort. Der Pfeil zeigt die Schreibrichtung zwischen diesen beiden Ortsangaben.', 'atlas-contexts__muted');
        stage.replaceChildren(title, ...(modes.length > 1 ? [controls] : []), definition,
            renderConnections(contextGroups(rows, kind), kind, openRecords));
    }

    return { update };
}
