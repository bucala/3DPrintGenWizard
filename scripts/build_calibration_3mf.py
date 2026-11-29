"""Generate Bambu Studio flow-rate calibration projects (.3mf) with the real Bambu Studio CLI.

For every printer x nozzle a 20 mm cube is set up for the exact flow-rate method:
spiral vase, 1 wall, 0 top / 3 bottom layers, 0 % infill, line width = nozzle diameter.
The filament defaults to Generic PLA – the user picks their own filament preset in Bambu Studio.

Usage (Bambu Studio flatpak installed, D-Bus running):
  python3 scripts/build_calibration_3mf.py <BambuStudio profiles/BBL dir> assets/calibration
"""
import json, os, subprocess, sys, tempfile, struct

profiles, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)

def load(kind, name):
    with open(os.path.join(profiles, kind, name + '.json'), encoding='utf-8') as f:
        return json.load(f)

def resolve(kind, name):
    chain, d = [], load(kind, name)
    chain.append(d)
    while d.get('inherits'):
        d = load(kind, d['inherits'])
        chain.append(d)
    out = {}
    for x in reversed(chain):
        out.update(x)
    out.pop('inherits', None)
    out['name'] = name
    out['from'] = 'system'
    return out

def cube_stl(path, s=20.0):
    v = [(0,0,0),(s,0,0),(s,s,0),(0,s,0),(0,0,s),(s,0,s),(s,s,s),(0,s,s)]
    f = [(0,2,1),(0,3,2),(4,5,6),(4,6,7),(0,1,5),(0,5,4),(1,2,6),(1,6,5),(2,3,7),(2,7,6),(3,0,4),(3,4,7)]
    with open(path, 'wb') as fh:
        fh.write(b'3DPrintGenWizard flow cube'.ljust(80, b' '))
        fh.write(struct.pack('<I', len(f)))
        for a, b, c in f:
            fh.write(struct.pack('<3f', 0, 0, 0))
            for p in (v[a], v[b], v[c]):
                fh.write(struct.pack('<3f', *p))
            fh.write(b'\0\0')

PROC = {'0.2': '0.10mm Standard', '0.4': '0.20mm Standard', '0.6': '0.30mm Standard', '0.8': '0.40mm Standard'}
work = tempfile.mkdtemp(dir=os.path.expanduser('~'))
stl = os.path.join(work, 'flow-cube.stl')
cube_stl(stl)
for printer in ['H2S', 'A1']:
    for nz, proc in PROC.items():
        mname = f'Bambu Lab {printer} {nz} nozzle'
        pname = f'{proc} @BBL {printer}' + ('' if nz == '0.4' else f' {nz} nozzle')
        fname = f'Generic PLA @BBL {printer}' + (' 0.2 nozzle' if nz == '0.2' else '')
        machine = resolve('machine', mname)
        process = resolve('process', pname)
        lw = nz
        process.update({
            'spiral_mode': '1', 'wall_loops': '1', 'top_shell_layers': '0', 'bottom_shell_layers': '3',
            'sparse_infill_density': '0%', 'line_width': lw, 'outer_wall_line_width': lw, 'inner_wall_line_width': lw,
            'top_surface_line_width': lw, 'sparse_infill_line_width': lw, 'internal_solid_infill_line_width': lw,
            'initial_layer_line_width': lw, 'name': f'Flow cube – {pname}', 'print_settings_id': f'Flow cube – {pname}',
        })
        filament = resolve('filament', fname)
        files = {}
        for key, cfg in [('machine', machine), ('process', process), ('filament', filament)]:
            files[key] = os.path.join(work, f'{key}-{printer}-{nz}.json')
            with open(files[key], 'w', encoding='utf-8') as fh:
                json.dump(cfg, fh, indent=1)
        target = f'flow-cube-{printer}-{nz}.3mf'
        cmd = ['dbus-run-session', '--', 'xvfb-run', '-a', 'flatpak', 'run', '--filesystem=host', '--command=bambu-studio',
               'com.bambulab.BambuStudio', '--debug', '1',
               '--load-settings', f"{files['machine']};{files['process']}", '--load-filaments', files['filament'],
               '--export-3mf', target, '--outputdir', work, stl]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        src = os.path.join(work, target)
        if not os.path.exists(src):
            print('FAILED', target, r.stdout[-800:], r.stderr[-800:])
            sys.exit(1)
        os.replace(src, os.path.join(out_dir, target))
        print('OK', target, os.path.getsize(os.path.join(out_dir, target)) // 1024, 'kB')
