// Browser for a tester without knowledge of the tool. One server keeps the pages open, each call is
// one step a person could take with eyes, pointer and keyboard. Every step goes to a log.
//   node drive.cjs serve <port> <log directory> <start address, or a JSON file with one address per session ending>
//   node drive.cjs <port> <session> look | click <n> | at <x> <y> | hover <n|x y> | type <n> <text>
//        | key <Key> | choose <n> <option> | scroll up|down [n] [x y] | drag <x1> <y1> <x2> <y2> | back | answer <text>
// Address bar and page source are out of reach on purpose. Needs playwright on NODE_PATH.
const fs = require('fs'), http = require('http'), path = require('path');
const [first, ...rest] = process.argv.slice(2);

if (first !== 'serve') {
    const req = http.request({ port: Number(first), method: 'POST', path: '/' }, res => {
        let text = ''; res.setEncoding('utf8');
        res.on('data', part => text += part).on('end', () => console.log(text));
    });
    req.on('error', error => { console.error(error.message); process.exit(1); });
    req.end(JSON.stringify(rest));
} else serve(...rest);

// Numbers the controls in view. A mark without visible text says only what kind it is, so nothing
// reaches the tester that a sighted person would get only by pointing at it.
function listVisible() {
    window.__marks = [];
    const lines = [], seen = new Set();
    const wanted = 'a[href],button,input,select,textarea,summary,[role=button],[role=tab],[role=option],[role=link],[role=menuitem],[tabindex="0"],svg [data-key],svg [role]';
    const top = document.querySelector('dialog[open]');
    for (const el of document.querySelectorAll(wanted)) {
        const box = el.getBoundingClientRect();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        if (box.width < 2 || box.height < 2 || x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(el.contains(hit) || hit.contains(el) || el.labels && [...el.labels].some(l => l.contains(hit)))) continue;
        if (top && !top.contains(el)) continue;
        const kind = el.tagName.toLowerCase() === 'input' ? 'input ' + el.type : el.tagName.toLowerCase();
        const own = (el.innerText || (el.labels && [...el.labels].map(l => l.innerText).join(' ')) || el.placeholder || '').replace(/\s+/g, ' ').trim();
        const value = 'value' in el && /input|select|textarea/.test(kind) && el.type !== 'checkbox' ? ' = ' + (el.tagName === 'SELECT' ? el.selectedOptions[0]?.text : el.value) : el.type === 'checkbox' ? (el.checked ? ' [x]' : ' [ ]') : '';
        if (!own && el.closest('svg') && window.__marks.length > 160) continue;
        const key = el.outerHTML.length + '|' + Math.round(x) + '|' + Math.round(y);
        if (seen.has(key)) continue;
        seen.add(key);
        window.__marks.push(el);
        lines.push(`${window.__marks.length} ${kind} "${own.slice(0, 90) || 'ohne Text'}"${value} @${Math.round(x)},${Math.round(y)}`);
    }
    // A row of unnamed marks of a figure takes one line
    const out = [];
    for (let i = 0; i < lines.length; i++) {
        let j = i;
        while (j + 1 < lines.length && lines[i].includes('"ohne Text"') && lines[j + 1].includes('"ohne Text"')) j++;
        out.push(j - i > 3 ? `${i + 1} bis ${j + 1}: Zeichen einer Grafik ohne sichtbaren Text, erstes ${lines[i].split(' ').pop()}, letztes ${lines[j].split(' ').pop()}` : lines[i]);
        if (j - i > 3) i = j;
    }
    return out;
}

async function serve(port, dir, given) {
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const sessions = new Map();
    // Tasks on different holdings start at different addresses: session "a-t13" opens starts["t13"]
    const starts = given.endsWith('.json') && fs.existsSync(given) ? JSON.parse(fs.readFileSync(given, 'utf8')) : null;
    const startOf = name => {
        const start = starts ? starts[name.split('-').pop()] : given;
        if (!start) throw new Error('Keine Aufgabe zu dieser Sitzung: ' + name);
        return start;
    };
    fs.mkdirSync(dir, { recursive: true });

    async function open(name) {
        const start = startOf(name);
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'de-AT', acceptDownloads: true });
        const s = { context, step: 0, notes: [], began: Date.now(), log: path.join(dir, name + '.jsonl') };
        const watch = page => {
            page.on('download', async file => {
                const target = path.join(dir, `${name}-${file.suggestedFilename()}`);
                await file.saveAs(target);
                const text = fs.readFileSync(target, 'utf8');
                const count = target.endsWith('.json') ? JSON.parse(text).letters?.length : text.trim().split('\n').length - 1;
                s.notes.push(`Datei geladen: ${file.suggestedFilename()}, ${count} Einträge`);
            });
            page.on('dialog', box => { s.notes.push('Meldung: ' + box.message()); box.accept(); });
            page.on('pageerror', error => s.notes.push('Fehler der Seite: ' + error.message));
        };
        s.page = await context.newPage();
        watch(s.page);
        context.on('page', async page => {
            if (page === s.page) return;
            await page.waitForURL(url => url.href !== 'about:blank', { timeout: 5000 }).catch(() => {});
            const url = page.url();
            if (new URL(url).origin !== new URL(start).origin) {
                s.notes.push('In neuem Tab geöffnet, außerhalb des Werkzeugs: ' + url);
                await page.close();
            } else { s.notes.push('In neuem Tab geöffnet'); s.page = page; watch(page); }
        });
        await s.page.goto(start, { waitUntil: 'load' });
        sessions.set(name, s);
        return s;
    }

    async function act(s, command, args) {
        const { page } = s, mouse = page.mouse;
        const point = async n => {
            const handle = await page.evaluateHandle(i => window.__marks?.[i - 1], Number(n));
            const box = await handle.asElement()?.boundingBox();
            if (!box) throw new Error(`Nummer ${n} ist nicht mehr da, bitte neu schauen (look)`);
            return [box.x + box.width / 2, box.y + box.height / 2];
        };
        if (command === 'look') return;
        if (command === 'click') return mouse.click(...await point(args[0]));
        if (command === 'at') return mouse.click(Number(args[0]), Number(args[1]));
        if (command === 'hover') return mouse.move(...(args.length > 1 ? args.map(Number) : await point(args[0])));
        if (command === 'type') {
            await mouse.click(...await point(args[0]), { clickCount: 3 });
            return page.keyboard.type(args.slice(1).join(' '), { delay: 15 });
        }
        if (command === 'key') return page.keyboard.press(args[0]);
        if (command === 'choose') {
            const handle = await page.evaluateHandle(i => window.__marks?.[i - 1], Number(args[0]));
            return handle.asElement().selectOption({ label: args.slice(1).join(' ') });
        }
        if (command === 'scroll') {
            await mouse.move(Number(args[2] || 760), Number(args[3] || 500));
            return mouse.wheel(0, (args[0] === 'up' ? -500 : 500) * Number(args[1] || 1));
        }
        if (command === 'drag') {
            const [x1, y1, x2, y2] = args.map(Number);
            await mouse.move(x1, y1); await mouse.down(); await mouse.move(x2, y2, { steps: 12 });
            return mouse.up();
        }
        if (command === 'back') return page.goBack();
        throw new Error('Unbekannter Befehl: ' + command);
    }

    http.createServer(async (req, res) => {
        let body = '';
        for await (const part of req) body += part;
        const [name, command, ...args] = JSON.parse(body);
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        try {
            const s = sessions.get(name) || await open(name);
            let error = '';
            if (command !== 'answer') {
                const target = /click|hover|type/.test(command) && args.length && !(command === 'hover' && args.length > 1)
                    ? await s.page.evaluate(i => (window.__marks?.[i - 1]?.innerText || window.__marks?.[i - 1]?.getAttribute('aria-label') || '').slice(0, 80), Number(args[0])).catch(() => '') : '';
                await act(s, command, args).catch(e => { error = e.message.split('\n')[0]; });
                // Longest observed wait after a step is the loading of the dataset
                await s.page.waitForTimeout(command === 'hover' ? 400 : 900);
                await s.page.waitForLoadState('load').catch(() => {});
                s.target = target;
            }
            s.step += 1;
            const shot = path.join(dir, `${name}.jpg`);
            const lines = command === 'answer' ? [] : await s.page.evaluate(listVisible);
            if (command !== 'answer') await s.page.screenshot({ path: shot, type: 'jpeg', quality: 80 });
            const notes = s.notes.splice(0);
            fs.appendFileSync(s.log, JSON.stringify({ step: s.step, seconds: Math.round((Date.now() - s.began) / 1000), command, args, target: s.target, url: s.page.url().replace(new URL(startOf(name)).origin, ''), notes, error }) + '\n');
            res.end([error && 'FEHLER: ' + error, ...notes, command === 'answer' ? 'Antwort gespeichert' : `Bild: ${shot}`, ...lines].filter(Boolean).join('\n'));
        } catch (e) { res.end('FEHLER: ' + e.message); }
    }).listen(Number(port), '127.0.0.1', () => console.log('ready ' + port));
}
