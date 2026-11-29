// Zostaví statickú aplikáciu do dist/ pre Cloudflare Workers (static assets).
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const p of ['index.html', 'css', 'js', 'assets', 'data']) cpSync(p, `dist/${p}`, { recursive: true });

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
