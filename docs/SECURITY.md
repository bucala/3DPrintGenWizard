# Bezpečnosť

Bezpečnostný audit (verzia 1.7.0, 29. 11. 2026) – rozsah: Worker a API (`src/`), účty a tímová synchronizácia (D1), E2E synchronizácia (KV), klient (`js/`), hlavičky a závislosti.

## Nálezy a opravy

| # | Závažnosť | Nález | Oprava |
|:--|:--|:--|:--|
| 1 | **Vysoká** | **Uložený XSS medzi členmi tímu:** farba a ID cievky zo zdieľaných dát (alebo z importovanej zálohy) sa vkladali do HTML atribútov bez ošetrenia (`style="--swatch:…"`, `data-id="…"`, `<option value="…">`). Člen tímu mohol spustiť kód v prehliadači ostatných. | Všetky ID cez `esc()`, farby cez `safeColor()` (len `#hex`), URL cez `safeHttps()`, fotky z databázy s `encodeURIComponent`. Test útoku v prehliadači (škodlivá cievka) – kód sa nespustí. |
| 2 | Stredná | Chýbala **Content-Security-Policy** (obrana do hĺbky proti XSS) a ďalšie hlavičky. | Prísna CSP (`script-src 'self'`, bez inline skriptov, `frame-ancestors 'none'`, obrázky len z vlastnej domény a `files.openprinttag.org`), HSTS, `X-Frame-Options: DENY`, Permissions-Policy, COOP/CORP – pre statické súbory aj API (`src/security.js`). Inline `onerror` nahradený delegovaným listenerom. |
| 3 | Stredná | **CSRF:** zapisujúce požiadavky bez hlavičky `Origin` prešli a telo sa čítalo bez kontroly typu (formulár s `text/plain` mohol poslať JSON). | Zápisy musia mať rovnaký pôvod (`Origin` alebo `Sec-Fetch-Site: same-origin`) a `Content-Type: application/json`; platí aj pre KV synchronizáciu. |
| 4 | Stredná | **Skúšanie hesiel naprieč účtami** – limit pokusov bol len na e-mail, registrácia bez limitu. | Limit z jednej IP (30 neúspešných prihlásení / h, 10 registrácií / h), limit aj pri zmene hesla a zmazaní účtu. |
| 5 | Nízka | Správca tímu mohol odobrať alebo degradovať iného správcu. | Meniť správcov môže len vlastník tímu. |
| 6 | Nízka | Session cookie bez prefixu `__Host-`. | Na HTTPS `__Host-sess` (Secure, Path=/, bez Domain); starší názov sa ešte prečíta kvôli prechodu. |
| 7 | Nízka | Import zálohy zapisoval ľubovoľné kľúče do úložiska. | Len známe kľúče a veľkosť ≤ 2 MB. |
| 8 | Nízka | Neplatné `%` v URL vyvolalo chybu 500; statické cesty prijímali aj iné metódy než GET/HEAD. | 400 pre neplatnú cestu, 405 pre iné metódy. |

## Čo bolo v poriadku
- Heslo neopúšťa prehliadač (PBKDF2-SHA256, 210 000 iterácií); server ukladá len overovač so soľou, porovnanie v konštantnom čase.
- Relačný token je v HttpOnly cookie, v databáze len jeho SHA-256; zmena hesla odhlási ostatné relácie.
- Všetky SQL dotazy sú parametrizované; prístup k dátam je viazaný na priestor z relácie, nie na údaje od klienta.
- Pozvánky majú 50 bitov náhodnosti; KV synchronizácia je end-to-end šifrovaná (AES-GCM), server nevidí kód ani obsah.
- `npm audit`: 0 zraniteľností.

## Heslá generované serverom (verzia 1.9.0)
- Používateľ si heslo **nevolí** – server vygeneruje náhodné heslo (≈ 99 bitov) a pošle ho na registrovaný e-mail. V aplikácii sa tak nemôže objaviť firemné ani inde použité heslo a únik databázy alebo aplikácie neohrozí iné systémy.
- Doručenie hesla e-mailom zároveň overí, že používateľ vlastní e-mailovú adresu (predtým sa dalo zaregistrovať s cudzím e-mailom).
- Kompromis: heslo zostáva v e-mailovej schránke. Schránka je však aj tak kľúčom k účtu (obnova hesla), takže to riziko nezvyšuje; používateľ si heslo môže kedykoľvek vymeniť za nové (opäť vygenerované).
- Obnova hesla: jednorazový odkaz (256-bitový token, v databáze len hash, platnosť 30 minút); nové heslo príde e-mailom a všetky relácie sa zrušia.
- Registrácia aj obnova vracajú rovnakú odpoveď bez ohľadu na to, či účet existuje (žiadne zisťovanie registrovaných e-mailov); majiteľ existujúceho účtu dostane len upozornenie. Limit 3 e-maily na adresu a 10 registrácií z IP za hodinu.
- Ak sa e-mail nepodarí odoslať, účet sa nevytvorí a pri obnove ostane pôvodné heslo.

## Cloudflare Access – prihlásenie bez hesiel (verzia 1.10.0)
- Prístup riadi správca v Cloudflare Zero Trust (zoznam povolených e-mailov); overenie je jednorazový kód, ktorý posiela Cloudflare. Aplikácia neukladá ani neprijíma žiadne heslá.
- Worker overuje podpis tokenu `Cf-Access-Jwt-Assertion` (RS256, kľúče z `https://<tím>.cloudflareaccess.com/cdn-cgi/access/certs`), publikum (AUD), vydavateľa a platnosť pri **každej** požiadavke na API – obrana do hĺbky aj keby bola brána Access vypnutá alebo obídená.
- Relácia aplikácie sa viaže na overený e-mail: cookie iného používateľa s vlastnou identitou Access neprejde. Tokeny bez e-mailu (servisné) sa neprijímajú.
- Testy: `tests/access.test.js` (podvrhnutý podpis, cudzie publikum a vydavateľ, vypršaný token, ukradnutá relácia, vypnuté heslá).

## Známe obmedzenia
- Limity sú v D1 (nie Cloudflare Rate Limiting) – stačia proti skúšaniu hesiel, nie proti distribuovanému útoku. Pre vyššiu ochranu zapni v Cloudflare *WAF → Rate limiting rules* pre `/api/auth/*`.

## Testy
- `tests/security.test.js` – CSP a hlavičky, CSRF (cudzí pôvod, `Sec-Fetch-Site`, `text/plain`), cookie `__Host-`, limity z IP, práva správcov.
- Prehliadačový test bez obídenia CSP: žiadne porušenia CSP pri bežnom používaní, škodlivá cievka nespustí kód.

## Nahlásenie zraniteľnosti
Otvor súkromné bezpečnostné hlásenie v repozitári (GitHub → Security → Report a vulnerability).
