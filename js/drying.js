// Sušenie filamentu – oficiálna tabuľka Bambu Lab Wiki „Filament Drying Recommendations“
// (https://wiki.bambulab.com/en/filament-acc/filament/dry-filament).
// Hodnoty: [teplota °C, čas h]; partial = AMS nemusí materiál úplne vysušiť (⚠ v tabuľke).
// Vyhrievaná podložka platí len pre uzavreté tlačiarne (H, X, P1S, P2S) – A1 nie.

export const DRYING_SOURCE = 'https://wiki.bambulab.com/en/filament-acc/filament/dry-filament';

const R = (need, ams2pro, amsHt, oven, heatbed, row, extra = {}) => ({ need, ams2pro, amsHt, oven, heatbed, row, ...extra });

export const DRYING = {
  PLA: R('recommended', { t: 45, h: 12 }, { t: 45, h: 12 }, { t: '50', h: '8' }, { t: '60–70', h: '12' }, 'PLA Basic / PLA Matte'),
  PLA_CF: R('recommended', { t: 45, h: 12 }, { t: 45, h: 12 }, { t: '50–60', h: '8' }, { t: '65–75', h: '12' }, 'PLA-CF/GF'),
  PETG: R('recommended', { t: 65, h: 8 }, { t: 65, h: 8 }, { t: '60–65', h: '8' }, { t: '75–85', h: '12' }, 'PETG, PETG-CF'),
  PETG_CF: R('recommended', { t: 65, h: 8 }, { t: 65, h: 8 }, { t: '60–65', h: '8' }, { t: '75–85', h: '12' }, 'PETG, PETG-CF'),
  ABS: R('recommended', { t: 65, h: 12, partial: true }, { t: 80, h: 8 }, { t: '75–85', h: '8' }, { t: '90–100', h: '12' }, 'ABS'),
  ASA: R('recommended', { t: 65, h: 12, partial: true }, { t: 80, h: 8 }, { t: '75–85', h: '8' }, { t: '90–100', h: '12' }, 'ASA'),
  TPU: R('required', { t: 65, h: 12, partial: true }, { t: 75, h: 18 }, { t: '70', h: '8' }, { t: '90', h: '16' }, 'TPU 85A, TPU 90A'),
  TPU_AMS: R('required', { t: 65, h: 12, partial: true }, { t: 75, h: 18 }, { t: '70', h: '8' }, { t: '80–90', h: '12' }, 'TPU for AMS'),
  PC: R('required', { t: 65, h: 12, partial: true }, { t: 80, h: 8 }, { t: '75–85', h: '8' }, { t: '90–100', h: '12' }, 'PC'),
  PVA: R('required', { t: 65, h: 12, partial: true }, { t: 85, h: 18 }, { t: '75–85', h: '8–12' }, { t: '90–100', h: '12' }, 'PVA'),
  PA: R('required', { t: 65, h: 12, partial: true }, { t: 85, h: 12 }, { t: '75–85', h: '8–12' }, { t: '90–100', h: '12' }, 'PA6-CF/GF, PAHT-CF/GF'),
  PAHT_CF: R('required', { t: 65, h: 12, partial: true }, { t: 85, h: 12 }, { t: '75–85', h: '8–12' }, { t: '90–100', h: '12' }, 'PA6-CF/GF, PAHT-CF/GF'),
  PET_CF: R('required', { t: 65, h: 12, partial: true }, { t: 80, h: 12 }, { t: '80', h: '8–12' }, { t: '90–100', h: '12' }, 'PET-CF'),
  PPA_CF: R('required', { t: 65, h: 12, partial: true }, { t: 85, h: 12, partial: true }, { t: '100–140', h: '8–12' }, { t: '110–120', h: '10–12' }, 'PPA-CF, PPS-CF'),
  PPS_CF: R('required', { t: 65, h: 12, partial: true }, { t: 85, h: 12, partial: true }, { t: '100–140', h: '8–12' }, { t: '110–120', h: '10–12' }, 'PPA-CF, PPS-CF'),
};

/** Sušenie pre materiál; null ak ho oficiálna tabuľka neuvádza. */
export function dryingFor(materialId) {
  return DRYING[materialId] || null;
}
