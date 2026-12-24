// Draws the band of years, the rows of exchanges and the strip of all exchanges, and turns
// pointing, clicking, dragging and keys into choices. It keeps no choice of its own.
import { chosenLetters, countByYear, isChosen, LISTS, NONE, spokenName, surname } from './holding.js';
import { DAY_MARK, daysAround, orderedRows, placeRows, rowsOfDays, yearOnly, yearStart } from './layout.js';
import { compare, counted, dateText, dayText, length, number, t } from './language.js';

const $ = id => document.getElementById(id);
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const MOVE = 520;
const narrow = () => matchMedia('(max-width: 760px)').matches;
const nameLine = () => (narrow() ? 22 : 0);

function sized(canvas, width, height) {
    const ratio = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
    }
    const pen = canvas.getContext('2d');
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    return pen;
}

export function createFigure({ choose, open, addPerson }) {
    const rows = $('rows');
    const canvas = $('marks');
    const names = $('names');
    let holding, state, chosen, anyTime, placed, window_, view;
    let colours;
    let shown = new Map();
    let running = 0;
    let hover = null;
    let drag = null;
    let cursor = null;

    const years = () => holding.years.max - holding.years.min + 1;
    const plotWidth = () => rows.clientWidth - parseFloat(css('--label')) - parseFloat(css('--columns'));
    const xOfYear = year => (year - holding.years.min) / years() * view.width;
    const yearAt = x => Math.max(holding.years.min, Math.min(holding.years.max, holding.years.min + Math.floor(x / view.width * years())));
    const xOfDay = day => (day - window_.from) / (window_.to - window_.from + 1) * view.width;

    function show(newHolding, newState, { animate = false, keepScroll = false } = {}) {
        colours = Object.fromEntries(['above', 'below', 'below-text', 'bar', 'pale', 'none', 'rust', 'rust-dark', 'rust-light', 'rust-pale', 'grid', 'rule', 'ink', 'ink-soft', 'paper'].map(name => [name, css(`--${name}`)]));
        holding = newHolding;
        state = newState;
        $('tip').hidden = true;
        window_ = state.letter === null ? null : daysAround(holding, state.letter);
        document.documentElement.classList.toggle('days', Boolean(window_));
        document.documentElement.classList.toggle('parts', !window_ && !showsUndated());
        view = { width: plotWidth(), height: rows.clientHeight };
        view.step = Math.max(2.8, Math.min(3.4, view.width / years() / 4 * 0.86));
        if (window_) {
            chosen = new Set([state.letter]);
            placed = rowsOfDays(holding, state.letter, window_, nameLine());
        } else {
            const ordered = orderedRows(holding, state.choice, state.order, compare);
            chosen = ordered.chosen;
            // Decades and years outside the chosen period keep their numbers, so that periods can be compared
            anyTime = state.choice.from ? new Set(chosenLetters(holding, { ...state.choice, from: null, to: null })) : chosen;
            if (isChosen(state.choice)) view.step = Math.min(3.4, view.step + 0.4);
            placed = placeRows(holding, ordered.rows, isChosen(state.choice) ? chosen : new Set(), view.step, nameLine(), isChosen(state.choice) ? 32 : undefined);
        }
        const last = placed.at(-1);
        names.style.height = `${last ? last.top + last.height + 12 : 0}px`;
        if (!keepScroll) rows.scrollTop = 0;
        cursor = null;
        hover = null;
        if (!window_) band();
        axis();
        const before = shown;
        names.replaceChildren();
        shown = marks();
        if (animate && before.size && !matchMedia('(prefers-reduced-motion: reduce)').matches) move(before);
        else { cancelAnimationFrame(running); running = 0; paint(shown); }
        labels();
        strip();
        return { chosen, placed, window: window_ };
    }

    const visible = () => {
        const top = rows.scrollTop - 60;
        const bottom = rows.scrollTop + view.height + 60;
        return placed.filter(r => r.top + r.height > top && r.top < bottom);
    };

    function colourOf(mark) {
        if (mark.chosen) return window_ ? colours.rust : mark.above ? colours['rust-dark'] : colours['rust-light'];
        if (window_) return mark.above ? colours.above : colours['below-text'];
        if (!isChosen(state.choice)) return mark.above ? colours.above : colours.below;
        return state.choice.topics.length && !holding.facts[mark.letter].topics.length ? colours.none : colours.pale;
    }

    /** Position and colour of every mark on the screen, by exchange and letter. */
    function marks() {
        const result = new Map();
        const unit = view.width / (window_ ? window_.to - window_.from + 1 : years() * 4);
        const step = window_ ? DAY_MARK.step : view.step;
        // Single chosen letters among others are drawn wider than their quarter, or they would be lost
        const wider = window_ || onlyPersons() ? 1.5 : 2.8;
        const thick = mark => (window_ ? DAY_MARK.height : step * mark.levels - 0.6);
        for (const row of visible()) {
            const line = row.line - rows.scrollTop;
            for (const mark of row.marks) {
                const from = window_ ? mark.column - window_.from : mark.column;
                const span = window_ ? mark.end - mark.column + 1 : mark.columns;
                result.set(`${row.row.key} ${mark.letter}`, {
                    x: from * unit, w: Math.max(mark.chosen ? wider : 1.5, span * unit - (window_ ? 1 : 0.7)),
                    y: mark.above ? line - 1 - mark.level * step - thick(mark) : line + 1 + mark.level * step,
                    h: thick(mark), colour: colourOf(mark), exact: mark.exact, alpha: 1,
                    text: window_ && mark.exact ? dayText(mark.start, { day: 'numeric' }).replace('.', '') : null, mark, row
                });
            }
        }
        return result;
    }

    function paint(items) {
        const pen = sized(canvas, view.width, view.height);
        pen.lineWidth = 1;
        if (!window_) {
            pen.fillStyle = colours.grid;
            for (const year of decades()) pen.fillRect(Math.round(xOfYear(year)), 0, 1, view.height);
        } else {
            pen.fillStyle = colours.grid;
            for (const day of weeks()) pen.fillRect(Math.round(xOfDay(day)), 0, 1, view.height);
        }
        if (hover && !window_) {
            pen.fillStyle = '#A8402F1F';
            const { row, from, to } = hover;
            pen.fillRect(xOfYear(from), row.top - rows.scrollTop - 1, xOfYear(to + 1) - xOfYear(from), row.height + 2);
        }
        pen.fillStyle = colours.rule;
        for (const row of visible()) pen.fillRect(0, Math.round(row.line - rows.scrollTop) - 0.5, view.width, 1);
        const order = [...items.values()].sort((a, b) => a.mark.chosen - b.mark.chosen);
        for (const item of order) {
            pen.globalAlpha = item.alpha;
            if (item.exact) {
                pen.fillStyle = item.colour;
                pen.fillRect(item.x, item.y, item.w, item.h);
                if (item.text && item.w > 13) {
                    pen.fillStyle = '#fff';
                    pen.font = '12px Lato, sans-serif';
                    pen.textAlign = 'center';
                    pen.fillText(item.text, item.x + item.w / 2, item.y + 12.5);
                }
            } else {
                pen.fillStyle = colours.paper;
                pen.fillRect(item.x, item.y, item.w, item.h);
                pen.strokeStyle = item.colour;
                pen.lineWidth = window_ ? 1.5 : 0.9;
                pen.strokeRect(item.x + 0.45, item.y + 0.45, item.w - 0.9, item.h - 0.9);
            }
        }
        pen.globalAlpha = 1;
        if (!running) annotations(pen);
    }

    /** What stands above and below the line, and the longest pause of a chosen exchange. */
    function annotations(pen) {
        pen.textAlign = 'left';
        if (window_) return;
        const legendRow = !narrow() && placed.slice(0, 6).map(row => ({ row, gap: widestGap(row) })).find(({ row, gap }) => gap.width > 190 && row.row.pause !== undefined);
        if (legendRow && holding.ego) {
            const { row, gap } = legendRow;
            const y = row.line - rows.scrollTop;
            pen.font = '13px Lato, sans-serif';
            const quiet = isChosen(state.choice);
            pen.fillStyle = quiet ? colours['ink-soft'] : colours.above;
            pen.fillText(t.above(surname(holding.ego.name)), gap.x + 8, y - 7);
            pen.fillStyle = quiet ? colours['ink-soft'] : colours['below-text'];
            pen.fillText(t.below(surname(holding.ego.name)), gap.x + 8, y + 16);
        }
        for (const row of placed.filter(r => r.pinned)) {
            const pause = row.row.pause;
            if (!pause || pause.days < 365) continue;
            const x0 = xOfPoint(pause.before.end);
            const x1 = xOfPoint(pause.after.start);
            const text = t.pauseShort(length(pause.days));
            pen.font = '700 13px Lato, sans-serif';
            const width = pen.measureText(text).width;
            if (x1 - x0 < width + 12) continue;
            pen.fillStyle = colours.ink;
            pen.fillText(text, (x0 + x1 - width) / 2, row.line - rows.scrollTop - 6);
        }
    }
    const xOfPoint = day => {
        const year = Number(dayText(day, { year: 'numeric' }));
        return xOfYear(year) + (day - yearStart(year)) / 366 * (view.width / years());
    };
    function widestGap(row) {
        const used = new Set(row.marks.flatMap(m => Array.from({ length: m.columns }, (_, i) => m.column + i)));
        let best = { x: 0, width: 0 };
        let start = 0;
        for (let c = 0; c <= years() * 4; c++) {
            if (c < years() * 4 && !used.has(c)) continue;
            const width = (c - start) * view.width / years() / 4;
            if (width > best.width) best = { x: start * view.width / years() / 4, width };
            start = c + 1;
        }
        return best;
    }

    /** Letters slide from their old to their new place. What has no old place appears. */
    function move(before) {
        cancelAnimationFrame(running);
        const start = performance.now();
        const target = shown;
        const frame = now => {
            const p = Math.min(1, (now - start) / MOVE);
            const e = 1 - (1 - p) ** 3;
            const items = new Map();
            for (const [key, to] of target) {
                const from = before.get(key);
                items.set(key, from
                    ? { ...to, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e, text: p > 0.8 ? to.text : null }
                    : { ...to, alpha: e });
            }
            for (const [key, from] of before) if (!target.has(key) && p < 0.5) items.set(`old ${key}`, { ...from, alpha: 1 - 2 * p });
            if (p < 1) running = requestAnimationFrame(frame);
            else running = 0;
            paint(p < 1 ? items : shown);
        };
        running = requestAnimationFrame(frame);
    }

    function labels() {
        const active = isChosen(state.choice) || window_;
        const ego = holding.ego && surname(holding.ego.name);
        const want = new Map(visible().map(row => [row.row.key, row]));
        for (const item of [...names.children]) {
            if (want.has(item.dataset.key)) want.delete(item.dataset.key);
            else if (!item.contains(document.activeElement)) item.remove();
        }
        for (const [key, entry] of want) {
            const { row } = entry;
            const at = placed.indexOf(entry);
            const item = document.createElement('li');
            item.className = `row${entry.pinned ? ' pinned' : ''}`;
            item.dataset.key = key;
            item.style.top = `${nameLine() ? entry.top : entry.line - 18}px`;
            item.setAttribute('aria-setsize', placed.length);
            item.setAttribute('aria-posinset', at + 1);
            const directions = !ego ? '' : !row.countAbove ? t.rowOnlyBelow(ego)
                : row.countAbove === row.letters.length ? t.rowOnlyAbove(ego)
                    : t.rowBoth(number(row.countAbove), number(row.letters.length - row.countAbove), ego);
            const name = document.createElement('button');
            name.type = 'button';
            name.className = 'name';
            name.textContent = row.name;
            name.title = row.name;
            name.tabIndex = at === 0 ? 0 : -1;
            name.setAttribute('aria-label', [row.name, active ? `${counted(t.letters, entry.count)} ${t.rowOf(number(row.letters.length))}` : counted(t.letters, row.letters.length), directions].filter(Boolean).join(', '));
            name.addEventListener('click', () => choose({ persons: pairOf(row), senders: [], mentioned: [] }));
            item.append(name);
            if (state.choice.persons.length && !entry.pinned && !window_) {
                const add = document.createElement('button');
                add.type = 'button';
                add.className = 'add';
                add.textContent = '+';
                add.setAttribute('aria-label', t.add(row.name));
                add.title = t.add(row.name);
                add.addEventListener('click', () => addPerson(row.below));
                item.classList.add('has-add');
                item.append(add);
            }
            if (!window_) {
                const sub = document.createElement('span');
                sub.className = 'sub';
                sub.textContent = directions;
                const total = document.createElement('span');
                total.className = 'count';
                // Beside chosen persons the other exchanges are there to compare, with what the rest of the choice leaves
                const compared = state.choice.persons.length && !entry.pinned;
                const part = active && entry.count < row.letters.length;
                total.textContent = compared ? number(entry.around) : part ? t.partOf(number(entry.count), number(row.letters.length)) : number(entry.count);
                item.classList.toggle('part', Boolean(part && !compared));
                item.append(...(active ? [total] : [sub, total]));
                // The number belongs to the exchange, so it only stands where no other property is chosen
                if (row.undated && showsUndated() && !compared) {
                    const undated = document.createElement('button');
                    undated.type = 'button';
                    undated.className = 'undated';
                    undated.textContent = number(row.undated);
                    undated.setAttribute('aria-label', `${row.name}, ${counted(t.letters, row.undated)}${t.heading.undated}`);
                    undated.addEventListener('click', () => choose({ persons: pairOf(row), undated: true, from: null, to: null }));
                    item.append(undated);
                }
            }
            names.append(item);
        }
        const split = placed.findIndex((r, i) => i && placed[i - 1].pinned && !r.pinned);
        if (split > 0 && !names.querySelector('.group')) {
            const text = document.createElement('li');
            text.className = 'group';
            text.dataset.key = '';
            text.setAttribute('role', 'presentation');
            text.style.top = `${placed[split].top - 24}px`;
            text.textContent = window_ ? t.rowsNear : t.rowsOther;
            names.append(text);
        }
    }
    const onlyPersons = () => LISTS.every(name => name === 'persons' || !state.choice[name].length);
    const showsUndated = () => onlyPersons() && !state.choice.from && !state.choice.undated;
    const pairOf = row => (holding.ego ? [row.below] : [row.above, row.below]);

    function decades() {
        const step = [10, 20, 50, 100].find(s => s / years() * view.width > 58) || 200;
        const first = Math.ceil(holding.years.min / step) * step;
        const list = [];
        for (let y = first; y <= holding.years.max; y += step) list.push(y);
        return list;
    }
    const weeks = () => {
        const step = (window_.to - window_.from > 60 ? 30 : 7) * (narrow() ? 2 : 1);
        const list = [];
        for (let d = window_.from + 3; d <= window_.to; d += step) list.push(d);
        return list;
    };

    function axis() {
        const ticks = $('ticks');
        ticks.replaceChildren();
        ticks.className = 'ticks';
        if (window_) {
            for (const day of weeks()) {
                const tick = document.createElement('span');
                tick.style.left = `${xOfDay(day)}px`;
                tick.textContent = dayText(day, { day: 'numeric', month: 'long' });
                ticks.append(tick);
            }
        } else {
            const { from, to } = state.choice;
            const onlyPeriod = LISTS.every(name => !state.choice[name].length);
            const counts = isChosen(state.choice) && !(from && onlyPeriod) ? countByYear(holding, anyTime) : null;
            const list = decades();
            // A topic can only be counted where topics are recorded, so its number stands beside that base
            const { topics } = state.choice;
            const base = counts && topics.length && !topics.includes(NONE)
                ? countByYear(holding, chosenLetters(holding, { ...state.choice, topics: [], from: null, to: null }).filter(i => holding.facts[i].topics.length)) : null;
            ticks.classList.toggle('counted', Boolean(counts));
            const step = list.length > 1 ? list[1] - list[0] : 10;
            for (const year of list) {
                const end = Math.min(holding.years.max, year + step - 1);
                const tick = document.createElement('button');
                tick.type = 'button';
                tick.style.left = `${xOfYear(year)}px`;
                tick.append(String(year));
                const add = some => { let n = 0; for (let y = year; y < year + step; y++) n += some.get(y) || 0; return n; };
                const sum = counts ? add(counts) : 0;
                if (counts) {
                    const total = document.createElement('b');
                    total.textContent = !sum ? '' : base ? t.partOf(number(sum), number(add(base))) : number(sum);
                    tick.append(total);
                }
                if (from && Number(from.slice(0, 4)) <= year && Number(to.slice(0, 4)) >= end) tick.className = 'inside';
                tick.title = t.span(String(year), String(end)) + (base ? `, ${counted(t.topicBase, add(base))}` : '');
                tick.setAttribute('aria-label', t.span(String(year), String(end)) + (counts ? `, ${counted(t.letters, sum)}` : ''));
                tick.addEventListener('click', () => choose({ from: String(year), to: String(end), undated: false }));
                ticks.append(tick);
            }
        }
        const plain = !isChosen(state.choice);
        $('column-count').textContent = window_ ? '' : plain || state.choice.persons.length ? t.columnCount : '';
        $('column-undated').textContent = window_ || !showsUndated() ? '' : t.columnUndated;
    }

    function band() {
        const strip = $('band');
        const width = view.width;
        const height = narrow() ? 56 : 74;
        const pen = sized(strip, width, height);
        const all = countByYear(holding, holding.letters.map((_, i) => i));
        const active = isChosen(state.choice) || window_;
        const onlyPeriod = LISTS.every(name => !state.choice[name].length);
        const some = active && !window_ ? countByYear(holding, onlyPeriod ? chosen : anyTime) : new Map();
        const [topYear, top] = [...all].reduce((a, b) => (b[1] > a[1] ? b : a));
        const unit = width / years();
        const scale = (height - 17) / top;
        for (const [year, n] of all) {
            pen.fillStyle = active ? colours.pale : colours.bar;
            pen.fillRect(xOfYear(year), height - n * scale, unit - 1, n * scale);
            const part = some.get(year) || 0;
            if (part) {
                const { from, to } = state.choice;
                pen.fillStyle = from && (year < Number(from.slice(0, 4)) || year > Number(to.slice(0, 4))) ? colours['rust-pale'] : colours.rust;
                pen.fillRect(xOfYear(year), height - Math.max(1.5, part * scale), unit - 1, Math.max(1.5, part * scale));
            }
        }
        pen.fillStyle = colours['ink-soft'];
        pen.font = '12px Lato, sans-serif';
        pen.textAlign = 'center';
        pen.fillText(t.peak(topYear, number(top)), Math.max(26, Math.min(width - 26, xOfYear(topYear) + unit / 2)), 11);
        const range = drag?.band ? drag : window_ ? { from: Number(dayText(window_.from, { year: 'numeric' })), to: Number(dayText(window_.to, { year: 'numeric' })) }
            : state.choice.from ? { from: Number(state.choice.from.slice(0, 4)), to: Number(state.choice.to.slice(0, 4)) } : null;
        if (range) {
            pen.strokeStyle = colours.rust;
            pen.lineWidth = 1.5;
            const from = Math.min(range.from, range.to);
            const to = Math.max(range.from, range.to);
            pen.strokeRect(xOfYear(from) + 0.5, 1, xOfYear(to + 1) - xOfYear(from) - 2, height - 2);
        }
    }

    function strip() {
        const box = $('strip');
        box.hidden = Boolean(isChosen(state.choice) || state.letter !== null || narrow());
        if (box.hidden) return;
        const target = $('strip-canvas');
        $('strip-label').textContent = counted(t.exchanges, placed.length);
        box.setAttribute('aria-label', `${counted(t.exchanges, placed.length)}. ${t.strip}`);
        const width = box.clientWidth;
        const height = box.clientHeight - 40;
        const pen = sized(target, width, height);
        const first = yearStart(holding.years.min);
        const all = yearStart(holding.years.max + 1) - first;
        pen.fillStyle = colours.below;
        placed.forEach(({ row }, i) => {
            if (row.first === null) return;
            const x = (row.first - first) / all * width;
            pen.fillRect(x, i / placed.length * height, Math.max(1.2, (row.last - row.first) / all * width), Math.max(0.55, height / placed.length));
        });
        const at = placed.findIndex(r => r.top + r.height > rows.scrollTop);
        const count = placed.filter(r => r.top + r.height > rows.scrollTop && r.top < rows.scrollTop + view.height).length;
        pen.strokeStyle = colours.rust;
        pen.lineWidth = 1.5;
        pen.strokeRect(0.75, Math.min(height - 7, at / placed.length * height + 0.75), width - 1.5, Math.max(6, count / placed.length * height));
    }

    function tip(event, text) {
        const box = $('tip');
        box.hidden = !text;
        if (!text) return;
        box.textContent = text;
        box.style.left = `${Math.min(event.clientX + 14, innerWidth - box.offsetWidth - 8)}px`;
        box.style.top = `${Math.min(event.clientY + 16, innerHeight - box.offsetHeight - 8)}px`;
    }

    const rowAt = y => placed.find(r => y >= r.top - 2 && y <= r.top + r.height + 2);
    function pointAt(event) {
        const box = canvas.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top + rows.scrollTop;
        if (x < 0 || x > view.width) return null;
        if (window_) {
            const hit = [...shown.values()].find(m => x >= m.x - 2 && x <= m.x + m.w + 2 && y - rows.scrollTop >= m.y - 2 && y - rows.scrollTop <= m.y + m.h + 2);
            return hit ? { mark: hit.mark, row: hit.row } : null;
        }
        const row = rowAt(y);
        return row ? { row, year: yearAt(x) } : null;
    }
    const inYears = (mark, from, to) => { const y = Number(holding.letters[mark.letter].date.slice(0, 4)); return y >= from && y <= to; };
    function lettersIn(row, from, to) {
        const inside = row.marks.filter(m => inYears(m, from, to));
        return { all: inside.length, above: inside.filter(m => m.above).length };
    }
    function describe(row, from, to) {
        const { all, above } = lettersIn(row, from, to);
        const ego = holding.ego && surname(holding.ego.name);
        const when = t.span(String(from), String(to));
        if (!onlyPersons()) {
            const fitting = row.marks.filter(m => m.chosen && inYears(m, from, to)).length;
            return `${t.rowTip(row.row.name, when)}: ${t.found(counted(t.letters, all), number(fitting))}`;
        }
        return `${t.rowTip(row.row.name, when)}: ${counted(t.letters, all)}${all && ego ? `, ${t.tipBoth(number(above), number(all - above), ego)}` : ''}`;
    }
    const letterTip = i => {
        const letter = holding.letters[i];
        return t.heading.letter(spokenName(letter.sender?.name || ''), spokenName(letter.recipient?.name || ''), dateText(letter.date));
    };

    canvas.addEventListener('pointermove', event => {
        const at = pointAt(event);
        if (drag?.row) {
            const year = yearAt(event.clientX - canvas.getBoundingClientRect().left);
            drag.to = year;
            hover = { row: drag.row, from: Math.min(drag.from, year), to: Math.max(drag.from, year) };
            tip(event, describe(hover.row, hover.from, hover.to));
        } else if (at?.mark) {
            tip(event, letterTip(at.mark.letter));
        } else if (at?.row) {
            hover = { row: at.row, from: at.year, to: at.year };
            tip(event, describe(at.row, at.year, at.year));
        } else {
            hover = null;
            tip(event, null);
        }
        canvas.style.cursor = at ? 'pointer' : 'default';
        if (!running) paint(shown);
    });
    canvas.addEventListener('pointerleave', () => { if (drag) return; hover = null; $('tip').hidden = true; if (!running) paint(shown); });
    canvas.addEventListener('pointerdown', event => {
        const at = pointAt(event);
        if (!at || event.button) return;
        if (at.mark) { open(at.mark.letter); return; }
        drag = { row: at.row, from: at.year, to: at.year };
        if (event.pointerType === 'mouse') canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointerup', () => {
        if (!drag?.row) return;
        const { row } = drag;
        const from = Math.min(drag.from, drag.to);
        const to = Math.max(drag.from, drag.to);
        drag = null;
        $('tip').hidden = true;
        chooseRow(row, from, to);
    });
    canvas.addEventListener('pointercancel', () => { drag = null; });

    /** Years without a fitting letter choose the whole exchange, so that no click leads to an empty list. */
    function chooseRow(row, from, to) {
        const change = { persons: pairOf(row.row), senders: [], undated: false, from: String(from), to: String(to) };
        const some = chosenLetters(holding, { ...state.choice, ...change }).length;
        choose(some ? change : { ...change, from: null, to: null });
    }

    const bandCanvas = $('band');
    const bandYear = event => yearAt(event.clientX - bandCanvas.getBoundingClientRect().left);
    bandCanvas.addEventListener('pointerdown', event => {
        drag = { band: true, from: bandYear(event), to: bandYear(event) };
        bandCanvas.setPointerCapture(event.pointerId);
        band();
    });
    bandCanvas.addEventListener('pointermove', event => {
        const year = bandYear(event);
        if (drag?.band) { drag.to = year; band(); }
        const from = drag?.band ? Math.min(drag.from, year) : year;
        const to = drag?.band ? Math.max(drag.from, year) : year;
        const sum = numbers => { let n = 0; for (const [y, c] of countByYear(holding, numbers)) if (y >= from && y <= to) n += c; return n; };
        const all = sum(holding.letters.map((_, i) => i));
        const part = isChosen(state.choice) && !window_ ? t.found(number(all), number(sum(chosen))) : counted(t.letters, all);
        tip(event, `${t.span(String(from), String(to))}: ${part}`);
    });
    bandCanvas.addEventListener('pointerleave', () => { if (!drag) $('tip').hidden = true; });
    bandCanvas.addEventListener('pointerup', () => {
        if (!drag?.band) return;
        const from = Math.min(drag.from, drag.to);
        const to = Math.max(drag.from, drag.to);
        drag = null;
        $('tip').hidden = true;
        choose({ from: String(from), to: String(to), undated: false });
    });
    bandCanvas.addEventListener('pointercancel', () => { drag = null; band(); });

    let waiting = false;
    rows.addEventListener('scroll', () => {
        if (waiting || !holding) return;
        waiting = true;
        requestAnimationFrame(() => {
            waiting = false;
            if (!running) { shown = marks(); paint(shown); }
            labels();
            strip();
        });
    });

    $('strip').addEventListener('click', event => {
        const box = $('strip-canvas').getBoundingClientRect();
        // A key press on the button has no position and moves one page
        if (!event.detail) { rows.scrollTop += view.height; return; }
        const at = Math.floor((event.clientY - box.top) / box.height * placed.length);
        rows.scrollTop = placed[Math.max(0, Math.min(placed.length - 1, at))].top;
    });

    names.addEventListener('keydown', event => {
        const item = event.target.closest('.row');
        if (!item || !event.target.classList.contains('name')) return;
        const at = placed.findIndex(r => r.row.key === item.dataset.key);
        const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[event.key];
        if (step) {
            event.preventDefault();
            focusRow(Math.max(0, Math.min(placed.length - 1, at + step)));
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            moveCursor(placed[at], event.key === 'ArrowRight' ? 1 : -1);
        } else if (event.key === 'Enter' && cursor && cursor.row === placed[at]) {
            event.preventDefault();
            if (window_) open(cursor.letter);
            else chooseRow(placed[at], cursor.year, cursor.year);
        }
    });
    function focusRow(at) {
        const entry = placed[at];
        const keep = Math.max(0, entry.top - 40);
        if (entry.top < rows.scrollTop + 10 || entry.top + entry.height > rows.scrollTop + view.height) rows.scrollTop = keep;
        shown = marks();
        cursor = null;
        hover = null;
        paint(shown);
        labels();
        const button = names.querySelector(`[data-key="${CSS.escape(entry.row.key)}"] .name`);
        for (const other of names.querySelectorAll('.name')) other.tabIndex = other === button ? 0 : -1;
        button?.focus({ preventScroll: true });
    }
    function moveCursor(row, by) {
        if (window_) {
            const list = [...row.marks].sort((a, b) => a.start - b.start);
            const now = cursor?.row === row ? list.findIndex(m => m.letter === cursor.letter) : by > 0 ? -1 : list.length;
            const next = list[Math.max(0, Math.min(list.length - 1, now + by))];
            cursor = { row, letter: next.letter };
            $('live').textContent = letterTip(next.letter);
            return;
        }
        const list = [...new Set(row.marks.map(m => Number(holding.letters[m.letter].date.slice(0, 4))))].sort((a, b) => a - b);
        if (!list.length) return;
        const now = cursor?.row === row ? list.indexOf(cursor.year) : by > 0 ? -1 : list.length;
        const year = list[Math.max(0, Math.min(list.length - 1, now + by))];
        cursor = { row, year };
        hover = { row, from: year, to: year };
        paint(shown);
        $('live').textContent = describe(row, year, year);
    }

    return { show, yearOnly: () => (window_ ? yearOnly(holding, window_, state.letter).length : 0) };
}
