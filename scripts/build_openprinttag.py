"""Distill the OpenPrintTag material database (MIT, Prusa Research) into a compact JSON.

Usage: python3 scripts/build_openprinttag.py <path-to-openprinttag-database> data/openprinttag.json
Source: https://github.com/OpenPrintTag/openprinttag-database
"""
import glob, json, os, sys
import yaml

src, out = sys.argv[1], sys.argv[2]
data = os.path.join(src, 'data')

brands = {}
for f in sorted(glob.glob(os.path.join(data, 'brands', '*.yaml'))):
    d = yaml.safe_load(open(f, encoding='utf-8'))
    brands[d['slug']] = {'s': d['slug'], 'n': d['name'], 'c': d.get('countries_of_origin') or []}

# Package diameters per material (1.75 / 2.85).
diam = {}
for f in glob.glob(os.path.join(data, 'material-packages', '*', '*.yaml')):
    d = yaml.safe_load(open(f, encoding='utf-8'))
    m = (d.get('material') or {}).get('slug')
    if m and d.get('filament_diameter'):
        diam.setdefault(m, set()).add(float(d['filament_diameter']))

tag_index, tags = {}, []
def tag_id(t):
    if t not in tag_index:
        tag_index[t] = len(tags)
        tags.append(t)
    return tag_index[t]

brand_slugs = sorted(brands)
bidx = {s: i for i, s in enumerate(brand_slugs)}
FIELDS = ['b', 'slug', 'name', 'type', 'color', 'tags', 'tMin', 'tMax', 'bMin', 'bMax', 'cMin', 'cMax', 'dryT', 'dryH', 'shoreA', 'shoreD', 'density', 'diam', 'url', 'photo']
rows = []
for f in sorted(glob.glob(os.path.join(data, 'materials', '*', '*.yaml'))):
    d = yaml.safe_load(open(f, encoding='utf-8'))
    if d.get('class') != 'FFF':
        continue
    b = d['brand']['slug']
    if b not in bidx:
        continue
    p = d.get('properties') or {}
    color = ((d.get('primary_color') or {}).get('color_rgba') or '')[:7] or None
    photo = None
    for ph in d.get('photos') or []:
        u = ph.get('url') or ''
        if u.startswith('https://files.openprinttag.org/'):
            photo = u.rsplit('/', 1)[-1]
            break
    cmin = p.get('min_chamber_temperature', p.get('chamber_temperature'))
    cmax = p.get('max_chamber_temperature', p.get('chamber_temperature'))
    dry_h = round(p['drying_time'] / 60, 1) if p.get('drying_time') else None
    rows.append([
        bidx[b], d['slug'], d['name'], d.get('type') or d.get('abbreviation') or '', color,
        [tag_id(t) for t in d.get('tags') or []] or None,
        p.get('min_print_temperature'), p.get('max_print_temperature'),
        p.get('min_bed_temperature'), p.get('max_bed_temperature'), cmin, cmax,
        p.get('drying_temperature'), dry_h, p.get('hardness_shore_a'), p.get('hardness_shore_d'),
        p.get('density'), sorted(diam.get(d['slug'], [])) or None, d.get('url'), photo,
    ])

manifest = yaml.safe_load(open(os.path.join(data, 'manifest.yaml')))
result = {
    'source': 'https://github.com/OpenPrintTag/openprinttag-database',
    'license': 'MIT, Copyright 2025 Prusa Research a.s.',
    'lastModified': manifest.get('last_modified'),
    'fields': FIELDS,
    'tags': tags,
    'brands': [brands[s] for s in brand_slugs],
    'materials': rows,
}
with open(out, 'w', encoding='utf-8') as fh:
    json.dump(result, fh, ensure_ascii=False, separators=(',', ':'))
print(f'{len(brand_slugs)} brands, {len(rows)} materials, {len(tags)} tags -> {out} ({os.path.getsize(out)//1024} kB)')
