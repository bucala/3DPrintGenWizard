// Validačné pravidlá, kalibračný postup a export pre Bambu Studio. Čisté funkcie bez DOM – testované v tests/.
import { PRINTERS, PREFLIGHT, AMS_HT, htCompatible, getMaterial, getCalibrationRanges, getAccessory } from './kb.js';
import { STUDIO_PROFILES } from './studio-profiles.js';

const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

/** Objemový prietok (mm³/s) = výška vrstvy × šírka čiary × rýchlosť. */
export function volumetricFlow(layerHeightMm, lineWidthMm, speedMmS) {
  return round(layerHeightMm * lineWidthMm * speedMmS, 2);
}

/** Maximálna rýchlosť (mm/s) pre daný prietok, výšku vrstvy a šírku čiary. */
export function maxSpeedForFlow(flowMm3S, layerHeightMm, lineWidthMm) {
  return round(flowMm3S / (layerHeightMm * lineWidthMm), 0);
}

/** Kalibrácia prietoku – presná metóda: nový flow = (šírka čiary / priemerná nameraná šírka steny) × pôvodný flow. */
export function flowRateExact(measurementsMm, originalFlow, lineWidthMm = 0.4) {
  const vals = measurementsMm.map(Number).filter((v) => Number.isFinite(v) && v > 0);
  if (!vals.length || !(originalFlow > 0) || !(lineWidthMm > 0)) return null;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return { averageWidth: round(avg, 4), newFlow: round((lineWidthMm / avg) * originalFlow, 4), count: vals.length };
}

/** Kalibrácia prietoku – vizuálna metóda: skutočný flow = flow filamentu × flow objektu. */
export function flowRateVisual(filamentFlow, objectFlow) {
  if (!(filamentFlow > 0) || !(objectFlow > 0)) return null;
  return round(filamentFlow * objectFlow, 4);
}

/** Max. objemová rýchlosť: prietok = začiatok + výška × krok; štandard × 0,9, bezpečne × 0,8. */
export function maxVolumetricSpeed(measuredHeightMm, startFlow, stepPerMm) {
  if (![measuredHeightMm, startFlow, stepPerMm].every((v) => Number.isFinite(v) && v >= 0)) return null;
  const max = startFlow + measuredHeightMm * stepPerMm;
  return { max: round(max, 2), standard: round(max * 0.9, 2), safe: round(max * 0.8, 2) };
}

/** Skontroluje, či výsledok kalibrácie padá do bežného rozsahu. */
export function checkCalibrationResult(materialId, kind, value) {
  const ranges = getCalibrationRanges(materialId);
  if (!ranges || !ranges[kind] || !Number.isFinite(value)) return 'unknown';
  const [lo, hi] = ranges[kind].typical;
  if (value < lo) return 'low';
  if (value > hi) return 'high';
  return 'ok';
}

// ---------- Zariadenia ----------

/** Konfigurácia: tlačiareň + príslušenstvo (AMS 2 Pro / AMS lite) + voliteľne AMS HT (len H2S). */
export function getSetup(printerId, useAms = false, useHt = false) {
  const p = PRINTERS[printerId] ? printerId : 'H2S';
  const acc = getAccessory(p);
  const ams = Boolean(useAms) && Boolean(acc);
  const ht = Boolean(useHt) && htCompatible(p);
  return {
    key: `${p}${ams ? '+' + acc.id : ''}${ht ? '+AMS_HT' : ''}`,
    printerId: p,
    useAms: ams,
    useHt: ht,
    ht: htCompatible(p) ? AMS_HT : null,
    accessory: acc,
    accessoryName: acc ? acc.name : '',
    extrasLabel: [ams ? acc.name : '', ht ? AMS_HT.name : ''].filter(Boolean).join(' + '),
    img: p === 'A1' ? 'assets/printers/a1.png' : ams ? 'assets/printers/h2s-ams.png' : 'assets/printers/h2s.png',
    printerImg: p === 'A1' ? 'assets/printers/a1.png' : 'assets/printers/h2s.png',
    guide: p === 'A1' ? 'a1' : ams ? 'h2s-ams' : 'h2s',
  };
}

export function accessoryCompatible(printerId) {
  return Boolean(getAccessory(printerId));
}

// ---------- Validácia ----------

/**
 * Hlavná validácia nastavenia tlače.
 * @param {object} input  printerId, materialId, useAms, teploty, trysky, rýchlosť…, calibration (uložený profil)
 * @returns {{level:'error'|'warning'|'info', code:string, params?:object}[]}
 */
export function validateSetup(input) {
  const issues = [];
  const add = (level, code, params = {}) => issues.push({ level, code, params });
  const p = PRINTERS[input.printerId];
  if (!p) return [{ level: 'error', code: 'unknownPrinter', params: {} }];
  const m = getMaterial(input.materialId);
  const cal = input.calibration || null;

  const useHt = Boolean(input.useHt) && htCompatible(p.id);
  if (input.useAms) {
    const acc = getAccessory(p.id);
    if (!acc) add('error', 'amsNotSupported', { printer: p.name });
    else {
      if (m && acc.id === 'AMS_2_PRO') {
        if (m.ams === 'forbidden') add('error', 'amsForbidden', { material: m.name, alt: 'h2s' });
        else if (m.ams === 'dryFirst') add('warning', 'amsDryFirst', { material: m.name });
        else if (m.ams === 'partial' && !(useHt && m.amsHt === 'ok')) add('info', 'amsPartialDry', { material: m.name, temp: acc.maxDryingTempC });
        else if (m.ams === 'unlisted') add('warning', 'amsUnlisted', { material: m.name });
      }
      if (m && acc.id === 'AMS_LITE') {
        if (m.amsLite === 'forbidden') add('error', 'amsLiteForbidden', { material: m.name });
        else if (m.amsLite === 'notRecommended') add('warning', 'amsLiteNotRecommended', { material: m.name });
        if (m.hygroscopic) add('info', 'amsLiteNoDrying', { material: m.name });
      }
      const sw = Number(input.spoolWidthMm);
      const sd = Number(input.spoolDiameterMm);
      if (sw && (sw < acc.spoolWidthMm[0] || sw > acc.spoolWidthMm[1])) add('error', 'spoolWidth', { value: sw, min: acc.spoolWidthMm[0], max: acc.spoolWidthMm[1], acc: acc.name });
      const dr = acc.spoolDiameterMm || acc.spoolInnerDiameterMm;
      if (sd && dr && (sd < dr[0] || sd > dr[1])) add('error', acc.spoolInnerDiameterMm ? 'spoolInnerDiameter' : 'spoolDiameter', { value: sd, min: dr[0], max: dr[1], acc: acc.name });
    }
  }

  // AMS HT (H2S): plné sušenie do 85 °C, bypass výstup pre materiály, ktoré AMS nepodáva.
  if (useHt) {
    if (!input.useAms) {
      const sw = Number(input.spoolWidthMm);
      const sd = Number(input.spoolDiameterMm);
      if (sw && (sw < AMS_HT.spoolWidthMm[0] || sw > AMS_HT.spoolWidthMm[1])) add('error', 'spoolWidth', { value: sw, min: AMS_HT.spoolWidthMm[0], max: AMS_HT.spoolWidthMm[1], acc: AMS_HT.name });
      if (sd && (sd < AMS_HT.spoolDiameterMm[0] || sd > AMS_HT.spoolDiameterMm[1])) add('error', 'spoolDiameter', { value: sd, min: AMS_HT.spoolDiameterMm[0], max: AMS_HT.spoolDiameterMm[1], acc: AMS_HT.name });
    }
    if (m) {
      if (m.amsHt === 'bypass') add(input.useAms ? 'info' : 'warning', 'htBypass', { material: m.name });
      else if (m.amsHt === 'dryFirst') add(input.useAms ? 'info' : 'warning', 'htDryFirst', { material: m.name, temp: AMS_HT.maxDryingTempC });
      else if (m.amsHt === 'unlisted' && !input.useAms) add('warning', 'htUnlisted', { material: m.name });
      if (m.amsHtPartialDry) add('info', 'htPartialDry', { material: m.name, temp: AMS_HT.maxDryingTempC });
      else if (m.ams === 'partial' && m.amsHt === 'ok') add('info', 'htFullDry', { material: m.name, temp: AMS_HT.maxDryingTempC });
    }
  }

  if (m) {
    if (p.id === 'A1') {
      if (m.a1 === 'notRecommended') add('warning', 'a1NotRecommended', { material: m.name });
      else if (m.a1 === 'unlisted') add('info', 'a1Unlisted', { material: m.name });
      if (m.abrasive && p.nozzleMaterial === 'stainless') add('error', 'abrasiveStainless', { material: m.name });
    }
    if (m.nozzle[0] > p.maxNozzleTempC) add('error', 'materialTooHot', { material: m.name, need: m.nozzle[0], max: p.maxNozzleTempC });
    if (m.bed[0] > p.maxBedTempC) add('error', 'materialBedTooHot', { material: m.name, need: m.bed[0], max: p.maxBedTempC });
    if (m.chamber && p.activeChamberHeatingC) add('info', 'useChamber', { material: m.name, temp: p.activeChamberHeatingC });
    if (m.hygroscopic) add('info', 'hygroscopic', { material: m.name });
    if (m.flexible && !input.useAms && !useHt) add('info', 'flexibleFeed', { material: m.name });
  }

  const nt = Number(input.nozzleTempC);
  if (nt) {
    if (nt > p.maxNozzleTempC) add('error', 'nozzleTempOver', { value: nt, max: p.maxNozzleTempC });
    else if (cal?.temp && Math.abs(nt - cal.temp) > 10) add('warning', 'nozzleTempVsCal', { value: nt, cal: cal.temp });
    else if (!cal?.temp && m && (nt < m.nozzle[0] || nt > m.nozzle[1])) add('warning', 'nozzleTempOutOfRange', { value: nt, min: m.nozzle[0], max: m.nozzle[1], material: m.name });
  }
  const bt = Number(input.bedTempC);
  if (bt) {
    if (bt > p.maxBedTempC) add('error', 'bedTempOver', { value: bt, max: p.maxBedTempC });
    else if (m && (bt < m.bed[0] || bt > m.bed[1])) add('warning', 'bedTempOutOfRange', { value: bt, min: m.bed[0], max: m.bed[1], material: m.name });
  }

  const nd = Number(input.nozzleDiameterMm);
  if (nd && !p.nozzles.includes(nd)) add('error', 'nozzleUnsupported', { value: nd, list: p.nozzles.join(' / ') });

  const size = (input.modelSizeMm || []).map(Number);
  const given = size.filter((v) => v > 0);
  if (given.length) {
    const full = size.map((v) => (v > 0 ? v : 0));
    const fits = (a) => a[0] <= p.buildVolumeMm[0] && a[1] <= p.buildVolumeMm[1] && a[2] <= p.buildVolumeMm[2];
    if (!fits(full)) {
      if (fits([full[1], full[0], full[2]])) add('warning', 'rotateModel', { volume: p.buildVolumeMm.join(' × ') });
      else add('error', 'modelTooBig', { size: size.map((v) => (v > 0 ? v : '–')).join(' × '), volume: p.buildVolumeMm.join(' × ') });
    }
  }

  const speed = Number(input.speedMmS);
  if (speed && speed > p.maxSpeedMmS) add('error', 'speedOver', { value: speed, max: p.maxSpeedMmS });

  const lh = Number(input.layerHeightMm);
  const lw = Number(input.lineWidthMm) || nd || 0.4;
  if (lh && nd && lh > nd * 0.75) add('warning', 'layerTooThick', { value: lh, max: round(nd * 0.75, 2) });
  if (lh && speed) {
    const flow = volumetricFlow(lh, lw, speed);
    if (flow > p.maxFlowMm3S) add('error', 'flowOverPrinter', { flow, max: p.maxFlowMm3S, speed: maxSpeedForFlow(p.maxFlowMm3S, lh, lw) });
    else if (cal?.mvs) {
      if (flow > cal.mvs) add('warning', 'flowOverCalibrated', { flow, max: cal.mvs, speed: maxSpeedForFlow(cal.mvs, lh, lw) });
    } else {
      const ranges = m && getCalibrationRanges(m.id);
      if (ranges && flow > ranges.mvs.typical[1]) add('warning', 'flowOverMaterial', { flow, max: ranges.mvs.typical[1], material: m.name, speed: maxSpeedForFlow(ranges.mvs.typical[1], lh, lw) });
    }
  }

  if (m && !cal) add('info', 'notCalibrated', { material: m.name });
  return issues;
}

/** Zoznam položiek kontroly pred tlačou (pre-flight). */
export function preflightChecklist({ printerId, useAms, useHt }) {
  const items = [...(PREFLIGHT[printerId] || [])];
  const acc = getAccessory(printerId);
  if (useAms && acc) items.push(...(acc.id === 'AMS_LITE' ? PREFLIGHT.AMS_LITE : PREFLIGHT.AMS));
  if (useHt && htCompatible(printerId)) items.push(...PREFLIGHT.AMS_HT);
  return items;
}

// ---------- Databáza filamentov ----------

const FIBER_TAGS = ['abrasive', 'contains_carbon_fiber', 'contains_glass_fiber', 'contains_kevlar'];

/** Priradí materiál z databázy OpenPrintTag k materiálu znalostnej bázy. */
export function mapDbMaterial({ type = '', name = '', tags = [], shoreA } = {}) {
  const t = String(type).toUpperCase();
  const fiber = tags.some((x) => FIBER_TAGS.includes(x)) || /\b(CF|GF)\b|carbon|glass fib/i.test(name);
  if (t === 'TPU') return shoreA && shoreA > 95 ? 'TPU_AMS' : 'TPU';
  if (['TPE', 'TPC', 'PEBA'].includes(t)) return 'TPE';
  if (t === 'PVA' || t === 'BVOH') return t;
  if (t === 'PPS') return fiber ? 'PPS_CF' : 'PPS';
  if (t === 'PPA') return 'PPA_CF';
  if (t.startsWith('PA')) return fiber ? 'PAHT_CF' : 'PA';
  if (t === 'PLA') return fiber ? 'PLA_CF' : 'PLA';
  if (['PETG', 'PCTG', 'CPE'].includes(t)) return fiber ? 'PETG_CF' : 'PETG';
  if (t === 'PET') return fiber ? 'PET_CF' : 'PET';
  if (['ABS', 'ASA', 'PC', 'PP', 'POM', 'HIPS'].includes(t)) return fiber ? 'GENERIC_CF_GF' : t;
  if (fiber) return 'GENERIC_CF_GF';
  return null;
}

/** Kompatibilita materiálu z databázy s konfiguráciou tlačiarne. */
export function dbCompatibility(m, setup, { useAms = setup.useAms, useHt = setup.useHt } = {}) {
  const p = PRINTERS[setup.printerId];
  const kbId = mapDbMaterial(m);
  const issues = kbId ? validateSetup({ printerId: setup.printerId, materialId: kbId, useAms, useHt, calibration: { db: true } }) : [];
  const filtered = issues.filter((i) => !['materialTooHot', 'materialBedTooHot', 'useChamber', 'hygroscopic', 'flexibleFeed', 'notCalibrated', 'htFullDry', 'htPartialDry'].includes(i.code));
  if (m.tMin && m.tMin > p.maxNozzleTempC) filtered.push({ level: 'error', code: 'materialTooHot', params: { material: m.name, need: m.tMin, max: p.maxNozzleTempC } });
  if (m.bMin && m.bMin > p.maxBedTempC) filtered.push({ level: 'error', code: 'materialBedTooHot', params: { material: m.name, need: m.bMin, max: p.maxBedTempC } });
  const status = filtered.some((i) => i.level === 'error') ? 'error' : filtered.some((i) => i.level === 'warning') ? 'warning' : 'ok';
  return { status, issues: filtered, kbId };
}

// ---------- Kalibračný postup ----------

/**
 * Odporúčané nastavenia kalibračných testov pre tlačiareň a materiál.
 * Teplotná veža: rozsah materiálu orezaný na limit tlačiarne, krok 5 °C.
 */
/** Systémový profil Bambu Studio pre materiál, tlačiareň a trysku (alebo null). */
export function studioProfile(materialId, printerId, nozzle = 0.4) {
  return STUDIO_PROFILES[materialId]?.[printerId]?.[nozzleKey(nozzle)] || null;
}
export const nozzleKey = (n) => Number(n || 0.4).toFixed(1);

export function calibrationPlan(printerId, materialId, nozzle = 0.4) {
  const p = PRINTERS[printerId];
  const m = getMaterial(materialId);
  if (!p || !m) return null;
  const r = getCalibrationRanges(materialId);
  const profile = studioProfile(materialId, printerId, nozzle);
  // Orientačné rozsahy platia pre trysku 0,4 mm; pri iných tryskách sa prietok škáluje (0,2 mm výrazne menej).
  const mvsScale = { '0.2': 0.35, '0.4': 1, '0.6': 1.15, '0.8': 1.25 }[nozzleKey(nozzle)] || 1;
  const tHi = Math.min(m.nozzle[1], p.maxNozzleTempC);
  const tLo = Math.min(m.nozzle[0], tHi);
  const sc = (v) => Math.round(v * mvsScale * 2) / 2;
  const mvsTest = r ? [sc(r.mvs.test[0]), Math.min(sc(r.mvs.test[1]), p.maxFlowMm3S)] : [sc(5), Math.min(sc(25), p.maxFlowMm3S)];
  return {
    printerId, materialId, nozzle: Number(nozzleKey(nozzle)), nozzleNote: nozzleKey(nozzle) !== '0.4',
    temperature: { start: tHi, end: tLo, step: 5 },
    flowRate: { base: profile ? Number(profile.filament_flow_ratio[0]) : 0.98, lineWidth: Number(nozzleKey(nozzle)) },
    pa: r ? { start: r.pa.test[0], end: r.pa.test[1], step: 0.002, typical: r.pa.typical } : { start: 0, end: 0.1, step: 0.002, typical: null },
    mvs: { start: mvsTest[0], end: mvsTest[1], step: 0.5, typical: r ? r.mvs.typical.map(sc) : null, printerMax: p.maxFlowMm3S },
    retraction: { start: 0, end: 2, step: 0.1 },
    profile,
  };
}

/** Kontrola kalibračných výsledkov voči limitom tlačiarne a bežným rozsahom. */
export function reviewCalibration(printerId, materialId, res = {}) {
  const p = PRINTERS[printerId];
  const out = [];
  const add = (level, code, params = {}) => out.push({ level, code, params });
  if (res.temp != null) {
    if (res.temp > p.maxNozzleTempC) add('error', 'nozzleTempOver', { value: res.temp, max: p.maxNozzleTempC });
  }
  if (res.flow != null && (res.flow < 0.8 || res.flow > 1.2)) add('warning', 'flowSuspicious', { value: res.flow });
  if (res.pa != null) {
    const c = checkCalibrationResult(materialId, 'pa', res.pa);
    if (c === 'low' || c === 'high') add('warning', 'paOutOfRange', { value: res.pa });
  }
  if (res.mvs != null) {
    if (res.mvs > p.maxFlowMm3S) add('error', 'mvsOverPrinter', { value: res.mvs, max: p.maxFlowMm3S });
    const c = checkCalibrationResult(materialId, 'mvs', res.mvs);
    if (c === 'low' || c === 'high') add('warning', 'mvsOutOfRange', { value: res.mvs });
  }
  if (res.retraction != null && (res.retraction < 0 || res.retraction > 3)) add('warning', 'retractionSuspicious', { value: res.retraction });
  return out;
}

const fmt = (v, d = 3) => String(round(Number(v), d));

/**
 * Vytvorí používateľský preset filamentu pre Bambu Studio (Súbor → Import → Import Configs…).
 * Dedí zo systémového profilu „Generic … @BBL <tlačiareň>“ a prepisuje len kalibrované hodnoty.
 * Pressure Advance si tlačiarne Bambu Lab ukladajú v tlačiarni (Flow Dynamics) – v presete je v poznámke.
 */
export function buildStudioPreset({ printerId, materialId, nozzle = 0.4, name, vendor = 'Generic', results = {}, bedTemp, appVersion = '1.3.0' }) {
  const profile = studioProfile(materialId, printerId, nozzle);
  if (!profile) return null;
  const len = (k) => (Array.isArray(profile[k]) ? profile[k].length : 1);
  const arr = (k, v) => Array(len(k)).fill(String(v));
  const nz = nozzleKey(nozzle);
  const presetName = `${name || `${vendor} ${getMaterial(materialId)?.name || materialId}`} @BBL ${printerId}${nz === '0.4' ? '' : ` ${nz} nozzle`}`.replace(/\s+/g, ' ').trim();
  const preset = {
    type: 'filament',
    name: presetName,
    inherits: profile.inherits,
    from: 'User',
    version: '2.0.0.0',
    filament_settings_id: [presetName],
    filament_vendor: [vendor],
  };
  if (results.flow != null) preset.filament_flow_ratio = arr('filament_flow_ratio', fmt(results.flow, 4));
  if (results.mvs != null) preset.filament_max_volumetric_speed = arr('filament_max_volumetric_speed', fmt(results.mvs, 1));
  if (results.temp != null) {
    preset.nozzle_temperature = arr('nozzle_temperature', Math.round(results.temp));
    preset.nozzle_temperature_initial_layer = arr('nozzle_temperature_initial_layer', Math.round(results.temp));
  }
  if (results.retraction != null) preset.filament_retraction_length = arr('filament_retraction_length', fmt(results.retraction, 2));
  if (bedTemp != null) {
    for (const k of ['hot_plate_temp', 'textured_plate_temp']) {
      preset[k] = [String(Math.round(bedTemp))];
      preset[`${k}_initial_layer`] = [String(Math.round(bedTemp))];
    }
  }
  const notes = [`3D Print Gen Wizard v${appVersion} – kalibrácia ${new Date().toISOString().slice(0, 10)}, tryska ${nz} mm`];
  if (results.pa != null) notes.push(`Pressure Advance (K) = ${fmt(results.pa, 4)} – ulož v Bambu Studio: Flow Dynamics → Manage results`);
  preset.filament_notes = notes.join('\n'); // coString v Bambu Studio
  return preset;
}

/** Binárne STL kocky (flow-rate test vo vázovom režime). */
export function cubeStl(size = 20) {
  const s = size;
  const v = [[0, 0, 0], [s, 0, 0], [s, s, 0], [0, s, 0], [0, 0, s], [s, 0, s], [s, s, s], [0, s, s]];
  const faces = [
    [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4],
    [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7],
  ];
  const buf = new ArrayBuffer(84 + faces.length * 50);
  const dv = new DataView(buf);
  const header = `3DPrintGenWizard flow cube ${s}mm`;
  for (let i = 0; i < header.length && i < 80; i++) dv.setUint8(i, header.charCodeAt(i));
  dv.setUint32(80, faces.length, true);
  faces.forEach((f, i) => {
    const o = 84 + i * 50;
    const [a, b, c] = f.map((k) => v[k]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    n.forEach((x, j) => dv.setFloat32(o + j * 4, x / l, true));
    [a, b, c].forEach((pt, k) => pt.forEach((x, j) => dv.setFloat32(o + 12 + k * 12 + j * 4, x, true)));
    dv.setUint16(o + 48, 0, true);
  });
  return buf;
}
