import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profilesFor, recommend, norm } from '../js/filament-profiles.js';
import { PRINTER_TIPS, PROCESS_PROFILES, COMMUNITY_SOURCES, COMMUNITY_LINKS, buildProcessPreset } from '../js/community.js';
import { dryingFor } from '../js/drying.js';

const data = JSON.parse(readFileSync(new URL('../data/filament-profiles.json', import.meta.url)));

test('normalization drops trademark signs before Unicode decomposition', () => {
  assert.equal(norm('PolyLite™ ABS Black'), 'polylite abs black');
  assert.equal(norm('Fiberon™ PA6-CF20'), 'fiberon pa6 cf20');
});

test('official Bambu Studio preset per printer for a Bambu Lab product', () => {
  const m = { brandSlug: 'bambulab', name: 'PETG Basic Black', type: 'PETG', kbId: 'PETG', tMin: 230, tMax: 260 };
  const src = profilesFor(m, data);
  assert.equal(src.official.n, 'Bambu PETG Basic');
  const h2s = recommend(m, src, 'H2S', dryingFor('PETG'));
  const a1 = recommend(m, src, 'A1', dryingFor('PETG'));
  assert.deepEqual(h2s.nozzle, { value: [230, 260], kind: 'maker', from: 'OpenPrintTag' }); // výrobca má prednosť
  assert.equal(h2s.temp.kind, 'official');
  assert.equal(h2s.mvs.value, 18);
  assert.equal(a1.mvs.value, 13); // rozdielne oficiálne hodnoty pre A1
  assert.equal(h2s.dry.kind, 'bambuType');
  assert.ok(h2s.dry.value.amsHt && h2s.dry.value.ams2pro);
});

test('third-party presets in Bambu Studio match product lines (Polymaker PolyLite)', () => {
  const src = profilesFor({ brandSlug: 'polymaker', name: 'PolyLite™ ABS Black', type: 'ABS' }, data);
  assert.equal(src.official?.n, 'PolyLite ABS');
});

test('without manufacturer or official data the values are marked as community or generic', () => {
  const orcaProf = data.profiles.find((p) => p.s === 'orca' && p.all?.t);
  const m = { brandSlug: orcaProf.k.b, name: orcaProf.k.p + ' test color', type: orcaProf.ty, kbId: null };
  const r = recommend(m, profilesFor(m, data), 'H2S', null);
  assert.equal(r.nozzle.kind, 'community');
  assert.equal(r.nozzle.from, 'OrcaSlicer');
  const g = { brandSlug: 'no-such-brand', name: 'Mystery PLA', type: 'PLA', kbId: 'PLA' };
  const rg = recommend(g, profilesFor(g, data), 'A1', dryingFor('PLA'));
  assert.equal(rg.nozzle.kind, 'generic');
  assert.match(rg.nozzle.from, /^Generic PLA/);
});

test('manufacturer drying data has priority over the Bambu Lab table', () => {
  const m = { brandSlug: 'x', name: 'y', type: 'PA', kbId: 'PA', dryT: 80, dryH: 8 };
  const r = recommend(m, profilesFor(m, data), 'H2S', dryingFor('PA'));
  assert.deepEqual(r.dry, { value: { t: 80, h: 8 }, kind: 'maker', from: 'OpenPrintTag' });
});

test('community tips and profiles cite existing https sources', () => {
  for (const x of [...PRINTER_TIPS, ...PROCESS_PROFILES]) {
    assert.ok(x.sources.length, x.id);
    for (const s of x.sources) assert.match(COMMUNITY_SOURCES[s]?.url || '', /^https:\/\//, s);
  }
  for (const ids of Object.values(COMMUNITY_LINKS)) for (const s of ids) assert.ok(COMMUNITY_SOURCES[s], s);
  for (const p of ['H2S', 'A1']) assert.ok(PRINTER_TIPS.some((x) => x.printers.includes(p)) && PROCESS_PROFILES.some((x) => x.printers.includes(p)));
});

test('process presets inherit the official profile and use per-extruder arrays', () => {
  const tall = PROCESS_PROFILES.find((x) => x.id === 'tall');
  const a1 = buildProcessPreset(tall, 'A1', 'en', 'x');
  assert.equal(a1.inherits, '0.20mm Standard @BBL A1');
  assert.deepEqual(a1.default_acceleration, ['3000']);
  assert.deepEqual(a1.compatible_printers, ['Bambu Lab A1 0.4 nozzle']);
  const strength = buildProcessPreset(PROCESS_PROFILES.find((x) => x.id === 'strength'), 'H2S', 'sk', 'x');
  assert.equal(strength.inherits, '0.20mm Standard @BBL H2S');
  assert.equal(strength.wall_loops, '4');
  assert.equal(strength.type, 'process');
  assert.match(strength.name, /@H2S \(3DPGW\)$/);
});
