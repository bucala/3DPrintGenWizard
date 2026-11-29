# Changelog

Všetky významné zmeny projektu **3DPrintGenWizard** sú zaznamenané v tomto súbore.
Formát vychádza z [Keep a Changelog](https://keepachangelog.com/sk/1.1.0/) a projekt používa [sémantické verzovanie](https://semver.org/lang/cs/).

Nová verzia sa vydáva príkazom `npm run release -- <major|minor|patch>` – presunie sekciu *Unreleased* pod nové číslo verzie.

## [Unreleased]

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

[Unreleased]: https://github.com/bucala/3DPrintGenWizard/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/bucala/3DPrintGenWizard/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/bucala/3DPrintGenWizard/compare/v0.2.0...v1.0.0
[0.2.0]: https://github.com/bucala/3DPrintGenWizard/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/bucala/3DPrintGenWizard/releases/tag/v0.1.0
