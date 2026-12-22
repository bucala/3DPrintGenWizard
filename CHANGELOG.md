# Changelog

Všetky významné zmeny projektu **3DPrintGenWizard** sú zaznamenané v tomto súbore.
Formát vychádza z [Keep a Changelog](https://keepachangelog.com/sk/1.1.0/) a projekt používa [sémantické verzovanie](https://semver.org/lang/cs/).

Nová verzia sa vydáva príkazom `npm run release -- <major|minor|patch>` – presunie sekciu *Unreleased* pod nové číslo verzie.

## [Unreleased]

## [1.11.5] - 2026-12-22

### Zmenené
- Z pätičky zmizli odkazy na GitHub (Changelog, Zdrojový kód, Licencie), lebo repozitár bude súkromný. Nahradila ich poznámka, že zdrojový kód a licencie sú na požiadanie u správcu.

## [1.11.4] - 2026-12-22

### Bezpečnosť
- Stránka je určená na interné použitie: vyhľadávače ju nemajú indexovať (`X-Robots-Tag` a `<meta name="robots">`). Nejde o ochranu prístupu – kto má odkaz, stránku otvorí.
- Bez nastaveného e-mailu registrácia a obnova hesla odpovedia rovnako pre každú adresu, takže sa nedá zistiť, či účet existuje.

## [1.11.3] - 2026-12-22

### Opravené
- Ikona účtu v hlavičke je pri vypnutých profiloch naozaj skrytá (štýl `.icon-btn` prebíjal atribút `hidden`).

## [1.11.2] - 2026-12-14

### Zmenené
- **Cloudflare Access je vypnutý:** Worker už nevyžaduje token z Cloudflare Access (premenné `ACCESS_TEAM_DOMAIN`/`ACCESS_AUD` sú v `wrangler*.jsonc` zakomentované), stránka je verejne dostupná bez prihlásenia. Na opätovné zapnutie stačí odkomentovať premenné a zapnúť Access pri workers.dev v dashboarde.

## [1.11.1] - 2026-12-14

### Zmenené
- **Profily sú dočasne skryté:** aplikácia sa otvorí rovno bez prihlasovacej obrazovky, bez tlačidla účtu v hlavičke a bez stránky Účet (dáta sa ukladajú v zariadení). Kód profilov ostáva a zapne sa prepínačom `ACCOUNTS_UI` v `js/app.js`; už prihlásený používateľ ostáva prihlásený na pozadí, aby neprišiel o synchronizované dáta.

## [1.11.0] - 2026-12-04

### Zmenené
- Úvodná obrazovka pri prihlásení cez Cloudflare Access má len tri voľby: **Firemné prihlásenie**, **Súkromné prihlásenie** a **Pokračovať bez prihlásenia**. Registrácia neexistuje – prístup povoľuje správca v Cloudflare. Pri firemnom prihlásení bez tímu sa ponúkne kód pozvánky (alebo vytvorenie tímu), pri viacerých tímoch výber tímu.

## [1.10.1] - 2026-12-01

### Zmenené
- Odhlásenie v aplikácii už neukončuje prihlásenie v Cloudflare Access. Používateľ sa vráti tlačidlom „Pokračovať“ bez nového kódu, kým platí jeho relácia v Access; prístup a dĺžku relácie riadi správca v Cloudflare.

## [1.10.0] - 2026-11-30

### Pridané
- **Prihlásenie cez Cloudflare Access** (zadarmo do 50 ľudí, bez vlastnej domény): správca povolí e-maily v Cloudflare, používateľ sa overí jednorazovým kódom od Cloudflare a aplikácia prevezme overený e-mail. Žiadne heslá – registrácia, prihlásenie heslom a obnova hesla sa v tomto režime vypnú; účet vznikne pri prvom vstupe.
- Worker overuje podpis, publikum, vydavateľa a platnosť tokenu Access pri každej požiadavke na API; relácia platí len pre overenú osobu; odhlásenie ukončí aj prihlásenie v Access; pri vypršaní Access sa stránka obnoví a vypýta nový kód.
- Prihlasovacia obrazovka pre Access (overený e-mail, výber režimu a tímu), účet bez sekcie hesla, zmazanie účtu potvrdením e-mailu.
- Návod na nastavenie v README, testy `tests/access.test.js`.

## [1.9.0] - 2026-11-30

### Bezpečnosť
- **Heslá generuje server a posiela ich e-mailom** (Cloudflare Email Service). Používateľ si heslo nevolí, takže v aplikácii nemôžu byť firemné ani inde použité heslá; doručenie zároveň overí vlastníctvo e-mailu.
- Registrácia bez poľa pre heslo; po registrácii sa prepne na prihlásenie s vyplneným e-mailom.
- **Nové heslo** v Účte (po zadaní aktuálneho hesla sa vygeneruje nové a pošle e-mailom, ostatné zariadenia sa odhlásia) – nahrádza zmenu na vlastné heslo.
- **Zabudnuté heslo:** jednorazový odkaz e-mailom (30 minút), nové heslo príde e-mailom, všetky relácie sa zrušia.
- Registrácia ani obnova neprezradia, či e-mail už má účet; limity e-mailov na adresu a registrácií z IP.
- Staršie účty s vlastným heslom sa prihlasujú ďalej, kým si nevygenerujú nové heslo.
- Migrácia `0003_generated_passwords.sql`, modul `src/mail.js`, väzba `send_email` (`EMAIL`) a premenná `MAIL_FROM`; bez nastaveného e-mailu sú registrácia a obnova vypnuté.

### Licencie
- Licenčný audit celého projektu: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- Priložené licencie písiem (Roboto Flex – OFL 1.1, Material Symbols – Apache 2.0) a SpoolmanDB (MIT).
- Súbory s parametrami z Bambu Studio a OrcaSlicer vedené pod AGPL-3.0 (`LICENSES/AGPL-3.0.txt`); v pätičke odkaz na zdrojový kód a licencie.
- Materiály Bambu Lab bez licencie (obrázky a texty z Quick Start Guide) označené ako interné so zoznamom súborov na odstránenie.

## [1.8.0] - 2026-11-29

### Pridané
- **Parametre tlače k filamentom v databáze** pre H2S aj A1 (tryska 0,4 mm): rozsah a odporúčaná teplota trysky, podložka a teploty podľa typu podložky, komora, max. objemová rýchlosť, prietok, ventilátor, teplota mäknutia, hustota a **ideálne sušenie** (rúra, AMS 2 Pro, AMS HT).
- Každá hodnota má **označený zdroj**: *Výrobca* (OpenPrintTag), *Bambu Studio* (oficiálny preset produktu – Bambu Lab, Polymaker, Overture, eSUN), *Bambu Studio – typ* (generický profil), *Komunita* (OrcaSlicer, SpoolmanDB) alebo *Bambu Lab – typ* (tabuľka sušenia). Pri filamentoch bez oficiálnych údajov upozornenie, aby ich používateľ overil kalibráciou.
- Pokrytie: teplota trysky pri 94 % filamentov (predtým 53 %), sušenie pri 97 % (predtým 21 %), oficiálny preset Bambu Studio pre 537 produktov; filter „Len oficiálne parametre“.
- Export presetu z databázy používa oficiálne hodnoty (teplota, prietok, max. objemová rýchlosť) a v poznámke uvádza zdroj; „Použiť vo validácii“ preberá odporúčanú teplotu.
- **Komunitné nastavenia a profily** (stránka Bambu Studio, príkazová paleta): odporúčania pre H2S a A1 s citovaným zdrojom – pevnosť (testy CNC Kitchen), ABS/ASA/PC v komore H2S, chladenie PETG/PCTG, vysoké modely na A1 (SparkLab, fórum Bambu Lab), poradie kalibrácie (Ellis’ Print Tuning Guide).
- **Komunitné tlačové profily pre Bambu Studio** na stiahnutie: „Pevnosť – viac stien a širšie dráhy“ (H2S, A1) a „Vysoké modely – nižšie zrýchlenie“ (A1). Dedia z oficiálneho „0.20mm Standard“ a sú overené slicovaním v Bambu Studio 2.9.2.
- Skript `scripts/build_filament_profiles.py` a testy `tests/filament-profiles.test.js`.

### Dokumentácia
- README: nové snímky obrazovky vo vzhľade Fluent 2 (vrátane AMS HT, príkazovej palety, tmavého režimu a sušenia), odznaky bezpečnosti a prístupnosti, nové funkcie a aktualizovaná štruktúra projektu.

## [1.7.0] - 2026-11-29

### Bezpečnosť
- Bezpečnostný audit – výsledky a opravy v [`docs/SECURITY.md`](docs/SECURITY.md):
  - oprava **uloženého XSS medzi členmi tímu** (farba a ID cievky zo zdieľaných dát sa vkladali do HTML bez ošetrenia),
  - prísna **Content-Security-Policy**, HSTS, `X-Frame-Options: DENY`, Permissions-Policy, COOP/CORP pre stránku aj API,
  - ochrana pred **CSRF** (rovnaký pôvod + JSON) pre účty aj synchronizáciu,
  - limit pokusov o prihlásenie a registráciu **z jednej IP**, limit pri zmene hesla a zmazaní účtu,
  - správcov tímu môže meniť len vlastník, session cookie `__Host-sess`, import zálohy len známych kľúčov.
- Nové testy `tests/security.test.js` a prehliadačový test útoku bez obídenia CSP.

### Zmenené – moderné UI a UX (Fluent 2 / Microsoft 365 UI Kit)
- Nový vzhľad podľa **Fluent 2**: neutrálne plochy, karty s jemným tieňom, zaoblenie 4–12 px, typografia Segoe UI Variable (záloha Roboto Flex), značková zelená `#107C41`, akrylová horná lišta, navigačný rail s indikátorom, Fluent tlačidlá, vstupy, prepínače, slider, záložky, odznaky a správy (MessageBar).
- Svetlá aj tmavá téma podľa Fluent 2, výrazný fokus pre klávesnicu, podpora `forced-colors` a obmedzeného pohybu.
- **Príkazová paleta** (Ctrl/⌘ + K alebo „/“, tlačidlo Hľadať v hlavičke): rýchly prechod na stránky, materiály, problémy pri tlači a pojmy zo slovníka, prepnutie tlačiarne, AMS, AMS HT, témy a jazyka.
- Pravidlá dizajnového systému pre ľudí aj AI agentov: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md), `CLAUDE.md`.
- Prístupnosť overená (axe-core, WCAG 2.1 AA) na všetkých stránkach vo svetlej aj tmavej téme.

## [1.6.1] - 2026-11-29

### Zmenené
- AMS HT používa dodanú čiernobielu líniovú ilustráciu (`assets/printers/ams-ht.png`, orezaná, priehľadné pozadie, 10 kB) namiesto vlastnej SVG kresby.

## [1.6.0] - 2026-11-29

### Pridané
- **AMS HT** ako druhé vybavenie H2S (popri AMS 2 Pro) – vlastná čiernobiela líniová ilustrácia v štýle ostatných zariadení, prepínač na stránke Zariadenia aj v hlavičke, štítok zostavy „H2S · AMS 2 Pro + AMS HT“.
- Kompletné špecifikácie AMS HT (rozmery, materiály pre podávanie a bypass výstup, sušenie do 85 °C, rotačný a statický režim, napájanie) podľa obchodu a wiki Bambu Lab.
- Validácia s AMS HT: plné vysušenie namiesto čiastočného v AMS 2 Pro (PA, PC, ABS, ASA, PVA…), bypass výstup pre TPU, TPE a CF/GF, PVA/BVOH len suché, PPA/PPS len čiastočne (> 85 °C), kontrola rozmerov cievky; databáza filamentov počíta s AMS HT.
- Kontrola pred tlačou: napájací kábel + 6-pin k tlačiarni, vysúšadlo, voľné vetracie otvory.
- **Údržba AMS HT** (vysúšadlo, vnútorná PTFE trubička, tesnenie veka, vetracie otvory, kondenzácia, podávač, káble).
- Sušenie: zvýraznený stĺpec AMS HT, postup spustenia sušenia; sklad cievok ukazuje sušenie v AMS HT.
- Slovník (AMS HT, bypass výstup, rotačné a statické sušenie), riešenie problémov „Vlhký filament“, Bambu Studio sekcia s odkazmi na wiki AMS HT, poznámka k inštalácii v Návodoch.

### Poznámka
- AMS HT podľa Bambu Lab **nesuší samostatne** – sušenie vyžaduje vlastný napájací kábel a pripojenie 6-pin káblom k zapnutej tlačiarni. Pri A1 je preto prepínač vypnutý (pripojenie k A1 len cez A1 Series AMS Hub a nie spolu s AMS lite).

## [1.5.0] - 2026-11-29

### Zmenené – optimalizácia prevádzky (Cloudflare)
Princíp: **jedno veľké načítanie pri prvej návšteve, potom čo najmenej požiadaviek – najmä zápisov.**

- **Úplné offline úložisko aplikácie:** service worker pri prvom otvorení stiahne celú aplikáciu (94 súborov – kód, štýly, písma, obrázky, návody, .3mf projekty, databázu filamentov) a ďalej ju servíruje výhradne z cache. Opakované návštevy a prehliadanie = **0 požiadaviek na Cloudflare** (predtým ~20 požiadaviek / 139 kB pri každom otvorení).
- **Inkrementálne aktualizácie:** nová verzia porovná SHA-256 manifest a stiahne len zmenené súbory, nezmenené prekopíruje z predošlej cache. Kontrola novej verzie najviac raz za 24 h, prípadne ručne tlačidlom v pätičke.
- **Vlastné písma:** Roboto Flex a podmnožina Material Symbols (len použité ikony, 51 kB) sú súčasťou aplikácie – žiadne požiadavky na Google Fonts (predtým ~1,5 MB externých písiem).
- **Menšie súbory:** JavaScript zbalený a minifikovaný do jedného súboru (esbuild), minifikované CSS, kvantizované PNG (napr. ikona 512 px 204 kB → 6 kB).
- **Worker:** ETag a odpoveď 304, dlhé cache hlavičky pre obrázky (30 dní) a dáta (7 dní).
- **Menej čítaní D1:** revízie dát tímu a nastavení člena (`migrations/0002_revisions.sql`); ak sa od posledného stiahnutia nič nezmenilo, server odpovie jediným dotazom (`unchanged`). Pri štarte sa už nevolá `/api/auth/me` – reláciu overí stiahnutie dát. Opätovné otvorenie aplikácie do 2 min (pracovný režim) / 10 min (súkromný) nespraví žiadnu požiadavku.
- **Menej zápisov D1:** zmeny sa odosielajú v dávkach – zdieľané dáta 5 s po poslednej zmene, osobné nastavenia po 30 s, pri skrytí alebo zatvorení aplikácie hneď (keepalive). Dočasný stav rozhrania (otvorená záložka, filtre, krok návodu) sa už nesynchronizuje vôbec. Vlastný zápis bez cudzích zmien nevyvolá ďalšie stiahnutie (`fresh`).
- Pracovný režim: kontrola zmien tímu každých 5 min len kým je aplikácia viditeľná.
- Server pri prihlásení upratuje expirované relácie používateľa.

Namerané (pracovný účet): prehliadanie 10 obrazoviek 0 požiadaviek; 5 zmien nastavení → 1 zápis; 3 nové cievky → 1 zápis; opätovné otvorenie 0 požiadaviek; návrat do aplikácie 0 požiadaviek.

## [1.4.0] - 2026-11-29

### Pridané
- **Prihlásenie do aplikácie e-mailom a heslom** s dvoma režimami:
  - **Súkromný** – profily, sklad cievok a údržba patria len používateľovi a synchronizujú sa medzi jeho zariadeniami.
  - **Pracovný** – tím zdieľa kalibračné profily, sklad cievok, údržbu a počítadlá; nastavenia (tlačiareň, AMS, tryska, materiál, jazyk, téma, filtre, kalkulačka…) majú tímové predvolené hodnoty a každý člen si ukladá len vlastné odchýlky („Obnoviť tímové nastavenia“, „Nastaviť moje nastavenia ako predvolené pre tím“).
- Tímy: vytvorenie, pozvánka kódom, viac tímov na účet, role vlastník / správca / člen, odobratie člena, opustenie tímu.
- Stránka **Účet a tím**: prepínanie režimu a tímu, zmena mena a hesla, prenesenie dát z režimu bez účtu, odhlásenie, zmazanie účtu.
- Bezpečnosť: heslo sa na server neposiela (PBKDF2-SHA256, 210 000 iterácií v prehliadači), server ukladá len overovač so soľou; relácie v HttpOnly cookie (hash tokenu v DB), obmedzenie pokusov o prihlásenie, kontrola Origin.
- Backend na **Cloudflare D1** (`migrations/0001_accounts.sql`, `src/accounts.js`), synchronizácia po položkách s offline frontou.
- Úložisko v prehliadači oddelené podľa účtu a priestoru – súkromné a tímové dáta sa nemiešajú ani na jednom zariadení.
- Testy backendu nad skutočnou SQL schémou (node:sqlite) a klientskej synchronizácie; end-to-end scenár s vlastníkom a členom tímu.

### Zmenené
- Synchronizačný kód v Nástrojoch sa zobrazuje len pri používaní bez účtu.
- GitHub Actions pred nasadením aplikujú migrácie D1.

## [1.3.0] - 2026-11-29

### Pridané
- **Overenie so skutočným Bambu Studio 2.9.2**: skript `scripts/verify_bambu_studio.sh` slicuje 20 mm kocku s exportovaným presetom pre všetkých 126 kombinácií materiál × tlačiareň × tryska a kontroluje hodnoty v G-code (126/126 OK).
- **Projekty .3mf** na presnú kalibráciu prietoku pre H2S a A1 a trysky 0,2–0,8 mm, vygenerované a overené cez Bambu Studio CLI (`scripts/build_calibration_3mf.py`).
- **Kalibrácia podľa trysky**: profily sa ukladajú pre tlačiareň + trysku + materiál, preset dedí zo správneho profilu (napr. „Generic PLA @BBL H2S 0.2 nozzle“); staré profily sa preklopia na 0,4 mm.
- **Preset pre Bambu Studio priamo z databázy filamentov** (teploty výrobcu) a tlačidlo „Do skladu“.
- **Nástroje**: kalkulačka ceny tlače (materiál, elektrina, opotrebenie, kusy), sprievodca sušením podľa oficiálnej tabuľky Bambu Lab, sklad cievok s čítaním **NFC tagov OpenPrintTag** (Web NFC, Chrome na Androide), záloha a **end-to-end šifrovaná synchronizácia** medzi zariadeniami (AES-256, Cloudflare KV, bez účtu).
- **AMS lite** ako vybavenie pre A1 (pravidlá materiálov, cievky 40–68 mm / vnútorný priemer 53–58 mm, špecifikácie, údržba).
- **Samostatný návod pre H2S bez AMS** z vlastného Quick Start Guide.
- **Údržba podľa cievok a dátumu**: počítadlo cievok a hodín, stav „na rade / čoskoro / v poriadku“, intervaly v cievkach (rezačka, cold pull, PTFE).
- **Offline aplikácia (PWA)**: manifest, ikony, service worker s predcache jadra aplikácie.
- Prístupnosť: odkaz „Preskočiť na obsah“, viditeľný fokus; automatický audit axe-core (WCAG 2 A/AA) bez nálezov na všetkých obrazovkách.
- API Workera (`src/api.js`) a testy API, NFC dekodéra, nákladov, údržby a šifrovania.

### Zmenené
- Odporúčania sušenia v sekcii Problémy zosúladené s oficiálnou tabuľkou Bambu Lab.
- Vybavenie tlačiarne je všeobecné (AMS 2 Pro pre H2S, AMS lite pre A1).

## [1.2.0] - 2026-11-29

### Pridané
- Sekcia **Problémy** (riešenie problémov pri tlači): 18 najčastejších chýb – stringing, zlá vrchná plocha, pod-/nadextrúzia, warping, priľnavosť prvej vrstvy, slonia noha, delaminácia, ghosting, posun vrstiev, previsy, mostíky, šev, Z-banding, vlhký filament, rozmery, „špagety“, upchatá tryska.
- Ku každému problému vlastná ilustrácia „problém / správne“, príznaky, príčiny a očíslovaný postup opravy s presnými parametrami Bambu Studio (Proces / Filament, cesta v menu, interný kľúč) a odporúčanou zmenou.
- Prepojenie na príslušný kalibračný test, pojem v slovníku a video tipy; zobrazenie rozsahov pre aktuálny materiál a kalibrovanú teplotu.
- Vyhľadávanie a filtrovanie podľa kategórie.

## [1.1.0] - 2026-11-29

### Pridané
- **Kalibračný postup** prepojený s validáciou: 5 krokov (teplota, prietok, Pressure Advance, max. objemová rýchlosť, retrakcia) s odporúčanými rozsahmi testov pre tlačiareň a materiál, menu cestami v Bambu Studio a pomocnými výpočtami.
- Stiahnutie **STL kocky 20 mm** na presnú kalibráciu prietoku vrátane nastavení slicera.
- **Export presetu filamentu pre Bambu Studio** (.json, import cez Súbor → Import → Import Configs…), dedí zo systémového profilu Generic @BBL H2S/A1 (formát overený v zdrojoch Bambu Studio 02.09).
- Uložené kalibračné profily: validácia používa kalibrovanú max. objemovú rýchlosť a teplotu, tlačidlo „Použiť kalibrované hodnoty“.
- Modul **Bambu Studio**: priame odkazy na oficiálnu wiki (rýchly štart, kalibrácie, nastavenia, riešenie problémov, novinky), pracovný postup s aplikáciou, Bambu Handy.
- **Kompletné špecifikácie** H2S, A1 a AMS 2 Pro podľa návodov.
- **Údržba rozdelená na 3 zariadenia** (H2S, AMS 2 Pro, A1) podľa oficiálnej wiki, s intervalmi a záznamom „hotovo dnes“.
- Menu zostavy v hlavičke (prepínanie tlačiarne a AMS) a nové logo aplikácie.

### Zmenené
- Tlačiareň a AMS 2 Pro sú oddelené: AMS je vybavenie tlačiarne (len pre H2S); návod zobrazuje kroky AMS iba ak je AMS vo výbave.
- Menšie obrázky tlačiarní, prepracovaná obrazovka Zariadenia.
- Kontrola rozmeru modelu funguje aj pri zadaní len jedného rozmeru.

### Odstránené
- Všetko súvisiace s laserovým modulom (H2S Laser Full Combo, Bambu Suite, laserové kroky a kontroly).

## [1.0.0] - 2026-11-29

Prvé stabilné vydanie, nasadené online na Cloudflare Workers.

### Pridané
- Nasadenie na Cloudflare Workers (statické assety) – `wrangler.jsonc`, `npm run build`, `npm run deploy`.
- GitHub Actions: testy pri každom pull requeste, automatické nasadenie z vetvy `main` a GitHub Release z tagu `v*` s textom z changelogu.
- Zobrazenie verzie aplikácie v pätičke s odkazom na changelog.
- Skript `npm run release` na vydávanie verzií a test zhody verzie v `package.json`, `js/version.js` a `CHANGELOG.md`.
- Bezpečnostné a cache hlavičky (`_headers`).
- Nové interaktívne README so snímkami obrazovky.

## [0.2.0] - 2026-11-29

### Pridané
- Výber tlačiarne s PNG obrázkami: H2S, H2S AMS Combo, H2S Laser Full Combo a A1; výber riadi celú aplikáciu.
- Obrázkové návody na prvé spustenie H2S + AMS 2 Pro (26 krokov + krok pre Laser) a zostavenie A1 (19 krokov) s uloženým postupom.
- Vlastný slovník 3D tlače – 65 pojmov v 7 kategóriách (SK + EN).
- Zabudovaná databáza filamentov OpenPrintTag (144 značiek, 16 539 materiálov, MIT) s vyhľadávaním, filtrami a kompatibilitou s tlačiarňou a AMS 2 Pro.
- Odkazy na FilamentDB, Filament Cheat Sheet a 3D Filament Profiles.

### Zmenené
- Rozhranie prepracované podľa Material Design 3: navigačný rail / spodná lišta, svetlý a tmavý režim, živá validácia so slidermi a meračom prietoku.

## [0.1.0] - 2026-11-29

### Pridané
- Znalostná báza Bambu Lab H2S, A1 a AMS 2 Pro.
- Validácia nastavenia tlače voči hardvérovým limitom a pravidlám AMS 2 Pro.
- Kontrolné zoznamy pred tlačou (Pre-Flight Checklist).
- Kalibračné kalkulačky: prietok (presná a vizuálna metóda), max. objemová rýchlosť, Pressure Advance.
- Plán údržby a odkazy na wiki Bambu Studio, Bambu Handy a Bambu Suite.
- Slovenské rozhranie s anglickým fallbackom.

[Unreleased]: https://github.com/bucala/3DPrintGenWizard/compare/v1.11.5...HEAD
[1.11.5]: https://github.com/bucala/3DPrintGenWizard/compare/v1.11.4...v1.11.5
[1.11.4]: https://github.com/bucala/3DPrintGenWizard/compare/v1.11.3...v1.11.4
[1.11.3]: https://github.com/bucala/3DPrintGenWizard/compare/v1.11.2...v1.11.3
[1.11.2]: https://github.com/bucala/3DPrintGenWizard/compare/v1.11.1...v1.11.2
[1.11.1]: https://github.com/bucala/3DPrintGenWizard/compare/v1.11.0...v1.11.1
[1.11.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.10.1...v1.11.0
[1.10.1]: https://github.com/bucala/3DPrintGenWizard/compare/v1.10.0...v1.10.1
[1.10.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.6.1...v1.7.0
[1.6.1]: https://github.com/bucala/3DPrintGenWizard/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/bucala/3DPrintGenWizard/compare/v0.2.0...v1.0.0
[0.2.0]: https://github.com/bucala/3DPrintGenWizard/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/bucala/3DPrintGenWizard/releases/tag/v0.1.0
