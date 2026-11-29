// Riešenie problémov pri tlači: príznaky, príčiny a konkrétne nastavenia v Bambu Studio.
// Názvy parametrov zodpovedajú anglickému rozhraniu Bambu Studio (overené v src/libslic3r/PrintConfig.cpp).
// Ilustrácie sú vlastné schematické SVG (nie fotografie).

const T = (sk, en) => ({ sk, en });

// ---------- SVG ilustrácie (viewBox 0 0 120 90) ----------
const plate = '<rect x="4" y="80" width="112" height="6" rx="2" class="ts-plate"/>';
const svg = (body) => `<svg viewBox="0 0 120 90" role="img" aria-hidden="true">${plate}${body}</svg>`;
function tower(x, y, w, h, extra = '') {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" class="ts-part"${extra}/>`;
  for (let ly = y + 4; ly < y + h; ly += 4) s += `<line x1="${x}" y1="${ly}" x2="${x + w}" y2="${ly}" class="ts-layer"/>`;
  return s;
}
const mark = (x, y) => `<circle cx="${x}" cy="${y}" r="7" class="ts-mark"/>`;

const ART = {
  stringing: {
    bad: svg(`${tower(14, 30, 22, 50)}${tower(84, 30, 22, 50)}
      <path d="M36 36 Q60 46 84 38 M36 46 Q60 60 84 48 M36 55 Q58 66 84 58 M36 63 Q62 75 84 66 M36 41 Q60 50 84 44" class="ts-bad-line"/>`),
    good: svg(`${tower(14, 30, 22, 50)}${tower(84, 30, 22, 50)}`),
  },
  topSurface: {
    bad: svg(`<rect x="14" y="24" width="92" height="50" rx="3" class="ts-part"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<line x1="${18 + i * 8}" y1="28" x2="${18 + i * 8}" y2="70" class="ts-layer" stroke-dasharray="${i % 3 === 0 ? '6 5' : '14 4'}"/>`).join('')}
      <circle cx="40" cy="44" r="5" class="ts-bad-fill"/><circle cx="70" cy="56" r="4" class="ts-bad-fill"/><circle cx="86" cy="36" r="3.5" class="ts-bad-fill"/>`),
    good: svg(`<rect x="14" y="24" width="92" height="50" rx="3" class="ts-part"/>
      ${Array.from({ length: 22 }, (_, i) => `<line x1="${17 + i * 4}" y1="27" x2="${17 + i * 4}" y2="71" class="ts-layer"/>`).join('')}`),
  },
  underExtrusion: {
    bad: svg(Array.from({ length: 12 }, (_, i) => `<line x1="20" y1="${32 + i * 4}" x2="100" y2="${32 + i * 4}" class="ts-line" stroke-dasharray="${8 + (i % 3) * 4} ${3 + (i % 2) * 5}"/>`).join('')),
    good: svg(Array.from({ length: 12 }, (_, i) => `<line x1="20" y1="${32 + i * 4}" x2="100" y2="${32 + i * 4}" class="ts-line"/>`).join('')),
  },
  overExtrusion: {
    bad: svg(`${tower(30, 28, 60, 52)}<circle cx="30" cy="40" r="4" class="ts-bad-fill"/><circle cx="90" cy="52" r="5" class="ts-bad-fill"/><circle cx="31" cy="66" r="4" class="ts-bad-fill"/><path d="M30 28 q30 -8 60 0" class="ts-bad-line"/>`),
    good: svg(tower(30, 28, 60, 52)),
  },
  warping: {
    bad: svg(`<path d="M14 60 Q16 74 28 76 L92 76 Q104 74 106 60 L106 40 L14 40 Z" class="ts-part"/>${mark(16, 70)}${mark(104, 70)}`),
    good: svg(tower(14, 40, 92, 40)),
  },
  adhesion: {
    bad: svg(`<path d="M14 78 h20 M40 74 q8 -10 16 0 M62 78 h12 M80 72 q6 -8 14 2 M98 78 h8" class="ts-line"/><path d="M44 70 q10 -16 22 -4 q6 6 -2 10" class="ts-bad-line"/>`),
    good: svg(`<rect x="14" y="75" width="92" height="5" class="ts-part"/>${Array.from({ length: 23 }, (_, i) => `<line x1="${16 + i * 4}" y1="75" x2="${16 + i * 4}" y2="80" class="ts-layer"/>`).join('')}`),
  },
  elephantFoot: {
    bad: svg(`${tower(30, 26, 60, 50)}<path d="M30 70 L24 80 L96 80 L90 70 Z" class="ts-part"/>${mark(26, 76)}${mark(94, 76)}`),
    good: svg(tower(30, 26, 60, 54)),
  },
  layerSeparation: {
    bad: svg(`${tower(38, 18, 44, 62)}<path d="M36 48 l8 3 l8 -3 l8 3 l8 -3 l8 3 l8 -3" class="ts-bad-line" stroke-width="3"/>`),
    good: svg(tower(38, 18, 44, 62)),
  },
  ghosting: {
    bad: svg(`${tower(14, 30, 92, 50)}<rect x="30" y="38" width="10" height="28" class="ts-hole"/>${[44, 48, 52, 56].map((x, i) => `<line x1="${x}" y1="38" x2="${x}" y2="66" class="ts-bad-line" opacity="${0.9 - i * 0.2}"/>`).join('')}`),
    good: svg(`${tower(14, 30, 92, 50)}<rect x="30" y="38" width="10" height="28" class="ts-hole"/>`),
  },
  layerShift: {
    bad: svg(`${tower(30, 52, 40, 28)}${tower(46, 22, 40, 30)}${mark(70, 52)}`),
    good: svg(tower(38, 22, 40, 58)),
  },
  overhangCurl: {
    bad: svg(`${tower(20, 40, 30, 40)}<path d="M50 40 L96 40 Q102 34 100 28 L52 46 Z" class="ts-part"/><path d="M58 44 Q80 36 100 26" class="ts-bad-line"/>`),
    good: svg(`${tower(20, 40, 30, 40)}<path d="M50 40 L96 40 L96 46 L50 50 Z" class="ts-part"/>`),
  },
  bridge: {
    bad: svg(`${tower(14, 36, 18, 44)}${tower(88, 36, 18, 44)}<path d="M32 36 Q60 60 88 36" class="ts-bad-line" stroke-width="5"/>`),
    good: svg(`${tower(14, 36, 18, 44)}${tower(88, 36, 18, 44)}<rect x="32" y="36" width="56" height="5" class="ts-part"/>`),
  },
  seam: {
    bad: svg(`<ellipse cx="60" cy="30" rx="34" ry="8" class="ts-part"/><rect x="26" y="30" width="68" height="48" class="ts-part"/><ellipse cx="60" cy="78" rx="34" ry="4" class="ts-part"/>${Array.from({ length: 11 }, (_, i) => `<circle cx="${70 + (i % 2)}" cy="${34 + i * 4}" r="1.8" class="ts-bad-fill"/>`).join('')}`),
    good: svg(`<ellipse cx="60" cy="30" rx="34" ry="8" class="ts-part"/><rect x="26" y="30" width="68" height="48" class="ts-part"/><ellipse cx="60" cy="78" rx="34" ry="4" class="ts-part"/>`),
  },
  zBanding: {
    bad: svg(`<path d="M40 20 ${Array.from({ length: 15 }, (_, i) => `L${40 + (i % 2 ? 3 : 0)} ${24 + i * 4}`).join(' ')} L40 80 L80 80 ${Array.from({ length: 15 }, (_, i) => `L${80 + (i % 2 ? 3 : 0)} ${80 - i * 4}`).join(' ')} L80 20 Z" class="ts-part"/>`),
    good: svg(tower(40, 20, 40, 60)),
  },
  moisture: {
    bad: svg(`${tower(14, 40, 92, 40)}${[[30, 50], [52, 62], [76, 48], [92, 66], [42, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" class="ts-hole"/>`).join('')}<path d="M40 34 q4 -6 0 -12 q-4 -6 0 -12 M60 34 q4 -6 0 -12 q-4 -6 0 -12 M80 34 q4 -6 0 -12 q-4 -6 0 -12" class="ts-bad-line"/>`),
    good: svg(tower(14, 40, 92, 40)),
  },
  dimensions: {
    bad: svg(`${tower(14, 40, 92, 40)}<circle cx="60" cy="56" r="9" class="ts-hole"/><circle cx="60" cy="56" r="12" class="ts-dash"/>`),
    good: svg(`${tower(14, 40, 92, 40)}<circle cx="60" cy="56" r="12" class="ts-hole"/>`),
  },
  spaghetti: {
    bad: svg(`<rect x="40" y="72" width="40" height="8" class="ts-part"/><path d="M30 60 q10 -20 20 0 q10 20 20 -4 q8 -18 22 -2 q10 14 -6 18 q-16 2 -24 -16 q-8 -12 -22 -2 q-12 10 4 16" class="ts-bad-line"/>`),
    good: svg(tower(40, 30, 40, 50)),
  },
  clog: {
    bad: svg(`<path d="M44 8 h32 v14 l-8 10 h-16 l-8 -10 z" class="ts-nozzle"/><path d="M57 32 h6 l-3 6 z" class="ts-nozzle"/><path d="M50 46 l20 20 M70 46 l-20 20" class="ts-bad-line" stroke-width="4"/>${tower(30, 70, 60, 10)}`),
    good: svg(`<path d="M44 8 h32 v14 l-8 10 h-16 l-8 -10 z" class="ts-nozzle"/><path d="M57 32 h6 l-3 6 z" class="ts-nozzle"/><line x1="60" y1="38" x2="60" y2="62" class="ts-line" stroke-width="3"/>${tower(30, 62, 60, 18)}`),
  },
};

// ---------- Kde v Bambu Studio ----------
// where: process | filament | printer | hardware
export const WHERE = {
  process: T('Proces', 'Process'),
  filament: T('Filament', 'Filament'),
  printer: T('Tlačiareň / zariadenie', 'Printer / device'),
  hardware: T('Hardvér a údržba', 'Hardware & maintenance'),
};

const F = (where, path, param, change, key) => ({ where, path, param, change, key });

export const TS_CATEGORIES = {
  surface: T('Povrch a kvalita', 'Surface & quality'),
  extrusion: T('Extrúzia', 'Extrusion'),
  adhesion: T('Priľnavosť a deformácie', 'Adhesion & warping'),
  strength: T('Pevnosť a vrstvy', 'Strength & layers'),
  mechanics: T('Mechanika a rozmery', 'Mechanics & dimensions'),
  cooling: T('Chladenie a previsy', 'Cooling & overhangs'),
};

export const PROBLEMS = [
  {
    id: 'stringing', cat: 'surface', art: ART.stringing, cal: 'retraction', glossary: 'Ťahanie vlasov',
    title: T('Ťahanie vlákien (stringing)', 'Stringing'),
    symptom: T('Tenké vlákna alebo „pavučina“ medzi časťami modelu.', 'Thin hairs or “cobwebs” between parts of the model.'),
    causes: T(['Vlhký filament (najmä PETG, PA, TPU)', 'Príliš vysoká teplota trysky', 'Krátka alebo pomalá retrakcia', 'Dlhé presuny nad prázdnom'], ['Wet filament (especially PETG, PA, TPU)', 'Nozzle temperature too high', 'Short or slow retraction', 'Long travel moves over open space']),
    fixes: [
      F('hardware', T('AMS 2 Pro / sušička', 'AMS 2 Pro / dryer'), T('Sušenie filamentu', 'Filament drying'), T('Vysuš cievku – najčastejšia príčina (AMS 2 Pro: PLA 45 °C / 12 h, PETG 65 °C / 8 h; viac v Nástroje → Sušenie).', 'Dry the spool – the most common cause (AMS 2 Pro: PLA 45 °C / 12 h, PETG 65 °C / 8 h; see Tools → Drying).')),
      F('filament', 'Filament → Nozzle temperature', 'Other layers', T('Zníž o 5–10 °C (nie pod spodnú hranicu materiálu).', 'Lower by 5–10 °C (not below the material minimum).'), 'nozzle_temperature'),
      F('filament', 'Setting Overrides → Retraction', 'Length', T('Zvýš po 0,2 mm (priamy extrudér bežne 0,4–1,2 mm) – použi test retrakcie.', 'Increase in 0.2 mm steps (direct drive usually 0.4–1.2 mm) – run the retraction test.'), 'retraction_length'),
      F('filament', 'Setting Overrides → Retraction', 'Wipe while retracting', T('Zapni.', 'Enable.'), 'wipe'),
      F('process', 'Quality → Walls', 'Avoid crossing wall', T('Zapni – presuny pôjdu cez model, nie cez vzduch.', 'Enable – travels stay inside the model.'), 'reduce_crossing_wall'),
      F('process', 'Speed → Travel speed', 'Travel', T('Ponechaj vysoké (≥ 500 mm/s).', 'Keep high (≥ 500 mm/s).'), 'travel_speed'),
    ],
  },
  {
    id: 'topSurface', cat: 'surface', art: ART.topSurface, cal: 'flow', glossary: 'Žehlenie',
    title: T('Zlá vrchná plocha (medzery, „vankúšiky“, drsnosť)', 'Poor top surface (gaps, pillowing, roughness)'),
    symptom: T('Na vrchu sú medzery medzi čiarami, hrbolčeky alebo matné nerovné miesta.', 'Gaps between top lines, bumps or rough uneven areas on top.'),
    causes: T(['Nesprávny prietok (flow ratio)', 'Málo vrchných vrstiev nad riedkou výplňou', 'Príliš rýchla vrchná plocha', 'Slabé chladenie'], ['Wrong flow ratio', 'Too few top layers over sparse infill', 'Top surface printed too fast', 'Weak cooling']),
    fixes: [
      F('filament', 'Filament → Flow ratio', 'Flow ratio', T('Najprv sprav kalibráciu prietoku – jeden test vyrieši väčšinu problémov vrchnej plochy.', 'Run the flow rate calibration first – one test fixes most top-surface issues.'), 'filament_flow_ratio'),
      F('process', 'Quality → Advanced', 'Top surface flow ratio', T('Jemné doladenie len vrchu: 0,95–1,05 (pri medzerách zvýš, pri hrboľatom povrchu zníž).', 'Fine-tune the top only: 0.95–1.05 (raise for gaps, lower for a lumpy surface).'), 'top_solid_infill_flow_ratio'),
      F('process', 'Strength → Top/bottom shells', 'Top shell layers', T('Aspoň 4–5 vrstiev (alebo Top shell thickness ≥ 0,8 mm).', 'At least 4–5 layers (or top shell thickness ≥ 0.8 mm).'), 'top_shell_layers'),
      F('process', 'Strength → Top/bottom shells', 'Top surface pattern', T('Monotonic line pre rovnomerný lesk.', 'Monotonic line for an even finish.'), 'top_surface_pattern'),
      F('process', 'Speed → Other layers speed', 'Top surface', T('Zníž na 100–150 mm/s.', 'Reduce to 100–150 mm/s.'), 'top_surface_speed'),
      F('process', 'Quality → Ironing', 'Ironing Type', T('Top surfaces – vyhladí vrch (dlhšia tlač).', 'Top surfaces – smooths the top (longer print).'), 'ironing_type'),
    ],
  },
  {
    id: 'underExtrusion', cat: 'extrusion', art: ART.underExtrusion, cal: 'mvs', glossary: 'Podextrúzia / nadextrúzia',
    title: T('Podextrúzia (chýbajúci materiál)', 'Under-extrusion'),
    symptom: T('Tenké, prerušované čiary, diery v stenách, slabé diely.', 'Thin, broken lines, holes in walls, weak parts.'),
    causes: T(['Rýchlosť prekračuje max. objemovú rýchlosť', 'Nízky flow ratio', 'Nízka teplota', 'Čiastočne upchatá tryska alebo špinavé kolieska extrudéra', 'Zamotaná cievka / veľký odpor v PTFE'], ['Speed exceeds max volumetric speed', 'Low flow ratio', 'Temperature too low', 'Partial clog or dirty extruder gears', 'Tangled spool / high PTFE friction']),
    fixes: [
      F('filament', 'Filament → Volumetric speed limitation', 'Max volumetric speed', T('Nastav podľa kalibrácie (bezpečne × 0,8) – obmedzí rýchlosť automaticky.', 'Set from calibration (safe × 0.8) – limits speed automatically.'), 'filament_max_volumetric_speed'),
      F('filament', 'Filament → Flow ratio', 'Flow ratio', T('Over kalibráciou prietoku.', 'Verify with flow rate calibration.'), 'filament_flow_ratio'),
      F('filament', 'Filament → Nozzle temperature', 'Other layers', T('Zvýš o 5–10 °C pri rýchlej tlači.', 'Raise by 5–10 °C for fast printing.'), 'nozzle_temperature'),
      F('hardware', T('Údržba', 'Maintenance'), T('Extrudér a hotend', 'Extruder and hotend'), T('Vyčisti kolieska extrudéra, sprav cold pull, skontroluj PTFE trubičky.', 'Clean extruder gears, do a cold pull, check PTFE tubes.')),
    ],
  },
  {
    id: 'overExtrusion', cat: 'extrusion', art: ART.overExtrusion, cal: 'flow', glossary: 'Podextrúzia / nadextrúzia',
    title: T('Nadextrúzia (prebytok materiálu)', 'Over-extrusion'),
    symptom: T('Hrubé steny, kvapky, zlé rozmery, hrubý a lesklý povrch.', 'Thick walls, blobs, oversized parts, rough shiny surface.'),
    causes: T(['Vysoký flow ratio', 'Nesprávny priemer filamentu v profile', 'Príliš široké čiary'], ['Flow ratio too high', 'Wrong filament diameter in the profile', 'Line width too wide']),
    fixes: [
      F('filament', 'Filament → Flow ratio', 'Flow ratio', T('Zníž podľa kalibrácie (bežne 0,92–0,98).', 'Lower per calibration (usually 0.92–0.98).'), 'filament_flow_ratio'),
      F('process', 'Quality → Advanced', 'Top surface flow ratio', T('Pri hrboľatom vrchu 0,95.', 'Use 0.95 for a lumpy top.'), 'top_solid_infill_flow_ratio'),
      F('process', 'Quality → Line width', 'Outer wall / Inner wall', T('Ponechaj 100–110 % priemeru trysky.', 'Keep 100–110 % of the nozzle diameter.')),
    ],
  },
  {
    id: 'warping', cat: 'adhesion', art: ART.warping, cal: 'temp', glossary: 'Deformácia (warping)',
    title: T('Deformácia – odliepanie rohov (warping)', 'Warping'),
    symptom: T('Rohy sa dvíhajú od podložky, spodok nie je rovný.', 'Corners lift off the plate, the bottom is not flat.'),
    causes: T(['Zmršťovanie materiálu (ABS, ASA, PA, PC)', 'Mastná podložka', 'Studený prievan / otvorené dvierka', 'Silné chladenie prvých vrstiev'], ['Material shrinkage (ABS, ASA, PA, PC)', 'Greasy build plate', 'Cold draft / open door', 'Strong cooling on first layers']),
    fixes: [
      F('hardware', T('Podložka', 'Build plate'), T('Umytie podložky', 'Wash the plate'), T('Umy horúcou vodou so saponátom; nedotýkaj sa plochy prstami.', 'Wash with hot water and detergent; avoid touching the surface.')),
      F('process', 'Others → Bed adhesion', 'Brim type / Brim width', T('Outer brim only, šírka 5–8 mm.', 'Outer brim only, width 5–8 mm.'), 'brim_type'),
      F('filament', 'Filament → Bed temperature', 'Other layers', T('Na hornú hranicu materiálu (ABS/ASA 90–100 °C).', 'To the material upper limit (ABS/ASA 90–100 °C).'), 'textured_plate_temp'),
      F('filament', 'Filament → Chamber temperature', 'Chamber temperature', T('H2S: ABS/ASA 50–60 °C, PC/PA až 65 °C; zatvor dvierka.', 'H2S: ABS/ASA 50–60 °C, PC/PA up to 65 °C; close the door.'), 'chamber_temperatures'),
      F('filament', 'Cooling', 'For the first … layers', T('Vypni ventilátor dielu pre prvé 3 vrstvy.', 'Turn the part fan off for the first 3 layers.'), 'close_fan_the_first_x_layers'),
    ],
  },
  {
    id: 'adhesion', cat: 'adhesion', art: ART.adhesion, cal: 'temp', glossary: 'Vyrovnanie podložky',
    title: T('Prvá vrstva nedrží', 'First layer does not stick'),
    symptom: T('Čiary sa odlepujú, krútia alebo ťahajú za tryskou.', 'Lines peel, curl or drag behind the nozzle.'),
    causes: T(['Mastná alebo poškodená podložka', 'Nízka teplota podložky', 'Príliš rýchla prvá vrstva', 'Nevyrovnaná podložka'], ['Greasy or damaged plate', 'Bed temperature too low', 'First layer too fast', 'Bed not levelled']),
    fixes: [
      F('hardware', T('Podložka', 'Build plate'), T('Umytie podložky', 'Wash the plate'), T('Saponát + horúca voda, potom IPA. Pri PETG na hladkom PEI použi lepidlo ako separátor.', 'Detergent + hot water, then IPA. For PETG on smooth PEI use glue as a release agent.')),
      F('process', 'Speed → Initial layer speed', 'Initial layer', T('Zníž na 30–50 mm/s.', 'Reduce to 30–50 mm/s.'), 'initial_layer_speed'),
      F('process', 'Quality → Layer height', 'Initial layer height', T('0,2–0,25 mm.', '0.2–0.25 mm.'), 'initial_layer_print_height'),
      F('filament', 'Filament → Bed temperature', 'Initial layer', T('O 5 °C vyššie ako ďalšie vrstvy.', '5 °C higher than other layers.')),
      F('printer', T('Pred tlačou', 'Before printing'), 'Bed leveling', T('Nechaj zapnuté vyrovnanie podložky pri odoslaní tlače.', 'Keep bed leveling enabled when sending the print.')),
    ],
  },
  {
    id: 'elephantFoot', cat: 'mechanics', art: ART.elephantFoot, cal: null, glossary: 'Slonia noha',
    title: T('Slonia noha', 'Elephant foot'),
    symptom: T('Spodné vrstvy sú širšie ako zvyšok dielu.', 'Bottom layers bulge wider than the rest.'),
    causes: T(['Prvá vrstva pritlačená na horúcu podložku', 'Vysoká teplota podložky', 'Ťažký model'], ['First layer squished on a hot bed', 'Bed temperature too high', 'Heavy model']),
    fixes: [
      F('process', 'Quality → Precision', 'Elephant foot compensation', T('0,1–0,2 mm.', '0.1–0.2 mm.'), 'elefant_foot_compensation'),
      F('filament', 'Filament → Bed temperature', 'Other layers', T('Zníž o 5 °C.', 'Lower by 5 °C.')),
      F('process', 'Others', T('Skosenie hrany v modeli', 'Chamfer in the model'), T('Pridaj 0,4 mm skosenie spodnej hrany v CAD.', 'Add a 0.4 mm bottom chamfer in CAD.')),
    ],
  },
  {
    id: 'layerSeparation', cat: 'strength', art: ART.layerSeparation, cal: 'temp', glossary: 'Delaminácia',
    title: T('Praskanie medzi vrstvami (delaminácia)', 'Layer separation'),
    symptom: T('Diel praská pozdĺž vrstiev, vrstvy sa dajú oddeliť.', 'The part cracks along layers, layers can be pulled apart.'),
    causes: T(['Nízka teplota trysky', 'Príliš silné chladenie', 'Studené okolie (ABS/ASA)', 'Príliš vysoká rýchlosť pre hotend'], ['Nozzle temperature too low', 'Too much cooling', 'Cold environment (ABS/ASA)', 'Speed too high for the hotend']),
    fixes: [
      F('filament', 'Filament → Nozzle temperature', 'Other layers', T('Zvýš o 5–10 °C.', 'Raise by 5–10 °C.'), 'nozzle_temperature'),
      F('filament', 'Cooling', 'Fan speed (min/max)', T('ABS/ASA 0–30 %, PETG 30–60 %.', 'ABS/ASA 0–30 %, PETG 30–60 %.'), 'fan_max_speed'),
      F('filament', 'Filament → Chamber temperature', 'Chamber temperature', T('H2S: vyhrievaj komoru, zatvor dvierka.', 'H2S: heat the chamber, close the door.'), 'chamber_temperatures'),
      F('filament', 'Filament → Volumetric speed limitation', 'Max volumetric speed', T('Zníž na bezpečnú hodnotu z kalibrácie.', 'Lower to the safe calibrated value.'), 'filament_max_volumetric_speed'),
    ],
  },
  {
    id: 'ghosting', cat: 'mechanics', art: ART.ghosting, cal: null, glossary: 'Ghosting / ringing',
    title: T('Vlnky za hranami (ghosting / ringing)', 'Ghosting / ringing'),
    symptom: T('Za ostrými rohmi a písmenami sa opakujú jemné vlnky.', 'Fine ripples repeat after sharp corners and letters.'),
    causes: T(['Vibrácie pri vysokom zrýchlení', 'Nestabilný stôl', 'Uvoľnené remene'], ['Vibrations at high acceleration', 'Wobbly table', 'Loose belts']),
    fixes: [
      F('printer', T('Kalibrácia tlačiarne', 'Printer calibration'), T('Kompenzácia vibrácií', 'Vibration compensation'), T('Spusti kalibráciu na displeji (Calibration → Vibration compensation).', 'Run the calibration on the screen (Calibration → Vibration compensation).')),
      F('process', 'Speed → Acceleration', 'Outer wall', T('Zníž na 3 000–5 000 mm/s².', 'Lower to 3,000–5,000 mm/s².'), 'outer_wall_acceleration'),
      F('process', 'Speed → Other layers speed', 'Outer wall', T('Zníž na 150–200 mm/s.', 'Lower to 150–200 mm/s.'), 'outer_wall_speed'),
      F('hardware', T('Umiestnenie', 'Placement'), T('Pevná podložka', 'Solid surface'), T('Postav tlačiareň na ťažký stabilný stôl; skontroluj napnutie remeňov.', 'Use a heavy stable table; check belt tension.')),
    ],
  },
  {
    id: 'layerShift', cat: 'mechanics', art: ART.layerShift, cal: null, glossary: 'Tlačová hlava',
    title: T('Posun vrstiev', 'Layer shift'),
    symptom: T('Časť modelu je posunutá v osi X alebo Y.', 'Part of the model is offset in X or Y.'),
    causes: T(['Hlava narazila do zdvihnutého okraja alebo podpory', 'Prekážka v pohybe (A1: kábel, stena za tlačiarňou)', 'Uvoľnený remeň'], ['Toolhead hit a curled edge or support', 'Obstruction (A1: cable, wall behind the printer)', 'Loose belt']),
    fixes: [
      F('process', 'Quality → Walls', 'Avoid crossing wall', T('Zapni.', 'Enable.'), 'reduce_crossing_wall'),
      F('filament', 'Setting Overrides → Retraction', 'Z hop when retract', T('0,4 mm (Z Hop Type: Spiral).', '0.4 mm (Z hop type: Spiral).'), 'z_hop'),
      F('hardware', 'A1', T('Voľný priestor', 'Clearance'), T('198 mm vzadu a 90 mm vpredu, kábel v menšom otvore organizéra.', '198 mm behind and 90 mm in front, cable in the smaller organizer hole.')),
      F('hardware', T('Údržba', 'Maintenance'), T('Remene', 'Belts'), T('Skontroluj napnutie podľa výzvy HMS.', 'Check tension when prompted by HMS.')),
    ],
  },
  {
    id: 'overhangCurl', cat: 'cooling', art: ART.overhangCurl, cal: null, glossary: 'Previs',
    title: T('Zvlnené alebo zdvihnuté previsy', 'Curling overhangs'),
    symptom: T('Okraje previsov sa krútia nahor, sú drsné alebo prepadnuté.', 'Overhang edges curl up, are rough or droop.'),
    causes: T(['Nedostatočné chladenie', 'Príliš strmý previs bez podpory', 'Vysoká rýchlosť na previsoch'], ['Insufficient cooling', 'Overhang too steep without support', 'High speed on overhangs']),
    fixes: [
      F('filament', 'Cooling', 'Fan speed for overhang', T('100 % (od Cooling overhang threshold 25 %).', '100 % (from cooling overhang threshold 25 %).'), 'overhang_fan_speed'),
      F('process', 'Speed → Overhang speed', 'Slow down for overhang', T('Zapni.', 'Enable.'), 'enable_overhang_speed'),
      F('process', 'Support', 'Type / Threshold angle', T('tree(auto), uhol 30–40°.', 'tree(auto), angle 30–40°.'), 'support_type'),
      F('filament', 'Cooling', 'Layer time', T('Slow printing down for better layer cooling: zapni, min. čas vrstvy 6–8 s.', 'Slow printing down for better layer cooling: on, min layer time 6–8 s.'), 'slow_down_layer_time'),
    ],
  },
  {
    id: 'bridge', cat: 'cooling', art: ART.bridge, cal: null, glossary: 'Previs',
    title: T('Prepadnuté mostíky', 'Sagging bridges'),
    symptom: T('Vodorovné premostenie sa prehýba alebo má visiace čiary.', 'Horizontal spans sag or have drooping lines.'),
    causes: T(['Príliš veľa materiálu na mostíku', 'Slabé chladenie', 'Príliš pomalý / rýchly mostík'], ['Too much material on the bridge', 'Weak cooling', 'Bridge too slow / too fast']),
    fixes: [
      F('process', 'Quality → Advanced', 'Bridge flow', T('0,85–0,95.', '0.85–0.95.'), 'bridge_flow'),
      F('process', 'Speed → Other layers speed', 'Bridge', T('25–50 mm/s.', '25–50 mm/s.'), 'bridge_speed'),
      F('filament', 'Cooling', 'Fan speed for overhang', T('100 %.', '100 %.'), 'overhang_fan_speed'),
    ],
  },
  {
    id: 'seam', cat: 'surface', art: ART.seam, cal: 'pa', glossary: 'Šev',
    title: T('Viditeľný šev a „pupienky“ (zits)', 'Visible seam and zits'),
    symptom: T('Zvislá čiara alebo body na mieste, kde vrstva začína a končí.', 'A vertical line or dots where each layer starts and ends.'),
    causes: T(['Nekalibrovaný Pressure Advance', 'Šev na viditeľnej strane', 'Kvapkanie pri retrakcii'], ['Pressure Advance not calibrated', 'Seam on a visible side', 'Oozing during retraction']),
    fixes: [
      F('filament', T('Kalibrácia dynamiky toku', 'Flow dynamics calibration'), 'Pressure advance (K)', T('Kalibruj a ulož hodnotu K v tlačiarni.', 'Calibrate and save the K value on the printer.')),
      F('process', 'Quality → Seam', 'Seam position', T('Aligned alebo Back – šev na zadnej strane.', 'Aligned or Back – seam on the rear side.'), 'seam_position'),
      F('process', 'Quality → Seam', 'Scarf seam type', T('Contour – šikmý (scarf) šev je takmer neviditeľný.', 'Contour – the scarf seam is nearly invisible.'), 'seam_slope_type'),
      F('filament', 'Setting Overrides → Retraction', 'Wipe while retracting', T('Zapni.', 'Enable.'), 'wipe'),
    ],
  },
  {
    id: 'zBanding', cat: 'strength', art: ART.zBanding, cal: null, glossary: 'Pohybová skrutka',
    title: T('Pruhy na stenách (Z-banding)', 'Z-banding'),
    symptom: T('Pravidelné vodorovné pruhy alebo vlnenie po výške dielu.', 'Regular horizontal bands or waves along the height.'),
    causes: T(['Suché alebo špinavé pohybové skrutky osi Z', 'Kolísanie teploty', 'Výška vrstvy nezodpovedá kroku osi Z'], ['Dry or dirty Z lead screws', 'Temperature fluctuation', 'Layer height not matching Z steps']),
    fixes: [
      F('hardware', T('Údržba', 'Maintenance'), T('Pohybové skrutky osi Z', 'Z lead screws'), T('Vyčisti a nanes mazací tuk (každé 3 mesiace).', 'Clean and grease (every 3 months).')),
      F('process', 'Quality → Layer height', 'Layer height', T('Používaj 0,08 / 0,12 / 0,16 / 0,2 / 0,24 / 0,28 mm.', 'Use 0.08 / 0.12 / 0.16 / 0.2 / 0.24 / 0.28 mm.')),
    ],
  },
  {
    id: 'moisture', cat: 'extrusion', art: ART.moisture, cal: null, glossary: 'Hygroskopickosť',
    title: T('Vlhký filament', 'Wet filament'),
    symptom: T('Praskanie a syčanie pri tlači, bublinky, drsný a matný povrch, veľa vlákien.', 'Popping and hissing, bubbles, rough dull surface, lots of stringing.'),
    causes: T(['Filament nasal vlhkosť zo vzduchu', 'Otvorená cievka bez vysúšadla'], ['Filament absorbed air moisture', 'Open spool without desiccant']),
    fixes: [
      F('hardware', 'AMS 2 Pro', T('Sušenie v AMS 2 Pro', 'Drying in the AMS 2 Pro'), T('PLA/PETG plne vysuší (do 65 °C); PA, PC, ABS len čiastočne – na tie AMS HT alebo sušička.', 'Fully dries PLA/PETG (up to 65 °C); PA, PC, ABS only partially – use an AMS HT or dryer.')),
      F('hardware', 'AMS HT', T('Sušenie v AMS HT (85 °C)', 'Drying in the AMS HT (85 °C)'), T('PA, PC, ABS/ASA, PVA, TPU for AMS vysuší naplno (napr. PA 85 °C / 12 h, PC 80 °C / 8 h). Zapoj napájací kábel aj 6-pin k tlačiarni; pri PVA sleduj kondenzáciu.', 'Fully dries PA, PC, ABS/ASA, PVA, TPU for AMS (e.g. PA 85 °C / 12 h, PC 80 °C / 8 h). Connect the power cord and the 6-pin cable to the printer; watch for condensation with PVA.')),
      F('hardware', T('Skladovanie', 'Storage'), T('Vysúšadlo', 'Desiccant'), T('Skladuj v uzavretom boxe s vysúšadlom, vlhkosť < 20 %.', 'Store sealed with desiccant, humidity < 20 %.')),
    ],
  },
  {
    id: 'dimensions', cat: 'mechanics', art: ART.dimensions, cal: 'flow', glossary: 'Šírka čiary',
    title: T('Nepresné rozmery a malé diery', 'Inaccurate dimensions, small holes'),
    symptom: T('Diery sú menšie, diely nesedia do seba.', 'Holes come out smaller, parts do not fit together.'),
    causes: T(['Nadextrúzia', 'Zmršťovanie materiálu', 'Chýbajúca kompenzácia'], ['Over-extrusion', 'Material shrinkage', 'No compensation set']),
    fixes: [
      F('process', 'Quality → Precision', 'X-Y hole compensation', T('+0,05 až +0,15 mm.', '+0.05 to +0.15 mm.'), 'xy_hole_compensation'),
      F('process', 'Quality → Precision', 'X-Y contour compensation', T('−0,05 až −0,1 mm pri tesných spojoch.', '−0.05 to −0.1 mm for tight fits.'), 'xy_contour_compensation'),
      F('process', 'Quality → Precision', 'Precise wall', T('Zapni.', 'Enable.'), 'precise_outer_wall'),
      F('filament', 'Filament → Flow ratio', 'Flow ratio', T('Over kalibráciou prietoku.', 'Verify with flow calibration.'), 'filament_flow_ratio'),
    ],
  },
  {
    id: 'spaghetti', cat: 'adhesion', art: ART.spaghetti, cal: null, glossary: 'Špagety',
    title: T('„Špagety“ – tlač do vzduchu', 'Spaghetti failure'),
    symptom: T('Model sa odlepil alebo spadol a tlačiareň tlačí chaotické slučky.', 'The model detached or fell and the printer extrudes loose loops.'),
    causes: T(['Slabá priľnavosť', 'Vysoký úzky model bez podpory', 'Náraz hlavy do deformovaného dielu'], ['Poor adhesion', 'Tall narrow model without support', 'Toolhead hit a warped part']),
    fixes: [
      F('printer', 'Bambu Handy / Studio', T('AI detekcia (Spaghetti detection)', 'AI spaghetti detection'), T('Zapni v nastaveniach tlačiarne – tlač sa pozastaví.', 'Enable in printer settings – the print pauses.')),
      F('process', 'Others → Bed adhesion', 'Brim type', T('Brim pre vysoké a úzke modely.', 'Use a brim for tall narrow models.'), 'brim_type'),
      F('process', 'Support', 'Type', T('Podpery alebo zmena orientácie modelu.', 'Add supports or reorient the model.'), 'support_type'),
    ],
  },
  {
    id: 'clog', cat: 'extrusion', art: ART.clog, cal: 'temp', glossary: 'Upchatie trysky',
    title: T('Upchatá tryska', 'Clogged nozzle'),
    symptom: T('Z trysky nič nevychádza alebo len málo, extrudér cvaká.', 'Nothing or very little comes out, the extruder clicks.'),
    causes: T(['Nečistota alebo prepálený materiál', 'Heat creep – PLA v teplej komore', 'Nízka teplota pre materiál'], ['Debris or burnt material', 'Heat creep – PLA in a warm chamber', 'Temperature too low for the material']),
    fixes: [
      F('hardware', T('Údržba', 'Maintenance'), 'Cold pull', T('Sprav cold pull, prípadne použi ihlu na upchatie.', 'Do a cold pull, or use the unclogging pin.')),
      F('printer', 'H2S', T('Dvierka a vrchné sklo', 'Door and top glass'), T('Pri PLA/PETG nechaj otvorený vrch alebo dvierka, aby komora neprehrievala.', 'For PLA/PETG open the top or door so the chamber does not overheat.')),
      F('filament', 'Filament → Nozzle temperature', 'Other layers', T('Drž sa rozsahu materiálu.', 'Stay within the material range.'), 'nozzle_temperature'),
    ],
  },
];

export const VIDEO_TIPS = [
  { title: 'How to fix low quality top surface with a single calibration test', author: 'printpal', url: 'https://youtube.com/shorts/pPk5JG7f_m8', problem: 'topSurface' },
  { title: 'Filament Calibration Masterclass – 95% do it wrong!', author: 'Factorian Designs', url: 'https://youtu.be/gVU5If1VsAM', problem: null },
];
