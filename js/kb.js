// Znalostná báza Bambu Lab (H2S, A1, AMS 2 Pro).
// Zdroj: docs/knowledge-base.md (oficiálne špecifikácie z wiki.bambulab.com a Quick Start Guide).
// Teplotné rozsahy materiálov sú orientačné – vždy over štítok na cievke filamentu.

export const WIKI_BASE = 'https://wiki.bambulab.com/en';

export const PRINTERS = {
  H2S: {
    id: 'H2S',
    name: 'Bambu Lab H2S',
    models: ['PF003-S', 'PF003-L'],
    buildVolumeMm: [340, 320, 340],
    maxNozzleTempC: 350,
    maxBedTempC: 120,
    activeChamberHeatingC: 65,
    maxSpeedMmS: 1000,
    maxAccelMmS2: 20000,
    maxFlowMm3S: 40,
    nozzleMaterial: 'hardened',
    nozzles: [0.2, 0.4, 0.6, 0.8],
    enclosed: true,
    wifiBands: ['2.4GHz', '5GHz'],
    maxPowerW220V: 2050,
    supportsAms2Pro: true,
    accessory: 'AMS_2_PRO',
    maintenanceUrl: 'https://wiki.bambulab.com/en/h2s/maintenance/period-maintenance',
  },
  A1: {
    id: 'A1',
    name: 'Bambu Lab A1',
    models: ['PF002-A'],
    buildVolumeMm: [256, 256, 256],
    maxNozzleTempC: 300,
    maxBedTempC: 100,
    activeChamberHeatingC: null,
    maxSpeedMmS: 500,
    maxAccelMmS2: 10000,
    maxFlowMm3S: 28,
    nozzleMaterial: 'stainless',
    nozzles: [0.2, 0.4, 0.6, 0.8],
    enclosed: false,
    wifiBands: ['2.4GHz'],
    maxPowerW220V: 1300,
    clearanceMm: { front: 90, rear: 198 },
    // AMS 2 Pro nie je v znalostnej báze uvedený ako príslušenstvo pre A1 (A1 používa AMS lite).
    supportsAms2Pro: false,
    accessory: 'AMS_LITE',
    maintenanceUrl: 'https://wiki.bambulab.com/en/a1/maintenance/basic-maintenance',
  },
};

export const AMS_2_PRO = {
  id: 'AMS_2_PRO',
  name: 'AMS 2 Pro',
  model: 'SA007',
  compatiblePrinters: ['H2S'],
  img: 'assets/printers/ams2pro.png',
  maintenanceUrl: 'https://wiki.bambulab.com/en/ams/maintenance/basic-maintenance',
  slots: 4,
  maxDryingTempC: 65,
  spoolWidthMm: [50, 68],
  spoolDiameterMm: [197, 202],
  filamentDiameterMm: 1.75,
  rfid: true,
};

// AMS lite – vybavenie pre A1 (Bambu Lab Wiki: AMS lite FAQ, Introduction, Basic maintenance).
export const AMS_LITE = {
  id: 'AMS_LITE',
  name: 'AMS lite',
  model: '',
  compatiblePrinters: ['A1'],
  img: 'assets/printers/ams-lite.svg',
  maintenanceUrl: 'https://wiki.bambulab.com/en/ams-lite/maintenance/basic-maintenance',
  slots: 4,
  maxDryingTempC: null,
  spoolWidthMm: [40, 68],
  spoolInnerDiameterMm: [53, 58],
  filamentDiameterMm: 1.75,
  rfid: true,
};

export const ACCESSORIES = { AMS_2_PRO, AMS_LITE };

// AMS HT – jednoslotová vyhrievaná jednotka (sušenie do 85 °C), primárne doplnok k H2S popri AMS 2 Pro.
// Zdroj: eu.store.bambulab.com/products/ams-ht (špecifikácie, FAQ), wiki.bambulab.com/en/ams-ht.
// Sušenie vyžaduje vlastný napájací kábel A zároveň pripojenie 6-pin káblom k zapnutej tlačiarni – bez tlačiarne nesuší.
// K A1 sa dá pripojiť len cez A1 Series AMS Hub (SA013) a nekombinuje sa s AMS lite – v aplikácii je preto len pre H2S.
export const AMS_HT = {
  id: 'AMS_HT',
  name: 'AMS HT',
  model: '',
  compatiblePrinters: ['H2S'],
  img: 'assets/printers/ams-ht.png',
  wikiUrl: 'https://wiki.bambulab.com/en/ams-ht',
  storeUrl: 'https://eu.store.bambulab.com/products/ams-ht',
  maintenanceUrl: 'https://wiki.bambulab.com/en/ams-ht',
  slots: 1,
  maxDryingTempC: 85,
  spoolWidthMm: [50, 68],
  spoolDiameterMm: [197, 202],
  filamentDiameterMm: 1.75,
  rfid: true,
  averagePowerW: 150,
  dimensionsMm: [114, 280, 245],
  weightKg: 1.21,
  dryingNeedsPrinter: true,
};
/** AMS HT je k dispozícii pre danú tlačiareň. */
export const htCompatible = (printerId) => AMS_HT.compatiblePrinters.includes(printerId);
/** Systém AMS kompatibilný s tlačiarňou (H2S → AMS 2 Pro, A1 → AMS lite). */
export function getAccessory(printerId) {
  return Object.values(ACCESSORIES).find((a) => a.compatiblePrinters.includes(printerId)) || null;
}

// ams:  'ok'        – povolené, AMS 2 Pro ho plne vysuší (65 °C)
//       'partial'   – povolené, sušenie len čiastočné (odporúčané AMS HT)
//       'dryFirst'  – povolené iba vysušené (PVA/BVOH)
//       'forbidden' – zakázané (riziko zaseknutia / poškodenia podávača)
//       'unlisted'  – nie je v zozname povolených materiálov
// a1:   'ideal' | 'notRecommended' | 'unlisted'
// amsLite (doplnené nižšie): 'ok' | 'notRecommended' | 'forbidden'
export const MATERIALS = [
  { id: 'PLA', name: 'PLA', nozzle: [190, 230], bed: [35, 65], abrasive: false, ams: 'ok', a1: 'ideal' },
  { id: 'PETG', name: 'PETG', nozzle: [230, 260], bed: [60, 80], abrasive: false, ams: 'ok', a1: 'ideal' },
  { id: 'TPU', name: 'TPU (≤ 95A)', nozzle: [200, 240], bed: [30, 45], abrasive: false, ams: 'forbidden', a1: 'ideal', flexible: true },
  { id: 'TPU_AMS', name: 'TPU for AMS', nozzle: [220, 240], bed: [30, 45], abrasive: false, ams: 'partial', a1: 'ideal', flexible: true },
  { id: 'TPE', name: 'TPE', nozzle: [200, 230], bed: [30, 50], abrasive: false, ams: 'forbidden', a1: 'unlisted', flexible: true },
  { id: 'PVA', name: 'PVA', nozzle: [190, 220], bed: [45, 60], abrasive: false, ams: 'dryFirst', a1: 'ideal', hygroscopic: true },
  { id: 'BVOH', name: 'BVOH', nozzle: [210, 240], bed: [45, 60], abrasive: false, ams: 'dryFirst', a1: 'unlisted', hygroscopic: true },
  { id: 'ABS', name: 'ABS', nozzle: [240, 280], bed: [80, 100], abrasive: false, ams: 'partial', a1: 'notRecommended', chamber: true },
  { id: 'ASA', name: 'ASA', nozzle: [240, 280], bed: [80, 100], abrasive: false, ams: 'partial', a1: 'notRecommended', chamber: true },
  { id: 'PC', name: 'PC', nozzle: [260, 300], bed: [90, 110], abrasive: false, ams: 'partial', a1: 'notRecommended', chamber: true },
  { id: 'PA', name: 'PA (nylon)', nozzle: [260, 290], bed: [80, 100], abrasive: false, ams: 'partial', a1: 'notRecommended', chamber: true, hygroscopic: true },
  { id: 'PET', name: 'PET', nozzle: [260, 290], bed: [70, 90], abrasive: false, ams: 'partial', a1: 'notRecommended' },
  { id: 'PP', name: 'PP', nozzle: [220, 250], bed: [80, 100], abrasive: false, ams: 'ok', a1: 'unlisted' },
  { id: 'POM', name: 'POM', nozzle: [210, 240], bed: [80, 100], abrasive: false, ams: 'partial', a1: 'unlisted' },
  { id: 'HIPS', name: 'HIPS', nozzle: [230, 260], bed: [90, 100], abrasive: false, ams: 'partial', a1: 'unlisted' },
  { id: 'PLA_CF', name: 'Bambu PLA-CF', nozzle: [210, 240], bed: [35, 65], abrasive: true, ams: 'partial', a1: 'notRecommended' },
  { id: 'PETG_CF', name: 'Bambu PETG-CF', nozzle: [240, 270], bed: [60, 80], abrasive: true, ams: 'partial', a1: 'notRecommended' },
  { id: 'PAHT_CF', name: 'Bambu PAHT-CF', nozzle: [260, 290], bed: [80, 100], abrasive: true, ams: 'partial', a1: 'notRecommended', chamber: true, hygroscopic: true },
  { id: 'PET_CF', name: 'Bambu PET-CF', nozzle: [260, 290], bed: [80, 100], abrasive: true, ams: 'forbidden', a1: 'notRecommended', chamber: true },
  { id: 'PPA_CF', name: 'PPA-CF / PPA-GF', nozzle: [290, 320], bed: [100, 120], abrasive: true, ams: 'forbidden', a1: 'notRecommended', chamber: true, hygroscopic: true },
  { id: 'PPS', name: 'PPS', nozzle: [310, 340], bed: [100, 120], abrasive: false, ams: 'unlisted', a1: 'notRecommended', chamber: true },
  { id: 'PPS_CF', name: 'PPS-CF', nozzle: [310, 340], bed: [100, 120], abrasive: true, ams: 'forbidden', a1: 'notRecommended', chamber: true },
  { id: 'GENERIC_CF_GF', name: 'Iný CF/GF kompozit (Other CF/GF)', nozzle: [240, 300], bed: [60, 100], abrasive: true, ams: 'forbidden', a1: 'notRecommended' },
];

// AMS lite: nepoužívať pružné materiály (TPU ≤ 95A, TPE), nasiakavé PVA/BVOH; vláknové kompozity tretích strán sa neodporúčajú
// (výnimka Bambu PLA-CF). TPU for AMS (≥ 55D) je v poriadku.
const AMS_LITE_RULES = { TPU: 'forbidden', TPE: 'forbidden', PVA: 'forbidden', BVOH: 'forbidden', PETG_CF: 'notRecommended', PAHT_CF: 'notRecommended', PET_CF: 'notRecommended', PPA_CF: 'notRecommended', PPS_CF: 'notRecommended', GENERIC_CF_GF: 'notRecommended' };
for (const m of MATERIALS) m.amsLite = AMS_LITE_RULES[m.id] || 'ok';

// AMS HT: automatické podávanie ako AMS 2 Pro; TPE, bežné TPU, PET-CF a ostatné CF/GF len cez zadný bypass výstup (TPU outlet)
// s ručným zavedením; PVA/BVOH iba suché (AMS HT ich vie pred tlačou vysušiť). Sušenie do 85 °C – PPA/PPS potrebujú viac.
const AMS_HT_RULES = { TPU: 'bypass', TPE: 'bypass', PET_CF: 'bypass', PPA_CF: 'bypass', PPS_CF: 'bypass', GENERIC_CF_GF: 'bypass', PVA: 'dryFirst', BVOH: 'dryFirst', PPS: 'unlisted' };
const AMS_HT_PARTIAL_DRY = ['PPA_CF', 'PPS', 'PPS_CF'];
for (const m of MATERIALS) { m.amsHt = AMS_HT_RULES[m.id] || 'ok'; m.amsHtPartialDry = AMS_HT_PARTIAL_DRY.includes(m.id); }

// Orientačné kalibračné rozsahy pre klasickú trysku 0,4 mm a suchý filament.
// Zdroj: tabuľky „Pressure Advance“ a „Maximální objemová rychlost“ (VYTISKNUTO.).
// Slúžia na nastavenie rozsahu testu a kontrolu výsledku – skutočnú hodnotu určí až kalibrácia.
export const CALIBRATION_RANGES = {
  PLA: { pa: { test: [0.01, 0.06], typical: [0.015, 0.04] }, mvs: { test: [10, 30], typical: [12, 24] } },
  PETG: { pa: { test: [0.02, 0.08], typical: [0.03, 0.07] }, mvs: { test: [6, 26], typical: [10, 20] } },
  ABS: { pa: { test: [0.015, 0.06], typical: [0.02, 0.045] }, mvs: { test: [6, 24], typical: [10, 18] } },
  ASA: { pa: { test: [0.015, 0.06], typical: [0.022, 0.048] }, mvs: { test: [5, 24], typical: [8, 18] } },
  TPU: { pa: { test: [0.01, 0.1], typical: [0.02, 0.08] }, mvs: { test: [1, 10], typical: [2, 6] } },
  PC: { pa: { test: [0.02, 0.08], typical: [0.03, 0.06] }, mvs: { test: [5, 24], typical: [8, 18] } },
  PA: { pa: { test: [0.02, 0.09], typical: [0.03, 0.065] }, mvs: { test: [3, 16], typical: [5, 12] } },
};
// Aliasy materiálov na kalibračné tabuľky.
export const CALIBRATION_ALIASES = { TPU_AMS: 'TPU', PAHT_CF: 'PA' };

export const PREFLIGHT = {
  H2S: ['h2sSafetyKey', 'h2sFoam'],
  A1: ['a1Cable', 'a1Clearance', 'a1Wifi'],
  AMS: ['amsSpoolSize', 'amsDryPva', 'amsNoSoftTpu'],
  AMS_LITE: ['amsLiteSpool', 'amsLitePlacement', 'amsLiteNoFlex'],
  AMS_HT: ['htPower', 'htDesiccant', 'htVents'],
};

export function getMaterial(id) {
  return MATERIALS.find((m) => m.id === id) || null;
}

export function getCalibrationRanges(materialId) {
  const key = CALIBRATION_ALIASES[materialId] || materialId;
  return CALIBRATION_RANGES[key] || null;
}
