import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const study = dirname(fileURLToPath(import.meta.url));
const docs = resolve(study, '../../docs');
const modes = new Set(['start', 'zeit', 'paare', 'belege']);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.xml':'application/xml','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'};
const shell = await readFile(resolve(study, 'home.html'), 'utf8');
const header = await readFile(resolve(study, 'header.html'), 'utf8');
const server = http.createServer(async (request, response) => {
    try {
        const url = new URL(request.url, 'http://localhost');
        const [, mode, ...parts] = decodeURIComponent(url.pathname).split('/');
        if (!modes.has(mode)) {response.writeHead(404).end(); return;}
        const file = parts.join('/') || 'index.html';
        if (!parts.length) {response.writeHead(302,{Location:'/'+mode+'/'}).end(); return;}
        let data;
        if (mode === 'start' && ['index.html','atlas.html','about.html'].includes(file)) {
            const isHome = file === 'index.html';
            const isAbout = file === 'about.html';
            const template = await readFile(resolve(docs, isAbout ? file : 'atlas.html'), 'utf8');
            const entry = isHome ? await readFile(resolve(study, 'upload-home.html'), 'utf8') : '';
            const footer = await readFile(resolve(study, 'project-footer.html'), 'utf8');
            const includes = '<link rel="stylesheet" href="css/start-catalogue.css"><link rel="stylesheet" href="study.css"><link rel="stylesheet" href="upload-home.css"><script type="module" src="js/start-catalog.js"></script>';
            const module = isAbout ? '' : '<script type="module" src="atlas-study.js"></script>';
            data = template.replace('</head>', includes + module + (isHome ? '<script type="module" src="upload-home.js"></script>' : '') + '</head>')
                .replace(/<body[^>]*>/, '<body class="project-site' + (isHome ? ' upload-entry' : isAbout ? ' workbench-site' : '') + '">' + header + entry)
                .replace('</body>', footer + '</body>');
            if (isAbout) {
                data = data.replace(/<header class="workbench-head public-head">[\s\S]*?<\/header>/, '')
                    .replace(/<footer class="workbench-foot public-foot">[\s\S]*?<\/footer>/, '');
            } else {
                data = data.replace('<header class="workbench-head atlas-head public-head">','<header class="workbench-head atlas-head public-head" role="group" aria-label="Atlas">')
                    .replace('<a href="index.html" class="workbench-brand public-brand">CorrespExplorer</a>','')
                    .replace(/<footer class="map-foot([^"]*)"[^>]*>([\s\S]*?)<\/footer>/, '<div class="map-foot$1">$2</div>')
                    .replace(/<div data-project-links>[\s\S]*?<\/div>/,'');
            }
        } else if (mode === 'start' && file === 'project-logo.png') {
            data = await readFile(resolve(docs, '../source-material/legacy-logo/logo-no-background.png'));
        } else if (file === 'index.html') data = shell.replace('<!-- header -->', header);
        else if (['study.css','study.js','atlas-study.js','upload-home.css','upload-home.js'].includes(file)) data = await readFile(resolve(study, file));
        else {
            const path = await realpath(resolve(docs, file));
            if (!path.startsWith(docs + sep)) {response.writeHead(404).end(); return;}
            data = await readFile(path);
            if (file === 'atlas.html') data = data.toString().replace('</head>','<link rel="stylesheet" href="css/start-catalogue.css"><link rel="stylesheet" href="study.css"><script type="module" src="js/start-catalog.js"></script><script type="module" src="atlas-study.js"></script></head>').replace('<header class="workbench-head atlas-head public-head">',header+'<header class="workbench-head atlas-head public-head">').replace('<a href="index.html" class="workbench-brand public-brand">CorrespExplorer</a>', '');
        }
        response.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(data);
    } catch {response.writeHead(404).end();}
});
server.listen(Number(process.argv[2] || 48627), '127.0.0.1');
