# Pokyny pre AI agentov

- **Dizajn:** dodržiavaj `docs/DESIGN_SYSTEM.md` (Fluent 2 / Microsoft 365 UI Kit). Vzhľad len cez tokeny `--fl-*` v `css/fluent.css`, svetlá aj tmavá téma, texty v `js/i18n-ui.js` (SK + EN).
- **Bezpečnosť:** dodržiavaj `docs/SECURITY.md`. Dáta v šablónach vždy cez `esc()` / `safeColor()` / `safeHttps()`; žiadne inline skripty ani `on*=` handlery (prísna CSP v `src/security.js`).
- **Overenie:** `npm test`, `npm run build`; pri zmene UI skontroluj mobil (390 px), desktop a prístupnosť (axe, WCAG 2.1 AA).
- **Vydanie:** zmeny do `CHANGELOG.md` → `[Unreleased]`, potom `npm run release -- <patch|minor|major>`.
