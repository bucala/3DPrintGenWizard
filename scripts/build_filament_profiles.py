"""Zostaví data/filament-profiles.json – parametre tlače k databáze filamentov z troch zdrojov:

  1. OFICIÁLNE  – systémové presety Bambu Studio (Bambu Lab a výrobcovia, ktorí ich dodali do Bambu Studio),
                  zvlášť pre Bambu Lab H2S a A1 (tryska 0,4 mm). Generické presety „Generic …“ pre typ materiálu.
  2. KOMUNITA   – knižnica filamentov OrcaSlicer (OrcaFilamentLibrary, profily prispievané komunitou a výrobcami).
  3. KOMUNITA   – SpoolmanDB (komunitná databáza filamentov, MIT).

Údaje výrobcu z OpenPrintTag (teploty, sušenie) ostávajú v data/openprinttag.json.
Preberajú sa len číselné parametre (fakty) s uvedením zdroja. Výsledný súbor je kvôli presetom Bambu Studio
a OrcaSlicer (AGPL-3.0) vedený pod AGPL-3.0, údaje SpoolmanDB pod MIT – pozri THIRD_PARTY_NOTICES.md.

Použitie:
  python3 -I scripts/build_filament_profiles.py <BambuStudio profiles/BBL> <OrcaSlicer resources/profiles/OrcaFilamentLibrary> <SpoolmanDB> data/openprinttag.json data/filament-profiles.json [bambu_studio_version]
"""
import glob, json, os, re, sys, unicodedata
from datetime import date

bbl_dir, orca_dir, spool_dir, opt_path, out_path = sys.argv[1:6]
bs_version = sys.argv[6] if len(sys.argv) > 6 else ''

opt = json.load(open(opt_path, encoding='utf-8'))
opt_brands = {b['s']: b['n'] for b in opt['brands']}


def norm(s):
    s = re.sub(r'[™®©]', '', str(s))
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9+]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def brand_key(s):
    return re.sub(r'[^a-z0-9]', '', norm(s))


brand_index = {}
for slug, name in opt_brands.items():
    brand_index[brand_key(slug)] = slug
    brand_index[brand_key(name)] = slug
brand_index.update({'bambu': 'bambulab', 'bambulab': 'bambulab', 'polylite': 'polymaker', 'polyterra': 'polymaker', 'jayo': 'jayo'})


def find_brand(name):
    return brand_index.get(brand_key(name))


def first_num(v):
    if isinstance(v, list):
        v = next((x for x in v if x not in ('', 'nil', None)), None)
    try:
        x = float(str(v).rstrip('%'))
        return int(x) if x.is_integer() else round(x, 3)
    except (TypeError, ValueError):
        return None


def load_tree(root):
    """name -> json pre všetky profily v strome (kvôli dedeniu cez „inherits“)."""
    out = {}
    for f in glob.glob(os.path.join(root, '**', '*.json'), recursive=True):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        if isinstance(d, dict) and d.get('name'):
            out[d['name']] = d
    return out


def resolve(tree, name):
    chain, seen = [], set()
    while name and name in tree and name not in seen:
        seen.add(name)
        d = tree[name]
        chain.append(d)
        name = d.get('inherits')
    r = {}
    for d in reversed(chain):
        r.update(d)
    return r


def params(r):
    """Kompaktné tlačové parametre z vyriešeného presetu."""
    p = {
        't': [first_num(r.get('nozzle_temperature_range_low')), first_num(r.get('nozzle_temperature_range_high'))],
        'tp': first_num(r.get('nozzle_temperature')),
        't0': first_num(r.get('nozzle_temperature_initial_layer')),
        'bed': {k: first_num(r.get(src)) for k, src in [('tex', 'textured_plate_temp'), ('hot', 'hot_plate_temp'), ('cool', 'cool_plate_temp'), ('eng', 'eng_plate_temp'), ('sup', 'supertack_plate_temp')]},
        'mvs': first_num(r.get('filament_max_volumetric_speed')),
        'fl': first_num(r.get('filament_flow_ratio')),
        'pa': first_num(r.get('pressure_advance')) if str((r.get('enable_pressure_advance') or ['0'])[0]) == '1' else None,
        'fan': [first_num(r.get('fan_min_speed')), first_num(r.get('fan_max_speed'))],
        'ch': first_num(r.get('chamber_temperatures') or r.get('chamber_temperature')),
        'soft': first_num(r.get('temperature_vitrification')),
        'den': first_num(r.get('filament_density')),
        'ret': first_num(r.get('filament_retraction_length')),
    }
    p['bed'] = {k: v for k, v in p['bed'].items() if v}
    if not any(p['t']):
        p.pop('t')
    if not any(p['fan']):
        p.pop('fan')
    return {k: v for k, v in p.items() if v not in (None, {}, [None, None], 0) or k == 'fan'}


profiles = []

# ---------- 1. Bambu Studio (oficiálne) ----------
bbl_tree = load_tree(os.path.join(bbl_dir, 'filament'))
products = {}
for name in bbl_tree:
    m = re.match(r'^(.*) @BBL (H2S|A1)$', name)  # tryska 0,4 mm (bez prípony „x nozzle“)
    if m:
        products.setdefault(m.group(1), {})[m.group(2)] = name
for prod, per in sorted(products.items()):
    entry = {'s': 'bbl', 'n': prod}
    for pid, pname in per.items():
        r = resolve(bbl_tree, pname)
        entry[pid] = params(r)
        entry['v'] = (r.get('filament_vendor') or [''])[0]
        entry['ty'] = (r.get('filament_type') or [''])[0]
    if prod.startswith('Generic '):
        entry['g'] = norm(prod[len('Generic '):])
        entry['v'] = 'Bambu Lab (Generic)'
    else:
        first, rest = prod.split(' ', 1)
        brand = find_brand(first) or find_brand(entry.get('v', ''))
        # „Bambu PLA Basic“ → „pla basic“; „PolyLite PLA“ → „polylite pla“ (názov produktovej rady ostáva)
        p = rest if first.lower() in ('bambu', 'overture', 'esun') else prod
        entry['k'] = {'b': brand, 'p': norm(p)}
    profiles.append(entry)

# ---------- 2. OrcaSlicer knižnica (komunita) ----------
orca_tree = load_tree(orca_dir)
for f in sorted(glob.glob(os.path.join(orca_dir, 'filament', '*', '* @System.json'))):
    vendor_dir = os.path.basename(os.path.dirname(f))
    if vendor_dir in ('base', 'Bambu'):
        continue  # Bambu Lab pokrývajú oficiálne presety
    d = json.load(open(f, encoding='utf-8'))
    name = d['name'].replace(' @System', '')
    r = resolve(orca_tree, d['name'])
    brand = find_brand(vendor_dir) or find_brand((r.get('filament_vendor') or [''])[0])
    if not brand:
        continue
    p = name[len(vendor_dir):].strip() if name.lower().startswith(vendor_dir.lower()) else name
    profiles.append({'s': 'orca', 'n': name, 'v': (r.get('filament_vendor') or [vendor_dir])[0], 'ty': (r.get('filament_type') or [''])[0],
                     'k': {'b': brand, 'p': norm(p)}, 'all': params(r)})

# ---------- 3. SpoolmanDB (komunita) ----------
spoolman = []
for f in sorted(glob.glob(os.path.join(spool_dir, 'filaments', '*.json'))):
    d = json.load(open(f, encoding='utf-8'))
    brand = find_brand(d.get('manufacturer', ''))
    if not brand:
        continue
    for fl in d.get('filaments', []):
        if 1.75 not in (fl.get('diameters') or [1.75]):
            continue
        p = norm(re.sub(r'\{[^}]*\}', ' ', fl.get('name', '')))
        e = {'v': d['manufacturer'], 'n': re.sub(r'\s*\{[^}]*\}\s*', ' ', fl.get('name', '')).strip() or fl.get('material'), 'mt': fl.get('material'), 'k': {'b': brand, 'p': p}}
        t = fl.get('extruder_temp_range') or ([fl['extruder_temp']] * 2 if fl.get('extruder_temp') else None)
        b = fl.get('bed_temp_range') or ([fl['bed_temp']] * 2 if fl.get('bed_temp') else None)
        if t: e['t'] = t
        if b: e['b'] = b
        if fl.get('density'): e['d'] = fl['density']
        if 't' in e or 'b' in e:
            key = json.dumps([e['k'], e['mt'], e.get('t'), e.get('b')], sort_keys=True)
            if key not in {json.dumps([x['k'], x['mt'], x.get('t'), x.get('b')], sort_keys=True) for x in spoolman[-30:]}:
                spoolman.append(e)

out = {
    'license': 'AGPL-3.0-only (Bambu Studio, OrcaSlicer) + MIT (SpoolmanDB) – see THIRD_PARTY_NOTICES.md',
    'generated': date.today().isoformat(),
    'sources': {
        'bbl': {'name': 'Bambu Studio – systémové presety', 'version': bs_version, 'url': 'https://github.com/bambulab/BambuStudio/tree/master/resources/profiles/BBL/filament', 'kind': 'official'},
        'orca': {'name': 'OrcaSlicer – OrcaFilamentLibrary', 'url': 'https://github.com/SoftFever/OrcaSlicer/tree/main/resources/profiles/OrcaFilamentLibrary', 'kind': 'community'},
        'spoolman': {'name': 'SpoolmanDB', 'url': 'https://github.com/Donkie/SpoolmanDB', 'license': 'MIT', 'kind': 'community'},
    },
    'profiles': profiles,
    'spoolman': spoolman,
}
json.dump(out, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f"profiles: {sum(p['s'] == 'bbl' for p in profiles)} Bambu Studio, {sum(p['s'] == 'orca' for p in profiles)} OrcaSlicer; spoolman: {len(spoolman)}; {os.path.getsize(out_path) // 1024} kB")
