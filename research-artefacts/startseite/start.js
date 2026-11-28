// The mockups share the importer and deep links used for reviewing real collections.
(() => {
    const status = document.querySelector('[data-status]');
    const report = message => { if (status) status.textContent = message; };
    const explorer = '/explore.html';
    const comparison = explorer + '?json=data/hsa-letters.json&view=comparison&compareA=34446283&compareB=18030027&compareYear=1913';
    const demos = {
        hsa: { href: comparison },
        schoenbach: { source: '/data/schoenbach.xml', view: 'letters' },
        bullinger: { source: '/bullinger-12720.xml', view: 'letters' }
    };
    let active = false;
    async function openDataset(source, view, type) {
        if (active) return;
        active = true;
        report('Briefverzeichnis wird gelesen …');
        try {
            const { parseCMIF, addTableCoordinates } = await import('/js/cmif-parser.js');
            const data = await addTableCoordinates(await parseCMIF(source));
            if (!data.letters?.length) throw new Error('Keine Briefnachweise gefunden.');
            data.sourceInfo = { type, source: typeof source === 'string' ? source : source.name };
            data.loadedAt = new Date().toISOString();
            try { sessionStorage.setItem('cmif-data', JSON.stringify(data)); }
            catch { throw new Error('Für diese Datei reicht der lokale Tab-Speicher nicht aus.'); }
            location.assign(explorer + '?view=' + view);
        } catch (error) {
            report(error.message || 'Datei konnte nicht geöffnet werden.');
        } finally { active = false; }
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xml,.cmif,application/xml,text/xml';
    input.hidden = true;
    document.body.append(input);
    input.addEventListener('change', () => {
        if (input.files[0]) openDataset(input.files[0], 'overview', 'file');
        input.value = '';
    });
    document.querySelectorAll('[data-open]').forEach(button =>
        button.addEventListener('click', () => input.click()));
    document.querySelectorAll('form[data-url]').forEach(form =>
        form.addEventListener('submit', event => {
            event.preventDefault();
            const address = form.querySelector('input[type=url]').value.trim();
            if (!/^https?:\/\//i.test(address)) { report('Bitte eine HTTP- oder HTTPS-Adresse eingeben.'); return; }
            openDataset(address, 'overview', 'url');
        }));
    function openDemo(key) {
        if (!Object.hasOwn(demos, key)) return;
        const demo = demos[key];
        if (demo.href) location.assign(demo.href);
        else openDataset(demo.source, demo.view, 'url');
    }
    document.querySelectorAll('a[href^="?demo="]').forEach(link =>
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openDemo(new URL(link.href).searchParams.get('demo'));
        }));
    const initial = new URLSearchParams(location.search).get('demo');
    if (initial) openDemo(initial);
})();
