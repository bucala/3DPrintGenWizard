// Komunitné odporúčania nastavení tlačiarne a komunitné tlačové (procesné) profily pre Bambu Lab H2S a A1.
// Nie sú to oficiálne nastavenia Bambu Lab – každé odporúčanie uvádza zdroj (test, návod alebo diskusiu), z ktorého vychádza.
// Procesné profily sa exportujú ako používateľský preset Bambu Studio, ktorý dedí z oficiálneho systémového profilu.

const T = (sk, en) => ({ sk, en });

export const COMMUNITY_SOURCES = {
  cnckWidth: { label: 'CNC Kitchen – Extrusion Width vs Strength and Quality', url: 'https://www.cnckitchen.com/blog/the-effect-of-extrusion-width-on-strength-and-quality-of-3d-prints' },
  cnckNozzle: { label: 'CNC Kitchen – Big nozzles: how do they make your 3D prints stronger?', url: 'https://www.cnckitchen.com/blog/big-nozzles-how-do-they-make-your-3d-prints-stronger' },
  cnckGradient: { label: 'CNC Kitchen – Gradient Infill for 3D Prints', url: 'https://www.cnckitchen.com/blog/gradient-infill-for-3d-prints' },
  cnckChamber: { label: 'CNC Kitchen – Does a heated chamber make your 3D prints stronger?', url: 'https://www.cnckitchen.com/blog/does-a-heated-chamber-make-your-3d-prints-stronger' },
  cnckPetg: { label: 'CNC Kitchen – Transparent FDM 3D prints are clearly stronger', url: 'https://www.cnckitchen.com/blog/transparent-fdm-3d-prints-are-clearly-stronger' },
  cnckPc: { label: 'CNC Kitchen – Prusament PC Blend review', url: 'https://www.cnckitchen.com/blog/prusament-pc-blend-review' },
  cnckPctg: { label: 'CNC Kitchen – Essentium PCTG review', url: 'https://www.cnckitchen.com/blog/essentium-pctg-review' },
  ellis: { label: 'Ellis’ Print Tuning Guide', url: 'https://ellis3dp.com/Print-Tuning-Guide/articles/index_tuning.html' },
  sparklabA1: { label: 'SparkLab (UNBC) – Tips to avoid model collapse on the A1 series', url: 'https://sparklab.unbc.ca/?p=672' },
  forumHeight: { label: 'Bambu Lab Forum – Slow down by height feedback', url: 'https://forum.bambulab.com/t/slow-down-by-height-feedback-very-useful-crazy-broken-defaults/201790' },
  forumAccel: { label: 'Bambu Lab Forum – Acceleration settings', url: 'https://forum.bambulab.com/t/acceleration-settings/106534' },
  mwA1: { label: 'MakerWorld – Print profile – Bambu Lab A1 (komunitný profil)', url: 'https://makerworld.com/models/3206359' },
  mwGuide: { label: 'MakerWorld – Print quality guide for A1, A1 mini, P1S, X1C', url: 'https://makerworld.com/models/536929' },
};

/**
 * Komunitné odporúčania nastavení podľa tlačiarne.
 * settings: [cesta v Bambu Studio, parameter, odporúčaná hodnota]
 */
export const PRINTER_TIPS = [
  {
    id: 'strength', printers: ['H2S', 'A1'], icon: 'fitness_center',
    title: T('Pevné funkčné diely: steny a šírka dráh pred výplňou', 'Strong functional parts: walls and line width before infill'),
    why: T('V testoch CNC Kitchen pridávali pevnosť najmä steny a materiál navyše (viac obvodov, širšie dráhy). Háčik s 2 obvodmi pri 200 % šírke dráhy bol takmer dvakrát pevnejší ako referencia pri rovnakom čase tlače; samotné zvyšovanie výplne pomáha menej efektívne.',
      'In CNC Kitchen’s tests strength came mainly from walls and extra material (more perimeters, wider lines). A hook with 2 perimeters at 200 % line width was almost twice as strong as the reference in the same print time; raising infill alone is less efficient.'),
    settings: [
      [T('Pevnosť → Steny', 'Strength → Walls'), 'Wall loops', '4'],
      [T('Kvalita → Šírka dráhy', 'Quality → Line width'), 'Inner wall', '0.6 mm (≈ 150 %)'],
      [T('Pevnosť → Výplň', 'Strength → Infill'), 'Sparse infill density', '20–25 %'],
    ],
    sources: ['cnckWidth', 'cnckNozzle', 'cnckGradient'],
  },
  {
    id: 'chamber', printers: ['H2S'], icon: 'heat',
    title: T('ABS, ASA, PC: zatvorená a vyhriata komora', 'ABS, ASA, PC: closed and heated chamber'),
    why: T('CNC Kitchen nameral pri ABS/PC vyššiu pevnosť medzi vrstvami s každým stupňom teploty komory: 65 % pevnosti pri izbovej teplote, 72 % v pasívne vyhriatej komore a 77 % pri 65 °C. H2S má aktívny ohrev komory do 65 °C.',
      'CNC Kitchen measured better ABS/PC layer adhesion with every degree of chamber temperature: 65 % of reference strength at room temperature, 72 % in a passively heated chamber and 77 % at 65 °C. The H2S heats its chamber actively up to 65 °C.'),
    settings: [
      [T('Filament → Teplota komory', 'Filament → Chamber temperature'), 'Chamber temperature', '60–65 °C'],
      [T('Filament → Chladenie', 'Filament → Cooling'), 'Fan speed', T('čo najnižšie (PC: minimum)', 'as low as possible (PC: minimum)')],
    ],
    sources: ['cnckChamber', 'cnckPc'],
  },
  {
    id: 'petgFan', printers: ['H2S', 'A1'], icon: 'mode_fan',
    title: T('PETG a PCTG: približne 30 % chladenia', 'PETG and PCTG: about 30 % part cooling'),
    why: T('Pri PETG CNC Kitchen dosiahol s 30 % chladením 93 % pevnosti medzi vrstvami; úplne bez ventilátora boli diely priehľadnejšie, ale slabšie. Pri PCTG bez chladenia vyzerali výtlačky zle, 30 % bolo dobrým kompromisom.',
      'With PETG, CNC Kitchen reached 93 % layer adhesion at 30 % cooling; with no fan at all parts were clearer but weaker. For PCTG no cooling looked bad and 30 % was a good compromise.'),
    settings: [[T('Filament → Chladenie', 'Filament → Cooling'), 'Fan min / max', '30 %']],
    sources: ['cnckPetg', 'cnckPctg'],
  },
  {
    id: 'tall', printers: ['A1'], icon: 'height',
    title: T('Vysoké a štíhle modely na A1: nižšie zrýchlenie', 'Tall and slender models on the A1: lower acceleration'),
    why: T('A1 pohybuje podložkou v osi Y, takže pri vysokom zrýchlení sa vysoké modely rozkývu alebo prevrátia. SparkLab (UNBC) odporúča zrýchlenie pod 3000 mm/s² a presuny pod 400 mm/s; v diskusii na fóre Bambu Lab používatelia uvádzajú pri štíhlych modeloch približne 1000 mm/s².',
      'The A1 moves its bed in Y, so high acceleration makes tall models wobble or topple. SparkLab (UNBC) recommends acceleration below 3000 mm/s² and travel below 400 mm/s; users on the Bambu Lab forum mention about 1000 mm/s² for slender models.'),
    settings: [
      [T('Rýchlosť → Zrýchlenie', 'Speed → Acceleration'), 'Normal printing / Outer wall / Travel', '≤ 3000 mm/s² (štíhle: ~1000)'],
      [T('Rýchlosť', 'Speed'), 'Travel', '≤ 400 mm/s'],
    ],
    sources: ['sparklabA1', 'forumHeight', 'forumAccel'],
  },
  {
    id: 'order', printers: ['H2S', 'A1'], icon: 'checklist',
    title: T('Kalibrácia v správnom poradí', 'Calibrate in the right order'),
    why: T('Ellis’ Print Tuning Guide odporúča ladiť postupne: prvá vrstva, potom pressure advance, potom prietok (extrusion multiplier), až potom chladenie a retrakcie. Rovnaké poradie používa Kalibrácia v tejto aplikácii.',
      'Ellis’ Print Tuning Guide tunes step by step: first layer, then pressure advance, then flow (extrusion multiplier), then cooling and retraction. The Calibration page in this app follows the same order.'),
    settings: [],
    sources: ['ellis'],
  },
];

/** Ďalšie komunitné profily na MakerWorld (neoverené touto aplikáciou – pred použitím si prečítaj popis profilu). */
export const COMMUNITY_LINKS = { A1: ['mwA1', 'mwGuide'], H2S: [] };

/**
 * Komunitné procesné profily – používateľský preset Bambu Studio dediaci z oficiálneho profilu „0.20mm Standard“.
 * vec: kľúče, ktoré má Bambu Studio ako pole (hodnota pre každý variant extrudéra tlačiarne).
 */
export const PROCESS_PROFILES = [
  {
    id: 'strength', printers: ['H2S', 'A1'], base: '0.20mm Standard',
    name: T('Pevnosť – viac stien a širšie dráhy', 'Strength – more walls and wider lines'),
    desc: T('Funkčné diely: 4 steny, vnútorné steny 0,6 mm, výplň 25 %. Odvodené z testov CNC Kitchen (nie je to oficiálny profil CNC Kitchen).',
      'Functional parts: 4 walls, 0.6 mm inner walls, 25 % infill. Derived from CNC Kitchen’s tests (not an official CNC Kitchen profile).'),
    set: { wall_loops: '4', inner_wall_line_width: '0.6', outer_wall_line_width: '0.45', sparse_infill_line_width: '0.5', sparse_infill_density: '25%', top_shell_layers: '5', bottom_shell_layers: '4' },
    vec: {},
    sources: ['cnckWidth', 'cnckNozzle'],
  },
  {
    id: 'tall', printers: ['A1'], base: '0.20mm Standard',
    name: T('Vysoké modely – nižšie zrýchlenie (A1)', 'Tall models – lower acceleration (A1)'),
    desc: T('Zrýchlenie 3000 mm/s² a presuny 400 mm/s proti rozkývaniu vysokých modelov na pohyblivej podložke. Podľa SparkLab (UNBC) a diskusie na fóre Bambu Lab.',
      '3000 mm/s² acceleration and 400 mm/s travel against wobbling of tall models on the moving bed. Based on SparkLab (UNBC) and the Bambu Lab forum.'),
    set: {},
    vec: { default_acceleration: '3000', outer_wall_acceleration: '3000', travel_acceleration: '3000', travel_speed: '400' },
    sources: ['sparklabA1', 'forumHeight'],
  },
];

// Počet variantov extrudéra v oficiálnych procesných profiloch (A1: 1, H2S: 3 – Bambu Studio 2.9).
const VARIANTS = { A1: 1, H2S: 3 };

/** Používateľský procesný preset pre Bambu Studio (Import → Import Configs). */
export function buildProcessPreset(profile, printerId, lang = 'sk', appVersion = '') {
  const n = VARIANTS[printerId] || 1;
  const name = `${profile.name[lang] || profile.name.sk} @${printerId} (3DPGW)`.replace(/[–]/g, '-');
  const preset = {
    type: 'process',
    name,
    inherits: `${profile.base} @BBL ${printerId}`,
    from: 'User',
    is_custom_defined: '0',
    version: '2.9.0.0',
    compatible_printers: [`Bambu Lab ${printerId} 0.4 nozzle`],
    ...profile.set,
  };
  for (const [k, v] of Object.entries(profile.vec)) preset[k] = Array(n).fill(v);
  preset.notes = `3D Print Gen Wizard ${appVersion} – ${profile.desc[lang] || profile.desc.sk}`;
  return preset;
}
