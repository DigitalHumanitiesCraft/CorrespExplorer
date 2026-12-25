// The picture of the entry: draws the people along time and answers to pointer, touch and keyboard.
import { GAP, fit, ranked, thickness } from './entry-layout.js';
import { language } from './language.js';

const INK = '#1f4477', SMALL = '#b3c5cf', PALE = '#dde6eb', THREAD = '#a9b5be';
const CHOSEN = '#c93a22', KIN = '#e8b3a8', LINE = '#e4ebef', QUIET = '#55636f';
const NAMES = 26;           // at most as many names as stay readable
const PICKED_NAMES = 10;    // beside a chosen person
const AXIS = 28;            // px of the row of years
const MOVE = 450;           // ms of the change between two views
const TEXT = '400 14px Inter';
const MEASURES = [1000, 500, 200, 100, 50, 20, 10];
const STEPS = [100, 50, 20, 10, 5, 2, 1];
export const PANEL = 606;   // px, where the picture begins beside a panel

/** By the letters that are drawn. */
const fontOf = letters => letters > 12000 ? 22 : letters > 4000 ? 17 : 14;
const mix = (a, b, share) => a + (b - a) * share;

/**
 * root holds a canvas and the element for the names. The callbacks: onPerson(index), onPeriod(from, to),
 * tip(person or text or null, x, y), name(person), note(person, view) for a second word beside a name,
 * scale(letters) for the two parts of the text beside the bracket.
 */
export function createStage(root, { people, links, first, last }, { onPerson, onPeriod, tip, name, note, scale }) {
    const canvas = root.querySelector('canvas'), names = root.querySelector('#names'), g = canvas.getContext('2d');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const cache = new Map();
    const partners = people.map(() => []);
    for (const [a, b, n] of links) { partners[a].push([b, n]); partners[b].push([a, n]); }
    let width = 0, height = 0, small = false;
    let view = null, layout = null, now = null, frame = 0;
    let hover = null, band = null, cursor = null, down = null;

    // On a wide window the largest stand on the axis below. On a phone, where the page goes on, they hang from it.
    const across = distance => small ? AXIS + distance : height - AXIS - distance;
    const edges = () => small ? [14, width - 14] : [26, width - 26];
    const least = () => small ? 1 : 1.2;
    const textWidth = (text, font = TEXT) => { g.font = font; return g.measureText(text).width; };

    /** The size of a name. On a phone what it adds stands in a second line. */
    function sizeOf(person, letters) {
        const font = fontOf(letters), extra = note(person, view);
        const own = textWidth(name(person), `700 ${font}px Merriweather`), more = extra ? textWidth(extra) : 0;
        if (small) return { along: Math.max(own, more), across: font * 1.1 + (extra ? 18 : 0) };
        return { along: own + (more && more + 7), across: font * 1.1 };
    }
    /** The letters whose thickness the bracket shows, and its text, in two lines on a phone. */
    const measured = k => MEASURES.find(letters => letters * k <= 48) ?? 10;
    const lines = letters => small ? scale(letters) : [scale(letters).join(' ')];
    const linesWidth = letters => Math.max(...lines(letters).map(line => textWidth(line)));

    function layoutFor({ from, to }) {
        const key = [from, to, width, height, language].join();
        if (!cache.has(key)) {
            const [a, b] = edges(), whole = from === first && to === last, list = ranked(people, from, to);
            const px = (b - a) / (to - from + 1);
            // The bracket stands beside the largest form with room after it. The whole picture is also shown
            // narrower beside a panel, so it needs more room there.
            const along = (linesWidth(500) + 24) * (whole && !small ? (b - a) / (b - PANEL) : 1);
            const beside = list.slice(0, 6).find(one => (to - one.end) * px + (small ? 10 : 0) >= along);
            const corner = beside ? [] : [[b - a - 170, b - a, 60]];
            cache.set(key, {
                mark: beside?.person.i ?? null,
                ...fit(list, {
                    from, to, along: b - a, height: height - AXIS - 8, names: NAMES, size: sizeOf,
                    clear: small ? [] : [[0, 440, whole ? 204 : 128], ...corner],
                    scale: whole ? .15 : .3, enough: small ? .07 : whole ? .035 : .045,
                    least: least(), pad: .5, spare: small ? 10 : 20,
                    mark: beside && { i: beside.person.i, along, across: k => Math.max(measured(k) * k, small ? 36 : 18) }
                })
            });
        }
        return cache.get(key);
    }

    /**
     * next: {from, to, left: where the picture begins, picked: Map(source -> whether it is the person's own)
     * or null, person: index in the middle, labels: indices, ties: [[index, letters]]}
     */
    function show(next, instant) {
        view = next;
        hover = cursor = null;
        tip(null);
        layout = layoutFor(view);
        const [a, b] = edges();
        const goal = {
            from: view.from, to: view.to, a: view.left || a, b, k: layout.scale,
            c: people.map(({ i }) => layout.at.has(i) ? across(layout.at.get(i).c) : null)
        };
        names.replaceChildren();
        names.classList.remove('in');
        cancelAnimationFrame(frame);
        if (instant || !now || calm.matches) { now = goal; settle(); return; }
        const old = now, begun = performance.now();
        const step = time => {
            const part = Math.min(1, Math.max(0, (time - begun) / MOVE)), share = 1 - (1 - part) ** 3;
            if (part === 1) { now = goal; settle(); return; }
            now = {
                ...Object.fromEntries(['from', 'to', 'a', 'b', 'k'].map(key => [key, mix(old[key], goal[key], share)])),
                c: goal.c.map((c, i) => c === null ? null : old.c[i] === null ? c : mix(old.c[i], c, share))
            };
            draw();
            frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
    }
    function settle() { draw(); label(); names.classList.add('in'); }

    const yearWidth = () => (now.b - now.a) / (now.to - now.from + 1);
    const at = year => now.a + (year - now.from) * yearWidth();
    const yearAt = x => Math.max(view.from, Math.min(view.to, Math.floor((x - now.a) / yearWidth() + now.from)));
    /** Where most of a person's letters lie. */
    function heart(i) {
        let sum = 0, letters = 0;
        for (let year = Math.max(people[i].from, view.from); year <= Math.min(people[i].to, view.to); year++) {
            sum += people[i].at(year) * year;
            letters += people[i].at(year);
        }
        return letters ? at(sum / letters + .5) : null;
    }
    const inUse = person => person.i === view.person || person.editions.some(source => view.picked.has(source));

    function draw() {
        const density = devicePixelRatio || 1;
        if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
            canvas.width = Math.round(width * density);
            canvas.height = Math.round(height * density);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
        }
        g.setTransform(density, 0, 0, density, 0, 0);
        g.clearRect(0, 0, width, height);
        axis();
        for (const person of people) if (now.c[person.i] !== null) form(person);
        const centre = hover ?? view.person ?? null;
        if (centre !== null && people[centre].from !== null) ties(centre);
        if (!view.picked) for (const [i, one] of layout.at) {
            // A name that stands on its form is tied to the first letter
            if (one.side !== 2 || one.first < now.from) continue;
            const y = now.c[i], to = small ? y + one.up + 2 : y - one.up - 2;
            g.fillStyle = INK;
            g.fillRect(at(one.first), Math.min(y, to), 1, Math.abs(to - y));
        }
        ruler();
        if (band) {
            g.fillStyle = 'rgb(201 58 34 / .12)';
            g.fillRect(Math.min(...band), 0, Math.abs(band[1] - band[0]), height - AXIS);
        }
    }

    function form(person) {
        const from = Math.max(person.from, Math.floor(now.from)), to = Math.min(person.to, Math.ceil(now.to));
        if (from > to) return;
        const middle = now.c[person.i], w = yearWidth(), gap = w > 6 ? 1 : 0;
        const plain = layout.at.get(person.i)?.side ? INK : SMALL;  // those without a name stand back
        const colourOf = source => {
            const own = view.picked?.get(source);
            if (hover === person.i || own) return CHOSEN;
            if (!view.picked) return plain;
            return own === false ? INK : person.i === view.person ? KIN : PALE;
        };
        g.fillStyle = view.picked ? (inUse(person) ? THREAD : PALE) : plain === INK ? THREAD : SMALL;
        g.fillRect(at(from), middle - .4, (to - from + 1) * w, .8);
        for (let year = from; year <= to; year++) {
            const letters = person.at(year);
            if (!letters) continue;
            const all = thickness(letters, now.k, least()), x = at(year), wide = w - gap + (gap ? 0 : .25);
            // Neighbours of one colour are one rectangle, without seams
            let top = middle - all / 2, run = null;
            const paint = () => { if (run) { g.fillStyle = run.colour; g.fillRect(x, run.top, wide, run.high); } };
            for (const edition of person.list) {
                const part = edition.first === null ? 0 : edition.years[year - edition.first] ?? 0;
                if (!part) continue;
                const high = all * part / letters, colour = colourOf(edition.source);
                if (run?.colour === colour) run.high += high;
                else { paint(); run = { colour, top, high }; }
                top += high;
            }
            paint();
        }
    }

    /** Lines to everybody on the picture with whom the person exchanged letters, as wide as the letters are many. */
    function ties(i) {
        const x0 = heart(i), y0 = now.c[i];
        if (x0 === null || y0 === null) return;
        g.strokeStyle = CHOSEN;
        g.globalAlpha = .55;
        for (const [j, letters] of view.ties && hover === null ? view.ties : partners[i]) {
            const x1 = j === i ? null : heart(j), y1 = now.c[j];
            if (x1 === null || y1 === null) continue;
            g.lineWidth = Math.max(.7, Math.min(5, Math.sqrt(letters) / 7));
            g.beginPath();
            g.moveTo(x0, y0);
            g.quadraticCurveTo((x0 + x1) / 2 + Math.abs(y1 - y0) * .35 + 12, (y0 + y1) / 2, x1, y1);
            g.stroke();
        }
        g.globalAlpha = 1;
    }

    const step = () => STEPS.find(years => (now.to - now.from + 1) / years >= 4.5) ?? 1;
    function axis() {
        const years = step(), top = small ? AXIS : 0;
        g.font = TEXT;
        g.textBaseline = 'alphabetic';
        for (let year = Math.ceil(now.from / years) * years; year <= now.to; year += years) {
            const x = at(year);
            if (x < now.a - 1 || x > now.b + 1) continue;
            g.fillStyle = LINE;
            g.fillRect(x - .5, top, 1, height - AXIS);
            g.fillStyle = QUIET;
            g.fillText(year, Math.max(4, Math.min(x - 17, width - 38)), small ? 18 : height - 9);
        }
        g.fillStyle = THREAD;
        g.fillRect(now.a, small ? AXIS - .5 : height - AXIS - .5, now.b - now.a, 1);
    }

    /** The scale of the thickness, as a bracket beside a large form or, where none has room, in the corner. */
    function rulerBox() {
        const n = measured(layout.scale), h = n * now.k, beside = layout.at.get(layout.mark), w = linesWidth(n) + 12;
        if (!beside) return { n, h, x: width - edges()[0] - w, y: 16, w };
        return { n, h, x: at(beside.end + 1) + 8, y: now.c[layout.mark] - h / 2, w };
    }
    function ruler() {
        const { n, h, x, y, w } = rulerBox(), text = lines(n);
        g.fillStyle = 'rgb(255 255 255 / .8)';
        g.fillRect(x, y + h / 2 - text.length * 9, w, text.length * 18);
        g.fillStyle = QUIET;
        g.fillRect(x, y, 5, 1);
        g.fillRect(x, y + h - 1, 5, 1);
        g.fillRect(x + 4, y, 1, h);
        g.font = TEXT;
        g.textBaseline = 'alphabetic';
        text.forEach((line, i) => g.fillText(line, x + 12, y + h / 2 + 5 + (i - (text.length - 1) / 2) * 18));
    }

    /** A name as a button. The canvas is the one stop for the keyboard, so the names are none. */
    function button(person, x, y, font, extra = '', endsAtX = false) {
        const node = document.createElement('button');
        node.type = 'button';
        node.tabIndex = -1;
        node.dataset.i = person.i;
        node.className = `f${font}`;
        node.append(name(person));
        if (extra) {
            const more = document.createElement('span');
            more.textContent = extra;
            node.append(...(small ? [document.createElement('br'), more] : [more]));
        }
        names.append(node);
        node.style.transform = `translate(${(endsAtX ? x - node.offsetWidth : x).toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    function label() {
        names.replaceChildren();
        if (view.picked) return labelPicked();
        for (const [i, one] of layout.at) {
            if (!one.side) continue;
            const person = people[i], font = fontOf(one.n), extra = note(person, view), before = one.side < 0;
            const high = font * 1.28 + (small && extra ? 18 : 0);
            const middle = before ? now.c[i] : now.c[i] + (small ? 1 : -1) * (one.up + sizeOf(person, one.n).across / 2);
            button(person, before ? at(one.first) - GAP : at(one.start), middle - high / 2, font, extra, before);
        }
    }
    /** Beside a chosen person the names of those with most letters, where they cover neither a form in use nor each other. */
    function labelPicked() {
        const box = rulerBox(), taken = [[box.x, box.y, box.w, Math.max(box.h, 18)]];
        const used = [...layout.at].filter(([i]) => inUse(people[i]));
        const covers = (x, y, w, h) => used.some(([i, one]) => {
            for (let year = Math.max(one.first, yearAt(x)); year <= Math.min(one.end, yearAt(x + w)); year++) {
                const half = Math.max(.6, thickness(people[i].at(year), now.k, least()) / 2);
                if (now.c[i] + half > y - 1 && now.c[i] - half < y + h + 1) return true;
            }
            return false;
        });
        const free = (x, y, w, h) => x >= now.a - 40 && x + w <= width - 8 && y > 2 && y + h < height - AXIS && !covers(x, y, w, h)
            && !taken.some(([tx, ty, tw, th]) => x < tx + tw + 6 && x + w + 6 > tx && y < ty + th && y + h > ty);
        for (const i of new Set([view.person, ...view.labels])) {
            if (taken.length >= PICKED_NAMES) break;
            if (i === null || i === undefined || now.c[i] === null) continue;
            const person = people[i], one = layout.at.get(i), c = now.c[i], main = i === view.person;
            const font = main ? 22 : 14, h = font * 1.28, w = textWidth(name(person), `700 ${font}px Merriweather`);
            let most = 0;
            for (let year = person.from; year <= person.to; year++) most = Math.max(most, person.at(year));
            const top = thickness(most, now.k, least()) / 2;
            const spots = [[at(one.first) - w - 7, c - h / 2]];
            if (main) spots.push([at(one.end + 1) + 7, c - h / 2], [at(one.first), c - top - h - 1], [at(one.first), c + top + 1]);
            const spot = spots.find(([x, y]) => free(x, y, w, h));
            if (!spot) continue;
            taken.push([...spot, w, h]);
            button(person, ...spot, font);
        }
    }

    function nearest(x, y, reach) {
        let best = null, distance = reach;
        for (const [i, one] of layout.at) {
            const letters = people[i].at(Math.floor((x - now.a) / yearWidth() + now.from));
            const dx = Math.max(at(one.first) - x, x - at(one.end + 1), 0);
            const dy = Math.max(0, Math.abs(y - now.c[i]) - thickness(letters, now.k, least()) / 2);
            if (Math.hypot(dx, dy) < distance) { distance = Math.hypot(dx, dy); best = i; }
        }
        return best;
    }
    function point(i, x, y) {
        if (i !== hover) {
            hover = i;
            draw();
            for (const node of names.children) node.classList.toggle('lit', Number(node.dataset.i) === i);
        }
        canvas.style.cursor = i === null ? '' : 'pointer';
        if (i === null) return tip(null);
        const box = root.getBoundingClientRect();
        tip(people[i], x ?? box.left + heart(i), y ?? box.top + now.c[i]);
    }

    // A period may be drawn from anywhere on the picture, also from a name
    const local = event => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
    const span = () => band.map(yearAt).sort((a, b) => a - b);
    root.addEventListener('pointerdown', event => { if (!event.button) down = local(event); });
    root.addEventListener('pointermove', event => {
        if (!now) return;
        const [x, y] = local(event);
        if (down && !small && (band || Math.abs(x - down[0]) > 6)) {
            if (!band) root.setPointerCapture(event.pointerId);
            band = [Math.max(now.a, down[0]), Math.max(now.a, x)];
            hover = null;
            draw();
            tip(span().join('–'), event.clientX, event.clientY);
        } else if (event.pointerType !== 'touch' && event.target === canvas) point(nearest(x, y, 9), event.clientX, event.clientY);
    });
    canvas.addEventListener('pointerleave', () => { if (now && !band) point(null); });
    root.addEventListener('pointercancel', () => { down = band = null; if (now) { point(null); draw(); } });
    root.addEventListener('pointerup', event => {
        const pressed = down;
        down = null;
        if (!pressed || !now) return;
        if (band) {
            const [a, b] = span();
            band = null;
            tip(null);
            if (b - a >= 4) onPeriod(a, b); else draw();
            return;
        }
        if (event.target !== canvas) return;
        const [x, y] = local(event);
        if (small ? y < AXIS : y > height - AXIS) {
            // A click on the axis opens the century or decade named there
            const years = step(), from = Math.floor(yearAt(x) / years) * years;
            if (years >= 5) onPeriod(Math.max(first, from), Math.min(last, from + years - 1));
            return;
        }
        const i = nearest(x, y, event.pointerType === 'touch' ? 18 : 9);
        if (i !== null) onPerson(i);
    });
    names.addEventListener('pointerover', event => {
        const node = event.target.closest('button');
        if (node && event.pointerType !== 'touch' && !band) point(Number(node.dataset.i), event.clientX, event.clientY + 8);
    });
    names.addEventListener('pointerout', () => { if (!band) point(null); });
    names.addEventListener('click', event => {
        const node = event.target.closest('button');
        if (node) onPerson(Number(node.dataset.i));
    });

    // One stop for the Tab key, the arrows walk from person to person
    const begin = () => { cursor = layout.at.keys().next().value ?? null; if (cursor !== null) point(cursor); };
    canvas.addEventListener('keydown', event => {
        if (!now) return;
        if ((event.key === 'Enter' || event.key === ' ') && cursor !== null) { event.preventDefault(); onPerson(cursor); return; }
        const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!way) return;
        event.preventDefault();
        if (cursor === null) return begin();
        const spot = i => [heart(i), now.c[i]], [x, y] = spot(cursor);
        let best = null, distance = Infinity;
        for (const i of layout.at.keys()) {
            if (i === cursor) continue;
            const [u, v] = spot(i), ahead = (u - x) * way[0] + (v - y) * way[1];
            const aside = Math.abs((u - x) * way[1]) + Math.abs((v - y) * way[0]);
            if (ahead > .5 && ahead + aside * 2 < distance) { distance = ahead + aside * 2; best = i; }
        }
        if (best !== null) { cursor = best; point(best); }
    });
    canvas.addEventListener('focus', () => { if (cursor === null && now && canvas.matches(':focus-visible')) begin(); });
    canvas.addEventListener('blur', () => { cursor = null; if (now) point(null); });

    return {
        show, partners,
        /** Shows a person while the row of one of their editions is pointed at. */
        hint(i) { if (now && (i === null || now.c[i] !== null)) { hover = i; draw(); } },
        resize(w, h, narrow) { width = w; height = h; small = narrow; cache.clear(); },
        remove() { cancelAnimationFrame(frame); },
        /** Where everything lies, for the checks. */
        state: () => layout && ({
            from: view.from, to: view.to, k: layout.scale, mark: layout.mark, least: least(), ruler: rulerBox(),
            a: now.a, px: yearWidth(), at: [...layout.at].map(([i, one]) => ({ i, ...one, y: now.c[i] }))
        })
    };
}
