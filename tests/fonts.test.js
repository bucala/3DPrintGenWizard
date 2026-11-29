import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url);
test('every icon used by the app is in the self-hosted font subset', () => {
  const names = new Set(readFileSync(new URL('assets/fonts/icon-names.txt', root), 'utf8').split(','));
  const src = readdirSync(new URL('js/', root)).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL('js/' + f, root), 'utf8')).join('');
  const used = new Set([...src.matchAll(/icon\('([a-z0-9_]+)'/g)].map((m) => m[1]));
  const missing = [...used].filter((n) => !names.has(n));
  assert.deepEqual(missing, [], 'spusti python3 scripts/update_fonts.py');
});
test('no external font requests', () => {
  const html = readFileSync(new URL('index.html', root), 'utf8');
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/);
});
