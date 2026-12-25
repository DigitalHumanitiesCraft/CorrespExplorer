// The map of the places of writing: circles by letters, divided by colour group. Uses the global d3.
import { button, make } from './dom.js';
import { GROUPS, groupColour, nameColour } from './explorer-model.js';
import { number } from './language.js';
import { BASE, EARTH, isInside, stepOf } from './explorer-geo.js';
import { prepare } from './explorer-draw.js';

const PALE = '#c0cad0', LAND = '#f3f6f5', SEA = '#d9e5ea', BORDER = '#d5dee3', INK = '#14263d';
const LEAST_WIDTH = 90;
const LARGEST_NAMED = 3;
const PLUS = 16;
const sum = list => list.reduce((a, b) => a + b, 0);

export class PlaceMap {
    /** `on` holds pick(places, step, further), tip(circle, x, y), moved() and plus(name). */
    constructor(m, geo, { canvas, labels, word }, on) {
        Object.assign(this, { m, geo, canvas, labels, word, on, view: null, circles: [] });
        this.projection = geo.projection().precision(0.5);
        // Outlines are projected once at a base scale, moving the map only transforms them
        this.outline = geo.projection().precision(0).clipExtent([[-4000, -4000], [4000, 4000]]);
        this.lines = new Path2D(d3.geoPath(this.outline)(d3.geoGraticule().step([5, 5])()));
        canvas.addEventListener('pointerleave', () => on.tip(null));
        this.gestures();
    }

    /** The countries arrive after the first drawing, the letters do not wait for them. */
    setWorld(world) {
        this.world = world;
        this.land = new Path2D(d3.geoPath(this.outline)(world));
        this.canvas.dataset.land = 'true';
        if (this.view && this.w) this.draw();
    }

    radius(count) { return Math.max(2.1, Math.sqrt(count / this.geo.unit) * this.largest); }

    /** The earth shows the places beyond Europe, as a strip below the map or in its lower left corner. */
    resize(inset, earth, names) {
        const box = this.canvas.parentElement.getBoundingClientRect();
        Object.assign(this, { w: box.width, full: box.height, inset, names });
        const w = earth === 'inset' ? Math.min(460, this.w * 0.4) : this.w;
        const h = Math.round(w * 0.335);
        this.earth = earth && { x: 0, y: this.full - h, w, h, inset: earth === 'inset' };
        this.h = this.full - (earth === 'below' ? h + 3 : 0);
        this.room = Math.max(12, Math.min(18, this.h * 0.034));
        if (earth) this.globe = d3.geoNaturalEarth1().fitWidth(w * 0.985, { type: 'Sphere' }).rotate([-10, 0]).translate([w / 2, this.full - h * 0.38]);
    }

    /** The frame that holds nearly all of the given letters, without the places the earth shows. */
    frame(counts) {
        const points = this.geo.located.filter(({ p }) => counts[p] && !this.geo.beyond(p)).map(({ p, xy }) => ({ xy, count: counts[p] }));
        if (!points.length) return null;
        const total = sum(points.map(point => point.count));
        const cut = (axis, share) => {
            const sorted = [...points].sort((a, b) => a.xy[axis] - b.xy[axis]);
            let passed = 0;
            for (const point of sorted) { passed += point.count; if (passed >= total * share) return point.xy[axis]; }
            return sorted.at(-1).xy[axis];
        };
        const share = total > 200 ? 0.004 : 0;
        const [t, r, b, l] = this.inset;
        const wide = this.w - l - r, high = this.h - t - b;
        const range = axis => {
            const [from, to] = [cut(axis, share), cut(axis, 1 - share)];
            const spare = Math.max(0, LEAST_WIDTH - (to - from)) / 2;
            return [from - spare, to + spare];
        };
        const [x0, x1] = range(0), [y0, y1] = range(1);
        const f = Math.min(wide / (x1 - x0), high / (y1 - y0));
        return { k: BASE * f, x: l + wide / 2 - (x0 + x1) / 2 * f, y: t + high / 2 - (y0 + y1) / 2 * f };
    }

    /** The visible part of the plane in whole units, as it stands in an address. */
    edges({ k, x, y }) {
        const f = k / BASE;
        return [(2 - x) / f, (2 - y) / f, (this.w - 2 - x) / f, (this.h - 2 - y) / f].map(Math.round);
    }

    moveTo(view, animate) {
        if (!view) return;
        const from = this.view;
        cancelAnimationFrame(this.frameRequest);
        if (!from || !animate) { this.view = view; this.draw(); return; }
        const start = performance.now();
        const step = now => {
            const t = d3.easeCubicOut(Math.min(1, (now - start) / 260));
            this.view = { k: from.k * (view.k / from.k) ** t, x: from.x + (view.x - from.x) * t, y: from.y + (view.y - from.y) * t };
            this.draw();
            if (t < 1) this.frameRequest = requestAnimationFrame(step);
        };
        step(start);
    }

    /** `shown` has the chosen letters of a place by colour, `possible` those it would add to the choice. */
    /** With `further` every name has a plus that adds its place to those chosen, with `counted` the number of its letters. */
    set({ shown, possible, chosen, further, counted }) { Object.assign(this, { shown, possible, chosen, further, counted }); }

    draw() {
        const g = prepare(this.canvas, this.w, this.full);
        const { k, x, y } = this.view, f = k / BASE;
        g.save();
        g.beginPath(); g.rect(0, 0, this.w, this.h); g.clip();
        g.translate(x, y); g.scale(f, f);
        g.lineWidth = 1 / f; g.strokeStyle = 'rgb(255 255 255 / .55)'; g.stroke(this.lines);
        if (this.land) { g.fillStyle = LAND; g.fill(this.land); g.strokeStyle = BORDER; g.lineJoin = 'round'; g.stroke(this.land); }
        g.restore();
        if (this.earth) this.drawEarth(g);

        this.circles = this.place(f).sort((a, b) => (a.hit > 0) - (b.hit > 0) || b.r - a.r);
        for (const circle of this.circles) this.drawCircle(g, circle);
        this.label();
    }

    /** The circles of this step of the scale that the frame shows, and on the earth those beyond it. */
    place(f) {
        const step = stepOf(this.view.k), edges = this.edges(this.view), covered = this.earth?.inset && this.earth;
        const near = [], far = new Set();
        for (const { x, y, count, members } of this.geo.circles(step).heads) {
            const at = [this.view.x + x * f, this.view.y + y * f];
            if (isInside(edges, [x, y]) && !(covered && at[0] < covered.w + 5 && at[1] > covered.y - 5)) near.push({ x: at[0], y: at[1], count, members, step });
            else for (const p of members) far.add(p);
        }
        if (this.earth) {
            const { heads, of } = this.geo.circles(EARTH);
            const wanted = new Set([...far].map(p => of.get(p)).filter(Boolean));
            for (const head of heads) if (wanted.has(head)) {
                const [x, y] = this.globe(this.m.places[head.p].at);
                near.push({ x, y, count: head.count, members: head.members, step: EARTH, globe: true });
            }
            for (const p of far) if (!of.has(p)) { const [x, y] = this.globe(this.m.places[p].at); near.push({ x, y, count: this.m.places[p].letters.length, members: [p], step: null, globe: true }); }
        }
        // Where two large circles touch, all of them become smaller
        this.largest = this.room;
        const large = near.filter(circle => !circle.globe && this.radius(circle.count) > 5);
        let tight = 1;
        for (const a of large) for (const b of large) if (a !== b) tight = Math.min(tight, Math.hypot(a.x - b.x, a.y - b.y) / (this.radius(a.count) + this.radius(b.count) + 1));
        this.largest = Math.max(9, this.largest * tight);
        return near.map(circle => {
            const hits = circle.members.filter(p => this.possible[p]);
            const parts = Array.from({ length: GROUPS }, (_, part) => sum(hits.map(p => this.shown[p]?.[part] ?? 0)));
            // The circle takes the name of the place that wrote most of the letters shown
            const main = hits.length ? hits.reduce((a, b) => (this.possible[b] > this.possible[a] ? b : a)) : circle.members[0];
            return { ...circle, parts, hits, main, hit: sum(parts), possible: sum(hits.map(p => this.possible[p])), r: this.radius(circle.count) };
        });
    }

    drawCircle(g, { x, y, r, hit, count, parts }) {
        const dot = (radius, colour) => { g.beginPath(); g.arc(x, y, radius, 0, 7); g.fillStyle = colour; g.fill(); };
        const rim = (radius, colour, width) => { g.beginPath(); g.arc(x, y, radius, 0, 7); g.strokeStyle = colour; g.lineWidth = width; g.stroke(); };
        if (hit < count) { dot(r, PALE); rim(r, '#fff', 0.8); }
        if (!hit) return;
        const radius = this.radius(hit);
        // A white edge keeps light points apart from the sea
        if (radius < 4) dot(radius + 0.9, '#fff');
        if (radius < 4) dot(radius, groupColour(this.m, parts.indexOf(Math.max(...parts))));
        else {
            let from = -Math.PI / 2;
            parts.forEach((letters, part) => {
                if (!letters) return;
                const to = from + letters / hit * 2 * Math.PI;
                g.beginPath(); g.moveTo(x, y); g.arc(x, y, radius, from, to); g.closePath(); g.fillStyle = groupColour(this.m, part); g.fill();
                from = to;
            });
        }
        if (radius > 6) rim(radius, '#fff', 1);
    }

    drawEarth(g) {
        const { x, y, w, h } = this.earth;
        g.fillStyle = '#fff'; g.fillRect(x, y - 3, w + 3, h + 3);
        g.fillStyle = SEA; g.fillRect(x, y, w, h);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        if (this.world) { g.beginPath(); d3.geoPath(this.globe, g)(this.world); g.fillStyle = LAND; g.fill(); }
        // The outline of the frame above, on the earth below
        this.projection.scale(this.view.k).translate([this.view.x, this.view.y]);
        const corners = [[0, 0], [this.w, 0], [this.w, this.h], [0, this.h], [0, 0]];
        g.beginPath();
        corners.slice(1).forEach(([bx, by], side) => {
            const [ax, ay] = corners[side];
            for (let s = 0; s < 8; s++) g.lineTo(...this.globe(this.projection.invert([ax + (bx - ax) * s / 8, ay + (by - ay) * s / 8])));
        });
        g.closePath();
        g.fillStyle = 'rgb(31 68 120 / .10)'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
        g.restore();
    }

    label() {
        this.measure ??= document.createElement('canvas').getContext('2d');
        this.measure.font = '600 14px Inter';
        const { m, earth } = this;
        const texts = [[0, 0, this.w, this.inset[0] - 14], [this.w - this.word.offsetWidth - 20, 0, this.w, 48]], discs = [];
        const meets = (b, list) => list.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
        const onEarth = b => earth && b[0] < earth.x + earth.w && b[2] > earth.x && b[3] > earth.y - 3;
        const fits = (b, { globe }) => b[0] > 4 && b[2] < this.w - 4 && b[1] > 2 && b[3] < this.full - 2 && !meets(b, texts)
            && (globe ? b[1] > earth.y && b[2] < earth.x + earth.w : !onEarth(b));
        const isChosen = circle => circle.members.some(p => this.chosen.has(p));
        const ranked = this.circles.filter(circle => circle.hit || isChosen(circle) || (this.further && circle.possible)).sort((a, b) => isChosen(b) - isChosen(a) || b.hit - a.hit || b.possible - a.possible);
        for (const circle of ranked.slice(0, this.names * 2)) {
            if (circle.globe || !circle.hit) continue;
            const r = this.radius(circle.hit) * 0.75;
            discs.push([circle.x - r, circle.y - r, circle.x + r, circle.y + r]);
        }
        const coloured = new Map(m.byPlace ? m.place.top.map((entry, part) => [m.placeAt.get(entry.key), part]) : []);
        const colouredOf = circle => circle.hits.filter(p => this.shown[p] && coloured.has(p)).sort((a, b) => this.possible[b] - this.possible[a]);
        const names = [];
        let near = 0, far = 0;
        /** `must` goes on to the corners, further away and over other large circles until the name has a place. */
        const put = (circle, p, must) => {
            if (names.some(name => name.p === p) || (circle.globe ? far >= 3 : near >= this.names)) return;
            const { name } = m.places[p], plus = this.further && !this.chosen.has(p), text = this.counted ? `${name} ${number(this.possible[p])}` : name, w = this.measure.measureText(text).width + 3 + (plus ? PLUS : 0);
            const r = Math.max(this.radius(circle.hit), circle.hit < circle.count ? circle.r : 0) + 3;
            const beside = d => [[circle.x + d, circle.y - 8], [circle.x - d - w, circle.y - 8], [circle.x - w / 2, circle.y - d - 15], [circle.x - w / 2, circle.y + d - 2]];
            const across = d => [[circle.x + d, circle.y - d - 14], [circle.x + d, circle.y + d - 2], [circle.x - d - w, circle.y - d - 14], [circle.x - d - w, circle.y + d - 2]];
            const inside = (other, b, pad) => other !== circle && other.hit && other.x > b[0] - pad && other.x < b[2] + pad && other.y > b[1] - pad && other.y < b[3] + pad;
            // Of the free positions the one wins that covers the fewest places and has the fewest strangers beside it
            const cost = b => sum(this.circles.map(other => (inside(other, b, 0) ? 3 : inside(other, b, 5) ? 1 : 0)));
            const best = (spots, over = false) => d3.least(spots.map(([x, y]) => [x, y, x + w, y + 16]).filter(b => fits(b, circle) && (over || !meets(b, discs))), cost);
            const spot = best(beside(r)) ?? (must ? best(across(r * 0.7)) ?? best([...beside(r + 8), ...across(r * 0.7 + 8)]) ?? best([...beside(r), ...across(r * 0.7)], true) ?? best([...beside(r + 20), ...across(r + 14)], true) : null);
            if (!spot) return;
            texts.push([spot[0] - 3, spot[1] - 1, spot[2] + 3, spot[3] + 1]);
            if (circle.globe) far++; else near++;
            names.push({ id: `${circle.globe ? 'earth' : 'map'} ${p} ${plus}`, p, name, text, plus, isOff: !circle.hit, x: spot[0], y: spot[1] });
        };
        // The chosen place, the places with a colour of their own and the largest circles come before all others
        for (const circle of ranked) for (const p of circle.members) if (this.chosen.has(p)) put(circle, p, true);
        for (const circle of ranked) if (colouredOf(circle).length) put(circle, colouredOf(circle)[0], true);
        for (const circle of ranked.filter(circle => circle.hit).slice(0, LARGEST_NAMED)) if (!colouredOf(circle).length) put(circle, circle.main, true);
        for (const circle of ranked.slice(0, 260)) for (const p of [...colouredOf(circle), circle.main]) put(circle, p, false);
        d3.select(this.labels).selectAll('div').data(names, d => d.id).join(enter => enter.append(d => make('div', {},
            d.plus ? this.on.plus(d.name, () => this.on.pick([d.p], null, true)) : null, button(d.name, () => this.on.pick([d.p], null), { class: 'name' }))))
            .style('left', d => `${d.x}px`).style('top', d => `${d.y}px`).classed('off', d => d.isOff).style('color', d => (coloured.has(d.p) && !d.isOff ? nameColour(m, coloured.get(d.p)) : null))
            .each((d, i, nodes) => { const name = nodes[i].lastChild; name.textContent = d.text; name.setAttribute('aria-pressed', String(this.chosen.has(d.p))); });
    }

    /** The circle at a point of the screen that would lead to letters. */
    nearest({ clientX, clientY }) {
        const box = this.canvas.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top;
        let best = null, least = 7;
        for (const circle of this.circles) {
            if (!circle.possible) continue;
            const distance = Math.hypot(circle.x - x, circle.y - y) - (circle.hit ? circle.r : Math.min(circle.r, 4));
            if (distance < least) { best = circle; least = distance; }
        }
        return best;
    }

    zoom(factor, x = this.w / 2, y = this.h / 2) {
        const k = Math.max(60, Math.min(12000, this.view.k * factor)), f = k / this.view.k;
        this.show({ k, x: x - (x - this.view.x) * f, y: y - (y - this.view.y) * f });
    }
    show(view) { cancelAnimationFrame(this.frameRequest); this.view = view; this.draw(); this.on.moved(); }

    gestures() {
        const { canvas } = this;
        let last = null, moved = 0;
        canvas.addEventListener('wheel', event => { event.preventDefault(); this.zoom(2 ** (-event.deltaY / 400), event.offsetX, event.offsetY); }, { passive: false });
        canvas.addEventListener('pointerdown', event => { last = [event.clientX, event.clientY]; moved = 0; canvas.setPointerCapture(event.pointerId); });
        canvas.addEventListener('pointermove', event => {
            if (!last) {
                const circle = this.nearest(event);
                canvas.style.cursor = circle ? 'pointer' : 'grab';
                this.on.tip(circle, event.clientX, event.clientY);
                return;
            }
            const dx = event.clientX - last[0], dy = event.clientY - last[1];
            moved += Math.abs(dx) + Math.abs(dy);
            if (moved < 4) return;
            last = [event.clientX, event.clientY];
            this.show({ ...this.view, x: this.view.x + dx, y: this.view.y + dy });
        });
        canvas.addEventListener('pointercancel', () => { last = null; });
        canvas.addEventListener('pointerup', event => {
            const circle = last && moved < 4 && this.nearest(event);
            last = null;
            if (circle) this.on.pick([circle.main, ...circle.hits.filter(p => p !== circle.main)], circle.step, event.ctrlKey || event.metaKey || event.shiftKey);
        });
        canvas.addEventListener('keydown', event => {
            const by = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[event.key];
            if (by) { event.preventDefault(); this.show({ ...this.view, x: this.view.x + by[0], y: this.view.y + by[1] }); }
            if (event.key === '+' || event.key === '-') this.zoom(event.key === '+' ? 1.4 : 1 / 1.4);
        });
    }

    remove() { cancelAnimationFrame(this.frameRequest); }
}
