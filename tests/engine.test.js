import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSetup, dbCompatibility, validateSetup, preflightChecklist, flowRateExact, flowRateVisual, maxVolumetricSpeed, volumetricFlow, maxSpeedForFlow, checkCalibrationResult } from '../js/engine.js';
import { STRINGS, setLang, issueText } from '../js/i18n.js';

const codes = (issues) => issues.map((i) => i.code);

test('volumetric flow and max speed', () => {
  assert.equal(volumetricFlow(0.2, 0.42, 200), 16.8);
  assert.equal(maxSpeedForFlow(28, 0.2, 0.42), 333);
});

test('flow rate – exact method (VYTISKNUTO worksheet formula)', () => {
  const r = flowRateExact([0.42, 0.44, 0.43, 0.43], 0.98, 0.4);
  assert.equal(r.averageWidth, 0.43);
  assert.equal(r.newFlow, 0.9116);
  assert.equal(flowRateExact([], 0.98), null);
});

test('flow rate – visual method', () => {
  assert.equal(flowRateVisual(0.98, 1.05), 1.029);
});

test('max volumetric speed with 0.9 / 0.8 margins', () => {
  assert.deepEqual(maxVolumetricSpeed(30, 5, 0.5), { max: 20, standard: 18, safe: 16 });
});

test('calibration result range check', () => {
  assert.equal(checkCalibrationResult('PLA', 'pa', 0.02), 'ok');
  assert.equal(checkCalibrationResult('PLA', 'pa', 0.05), 'high');
  assert.equal(checkCalibrationResult('PAHT_CF', 'mvs', 4), 'low'); // alias na PA
  assert.equal(checkCalibrationResult('PVA', 'pa', 0.03), 'unknown');
});

test('AMS 2 Pro: soft TPU and PET-CF are forbidden', () => {
  for (const materialId of ['TPU', 'PET_CF', 'TPE']) {
    const issues = validateSetup({ printerId: 'H2S', materialId, useAms: true });
    assert.ok(issues.some((i) => i.code === 'amsForbidden' && i.level === 'error'), materialId);
  }
  assert.ok(!codes(validateSetup({ printerId: 'H2S', materialId: 'PLA', useAms: true })).includes('amsForbidden'));
});

test('AMS 2 Pro: partial drying and damp PVA', () => {
  assert.ok(codes(validateSetup({ printerId: 'H2S', materialId: 'ABS', useAms: true })).includes('amsPartialDry'));
  assert.ok(codes(validateSetup({ printerId: 'H2S', materialId: 'PVA', useAms: true })).includes('amsDryFirst'));
});

test('AMS 2 Pro spool size limits', () => {
  const c = codes(validateSetup({ printerId: 'H2S', materialId: 'PLA', useAms: true, spoolWidthMm: 75, spoolDiameterMm: 200 }));
  assert.ok(c.includes('spoolWidth'));
  assert.ok(!c.includes('spoolDiameter'));
});

test('A1: AMS 2 Pro not supported, high-temp and abrasive warnings', () => {
  assert.ok(!codes(validateSetup({ printerId: 'A1', materialId: 'PLA', useAms: true })).includes('amsNotSupported'));
  assert.ok(codes(validateSetup({ printerId: 'A1', materialId: 'TPU', useAms: true })).includes('amsLiteForbidden'));
  assert.ok(codes(validateSetup({ printerId: 'A1', materialId: 'PETG_CF', useAms: true })).includes('amsLiteNotRecommended'));
  assert.ok(!codes(validateSetup({ printerId: 'A1', materialId: 'PLA_CF', useAms: true })).includes('amsLiteNotRecommended'));
  assert.ok(codes(validateSetup({ printerId: 'A1', materialId: 'PLA', useAms: true, spoolDiameterMm: 60 })).includes('spoolInnerDiameter'));
  assert.ok(codes(validateSetup({ printerId: 'A1', materialId: 'ABS' })).includes('a1NotRecommended'));
  assert.ok(codes(validateSetup({ printerId: 'A1', materialId: 'PLA_CF' })).includes('abrasiveStainless'));
  const pps = validateSetup({ printerId: 'A1', materialId: 'PPS' });
  assert.ok(codes(pps).includes('materialTooHot'));
});

test('hardware limits: temps, speed, flow, nozzle, build volume', () => {
  const c = codes(validateSetup({ printerId: 'A1', materialId: 'PLA', nozzleTempC: 310, bedTempC: 110, speedMmS: 600, nozzleDiameterMm: 1.0, modelSizeMm: [300, 100, 100] }));
  for (const k of ['nozzleTempOver', 'bedTempOver', 'speedOver', 'nozzleUnsupported', 'modelTooBig']) assert.ok(c.includes(k), k);
  const flow = codes(validateSetup({ printerId: 'A1', materialId: 'PLA', layerHeightMm: 0.28, lineWidthMm: 0.45, speedMmS: 300 }));
  assert.ok(flow.includes('flowOverPrinter'));
  assert.deepEqual(codes(validateSetup({ printerId: 'H2S', materialId: 'PLA', nozzleTempC: 215, bedTempC: 55, nozzleDiameterMm: 0.4, layerHeightMm: 0.2, lineWidthMm: 0.42, speedMmS: 150, modelSizeMm: [100, 100, 100] })), ['notCalibrated']);
  assert.ok(codes(validateSetup({ printerId: 'A1', materialId: 'PLA', modelSizeMm: [300] })).includes('modelTooBig'));
});

test('rotating the model to fit (H2S 340 × 320)', () => {
  assert.ok(codes(validateSetup({ printerId: 'H2S', materialId: 'PLA', modelSizeMm: [310, 335, 100] })).includes('rotateModel'));
});

test('pre-flight checklists', () => {
  assert.deepEqual(preflightChecklist({ printerId: 'A1' }), ['a1Cable', 'a1Clearance', 'a1Wifi']);
  const h2s = preflightChecklist({ printerId: 'H2S', useAms: true });
  assert.ok(h2s.includes('amsSpoolSize') && h2s.includes('h2sSafetyKey'));
  assert.ok(!preflightChecklist({ printerId: 'A1', useAms: true }).includes('amsSpoolSize'));
});

test('every message key exists in both languages', () => {
  const sk = Object.keys(STRINGS.sk).sort();
  const en = Object.keys(STRINGS.en).sort();
  assert.deepEqual(sk, en);
  setLang('sk');
  const txt = issueText({ code: 'amsForbidden', params: { material: 'TPU', alt: 'h2s' } });
  assert.match(txt, /TPU Filament Inlet/);
  assert.doesNotMatch(txt, /\{\w+\}/);
  assert.match(issueText({ code: 'layerTooThick', params: { value: 0.35, max: 0.3 } }), /0,35/);
});

test('AMS HT: only for H2S, full drying instead of AMS 2 Pro partial', () => {
  assert.equal(getSetup('A1', true, true).useHt, false);
  const s = getSetup('H2S', true, true);
  assert.equal(s.useHt, true);
  assert.equal(s.key, 'H2S+AMS_2_PRO+AMS_HT');
  assert.equal(s.extrasLabel, 'AMS 2 Pro + AMS HT');
  const pa = validateSetup({ printerId: 'H2S', materialId: 'PA', useAms: true, useHt: true }).map((i) => i.code);
  assert.ok(pa.includes('htFullDry'));
  assert.ok(!pa.includes('amsPartialDry'));
  const noHt = validateSetup({ printerId: 'H2S', materialId: 'PA', useAms: true }).map((i) => i.code);
  assert.ok(noHt.includes('amsPartialDry') && !noHt.includes('htFullDry'));
  // A1 ignoruje AMS HT
  assert.ok(!validateSetup({ printerId: 'A1', materialId: 'PA', useHt: true }).some((i) => i.code.startsWith('ht')));
});

test('AMS HT: bypass for TPU/CF, PVA dry first, PPA partial drying, spool size', () => {
  const tpu = validateSetup({ printerId: 'H2S', materialId: 'TPU', useAms: false, useHt: true });
  assert.ok(tpu.some((i) => i.code === 'htBypass' && i.level === 'warning'));
  assert.ok(!tpu.some((i) => i.code === 'flexibleFeed'));
  assert.ok(validateSetup({ printerId: 'H2S', materialId: 'PET_CF', useAms: true, useHt: true }).some((i) => i.code === 'htBypass' && i.level === 'info'));
  assert.ok(validateSetup({ printerId: 'H2S', materialId: 'PVA', useHt: true }).some((i) => i.code === 'htDryFirst'));
  assert.ok(validateSetup({ printerId: 'H2S', materialId: 'PPA_CF', useHt: true }).some((i) => i.code === 'htPartialDry'));
  assert.ok(validateSetup({ printerId: 'H2S', materialId: 'PLA', useHt: true, spoolWidthMm: 45 }).some((i) => i.code === 'spoolWidth'));
  for (const i of validateSetup({ printerId: 'H2S', materialId: 'TPU', useAms: true, useHt: true })) assert.ok(!issueText(i).includes('{'), i.code);
});

test('AMS HT: preflight and database compatibility', () => {
  const pf = preflightChecklist({ printerId: 'H2S', useAms: true, useHt: true });
  assert.ok(pf.includes('htPower') && pf.includes('htVents'));
  assert.ok(!preflightChecklist({ printerId: 'A1', useAms: true, useHt: true }).includes('htPower'));
  const c = dbCompatibility({ type: 'PA', name: 'PA6' }, getSetup('H2S', true, true));
  assert.equal(c.status, 'ok');
});
