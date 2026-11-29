import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mapDbMaterial, dbCompatibility, SETUPS } from '../js/engine.js';
import { GUIDES } from '../js/guides.js';
import { GLOSSARY, GLOSSARY_CATEGORIES } from '../js/glossary.js';
import { STRINGS } from '../js/i18n.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('OpenPrintTag material mapping', () => {
  assert.equal(mapDbMaterial({ type: 'PLA' }), 'PLA');
  assert.equal(mapDbMaterial({ type: 'PLA', tags: ['contains_carbon_fiber'] }), 'PLA_CF');
  assert.equal(mapDbMaterial({ type: 'PETG', name: 'PETG CF Black' }), 'PETG_CF');
  assert.equal(mapDbMaterial({ type: 'PA12' }), 'PA');
  assert.equal(mapDbMaterial({ type: 'TPU', shoreA: 95 }), 'TPU');
  assert.equal(mapDbMaterial({ type: 'TPU', shoreA: 98 }), 'TPU_AMS');
  assert.equal(mapDbMaterial({ type: 'PEEK' }), null);
});

test('database compatibility uses manufacturer temperatures', () => {
  const peek = { type: 'PEEK', name: 'PEEK', tMin: 380, tMax: 420, tags: [] };
  assert.equal(dbCompatibility(peek, SETUPS.h2s).status, 'error');
  const pla = { type: 'PLA', name: 'PLA', tMin: 200, tMax: 220, bMin: 50, bMax: 60, tags: [] };
  assert.equal(dbCompatibility(pla, SETUPS.a1).status, 'ok');
  const cf = { type: 'PET', name: 'PET-CF', tags: ['abrasive'] };
  assert.equal(dbCompatibility(cf, SETUPS['h2s-ams']).status, 'error'); // zakázané v AMS 2 Pro
  assert.notEqual(dbCompatibility(cf, SETUPS.h2s).status, 'error');
});

test('distilled database is well-formed', () => {
  const db = JSON.parse(readFileSync(root + 'data/openprinttag.json', 'utf8'));
  assert.ok(db.brands.length > 100 && db.materials.length > 10000);
  for (const r of db.materials.slice(0, 500)) {
    assert.equal(r.length, db.fields.length);
    assert.ok(db.brands[r[0]]);
  }
});

test('guides: every step has an existing image and both languages', () => {
  for (const g of Object.values(GUIDES)) {
    for (const s of g.steps) {
      assert.ok(existsSync(root + s.img), s.img);
      assert.ok(s.sk.length && s.en.length && s.title.sk && s.title.en);
    }
  }
  for (const s of Object.values(SETUPS)) {
    assert.ok(GUIDES[s.guide], s.key);
    assert.ok(existsSync(root + s.img), s.img);
  }
});

test('glossary entries are complete and unique', () => {
  const seen = new Set();
  for (const g of GLOSSARY) {
    assert.ok(GLOSSARY_CATEGORIES[g.cat], g.sk);
    assert.ok(g.sk && g.en && g.defSk && g.defEn, g.sk);
    assert.ok(!seen.has(g.sk), `duplicate ${g.sk}`);
    seen.add(g.sk);
  }
  assert.ok(GLOSSARY.length >= 60);
});

test('UI strings exist for every setup', () => {
  for (const k of Object.keys(SETUPS)) {
    const id = k.replace(/-/g, '_');
    assert.ok(STRINGS.sk['setup_' + id] && STRINGS.en['setupDesc_' + id], k);
  }
});
