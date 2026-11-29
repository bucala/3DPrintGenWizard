<div align="center">

<img src="assets/printers/h2s-ams.png" alt="Bambu Lab H2S AMS Combo" height="150">&nbsp;&nbsp;&nbsp;<img src="assets/printers/a1.png" alt="Bambu Lab A1" height="150">

# 3D Print Gen Wizard

**Interaktívny sprievodca 3D tlačou pre Bambu Lab H2S, A1 a AMS 2 Pro**<br>
validácia nastavení · obrázkové návody · 16 500+ filamentov · kalibrácie · slovník

[![Live demo](https://img.shields.io/badge/▶_Spustiť_online-3dprintgenwizard.workers.dev-00AE42?style=for-the-badge&logo=cloudflare&logoColor=white)](https://3dprintgenwizard.marcel-bucala.workers.dev)

[![Verzia](https://img.shields.io/badge/verzia-1.0.0-006d32?style=flat-square)](CHANGELOG.md)
[![Changelog](https://img.shields.io/badge/changelog-Keep%20a%20Changelog-E05735?style=flat-square)](CHANGELOG.md)
[![Cloudflare Workers](https://img.shields.io/badge/hosting-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://3dprintgenwizard.marcel-bucala.workers.dev)
[![Material Design 3](https://img.shields.io/badge/UI-Material%20Design%203-757575?style=flat-square&logo=materialdesign&logoColor=white)](https://m3.material.io)
[![Bez závislostí](https://img.shields.io/badge/runtime-0%20závislostí-success?style=flat-square)](#-architektúra)
[![Jazyk](https://img.shields.io/badge/jazyk-SK%20%7C%20EN-blue?style=flat-square)](#)
[![Licencia](https://img.shields.io/badge/licencia-MIT-lightgrey?style=flat-square)](LICENSE)

[**Spustiť aplikáciu**](https://3dprintgenwizard.marcel-bucala.workers.dev) · [Funkcie](#-funkcie) · [Snímky](#-snímky-obrazovky) · [Vývoj](#-vývoj) · [Nasadenie](#-nasadenie-na-cloudflare) · [Changelog](CHANGELOG.md)

</div>

---

## ✨ Funkcie

| | Modul | Čo robí |
|:-:|:--|:--|
| 🖨️ | **Výber tlačiarne** | Karty s obrázkami **H2S**, **H2S AMS Combo**, **H2S Laser Full Combo** a **A1**. Výber sa uloží a prispôsobí celú aplikáciu. |
| ✅ | **Živá validácia** | Slidery pre teploty, výšku vrstvy, šírku čiary a rýchlosť. Kontroluje limity tlačiarne, objemový prietok (s meračom), tlačový objem, trysky a pravidlá **AMS 2 Pro** (zakázané TPU ≤ 95A, TPE, PET-CF a CF/GF; PVA/BVOH len suché; rozmery cievok). |
| 📖 | **Obrázkové návody** | Krokový sprievodca **H2S + AMS 2 Pro** (26 krokov, pri verzii Laser aj krok so skrutkou pumpy) a **A1** (19 krokov) s ilustráciami, náhľadmi, uloženým postupom a ovládaním šípkami. |
| 🧵 | **Databáza filamentov** | Zabudovaná celá databáza [OpenPrintTag](https://github.com/OpenPrintTag/openprinttag-database): **144 značiek, 16 539 materiálov**. Vyhľadávanie, filtre a kompatibilita s vybranou tlačiarňou; tlačidlo „Použiť vo validácii“ prenesie teploty výrobcu. |
| 🎯 | **Kalibrácie** | Prietok (presná metóda s vázovou kockou aj vizuálna), max. objemová rýchlosť (× 0,9 / × 0,8), Pressure Advance s orientačnými rozsahmi, kalkulačka prietoku. |
| 📚 | **Slovník** | 65 vlastných pojmov v 7 kategóriách, slovensky aj anglicky, s vyhľadávaním. |
| 🛠️ | **Údržba a zdroje** | Plán údržby H2S/A1 a odkazy na wiki Bambu Studio, Bambu Handy a Bambu Suite. |
| 🌗 | **Material Design 3** | Navigačný rail na počítači a spodná lišta na mobile, svetlý aj tmavý režim, SK/EN jedným klikom. |

## 📸 Snímky obrazovky

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.webp" alt="Výber tlačiarne"><br><sub><b>Výber tlačiarne</b> – PNG karty a parametre</sub></td>
    <td width="50%"><img src="docs/screenshots/wizard.webp" alt="Validácia"><br><sub><b>Živá validácia</b> – slidery, merač prietoku, checklist</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/guides.webp" alt="Návod"><br><sub><b>Obrázkový návod</b> – kroky s ilustráciami a postupom</sub></td>
    <td><img src="docs/screenshots/materials.webp" alt="Databáza filamentov"><br><sub><b>Databáza filamentov</b> – 16 539 materiálov a kompatibilita</sub></td>
  </tr>
</table>

<details>
<summary><b>📱 Mobilná verzia (tmavý režim)</b></summary>
<br>
<p align="center">
  <img src="docs/screenshots/mobile-home.webp" alt="Mobil – domov" width="240">
  <img src="docs/screenshots/mobile-guides.webp" alt="Mobil – návod" width="240">
  <img src="docs/screenshots/mobile-glossary.webp" alt="Mobil – slovník" width="240">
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
    A[🖨️ Výber tlačiarne] --> B{Konfigurácia<br/>H2S · AMS · Laser · A1}
    B --> C[✅ Validácia]
    B --> D[📖 Návody]
    B --> E[🧵 Filamenty]
    B --> F[🛠️ Údržba]
    E -- „Použiť vo validácii“ --> C
    C --> G[🎯 Kalibrácia]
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
├── css/styles.css             # Material Design 3 tokeny, svetlý/tmavý režim
├── js/
│   ├── app.js                 # router a všetky obrazovky
│   ├── kb.js                  # znalostná báza: tlačiarne, AMS 2 Pro, materiály, kalibrácie
│   ├── engine.js              # validácia, kalibračné výpočty, kompatibilita filamentov
│   ├── guides.js              # obrázkové návody H2S + AMS 2 Pro a A1
│   ├── glossary.js            # slovník 3D tlače
│   ├── i18n.js, i18n-ui.js    # preklady SK (primárne) / EN (fallback)
│   └── version.js             # verzia aplikácie
├── data/openprinttag.json     # zdestilovaná databáza OpenPrintTag (MIT)
├── assets/printers/           # PNG tlačiarní s priehľadným pozadím
├── assets/guides/             # ilustrácie krokov (WebP)
├── scripts/                   # build, release, destilácia DB, výrez PNG
├── tests/                     # node:test – validácia, obsah, verzia
├── docs/knowledge-base.md     # zdrojová znalostná báza (system prompt)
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

## 📝 Verzie a changelog

Projekt používa [sémantické verzovanie](https://semver.org/lang/cs/) a [Keep a Changelog](https://keepachangelog.com/sk/1.1.0/). Aktuálna verzia **1.0.0** sa zobrazuje v pätičke aplikácie.

```bash
# 1. zmeny zapisuj do sekcie [Unreleased] v CHANGELOG.md
# 2. vydanie:
npm run release -- minor          # alebo major / patch / 1.2.3
git commit -am "Release v1.1.0" && git tag v1.1.0 && git push --follow-tags
```

Tag `v*` spustí workflow [`release.yml`](.github/workflows/release.yml), ktorý vytvorí GitHub Release s textom z changelogu. Test `tests/release.test.js` stráži, aby sa verzia v `package.json`, `js/version.js` a `CHANGELOG.md` zhodovala.

## 🔄 Aktualizácia databázy filamentov

```bash
git clone --depth 1 https://github.com/OpenPrintTag/openprinttag-database.git /tmp/opt
pip install pyyaml
python3 scripts/build_openprinttag.py /tmp/opt data/openprinttag.json
```

## 📚 Zdroje a licencie

- **Špecifikácie:** oficiálna dokumentácia a Quick Start Guide Bambu Lab, [wiki.bambulab.com](https://wiki.bambulab.com).
- **Databáza materiálov:** [OpenPrintTag](https://github.com/OpenPrintTag/openprinttag-database) © 2025 Prusa Research a.s., licencia MIT (`data/OPENPRINTTAG-LICENSE.txt`).
- **Ďalšie databázy (iba odkazy):** [FilamentDB](https://filamentdb.app/#explorer) · [Filament Cheat Sheet](https://filamentcheatsheet.com/database/) · [3D Filament Profiles](https://3dfilamentprofiles.com/).
- **Kalibračné rozsahy:** VYTISKNUTO.
- **Ilustrácie** tlačiarní a krokov návodov pochádzajú z Quick Start Guide Bambu Lab (© Bambu Lab) a slúžia na osobné použitie s vlastnou tlačiarňou.
- Teplotné rozsahy v znalostnej báze sú orientačné – vždy over údaje na cievke filamentu.

<details>
<summary><b>🇬🇧 English summary</b></summary>

**3D Print Gen Wizard** is an interactive assistant for Bambu Lab **H2S**, **A1** and **AMS 2 Pro** (Slovak UI with English fallback).
It validates print settings live against printer limits and AMS 2 Pro rules, has step-by-step picture setup guides, the full OpenPrintTag filament database (16,539 materials) with per-printer compatibility, calibration calculators, a glossary, maintenance plans and wiki links.
Built with plain ES modules and Material Design 3, no runtime dependencies, hosted on Cloudflare Workers.
Run `npm start` locally, `npm test` for tests and `npm run deploy` to deploy.

</details>

<div align="center"><sub>Vytvorené pre majiteľov Bambu Lab H2S a A1 · <a href="CHANGELOG.md">v1.0.0</a></sub></div>
