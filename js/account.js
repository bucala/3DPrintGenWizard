// Klient účtov a synchronizácie: odvodenie kľúča z hesla, volania API a zlúčenie dát.
// Zdieľané kolekcie (v pracovnom režime spoločné pre celý tím) sa synchronizujú po položkách,
// osobné nastavenia sa ukladajú ako odchýlky od predvolených hodnôt priestoru.

export const PBKDF2_ITERATIONS = 210000;

/** authKey = PBKDF2-SHA256(heslo, „3dpgw:“ + e-mail) – heslo sa na server nikdy neposiela. */
export async function deriveAuthKey(email, password, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations, salt: enc.encode('3dpgw:' + String(email).trim().toLowerCase()) }, base, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Kľúč z vygenerovaného hesla (rovnaký výpočet robí server). Heslo samotné sa pri prihlásení neposiela. */
export async function derivePasswordKey(email, password) {
  const data = new TextEncoder().encode(`3dpgw:v2:${String(email).trim().toLowerCase()}:${String(password).trim()}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** Overovacie údaje: nový kľúč + kľúč staršieho typu (PBKDF2) pre účty, ktoré ešte majú vlastné heslo. */
export async function credentials(email, password) {
  return { key: await derivePasswordKey(email, password), authKey: await deriveAuthKey(email, password) };
}

/** Prihlásenie v Cloudflare Access vypršalo: obnov stránku (Access vypýta nový kód), najviac raz za minútu. */
function accessExpired() {
  try {
    const last = Number(sessionStorage.getItem('accessReload') || 0);
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem('accessReload', String(Date.now()));
  } catch { /* */ }
  location.reload();
}

export async function api(path, { method = 'GET', body, keepalive = false } = {}) {
  const res = await fetch(path.replace(/^\//, ''), {
    method,
    keepalive,
    redirect: 'manual', // Cloudflare Access pri vypršaní presmeruje na prihlásenie – nezamieňať s výpadkom siete
    credentials: 'same-origin',
    cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.type === 'opaqueredirect' || (res.status === 401 && res.headers.get('Content-Type')?.includes('json') && (await res.clone().json().catch(() => ({}))).error === 'access_required')) {
    accessExpired();
    return { ok: false, status: 401, data: { error: 'access_required' } };
  }
  let data = {};
  try { data = await res.json(); } catch { /* prázdna odpoveď */ }
  return { ok: res.ok, status: res.status, data };
}

// ---------- Kolekcie ----------
// Osobné nastavenia (každý člen tímu si ich môže zmeniť oproti predvoleným hodnotám priestoru).
// Dočasný stav rozhrania (otvorená záložka, filtre, aktuálny krok návodu) sa nesynchronizuje – ostáva len v zariadení.
export const PERSONAL_KEYS = ['printer', 'ams', 'amsHt', 'nozzle', 'material', 'lang', 'theme', 'costSettings'];
export const PERSONAL_PREFIXES = ['guide:', 'calDraft:'];
export const SHARED_KEYS = ['calProfiles', 'spools', 'maintLog', 'maintCounters'];
export const isPersonalKey = (k) => PERSONAL_KEYS.includes(k) || (PERSONAL_PREFIXES.some((p) => k.startsWith(p)) && !k.endsWith(':idx'));

const parse = (v, d) => { try { return v == null ? d : JSON.parse(v); } catch { return d; } };

/** Načíta zdieľané kolekcie z úložiska ako mapy { kľúč: hodnota }. */
export function readCollections(get) {
  const spools = parse(get('spools'), []);
  const counters = parse(get('maintCounters'), null);
  return {
    calProfiles: parse(get('calProfiles'), {}),
    spools: Object.fromEntries((Array.isArray(spools) ? spools : []).filter((s) => s && s.id).map((s) => [s.id, s])),
    maintLog: parse(get('maintLog'), {}),
    maintCounters: counters ? { main: counters } : {},
  };
}

/** Zapíše kolekcie späť do tvaru, ktorý používa aplikácia. */
export function writeCollections(set, cols) {
  set('calProfiles', JSON.stringify(cols.calProfiles || {}));
  const spools = Object.values(cols.spools || {}).sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
  set('spools', JSON.stringify(spools));
  set('maintLog', JSON.stringify(cols.maintLog || {}));
  if (cols.maintCounters?.main) set('maintCounters', JSON.stringify(cols.maintCounters.main));
}

const stable = (v) => JSON.stringify(v);

/** Rozdiel medzi poslednou synchronizovanou snímkou a aktuálnym stavom → položky na odoslanie (null = zmazané). */
export function diffCollections(snap, cur) {
  const out = [];
  for (const coll of SHARED_KEYS) {
    const a = snap[coll] || {};
    const b = cur[coll] || {};
    for (const [key, val] of Object.entries(b)) if (stable(a[key]) !== stable(val)) out.push({ coll, key, data: val });
    for (const key of Object.keys(a)) if (!(key in b)) out.push({ coll, key, data: null });
  }
  return out;
}

/**
 * Aplikuje zmeny zo servera. Lokálne neodoslané zmeny (odlišné od snímky) majú prednosť – odošlú sa pri ďalšom pushi.
 * Vracia { cur, snap } – nový stav a novú snímku.
 */
export function applyRemote(cur, snap, items) {
  const nextCur = structuredClone(cur);
  const nextSnap = structuredClone(snap);
  for (const it of items) {
    if (!SHARED_KEYS.includes(it.coll)) continue;
    nextCur[it.coll] ||= {};
    nextSnap[it.coll] ||= {};
    const dirty = stable(cur[it.coll]?.[it.key]) !== stable(snap[it.coll]?.[it.key]);
    if (it.data == null) delete nextSnap[it.coll][it.key];
    else nextSnap[it.coll][it.key] = it.data;
    if (dirty) continue;
    if (it.data == null) delete nextCur[it.coll][it.key];
    else nextCur[it.coll][it.key] = it.data;
  }
  return { cur: nextCur, snap: nextSnap };
}

/** Osobné nastavenia = len hodnoty odlišné od predvolených hodnôt priestoru. */
export function personalOverrides(local, defaults) {
  const out = {};
  for (const [k, v] of Object.entries(local)) if (v != null && defaults[k] !== v) out[k] = v;
  return out;
}

/** Efektívne nastavenia = predvolené hodnoty priestoru prepísané osobnými. */
export const effectiveSettings = (defaults, mine) => ({ ...defaults, ...mine });
