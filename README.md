# 3DPrintGenWizard

Sprievodca 3D tlačou pre ekosystém **Bambu Lab** – tlačiarne **H2S** (PF003-S / PF003-L), **A1** (PF002-A) a zásobník **AMS 2 Pro** (SA007).
Primárny jazyk je slovenčina, sekundárny (fallback) angličtina; odborné výrazy sa uvádzajú aj s pôvodným anglickým názvom z dokumentácie Bambu Lab.

## Funkcie

- **Výber tlačiarne** – karty s PNG obrázkami H2S, H2S AMS Combo, H2S Laser Full Combo a A1; výber sa uloží a prispôsobí celú aplikáciu.
- **Obrázkové návody** – krokový sprievodca prvým spustením H2S + AMS 2 Pro (26 krokov, pri Laser verzii aj odistenie pumpy) a zostavením A1 (19 krokov) s ilustráciami z Quick Start Guide, uložením postupu a náhľadmi.
- **Databáza filamentov** – kompletná databáza [OpenPrintTag](https://github.com/OpenPrintTag/openprinttag-database) (144 značiek, 16 500+ materiálov, licencia MIT) s vyhľadávaním, filtrami a vyhodnotením kompatibility s vybranou tlačiarňou a AMS 2 Pro; tlačidlo „Použiť vo validácii“ prenesie teploty výrobcu. Odkazy na FilamentDB, Filament Cheat Sheet a 3D Filament Profiles.
- **Slovník 3D tlače** – vlastný slovník (65 pojmov, SK + EN) v 7 kategóriách s vyhľadávaním.
- **Material Design 3** – navigačný rail / spodná lišta, svetlý aj tmavý režim, živá validácia so slidermi.

- **Sprievodca (Wizard)** – validácia nastavenia tlače voči hardvérovým limitom:
  teplota trysky/podložky, rýchlosť, objemový prietok (mm³/s), priemer trysky, tlačový objem (aj s otočením o 90°),
  kompatibilita materiálu s tlačiarňou a s AMS 2 Pro (zakázané TPU ≤ 95A, TPE, PET-CF, CF/GF; vlhké PVA/BVOH; rozmery cievok),
  abrazívne materiály na nerezovej tryske A1, odporúčanie ohrevu komory na H2S.
- **Kontrola pred tlačou (Pre-Flight Checklist)** – H2S, H2S Laser Combo, A1, AMS 2 Pro.
- **Kalibrácia** – kalkulačky podľa kalibračného listu filamentu:
  presná a vizuálna metóda kalibrácie prietoku (Flow Rate), max. objemová rýchlosť (× 0,9 štandard / × 0,8 bezpečne),
  Pressure Advance s orientačnými rozsahmi, kalkulačka objemového prietoku.
- **Údržba** a **Zdroje** – plán údržby a odkazy na wiki Bambu Studio / Bambu Handy / Bambu Suite.

## Spustenie

Statická aplikácia bez build kroku (ES moduly), stačí ľubovoľný HTTP server:

```bash
npm start          # python3 -m http.server 8080 → http://localhost:8080
npm test           # node --test (Node 18+)
```

## Štruktúra

| Súbor | Obsah |
| :--- | :--- |
| `js/kb.js` | Znalostná báza: tlačiarne, AMS 2 Pro, materiály, kalibračné rozsahy, údržba, zdroje |
| `js/engine.js` | Validačné pravidlá a kalibračné výpočty (čisté funkcie) |
| `js/i18n.js` | Preklady SK / EN s fallbackom na angličtinu |
| `js/app.js` | Používateľské rozhranie (Material Design 3) |
| `js/guides.js` | Obrázkové návody H2S + AMS 2 Pro a A1 |
| `js/glossary.js` | Slovník 3D tlače |
| `data/openprinttag.json` | Zdestilovaná databáza OpenPrintTag (generuje `scripts/build_openprinttag.py`) |
| `assets/printers/` | PNG tlačiarní s priehľadným pozadím (generuje `scripts/cutout_printer.py`) |
| `assets/guides/` | Ilustrácie krokov návodov (WebP) |
| `docs/knowledge-base.md` | Systémový prompt a znalostná báza (zdrojový dokument) |
| `tests/` | Unit testy (`node --test`) |

## Aktualizácia databázy filamentov

```bash
git clone --depth 1 https://github.com/OpenPrintTag/openprinttag-database.git /tmp/opt
pip install pyyaml
python3 scripts/build_openprinttag.py /tmp/opt data/openprinttag.json
```

## Zdroje údajov

- Oficiálne špecifikácie a Quick Start Guide Bambu Lab (H2S, H2S AMS Combo, H2S Laser Full Combo, A1), `wiki.bambulab.com`.
- Orientačné rozsahy kalibrácie Pressure Advance a max. objemovej rýchlosti a kalibračný list filamentu: VYTISKNUTO.
- Teplotné rozsahy materiálov sú orientačné – vždy over údaje na cievke filamentu.
- Databáza materiálov: OpenPrintTag, © 2025 Prusa Research a.s., licencia MIT (`data/OPENPRINTTAG-LICENSE.txt`).
- Ilustrácie tlačiarní a krokov návodov pochádzajú z Quick Start Guide Bambu Lab (© Bambu Lab) a slúžia na osobné použitie s vlastnou tlačiarňou.

---

**EN:** Static web app (Slovak primary, English secondary) that validates print setups for Bambu Lab H2S / A1 / AMS 2 Pro,
shows pre-flight checklists, calibration calculators (flow rate, max volumetric speed, pressure advance), maintenance plans and wiki links.
Run with `npm start`, test with `npm test`.
