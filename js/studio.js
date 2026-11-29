// Prepojenie s Bambu Studio: priame odkazy na oficiálnu wiki (CZ/EN), kalibrácie, import presetov.
const T = (sk, en) => ({ sk, en });
const W = 'https://wiki.bambulab.com';

export const STUDIO = {
  download: 'https://bambulab.com/en/download/studio',
  hub: { cs: `${W}/cs/bambu-studio`, en: `${W}/en/software/bambu-studio` },
  sections: [
    { icon: 'rocket_launch', title: T('Rýchly štart', 'Quick start'), links: [
      [T('Rýchly štart Bambu Studio', 'Bambu Studio quick start'), `${W}/cs/software/bambu-studio/studio-quick-start`],
      [T('Diaľkové ovládanie a monitorovanie', 'Remote control & monitoring'), `${W}/cs/software/bambu-studio/remote-control`],
      [T('Viacfarebná tlač', 'Multi-color printing'), `${W}/cs/software/bambu-studio/multi-color-printing`],
      [T('Lišta nástrojov', 'Toolbar'), `${W}/cs/bambu-studio/skills`],
    ] },
    { icon: 'tune', title: T('Kalibrácia', 'Calibration'), links: [
      [T('Kalibrácia dynamiky toku (Pressure Advance)', 'Flow Dynamics calibration'), `${W}/cs/software/bambu-studio/calibration_pa`],
      [T('Kalibrácia prietoku (Flow Rate)', 'Flow rate calibration'), `${W}/cs/software/bambu-studio/calibration_flow_rate`],
    ] },
    { icon: 'settings', title: T('Nastavenia tlače', 'Print settings'), links: [
      [T('Nastavenie parametrov slicovania', 'Slicing parameters guide'), `${W}/cs/software/bambu-studio/how-to-set-slicing-parameters`],
      [T('Vlastný preset (predvoľba)', 'Create a custom preset'), `${W}/cs/software/bambu-studio/preset`],
      [T('Automatické chladenie filamentu', 'Auto cooling in filament settings'), `${W}/cs/software/bambu-studio/auto-cooling`],
      [T('Šev', 'Seam'), `${W}/cs/software/bambu-studio/Seam`],
      [T('Podpery', 'Supports'), `${W}/cs/software/bambu-studio/support`],
      [T('Brim', 'Brim'), `${W}/cs/software/bambu-studio/auto-brim`],
      [T('Zoznam objektov', 'Object list'), `${W}/cs/software/bambu-studio/object-list`],
      [T('Všetky parametre procesu', 'All process parameters'), `${W}/cs/bambu-studio/parameter`],
    ] },
    { icon: 'build_circle', title: T('Riešenie problémov', 'Troubleshooting'), links: [
      [T('Chýba sieťový plugin', 'Failed to get network plugin'), `${W}/cs/software/bambu-studio/failed-to-get-network-plugin`],
      [T('Problémy s kamerou', 'Camera feed troubleshooting'), `${W}/cs/software/bambu-studio/faq/live-view`],
      [T('Pád / zamrznutie aplikácie', 'Crash / freeze'), `${W}/cs/bambu-studio/troubleshoot/crash-freeze-issue`],
      [T('Prihlásenie a spárovanie tlačiarne', 'Login and printer binding'), `${W}/cs/bambu-studio/troubleshoot/login-binding-issue`],
      [T('Inštalácia', 'Installation issues'), `${W}/cs/bambu-studio/troubleshoot/install-issue`],
      [T('Chyba pri odosielaní tlače', 'Failed to send print files'), `${W}/cs/software/bambu-studio/failed-to-send-print-files`],
      [T('Všetky riešenia problémov', 'All troubleshooting'), `${W}/cs/bambu-studio/troubleshoot`],
    ] },
    { icon: 'local_fire_department', title: T('AMS HT (sušenie a podávanie)', 'AMS HT (drying & feeding)'), links: [
      [T('Funkcie, sušenie a pracovný postup', 'Workflow and features incl. drying'), `${W}/en/ams-ht/Intr-to-ams-ht-workflow-and-features`],
      [T('Časti a pripojenie', 'Parts and connection guide'), `${W}/en/ams-ht/manual/intro-and-connection-guide`],
      [T('Vybalenie a inštalácia', 'Unboxing and setup'), `${W}/en/ams-ht/manual/unboxing-and-setup`],
      [T('Stavy LED kontrolky', 'LED status'), `${W}/en/ams-ht/maintenance/led-status`],
      [T('AMS HT sa nezapne', 'AMS HT does not power on'), `${W}/en/ams-ht/troubleshooting/failure-to-power-on`],
      [T('Výmena PTFE trubičky v AMS HT', 'Replace the PTFE tube inside the AMS HT'), `${W}/en/filament-acc/acc/ptfe-tube#replacing-the-ptfe-tube-inside-the-ams-ht`],
      [T('Všetky návody AMS HT', 'All AMS HT guides'), `${W}/en/ams-ht`],
    ] },
    { icon: 'new_releases', title: T('Novinky', 'Release notes'), links: [
      [T('Poznámky k vydaniu Bambu Studio', 'Bambu Studio release notes'), `${W}/cs/software/bambu-studio/release`],
    ] },
  ],
  handy: [
    [T('Bambu Handy – rýchly štart', 'Bambu Handy quick start'), `${W}/en/studio-handy/handy/bambu-handy-quick-start`],
    [T('Tlač cez Bambu Handy', 'Printing tutorial on Bambu Handy'), `${W}/en/makerworld/tutorials/printing-tutorial-on-bambu-handy`],
    [T('Handy sa nepripojí k sieti (iOS)', 'Handy cannot connect (iOS)'), `${W}/en/bambu-handy/troubleshoot/network-connection-failed`],
    [T('Dvojfaktorové overenie účtu', 'Account 2FA'), `${W}/en/studio-handy/account-multifactor-authentication`],
    [T('Stiahnuť Bambu Handy', 'Download Bambu Handy'), 'https://bambulab.com/en/download/app'],
  ],
  // Kalibrácie v menu Bambu Studio (Kalibrácia / Calibration) – používajú sa v kalibračnom postupe.
  menu: {
    temperature: T('Kalibrácia → Teplota (Temperature)', 'Calibration → Temperature'),
    flowRate: T('Kalibrácia → Prietok (Flow Rate) → Hrubý / Jemný', 'Calibration → Flow Rate → Coarse / Fine'),
    pa: T('Kalibrácia → Dynamika toku (Flow Dynamics) → Manuálna', 'Calibration → Flow Dynamics → Manual'),
    mvs: T('Kalibrácia → Max. prietok (Max flowrate)', 'Calibration → Max flowrate'),
    retraction: T('Kalibrácia → Retrakcia (Retraction test)', 'Calibration → Retraction test'),
    import: T('Súbor → Import → Import Configs…', 'File → Import → Import Configs…'),
    paSave: T('Zariadenie → Kalibrácia → Dynamika toku → Spravovať výsledky (Manage results)', 'Device → Calibration → Flow Dynamics → Manage results'),
  },
};
