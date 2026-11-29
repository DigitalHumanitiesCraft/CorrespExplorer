import { atlasExchangePairs } from './atlas-exchanges.js';
import { formatNumber } from './formatters.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const GRAPH_LIMIT = 6;

function makeSvg(tag, attrs, text) {
    const element = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    if (text !== undefined) element.textContent = text;
    return element;
}

function describePair(pair) {
    const rows = [];
    let forward = 0;
    let reverse = 0;
    for (const bucket of pair.years.values()) {
        rows.push(...bucket.rows);
        forward += bucket.forward + bucket.both;
        reverse += bucket.reverse + bucket.both;
    }

    const [from, to] = !forward && reverse ? [...pair.people].reverse() : pair.people;
    const label = from.name + (forward && reverse ? ' ↔ ' : ' → ') + to.name
        + (pair.scopeLabel ? ' (' + pair.scopeLabel + ')' : '');
    const count = formatNumber(rows.length) + (rows.length === 1 ? ' Brief' : ' Briefe');
    return { from, to, label, count, rows };
}

function layoutColumn(edges, role, height) {
    const people = [...new Map(edges.map(edge => [edge[role].key, edge[role]])).values()];
    return new Map(people.map((person, index) => [
        person.key,
        { ...person, y: (index + 1) * height / (people.length + 1) }
    ]));
}

function drawNetwork(edges, open, describe) {
    const height = Math.max(100, edges.length * 36 + 22);
    const from = layoutColumn(edges, 'from', height);
    const to = layoutColumn(edges, 'to', height);
    const left = 144;
    const right = 276;
    const figure = makeSvg('svg', {
        viewBox: '0 0 420 ' + height, role: 'group', 'aria-label': 'Personennetz'
    });
    for (const edge of edges) {
        const y1 = from.get(edge.from.key).y;
        const y2 = to.get(edge.to.key).y;
        const path = `M${left} ${y1} C 194 ${y1}, 226 ${y2}, ${right} ${y2}`;
        const title = edge.label + ', ' + edge.count;
        const control = makeSvg('g', {
            class: 'atlas-person-network__edge', tabindex: 0, role: 'button', 'aria-label': title
        });
        control.append(
            makeSvg('title', {}, title),
            makeSvg('path', { d: path, class: 'atlas-person-network__hit' }),
            makeSvg('path', {
                d: path, class: 'atlas-person-network__line',
                'stroke-width': Math.min(10, 1.5 + 1.8 * Math.sqrt(edge.rows.length))
            })
        );
        const show = () => open(edge, control);
        control.addEventListener('click', show);
        control.addEventListener('pointerenter', () => describe(title));
        control.addEventListener('pointerleave', () => {
            if (document.activeElement !== control) describe();
        });
        control.addEventListener('focus', () => describe(title));
        control.addEventListener('blur', () => describe());
        control.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            show();
        });
        figure.append(control);
    }

    for (const [column, x, anchor, offset] of [[from, left, 'end', -12], [to, right, 'start', 12]]) {
        for (const { name, y } of column.values()) {
            const label = name.length > 18 ? name.slice(0, 16).trimEnd() + '…' : name;
            const node = makeSvg('g', { class: 'atlas-person-network__node', 'aria-hidden': 'true' });
            node.append(
                makeSvg('title', {}, name),
                makeSvg('circle', { cx: x, cy: y, r: 4 }),
                makeSvg('text', { x: x + offset, y, 'text-anchor': anchor, 'dominant-baseline': 'central' }, label)
            );
            figure.append(node);
        }
    }
    return figure;
}

export function mountPersonNetwork(container, { openRecords }) {
    const heading = document.createElement('h2');
    const stage = document.createElement('div');
    const connections = document.createElement('details');
    const summary = document.createElement('summary');
    const list = document.createElement('ul');
    list.className = 'atlas-person-network__list';
    connections.append(summary, list);
    container.classList.add('atlas-person-network');
    container.replaceChildren(heading, stage, connections);

    const open = (edge, opener) => openRecords(edge.rows, edge.label, opener);
    return {
        update(rows, placeName) {
            const pairs = atlasExchangePairs(rows).map(describePair);
            heading.textContent = placeName ? 'Briefwechsel aus ' + placeName : 'Personennetz';
            stage.replaceChildren();
            connections.hidden = !pairs.length;
            list.replaceChildren();
            if (!pairs.length) {
                const empty = document.createElement('p');
                empty.className = 'atlas-person-network__hint';
                empty.textContent = 'Für diese Auswahl sind keine Briefwechsel mit identifizierbaren Beteiligten belegt.';
                stage.append(empty);
                return;
            }

            const hint = document.createElement('p');
            hint.className = 'atlas-person-network__hint';
            const key = pairs.length > GRAPH_LIMIT
                ? 'Sechs häufigste Verbindungen. Linienstärke nach Briefzahl.'
                : 'Linienstärke nach Briefzahl.';
            const describe = (label = key) => { hint.textContent = label; };
            describe();
            stage.append(drawNetwork(pairs.slice(0, GRAPH_LIMIT), open, describe), hint);
            summary.textContent = 'Verbindungen (' + formatNumber(pairs.length) + ')';
            for (const edge of pairs) {
                const item = document.createElement('li');
                const action = document.createElement('button');
                action.type = 'button';
                const names = document.createElement('span');
                names.textContent = edge.label;
                const number = document.createElement('span');
                number.textContent = edge.count;
                action.append(names, number);
                action.addEventListener('click', () => open(edge, action));
                item.append(action);
                list.append(item);
            }
        }
    };
}