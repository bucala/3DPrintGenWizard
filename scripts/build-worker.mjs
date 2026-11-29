// Alternatívne nasadenie: všetky súbory z dist/ zabalí priamo do Worker skriptu (bez nahrávania assetov).
// Použitie: npm run deploy:embedded  (vhodné tam, kde nahrávanie Workers assetov nie je možné).
// Každý súbor má ETag (SHA-256), takže opakované overenie stojí len odpoveď 304 bez dát.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { createHash } from 'node:crypto';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp',
  '.3mf': 'model/3mf', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2',
};
const BINARY = new Set(['.png', '.webp', '.3mf', '.woff2']);
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

const files = walk('dist').filter((f) => TYPES[extname(f)]);
let imports = '';
let entries = '';
files.forEach((f, i) => {
  const path = '/' + relative('dist', f).split('\\').join('/');
  const ext = extname(f);
  const etag = `"${createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 20)}"`;
  if (BINARY.has(ext)) {
    imports += `import f${i} from '../${f}';\n`;
    entries += `  ${JSON.stringify(path)}: [f${i}, ${JSON.stringify(TYPES[ext])}, ${JSON.stringify(etag)}],\n`;
  } else {
    entries += `  ${JSON.stringify(path)}: [${JSON.stringify(readFileSync(f, 'utf8'))}, ${JSON.stringify(TYPES[ext])}, ${JSON.stringify(etag)}],\n`;
  }
});

const worker = `import { handleApi } from '../src/api.js';
import { SECURITY_HEADERS as SECURITY } from '../src/security.js';
${imports}
const FILES = {
${entries}};

// sw.js: kontrola novej verzie max. raz za deň; assety a dáta dlhodobo (aplikáciu aj tak servíruje service worker z cache).
const cacheFor = (p) => p === '/sw.js' ? 'public, max-age=86400'
  : p.startsWith('/assets/') ? 'public, max-age=2592000'
  : p.startsWith('/data/') ? 'public, max-age=604800'
  : 'public, max-age=0, must-revalidate';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return new Response('Bad request', { status: 400, headers: SECURITY }); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { ...SECURITY, Allow: 'GET, HEAD' } });
    if (path.endsWith('/')) path += 'index.html';
    const file = FILES[path] || (!path.includes('.') ? FILES['/index.html'] : null);
    if (!file) return new Response('Not found', { status: 404, headers: SECURITY });
    const headers = { 'Content-Type': file[1], 'Cache-Control': cacheFor(path), ETag: file[2], ...SECURITY };
    const inm = request.headers.get('If-None-Match');
    if (inm && inm.split(',').map((s) => s.trim().replace(/^W\\//, '')).includes(file[2])) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : file[0], { headers });
  },
};
`;
mkdirSync('.worker', { recursive: true });
writeFileSync('.worker/index.js', worker);
console.log(`Embedded ${files.length} files into .worker/index.js`);
