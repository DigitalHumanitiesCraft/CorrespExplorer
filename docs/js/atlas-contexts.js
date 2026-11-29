import { formatNumber, formatSingleDate, plural } from './formatters.js';
import { foldText, isKnownPlace, personAuthority, safeUrl } from './utils.js';

const SVG = 'http://www.w3.org/2000/svg';
const compareText = new Intl.Collator('de');
const PAGE_SIZE = 20;

function sourceKey(row) {
    return row.source || row.importKey || JSON.stringify([row.series, row.collection]);
}

function recordKey(row) {
    if (row.url) return JSON.stringify(['url', row.bib, row.url, row.key]);
    if (row.key) return JSON.stringify(['edition', row.bib, row.key]);
    const id = row.letter?.id;
    // Position-based identifiers repeat when the same source is loaded in different slices.
    return id && !/^(?:letter|cs)-\d+$/.test(id) ? 'local:' + id : 'row:' + row.id;
}

function uniqueSourceRecords(rows) {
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

function identityOf(person) {
    const ref = personAuthority(person);
    const authority = ref?.authority.toLowerCase();
    const id = ref && String(ref.id).trim();
    return authority && authority !== 'unknown' && id ? authority + ':' + id : null;
}

function personLabel(person) {
    const name = person.name?.trim();
    if (name) return name;
    const ref = personAuthority(person);
    return ref ? ref.authority.toUpperCase() + ' ' + ref.id : '';
}

function mentionedPersonKey(person, row) {
    const identity = identityOf(person);
    if (identity) return identity;
    const label = personLabel(person);
    if (!label || /^(?:\[?unbekannt\]?|unknown|\[?\?\]?)$/i.test(label)) return null;
    // A local register pointer or a spelling can only identify a mention within its own source.
    return JSON.stringify([sourceKey(row), person.localRef || label]);
}

function placeIdentity(place, row) {
    if (place.geonames_id) return 'geonames:' + place.geonames_id;
    return JSON.stringify([sourceKey(row), place.ref || place.name]);
}

function endpoints(row) {
    const from = row.letter?.place_sent;
    if (!isKnownPlace(from)) return [];
    return (row.letter?.places_received ?? []).filter(place => place.type !== 'original' && isKnownPlace(place)).map(to => ({
        key: JSON.stringify([placeIdentity(from, row), placeIdentity(to, row)]),
        label: (from.name || 'GeoNames ' + from.geonames_id) + ' → ' + (to.name || 'GeoNames ' + to.geonames_id),
        uncertain: row.placeUncertain || from.inferred || to.inferred || from.cert === 'low' || to.cert === 'low'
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
        return { title, provider, source, records, years, undated, matches: ref?.matches };
    });
}

function sharedCorrespondents(collections) {
    const identities = new Map();
    for (const [index, group] of collections.entries()) {
        for (const row of group.records) {
            const people = [...(row.senders ?? []), ...(row.recipients ?? [])];
            for (const person of people) {
                const identity = identityOf(person);
                const name = personLabel(person);
                if (!identity || !name || person.isOrganization) continue;
                if (!identities.has(identity)) identities.set(identity, { name, sources: new Map() });
                const { sources } = identities.get(identity);
                if (!sources.has(index)) sources.set(index, new Set());
                sources.get(index).add(row);
            }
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

function profile(group, axis, year) {
    const height = 36;
    const span = axis.last - axis.first + 1;
    const bars = svgNode('svg', {
        viewBox: '0 0 ' + span + ' ' + height,
        preserveAspectRatio: 'none',
        'aria-hidden': 'true',
        class: 'atlas-contexts__profile'
    });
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
        ? evidenceButton(rows, plural(rows.length, 'Nachweis', 'Nachweise') + ' öffnen', title, openRecords)
        : element('span', '0 Nachweise');
}

function renderProfiles(collections, validYears, selectedYear, openRecords, changeYear) {
    const section = element('div', undefined, 'atlas-contexts__profiles');
    const axis = validYears.length ? {
        first: validYears[0],
        last: validYears.at(-1),
        peak: collections.reduce((peak, group) => {
            for (const records of group.years.values()) peak = Math.max(peak, records.length);
            return peak;
        }, 1)
    } : null;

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
            ? 'Für diese Auswahl sind nur Nachweise ohne Jahreszuordnung dokumentiert.'
            : 'Diese Auswahl enthält keine Briefnachweise.'));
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
        if (group.provider) heading.append(element('small', group.provider));
        if (group.matches) {
            const sent = group.records.filter(row => row.senders.some(group.matches)).length;
            const received = group.records.filter(row => row.recipients.some(group.matches)).length;
            heading.append(element('small', plural(group.records.length, 'Nachweis', 'Nachweise') +
                ' im Zeitraum, ' + formatNumber(sent) + ' als Absender, ' + formatNumber(received) + ' als Empfänger'));
        }
        source.append(heading);
        if (axis) {
            const marks = element('div', undefined, 'atlas-contexts__marks');
            marks.append(profile(group, axis, selectedYear));
            source.append(marks);
        }
        const evidence = element('div', undefined, 'atlas-contexts__evidence');
        const title = group.title || 'Bestand';
        if (axis) {
            evidence.append(summaryButton(group.years.get(selectedYear) ?? [], title + ', ' + selectedYear, openRecords));
        }
        if (group.undated.length) {
            const undatedLabel = plural(group.undated.length, 'Nachweis', 'Nachweise') + ' ohne Jahr öffnen';
            evidence.append(evidenceButton(group.undated, undatedLabel, title, openRecords));
        }
        source.append(evidence);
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
    section.append(element('h2', 'Datierungswiderspruch im HSA'));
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
            const link = element('a', sourceLabel);
            link.id = 'atlas-date-source-' + id;
            input.setAttribute('aria-describedby', link.id);
            link.href = href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            option.append(' (', link, ')');
        }
        controls.append(option);
    }
    section.append(controls, evidenceButton([row], 'Briefnachweis öffnen', 'Datierungswiderspruch', openRecords));
    return section;
}

function renderShared(collections, openRecords) {
    const people = sharedCorrespondents(collections);
    if (!people.length) return element('p',
        'In dieser Auswahl ist keine Person über dieselbe Normdaten-ID in mehreren Beständen belegt.', 'atlas-contexts__muted');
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
            name.append(element('small', plural(person.sources.size, 'Bestand', 'Bestände')));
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
            const name = foldText(group.label);
            return tokens.every(token => name.includes(token));
        }) : groups;
        list.replaceChildren(...matching.slice(0, limit).map(group => {
            const item = element('li', undefined, 'atlas-contexts__row');
            const name = element('span', group.label);
            if (group.uncertain) name.append(element('small', formatNumber(group.uncertain) + ' mit unsicherer Ortsangabe'));
            item.append(name, summaryButton(group.rows, group.label, openRecords));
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

export function mountAtlasContexts(stage, { openRecords, onYearChange, onDateReadingChange }) {
    let currentRows;
    let currentOptions;
    let kind = 'mentions';

    function update(rows, { view = 'collections', capabilities = atlasContextCapabilities(rows),
        comparison, collectionYear, datedConflict } = {}) {
        currentRows = rows;
        currentOptions = { view, capabilities, comparison, collectionYear, datedConflict };
        stage.classList.add('atlas-contexts');
        if (view === 'collections') {
            const groups = collectionsOf(rows, comparison?.sources);
            const title = element('h1', comparison ? comparison.person + ' in zwei Editionen' : 'Bestände vergleichen');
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
            const profiles = renderProfiles(groups, years, year, openRecords, value => {
                onYearChange?.(value);
                update(currentRows, { ...currentOptions, collectionYear: value });
                stage.querySelector('#atlas-context-year')?.focus();
            });
            if (comparison) {
                stage.replaceChildren(title, renderIdentity(comparison), profiles);
                if (datedConflict) stage.append(renderDateConflict(datedConflict, openRecords, onDateReadingChange));
            } else {
                stage.replaceChildren(title, profiles, renderShared(groups, openRecords));
            }
            return;
        }

        const modes = [['mentions', 'Erwähnungen'], ['places', 'Ortsverbindungen']]
            .filter(([mode]) => capabilities[mode]);
        if (!modes.some(([mode]) => mode === kind)) kind = modes[0]?.[0] ?? 'mentions';
        const title = element('h1', modes.length > 1 ? 'Zusammenhänge' : (modes[0]?.[1] ?? 'Zusammenhänge'));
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
            ? 'Gezählt werden Briefe mit dokumentierter Erwähnung der genannten Person. Eine Person kann im selben Brief auch Absenderin oder Empfängerin sein.'
            : 'Pro Verbindung zählen die Briefe mit belegtem Absende- und Empfangsort. Der Pfeil zeigt die Schreibrichtung zwischen diesen beiden Ortsangaben.', 'atlas-contexts__muted');
        stage.replaceChildren(title, ...(modes.length > 1 ? [controls] : []), definition,
            renderConnections(contextGroups(rows, kind), kind, openRecords));
    }

    return { update };
}
