// Validačné pravidlá a kalibračné výpočty. Čisté funkcie bez DOM – testované v tests/.
import { PRINTERS, AMS_2_PRO, PREFLIGHT, getMaterial, getCalibrationRanges } from './kb.js';

const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

/** Objemový prietok (mm³/s) = výška vrstvy × šírka čiary × rýchlosť. */
export function volumetricFlow(layerHeightMm, lineWidthMm, speedMmS) {
  return round(layerHeightMm * lineWidthMm * speedMmS, 2);
}

/** Maximálna rýchlosť (mm/s) pre daný prietok, výšku vrstvy a šírku čiary. */
export function maxSpeedForFlow(flowMm3S, layerHeightMm, lineWidthMm) {
  return round(flowMm3S / (layerHeightMm * lineWidthMm), 0);
}

/**
 * Kalibrácia prietoku – presná metóda (Flow Rate Calibration, exact method).
 * Vytlač kocku vo vázovom režime s 1 stenou, posuvným meradlom zmeraj hrúbku steny na viacerých miestach.
 * Nový flow rate = (šírka steny / priemerná nameraná šírka) × pôvodný flow rate.
 */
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

/**
 * Kalibrácia maximálnej objemovej rýchlosti (Max Volumetric Speed).
 * Prietok na nameranej výške = začiatočný prietok + výška × krok (mm³/s na mm).
 * Štandardný limit = 0,9 × max, bezpečný limit = 0,8 × max.
 */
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

/**
 * Hlavná validácia nastavenia tlače.
 * @returns {{level:'error'|'warning'|'info', code:string, params?:object}[]}
 */
export function validateSetup(input) {
  const issues = [];
  const add = (level, code, params = {}) => issues.push({ level, code, params });
  const p = PRINTERS[input.printerId];
  if (!p) return [{ level: 'error', code: 'unknownPrinter', params: {} }];
  const m = getMaterial(input.materialId);
  const laser = input.printerId === 'H2S' && input.variant === 'laser';

  if (input.useAms) {
    if (!p.supportsAms2Pro) add('error', 'amsNotSupported', { printer: p.name });
    if (m) {
      if (m.ams === 'forbidden') add('error', 'amsForbidden', { material: m.name, alt: p.id === 'H2S' ? 'h2s' : 'ext' });
      else if (m.ams === 'dryFirst') add('warning', 'amsDryFirst', { material: m.name });
      else if (m.ams === 'partial') add('info', 'amsPartialDry', { material: m.name, temp: AMS_2_PRO.maxDryingTempC });
      else if (m.ams === 'unlisted') add('warning', 'amsUnlisted', { material: m.name });
    }
    const sw = Number(input.spoolWidthMm);
    const sd = Number(input.spoolDiameterMm);
    if (sw && (sw < AMS_2_PRO.spoolWidthMm[0] || sw > AMS_2_PRO.spoolWidthMm[1])) add('error', 'spoolWidth', { value: sw, min: AMS_2_PRO.spoolWidthMm[0], max: AMS_2_PRO.spoolWidthMm[1] });
    if (sd && (sd < AMS_2_PRO.spoolDiameterMm[0] || sd > AMS_2_PRO.spoolDiameterMm[1])) add('error', 'spoolDiameter', { value: sd, min: AMS_2_PRO.spoolDiameterMm[0], max: AMS_2_PRO.spoolDiameterMm[1] });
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
    if (m.flexible && !input.useAms) add('info', 'flexibleFeed', { material: m.name });
  }

  const nt = Number(input.nozzleTempC);
  if (nt) {
    if (nt > p.maxNozzleTempC) add('error', 'nozzleTempOver', { value: nt, max: p.maxNozzleTempC });
    else if (m && (nt < m.nozzle[0] || nt > m.nozzle[1])) add('warning', 'nozzleTempOutOfRange', { value: nt, min: m.nozzle[0], max: m.nozzle[1], material: m.name });
  }
  const bt = Number(input.bedTempC);
  if (bt) {
    if (bt > p.maxBedTempC) add('error', 'bedTempOver', { value: bt, max: p.maxBedTempC });
    else if (m && (bt < m.bed[0] || bt > m.bed[1])) add('warning', 'bedTempOutOfRange', { value: bt, min: m.bed[0], max: m.bed[1], material: m.name });
  }

  const nd = Number(input.nozzleDiameterMm);
  if (nd && !p.nozzles.includes(nd)) add('error', 'nozzleUnsupported', { value: nd, list: p.nozzles.join(' / ') });

  const size = (input.modelSizeMm || []).map(Number);
  if (size.length === 3 && size.every((v) => v > 0)) {
    const fits = (a) => a[0] <= p.buildVolumeMm[0] && a[1] <= p.buildVolumeMm[1] && a[2] <= p.buildVolumeMm[2];
    if (!fits(size)) {
      // Skús otočenie okolo osi Z (zámena X/Y).
      if (fits([size[1], size[0], size[2]])) add('warning', 'rotateModel', { volume: p.buildVolumeMm.join(' × ') });
      else add('error', 'modelTooBig', { size: size.join(' × '), volume: p.buildVolumeMm.join(' × ') });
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
    const ranges = m && getCalibrationRanges(m.id);
    if (ranges && flow > ranges.mvs.typical[1] && flow <= p.maxFlowMm3S) {
      add('warning', 'flowOverMaterial', { flow, max: ranges.mvs.typical[1], material: m.name, speed: maxSpeedForFlow(ranges.mvs.typical[1], lh, lw) });
    }
  }

  if (laser) add('info', 'laserSuite', {});
  return issues;
}

/** Konfigurácie tlačiarní na výber v aplikácii (obrázok PNG + predvolené príslušenstvo). */
export const SETUPS = {
  h2s: { key: 'h2s', printerId: 'H2S', variant: 'standard', useAms: false, img: 'assets/printers/h2s.png', guide: 'h2s-ams' },
  'h2s-ams': { key: 'h2s-ams', printerId: 'H2S', variant: 'amsCombo', useAms: true, img: 'assets/printers/h2s-ams.png', guide: 'h2s-ams' },
  'h2s-laser': { key: 'h2s-laser', printerId: 'H2S', variant: 'laser', useAms: true, img: 'assets/printers/h2s-laser.png', guide: 'h2s-ams' },
  a1: { key: 'a1', printerId: 'A1', variant: 'standard', useAms: false, img: 'assets/printers/a1.png', guide: 'a1' },
};

const FIBER_TAGS = ['abrasive', 'contains_carbon_fiber', 'contains_glass_fiber', 'contains_kevlar'];

/**
 * Priradí materiál z databázy OpenPrintTag k materiálu znalostnej bázy (kvôli pravidlám AMS / A1).
 * @param {{type?:string, name?:string, tags?:string[], shoreA?:number}} m
 */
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

/**
 * Kompatibilita materiálu z databázy s vybranou konfiguráciou tlačiarne.
 * @returns {{status:'ok'|'warning'|'error', issues:object[]}}
 */
export function dbCompatibility(m, setup, { useAms = setup.useAms } = {}) {
  const p = PRINTERS[setup.printerId];
  const kbId = mapDbMaterial(m);
  const issues = kbId ? validateSetup({ printerId: setup.printerId, variant: setup.variant, materialId: kbId, useAms }) : [];
  // Teploty z databázy výrobcu majú prednosť pred orientačnými hodnotami znalostnej bázy.
  const filtered = issues.filter((i) => !['materialTooHot', 'materialBedTooHot', 'laserSuite', 'useChamber', 'hygroscopic', 'flexibleFeed'].includes(i.code));
  if (m.tMin && m.tMin > p.maxNozzleTempC) filtered.push({ level: 'error', code: 'materialTooHot', params: { material: m.name, need: m.tMin, max: p.maxNozzleTempC } });
  if (m.bMin && m.bMin > p.maxBedTempC) filtered.push({ level: 'error', code: 'materialBedTooHot', params: { material: m.name, need: m.bMin, max: p.maxBedTempC } });
  const status = filtered.some((i) => i.level === 'error') ? 'error' : filtered.some((i) => i.level === 'warning') ? 'warning' : 'ok';
  return { status, issues: filtered, kbId };
}

/** Zoznam položiek kontroly pred tlačou (pre-flight) pre danú konfiguráciu. */
export function preflightChecklist({ printerId, variant, useAms }) {
  const items = [...(PREFLIGHT[printerId] || [])];
  if (printerId === 'H2S' && variant === 'laser') items.push(...PREFLIGHT.H2S_LASER);
  if (useAms && PRINTERS[printerId]?.supportsAms2Pro) items.push(...PREFLIGHT.AMS);
  return items;
}
