// The addresses of the retired start page (index.html, start.html) lead into the explorer and keep
// the parameters it reads. A classic script, so it runs before the page is drawn.
{
    let params = new URLSearchParams(location.search);
    if (location.pathname.endsWith('/atlas.html')) {
        // The retired Atlas gave its other parameters a meaning of their own. Only a query to
        // correspSearch reads the same in both; explore.js checks the address behind cs=.
        const source = params.get('source');
        params = new URLSearchParams(source?.startsWith('https://correspsearch.net/api/') ? { cs: source } : {});
    }
    // Chosen in the figure of the start page only; every such choice was the bundled archive
    for (const key of ['dataset', 'demo', 'tour', 'classic']) params.delete(key);
    // Without an own source the explorer would show what this tab opened last
    if (!['json', 'files', 'cs'].some(key => params.has(key))) params.set('json', 'data/hsa-letters.json');
    if (!params.has('view')) params.set('view', 'overview');
    location.replace('explore.html?' + params);
}
