<div align="center">

<img src="assets/printers/h2s-ams.png" alt="Bambu Lab H2S AMS Combo" height="150">&nbsp;<img src="assets/printers/ams-ht.png" alt="Bambu Lab AMS HT" height="80">&nbsp;&nbsp;&nbsp;<img src="assets/printers/a1.png" alt="Bambu Lab A1" height="150">

# 3D Print Gen Wizard

**Interaktívny sprievodca 3D tlačou pre Bambu Lab H2S, A1, AMS 2 Pro a AMS HT**<br>
validácia · kalibrácia s exportom do Bambu Studio · obrázkové návody · 16 500+ filamentov · údržba · slovník · tímy · Fluent 2 UI

[![Live demo](https://img.shields.io/badge/▶_Spustiť_online-3dprintgenwizard.workers.dev-00AE42?style=for-the-badge&logo=cloudflare&logoColor=white)](https://3dprintgenwizard.marcel-bucala.workers.dev)

[![Verzia](https://img.shields.io/badge/verzia-1.11.1-107C41?style=flat-square)](CHANGELOG.md)
[![Changelog](https://img.shields.io/badge/changelog-Keep%20a%20Changelog-E05735?style=flat-square)](CHANGELOG.md)
[![Cloudflare Workers](https://img.shields.io/badge/hosting-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://3dprintgenwizard.marcel-bucala.workers.dev)
[![Fluent 2](https://img.shields.io/badge/UI-Fluent%202%20%2F%20Microsoft%20365-107C41?style=flat-square)](docs/DESIGN_SYSTEM.md)
[![Bez závislostí](https://img.shields.io/badge/runtime-0%20závislostí-success?style=flat-square)](#-architektúra)
[![Jazyk](https://img.shields.io/badge/jazyk-SK%20%7C%20EN-blue?style=flat-square)](#)
[![Bezpečnosť](https://img.shields.io/badge/bezpečnosť-CSP%20·%20CSRF%20·%20audit-107C41?style=flat-square)](docs/SECURITY.md)
[![WCAG 2.1 AA](https://img.shields.io/badge/prístupnosť-WCAG%202.1%20AA-107C41?style=flat-square)](docs/DESIGN_SYSTEM.md)
[![Licencia](https://img.shields.io/badge/licencia-MIT-lightgrey?style=flat-square)](LICENSE)

[**Spustiť aplikáciu**](https://3dprintgenwizard.marcel-bucala.workers.dev) · [Funkcie](#-funkcie) · [Snímky](#-snímky-obrazovky) · [Vývoj](#-vývoj) · [Nasadenie](#-nasadenie-na-cloudflare) · [Changelog](CHANGELOG.md)

</div>

---

## ✨ Funkcie

| | Modul | Čo robí |
|:-:|:--|:--|
| 🔐 | **Prihlásenie a tímy** | E-mail + heslo, režim **Súkromný** (vlastné dáta) alebo **Pracovný** (tím zdieľa profily, cievky a údržbu; nastavenia má každý vlastné oproti tímovým predvoleným). Pozvánky kódom, role, synchronizácia medzi zariadeniami. |
| 🖨️ | **Zariadenia** | Zostava = tlačiareň (**H2S** alebo **A1**) + vybavenie (**AMS 2 Pro** a voliteľne **AMS HT** pre H2S, **AMS lite** pre A1). Kompletné špecifikácie všetkých zariadení, rýchle prepínanie zostavy z hlavičky. |
| ✅ | **Živá validácia** | Používa tvoje **kalibrované profily** (max. objemová rýchlosť, teplota). |
| ✅ | **Limity a pravidlá** | Slidery pre teploty, výšku vrstvy, šírku čiary a rýchlosť. Kontroluje limity tlačiarne, objemový prietok (s meračom), tlačový objem, trysky a pravidlá **AMS 2 Pro** (zakázané TPU ≤ 95A, TPE, PET-CF a CF/GF; PVA/BVOH len suché; rozmery cievok) aj **AMS HT** (plné sušenie do 85 °C pre PA, PC, ABS…, bypass výstup pre TPU a CF/GF). |
| 📖 | **Obrázkové návody** | Krokový sprievodca **H2S** (19 krokov, s AMS 2 Pro 26) a **A1** (19 krokov) s ilustráciami, náhľadmi, uloženým postupom a ovládaním šípkami. |
| 🧵 | **Databáza filamentov** | Zabudovaná celá databáza [OpenPrintTag](https://github.com/OpenPrintTag/openprinttag-database): **144 značiek, 16 539 materiálov**. Ku každému filamentu **parametre tlače pre H2S aj A1** (teploty, podložky, komora, max. objemová rýchlosť, prietok, ventilátor, ideálne sušenie) s **označením zdroja**: výrobca, oficiálny preset Bambu Studio, generický profil pre typ alebo **komunita** (OrcaSlicer, SpoolmanDB). Teplota trysky je dostupná pri 94 % filamentov, sušenie pri 97 %. Filter „Len oficiálne parametre“. |
| 🎯 | **Kalibrácia → Bambu Studio** | 5-krokový postup pre filament (teplota, prietok, Pressure Advance, max. objemová rýchlosť, retrakcia) s odporúčanými rozsahmi testov. Kalibrácia podľa **trysky 0,2–0,8 mm**, hotový **projekt .3mf** na presnú kalibráciu prietoku a **export presetu filamentu (.json)** – oba **overené v skutočnom Bambu Studio 2.9.2** (126/126 kombinácií). |
| 🧰 | **Nástroje** | Kalkulačka ceny tlače, sušenie podľa oficiálnej tabuľky Bambu Lab (AMS 2 Pro, AMS HT, rúra, podložka), **sklad cievok s NFC (OpenPrintTag)**, záloha a **šifrovaná synchronizácia** medzi zariadeniami. |
| 📲 | **Offline aplikácia** | Inštalácia na plochu telefónu (PWA), funguje aj bez internetu. |
| 🩺 | **Problémy** | 18 chýb tlače (stringing, warping, vrchná plocha, ghosting…) s ilustráciou „problém / správne“, príčinami a presnými parametrami Bambu Studio na opravu, prepojené na kalibračné testy. |
| 🖥️ | **Bambu Studio** | Priame odkazy na oficiálnu wiki (kalibrácie, nastavenia, riešenie problémov), pracovný postup a Bambu Handy. |
| 📚 | **Slovník** | 69 vlastných pojmov v 7 kategóriách, slovensky aj anglicky, s vyhľadávaním. |
| 🛠️ | **Údržba** | Plány pre **H2S**, **AMS 2 Pro**, **AMS HT**, **A1** a **AMS lite** podľa oficiálnej wiki; počítadlo cievok a hodín, stav „na rade / čoskoro / v poriadku“. |
| 👥 | **Komunitné nastavenia a profily** | Pre H2S aj A1: odporúčané nastavenia tlačiarne s citovaným zdrojom (testy CNC Kitchen, Ellis’ Print Tuning Guide, SparkLab, fórum Bambu Lab) a **komunitné tlačové profily pre Bambu Studio** na stiahnutie (pevnosť, vysoké modely na A1) – dedia z oficiálneho profilu a sú overené slicovaním v Bambu Studio 2.9.2. |
| 🔍 | **Príkazová paleta** | **Ctrl/⌘ + K** alebo „/“ – rýchly prechod na stránky, materiály, problémy a pojmy, prepnutie tlačiarne, AMS, AMS HT, témy a jazyka. |
| 🛡️ | **Bezpečnosť** | Prísna CSP, ochrana pred CSRF, limity pokusov o prihlásenie (e-mail aj IP), HttpOnly `__Host-` cookie, ošetrenie údajov zdieľaných v tíme. Audit a testy: [`docs/SECURITY.md`](docs/SECURITY.md). |
| 🌗 | **Fluent 2 (Microsoft 365)** | Moderné UI podľa Microsoft 365 UI Kit: navigačný rail / spodná lišta, svetlý aj tmavý režim, SK/EN jedným klikom, **príkazová paleta Ctrl/⌘ + K**. Pravidlá v [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md). |

## 📸 Snímky obrazovky

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.webp" alt="Zariadenia"><br><sub><b>Zariadenia</b> – H2S + AMS 2 Pro + AMS HT a kompletné špecifikácie</sub></td>
    <td width="50%"><img src="docs/screenshots/wizard.webp" alt="Validácia"><br><sub><b>Živá validácia</b> – slidery, merač prietoku, rady pre AMS HT</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/guides.webp" alt="Návod"><br><sub><b>Obrázkový návod</b> – kroky s ilustráciami a postupom</sub></td>
    <td><img src="docs/screenshots/materials.webp" alt="Databáza filamentov"><br><sub><b>Databáza filamentov</b> – 16 539 materiálov, parametre pre H2S/A1 so zdrojom</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/troubleshoot.webp" alt="Problémy"><br><sub><b>Problémy</b> – prehľad chýb tlače</sub></td>
    <td><img src="docs/screenshots/troubleshoot-detail.webp" alt="Detail problému"><br><sub><b>Detail</b> – ilustrácia, príčiny a nastavenia v Bambu Studio</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/login.webp" alt="Prihlásenie"><br><sub><b>Prihlásenie</b> – súkromný alebo pracovný režim</sub></td>
    <td><img src="docs/screenshots/account.webp" alt="Účet a tím"><br><sub><b>Účet a tím</b> – pozvánka, členovia, tímové nastavenia</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/tools.webp" alt="Nástroje"><br><sub><b>Nástroje</b> – kalkulačka ceny tlače</sub></td>
    <td><img src="docs/screenshots/spools.webp" alt="Sklad cievok"><br><sub><b>Sklad cievok</b> – ručne, z databázy alebo cez NFC</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/calibration.webp" alt="Kalibrácia"><br><sub><b>Kalibrácia</b> – postup, výsledky a export presetu pre Bambu Studio</sub></td>
    <td><img src="docs/screenshots/maintenance.webp" alt="Údržba"><br><sub><b>Údržba</b> – H2S, AMS 2 Pro, AMS HT, A1 a AMS lite zvlášť</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/command-palette.webp" alt="Príkazová paleta"><br><sub><b>Príkazová paleta</b> – Ctrl/⌘ + K: stránky, materiály, problémy, pojmy</sub></td>
    <td><img src="docs/screenshots/dark.webp" alt="Tmavý režim"><br><sub><b>Tmavý režim</b> – Fluent 2 dark</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/drying.webp" alt="Sušenie"><br><sub><b>Sušenie</b> – oficiálna tabuľka, zvýraznené AMS HT</sub></td>
    <td></td>
  </tr>
</table>

<details>
<summary><b>📱 Mobilná verzia (tmavý režim)</b></summary>
<br>
<p align="center">
  <img src="docs/screenshots/mobile-login.webp" alt="Mobil – prihlásenie" width="240">
  <img src="docs/screenshots/mobile-home.webp" alt="Mobil – domov" width="240">
  <img src="docs/screenshots/mobile-calibration.webp" alt="Mobil – kalibrácia" width="240">
  <img src="docs/screenshots/mobile-maintenance.webp" alt="Mobil – údržba" width="240">
</p>
</details>

## 🚀 Rýchly štart

```bash
git clone https://github.com/bucala/3DPrintGenWizard.git
cd 3DPrintGenWizard
npm start            # http://localhost:8080 (statický server, bez build kroku)
```

<details>
<summary><b>Všetky príkazy</b></summary>

| Príkaz | Popis |
|:--|:--|
| `npm start` | Lokálny statický server (Python `http.server`) |
| `npm test` | Unit testy (`node --test`, Node 18+) |
| `npm run build` | Zostaví aplikáciu do `dist/` |
| `npm run preview` | Build + lokálny Cloudflare Worker (`wrangler dev`) |
| `npm run deploy` | Testy + build + nasadenie (Workers static assets) |
| `npm run deploy:embedded` | Nasadenie so súbormi zabalenými vo Worker skripte |
| `npm run release -- minor` | Vydanie novej verzie (changelog + verzia) |

</details>

## 🧭 Ako aplikácia funguje

```mermaid
flowchart LR
    A[🖨️ Zariadenia] --> B{Zostava<br/>H2S ± AMS 2 Pro · A1}
    B --> C[✅ Validácia]
    B --> D[📖 Návody]
    B --> E[🧵 Filamenty]
    B --> F[🛠️ Údržba]
    E -- „Použiť vo validácii“ --> C
    B --> G[🎯 Kalibrácia]
    P[🩺 Problémy] -- test --> G
    G -- uložený profil --> C
    G -- preset .json --> S[🖥️ Bambu Studio]
    E -- „Kalibrovať“ --> G
    KB[(Znalostná báza<br/>kb.js)] -.-> C & E & F
    OPT[(OpenPrintTag<br/>16 539 materiálov)] -.-> E
```

## 🏗 Architektúra

Čistý HTML + ES moduly, **bez frameworku a bez runtime závislostí**. Hosting je jeden Cloudflare Worker.

<details>
<summary><b>Štruktúra projektu</b></summary>

```text
3DPrintGenWizard/
├── index.html                 # shell aplikácie (top app bar, navigácia)
├── css/index.css              # vstup štýlov (styles.css + fluent.css)
├── css/styles.css             # rozloženie a štruktúra komponentov
├── css/fluent.css             # Fluent 2 tokeny, svetlá/tmavá téma, vzhľad komponentov
├── js/
│   ├── app.js                 # router a všetky obrazovky
│   ├── kb.js                  # znalostná báza: tlačiarne, AMS 2 Pro, AMS HT, AMS lite, materiály, kalibrácie
│   ├── engine.js              # validácia, kalibračný postup, export presetu, STL
│   ├── guides.js              # obrázkové návody H2S (± AMS 2 Pro) a A1
│   ├── devices.js             # kompletné špecifikácie H2S, A1, AMS 2 Pro, AMS HT, AMS lite
│   ├── maintenance.js         # údržba podľa Bambu Wiki (5 zariadení)
│   ├── troubleshoot.js        # chyby tlače, ilustrácie a opravy v Bambu Studio
│   ├── studio.js              # odkazy a menu Bambu Studio
│   ├── studio-profiles.js     # systémové profily Generic @BBL (základ exportu presetu)
│   ├── glossary.js            # slovník 3D tlače
│   ├── account.js             # účty, kľúč z hesla, synchronizácia tímu
│   ├── drying.js, tools.js    # sušenie, kalkulačka, šifrovaná synchronizácia
│   ├── nfc.js                 # čítanie NFC štítkov OpenPrintTag
│   ├── i18n.js, i18n-ui.js    # preklady SK (primárne) / EN (fallback)
│   └── version.js             # verzia aplikácie
├── src/                       # Worker: api.js, accounts.js (D1), security.js (CSP, CSRF)
├── migrations/                # schéma Cloudflare D1
├── data/openprinttag.json     # zdestilovaná databáza OpenPrintTag (MIT)
├── assets/printers/           # PNG tlačiarní s priehľadným pozadím
├── assets/guides/             # ilustrácie krokov (WebP)
├── scripts/                   # build, release, destilácia DB, výrez PNG
├── tests/                     # node:test – validácia, účty, bezpečnosť, obsah, verzia
├── docs/knowledge-base.md     # zdrojová znalostná báza (system prompt)
├── docs/DESIGN_SYSTEM.md      # pravidlá dizajnu (Fluent 2 / Microsoft 365)
├── docs/SECURITY.md           # bezpečnostný audit a opatrenia
├── CLAUDE.md                  # pokyny pre AI agentov
├── wrangler.jsonc             # Cloudflare Workers – static assets
└── CHANGELOG.md
```

</details>

<details>
<summary><b>Validačné pravidlá (výber)</b></summary>

| Pravidlo | H2S | A1 |
|:--|:-:|:-:|
| Max. teplota trysky / podložky | 350 / 120 °C | 300 / 100 °C |
| Max. rýchlosť / prietok | 1000 mm/s · 40 mm³/s | 500 mm/s · 28 mm³/s |
| Tlačový objem | 340 × 320 × 340 mm | 256 × 256 × 256 mm |
| Abrazívne CF/GF | ✅ kalená tryska | ⛔ nerezová tryska |
| ABS / ASA / PC / PA | ✅ + ohrev komory 65 °C | ⚠️ neodporúča sa |
| AMS 2 Pro | ✅ | ⛔ (A1 používa AMS lite) |
| AMS HT (sušenie do 85 °C) | ✅ popri AMS 2 Pro | ⛔ v aplikácii (len cez A1 AMS Hub, nie s AMS lite) |

</details>

## ☁️ Nasadenie na Cloudflare

Aplikácia beží na **[3dprintgenwizard.marcel-bucala.workers.dev](https://3dprintgenwizard.marcel-bucala.workers.dev)**.

<details>
<summary><b>Ručné nasadenie</b></summary>

```bash
npx wrangler login         # alebo nastav CLOUDFLARE_API_TOKEN
npm run deploy             # Workers static assets (odporúčané)
npm run deploy:embedded    # záložný spôsob: súbory zabalené v skripte Workera
```

</details>

<details>
<summary><b>Automatické nasadenie cez GitHub Actions</b></summary>

Workflow [`ci-deploy.yml`](.github/workflows/ci-deploy.yml) spúšťa testy pri každom pull requeste a po pushi do `main` aplikáciu nasadí.
V repozitári nastav:

| Typ | Názov | Hodnota |
|:--|:--|:--|
| Secret | `CLOUDFLARE_API_TOKEN` | token s právom *Workers Scripts: Edit* |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | ID Cloudflare účtu |
| Variable | `CLOUDFLARE_WORKERS_SUBDOMAIN` | `marcel-bucala` |

</details>

## ⚡ Prevádzka a Cloudflare

Aplikácia je navrhnutá tak, aby po prvom načítaní takmer nezaťažovala Cloudflare (Workers požiadavky, čítania a zápisy D1).

| Situácia | Požiadavky na Cloudflare |
|:--|:--|
| Prvá návšteva | ~100 súborov naraz (celá aplikácia do offline cache, ~5 MB) |
| Opätovné otvorenie, prehliadanie, návody, databáza filamentov | **0** |
| Nová verzia aplikácie | len zmenené súbory (porovnanie SHA-256), kontrola max. 1× za 24 h |
| Zmeny nastavení (tlačiareň, téma…) | 1 zápis 30 s po poslednej zmene alebo pri zatvorení |
| Zmeny zdieľaných dát (cievky, profily, údržba) | 1 zápis 5 s po poslednej zmene alebo pri zatvorení |
| Kontrola zmien tímu | pri otvorení (najskôr po 2 min) a každých 5 min, kým je aplikácia viditeľná; bez zmien = 1 dotaz D1 |
| Súkromný režim | stiahnutie pri otvorení najskôr po 10 min |

> 💡 Režim *Workers static assets* (`npm run deploy`, napr. cez GitHub Actions) servíruje aj prvú návštevu bez spúšťania Workera – Worker sa volá len pre `/api/*`.
> Fotky cievok v databáze filamentov sa načítavajú priamo z `files.openprinttag.org`, nie z Cloudflare.

## 📝 Verzie a changelog

Projekt používa [sémantické verzovanie](https://semver.org/lang/cs/) a [Keep a Changelog](https://keepachangelog.com/sk/1.1.0/). Aktuálna verzia **1.11.1** sa zobrazuje v pätičke aplikácie.

```bash
# 1. zmeny zapisuj do sekcie [Unreleased] v CHANGELOG.md
# 2. vydanie:
npm run release -- minor          # alebo major / patch / 1.2.3
git commit -am "Release v1.1.0" && git tag v1.1.0 && git push --follow-tags
```

Tag `v*` spustí workflow [`release.yml`](.github/workflows/release.yml), ktorý vytvorí GitHub Release s textom z changelogu. Test `tests/release.test.js` stráži, aby sa verzia v `package.json`, `js/version.js` a `CHANGELOG.md` zhodovala.

## ✅ Overenie so skutočným Bambu Studio

<details>
<summary><b>Ako sú overené presety a projekty .3mf</b></summary>

Bambu Studio (flatpak `com.bambulab.BambuStudio`) sa dá spustiť v príkazovom riadku. Skript vygeneruje preset pre každý materiál × tlačiareň × trysku, slicuje 20 mm kocku a v G-code skontroluje flow ratio, max. objemovú rýchlosť, teplotu a názov presetu:

```bash
flatpak install flathub com.bambulab.BambuStudio
scripts/verify_bambu_studio.sh            # → OK=126 FAIL=0
python3 scripts/build_calibration_3mf.py /var/lib/flatpak/app/com.bambulab.BambuStudio/current/active/files/share/BambuStudio/profiles/BBL assets/calibration
```

Grafický import (*Súbor → Import → Import Configs…*) používa rovnaký parser konfigurácie.

</details>

## 👥 Účty a režimy

> ⏸️ **Dočasne vypnuté:** profily (prihlásenie, účty, tímy) sú v aplikácii skryté – otvára sa rovno a dáta ostávajú v zariadení. Zapnutie: `ACCOUNTS_UI = true` v `js/app.js`. Cloudflare Access je tiež vypnutý (premenné `ACCESS_*` v `wrangler*.jsonc` sú zakomentované).

| | Súkromný režim | Pracovný režim |
|:--|:--|:--|
| Kalibračné profily, sklad cievok, údržba, počítadlá | len tvoje | **spoločné pre celý tím** |
| Nastavenia (tlačiareň, AMS, tryska, materiál, jazyk, téma, filtre, kalkulačka, postup v návodoch) | tvoje | **tímové predvolené + tvoje odchýlky** |
| Prístup | **Cloudflare Access** (jednorazový kód na e-mail, bez hesla) alebo e-mail + vygenerované heslo | rovnako, do tímu cez kód pozvánky |

### 🔑 Prihlásenie cez Cloudflare Access (odporúčané, zadarmo, bez domény)

Správca povolí konkrétne e-maily v Cloudflare. Používateľ zadá svoj e-mail, Cloudflare mu pošle **jednorazový kód** (zo svojej domény) a aplikácia prevezme overený e-mail – **žiadne heslá**. Neschválený človek sa nedostane ani na stránku. Zadarmo do 50 používateľov (Cloudflare Zero Trust Free).

1. **Zero Trust:** v [dashboarde Cloudflare](https://dash.cloudflare.com) otvor **Zero Trust**, zvoľ názov tímu (napr. `dielna` → `dielna.cloudflareaccess.com`) a plán **Free**.
2. **Access pre aplikáciu:** **Workers & Pages → 3dprintgenwizard → Settings → Domains & Routes** (alebo záložka **Domains**) → pri `workers.dev` klikni **Enable Cloudflare Access**. V okne sa zobrazí **AUD tag** a **team domain** – tie dve hodnoty pošli správcovi aplikácie (nie sú tajné).
3. **Povolené e-maily:** **Manage Cloudflare Access → Policies → Include → Emails** – dopíš e-maily ľudí (firemné aj súkromné). Metóda prihlásenia: **One-time PIN**. Dĺžku prihlásenia (Session duration) odporúčam 1 mesiac.
4. **Aplikácia:** nastaviť premenné Workera `ACCESS_TEAM_DOMAIN` a `ACCESS_AUD` (alebo `TEAM_DOMAIN` a `POLICY_AUD`) a nasadiť. Worker potom overuje podpis každého tokenu Access (RS256, publikum, vydavateľ, platnosť) a bez neho API nepustí.

Nového kolegu pridáš dopísaním e-mailu do politiky; odobratie = zmazanie e-mailu z politiky (a v aplikácii ho v Účet → Tím odober z tímu).

<details>
<summary><b>Bezpečnosť účtov</b></summary>

- **Režim Cloudflare Access:** aplikácia nepoužíva heslá; registrácia, prihlásenie heslom aj obnova hesla sú vypnuté. Účet sa vytvorí pri prvom vstupe overeného e-mailu. Relácia aplikácie platí len pre človeka, ktorého práve overil Access (ukradnutá cookie s inou identitou neprejde). Odhlásenie ukončí len reláciu aplikácie – prihlásenie v Access ostáva (riadi ho správca dĺžkou relácie a zoznamom e-mailov), takže návrat nevyžaduje nový kód.

- **Heslo si používateľ nevolí.** Server ho vygeneruje (4 × 5 znakov, ≈ 99 bitov náhodnosti) a pošle na registrovaný e-mail cez Cloudflare Email Service. V aplikácii sa tak nikdy neobjaví firemné ani inde použité heslo a doručenie zároveň overí vlastníctvo e-mailu.
- **Nové heslo** (Účet → Nové heslo) a **Zabudnuté heslo** (jednorazový odkaz e-mailom, platí 30 minút) vždy vygenerujú nové heslo a pošlú ho e-mailom; ostatné zariadenia sa odhlásia.
- Pri prihlásení sa posiela len kľúč `SHA-256("3dpgw:v2:" ‖ e-mail ‖ heslo)`, server uloží len `SHA-256(soľ ‖ kľúč)`. Staršie účty s vlastným heslom (PBKDF2) fungujú, kým si nevygenerujú nové.
- Registrácia ani obnova neprezradia, či e-mail už má účet; najviac 3 e-maily na adresu a 10 registrácií z IP za hodinu.
- Relácia je náhodný 256-bitový token v cookie `__Host-sess` (`HttpOnly; Secure; SameSite=Lax`), v databáze je len jeho hash; platnosť 30 dní.
- Limity pokusov o prihlásenie (e-mail aj IP), prísna CSP a ochrana pred CSRF – pozri [`docs/SECURITY.md`](docs/SECURITY.md).

**Nastavenie e-mailu (Cloudflare Email Service):** doména v Cloudflare DNS → *Compute → Email Service → Email Sending → Onboard Domain* (vyžaduje plán Workers Paid na odosielanie ľubovoľným príjemcom) → premenná `MAIL_FROM` (napr. `noreply@tvoja-domena.sk`) vo Workeri. Väzba `EMAIL` je už v `wrangler*.jsonc`. Bez nastaveného e-mailu sú registrácia a obnova hesla vypnuté (prihlásenie existujúcich účtov funguje).

</details>

## 🛡️ Bezpečnosť

Prísna Content-Security-Policy, ochrana pred CSRF, limity pokusov o prihlásenie (e-mail aj IP), HttpOnly `__Host-` cookie a ošetrenie všetkých údajov zdieľaných v tíme. Výsledky auditu a testy: [`docs/SECURITY.md`](docs/SECURITY.md).

## 🔐 Synchronizácia a súkromie

Synchronizácia nepotrebuje účet. Dáta sa v prehliadači zašifrujú (PBKDF2 + AES-256-GCM) kľúčom odvodeným zo synchronizačného kódu a na server (Cloudflare KV) sa uloží len šifrovaný blok pod SHA-256 kódu. Server nevidí kód ani obsah; neaktívne záznamy sa po roku zmažú.

## 🔄 Aktualizácia databázy filamentov

```bash
git clone --depth 1 https://github.com/OpenPrintTag/openprinttag-database.git /tmp/opt
pip install pyyaml
python3 scripts/build_openprinttag.py /tmp/opt data/openprinttag.json
```

## 📚 Zdroje a licencie

- **Špecifikácie:** oficiálna dokumentácia a Quick Start Guide Bambu Lab, [wiki.bambulab.com](https://wiki.bambulab.com).
- **Databáza materiálov:** [OpenPrintTag](https://github.com/OpenPrintTag/openprinttag-database) © 2025 Prusa Research a.s., licencia MIT (`data/OPENPRINTTAG-LICENSE.txt`).
- **Parametre tlače k filamentom** (`data/filament-profiles.json`, `scripts/build_filament_profiles.py`) – preberajú sa len číselné parametre s uvedením zdroja:
  - *oficiálne:* systémové presety [Bambu Studio](https://github.com/bambulab/BambuStudio/tree/master/resources/profiles/BBL/filament) 2.9.2 (Bambu Lab a výrobcovia, ktorých presety sú v Bambu Studio),
  - *komunita:* [OrcaSlicer – OrcaFilamentLibrary](https://github.com/SoftFever/OrcaSlicer/tree/main/resources/profiles/OrcaFilamentLibrary) a [SpoolmanDB](https://github.com/Donkie/SpoolmanDB) (MIT),
  - *sušenie:* údaje výrobcu z OpenPrintTag, inak oficiálna tabuľka Bambu Lab podľa typu materiálu.
- **Komunitné odporúčania** (`js/community.js`): [CNC Kitchen](https://www.cnckitchen.com/blog), [Ellis’ Print Tuning Guide](https://ellis3dp.com/Print-Tuning-Guide/), [SparkLab UNBC](https://sparklab.unbc.ca/?p=672), [fórum Bambu Lab](https://forum.bambulab.com) – každé odporúčanie v aplikácii odkazuje na konkrétny článok; profily nie sú oficiálnymi profilmi týchto autorov.
- **Ďalšie databázy (iba odkazy):** [FilamentDB](https://filamentdb.app/#explorer) · [Filament Cheat Sheet](https://filamentcheatsheet.com/database/) · [3D Filament Profiles](https://3dfilamentprofiles.com/).
- **Kalibračné rozsahy:** VYTISKNUTO.
- **Ilustrácie** tlačiarní a krokov návodov pochádzajú z Quick Start Guide Bambu Lab (© Bambu Lab). Projekt na ne nemá licenciu – sú určené len na interné použitie a pri výzve Bambu Lab sa odstránia (zoznam súborov v [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)).
- **Licencia:** vlastný kód je pod MIT (`LICENSE`). Súbory s parametrami z Bambu Studio a OrcaSlicer (`js/studio-profiles.js`, `data/filament-profiles.json`, `assets/calibration/*.3mf`) sú vedené pod AGPL-3.0 (`LICENSES/AGPL-3.0.txt`). Písma: Roboto Flex (OFL 1.1), Material Symbols (Apache 2.0). Úplný súpis a výsledok licenčného auditu: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- Teplotné rozsahy v znalostnej báze sú orientačné – vždy over údaje na cievke filamentu.

<details>
<summary><b>🇬🇧 English summary</b></summary>

**3D Print Gen Wizard** is an interactive assistant for Bambu Lab **H2S**, **A1** and **AMS 2 Pro** (Slovak UI with English fallback).
It validates print settings live against printer limits and AMS 2 Pro rules, has step-by-step picture setup guides, the full OpenPrintTag filament database (16,539 materials) with per-printer compatibility, calibration calculators, a glossary, maintenance plans and wiki links.
Built with plain ES modules and Fluent 2 design tokens, no runtime dependencies, hosted on Cloudflare Workers.
Run `npm start` locally, `npm test` for tests and `npm run deploy` to deploy.

</details>

<div align="center"><sub>Vytvorené pre majiteľov Bambu Lab H2S a A1 · <a href="CHANGELOG.md">v1.11.1</a></sub></div>
