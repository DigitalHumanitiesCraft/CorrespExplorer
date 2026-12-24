// Mentions Flow View
// Sankey diagram showing person mention relationships

import { escapeHtml, foldText, isUnnamedPerson, letterRecipients, letterSenders, mentionKeyIn, namedPersons, motionMs, personKey, searchableText } from '../utils.js';
import { plural } from '../formatters.js';
import { openLetterEvidence } from './letters-drawer.js';
import { elements } from '../dom-cache.js';
import { state } from '../state-manager.js';
import { bindCombobox, readTokens, renderDataTable } from './view-support.js';
import { languageCategory, languageColor, languageName } from '../selection-ui.js';
import { LANGUAGE_COLORS } from '../constants.js';

// Module state
let selectedMentionsPerson = null;
let followedFilter = null;
// The view opens with the most mentioned person until the reader names one
let chosenByReader = false;
// The person came from the filter of all views, so the choice ends with the filter
let chosenByFilter = false;
// Persons drawn on each side; the table below the figure lists every pair
const MOST_NODES = 15;

// External dependencies - injected via init
let getFilteredLetters = null;
let renderLanguageKey = null;
let mentionSelection = null;

// Below this width the side columns get short labels, the full name stays in a <title>
const NARROW_WIDTH = 480;

/**
 * Initialize mentions view with external dependencies
 * @param {Object} deps - External dependencies from explore.js
 */
export function initMentionsView(deps) {
    getFilteredLetters = deps.getFilteredLetters;
    renderLanguageKey = deps.renderLanguageKey;
    mentionSelection = deps.mentionSelection;

    initMentionsFlowViewInternal();
}

/**
 * Initialize the mentions flow view
 */
function initMentionsFlowViewInternal() {
    initMentionsPersonAutocomplete();
}

/**
 * Initialize autocomplete for person selection
 */
function initMentionsPersonAutocomplete() {
    const input = elements.getById('mentions-person-search');
    const dropdown = elements.getById('mentions-person-dropdown');
    if (!input || !dropdown) return;

    // Build persons list for autocomplete
    function getPersonsWithMentions() {
        // Letters that name a person, however often one letter does
        const personsMap = new Map();
        const keyOf = mentionKeyIn(state.getAllLetters());
        getFilteredLetters().forEach(letter => {
            const counted = new Set();
            (letter.mentions?.persons || []).forEach(person => {
                const id = keyOf(person);
                if (!id || counted.has(id) || isUnnamedPerson(person)) return;
                counted.add(id);
                if (!personsMap.has(id)) {
                    personsMap.set(id, { id, name: person.name || id, mentionCount: 0 });
                }
                personsMap.get(id).mentionCount++;
            });
        });

        return Array.from(personsMap.values())
            .sort((a, b) => b.mentionCount - a.mentionCount);
    }

    function selectPerson(person) {
        selectedMentionsPerson = person;
        chosenByReader = true;
        chosenByFilter = false;
        input.value = person.name;
        renderMentionsFlowForPerson(person);
    }

    const combobox = bindCombobox(input, dropdown, {
        onSelect: selectPerson,
        count: person => person.mentionCount
    });

    const showAllAlphabetically = () => {
        combobox.show(getPersonsWithMentions().sort((a, b) => a.name.localeCompare(b.name, 'de')));
    };

    input.addEventListener('input', () => {
        const query = foldText(input.value.trim());
        if (query.length < 1) {
            showAllAlphabetically();
            return;
        }

        // Every word of the query must occur in the name
        const queryWords = query.split(/\s+/);
        const filtered = getPersonsWithMentions().filter(p => {
            const name = searchableText(p.name);
            return queryWords.every(word => name.includes(word));
        });

        // Names starting with the query first, then by mention count
        filtered.sort((a, b) => {
            const aStartsWith = foldText(a.name).startsWith(query);
            const bStartsWith = foldText(b.name).startsWith(query);
            if (aStartsWith && !bStartsWith) return -1;
            if (!aStartsWith && bStartsWith) return 1;
            return b.mentionCount - a.mentionCount;
        });

        combobox.show(filtered);
    });

    input.addEventListener('focus', showAllAlphabetically);
}

function personNameOf(key) {
    for (const letter of state.getAllLetters()) {
        const person = [...letterSenders(letter), ...letterRecipients(letter), ...(letter.mentions?.persons || [])].find(p => personKey(p) === key);
        if (person?.name) return person.name;
    }
    return null;
}

/**
 * Who names a person and whom that person names, each with the letters themselves. A sender counts by
 * personKey, so one without authority record counts like any other.
 * @param {Array} letters
 * @param {string} key - personKey of the person
 * @param {function(Object): string} [keyOf] - key of a mention within the holding (mentionKeyIn)
 * @returns {{naming: Array, writers: Array, named: Array}} the letters that mention the person, their
 *   senders, and the persons mentioned in the person's own letters, the most frequent first
 */
export function mentionFlows(letters, key, keyOf = personKey) {
    const writers = new Map();
    const named = new Map();
    const naming = [];
    const add = (map, id, name, letter) => {
        if (!map.has(id)) map.set(id, { id, name, letters: [] });
        map.get(id).letters.push(letter);
    };
    for (const letter of letters) {
        const mentions = new Map((letter.mentions?.persons || []).map(p => [keyOf(p), p]));
        const senders = letterSenders(letter);
        const isSender = senders.some(p => personKey(p) === key);
        if (isSender) {
            for (const [id, p] of mentions) if (id && id !== key && !isUnnamedPerson(p)) add(named, id, p.name || id, letter);
        } else if (mentions.has(key)) {
            naming.push(letter);
            const known = namedPersons(letter, letterSenders);
            if (known.size) known.forEach((p, id) => add(writers, id, p.name || id, letter));
            else add(writers, '', 'Absender unbekannt', letter);
        }
    }
    const ordered = map => [...map.values()].sort((a, b) => b.letters.length - a.letters.length || a.name.localeCompare(b.name, 'de'));
    return { naming, writers: ordered(writers), named: ordered(named) };
}

/**
 * Main render function for mentions flow
 */
export function renderMentionsFlow() {
    const placeholder = elements.mentionsFlowPlaceholder;
    const filteredLetters = getFilteredLetters();
    renderLanguageKey?.(document.getElementById('mentions-flow-key'));

    // A person the letters only mention, chosen in another view, is the person of this one too. The
    // search of this view may move on until the filter names another person
    const chosen = state.filters.mention || state.filters.person;
    if (chosen && followedFilter !== chosen) {
        const name = personNameOf(chosen);
        if (name) {
            selectedMentionsPerson = { id: chosen, name };
            chosenByReader = true;
            chosenByFilter = true;
            const input = elements.getById('mentions-person-search');
            if (input) input.value = name;
        }
    } else if (!chosen && chosenByFilter) {
        chosenByReader = false;
        chosenByFilter = false;
        const input = elements.getById('mentions-person-search');
        if (input) input.value = '';
    }
    followedFilter = chosen || null;
    // Without a choice the figure follows the selection: its most mentioned person
    if (!chosenByReader) selectedMentionsPerson = null;

    // If no person selected, auto-select the most mentioned person
    if (!selectedMentionsPerson) {
        const personsMap = new Map();
        const keyOf = mentionKeyIn(state.getAllLetters());
        filteredLetters.forEach(letter => {
            const mentions = letter.mentions?.persons || [];
            const counted = new Set();
            mentions.forEach(person => {
                const id = keyOf(person);
                if (!id || counted.has(id) || isUnnamedPerson(person)) return;
                counted.add(id);
                const name = person.name || id;
                if (!personsMap.has(id)) {
                    personsMap.set(id, { id, name, mentionCount: 0 });
                }
                personsMap.get(id).mentionCount++;
            });
        });

        const sortedPersons = Array.from(personsMap.values())
            .sort((a, b) => b.mentionCount - a.mentionCount);

        if (sortedPersons.length > 0) {
            selectedMentionsPerson = sortedPersons[0];
            // The field stays empty, because nobody has searched yet; the line beside it names the person
            elements.getById('mentions-person-dropdown')?.classList.add('hidden');
        }
    }

    if (placeholder) {
        if (!selectedMentionsPerson) {
            placeholder.style.display = 'flex';
            placeholder.innerHTML = '<i class="fas fa-info-circle" aria-hidden="true"></i><p>In dieser Auswahl nennt kein Brief eine Person.</p>';
            ['mentions-flow-graph', 'mentions-flow-selected-person', 'mentions-flow-table'].forEach(id => elements.getById(id)?.replaceChildren());
        } else {
            renderMentionsFlowForPerson(selectedMentionsPerson);
        }
    }
}

/**
 * Render Sankey diagram for a specific person
 */
function renderMentionsFlowForPerson(person) {
    const container = elements.getById('mentions-flow-graph');
    const placeholder = elements.mentionsFlowPlaceholder;
    const filteredLetters = getFilteredLetters();

    if (!container) return;

    // Clear previous
    container.innerHTML = '';

    const keyOf = mentionKeyIn(state.getAllLetters());
    const flows = mentionFlows(filteredLetters, person.id, keyOf);
    // The person filter leaves only letters from and to that person, and nobody else can mention the
    // person there; who does stands in the letters of all others under the same further filters
    if (state.filters.person === person.id && !state.isOnlyMentioned(person.id)) {
        const { naming, writers } = mentionFlows(state.filterLetters({ ...state.filters, person: null, partner: null }), person.id, keyOf);
        Object.assign(flows, { naming, writers });
    }
    // Each flow stands in the colour of the most frequent language of its letters, as every mark of the
    // explorer does (design.md, rule 5); ties go to the earlier language of the page order
    const order = Object.keys(LANGUAGE_COLORS);
    const withLanguage = entry => {
        const languages = new Map();
        entry.letters.forEach(letter => {
            const category = languageCategory(letter.language?.code);
            languages.set(category, (languages.get(category) || 0) + 1);
        });
        const [language] = [...languages].sort((x, y) => y[1] - x[1] || order.indexOf(x[0]) - order.indexOf(y[0]))[0];
        return { ...entry, count: entry.letters.length, language };
    };
    const personMentionedBy = flows.writers.map(withLanguage);
    const mentionedByPerson = flows.named.map(withLanguage);
    const openNaming = () => openLetterEvidence(`Nennt ${person.name}`, flows.naming, {
        onSelect: mentionSelection(person.id, flows.naming)
    });
    renderNote(person, flows, openNaming);

    // Text alternative with every pair, also those beyond the 15 nodes per side of the chart
    renderDataTable(document.getElementById('mentions-flow-table'), {
        caption: `Erwähnungen um ${person.name}`,
        columns: ['Absender', 'Erwähnte Person', 'Briefe'],
        rows: [
            ...personMentionedBy.map(p => [p.name, person.name, p.count]),
            ...mentionedByPerson.map(p => [person.name, p.name, p.count])
        ]
    });

    if (mentionedByPerson.length === 0 && personMentionedBy.length === 0) {
        placeholder.style.display = 'flex';
        placeholder.innerHTML = '<i class="fas fa-info-circle" aria-hidden="true"></i><p>In dieser Auswahl nennt kein Brief diese Person, und ihre eigenen Briefe nennen niemanden.</p>';
        return;
    }

    placeholder.style.display = 'none';

    // Build simple Sankey: Left = who mentions person, Center = person, Right = who person mentions
    const nodes = [];
    const links = [];
    const nodeIndexMap = new Map();

    // Add "mentioned by" nodes on the left
    personMentionedBy.slice(0, MOST_NODES).forEach(p => {
        const idx = nodes.length;
        nodeIndexMap.set('left-' + p.id, idx);
        nodes.push({ name: p.name, id: p.id, column: 0, language: p.language });
    });

    // Add central person
    const centerIdx = nodes.length;
    nodeIndexMap.set('center-' + person.id, centerIdx);
    nodes.push({ name: person.name, id: person.id, column: 1, isCenter: true });

    // Add "mentions" nodes on the right
    mentionedByPerson.slice(0, MOST_NODES).forEach(p => {
        const idx = nodes.length;
        nodeIndexMap.set('right-' + p.id, idx);
        nodes.push({ name: p.name, id: p.id, column: 2, language: p.language });
    });

    // Create links from left to center
    personMentionedBy.slice(0, MOST_NODES).forEach(p => {
        links.push({
            source: nodeIndexMap.get('left-' + p.id),
            target: centerIdx,
            value: p.count,
            letters: p.letters
        });
    });

    // Create links from center to right
    mentionedByPerson.slice(0, MOST_NODES).forEach(p => {
        links.push({
            source: centerIdx,
            target: nodeIndexMap.get('right-' + p.id),
            value: p.count,
            letters: p.letters
        });
    });

    if (nodes.length < 2 || links.length === 0) {
        placeholder.style.display = 'flex';
        placeholder.innerHTML = '<i class="fas fa-info-circle"></i><p>Zu wenig Daten für Visualisierung</p>';
        return;
    }

    // Render Sankey with zoom/pan
    const width = container.clientWidth || 900;
    // The whole figure stands in the space the view leaves it, as long as each name keeps a line
    const tallest = Math.max(...[0, 1, 2].map(column => nodes.filter(n => n.column === column).length));
    const height = Math.max(tallest * 20 + 20, (container.clientHeight || 440) - 42);
    const headerHeight = 40; // Space for column labels
    const narrow = width < NARROW_WIDTH;
    const tokens = readTokens({
        center: '--color-primary',
        text: '--color-text',
        textLight: '--color-text-light',
        surface: '--color-bg',
        fontXs: '--font-size-xs',
        fontSm: '--font-size-sm'
    });
    // The chosen person in the selection colour, every other node and flow in the colour of the
    // language of its letters; the shared key above the figure explains them (rules 2 and 5)
    const nodeColor = d => d.isCenter ? tokens.center : languageColor(d.language);
    const linkColor = d => nodeColor(d.source.isCenter ? d.target : d.source);

    // Side labels sit outside the node columns; reserve their width, so long names are not clipped
    const labelChars = narrow ? 12 : 25;
    const labelMargin = Math.min(Math.round(width * 0.3), labelChars * 7 + 16);
    const shortName = name => name.length > labelChars ? name.substring(0, labelChars - 1) + '…' : name;

    // What the figure leaves out stands at the column; the table below names everyone
    const shownOf = list => (list.length > MOST_NODES ? `, ${MOST_NODES} von ${list.length}` : '');
    // Determine which columns have data
    const hasLeftColumn = personMentionedBy.length > 0;
    const hasRightColumn = mentionedByPerson.length > 0;

    const summary = `Erwähnungsfluss für ${person.name}: ` +
        `${personMentionedBy.length} Absender erwähnen die Person, die Person erwähnt ${mentionedByPerson.length} Personen. ` +
        'Pfeiltasten wechseln den Knoten, Enter wechselt zu dieser Person, bei der gewählten Person öffnet Enter die Briefe, die sie nennen.';

    const svg = d3.select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height + headerHeight)
        .attr('role', 'group')
        .attr('aria-label', summary)
        .style('cursor', 'grab');

    // Column labels (outside zoom group, always visible)
    const labelGroup = svg.append('g')
        .attr('class', 'column-labels')
        .attr('aria-hidden', 'true');

    // Left column: People who mention the selected person (only show if data exists)
    if (hasLeftColumn) {
        labelGroup.append('text')
            .attr('x', 20)
            .attr('y', 20)
            .attr('text-anchor', 'start')
            .style('font-size', tokens.fontXs)
            .style('font-weight', '600')
            .style('fill', tokens.text)
            .text('ERWÄHNT VON');

        if (!narrow) {
            labelGroup.append('text')
                .attr('x', 20)
                .attr('y', 34)
                .attr('text-anchor', 'start')
                .style('font-size', tokens.fontXs)
                .style('fill', tokens.textLight)
                .text(`(diese Absender erwähnen die Person${shownOf(personMentionedBy)})`);
        }
    }

    // Center: Selected person
    labelGroup.append('text')
        .attr('x', width / 2)
        .attr('y', 26)
        .attr('text-anchor', 'middle')
        .style('font-size', tokens.fontXs)
        .style('font-weight', '600')
        .style('fill', tokens.text)
        .text('PERSON');

    // Right column: People mentioned by the selected person (only show if data exists)
    if (hasRightColumn) {
        labelGroup.append('text')
            .attr('x', width - 64)
            .attr('y', 20)
            .attr('text-anchor', 'end')
            .style('font-size', tokens.fontXs)
            .style('font-weight', '600')
            .style('fill', tokens.text)
            .text('ERWÄHNT');

        if (!narrow) {
            labelGroup.append('text')
                .attr('x', width - 64)
                .attr('y', 34)
                .attr('text-anchor', 'end')
                .style('font-size', tokens.fontXs)
                .style('fill', tokens.textLight)
                .text(`(von der Person in Briefen erwähnt${shownOf(mentionedByPerson)})`);
        }
    }

    // Zoomable content group
    const g = svg.append('g')
        .attr('transform', `translate(0, ${headerHeight})`);

    // Sankey generator; a missing side column needs no label margin
    const sankeyGenerator = d3.sankey()
        .nodeWidth(20)
        .nodePadding(10)
        .extent([[hasLeftColumn ? labelMargin : 20, 10], [width - (hasRightColumn ? labelMargin : 20), height - 10]]);

    const { nodes: layoutNodes, links: layoutLinks } = sankeyGenerator({
        nodes: nodes.map(d => Object.assign({}, d)),
        links: links.map(d => Object.assign({}, d))
    });

    // Create tooltip. The look should move to a .sankey-tooltip rule in the CSS; until then the
    // inline declarations use tokens only, so the floating box stays readable
    let tooltip = document.getElementById('sankey-tooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'sankey-tooltip';
        tooltip.className = 'sankey-tooltip';
        tooltip.setAttribute('aria-hidden', 'true');
        tooltip.style.display = 'none';
        document.body.appendChild(tooltip);
    }

    // Links with hover and click
    const linkGroup = g.append('g').attr('aria-hidden', 'true');
    linkGroup.selectAll('path')
        .data(layoutLinks)
        .join('path')
        .attr('d', d3.sankeyLinkHorizontal())
        .attr('stroke', linkColor)
        .attr('stroke-width', d => Math.max(2, d.width))
        .attr('fill', 'none')
        .attr('opacity', 0.6)
        .style('cursor', 'pointer')
        .on('mouseover', function(event, d) {
            d3.select(this).attr('opacity', 0.9);
            const sourceName = d.source.name;
            const targetName = d.target.name;
            const side = d.source.isCenter ? d.target : d.source;
            tooltip.innerHTML = `<strong>${escapeHtml(sourceName)}</strong> erwähnt <strong>${escapeHtml(targetName)}</strong> in ${d.value} ${d.value === 1 ? 'Brief' : 'Briefen'}, meist ${escapeHtml(languageName(side.language))}`;
            tooltip.style.display = 'block';
        })
        .on('mousemove', function(event) {
            tooltip.style.left = (event.clientX + 10) + 'px';
            tooltip.style.top = (event.clientY - 10) + 'px';
        })
        .on('mouseout', function() {
            d3.select(this).attr('opacity', 0.6);
            tooltip.style.display = 'none';
        })
        .on('click', function(event, d) {
            event.stopPropagation();
            openLetterEvidence(`${d.source.name} erwähnt ${d.target.name}`, d.letters);
        });

    // Nodes with click to navigate
    const navigateTo = (d) => {
        if (d.isCenter) { openNaming(); return; }
        if (!d.id) return;
        const newPerson = { id: d.id, name: d.name, mentionCount: d.value || 0 };
        selectedMentionsPerson = newPerson;
        chosenByReader = true;
        chosenByFilter = false;
        const input = elements.getById('mentions-person-search');
        if (input) input.value = d.name;
        renderMentionsFlowForPerson(newPerson);
        // The re-render replaced the nodes; keep keyboard users inside the chart
        container.querySelector('.sankey-node[tabindex="0"]')?.focus();
    };

    const node = g.append('g')
        .selectAll('g')
        .data(layoutNodes)
        .join('g')
        .attr('class', d => d.isCenter ? 'sankey-node sankey-node-center' : 'sankey-node sankey-node-clickable')
        .attr('role', d => d.isCenter && !flows.naming.length ? 'img' : 'button')
        .attr('tabindex', -1)
        // A shortened label leads the name so speech input can address the node by what it shows
        .attr('aria-label', d => {
            if (d.isCenter) return flows.naming.length ? `${d.name}: ${plural(flows.naming.length, 'Brief', 'Briefe')} öffnen` : `${d.name}, in keinem Brief der Auswahl genannt`;
            const shown = shortName(d.name);
            const lead = shown === d.name ? d.name : `${shown.replace('…', '')}, ${d.name}`;
            return `${lead}: ${d.value} ${d.column === 0 ? 'Briefe mit Erwähnung der Person' : 'Erwähnungen'}`;
        })
        .style('cursor', d => d.isCenter && !flows.naming.length ? 'default' : 'pointer')
        .on('click', function(event, d) {
            event.stopPropagation();
            navigateTo(d);
        })
        .on('keydown', function(event, d) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.stopPropagation();
                navigateTo(d);
                return;
            }
            // The clickable nodes in layout order, the roving tabindex moves between them
            const stops = node.nodes();
            const pos = stops.indexOf(this);
            const targets = { ArrowDown: pos + 1, ArrowRight: pos + 1, ArrowUp: pos - 1, ArrowLeft: pos - 1, Home: 0, End: stops.length - 1 };
            if (!(event.key in targets)) return;
            event.preventDefault();
            const next = stops[Math.max(0, Math.min(stops.length - 1, targets[event.key]))];
            this.setAttribute('tabindex', -1);
            next.setAttribute('tabindex', 0);
            next.focus();
        })
        .on('mouseover', function(event, d) {
            if (d.isCenter) {
                if (!flows.naming.length) return;
                tooltip.textContent = `${plural(flows.naming.length, 'Brief', 'Briefe')} öffnen`;
                tooltip.style.display = 'block';
                return;
            }
            // Visual hover feedback: brighten rect and underline text
            d3.select(this).select('rect')
                .transition().duration(motionMs(150))
                .attr('opacity', 0.7)
                .attr('stroke', tokens.text)
                .attr('stroke-width', 2);
            d3.select(this).select('text')
                .transition().duration(motionMs(150))
                .style('text-decoration', 'underline')
                .style('fill', tokens.center);
            tooltip.innerHTML = `<strong>${escapeHtml(d.name)}</strong><br>Klicken um zu dieser Person zu wechseln`;
            tooltip.style.display = 'block';
            tooltip.style.left = (event.clientX + 10) + 'px';
            tooltip.style.top = (event.clientY - 10) + 'px';
        })
        .on('mousemove', function(event) {
            tooltip.style.left = (event.clientX + 10) + 'px';
            tooltip.style.top = (event.clientY - 10) + 'px';
        })
        .on('mouseout', function(event, d) {
            tooltip.style.display = 'none';
            if (d.isCenter) return;
            // Reset visual feedback
            d3.select(this).select('rect')
                .transition().duration(motionMs(150))
                .attr('opacity', 1)
                .attr('stroke', 'none')
                .attr('stroke-width', 0);
            d3.select(this).select('text')
                .transition().duration(motionMs(150))
                .style('text-decoration', 'none')
                .style('fill', tokens.text);
        });

    // One roving tab stop for the nodes, in the order left column, person, right column
    node.nodes()[0]?.setAttribute('tabindex', 0);

    node.append('rect')
        .attr('x', d => d.x0)
        .attr('y', d => d.y0)
        .attr('height', d => Math.max(4, d.y1 - d.y0))
        .attr('width', sankeyGenerator.nodeWidth())
        .attr('fill', nodeColor)
        .attr('rx', 3);

    // Labels; a shortened name keeps the full one in a <title>
    // Without a right column the center node sits at the right edge, so its label goes to the left
    const labelLeft = d => d.column === 0 || (d.isCenter && !hasRightColumn);
    const labels = node.append('text')
        .attr('x', d => labelLeft(d) ? d.x0 - 8 : d.x1 + 8)
        .attr('y', d => (d.y1 + d.y0) / 2)
        .attr('dy', '0.35em')
        .attr('text-anchor', d => labelLeft(d) ? 'end' : 'start')
        .text(d => d.isCenter ? d.name : shortName(d.name))
        .style('font-size', d => d.isCenter ? tokens.fontSm : tokens.fontXs)
        .style('font-weight', d => d.isCenter ? '700' : 'normal')
        .style('fill', tokens.text)
        .style('pointer-events', 'none');
    // The name of the person lies over the flows, so it stands on a rim of the page colour
    labels.filter(d => d.isCenter).style('paint-order', 'stroke').style('stroke', tokens.surface).style('stroke-width', '4px');
    labels.filter(d => !d.isCenter && shortName(d.name) !== d.name)
        .append('title')
        .text(d => d.name);

    // Add zoom behavior
    const zoom = d3.zoom()
        .scaleExtent([0.5, 3])
        .on('zoom', (event) => {
            g.attr('transform', `translate(${event.transform.x}, ${event.transform.y + headerHeight}) scale(${event.transform.k})`);
            svg.style('cursor', event.transform.k > 1 ? 'move' : 'grab');
        });

    svg.call(zoom);

    // Add zoom controls
    const controlsDiv = document.createElement('div');
    controlsDiv.className = 'sankey-zoom-controls';
    controlsDiv.innerHTML = `
        <button class="map-control-btn" id="sankey-zoom-in" title="Vergrößern" aria-label="Vergrößern"><i class="fas fa-plus" aria-hidden="true"></i></button>
        <button class="map-control-btn" id="sankey-zoom-out" title="Verkleinern" aria-label="Verkleinern"><i class="fas fa-minus" aria-hidden="true"></i></button>
        <button class="map-control-btn" id="sankey-zoom-reset" title="Zurücksetzen" aria-label="Zurücksetzen"><i class="fas fa-compress-arrows-alt" aria-hidden="true"></i></button>
    `;
    container.style.position = 'relative';
    container.appendChild(controlsDiv);

    // Zoom control handlers
    document.getElementById('sankey-zoom-in')?.addEventListener('click', () => {
        svg.transition().duration(motionMs(250)).call(zoom.scaleBy, 1.3);
    });
    document.getElementById('sankey-zoom-out')?.addEventListener('click', () => {
        svg.transition().duration(motionMs(250)).call(zoom.scaleBy, 0.7);
    });
    document.getElementById('sankey-zoom-reset')?.addEventListener('click', () => {
        svg.transition().duration(motionMs(250)).call(zoom.transform, d3.zoomIdentity);
    });

}

/**
 * The line beside the search field: how many letters of the selection mention the person, as the
 * button that opens them
 */
function renderNote(person, { naming }, openNaming) {
    const note = elements.getById('mentions-flow-selected-person');
    if (!note) return;
    note.replaceChildren();
    if (!chosenByReader) note.append(`Am häufigsten genannt ist ${person.name}. `);
    if (naming.length) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mf-bar__open';
        button.textContent = `${plural(naming.length, 'Brief nennt', 'Briefe nennen')} ${chosenByReader ? person.name : 'diese Person'}`;
        button.addEventListener('click', openNaming);
        note.append(button, '. ');
    }
    note.append('Ein Klick auf ein Band öffnet seine Briefe.');
}
