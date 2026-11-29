import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mapDbMaterial, dbCompatibility, getSetup, calibrationPlan, buildStudioPreset, reviewCalibration, cubeStl, validateSetup } from '../js/engine.js';
import { DEVICE_SPECS } from '../js/devices.js';
import { MAINTENANCE_DEVICES, MAINT_INTERVALS } from '../js/maintenance.js';
import { STUDIO_PROFILES } from '../js/studio-profiles.js';
import { PRINTERS } from '../js/kb.js';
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
  assert.equal(dbCompatibility(peek, getSetup('H2S')).status, 'error');
  const pla = { type: 'PLA', name: 'PLA', tMin: 200, tMax: 220, bMin: 50, bMax: 60, tags: [] };
  assert.equal(dbCompatibility(pla, getSetup('A1')).status, 'ok');
  const cf = { type: 'PET', name: 'PET-CF', tags: ['abrasive'] };
  assert.equal(dbCompatibility(cf, getSetup('H2S', true)).status, 'error'); // zakázané v AMS 2 Pro
  assert.notEqual(dbCompatibility(cf, getSetup('H2S')).status, 'error');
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
  for (const [pid, ams] of [['H2S', false], ['H2S', true], ['A1', false]]) {
    const s = getSetup(pid, ams);
    assert.ok(GUIDES[s.guide], s.key);
    assert.ok(existsSync(root + s.img) && existsSync(root + s.printerImg), s.img);
  }
  assert.equal(getSetup('A1', true).accessoryName, 'AMS lite');
  assert.equal(getSetup('H2S', true).accessoryName, 'AMS 2 Pro');
  assert.equal(getSetup('H2S', false).guide, 'h2s');
  assert.equal(getSetup('H2S', true).guide, 'h2s-ams');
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

test('UI strings exist for every printer and nothing mentions the laser', () => {
  for (const k of Object.keys(PRINTERS)) assert.ok(STRINGS.sk['printerDesc_' + k] && STRINGS.en['printerDesc_' + k], k);
  const all = JSON.stringify(STRINGS) + JSON.stringify(GUIDES) + JSON.stringify(GLOSSARY);
  assert.doesNotMatch(all, /laser/i);
});

test('device specs and maintenance cover H2S, A1 and AMS 2 Pro', () => {
  for (const k of ['H2S', 'A1', 'AMS_2_PRO', 'AMS_LITE', 'AMS_HT']) {
    assert.ok(DEVICE_SPECS[k].length >= 3, k);
    for (const g of DEVICE_SPECS[k]) for (const [label] of g.rows) assert.ok(label.sk && label.en);
    const m = MAINTENANCE_DEVICES[k];
    assert.match(m.wiki, /^https:\/\/wiki\.bambulab\.com\/en\//);
    assert.ok(existsSync(root + m.img));
    for (const x of m.tasks) assert.ok(MAINT_INTERVALS[x.interval] && x.what.sk && x.how.en, k);
  }
});

test('calibration plan respects printer limits', () => {
  const a1 = calibrationPlan('A1', 'PC');
  assert.ok(a1.temperature.start <= 300 && a1.mvs.end <= 28);
  const h = calibrationPlan('H2S', 'PLA');
  assert.deepEqual([h.pa.start, h.pa.end], [0.01, 0.06]);
  assert.equal(h.profile.inherits, 'Generic PLA @BBL H2S');
  assert.ok(reviewCalibration('A1', 'PLA', { mvs: 35 }).some((i) => i.code === 'mvsOverPrinter'));
});

test('Bambu Studio preset matches the import format', () => {
  const p = buildStudioPreset({ printerId: 'H2S', materialId: 'PETG', name: 'Prusament PETG', vendor: 'Prusament', results: { temp: 245, flow: 0.962, pa: 0.04, mvs: 16.5, retraction: 0.6 }, bedTemp: 75 });
  assert.equal(p.name, 'Prusament PETG @BBL H2S');
  assert.equal(p.from, 'User');
  assert.equal(p.inherits, STUDIO_PROFILES.PETG.H2S['0.4'].inherits);
  assert.deepEqual(p.filament_settings_id, [p.name]);
  assert.match(p.version, /^\d+\.\d+\.\d+\.\d+$/);
  assert.equal(p.filament_flow_ratio.length, STUDIO_PROFILES.PETG.H2S['0.4'].filament_flow_ratio.length);
  assert.deepEqual(p.nozzle_temperature, Array(p.nozzle_temperature.length).fill('245'));
  assert.match(p.filament_notes, /K\) = 0\.04/);
  const a1 = buildStudioPreset({ printerId: 'A1', materialId: 'PLA', results: { flow: 0.98 } });
  assert.deepEqual(a1.filament_flow_ratio, ['0.98']);
  assert.equal(buildStudioPreset({ printerId: 'A1', materialId: 'PPS' }), null);
});

test('flow cube STL is a valid binary STL', () => {
  const b = cubeStl(20);
  const dv = new DataView(b);
  assert.equal(dv.getUint32(80, true), 12);
  assert.equal(b.byteLength, 84 + 12 * 50);
});

test('validation uses a calibrated max volumetric speed', () => {
  const base = { printerId: 'H2S', materialId: 'PLA', layerHeightMm: 0.2, lineWidthMm: 0.42, speedMmS: 200 };
  const c = validateSetup({ ...base, calibration: { mvs: 15 } }).map((i) => i.code);
  assert.ok(c.includes('flowOverCalibrated') && !c.includes('notCalibrated'));
});

test('per-nozzle presets inherit the matching Bambu Studio profile', () => {
  const p02 = buildStudioPreset({ printerId: 'H2S', materialId: 'PLA', nozzle: 0.2, name: 'X', results: { flow: 0.95 } });
  assert.equal(p02.inherits, 'Generic PLA @BBL H2S 0.2 nozzle');
  assert.equal(p02.name, 'X @BBL H2S 0.2 nozzle');
  const p06 = buildStudioPreset({ printerId: 'A1', materialId: 'ABS', nozzle: 0.6, name: 'Y' });
  assert.equal(p06.inherits, 'Generic ABS @BBL A1');
  assert.equal(buildStudioPreset({ printerId: 'H2S', materialId: 'PPA_CF', nozzle: 0.2 }), null);
  const plan = calibrationPlan('H2S', 'PLA', 0.2);
  assert.equal(plan.flowRate.lineWidth, 0.2);
  assert.ok(plan.mvs.end < calibrationPlan('H2S', 'PLA', 0.4).mvs.end);
});

test('calibration 3MF projects exist for every printer and nozzle', () => {
  for (const pid of ['H2S', 'A1']) for (const nz of ['0.2', '0.4', '0.6', '0.8']) {
    const f = root + `assets/calibration/flow-cube-${pid}-${nz}.3mf`;
    assert.ok(existsSync(f), f);
    assert.equal(readFileSync(f).subarray(0, 2).toString(), 'PK');
  }
});
