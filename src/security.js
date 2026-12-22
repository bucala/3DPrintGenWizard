// Spoločné bezpečnostné hlavičky pre statické súbory aj API.
// CSP: skripty, štýly a písma len z vlastnej domény; obrázky aj z files.openprinttag.org (fotky cievok);
// style-src-attr povoľuje len inline atribúty style (CSS premenné ako --pct), nie <style> bloky.
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' https://files.openprinttag.org",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  // Interná aplikácia: vyhľadávače ju nemajú indexovať.
  'X-Robots-Tag': 'noindex, nofollow, noimageindex, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

/**
 * Ochrana pred CSRF pre zapisujúce požiadavky: musia prísť z rovnakého pôvodu (Origin alebo Sec-Fetch-Site)
 * a telo musí byť JSON (cudzí formulár nevie poslať application/json bez CORS preflightu).
 */
export function csrfError(req, url) {
  if (req.method === 'GET' || req.method === 'HEAD') return null;
  const origin = req.headers.get('Origin');
  const site = req.headers.get('Sec-Fetch-Site');
  if (origin ? origin !== url.origin : site && site !== 'same-origin') return 'bad_origin';
  const len = Number(req.headers.get('Content-Length') || 0);
  const ct = (req.headers.get('Content-Type') || '').toLowerCase();
  if ((len > 0 || ct) && !ct.startsWith('application/json')) return 'bad_content_type';
  return null;
}
