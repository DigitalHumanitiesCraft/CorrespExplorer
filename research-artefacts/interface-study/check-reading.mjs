import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const [library, output, base = 'http://127.0.0.1:48628/start/'] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const { chromium, firefox, webkit } = require(resolve(library));
const { csvParse } = require('../../docs/vendor/d3/d3.v7.min.js');
const data = name => new URL('../../docs/data/' + name, import.meta.url);
const evidence = JSON.parse(await readFile(data('atlas/schoenbach-evidence.json'), 'utf8'));
const engine = process.env.CORRESP_ENGINE || 'chrome';
const browser = engine === 'chrome' ? await chromium.launch({ channel: 'chrome' }) : await ({ firefox, webkit }[engine]).launch();

async function download(page, button) {
    // Chrome throttles bursts of automatic downloads. Keep repeated user gestures apart.
    await new Promise(done => setTimeout(done, 200));
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), button.click()]);
    return readFile(await file.path(), 'utf8');
}

async function compareDownloads(page, ids, global = false) {
    const dialog = page.locator('#atlas-evidence');
    const button = format => global ? page.locator('#' + format.toLowerCase())
        : dialog.getByRole('button', { name: format, exact: true });
    const csv = csvParse((await download(page, button('CSV'))).replace(/^\uFEFF/, ''));
    const json = JSON.parse(await download(page, button('JSON')));
    assert.deepEqual(csv.map(row => row.atlas_record_id).sort(), ids.toSorted(), 'CSV IDs');
    assert.deepEqual(json.letters.map(row => row.atlas.atlas_record_id).sort(), ids.toSorted(), 'JSON IDs');
    return { csv, json };
}

async function records(page, count) {
    const dialog = page.locator('#atlas-evidence');
    await dialog.locator('tbody button').first().waitFor();
    const more = dialog.getByRole('button', { name: 'Weitere Briefe anzeigen' });
    const beforePagination = count === 59 && await more.isVisible()
        ? JSON.parse(await download(page, dialog.getByRole('button', { name: 'JSON', exact: true })))
        : null;
    if (count === 59) {
        assert.ok(beforePagination, 'Graz exercises pagination');
        assert.equal(await dialog.getByRole('status').innerText(), '45 von 59 Briefnachweisen angezeigt');
    }
    while (await more.isVisible()) {
        const before = await dialog.locator('tbody button').count();
        await more.press('Enter');
        assert.ok(await dialog.locator('tbody button').nth(before).evaluate(button => button === document.activeElement));
    }
    const ids = await dialog.locator('tbody [data-record]').evaluateAll(buttons => buttons.map(b => b.dataset.record));
    assert.equal(ids.length, count);
    assert.equal(new Set(ids).size, count, 'distinct visible IDs');
    if (beforePagination) assert.deepEqual(beforePagination.letters.map(row => row.atlas.atlas_record_id).sort(), ids.toSorted());
    return { ids, ...await compareDownloads(page, ids) };
}

async function closeRecords(page) {
    await page.locator('#atlas-evidence').getByRole('button', { name: 'Schließen', exact: true }).click();
}

async function shot(page, name) {
    const width = page.viewportSize().width;
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ' overflow');
    await page.screenshot({ path: join(output, width + '-' + name + '.png') });
}

async function showList(page, name) {
    await page.locator('#open-evidence').click();
    if (page.viewportSize().width === 360) {
        const first = await page.locator('#atlas-evidence tbody button').first().boundingBox();
        assert.ok(first && first.y >= 0 && first.y < page.viewportSize().height, 'First letter visible on opening');
    }
    const anchor = page.viewportSize().width <= 950 ? '#atlas-evidence' : '#reading-header';
    await page.locator(anchor).evaluate(node => node.scrollIntoView({ block: 'start' }));
    await shot(page, name);
}

async function globalRecords(page, count) {
    await page.waitForFunction(n => document.querySelector('#summary-count')?.dataset.count === String(n), count);
    await page.locator('#open-evidence').click();
    const result = await records(page, count);
    await closeRecords(page);
    const menu = page.locator('#export-menu');
    if (!await menu.evaluate(node => node.open)) await menu.locator('summary').click();
    await compareDownloads(page, result.ids, true);
    if (await menu.evaluate(node => node.open)) await menu.locator('summary').click();
    return result;
}

async function comparison(page) {
    await page.goto(new URL('atlas.html?dataset=schoenbach-comparison&collectionYear=1900', base).href);
    const hsa = page.locator('#atlas-contexts .atlas-contexts__edition').filter({ hasText: 'Hugo Schuchardt Archiv' });
    let previous;
    for (const [yearCount, periodCount] of [[4, 26], [5, 27]]) {
        const period = await globalRecords(page, periodCount);
        await hsa.getByRole('button', { name: new RegExp(yearCount + ' Nachweise für 1900') }).click();
        const local = await records(page, yearCount);
        assert.ok(local.ids.every(id => period.ids.includes(id)));
        const conflict = local.json.letters.find(row => row.url === evidence.dateConflict.record);
        if (!previous) {
            assert.equal(conflict, undefined);
            previous = { local: local.ids, period: period.ids };
            await hsa.getByRole('button', { name: 'Datierung prüfen' }).click();
            await page.getByRole('radio', { name: '25.2.1919' }).press('ArrowRight');
            await records(page, 5);
            await closeRecords(page);
            continue;
        }
        const id = conflict.atlas.atlas_record_id;
        assert.deepEqual(local.ids.filter(value => !previous.local.includes(value)), [id]);
        assert.deepEqual(period.ids.filter(value => !previous.period.includes(value)), [id]);
        assert.equal(conflict.date, evidence.dateConflict.indexedDate);
        const decision = conflict.atlas.dateDecision;
        assert.equal(decision.appliedDate, evidence.dateConflict.readings[1].date);
        assert.deepEqual(decision.readings, evidence.dateConflict.readings);
        const flat = local.csv.find(row => row.atlas_record_id === id);
        assert.deepEqual([flat.atlas_date_cmif_source, flat.atlas_date_alternative_source], decision.readings.map(r => r.source));
        assert.equal(flat.atlas_date_applied, decision.appliedDate);
        const dialog = page.locator('#atlas-evidence');
        await dialog.getByRole('row', { name: /25\.2\.1900/ }).getByRole('button').click();
        assert.equal(await dialog.getByRole('link', { name: 'Brief in der Edition öffnen' }).getAttribute('href'), conflict.url);
        const sources = await dialog.locator('[data-evidence-field="date-readings"] a').evaluateAll(links => links.map(a => a.href));
        assert.deepEqual(sources, decision.readings.map(r => r.source));
        await shot(page, 'datierung');
        await closeRecords(page);
    }
}

async function catalogueDialog(page) {
    await page.goto(new URL('atlas.html?import=catalog', base).href);
    const dialog = page.locator('#atlas-import');
    await dialog.locator('#atlas-catalog-search').fill('Hu');
    const first = dialog.getByRole('checkbox').first();
    await first.check();
    await dialog.getByRole('button', { name: '1 Bestand laden' }).waitFor();
    assert.ok(!await dialog.locator('#atlas-catalog-from').isVisible());
    await shot(page, 'bestandsdialog');
    await dialog.locator('summary[aria-label="Zeitraum eingrenzen"]').press('Enter');
    await dialog.locator('#atlas-catalog-from').waitFor();
    await first.press('Escape');
    await page.waitForFunction(() => document.activeElement.id === 'start-catalogue-query');
}

async function entryProfiles(page) {
    await page.goto(new URL('atlas.html', base).href);
    const examples = page.locator('.examples li a');
    assert.equal(await examples.count(), 4);
    const profiles = page.locator('[data-entry-profile]:not([hidden])');
    await profiles.nth(3).waitFor();
    assert.match(await profiles.first().innerText(), /1913.*59/s);
    assert.equal(await page.locator('[data-entry-profile="schoenbach"] circle').count(), 5);
    const comparison = page.locator('[data-entry-profile="schoenbach-comparison"]');
    assert.equal(await comparison.locator('circle').count(), 9);
    assert.equal(await comparison.locator('circle.examples__comparison-reading').count(), 1);
    assert.match(await comparison.innerText(), /CMIF: 4.*Poststempel: 5/s);
    await shot(page, 'einstieg');
    const grazYear = page.getByLabel('Versandjahr für Briefe aus Graz');
    await grazYear.selectOption('1912');
    assert.match(await examples.first().innerText(), /132 Briefe im Atlas/);
    assert.equal(new URL(await examples.first().getAttribute('href')).searchParams.get('from'), '1912');
    if (page.viewportSize().width > 360) {
        await profiles.first().locator('[data-preview-value="1913"]').click();
        assert.equal(await grazYear.inputValue(), '1913');
    }
    const reading = page.getByLabel('Datierung für Schönbach 1900');
    assert.match(await examples.last().innerText(), /4 Briefe im Atlas/);
    await reading.selectOption('editorial-note');
    assert.match(await examples.last().innerText(), /5 Briefe im Atlas/);
    await examples.last().click();
    await page.locator('#atlas-contexts .atlas-contexts__edition').first()
        .getByRole('button', { name: /5 Nachweise für 1900/ }).waitFor();
}

async function linkedNetwork(page) {
    await page.goto(new URL('atlas.html?dataset=hsa&view=time&from=1913&to=1913&place=2778067', base).href);
    await page.getByRole('link', { name: 'Graz mit Wien vergleichen' }).click();
    const network = page.locator('#atlas-person-network');
    for (const [geo, name, count] of [['2778067', 'Graz', 21], ['2761369', 'Wien', 2]]) {
        const mark = page.locator('#map .mark[data-geo="' + geo + '"]');
        if (page.viewportSize().width === 360) await mark.tap();
        else await mark.click();
        await network.getByRole('heading', { name: 'Briefwechsel aus ' + name }).waitFor();
        if (page.viewportSize().width === 360) {
            await page.getByRole('link', { name: 'Zum Personennetz' }).tap();
            assert.ok(await network.evaluate(node => node === document.activeElement));
        }
        const edge = network.locator('.atlas-person-network__edge').first();
        await edge.press('Enter');
        const selection = await records(page, count);
        assert.ok(selection.json.letters.every(row => row.year === 1913 && String(row.place_sent.geonames_id) === geo));
        if (name === 'Wien') assert.deepEqual(selection.ids.toSorted(), ['o:hsa.letter.12304', 'o:hsa.letter.12305']);
        await closeRecords(page);
        assert.ok(await edge.evaluate(node => node === document.activeElement), 'Network edge retains return focus');
    }
    assert.equal(new URL(page.url()).searchParams.get('geo'), '2761369');
    await page.reload();
    await network.getByRole('heading', { name: 'Briefwechsel aus Wien' }).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, 'personennetz');
    await page.getByRole('link', { name: 'Graz in der Zeitansicht' }).click();
    await page.locator('#atlas-time-chart').waitFor();
    assert.equal(await page.locator('#summary-count').getAttribute('data-count'), '59');
}

async function spatialSelection(page) {
    await page.goto(new URL('atlas.html?dataset=hsa&view=spacetime&from=1885&to=1913&place=2778067', base).href);
    const picker = page.locator('#atlas-mark-year');
    await picker.waitFor();
    assert.equal(await page.locator('#toggle').getAttribute('aria-expanded'), 'false');
    assert.match(await picker.locator('option[value="1913"]').innerText(), /59/);
    const width = (await page.locator('#stage').boundingBox()).width;
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, 'raum-zeit');
    await picker.selectOption('1913');
    const preview = page.locator('.spacetime-preview');
    await preview.getByText(/Graz.*1913.*59/).waitFor();
    await preview.getByRole('button', { name: 'Briefe öffnen' }).click();
    const dialog = page.locator('#atlas-evidence');
    await dialog.getByRole('heading', { name: /Graz.*1913/ }).waitFor();
    assert.match(await dialog.getByRole('status').innerText(), /59/);
    await closeRecords(page);
    await preview.getByRole('button', { name: 'Jahresauswahl schließen' }).click();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'atlas-mark-year');
    await page.locator('#open-evidence').click();
    const chart = await page.locator('#stage').boundingBox();
    const list = await dialog.boundingBox();
    assert.ok(list.y >= chart.y + chart.height - 1, 'Evidence stays below the map');
    assert.ok(Math.abs(chart.width - width) <= 1, 'Opening evidence preserves the map width');
    await shot(page, 'raum-zeit-briefliste');
}

async function upload(page, names) {
    await page.goto(base);
    const files = await Promise.all(names.map(async name => ({
        name, mimeType: 'application/xml', buffer: await readFile(data(name))
    })));
    await page.locator('#cmif').setInputFiles(files);
}

try {
    await mkdir(output, { recursive: true });
    for (const [width, height] of [[1280, 800], [360, 740], [950, 800], [1920, 1080]]) {
        const page = await browser.newPage({ viewport: { width, height }, hasTouch: width === 360 });
        page.setDefaultTimeout(12000);
        page.on('pageerror', error => console.error(error));
        page.on('console', message => { if (message.type() === 'warning') console.warn(message.text()); });
        try {
            await catalogueDialog(page);
            await entryProfiles(page);
            await linkedNetwork(page);
            await spatialSelection(page);
            await page.goto(base);
            await page.locator('.examples a').filter({ hasText: /Graz/ }).click();
            const year = page.getByLabel('Versandjahr auswählen', { exact: true });
            await year.selectOption('1912');
            await page.waitForFunction(() => document.querySelector('#summary-count').dataset.count === '132');
            assert.ok(!await page.locator('#atlas-evidence').isVisible(), 'Year selection keeps the chart in view');
            await year.selectOption('1913');
            await page.waitForFunction(() => document.querySelector('#summary-count').dataset.count === '59');
            assert.ok(!await page.locator('#atlas-evidence').isVisible());
            const plot = await page.locator('.atlas-time__figure').boundingBox();
            assert.ok((await year.boundingBox()).y < plot.y, 'Year choice stays above the chart');
            await page.evaluate(() => window.scrollTo(0, 0));
            await shot(page, 'zeitprofil');
            await page.getByRole('button', { name: 'Nach Sprachen' }).click();
            assert.ok(await page.locator('.atlas-time__figure [data-year="1912"] rect').count() > 1);
            await page.getByRole('button', { name: 'Gesamt', exact: true }).click();
            assert.equal(await page.locator('.atlas-time__figure [data-year="1912"] rect').count(), 1);
            await page.locator('#coverage').click();
            await page.locator('#quality-topics').getByText('37 von 59 mit Themenangabe.').waitFor();
            await page.locator('#atlas-undated').getByText(/46.*ohne bestimmbares Versandjahr/).waitFor();
            assert.equal(await page.locator('#quality-items').getByText(/Ohne zugewiesenes Versandjahr/).count(), 0);
            await shot(page, 'datenlage');
            await page.locator('#dismiss-quality').click();
            const graz = await globalRecords(page, 59);
            assert.ok(graz.json.letters.every(row => row.year === 1913 && String(row.place_sent.geonames_id) === '2778067'));
            await showList(page, 'graz');
            if (width === 360) {
                const headers = await page.locator('#atlas-evidence th').all();
                assert.equal(headers.length, 2);
                assert.ok((await headers[0].boundingBox()).width < (await headers[1].boundingBox()).width);
            }
            const dialog = page.locator('#atlas-evidence');
            const firstRow = dialog.locator('tbody [data-record]').first();
            const firstId = await firstRow.getAttribute('data-record');
            await firstRow.press('Enter');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator(':focus').getAttribute('data-record'), firstId);
            const search = dialog.getByRole('searchbox');
            const name = graz.json.letters[0].recipient.name.split(',')[0];
            await search.fill(name);
            const found = await dialog.locator('tbody [data-record]').count();
            assert.ok(found > 0);
            while (await dialog.getByRole('button', { name: 'Weitere Briefe anzeigen' }).isVisible()) {
                await dialog.getByRole('button', { name: 'Weitere Briefe anzeigen' }).click();
            }
            const filtered = await dialog.locator('tbody [data-record]').evaluateAll(rows => rows.map(row => row.dataset.record));
            assert.ok(filtered.length < graz.ids.length && filtered.every(id => graz.ids.includes(id)));
            await compareDownloads(page, filtered);
            await search.fill('zzzzzzzzzz');
            assert.equal(await dialog.locator('tbody tr').count(), 0);
            for (const format of ['CSV', 'JSON']) assert.ok(await dialog.getByRole('button', { name: format, exact: true }).isDisabled());
            await search.press('Escape');
            assert.equal(await page.locator(':focus').getAttribute('id'), 'open-evidence');
            await comparison(page);
            await upload(page, ['schoenbach.xml']);
            const local = await globalRecords(page, 5);
            assert.ok(local.csv.every(row => row.atlas_file === 'schoenbach.xml'));
            await showList(page, 'eigene-datei');
            await upload(page, ['test-parallel-a.xml', 'test-parallel-b.xml']);
            const mixed = await globalRecords(page, 2);
            assert.equal(new Set(mixed.csv.map(row => row.atlas_file)).size, 2);
            assert.equal(mixed.csv.filter(row => !row.url).length, 1);
            const missing = mixed.json.letters.filter(row => !row.url);
            assert.equal(missing.length, 1);
            await page.locator('#open-evidence').click();
            await dialog.locator('tbody button').nth(mixed.ids.indexOf(missing[0].atlas.atlas_record_id)).click();
            await dialog.getByText('Kein Editionslink angegeben.', { exact: true }).waitFor();
            assert.equal(await dialog.getByRole('link', { name: 'Brief in der Edition öffnen' }).count(), 0);
            await shot(page, 'fehlender-editionslink');
            if (width === 360) {
                await upload(page, ['demo-showcase.xml']);
                const importedYear = page.getByLabel('Versandjahr auswählen', { exact: true });
                await importedYear.selectOption('1880');
                await page.waitForFunction(() => document.querySelector('#summary-count').dataset.count === '2');
                assert.ok(!await page.locator('#atlas-evidence').isVisible());
                const imported = await globalRecords(page, 2);
                assert.ok(imported.json.letters.every(row => row.year === 1880));
            }
            console.log(width + ' px: Graz, Zeitraum, Jahresauswahl, Datierungsquellen und Dateiimporte geprüft.');
        } catch (error) {
            await page.screenshot({ path: join(output, width + '-failure.png') });
            throw error;
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
