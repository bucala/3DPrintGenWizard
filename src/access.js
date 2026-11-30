// Cloudflare Access (Zero Trust): prihlásenie bez hesiel. Správca povolí e-maily v Cloudflare,
// používateľ dostane jednorazový kód e-mailom od Cloudflare a Access pošle do Workera podpísaný JWT
// (hlavička Cf-Access-Jwt-Assertion, cookie CF_Authorization). Worker overí podpis (RS256) cez verejné kľúče
// tímovej domény, publikum (AUD) aplikácie, vydavateľa a platnosť – až potom dôveruje e-mailu.
// Konfigurácia: ACCESS_TEAM_DOMAIN (https://<tim>.cloudflareaccess.com) a ACCESS_AUD (Application Audience tag).

// Akceptuje aj názvy premenných z návodu Cloudflare (TEAM_DOMAIN, POLICY_AUD) a doménu bez https://.
const teamRaw = (env) => env.ACCESS_TEAM_DOMAIN || env.TEAM_DOMAIN || '';
const audOf = (env) => env.ACCESS_AUD || env.POLICY_AUD || '';
export const accessConfigured = (env) => Boolean(teamRaw(env) && audOf(env));
const teamUrl = (env) => `https://${String(teamRaw(env)).trim().replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;

const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const json = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));

let cache = { url: '', at: 0, keys: [] };
async function signingKeys(env) {
  if (env.ACCESS_JWKS) return (typeof env.ACCESS_JWKS === 'string' ? JSON.parse(env.ACCESS_JWKS) : env.ACCESS_JWKS).keys; // testy a lokálny vývoj
  const url = `${teamUrl(env)}/cdn-cgi/access/certs`;
  if (cache.url === url && Date.now() - cache.at < 3600_000) return cache.keys;
  const res = await fetch(url, { cf: { cacheTtl: 3600 } });
  if (!res.ok) throw new Error('access_certs_' + res.status);
  cache = { url, at: Date.now(), keys: (await res.json()).keys || [] };
  return cache.keys;
}

function tokenFrom(req) {
  const h = req.headers.get('Cf-Access-Jwt-Assertion');
  if (h) return h;
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  return m ? m[1] : null;
}

/** Overená identita z Cloudflare Access, alebo null. */
export async function accessIdentity(req, env) {
  if (!accessConfigured(env)) return null;
  const token = tokenFrom(req);
  if (!token || token.split('.').length !== 3) return null;
  const [h, p, s] = token.split('.');
  let header, payload;
  try { header = json(h); payload = json(p); } catch { return null; }
  if (header.alg !== 'RS256') return null;
  let keys = await signingKeys(env);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk && !env.ACCESS_JWKS) { cache.at = 0; keys = await signingKeys(env); jwk = keys.find((k) => k.kid === header.kid); } // rotácia kľúčov
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(audOf(env))) return null;
  if (payload.iss !== teamUrl(env)) return null;
  if (!payload.exp || payload.exp < now - 30 || (payload.nbf && payload.nbf > now + 30)) return null;
  const email = String(payload.email || '').trim().toLowerCase();
  if (!email) return null; // servisné tokeny bez e-mailu sa neprijímajú
  return { email, name: payload.name || '' };
}
