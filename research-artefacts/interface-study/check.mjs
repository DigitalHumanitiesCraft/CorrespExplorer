import {createRequire} from 'node:module';
import {resolve, join} from 'node:path';
import {mkdir, readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [library, executablePath, output, origin='http://127.0.0.1:48627'] = process.argv.slice(2);
const {chromium}=createRequire(import.meta.url)(resolve(library));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath,headless:true});
const fixture=resolve('docs/data/schoenbach.xml');
const catalogue=JSON.parse(await readFile(resolve('docs/data/atlas/catalog.json'),'utf8'));
const longest=catalogue.entries.reduce((a,b)=>a.title.length>b.title.length?a:b).title;
async function trial(mode,width,height){
    const ctx=await browser.newContext({viewport:{width,height},hasTouch:width===360});
    const page=await ctx.newPage();
    page.setDefaultTimeout(12000);
    const base=origin+'/'+mode+'/';
    async function shot(state){
        const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(excess<=1,mode+' '+width+' overflow '+excess);
        await page.screenshot({path:join(output,mode+'-'+width+'-'+state+'.png')});
    }
    try{
        await page.goto(base);
        await page.locator('#holdings section').nth(2).waitFor();
        await page.waitForFunction(()=>!document.querySelector('[aria-busy="true"]'));
        const holding=page.locator('#holdings section').first();
        await shot('start');
        const catalogue=page.locator('#start-catalogue-query');
        await catalogue.fill('Schönbach');
        await page.getByRole('option').first().waitFor();
        await shot('suchmenue');
        await catalogue.fill('zzzzzzzzzz');
        await page.getByText('Keine Bestände gefunden.',{exact:true}).waitFor();
        await catalogue.fill('');
        await catalogue.press('Escape');
        if(mode==='zeit'){
            await holding.locator('.year-track a[title^="1913 "]').click();
        } else if(mode==='paare'){
            await holding.locator('li a').first().click();
            await page.locator('#atlas-exchanges').waitFor();
            if(await page.locator('#view-time').isVisible()) await page.locator('#view-time').click();
            else await page.locator('#atlas-view-select').selectOption('time');
        } else {
            await holding.locator('summary').click();
            await holding.locator('.record-button').first().click();
            await page.locator('#record[open] article a').first().waitFor();
            await page.keyboard.press('Escape');
            await holding.getByText('Auswahl in der Jahresgrafik eingrenzen').click();
        }
        await page.locator('#atlas-time').waitFor();
        if(mode!=='zeit') {
            const plot=page.locator('.atlas-time__figure');
            await plot.press('End');
            for(let year=1927;year>1913;year--) await plot.press('ArrowLeft');
            await plot.press('Enter');
        }
        await page.waitForFunction(()=>document.querySelector('#summary-count')?.dataset.count==='333');
        await shot('atlas');
        const filters=page.locator('#sidebar');
        if (!await filters.isVisible()) await page.locator('#toggle').click();
        await shot('filter');
        if(width===360 && await filters.isVisible()) await page.locator('#collapse').click();
        await page.locator('#open-evidence').click();
        const evidenceSearch=page.locator('#atlas-evidence input[type="search"]');
        await evidenceSearch.fill('zzzzzzz');
        assert.equal(await page.locator('#atlas-evidence tbody tr').count(),0);
        await evidenceSearch.fill('');
        await page.locator('#atlas-evidence tbody button').first().press('Enter');
        const evidence=page.getByRole('link',{name:'Brief in der Edition öffnen'});
        assert.match(await evidence.getAttribute('href'),/gams\.uni-graz\.at/);
        await shot('brief');
        await page.keyboard.press('Escape');
        await page.goto(base+'atlas.html?dataset=hsa&view=time');
        await page.locator('#coverage').click();
        const unknown=page.locator('#atlas-undated');
        await unknown.waitFor();
        assert.match(await unknown.innerText(),/304/);
        await unknown.press('Enter');
        await page.locator('#atlas-evidence tbody button').first().waitFor();
        await page.goto(base);
        const search=page.locator('#start-catalogue-query');
        await search.fill(longest);
        await page.getByRole('option').filter({hasText:longest}).waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await search.fill('Schönbach');
        await page.getByRole('option').first().waitFor();
        await search.press('ArrowDown');await search.press('Enter');
        await page.locator('#atlas-import-catalog').waitFor();
        await page.goto(base);
        if(width===360) await page.locator('.import').tap(); else await page.locator('.import').click();
        await page.locator('#atlas-import-files-input').setInputFiles(fixture);
        await page.getByRole('button',{name:'Dateien laden'}).click();
        await page.waitForFunction(()=>document.querySelector('#summary-count')?.dataset.count==='5');
        await page.goto(base+'atlas.html?dataset=schoenbach&view=time&from=1900&to=1900');
        await page.waitForFunction(()=>document.querySelector('#summary-count')?.dataset.count==='0');
        await page.goto(base+'atlas.html?dataset=schoenbach-comparison&collectionYear=1900');
        const hsa=page.locator('#atlas-contexts .atlas-contexts__edition').first();
        await hsa.getByRole('button',{name:/4 Nachweise für 1900/}).waitFor();
        await hsa.getByRole('button',{name:'Datierung prüfen'}).press('Enter');
        await page.getByRole('radio',{name:'25.2.1919'}).press('ArrowRight');
        await hsa.getByRole('button',{name:/5 Nachweise für 1900/}).press('Enter');
        await page.getByRole('row',{name:/25\.2\.1900/}).getByRole('button').press('Enter');
        assert.match(await evidence.getAttribute('href'),/8307$/);
        await page.locator('#atlas-evidence').getByRole('button',{name:'Schließen',exact:true}).click();
        await page.locator('#export-menu summary').click();
        const download=page.waitForEvent('download');
        await page.locator('#json').click();
        const file=await (await download).path();
        const data=JSON.parse(await readFile(file,'utf8'));
        assert.match(await page.locator('#export-menu summary').textContent(),/27 Nachweise exportieren/);
        assert.equal(data.letters.length,27);
        const decision=data.letters.find(row=>row.url?.endsWith('8307')).atlas.dateDecision;
        assert.equal(decision.appliedDate,'1900-02-25');
        assert.equal(new Set(decision.readings.map(r=>r.source)).size,2);
        console.log(mode,width,'Import, Suche, Editionsbeleg, Datierungswechsel und Export bestanden');
    } finally {await ctx.close();}
}
try {
    for(const mode of ['zeit','paare','belege']) for(const [w,h] of [[360,740],[950,800],[1920,1080]]) await trial(mode,w,h);
} finally {await browser.close();}
