# Dizajnový systém – pravidlá

Vzhľad vychádza z **Fluent 2** (Microsoft 365 UI Kit, Figma Community). Značková farba je zelená z rodiny Microsoft 365 (`#107C41`, Excel), ktorá nadväzuje na Bambu Lab zelenú.
Tieto pravidlá platia pre ľudí aj AI agentov, ktorí upravujú rozhranie.

## Súbory

| Súbor | Účel |
|:--|:--|
| `css/index.css` | Vstup štýlov: importuje `styles.css` a `fluent.css` (esbuild ich zbalí do `dist/css/index.css`). |
| `css/styles.css` | Rozloženie a štruktúra komponentov (grid, rozostupy, poradie). Farby a tvary berie z premenných. |
| `css/fluent.css` | **Zdroj pravdy pre vzhľad:** Fluent 2 tokeny (`--fl-*`), svetlá/tmavá téma a vzhľad komponentov. |
| `js/app.js` | Šablóny (template literals). Komponenty sú triedy CSS, nie knižnica. |

Staršie premenné `--md-*` sú len **aliasy** na `--fl-*` (aby šablóny nebolo treba meniť). V novom kóde používaj `--fl-*`.

## Tokeny

### Farby (sémantické – nikdy nepoužívaj hex priamo v komponente)
- Plochy: `--fl-bg1` (karty, menu, vstupy), `--fl-bg2` (navigačný rail, sekundárne plochy), `--fl-bg3` (pozadie stránky), `--fl-bg4…6` (hĺbka).
- Text: `--fl-fg1` (hlavný), `--fl-fg2` (sekundárny), `--fl-fg3` (popisy, min. kontrast 4,5 : 1 na `bg1`), `--fl-fg-disabled`.
- Okraje: `--fl-stroke1` (vstupy, tlačidlá), `--fl-stroke2` (karty, oddeľovače), `--fl-stroke3` (jemné riadky tabuliek), `--fl-stroke-accessible` (spodná hrana vstupu, dráha slidera).
- Interakcia: `--fl-subtle-hover / -pressed / -selected`, `--fl-bg1-hover / -pressed`.
- Značka: `--fl-brand` (plné tlačidlo), `--fl-brand-hover / -pressed`, `--fl-brand-fg1` (ikony a text v značkovej farbe), `--fl-brand-fg-link`, `--fl-brand-bg2` (vybraný stav), `--fl-brand-stroke`, `--fl-brand-stroke2`.
- Stavy (MessageBar, odznaky): `--fl-danger-*`, `--fl-warning-*`, `--fl-success-*`, `--fl-info-*` – vždy trojica pozadie + text/ikona + okraj.

### Typografia (Fluent type ramp)
Písmo `--fl-font` (Segoe UI Variable → Segoe UI → self-hosted Roboto Flex). Nadpisy `--fl-font-display`.

| Trieda | Veľkosť / riadok | Váha | Fluent |
|:--|:--|:--|:--|
| `.display` | 28–40 px | 600 | Large title |
| `.headline` | 28 / 36 | 600 | Title 2 |
| `.title-large` | 20 / 28 | 600 | Subtitle 1 |
| `.title-medium` | 16 / 22 | 600 | Subtitle 2 |
| `.title-small`, `.label-large` | 14 / 20 | 600 | Body 1 strong |
| základný text | 14 / 20 | 400 | Body 1 |
| `.label-medium`, `.note` | 12 / 16 | 600 / 400 | Caption 1 |

Bez `letter-spacing` a bez verzálok (okrem skratiek).

### Tvar, tieň, pohyb
- Zaoblenie: `--fl-radius-m` 4 px (tlačidlá, vstupy, tagy), `--fl-radius-l` 6 px (menu), `--fl-radius-xl` 8 px (karty), `--fl-radius-2xl` 12 px (hero, dialógy prihlásenia), `--fl-radius-circ` (filtre, odznaky počtu).
- Tieň: `--fl-shadow2` (vybrateľné karty), `--fl-shadow4` (karty), `--fl-shadow8` (hover), `--fl-shadow16` (menu, toast), `--fl-shadow28` (dialógy).
- Pohyb: `--fl-dur-fast` 150 ms (hover), `--fl-dur-normal` 200 ms (prepínače, menu), `--fl-dur-slow` 300 ms (prechod stránky); krivky `--fl-ease`, `--fl-decelerate`. `prefers-reduced-motion` animácie vypína.
- Rozostupy: násobky 4 px (4, 8, 12, 16, 20, 24, 32).

## Komponenty (triedy → Fluent)

| Trieda | Fluent komponent | Pravidlo |
|:--|:--|:--|
| `.btn.filled` | Button primary | Najviac jedno na sekciu (hlavná akcia). |
| `.btn.tonal`, `.btn.outlined` | Button secondary / outline | Ďalšie akcie. |
| `.btn.text` | Button subtle | Akcie v riadkoch a kartách. |
| `.btn.small` | Button small (24 px) | Len v hustých zoznamoch. |
| `.card` | Card | Obsahový blok; nevnárať karty do kariet (použi `.sub-card`). |
| `.device-card`, `.mode-card` | Card selectable | Vybraný stav = `--fl-brand-bg2` + 2 px značkový okraj. |
| `.chip.assist`, `.chip.small` | Tag / Badge | Informácia, nie akcia. |
| `.chip.filter`, `.chip.filter-btn` | Toggle tag | Filtre; vybraný stav značkovou farbou. |
| `.compat.*`, `.status.*` | Badge (tint) | Stav vždy textom aj farbou. |
| `.banner`, `.issue.*` | MessageBar | Intent: info / warning / error / success. |
| `.text-field`, `.select-field` | Input / Dropdown (outline) | Plávajúci label, fokus = značková čiara dole. |
| `.segmented` | TabList (pill) | 2–4 voľby. |
| `.dev-tabs > .dev-tab` | TabList | Vybraná záložka = 3 px značková čiara. |
| `.switch` | Switch | Zapnutie/vypnutie s okamžitým efektom. |
| `.menu` | Menu | Výber zostavy v hlavičke. |
| `#snackbar` | Toast | Krátke potvrdenie (3 s), `role="status"`. |
| `.cmd-dialog` | Dialog + Combobox | Príkazová paleta (Ctrl/⌘ + K, „/“). |
| `.nav` | Navigation rail / bottom nav | Aktívna položka = značkový indikátor. |

## UX pravidlá
1. **Hlavná akcia** stránky je jedno `.btn.filled`; ostatné sekundárne.
2. **Klávesnica:** všetko ovládateľné klávesnicou, viditeľný Fluent fokus (dvojitý rámik), `Esc` zatvára menu a dialógy, Ctrl/⌘ + K otvára hľadanie.
3. **Prístupnosť:** WCAG 2.1 AA (kontrola axe-core v oboch témach), dotykové ciele min. 40 px na mobile, stav nikdy len farbou.
4. **Témy:** každá nová farba musí mať hodnotu pre svetlú aj tmavú tému (oba bloky v `fluent.css`).
5. **Texty** v `js/i18n-ui.js` (SK aj EN), nikdy natvrdo v šablóne.
6. **Bezpečnosť šablón:** každý údaj z dát (tím, NFC, záloha, databáza) cez `esc()`; farby cez `safeColor()`, odkazy cez `safeHttps()`. Žiadne inline `on*=` handlery ani `<script>`/`<style>` bloky (CSP ich blokuje) – inline je povolený len atribút `style` pre CSS premenné.
7. **Obrázky zariadení:** čiernobiela líniová kresba na priehľadnom pozadí (`assets/printers/`), PNG kvantizované ≤ ~20 kB alebo SVG.

## Ako pridať komponent
1. Štruktúru (layout) do `css/styles.css`, vzhľad do `css/fluent.css` len cez `--fl-*` tokeny.
2. Over svetlú aj tmavú tému, mobil (390 px) aj desktop.
3. Spusti `npm test` a kontrolu prístupnosti (axe) na dotknutých stránkach.
