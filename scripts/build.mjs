// Zostaví statickú aplikáciu do dist/ pre Cloudflare Workers.
// Optimalizácia prevádzky: service worker pri prvom otvorení stiahne celú aplikáciu (precache) a potom ju servíruje
// výhradne z cache. Pri novej verzii stiahne len zmenené súbory (porovnanie SHA-256), nezmenené prekopíruje z predošlej cache.
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const p of ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'data']) cpSync(p, `dist/${p}`, { recursive: true });

// Jeden minifikovaný JavaScript (namiesto ~20 modulov) a minifikované CSS → menej požiadaviek aj bajtov.
const esbuild = await import('esbuild');
rmSync('dist/js', { recursive: true, force: true });
await esbuild.build({ entryPoints: ['js/app.js'], bundle: true, format: 'esm', minify: true, target: 'es2022', outfile: 'dist/js/app.js', legalComments: 'none' });
rmSync('dist/css', { recursive: true, force: true });
await esbuild.build({ entryPoints: ['css/index.css'], bundle: true, minify: true, outfile: 'dist/css/index.css', loader: { '.css': 'css' } });

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const rel = (f) => f.replace(/^dist[\\/]/, '').split('\\').join('/');
const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);

// Celá aplikácia: kód, štýly, písma, obrázky, návody, .3mf projekty aj databáza filamentov.
const files = walk('dist').map(rel).filter((f) => !f.startsWith('_') && f !== 'sw.js').sort();
const manifest = Object.fromEntries(files.map((f) => [f, sha(readFileSync('dist/' + f))]));
const bytes = files.reduce((a, f) => a + statSync('dist/' + f).size, 0);
const version = sha(JSON.stringify(manifest)).slice(0, 10);
writeFileSync('dist/asset-manifest.json', JSON.stringify({ version, files: manifest }));

writeFileSync('dist/sw.js', `// Vygenerované scripts/build.mjs – v${pkg.version} (${files.length} súborov, ${Math.round(bytes / 1024)} kB)
const VERSION = '${version}';
const CACHE = '3dpgw-' + VERSION;
const FILES = ${JSON.stringify(manifest)};

// Inštalácia: nezmenené súbory (rovnaký hash) sa prekopírujú z predošlej verzie, sťahujú sa len nové alebo zmenené.
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const old = (await caches.keys()).filter((k) => k.startsWith('3dpgw-') && k !== CACHE);
    const oldHashes = {};
    for (const k of old) {
      const c = await caches.open(k);
      const m = await c.match('__manifest__');
      if (m) for (const [f, h] of Object.entries((await m.json()).files || {})) oldHashes[f] = { h, k };
    }
    const todo = [];
    for (const [f, h] of Object.entries(FILES)) {
      const prev = oldHashes[f];
      if (prev && prev.h === h) {
        const res = await (await caches.open(prev.k)).match(f);
        if (res) { await cache.put(f, res); continue; }
      }
      todo.push(f);
    }
    // Sťahovanie po 6 súboroch naraz; obchádza HTTP cache, aby sa nepoužila stará verzia.
    for (let i = 0; i < todo.length; i += 6) {
      await Promise.all(todo.slice(i, i + 6).map(async (f) => {
        const res = await fetch(f, { cache: 'no-cache' });
        if (!res.ok) throw new Error('precache ' + f + ' ' + res.status);
        await cache.put(f, res);
      }));
    }
    await cache.put('__manifest__', new Response(JSON.stringify({ version: VERSION, files: FILES }), { headers: { 'Content-Type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('3dpgw-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Cache-first bez opätovného overovania na serveri: po prvom načítaní nejde na Cloudflare žiadna požiadavka na súbory.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  let path = url.pathname.replace(/^\\//, '');
  if (req.mode === 'navigate' || path === '') path = 'index.html';
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(path) || await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch { return (await cache.match('index.html')) || Response.error(); }
  })());
});
`);

// Hlavičky pre nasadenie so statickými assetmi (Workers static assets).
const { SECURITY_HEADERS } = await import('../src/security.js');
writeFileSync('dist/_headers', `/*
${Object.entries(SECURITY_HEADERS).map(([k, v]) => `  ${k}: ${v}`).join('\n')}
/sw.js
  Cache-Control: public, max-age=86400
/assets/*
  Cache-Control: public, max-age=2592000
/data/*
  Cache-Control: public, max-age=604800
/js/*
  Cache-Control: public, max-age=0, must-revalidate
/css/*
  Cache-Control: public, max-age=0, must-revalidate
`);
console.log(`Built ${pkg.name} v${pkg.version} -> dist/ (${files.length} files, ${Math.round(bytes / 1024)} kB, sw ${version})`);
