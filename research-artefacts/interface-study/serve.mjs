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
            const name = file === 'index.html' ? 'atlas.html' : file;
            data = await readFile(resolve(docs, name), 'utf8');
            if (name === 'atlas.html') {
                const entry = await readFile(resolve(study, 'upload-home.html'), 'utf8');
                data = data.replace(/<main class="upload-home"[\s\S]*?<\/main>/, entry)
                    .replace('</head>', '<link rel="stylesheet" href="upload-home.css"></head>');
            }
        } else if (mode === 'start' && file === 'project-logo.png') {
            data = await readFile(resolve(docs, '../source-material/legacy-logo/logo-no-background.png'));
        } else if (file === 'index.html') data = shell.replace('<!-- header -->', header);
        else if (['study.css','study.js','atlas-study.js','upload-home.css','upload-home.js'].includes(file)) data = await readFile(resolve(study, file));
        else {
            const path = await realpath(resolve(docs, file));
            if (!path.startsWith(docs + sep)) {response.writeHead(404).end(); return;}
            data = await readFile(path);

        }
        response.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(data);
    } catch {response.writeHead(404).end();}
});
server.listen(Number(process.argv[2] || 48627), '127.0.0.1');
