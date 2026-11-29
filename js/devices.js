// Kompletné špecifikácie zariadení (podľa Quick Start Guide Bambu Lab, sekcia Specifications).
// Každá skupina: { title: {sk, en}, rows: [[{sk,en} | string, value | {sk,en}]] }

const T = (sk, en = sk) => ({ sk, en });

export const DEVICE_SPECS = {
  H2S: [
    { title: T('Telo', 'Body'), icon: 'deployed_code', rows: [
      [T('Technológia tlače', 'Printing technology'), 'FDM (Fused Deposition Modeling)'],
      [T('Tlačový objem (Š × H × V)', 'Build volume (W × D × H)'), '340 × 320 × 340 mm'],
      [T('Šasi', 'Chassis'), T('Hliník a oceľ', 'Aluminum and steel')],
      [T('Vonkajší rám', 'Outer frame'), T('Plast a sklo', 'Plastic and glass')],
      [T('Rozmery', 'Dimensions'), '492 × 514 × 626 mm'],
      [T('Hmotnosť', 'Net weight'), '30,5 kg'],
    ] },
    { title: T('Tlačová hlava', 'Toolhead'), icon: 'precision_manufacturing', rows: [
      [T('Ozubené kolesá extrudéra', 'Extruder gear'), T('Kalená oceľ', 'Hardened steel')],
      [T('Tryska', 'Nozzle'), T('Kalená oceľ', 'Hardened steel')],
      [T('Max. teplota trysky', 'Max nozzle temperature'), '350 °C'],
      [T('Tryska v balení', 'Included nozzle'), '0,4 mm'],
      [T('Podporované trysky', 'Supported nozzles'), '0,2 / 0,4 / 0,6 / 0,8 mm'],
      [T('Rezačka filamentu', 'Filament cutter'), T('Vstavaná', 'Built-in')],
      [T('Priemer filamentu', 'Filament diameter'), '1,75 mm'],
      [T('Motor extrudéra', 'Extruder motor'), T('Synchrónny motor s permanentným magnetom', 'High-precision permanent magnet synchronous motor')],
    ] },
    { title: T('Podložka', 'Heatbed'), icon: 'heat', rows: [
      [T('Materiál podložky', 'Build plate material'), T('Pružný oceľový plát', 'Flexible steel plate')],
      [T('Podložka v balení', 'Included plate'), 'Textured PEI Plate'],
      [T('Podporované podložky', 'Supported plates'), 'Textured PEI, Smooth PEI'],
      [T('Max. teplota podložky', 'Max heatbed temperature'), '120 °C'],
    ] },
    { title: T('Rýchlosť a prietok', 'Speed & flow'), icon: 'speed', rows: [
      [T('Max. rýchlosť hlavy', 'Max toolhead speed'), '1000 mm/s'],
      [T('Max. zrýchlenie', 'Max acceleration'), '20 000 mm/s²'],
      [T('Max. prietok hotendu', 'Max hotend flow'), T('40 mm³/s (Standard Flow, ABS, 280 °C)', '40 mm³/s (Standard Flow hotend, ABS, 280 °C)')],
    ] },
    { title: T('Komora a filtrácia', 'Chamber & filtration'), icon: 'air', rows: [
      [T('Ohrev komory', 'Chamber heating'), T('Aktívny, max. 65 °C', 'Active, up to 65 °C')],
      [T('Predfilter', 'Pre-filter'), 'G3'],
      [T('HEPA filter', 'HEPA filter'), 'H12'],
      [T('Aktívne uhlie', 'Activated carbon'), T('Granulované z kokosových škrupín', 'Granulated coconut shell')],
      [T('Filtrácia VOC', 'VOC filtration'), T('Vynikajúca', 'Superior')],
    ] },
    { title: T('Chladenie', 'Cooling'), icon: 'mode_fan', rows: [
      [T('Ventilátory (diel, hotend, doska, odvod, cirkulácia, pomocný)', 'Fans (part, hotend, board, exhaust, circulation, auxiliary)'), T('Riadenie v uzavretej slučke', 'Closed-loop control')],
    ] },
    { title: T('Kamery a senzory', 'Cameras & sensors'), icon: 'photo_camera', rows: [
      [T('Kamera Live View', 'Live View camera'), '1920 × 1080'],
      [T('Kamera BirdsEye', 'BirdsEye camera'), '3264 × 2448'],
      [T('Kamera v hlave', 'Toolhead camera'), '1600 × 1200'],
      [T('Senzory', 'Sensors'), T('Dvierka, dobehnutie filamentu, zamotanie filamentu', 'Door, filament run-out, filament tangle')],
      [T('Neurónový procesor (AI)', 'Neural processing unit'), '2 TOPS'],
    ] },
    { title: T('Materiály', 'Filaments'), icon: 'texture', rows: [
      [T('Podporované', 'Supported'), 'PLA, PETG, TPU, PVA, BVOH, ABS, ASA, PC, PA, PET'],
      [T('Kompozity CF/GF', 'CF/GF composites'), 'PLA, PETG, PA, PET, PC, ABS, ASA, PPA, PPS'],
    ] },
    { title: T('Elektronika a sieť', 'Electronics & network'), icon: 'memory', rows: [
      [T('Napätie', 'Voltage'), '100–120 / 200–240 VAC, 50/60 Hz'],
      [T('Max. príkon', 'Max power'), T('2050 W pri 220 V (≈ 3 min pri ohreve), 1170 W pri 110 V', '2050 W @220 V (≈ 3 min while heating), 1170 W @110 V')],
      [T('Prevádzková teplota', 'Working temperature'), '10–30 °C'],
      [T('Displej', 'Touchscreen'), T('5" dotykový, 720 × 1280', '5-inch touchscreen, 720 × 1280')],
      [T('Procesor', 'Application processor'), 'Quad-core 1,5 GHz ARM A7'],
      [T('Wi-Fi', 'Wi-Fi'), '2,4 GHz + 5 GHz, IEEE 802.11 a/b/g/n'],
      [T('Ethernet', 'Ethernet'), T('Nie', 'Not available')],
      [T('Ovládanie', 'Control'), T('Dotykový displej, Bambu Handy, Bambu Studio', 'Touchscreen, Bambu Handy, Bambu Studio')],
      [T('Slicer', 'Slicer'), T('Bambu Studio (macOS, Windows, Linux); aj iné slicery so štandardným G-code', 'Bambu Studio (macOS, Windows, Linux); other slicers with standard G-code')],
    ] },
  ],
  A1: [
    { title: T('Telo', 'Body'), icon: 'deployed_code', rows: [
      [T('Technológia tlače', 'Printing technology'), 'FDM (Fused Deposition Modeling)'],
      [T('Tlačový objem (Š × H × V)', 'Build volume (W × D × H)'), '256 × 256 × 256 mm'],
      [T('Šasi', 'Chassis'), T('Oceľ + extrudovaný hliník', 'Steel + extruded aluminum')],
      [T('Rozmery', 'Dimensions'), '465 × 410 × 430 mm'],
      [T('Hmotnosť', 'Net weight'), '8,3 kg'],
      [T('Voľný priestor pre podložku', 'Bed travel clearance'), T('198 mm vzadu, 90 mm vpredu', '198 mm behind, 90 mm in front')],
    ] },
    { title: T('Tlačová hlava', 'Toolhead'), icon: 'precision_manufacturing', rows: [
      [T('Hotend', 'Hot end'), T('Celokovový', 'All-metal')],
      [T('Ozubené kolesá extrudéra', 'Extruder gears'), T('Kalená oceľ', 'Hardened steel')],
      [T('Tryska', 'Nozzle'), T('Nerezová oceľ', 'Stainless steel')],
      [T('Max. teplota trysky', 'Max hot end temperature'), '300 °C'],
      [T('Tryska v balení', 'Included nozzle'), '0,4 mm'],
      [T('Voliteľné trysky', 'Optional nozzles'), '0,2 / 0,6 / 0,8 mm'],
      [T('Rezačka filamentu', 'Filament cutter'), T('Áno', 'Yes')],
      [T('Priemer filamentu', 'Filament diameter'), '1,75 mm'],
    ] },
    { title: T('Podložka', 'Heatbed'), icon: 'heat', rows: [
      [T('Kompatibilné podložky', 'Compatible plates'), 'Bambu Textured PEI Plate, Bambu Cool Plate'],
      [T('Max. teplota podložky', 'Max build plate temperature'), '100 °C'],
    ] },
    { title: T('Rýchlosť a prietok', 'Speed & flow'), icon: 'speed', rows: [
      [T('Max. rýchlosť hlavy', 'Max toolhead speed'), '500 mm/s'],
      [T('Max. zrýchlenie', 'Max acceleration'), '10 000 mm/s²'],
      [T('Max. prietok hotendu', 'Max hot end flow'), T('28 mm³/s (ABS, 280 °C)', '28 mm³/s (ABS, 280 °C)')],
    ] },
    { title: T('Chladenie', 'Cooling'), icon: 'mode_fan', rows: [
      [T('Ventilátor dielu, ventilátor hotendu', 'Part cooling fan, hot end fan'), T('Riadenie v uzavretej slučke', 'Closed-loop control')],
    ] },
    { title: T('Kamera a senzory', 'Camera & sensors'), icon: 'photo_camera', rows: [
      [T('Kamera', 'Monitoring camera'), T('Low Rate, do 1080p, timelapse', 'Low rate, up to 1080p, timelapse')],
      [T('Senzory', 'Sensors'), T('Dobehnutie filamentu, odometria, zamotanie, obnova po výpadku napájania', 'Run-out, odometry, tangle, power loss recovery')],
    ] },
    { title: T('Materiály', 'Filaments'), icon: 'texture', rows: [
      [T('Ideálne', 'Ideal'), 'PLA, PETG, TPU, PVA'],
      [T('Neodporúčané', 'Not recommended'), 'ABS, ASA, PC, PA, PET, CF/GF'],
    ] },
    { title: T('Elektronika a sieť', 'Electronics & network'), icon: 'memory', rows: [
      [T('Napätie', 'Input voltage'), '100–240 VAC, 50/60 Hz'],
      [T('Max. príkon', 'Max power'), '1300 W @220 V, 350 W @110 V'],
      [T('Displej', 'Display'), T('3,5" IPS dotykový, 320 × 240', '3.5-inch IPS touchscreen, 320 × 240')],
      [T('Pripojenie', 'Connectivity'), 'Wi-Fi 2,4 GHz (802.11 b/g/n), Bambu-Bus'],
      [T('Úložisko', 'Storage'), 'MicroSD'],
      [T('Riadenie pohybu', 'Motion controller'), 'Dual-core Cortex M4'],
      [T('Slicer', 'Slicer'), T('Bambu Studio (macOS, Windows); aj SuperSlicer, PrusaSlicer, Cura', 'Bambu Studio (macOS, Windows); also SuperSlicer, PrusaSlicer, Cura')],
    ] },
  ],
  AMS_2_PRO: [
    { title: T('Telo', 'Body'), icon: 'inventory', rows: [
      [T('Model', 'Model'), 'SA007'],
      [T('Rozmery', 'Dimensions'), '372 × 280 × 226 mm'],
      [T('Hmotnosť', 'Net weight'), '2,5 kg'],
      [T('Materiál krytu', 'Housing material'), 'ABS/PC'],
      [T('Počet slotov', 'Slots'), '4'],
      [T('Kompatibilita', 'Compatibility'), T('H2S (Bambu Bus 6-pin); s A1 sa nepoužíva', 'H2S (Bambu Bus 6-pin); not used with A1')],
    ] },
    { title: T('Cievky a materiály', 'Spools & filaments'), icon: 'album', rows: [
      [T('Priemer filamentu', 'Filament diameter'), '1,75 mm'],
      [T('Rozmer cievky', 'Spool size'), T('šírka 50–68 mm, priemer 197–202 mm', 'width 50–68 mm, diameter 197–202 mm')],
      [T('Podporované', 'Supported'), T('PLA, PETG, ABS, ASA, PET, PA, PC, PVA/BVOH (suché), PP, POM, HIPS, Bambu PLA-CF/PAHT-CF/PETG-CF, TPU for AMS', 'PLA, PETG, ABS, ASA, PET, PA, PC, PVA/BVOH (dried), PP, POM, HIPS, Bambu PLA-CF/PAHT-CF/PETG-CF, TPU for AMS')],
      [T('Nepodporované', 'Not supported'), T('TPE, bežné TPU, vlhké PVA/BVOH, Bambu PET-CF a iné CF/GF', 'TPE, generic TPU, damp PVA/BVOH, Bambu PET-CF and other CF/GF')],
      [T('RFID', 'RFID'), T('Áno – automatické načítanie filamentov Bambu', 'Yes – reads Bambu filament tags')],
    ] },
    { title: T('Sušenie', 'Drying'), icon: 'local_fire_department', rows: [
      [T('Max. teplota sušenia', 'Max drying temperature'), '65 °C'],
      [T('Plne vysuší', 'Fully dries'), 'PLA, PETG, PP, Support'],
      [T('Čiastočne vysuší (plné sušenie: AMS HT)', 'Partially dries (full: AMS HT)'), 'ABS, ASA, PA, PC, PVA, BVOH, POM, HIPS, CF, TPU for AMS'],
      [T('Ochrana pred vlhkosťou', 'Moisture protection'), T('Aktívny odvod vlhkosti, utesnené skladovanie, 2 vrecká vysúšadla', 'Active moisture discharge, sealed storage, 2 desiccant packs')],
      [T('Teplota a vlhkosť', 'Temperature & humidity'), T('Zobrazenie na displeji, v Bambu Studio a Bambu Handy', 'Shown on screen, in Bambu Studio and Bambu Handy')],
    ] },
    { title: T('Napájanie', 'Power'), icon: 'power', rows: [
      [T('Vstup', 'Input'), '24 V / 4 A'],
      [T('Pripojenie', 'Connection'), T('Bambu Bus 6-pin z tlačiarne H2 alebo externý adaptér', 'Bambu Bus 6-pin from an H2 printer or external adapter')],
    ] },
  ],
  AMS_LITE: [
    { title: T('Systém', 'System'), icon: 'inventory', rows: [
      [T('Počet slotov', 'Slots'), T('4 (max. 4 farby)', '4 (up to 4 colours)')],
      [T('Kompatibilita', 'Compatibility'), T('Tlačiarne A1 (k jednej tlačiarni 1 AMS lite); nie X1 / P1', 'A1 series (one AMS lite per printer); not X1 / P1')],
      [T('Podávanie', 'Feeding'), T('Podávač v každom slote, otočný držiak cievky, max. dĺžka podávania 1,2 m', 'Feeder per slot, rotary spool holder, max feeding distance 1.2 m')],
      [T('Senzory', 'Sensors'), T('Detekcia filamentu, odometer, snímač otáčok, detekcia zamotania nad hlavou', 'Filament detection, odometer, speed sensor, tangle detection above the toolhead')],
      [T('RFID', 'RFID'), T('Áno – filamenty Bambu', 'Yes – Bambu filaments')],
      [T('Sušenie', 'Drying'), T('Nie – otvorený systém', 'No – open system')],
    ] },
    { title: T('Cievky a materiály', 'Spools & filaments'), icon: 'album', rows: [
      [T('Šírka cievky', 'Spool width'), '40–68 mm'],
      [T('Vnútorný priemer cievky', 'Spool inner diameter'), '53–58 mm'],
      [T('Nepoužívať', 'Do not use'), T('TPU 95A a mäkšie, TPE, nasiakavé PVA, krehké/tvrdé vlákna tretích strán (PA/PET/PLA-CF/GF)', 'TPU 95A and softer, TPE, absorbent PVA, brittle/hard third-party fibres (PA/PET/PLA-CF/GF)')],
      [T('Povolené TPU', 'Allowed TPU'), T('55D, 77D alebo tvrdšie (napr. TPU for AMS)', '55D, 77D or harder (e.g. TPU for AMS)')],
      [T('Kompozity', 'Composites'), T('Bambu PLA-CF áno, ostatné CF/GF neodporúčané', 'Bambu PLA-CF yes, other CF/GF not recommended')],
    ] },
    { title: T('Prostredie a umiestnenie', 'Environment & placement'), icon: 'thermostat', rows: [
      [T('Teplota okolia', 'Ambient temperature'), '10–30 °C'],
      [T('Vlhkosť', 'Humidity'), '< 85 %'],
      [T('Vzdialenosť od tlačiarne', 'Distance to printer'), T('cca 50 mm, PTFE trubičky bez ostrých ohybov', 'about 50 mm, no sharp PTFE bends')],
      [T('PTFE trubičky (A1)', 'PTFE tubes (A1)'), '2 × 730 mm + 2 × 850 mm'],
    ] },
  ],
  AMS_HT: [
    { title: T('Telo', 'Body'), icon: 'inventory', rows: [
      [T('Počet slotov', 'Slots'), T('1 (jedna cievka)', '1 (single spool)')],
      [T('Rozmery', 'Dimensions'), '114 × 280 × 245 mm'],
      [T('Hmotnosť', 'Net weight'), '1,21 kg'],
      [T('Materiál krytu', 'Housing material'), T('PC/PA, nehorľavosť UL 94 V-0', 'PC/PA, flame retardant UL 94 V-0')],
      [T('Displej', 'Screen'), T('Teplota, vlhkosť a zostávajúci čas sušenia', 'Temperature, humidity and remaining drying time')],
      [T('Kompatibilita', 'Compatibility'), T('H2S – spolu s AMS 2 Pro (6-pin Bambu Bus); k A1 len cez A1 Series AMS Hub (SA013), nie s AMS lite', 'H2S – together with the AMS 2 Pro (6-pin Bambu Bus); A1 only via the A1 Series AMS Hub (SA013), not with the AMS lite')],
    ] },
    { title: T('Cievky a materiály', 'Spools & filaments'), icon: 'album', rows: [
      [T('Priemer filamentu', 'Filament diameter'), '1,75 mm'],
      [T('Rozmer cievky', 'Spool size'), T('šírka 50–68 mm, priemer 197–202 mm', 'width 50–68 mm, diameter 197–202 mm')],
      [T('Podávanie z AMS', 'AMS feeding'), 'PLA, PETG, ABS, ASA, PET, PA, PC, PVA/BVOH (suché), PP, POM, HIPS, Bambu PLA-CF/PAHT-CF/PETG-CF, Support for PLA/PETG, TPU for AMS'],
      [T('Bypass výstup (TPU outlet)', 'Bypass outlet (TPU outlet)'), T('TPE, bežné TPU, Bambu PET-CF / TPU 95A a iné CF/GF – zavedenie ručne, bez automatickej výmeny', 'TPE, generic TPU, Bambu PET-CF / TPU 95A and other CF/GF – manual loading, no automatic switching')],
      [T('Nepodporované', 'Not supported'), T('Vlhké PVA a BVOH', 'Damp PVA and BVOH')],
      [T('RFID a odometria', 'RFID & odometry'), T('Áno – odhad zostatku a automatické dopĺňanie', 'Yes – remaining estimate and auto refill')],
    ] },
    { title: T('Sušenie', 'Drying'), icon: 'local_fire_department', rows: [
      [T('Max. teplota sušenia', 'Max drying temperature'), '85 °C'],
      [T('Režimy', 'Modes'), T('Rotačné (cievka sa otočí o 30° každých 5 min) a statické (filament v podávači)', 'Rotating (spool turns 30° every 5 min) and static (filament in the feeder)')],
      [T('Plne vysuší', 'Fully dries'), 'PLA, PETG, ABS, ASA, PET, PA, PC, PVA, BVOH, PP, POM, HIPS, Bambu PLA-CF/PAHT-CF/PETG-CF, TPU for AMS'],
      [T('Čiastočne', 'Partially'), T('PPA, PPS (potrebujú viac ako 85 °C)', 'PPA, PPS (need more than 85 °C)')],
      [T('Odvod vlhkosti', 'Moisture discharge'), T('Aktívny prívod a výfuk vzduchu, utesnené veko, senzor otvorenia veka, vysúšadlo', 'Active air intake and vent, sealed lid, lid-open sensor, desiccant')],
      [T('Podmienka sušenia', 'Drying requirement'), T('Vlastný napájací kábel + pripojenie k zapnutej tlačiarni (6-pin); samostatne bez tlačiarne nesuší', 'Own power cord + connection to a powered-on printer (6-pin); cannot dry standalone')],
    ] },
    { title: T('Napájanie', 'Power'), icon: 'power', rows: [
      [T('Vstup', 'Input'), 'AC 100–240 V, 50/60 Hz · DC 24 V'],
      [T('Priemerný príkon', 'Average power'), '150 W'],
      [T('V balení', 'In the box'), T('Vysúšadlo, PTFE trubičky (2 × 263 mm + 900 mm), kábel Bambu Bus 6-pin, napájací kábel', 'Desiccant, PTFE tubes (2 × 263 mm + 900 mm), Bambu Bus 6-pin cable, power cord')],
    ] },
  ],
};
