// Alternatívne nasadenie: všetky súbory z dist/ zabalí priamo do Worker skriptu (bez nahrávania assetov).
// Použitie: npm run deploy:embedded  (vhodné tam, kde nahrávanie Workers assetov nie je možné).
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.3mf': 'model/3mf', '.webmanifest': 'application/manifest+json',
};
const BINARY = new Set(['.png', '.webp', '.3mf']);
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

const files = walk('dist').filter((f) => TYPES[extname(f)]);
let imports = '';
let entries = '';
files.forEach((f, i) => {
  const path = '/' + relative('dist', f).split('\\').join('/');
  const ext = extname(f);
  if (BINARY.has(ext)) {
    imports += `import f${i} from '../${f}';\n`;
    entries += `  ${JSON.stringify(path)}: [f${i}, ${JSON.stringify(TYPES[ext])}],\n`;
  } else {
    entries += `  ${JSON.stringify(path)}: [${JSON.stringify(readFileSync(f, 'utf8'))}, ${JSON.stringify(TYPES[ext])}],\n`;
  }
});

const worker = `import { handleApi } from '../src/api.js';
${imports}
const FILES = {
${entries}};

const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' };
const cacheFor = (p) => p === '/sw.js' ? 'no-cache' : p.startsWith('/assets/') ? 'public, max-age=604800' : p.startsWith('/data/') ? 'public, max-age=86400' : 'public, max-age=0, must-revalidate';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith('/api/')) return handleApi(request, env);
    let path = decodeURIComponent(new URL(request.url).pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = FILES[path] || (!path.includes('.') ? FILES['/index.html'] : null);
    if (!file) return new Response('Not found', { status: 404, headers: SECURITY });
    return new Response(request.method === 'HEAD' ? null : file[0], {
      headers: { 'Content-Type': file[1], 'Cache-Control': cacheFor(path), ...SECURITY },
    });
  },
};
`;
mkdirSync('.worker', { recursive: true });
writeFileSync('.worker/index.js', worker);
console.log(`Embedded ${files.length} files into .worker/index.js`);
