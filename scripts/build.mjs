// Zostaví statickú aplikáciu do dist/ pre Cloudflare Workers (static assets).
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const p of ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'data']) cpSync(p, `dist/${p}`, { recursive: true });

// Service worker (offline režim): predcache aplikačného jadra, ostatné súbory sa cachujú pri prvom použití.
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const shell = ['./', 'index.html', 'manifest.webmanifest', ...walk('dist/css'), ...walk('dist/js'), ...walk('dist/assets/printers'), ...walk('dist/assets/icons'), 'assets/logo.svg']
  .map((f) => f.replace(/^dist\//, '').split('\\').join('/'));
const hash = createHash('sha256').update(shell.map((f) => (f === './' ? '' : readFileSync('dist/' + f))).join('')).digest('hex').slice(0, 10);
writeFileSync('dist/sw.js', `// Vygenerované scripts/build.mjs – v${pkg.version}
const CACHE = '3dpgw-${pkg.version}-${hash}';
const SHELL = ${JSON.stringify(shell)};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => hit || cache.match('index.html'));
    return hit || net;
  }));
});
`);

writeFileSync('dist/_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
/assets/*
  Cache-Control: public, max-age=604800
/data/*
  Cache-Control: public, max-age=86400
/js/*
  Cache-Control: public, max-age=0, must-revalidate
/css/*
  Cache-Control: public, max-age=0, must-revalidate
`);
console.log(`Built ${pkg.name} v${pkg.version} -> dist/`);
