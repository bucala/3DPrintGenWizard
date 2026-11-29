// Plán údržby podľa oficiálnej Bambu Lab Wiki – 3 samostatné zariadenia.
// interval: weekly | monthly | bimonthly | quarterly | spools | asNeeded
const T = (sk, en) => ({ sk, en });

export const MAINTENANCE_DEVICES = {
  H2S: {
    name: 'Bambu Lab H2S',
    img: 'assets/printers/h2s.png',
    wiki: 'https://wiki.bambulab.com/en/h2s/maintenance/period-maintenance',
    intro: T('H2S sám vyhodnocuje znečistenie podľa typu a dĺžky úloh a pripomína údržbu. Pred čistením tlačiareň vypni.',
      'The H2S estimates contamination from job type and duration and shows maintenance reminders. Turn the printer off before cleaning.'),
    tools: T('Alkohol (75 % etanol alebo 70 % IPA), čistiaca kefka, mazací olej a tuk, netkaná utierka, rukavice.',
      'Alcohol (75 % ethanol or 70 % IPA), cleaning brush, lubricant oil and grease, non-woven cloth, gloves.'),
    tasks: [
      { interval: 'monthly', what: T('Lineárne vedenie osi X', 'X-axis linear guideway'), how: T('Vyčisti a nanes mazací olej.', 'Clean and apply lubricant oil.') },
      { interval: 'weekly', what: T('Ozubené kolesá extrudéra', 'Extruder gear'), how: T('Skontroluj prach v extrudéri a vyčisti; pri opotrebení vymeň.', 'Check for dust inside the extruder and clean; replace if worn.') },
      { interval: 'quarterly', what: T('Lineárna tyč osi Y', 'Y-axis linear rod'), how: T('Vyčisti a nanes mazací olej.', 'Clean and apply lubricant oil.') },
      { interval: 'quarterly', what: T('Pohybové skrutky a tyče osi Z', 'Z-axis lead screws & linear rods'), how: T('Vyčisti a nanes mazací tuk.', 'Clean and apply lubricant grease.') },
      { interval: 'quarterly', what: T('Kamery (hlava, Live View, BirdsEye) a senzory plameňa', 'Cameras (toolhead, Live View, BirdsEye) and flame sensors'), how: T('Utri netkanou utierkou s trochou alkoholu (dobre vyžmýkanou).', 'Wipe with a well-wrung non-woven cloth with a little alcohol.') },
      { interval: 'quarterly', what: T('Exteriér, displej, dvierka, podložka', 'Exterior, screen, door, heatbed'), how: T('Utri alkoholom; na podložke najmä značky pre kameru.', 'Wipe with alcohol; on the heatbed especially the camera markers.') },
      { interval: 'quarterly', what: T('Tlačová hlava, kryt, káblový reťaz, spojka PTFE', 'Toolhead, cover, cable chain, PTFE coupler'), how: T('Utri povrchy, zlož predný kryt a vyčisti extrudér a ventilátor dielu.', 'Wipe surfaces, remove the front cover and clean the extruder and part cooling fan.') },
      { interval: 'quarterly', what: T('Rám, bočné panely, vnútorné obloženie, dno', 'Top frame, side panels, inner linings, bottom'), how: T('Utri alkoholom.', 'Wipe with alcohol.') },
      { interval: 'quarterly', what: T('Ventilátory, kryt filtra s aktívnym uhlím, výfuková mriežka', 'Fans, carbon filter cover, exhaust grille'), how: T('Vykefuj prach; kryt filtra a mriežku možno zložiť.', 'Brush off dust; the filter cover and grille can be removed.') },
      { interval: 'spools', every: { spools: 4 }, what: T('Čepeľ rezačky filamentu', 'Filament cutter blade'), how: T('PLA/PETG/ABS/PC: kontrola každé 3–5 cievok; abrazívne PA-CF/GF: po 1–2 cievkach. Tupú vymeň.', 'PLA/PETG/ABS/PC: check every 3–5 spools; abrasive PA-CF/GF: after 1–2 spools. Replace if dull.') },
      { interval: 'spools', every: { spools: 5 }, what: T('Hotend – cold pull', 'Hotend – cold pull'), how: T('Bežné filamenty po 5 cievkach, uhlíkové vlákna po 2 cievkach.', 'Regular filaments every 5 spools, carbon fiber every 2 spools.') },
      { interval: 'asNeeded', what: T('Silikónový stierač a ponožka hotendu', 'Silicone wiper and hotend sock'), how: T('Vymeň pri poškodení alebo deformácii.', 'Replace when damaged or deformed.') },
    ],
  },
  AMS_2_PRO: {
    name: 'AMS 2 Pro',
    img: 'assets/printers/ams2pro.png',
    wiki: 'https://wiki.bambulab.com/en/ams/maintenance/basic-maintenance',
    intro: T('AMS potrebuje pravidelnú údržbu, aby podávanie a automatická výmena filamentu fungovali spoľahlivo.',
      'The AMS needs regular maintenance for reliable feeding and automatic filament switching.'),
    tools: T('Náhradné PTFE trubičky, vysúšadlo, imbusy.', 'Spare PTFE tubes, desiccant, hex keys.'),
    tasks: [
      { interval: 'bimonthly', what: T('Vnútorné PTFE trubičky', 'Internal PTFE tubes'), how: T('Bežne vymieňaj každé 2 mesiace; pri abrazívnych (CF, svietiace) mesačne alebo pri viditeľnom opotrebení.', 'Replace every 2 months normally; with abrasive filaments (CF, glow) monthly or when worn.') },
      { interval: 'asNeeded', what: T('Vysúšadlo', 'Desiccant'), how: T('Vymeň alebo vysuš podľa indikátora; nové vrecká vybaľ z vonkajšieho obalu (2 priehradky).', 'Replace or regenerate per the indicator; unwrap new packs from the outer wrap (2 compartments).') },
      { interval: 'asNeeded', what: T('Spojka PTFE (pneumatická)', 'PTFE tube coupler'), how: T('Vymeň, ak nedrží trubičku alebo filament neprejde cez buffer.', 'Replace if it no longer holds the tube or filament cannot pass the buffer.') },
      { interval: 'asNeeded', what: T('Podávací lievik', 'Feeding funnel'), how: T('Vymeň pri silnom opotrebení (preťaženie motora, chyby HMS pri zavádzaní).', 'Replace when badly worn (motor overload, HMS feeding errors).') },
      { interval: 'asNeeded', what: T('Aktívna podporná os', 'Active support shaft'), how: T('Skontroluj poškodenie a správne osadenie – inak ozubenie nezaberá a podávanie zlyháva.', 'Check for damage and correct seating – otherwise the gears do not engage.') },
      { interval: 'monthly', what: T('Kontrola trubičiek pri údržbe tlačiarne', 'Tube check with printer maintenance'), how: T('Pri každej údržbe tlačiarne skontroluj opotrebenie PTFE trubičiek.', 'Check PTFE tubes for wear at every printer maintenance.') },
    ],
  },
  AMS_LITE: {
    name: 'AMS lite',
    img: 'assets/printers/ams-lite.svg',
    wiki: 'https://wiki.bambulab.com/en/ams-lite/maintenance/basic-maintenance',
    intro: T('AMS lite potrebuje pravidelnú kontrolu, aby podávanie a automatická výmena filamentu fungovali spoľahlivo.',
      'The AMS lite needs regular checks for reliable feeding and automatic filament switching.'),
    tools: T('Náhradné PTFE trubičky, imbusy, čistiaca kefka.', 'Spare PTFE tubes, hex keys, cleaning brush.'),
    tasks: [
      { interval: 'bimonthly', what: T('PTFE trubičky', 'PTFE tubes'), how: T('Vymieňaj každé 2 mesiace; pri tlači 24/7 mesačne alebo pri viditeľnom opotrebení.', 'Replace every 2 months; monthly with 24/7 printing or when visibly worn.') },
      { interval: 'monthly', what: T('Modul detekcie zamotania (hub nad hlavou)', 'Tangle detection module (hub above the toolhead)'), how: T('Skontroluj pevné uchytenie hubu a držiaka a vyčisti nečistoty.', 'Check the hub and bracket are tight and clean out debris.') },
      { interval: 'monthly', what: T('Otočné držiaky cievok', 'Rotary spool holders'), how: T('Vyčisti prach a skontroluj, či nie sú uvoľnené 3 úchytky cievky.', 'Clean dust and check that the 3 spool claws are not loose.') },
      { interval: 'asNeeded', what: T('Podávač a lievik', 'Feeder unit and funnel'), how: T('Vymeň pri silnom opotrebení lievika alebo chybách HMS pri zavádzaní.', 'Replace when the funnel is badly worn or HMS feeding errors occur.') },
    ],
  },
  A1: {
    name: 'Bambu Lab A1',
    img: 'assets/printers/a1.png',
    wiki: 'https://wiki.bambulab.com/en/a1/maintenance/basic-maintenance',
    intro: T('Pravidelná údržba znižuje opotrebenie a riziko zlyhania tlače. Na lineárne vedenie osi X nikdy nepoužívaj tuk.',
      'Regular maintenance reduces wear and print failures. Never use grease on the X-axis linear rail.'),
    tools: T('Utierka, alkohol, mazací olej a tuk, imbusy, pinzeta, teplovzdorné rukavice, ofukovací balónik.', 'Cloth, alcohol, lubricant oil and grease, hex keys, tweezers, heat-resistant gloves, air blower.'),
    tasks: [
      { interval: 'weekly', what: T('Ventilátory a vzduchové kanály', 'Fans and air ducts'), how: T('Skontroluj a vyčisti prach a nečistoty; spodný kryt sa dá otvoriť (4 skrutky).', 'Check and clean dust and debris; the lower housing opens (4 screws).') },
      { interval: 'monthly', what: T('Vedenie osi X a Y', 'X and Y rails'), how: T('Pinzetou odstráň nečistoty, utri a nanes mazací olej (nie tuk).', 'Remove debris with tweezers, wipe and apply lubricant oil (not grease).') },
      { interval: 'monthly', what: T('Hotend', 'Hotend'), how: T('Zlož silikónovú ponožku a vyčisti zvyšky; pri potrebe nahriať na 80 °C.', 'Remove the silicone sock and clean residue; heat to 80 °C if needed.') },
      { interval: 'quarterly', what: T('Pohybové skrutky osi Z', 'Z-axis lead screws'), how: T('Hlavu presuň k stieraču, nanes mazací tuk a ručne prejdi celý zdvih osi.', 'Move the toolhead to the purge wiper, apply grease and move the axis through its full travel.') },
      { interval: 'quarterly', what: T('Napínacie kladky X a Y', 'X and Y idler pulleys'), how: T('Nanes mazací olej medzi remeň a kladku.', 'Apply lubricant oil between belt and pulley.') },
      { interval: 'spools', every: { spools: 3 }, what: T('Čepeľ rezačky', 'Filament cutter blade'), how: T('Skontroluj každé 3 cievky PLA/ABS/PETG.', 'Check every 3 spools of PLA/ABS/PETG.') },
      { interval: 'spools', every: { spools: 6 }, what: T('PTFE trubička', 'PTFE tube'), how: T('PLA a iné: každých 6 cievok; uhlíkové vlákna: každé 2 cievky.', 'PLA etc.: every 6 spools; carbon fiber: every 2 spools.') },
      { interval: 'asNeeded', what: T('Remene X, Y, Z', 'X, Y, Z belts'), how: T('Napni podľa výzvy HMS (automatická kontrola napnutia).', 'Re-tension when prompted by HMS (automatic tension check).') },
      { interval: 'asNeeded', what: T('Extrudér a senzor filamentu', 'Extruder and filament sensor'), how: T('Pri podextrúzii alebo falošnom alarme vyčisti pinzetou a balónikom.', 'Clean with tweezers and blower on under-extrusion or false alarms.') },
      { interval: 'asNeeded', what: T('Stierač trysky, nožičky, ponožka hotendu', 'Purge wiper, footpads, hotend sock'), how: T('Vyčisti alebo vymeň pri poškodení.', 'Clean or replace when damaged.') },
    ],
  },
};

export const MAINT_INTERVALS = {
  weekly: { sk: 'Týždenne', en: 'Weekly', icon: 'event_repeat', order: 1 },
  monthly: { sk: 'Mesačne', en: 'Monthly', icon: 'calendar_month', order: 2 },
  bimonthly: { sk: 'Každé 2 mesiace', en: 'Every 2 months', icon: 'date_range', order: 3 },
  quarterly: { sk: 'Každé 3 mesiace', en: 'Every 3 months', icon: 'date_range', order: 4 },
  spools: { sk: 'Podľa počtu cievok', en: 'By spool count', icon: 'album', order: 5 },
  asNeeded: { sk: 'Podľa potreby', en: 'As needed', icon: 'build', order: 6 },
};
