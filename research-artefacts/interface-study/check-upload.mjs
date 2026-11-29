import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';

const [library,output,base='http://127.0.0.1:48628/start/'] = process.argv.slice(2);
const {chromium}=createRequire(import.meta.url)(resolve(library));
const browser=await chromium.launch({channel:'chrome'});
const fixture=resolve('docs/data/schoenbach.xml');
await mkdir(output,{recursive:true});
try {
    for(const width of [360,950,1920]) {
        const page=await browser.newPage({viewport:{width,height:width===360?780:900}});
        const requested = new Set();
        page.on('request', request => requested.add(new URL(request.url()).pathname));
        await page.goto(base);
        const logo=page.getByRole('heading',{name:'CorrespExplorer',exact:true}).locator('img');
        await logo.waitFor();
        for (const file of ['maplibre-gl.js', 'countries-110m.geo.json', 'geonames_coordinates.json', 'atlas/geonames.json']) {
            assert.ok(![...requested].some(path => path.endsWith('/' + file)), file + ' was loaded before opening a collection');
        }
        assert.ok(await logo.evaluate(img=>img.complete && img.naturalWidth>0));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await page.screenshot({path:join(output,'start-'+width+'.png'),fullPage:true});
        const footer = page.getByRole('contentinfo');
        const destinations = await footer.getByRole('link').evaluateAll(links => links.map(link => link.href));
        assert.ok(destinations.includes('https://dhcraft.org/imprint/'));
        assert.ok(destinations.includes('https://github.com/DigitalHumanitiesCraft/CorrespExplorer'));
        const headerLinks = await page.locator('.study-head a').evaluateAll(links => links.map(link => link.href));
        for (const [index, count] of [59,352,5,26].entries()) {
            await page.locator('.examples a').nth(index).click();
            await page.waitForFunction(n => document.querySelector('#summary-count')?.dataset.count === String(n),count);
            assert.deepEqual(await page.getByRole('contentinfo').getByRole('link').evaluateAll(links => links.map(link => link.href)),destinations);
            assert.deepEqual(await page.locator('.study-head a').evaluateAll(links => links.map(link => link.href)),headerLinks);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
            await page.goto(base);
        }
        await footer.getByRole('link',{name:'Datenverarbeitung'}).click();
        assert.equal(new URL(page.url()).hash,'#datenschutz');
        assert.ok(await page.locator('#datenschutz').isVisible());
        assert.deepEqual(await page.getByRole('contentinfo').getByRole('link').evaluateAll(links => links.map(link => link.href)),destinations);
        await page.goto(base);
        const picking=page.waitForEvent('filechooser');
        await page.getByRole('button',{name:'Dateien auswählen'}).press('Enter');
        await (await picking).setFiles(fixture);
        await page.waitForFunction(()=>document.querySelector('#summary-count').dataset.count==='5');
        assert.equal(await page.locator('#upload-home').isVisible(),false);
        await page.locator('#open-evidence').click();
        await page.locator('#atlas-evidence tbody button').first().click();
        assert.match(await page.getByRole('link',{name:'Brief in der Edition öffnen'}).getAttribute('href'),/schoenbach/);
        await page.goto(base);
        const contents=await Promise.all(['test-parallel-a.xml','test-parallel-b.xml'].map(async name=>({name,xml:await readFile(resolve('docs/data',name),'utf8')})));
        await page.locator('.drop-area').evaluate((area,files)=>{
            const transfer=new DataTransfer();
            for(const f of files) transfer.items.add(new File([f.xml],f.name,{type:'application/xml'}));
            area.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:transfer}));
        },contents);
        await page.waitForFunction(()=>Number(document.querySelector('#summary-count').dataset.count)>0);
        await page.waitForFunction(()=>document.querySelector('#summary-count').dataset.count==='2');
        await page.goto(base);
        await page.getByRole('link',{name:'CMIF über eine URL laden'}).click();
        await page.locator('#atlas-import-address').waitFor();
        await page.goto(base);
        await page.locator('#cmif').setInputFiles({name:'invalid.xml',mimeType:'application/xml',buffer:Buffer.from('<')});
        await page.waitForFunction(()=>{const s=document.querySelector('#upload-status').textContent;return s && !s.includes('werden gelesen');});
        assert.ok(await page.locator('#choose-files').isVisible());
        await page.close();
        console.log(width,'px: Logo, Tastaturimport, Editionsbeleg, Mehrdatei-Drop, URL-Dialog und Fehleranzeige geprüft.');
    }
} finally {await browser.close();}
