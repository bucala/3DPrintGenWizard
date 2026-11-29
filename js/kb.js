// Znalostná báza Bambu Lab (H2S, A1, AMS 2 Pro).
// Zdroj: docs/knowledge-base.md (oficiálne špecifikácie z wiki.bambulab.com a Quick Start Guide).
// Teplotné rozsahy materiálov sú orientačné – vždy over štítok na cievke filamentu.

export const WIKI_BASE = 'https://wiki.bambulab.com/en';

export const PRINTERS = {
  H2S: {
    id: 'H2S',
    name: 'Bambu Lab H2S',
    models: ['PF003-S', 'PF003-L'],
    variants: ['standard', 'amsCombo', 'laser'],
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
    maintenanceUrl: 'https://bambulab.com/support/maintenance',
    laserUrls: {
      installation: 'https://wiki.bambulab.com/en/h2s/manual/laser-module-lnstallation-guide',
      upgrade: 'https://wiki.bambulab.com/en/h2s/manual/laser-upgrade-kit',
    },
  },
  A1: {
    id: 'A1',
    name: 'Bambu Lab A1',
    models: ['PF002-A'],
    variants: ['standard'],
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
    maintenanceUrl: 'https://wiki.bambulab.com/en/a1/maintenance/basic-maintenance',
  },
};

export const AMS_2_PRO = {
  model: 'SA007',
  slots: 4,
  maxDryingTempC: 65,
  spoolWidthMm: [50, 68],
  spoolDiameterMm: [197, 202],
  filamentDiameterMm: 1.75,
  rfid: true,
};

// ams:  'ok'        – povolené, AMS 2 Pro ho plne vysuší (65 °C)
//       'partial'   – povolené, sušenie len čiastočné (odporúčané AMS HT)
//       'dryFirst'  – povolené iba vysušené (PVA/BVOH)
//       'forbidden' – zakázané (riziko zaseknutia / poškodenia podávača)
//       'unlisted'  – nie je v zozname povolených materiálov
// a1:   'ideal' | 'notRecommended' | 'unlisted'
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
  H2S_LASER: ['laserPumpScrew', 'laserHoneycomb', 'laserClearance', 'laserEmergencyStop'],
  A1: ['a1Cable', 'a1Clearance', 'a1Wifi'],
  AMS: ['amsSpoolSize', 'amsDryPva', 'amsNoSoftTpu'],
};

export const MAINTENANCE = {
  H2S: [
    { id: 'h2sOil', interval: 'periodic' },
    { id: 'h2sGrease', interval: 'periodic' },
    { id: 'h2sInspect', interval: 'ongoing' },
  ],
  A1: [
    { id: 'a1Fans', interval: 'weekly' },
    { id: 'a1Hotend', interval: 'monthly' },
    { id: 'a1Lube', interval: 'quarterly' },
  ],
};

export const RESOURCES = {
  hub: 'https://wiki.bambulab.com/en/studio-handy',
  studio: {
    calibrations: ['Flow Rate Calibration', 'Flow Dynamics Calibration', 'Multi-Color Printing', 'Use AMS on Bambu Studio', 'Bambu Studio Multi Plate Printing Guide', 'Multi-device Management'],
    slicing: ['Setting Guide of Slicing Parameters', 'Auto Cooling in Filament Settings', 'Seam', 'Support settings', 'Brim', 'Object List', 'Auto Circle Holes-contour Compensation', 'Bambu Studio 3mf Compatibility'],
    troubleshooting: ['Failed to Get Network Plugin', 'Camera Feed Trouble Shooting', 'Bambu Studio login and binding printer troubleshooting', 'Slicing crashed on Windows troubleshooting'],
  },
  handy: {
    guides: ['Bambu Handy Quick Start Guide', 'Printing Tutorial On Bambu Handy'],
    troubleshooting: ['Bambu Handy cannot connect to the network when using iOS / iPhone'],
    support: ['Self Service', 'Tech AI', 'Ticket Service'],
  },
  suite: {
    appliesTo: ['H2S_Laser'],
    guides: ['Bambu Suite Software Operation Manual', 'Introduction of 2D processing type', 'Bambu Suite Processing Parameters Guide', 'Grayscale calibration', 'Batch engraving function', 'Cutting Module Mirror Function', 'Auto thickness measuring', 'Image Capture Feature'],
  },
};

export function getMaterial(id) {
  return MATERIALS.find((m) => m.id === id) || null;
}

export function getCalibrationRanges(materialId) {
  const key = CALIBRATION_ALIASES[materialId] || materialId;
  return CALIBRATION_RANGES[key] || null;
}
