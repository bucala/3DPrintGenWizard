# Licencie a obsah tretích strán

Licenčný audit: 30. 11. 2026. Toto nie je právne stanovisko – je to súpis všetkého cudzieho obsahu v projekte, jeho licencií, povinností a zostávajúcich rizík.

## Súhrn

| Časť | Licencia | Stav |
|:--|:--|:--|
| Vlastný kód aplikácie, štýly, texty, slovník, ilustrácie problémov, logo a ikony | **MIT** (`LICENSE`) | ✅ |
| Databáza filamentov OpenPrintTag | MIT | ✅ licencia priložená |
| SpoolmanDB (komunitné parametre filamentov) | MIT | ✅ licencia priložená |
| Písmo Roboto Flex | SIL OFL 1.1 | ✅ licencia priložená |
| Ikony Material Symbols | Apache 2.0 | ✅ licencia priložená |
| Parametre z presetov Bambu Studio a OrcaSlicer | AGPL-3.0 (zdroj) | ✅ dotknuté súbory vedené pod AGPL-3.0, zdrojový kód na požiadanie (uvedené v pätičke aplikácie) |
| Obrázky tlačiarní a ilustrácie návodov z Quick Start Guide Bambu Lab | © Bambu Lab, **bez licencie** | ⚠️ len interné použitie, riziko akceptované vlastníkom projektu |
| Preložené texty krokov návodov a údržby podľa dokumentácie Bambu Lab | © Bambu Lab (odvodené dielo) | ⚠️ ako vyššie |
| Ochranné známky Bambu Lab, Bambu Studio, Microsoft 365, CNC Kitchen… | ochranné známky vlastníkov | ✅ len popisné použitie, vyhlásenie v pätičke |

> **Zmena licencie projektu tento problém nevyrieši.** Licencia projektu (MIT) môže udeliť práva len k vlastnému dielu. Práva k obrázkom a textom Bambu Lab udeliť nemôže – na tie treba súhlas Bambu Lab, alebo ich nahradiť vlastnými.

## 1. Vlastné dielo – MIT

Všetky súbory, ktoré nie sú uvedené nižšie: `js/`, `src/`, `css/`, `scripts/`, `tests/`, `index.html`, `assets/logo.svg`, `assets/icons/`, `assets/printers/ams-lite.svg`, schematické SVG v `js/troubleshoot.js`, slovník, komunitné odporúčania napísané vlastnými slovami s odkazom na zdroj (`js/community.js`).

`assets/printers/ams-ht.png` – vytvoril vlastník projektu (vlastná/AI kresba). Logo Bambu Lab na nej je súčasť zobrazeného produktu (popisné použitie ochrannej známky).

## 2. Open-source dáta a písma

| Súbor | Zdroj | Licencia | Povinnosť | Splnené |
|:--|:--|:--|:--|:--|
| `data/openprinttag.json` | [OpenPrintTag database](https://github.com/OpenPrintTag/openprinttag-database) © Prusa Research a.s. | MIT | priložiť copyright a licenciu | `data/OPENPRINTTAG-LICENSE.txt` |
| `data/filament-profiles.json` (časť „spoolman“) | [SpoolmanDB](https://github.com/Donkie/SpoolmanDB) © Donkie | MIT | priložiť copyright a licenciu | `data/SPOOLMANDB-LICENSE.txt` |
| `assets/fonts/roboto-flex-*.woff2` | [Roboto Flex](https://github.com/googlefonts/roboto-flex) | SIL OFL 1.1 (bez vyhradeného názvu) | priložiť licenciu, písmo nepredávať samostatne; podmnožina je povolená | `assets/fonts/OFL-RobotoFlex.txt` |
| `assets/fonts/material-symbols-rounded-subset.woff2` | [Material Symbols](https://github.com/google/material-design-icons) | Apache 2.0 | priložiť licenciu, uviesť zmeny (podmnožina ikon) | `assets/fonts/LICENSE-MaterialSymbols.txt`, `scripts/update_fonts.py` |

Fotky cievok v databáze sa **neukladajú v projekte** – načítavajú sa priamo z `files.openprinttag.org` (odkaz, nie kópia).

## 3. Parametre z Bambu Studio a OrcaSlicer – AGPL-3.0

Bambu Studio a OrcaSlicer sú pod licenciou AGPL-3.0 vrátane systémových profilov. Projekt z nich preberá len číselné tlačové parametre (teploty, rýchlosti, prietoky) s uvedením zdroja. Takéto technické údaje sú pravdepodobne fakty, ktoré autorské právo nechráni. Pre istotu sú však **súbory s týmito údajmi vedené pod AGPL-3.0** (`LICENSES/AGPL-3.0.txt`):

- `js/studio-profiles.js` – hodnoty generických profilov Bambu Studio 2.9.2,
- `data/filament-profiles.json` – parametre z presetov Bambu Studio 2.9.2 a OrcaSlicer (OrcaFilamentLibrary); údaje SpoolmanDB v tom istom súbore sú pod MIT,
- `assets/calibration/*.3mf` – projekty vygenerované Bambu Studio CLI (obsahujú nastavenia z jeho profilov),
- presety exportované aplikáciou (dedia z profilov Bambu Studio).

**Čo z toho vyplýva:** aplikácia ako celok obsahuje časti pod AGPL-3.0. Kto ju používa cez sieť, musí mať prístup k zdrojovému kódu – repozitár je súkromný, preto pätička aplikácie uvádza, že zdrojový kód je na požiadanie u správcu. Správca ho musí používateľom aplikácie na požiadanie poskytnúť. Vlastný kód zostáva pod MIT a dá sa samostatne použiť aj bez týchto súborov.

## 4. Materiály Bambu Lab – bez licencie (len interné použitie)

Tieto súbory pochádzajú z Quick Start Guide Bambu Lab (© Bambu Lab) a projekt na ne **nemá licenciu**. Vlastník projektu akceptoval riziko pre interné použitie v úzkom okruhu ľudí. Pri výzve Bambu Lab ich treba odstrániť alebo nahradiť:

| Súbory | Obsah |
|:--|:--|
| `assets/printers/h2s.png`, `h2s-ams.png`, `a1.png`, `ams2pro.png` | výrezy tlačiarní z obálok Quick Start Guide |
| `assets/guides/h2s/*.webp` (19), `assets/guides/h2s-ams/*.webp` (27), `assets/guides/a1/*.webp` (19) | ilustrácie krokov z Quick Start Guide |
| `js/guides.js` (texty krokov), `js/maintenance.js` (popisy úkonov) | preklad/parafráza dokumentácie a wiki Bambu Lab |
| `docs/screenshots/*.webp` | snímky aplikácie, na ktorých sú vyššie uvedené obrázky |

Odporúčania na zníženie rizika:
1. Aplikáciu sprístupni len tímu – napr. **Cloudflare Access** (prihlásenie e-mailom pred vstupom na stránku) a súkromný GitHub repozitár.
2. Pri výzve na odstránenie: zmaž uvedené súbory a nahraď ich vlastnými líniovými kresbami (ako `ams-lite.svg`); návody fungujú aj bez obrázkov, ak sa doplnia odkazy na oficiálny Quick Start Guide.
3. Pozor: súbory ostávajú v histórii gitu aj po zmazaní – pri úplnom odstránení z verejného repozitára treba prepísať históriu (napr. `git filter-repo`).

Technické údaje (rozmery, teploty, limity), názvy produktov a odkazy na wiki Bambu Lab sú fakty a odkazy – ich uvedenie je v poriadku.

## 5. Ostatné zdroje (len údaje alebo odkazy)

| Zdroj | Použitie | Stav |
|:--|:--|:--|
| Tabuľka sušenia Bambu Lab Wiki | teploty a časy sušenia (fakty) s odkazom | ✅ |
| VYTISKNUTO (tabuľky Pressure Advance a max. objemovej rýchlosti) | orientačné rozsahy (fakty) s uvedením zdroja | ✅ |
| CNC Kitchen, Ellis’ Print Tuning Guide, SparkLab (UNBC), fórum Bambu Lab, MakerWorld | odporúčania vlastnými slovami, krátke číselné výsledky a odkaz na článok | ✅ citácia v primeranom rozsahu |
| YouTube videá k problémom tlače | iba odkazy | ✅ |
| Microsoft 365 UI Kit / Fluent 2 | inšpirácia dizajnovými tokenmi; žiadne súbory, ikony ani písmo Segoe UI nie sú v projekte (len názov v zozname písiem) | ✅ |
| `docs/knowledge-base.md` | znalostná báza dodaná vlastníkom projektu (fakty z dokumentácie Bambu Lab) | ✅ |

## 6. Vývojové nástroje (nie sú súčasťou aplikácie)

`wrangler` (MIT OR Apache-2.0), `esbuild` (MIT), `axe-core` (MPL-2.0), Playwright – používajú sa len pri vývoji a testoch, do nasadenej aplikácie sa nedostávajú. Bambu Studio sa volá len pri generovaní a overovaní (CLI), nie je súčasťou projektu.
