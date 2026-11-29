// Generate the public preview from the same bundled editions and year assignments as Atlas.
// Run against a local server for docs/: node preprocessing/build_atlas_example_profiles.cjs http://127.0.0.1:8000/
'use strict';

const { writeFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

async function build() {
    const base = new URL(process.argv[2] || 'http://127.0.0.1:8000/');
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) || base.protocol !== 'http:') {
        throw new Error('Serve docs/ on a local HTTP address.');
    }
    if (!base.pathname.endsWith('/')) base.pathname += '/';

    const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage();
        const response = await page.goto(new URL('about.html', base).href);
        if (!response?.ok()) throw new Error('The local docs/ server did not return about.html.');
        const profiles = await page.evaluate(async () => {
            const { openAtlasExample } = await import(new URL('js/atlas-data.js', document.baseURI).href);
            const entries = await Promise.all(['hsa', 'triangle', 'schoenbach'].map(async id => {
                const rows = await openAtlasExample(id, new Map());
                const counts = new Map();
                for (const { year } of rows) {
                    if (year !== null) counts.set(year, (counts.get(year) ?? 0) + 1);
                }
                const years = [...counts].sort(([a], [b]) => a - b);
                if (!years.length) throw new Error('No calendar years for ' + id);
                const undated = rows.length - years.reduce((sum, [, count]) => sum + count, 0);
                return [id, { years, undated }];
            }));
            return Object.fromEntries(entries);
        });
        await writeFile(path.join(__dirname, '../docs/data/atlas/example-profiles.json'), JSON.stringify(profiles) + '\n');
    } finally {
        await browser.close();
    }
}

build().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
