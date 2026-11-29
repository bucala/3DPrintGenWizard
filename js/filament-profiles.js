// Parametre tlače k filamentom z databázy: spojenie údajov výrobcu (OpenPrintTag) s oficiálnymi presetmi Bambu Studio
// a komunitnými zdrojmi (OrcaSlicer, SpoolmanDB). Každá hodnota nesie zdroj, aby UI vedelo označiť „oficiálne“ / „komunita“.
// Dáta: data/filament-profiles.json (scripts/build_filament_profiles.py).

export const norm = (s) => String(s ?? '').replace(/[™®©]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9+]+/g, ' ').replace(/\s+/g, ' ').trim();

// Typ v OpenPrintTag → generický preset Bambu Studio (kľúč „g“ = normalizovaný názov za „Generic “).
const GENERIC_BY_TYPE = {
  pla: 'pla', 'pla+': 'pla', 'pla cf': 'pla cf', petg: 'petg', 'petg cf': 'petg cf', pctg: 'pctg', abs: 'abs', asa: 'asa', pc: 'pc', pa: 'pa', pa6: 'pa', pa12: 'pa',
  'pa cf': 'pa cf', paht: 'pa', 'paht cf': 'pa cf', tpu: 'tpu', pva: 'pva', bvoh: 'bvoh', hips: 'hips', pp: 'pp', 'pp cf': 'pp cf', 'pp gf': 'pp gf', pe: 'pe', 'pe cf': 'pe cf', pha: 'pha', eva: 'eva',
};
const GENERIC_BY_KB = { PLA: 'pla', PLA_CF: 'pla cf', PETG: 'petg', PETG_CF: 'petg cf', ABS: 'abs', ASA: 'asa', PC: 'pc', PA: 'pa', PAHT_CF: 'pa cf', TPU: 'tpu', TPU_AMS: 'tpu for ams', PVA: 'pva', BVOH: 'bvoh', HIPS: 'hips', PP: 'pp' };

/** Najdlhšia zhoda produktovej rady (značka + začiatok názvu). */
function bestByPrefix(list, brand, name) {
  let best = null;
  for (const x of list) {
    if (!x.k || x.k.b !== brand) continue;
    const p = x.k.p;
    if (p && (name === p || name.startsWith(p + ' ') || name.endsWith(' ' + p)) && (!best || p.length > best.k.p.length)) best = x;
  }
  return best;
}

/**
 * Zdroje parametrov pre položku databázy.
 * @param {{brandSlug:string,name:string,type:string,kbId?:string}} m
 * @param {{profiles:object[],spoolman:object[]}} data
 */
export function profilesFor(m, data) {
  if (!data) return {};
  const name = norm(m.name);
  const type = norm(m.type);
  const bbl = data.profiles.filter((p) => p.s === 'bbl');
  const official = bestByPrefix(bbl.filter((p) => p.k), m.brandSlug, name);
  const gKey = GENERIC_BY_TYPE[type] || GENERIC_BY_KB[m.kbId];
  const generic = gKey ? bbl.find((p) => p.g === gKey) || null : null;
  const orca = bestByPrefix(data.profiles.filter((p) => p.s === 'orca'), m.brandSlug, name);
  // SpoolmanDB: zhoda značky a rady; ak rada nemá názov („{color_name}“), musí sedieť typ materiálu.
  let spool = bestByPrefix(data.spoolman, m.brandSlug, name);
  if (!spool) spool = data.spoolman.find((x) => x.k.b === m.brandSlug && !x.k.p && norm(x.mt) === type) || null;
  return { official, generic, orca, spool };
}

const range = (a, b) => (a != null && b != null ? [a, b] : a != null ? [a, a] : b != null ? [b, b] : null);

/**
 * Výsledné odporúčanie: každá hodnota s označením zdroja.
 * kind: 'maker' (výrobca, OpenPrintTag), 'official' (Bambu Studio preset produktu), 'generic' (Bambu Studio – generický typ),
 *       'community' (OrcaSlicer / SpoolmanDB), 'bambuType' (Bambu Lab wiki podľa typu materiálu).
 */
export function recommend(m, src, printerId, dryingByType) {
  const out = {};
  const set = (key, value, kind, from) => { if (value != null && !out[key]) out[key] = { value, kind, from }; };
  const pr = (p) => (p ? p[printerId] || p.all || null : null);
  const off = pr(src.official);
  const gen = pr(src.generic);
  const orca = src.orca?.all || null;

  // Teplota trysky (rozsah): výrobca → oficiálny preset → komunita → generický preset
  set('nozzle', range(m.tMin, m.tMax), 'maker', 'OpenPrintTag');
  if (off?.t) set('nozzle', off.t, 'official', src.official.n);
  if (orca?.t) set('nozzle', orca.t, 'community', 'OrcaSlicer');
  if (src.spool?.t) set('nozzle', src.spool.t, 'community', 'SpoolmanDB');
  if (gen?.t) set('nozzle', gen.t, 'generic', src.generic.n);

  // Odporúčaná teplota (jedno číslo) pre zvolenú tlačiareň
  if (off?.tp) set('temp', off.tp, 'official', src.official.n);
  if (orca?.tp) set('temp', orca.tp, 'community', 'OrcaSlicer');
  if (gen?.tp) set('temp', gen.tp, 'generic', src.generic.n);

  // Podložka
  set('bed', range(m.bMin, m.bMax), 'maker', 'OpenPrintTag');
  const bedOf = (p) => (p?.bed ? p.bed.tex ?? p.bed.hot ?? p.bed.eng ?? p.bed.cool : null);
  if (bedOf(off) != null) set('bed', [bedOf(off), bedOf(off)], 'official', src.official.n);
  if (bedOf(orca) != null) set('bed', [bedOf(orca), bedOf(orca)], 'community', 'OrcaSlicer');
  if (src.spool?.b) set('bed', src.spool.b, 'community', 'SpoolmanDB');
  if (bedOf(gen) != null) set('bed', [bedOf(gen), bedOf(gen)], 'generic', src.generic.n);
  if (off?.bed) set('plates', off.bed, 'official', src.official.n);
  else if (orca?.bed) set('plates', orca.bed, 'community', 'OrcaSlicer');
  else if (gen?.bed) set('plates', gen.bed, 'generic', src.generic.n);

  // Komora, prietok, max. objemová rýchlosť, ventilátor, mäknutie
  set('chamber', range(m.cMin, m.cMax), 'maker', 'OpenPrintTag');
  for (const [key, f] of [['mvs', 'mvs'], ['flow', 'fl'], ['pa', 'pa'], ['fan', 'fan'], ['soft', 'soft'], ['retract', 'ret']]) {
    if (off?.[f] != null) set(key, off[f], 'official', src.official.n);
    if (orca?.[f] != null) set(key, orca[f], 'community', 'OrcaSlicer');
    if (gen?.[f] != null) set(key, gen[f], 'generic', src.generic.n);
  }
  if (off?.ch) set('chamber', [off.ch, off.ch], 'official', src.official.n);
  set('density', m.density, 'maker', 'OpenPrintTag');
  if (off?.den) set('density', off.den, 'official', src.official.n);
  if (orca?.den) set('density', orca.den, 'community', 'OrcaSlicer');
  if (src.spool?.d) set('density', src.spool.d, 'community', 'SpoolmanDB');

  // Sušenie: výrobca → oficiálna tabuľka Bambu Lab podľa typu
  if (m.dryT) set('dry', { t: m.dryT, h: m.dryH || null }, 'maker', 'OpenPrintTag');
  if (dryingByType) set('dry', { t: dryingByType.oven.t, h: dryingByType.oven.h, ams2pro: dryingByType.ams2pro, amsHt: dryingByType.amsHt }, 'bambuType', 'Bambu Lab Wiki');
  return out;
}
