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
        await page.goto(base);
        const logo=page.getByRole('img',{name:'CorrespExplorer'});
        await logo.waitFor();
        assert.ok(await logo.evaluate(img=>img.complete && img.naturalWidth>0));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await page.screenshot({path:join(output,'start-'+width+'.png'),fullPage:true});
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
