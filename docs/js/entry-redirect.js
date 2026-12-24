// The addresses of the retired start page (index.html, start.html) lead into the explorer and keep
// the parameters it reads. A classic script, so it runs before the page is drawn.
{
    const params = new URLSearchParams(location.search);
    // Chosen in the figure of the start page only; every such choice was the bundled archive
    for (const key of ['dataset', 'demo', 'tour', 'classic']) params.delete(key);
    // Without an own source the explorer would show what this tab opened last
    if (!['json', 'files', 'cs', 'selection'].some(key => params.has(key))) params.set('json', 'data/hsa-letters.json');
    if (!params.has('view')) params.set('view', 'overview');
    location.replace('explore.html?' + params);
}
