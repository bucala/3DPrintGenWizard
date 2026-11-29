#!/usr/bin/env bash
# Overí exportované presety filamentu skutočným Bambu Studio CLI (flatpak com.bambulab.BambuStudio).
# Pre každý materiál × tlačiareň × trysku vygeneruje preset, slicuje 20 mm kocku a skontroluje hodnoty v G-code.
# Použitie: scripts/verify_bambu_studio.sh [pracovný adresár]
set -u
WORK=${1:-$HOME/bs-verify}
PROFILES=/app/share/BambuStudio/profiles/BBL  # cesta vo vnútri flatpak sandboxu
mkdir -p "$WORK"
node --input-type=module -e "
import { buildStudioPreset, cubeStl } from './js/engine.js';
import { STUDIO_PROFILES } from './js/studio-profiles.js';
import { writeFileSync } from 'node:fs';
const W = process.argv[1];
writeFileSync(W + '/cube.stl', Buffer.from(cubeStl(20)));
const list = [];
for (const [mat, byPrinter] of Object.entries(STUDIO_PROFILES))
  for (const [pid, byNozzle] of Object.entries(byPrinter))
    for (const nz of Object.keys(byNozzle)) {
      const p = buildStudioPreset({ printerId: pid, materialId: mat, nozzle: nz, name: 'Verify ' + mat, vendor: 'Verify',
        results: { temp: Number(byNozzle[nz].nozzle_temperature[0]) - 5, flow: 0.9321, mvs: 7.5, retraction: 0.7 }, bedTemp: 45 });
      const f = W + '/' + [pid, nz, mat].join('_') + '.json';
      writeFileSync(f, JSON.stringify(p, null, 2));
      list.push([pid, nz, mat, f, p.name, Number(byNozzle[nz].nozzle_temperature[0]) - 5].join('|'));
    }
writeFileSync(W + '/list.txt', list.join('\n') + '\n');
" "$WORK"
declare -A PROC=([0.2]='0.10mm Standard' [0.4]='0.20mm Standard' [0.6]='0.30mm Standard' [0.8]='0.40mm Standard')
ok=0; fail=0
while IFS='|' read -r pid nz mat file name temp; do
  suffix=$([ "$nz" = "0.4" ] && echo "" || echo " $nz nozzle")
  machine="$PROFILES/machine/Bambu Lab $pid $nz nozzle.json"
  process="$PROFILES/process/${PROC[$nz]} @BBL $pid$suffix.json"
  out="$WORK/out_${pid}_${nz}_${mat}"
  rm -rf "$out"
  timeout 300 dbus-run-session -- flatpak run --filesystem=host --command=bambu-studio com.bambulab.BambuStudio --debug 1 \
    --load-settings "$machine;$process" --load-filaments "$file" --slice 0 --outputdir "$out" "$WORK/cube.stl" >/dev/null 2>&1
  g="$out/plate_1.gcode"
  if [ -f "$g" ] && grep -q "^; filament_settings_id = \"$name\"" "$g" && grep -q '^; filament_flow_ratio = 0.9321' "$g" \
     && grep -q '^; filament_max_volumetric_speed = 7.5' "$g" && grep -q "^; nozzle_temperature = $temp" "$g"; then
    ok=$((ok+1))
  else
    fail=$((fail+1)); echo "FAIL $pid $nz $mat"
  fi
done < "$WORK/list.txt"
echo "OK=$ok FAIL=$fail"
[ "$fail" -eq 0 ]
