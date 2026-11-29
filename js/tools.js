// Nástroje: kalkulačka nákladov, termíny údržby, šifrovaná synchronizácia. Čisté funkcie (testované v tests/).

const r2 = (v) => Math.round(v * 100) / 100;

/**
 * Odhad nákladov na tlač.
 * @param {object} i grams, pricePerKg, hours, powerW, kwhPrice, wastePct, extraPerHour, qty, markupPct
 */
export function costEstimate(i) {
  const grams = Math.max(0, Number(i.grams) || 0);
  const waste = Math.max(0, Number(i.wastePct) || 0) / 100;
  const qty = Math.max(1, Math.round(Number(i.qty) || 1));
  const hours = Math.max(0, Number(i.hours) || 0);
  const material = (grams * (1 + waste) / 1000) * (Number(i.pricePerKg) || 0);
  const kwh = (hours * (Number(i.powerW) || 0)) / 1000;
  const energy = kwh * (Number(i.kwhPrice) || 0);
  const wear = hours * (Number(i.extraPerHour) || 0);
  const base = material + energy + wear;
  const total = base * (1 + (Number(i.markupPct) || 0) / 100);
  return { material: r2(material), energy: r2(energy), kwh: r2(kwh), wear: r2(wear), total: r2(total), perPiece: r2(total / qty), gramsWithWaste: Math.round(grams * (1 + waste)) };
}

/** Hmotnosť filamentu z dĺžky (m), priemeru (mm) a hustoty (g/cm³). */
export function gramsFromLength(meters, diameterMm = 1.75, density = 1.24) {
  const rCm = diameterMm / 20;
  return r2(Math.PI * rCm * rCm * meters * 100 * density);
}

export const INTERVAL_DAYS = { weekly: 7, monthly: 30, bimonthly: 61, quarterly: 91 };

/**
 * Stav úlohy údržby.
 * @param task {interval, every?: {spools}}  @param last {date, spools}|string|undefined  @param counters {spools}
 * @returns {{state:'due'|'soon'|'ok'|'unknown', daysLeft?:number, spoolsLeft?:number}}
 */
export function maintenanceStatus(task, last, counters = {}, today = new Date()) {
  const lastObj = typeof last === 'string' ? { date: last } : last || null;
  if (task.every?.spools) {
    const used = (counters.spools || 0) - (lastObj?.spools || 0);
    const left = task.every.spools - used;
    return { state: left <= 0 ? 'due' : left <= 1 ? 'soon' : 'ok', spoolsLeft: left };
  }
  const days = INTERVAL_DAYS[task.interval];
  if (!days) return { state: 'unknown' };
  if (!lastObj?.date) return { state: 'due', daysLeft: 0 };
  const elapsed = Math.floor((today - new Date(lastObj.date)) / 86400000);
  const left = days - elapsed;
  return { state: left <= 0 ? 'due' : left <= Math.max(2, days * 0.15) ? 'soon' : 'ok', daysLeft: left };
}

// ---------- Synchronizácia (end-to-end šifrovaná) ----------
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Náhodný synchronizačný kód XXXX-XXXX-XXXX-XXXX (80 bitov). */
export function newSyncCode(rand = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const bytes = rand(16);
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return chars.match(/.{4}/g).join('-');
}
export const normalizeCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const validCode = (c) => normalizeCode(c).length === 16 && [...normalizeCode(c)].every((ch) => ALPHABET.includes(ch));

const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** ID záznamu na serveri = SHA-256 kódu (server nikdy nevidí samotný kód). */
export async function syncId(code) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode('3dpgw-id:' + normalizeCode(code)));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function syncKey(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode(normalizeCode(code)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('3dprintgenwizard-sync-v1'), iterations: 150000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptJson(code, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await syncKey(code), enc.encode(JSON.stringify(obj)));
  return { v: 1, iv: b64(iv), data: b64(ct) };
}

export async function decryptJson(code, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await syncKey(code), unb64(box.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
