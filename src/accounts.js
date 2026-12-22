import { SECURITY_HEADERS, csrfError } from './security.js';
import { mailConfigured, sendMail, passwordMail, resetMail, existsMail } from './mail.js';
import { accessConfigured } from './access.js';

// Účty, režimy (súkromný / pracovný), relácie a synchronizácia dát. Binding: env.DB (Cloudflare D1), env.EMAIL (Email Service).
//
// Heslá si používateľ nevolí: generuje ich server (≈ 99 bitov náhodnosti) a posiela na registrovaný e-mail.
// Tým sa v aplikácii nemôžu objaviť firemné ani inde použité heslá a doručenie zároveň overí vlastníctvo e-mailu.
// Režim Cloudflare Access (ACCESS_TEAM_DOMAIN + ACCESS_AUD): heslá sa nepoužívajú vôbec. Správca povolí e-maily v Cloudflare,
// Access overí používateľa jednorazovým kódom a aplikácia prevezme overený e-mail (účet sa vytvorí pri prvom vstupe, kdf = 3).
// Pri prihlásení klient posiela len kľúč key = SHA-256("3dpgw:v2:" + e-mail + ":" + heslo), nie heslo.
// Server ukladá iba verifier = SHA-256(náhodná soľ || kľúč). Staršie účty (kdf = 1) používajú PBKDF2 kľúč „authKey“
// až do prvého vygenerovania nového hesla. Relácia je náhodný token v HttpOnly cookie, v databáze je len jeho SHA-256.

const SESSION_DAYS = 30;
const MAX_FAILS = 10;
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const COLLECTIONS = new Set(['calProfiles', 'spools', 'maintLog', 'maintCounters']);
const MAX_ITEM_BYTES = 64 * 1024;
const MAX_ITEMS = 500;
const MAX_SETTINGS_BYTES = 256 * 1024;
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// Obmedzenie z jednej IP adresy (proti skúšaniu hesiel naprieč účtami a hromadnej registrácii).
const MAX_IP_FAILS = 30;
const MAX_IP_REGISTRATIONS = 10;
const MAX_MAILS_PER_ADDRESS = 3; // e-mailov na jednu adresu za hodinu (proti zneužitiu na spam)
const RESET_MINUTES = 30;
const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const IP_WINDOW_MS = 60 * 60 * 1000;
// Na HTTPS cookie s prefixom __Host- (len táto doména, Secure, Path=/), lokálne bez prefixu.
const cookieName = (secure) => (secure ? '__Host-sess' : 'sess');

const now = () => Date.now();
const clientIp = (req) => req.headers.get('CF-Connecting-IP') || 'local';
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
const sha256 = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes));
const randomHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const uuid = () => crypto.randomUUID();
const cleanEmail = (e) => String(e || '').trim().toLowerCase();
const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e) && e.length <= 254;
const validKey = (k) => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k);
const cleanName = (n, max = 80) => String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...headers },
  });
}
const err = (code, status) => json({ error: code }, status);

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function verifierFor(saltHex, authKey) {
  const salt = unhex(saltHex);
  const key = unhex(authKey);
  const buf = new Uint8Array(salt.length + key.length);
  buf.set(salt);
  buf.set(key, salt.length);
  return sha256(buf);
}

/** Vygenerované heslo: 4 × 5 znakov bez zameniteľných (0/o, 1/l/i), ≈ 99 bitov náhodnosti. */
export function generatePassword() {
  const out = [];
  while (out.length < 20) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && out.length < 20) out.push(PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]); // 248 = 8 × 31, bez skreslenia
  }
  return out.join('').replace(/(.{5})(?=.)/g, '$1-');
}
/** Kľúč z vygenerovaného hesla – rovnaký výpočet robí klient pri prihlásení. */
export const passwordKey = (email, password) => sha256(enc.encode(`3dpgw:v2:${cleanEmail(email)}:${String(password).trim()}`));
const keyFor = (u, b) => (u.kdf === 2 ? b.key : b.authKey);
async function checkPassword(u, b) {
  const k = keyFor(u, b);
  return validKey(k) && timingSafeEqual(await verifierFor(u.salt, k), u.verifier);
}
async function setGeneratedPassword(db, userId, email) {
  const password = generatePassword();
  const salt = randomHex(16);
  await run(db, 'UPDATE users SET salt = ?, verifier = ?, kdf = 2 WHERE id = ?', salt, await verifierFor(salt, await passwordKey(email, password)), userId);
  return password;
}
const appUrl = (url) => `${url.origin}/`;
// Lokálny vývoj (wrangler dev, MAIL_DEV=1): heslo sa vráti aj v odpovedi kvôli automatickým testom. Na produkcii nikdy.
const devEcho = (env, url, password) => (env.MAIL_DEV === '1' && ['localhost', '127.0.0.1'].includes(url.hostname) ? { devPassword: password } : {});

function inviteCode() {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return [...b].map((x) => INVITE_ALPHABET[x % INVITE_ALPHABET.length]).join('').replace(/(.{5})(.{5})/, '$1-$2');
}
const normInvite = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{5})(.{5})/, '$1-$2');

function cookie(name, value, maxAge, secure) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}
function readCookie(req, name) {
  const m = (req.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : null;
}

async function readJson(req, limit = 512 * 1024) {
  const text = await req.text();
  if (text.length > limit) throw Object.assign(new Error('too_large'), { status: 413 });
  try { return JSON.parse(text || '{}'); } catch { throw Object.assign(new Error('bad_json'), { status: 400 }); }
}

// ---------- Databázové pomocníky ----------
const one = (db, sql, ...args) => db.prepare(sql).bind(...args).first();
const all = async (db, sql, ...args) => (await db.prepare(sql).bind(...args).all()).results || [];
const run = (db, sql, ...args) => db.prepare(sql).bind(...args).run();

async function createSpace(db, type, name, ownerId) {
  const id = uuid();
  const t = now();
  await db.batch([
    db.prepare('INSERT INTO spaces (id, type, name, owner_id, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, type, name, ownerId, type === 'team' ? inviteCode() : null, t),
    db.prepare('INSERT INTO members (space_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)').bind(id, ownerId, 'owner', t),
  ]);
  return id;
}

async function personalSpace(db, userId) {
  const s = await one(db, "SELECT id FROM spaces WHERE owner_id = ? AND type = 'personal'", userId);
  return s?.id || createSpace(db, 'personal', 'Súkromný', userId);
}

async function joinByInvite(db, userId, code) {
  const sp = await one(db, "SELECT id FROM spaces WHERE invite_code = ? AND type = 'team'", normInvite(code));
  if (!sp) return null;
  await run(db, 'INSERT OR IGNORE INTO members (space_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)', sp.id, userId, 'member', now());
  return sp.id;
}

const teamsOf = (db, userId) => all(db, "SELECT s.id, s.name, m.role FROM spaces s JOIN members m ON m.space_id = s.id WHERE m.user_id = ? AND s.type = 'team' ORDER BY s.name", userId);

async function startSession(db, userId, spaceId, secure) {
  const token = randomHex(32);
  const t = now();
  await run(db, 'DELETE FROM sessions WHERE user_id = ? AND expires_at < ?', userId, t); // upratanie starých relácií
  await run(db, 'INSERT INTO sessions (token_hash, user_id, space_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', await sha256(enc.encode(token)), userId, spaceId, t, t + SESSION_DAYS * 86400000);
  return cookie(cookieName(secure), token, SESSION_DAYS * 86400, secure);
}

async function getSession(req, db, access = null) {
  const token = readCookie(req, '__Host-sess') || readCookie(req, 'sess');
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const s = await one(db, `SELECT s.token_hash, s.user_id, s.space_id, s.expires_at, u.email, u.name AS user_name, sp.type, sp.name AS space_name, sp.invite_code, sp.data_rev, m.role, m.settings_rev
    FROM sessions s JOIN users u ON u.id = s.user_id JOIN spaces sp ON sp.id = s.space_id
    LEFT JOIN members m ON m.space_id = s.space_id AND m.user_id = s.user_id WHERE s.token_hash = ?`, await sha256(enc.encode(token)));
  if (!s || s.expires_at < now() || !s.role) return null; // vypršaná relácia alebo člen bol odobratý
  if (access && s.email !== access.email) return null; // relácia patrí inému používateľovi než overil Access
  return s;
}

async function overLimit(db, k, max, windowMs) {
  const r = await one(db, 'SELECT count, first_at FROM login_attempts WHERE k = ?', k);
  return Boolean(r && now() - r.first_at < windowMs && r.count >= max);
}
async function bump(db, k, windowMs) {
  const r = await one(db, 'SELECT count, first_at FROM login_attempts WHERE k = ?', k);
  if (!r || now() - r.first_at >= windowMs) await run(db, 'INSERT OR REPLACE INTO login_attempts (k, count, first_at) VALUES (?, 1, ?)', k, now());
  else await run(db, 'UPDATE login_attempts SET count = count + 1 WHERE k = ?', k);
}
const tooManyFails = (db, email, ip) => overLimit(db, email, MAX_FAILS, FAIL_WINDOW_MS).then((a) => a || overLimit(db, 'ip:' + ip, MAX_IP_FAILS, IP_WINDOW_MS));
const recordFail = async (db, email, ip) => { await bump(db, email, FAIL_WINDOW_MS); await bump(db, 'ip:' + ip, IP_WINDOW_MS); };

function meResponse(s, teams) {
  const admin = s.role === 'owner' || s.role === 'admin';
  return {
    user: { id: s.user_id, email: s.email, name: s.user_name },
    mode: s.type === 'team' ? 'work' : 'private',
    space: { id: s.space_id, name: s.space_name, type: s.type, role: s.role, inviteCode: admin && s.type === 'team' ? s.invite_code : undefined },
    teams,
  };
}

// ---------- Výber priestoru pri prihlásení ----------
async function resolveSpace(db, userId, body) {
  if (body.mode !== 'work') return { spaceId: await personalSpace(db, userId) };
  if (body.invite) {
    const id = await joinByInvite(db, userId, body.invite);
    return id ? { spaceId: id } : { error: err('invalid_invite', 404) };
  }
  if (body.createTeam) {
    const name = cleanName(body.createTeam);
    if (!name) return { error: err('team_name_required', 400) };
    return { spaceId: await createSpace(db, 'team', name, userId) };
  }
  const teams = await teamsOf(db, userId);
  if (body.spaceId) return teams.some((t) => t.id === body.spaceId) ? { spaceId: body.spaceId } : { error: err('not_member', 403) };
  if (teams.length === 1) return { spaceId: teams[0].id };
  if (!teams.length) return { error: json({ error: 'no_team' }, 409) };
  return { error: json({ error: 'choose_team', teams: teams.map((t) => ({ id: t.id, name: t.name, role: t.role })) }, 409) };
}

// ---------- Hlavný router ----------
export async function handleAccounts(req, env, access = null) {
  const db = env.DB;
  if (!db) return err('accounts_unavailable', 503);
  const url = new URL(req.url);
  const path = url.pathname;
  const secure = url.protocol === 'https:';
  const ip = clientIp(req);
  const csrf = csrfError(req, url);
  if (csrf) return err(csrf, 403);
  try {
    // --- Cloudflare Access (prihlásenie bez hesla) ---
    const viaAccess = accessConfigured(env);
    if (path === '/api/auth/access' && req.method === 'GET') return json(viaAccess && access ? { enabled: true, email: access.email, name: access.name } : { enabled: false });
    if (path === '/api/auth/access' && req.method === 'POST') {
      if (!viaAccess || !access) return err('not_found', 404);
      const b = await readJson(req, 8 * 1024);
      let u = await one(db, 'SELECT id FROM users WHERE email = ?', access.email);
      if (!u) {
        // Prvý vstup: účet bez hesla (overovač je náhodný, heslom sa prihlásiť nedá).
        u = { id: uuid() };
        const salt = randomHex(16);
        await run(db, 'INSERT INTO users (id, email, name, salt, verifier, created_at, kdf) VALUES (?, ?, ?, ?, ?, ?, 3)', u.id, access.email, cleanName(b.name || access.name), salt, randomHex(32), now());
        await personalSpace(db, u.id);
      }
      const r = await resolveSpace(db, u.id, b);
      if (r.error) return r.error;
      const c = await startSession(db, u.id, r.spaceId, secure);
      const s = await getSessionById(db, u.id, r.spaceId);
      return json(meResponse(s, await teamsOf(db, u.id)), 200, { 'Set-Cookie': c });
    }
    if (viaAccess && ['/api/auth/register', '/api/auth/login', '/api/auth/reset', '/api/auth/reset/confirm', '/api/auth/password'].includes(path)) return err('use_access', 403);

    // Bez e-mailu sa heslo ani odkaz nedajú doručiť; rovnaká odpoveď pre každý e-mail (neprezradí existenciu účtu).
    if (!mailConfigured(env) && req.method === 'POST' && ['/api/auth/register', '/api/auth/reset'].includes(path)) return err('mail_unavailable', 503);
    // --- Registrácia ---
    if (path === '/api/auth/register' && req.method === 'POST') {
      if (await overLimit(db, 'reg:' + ip, MAX_IP_REGISTRATIONS, IP_WINDOW_MS)) return err('too_many_attempts', 429);
      const b = await readJson(req, 8 * 1024);
      const email = cleanEmail(b.email);
      if (!validEmail(email)) return err('invalid_email', 400);
      if (b.mode === 'work' && !b.invite && !cleanName(b.createTeam)) return err('team_name_required', 400);
      if (b.mode === 'work' && b.invite && !(await one(db, "SELECT id FROM spaces WHERE invite_code = ? AND type = 'team'", normInvite(b.invite)))) return err('invalid_invite', 404);
      await bump(db, 'reg:' + ip, IP_WINDOW_MS);
      const sent = json({ ok: true, sent: true }, 202);
      // Existujúci účet: rovnaká odpoveď (neprezradí, že e-mail je registrovaný), majiteľ dostane upozornenie.
      if (await one(db, 'SELECT id FROM users WHERE email = ?', email)) {
        if (!(await overLimit(db, 'mail:' + email, MAX_MAILS_PER_ADDRESS, IP_WINDOW_MS))) {
          await bump(db, 'mail:' + email, IP_WINDOW_MS);
          await sendMail(env, { to: email, ...existsMail({ appUrl: appUrl(url) }) }).catch(() => {});
        }
        return sent;
      }
      const userId = uuid();
      const password = generatePassword();
      const salt = randomHex(16);
      await run(db, 'INSERT INTO users (id, email, name, salt, verifier, created_at, kdf) VALUES (?, ?, ?, ?, ?, ?, 2)', userId, email, cleanName(b.name), salt, await verifierFor(salt, await passwordKey(email, password)), now());
      try {
        await personalSpace(db, userId);
        const r = await resolveSpace(db, userId, b);
        if (r.error) throw Object.assign(new Error('space'), { response: r.error });
        await sendMail(env, { to: email, ...passwordMail({ email, password, appUrl: appUrl(url), reason: 'register' }) });
      } catch (e) {
        // Bez doručeného hesla by účet nebol použiteľný – vrátime všetko späť.
        await run(db, 'DELETE FROM spaces WHERE owner_id = ?', userId); // nový používateľ vlastní len práve vytvorené priestory
        await run(db, 'DELETE FROM users WHERE id = ?', userId);
        if (e.response) return e.response;
        throw e;
      }
      await bump(db, 'mail:' + email, IP_WINDOW_MS);
      return json({ ok: true, sent: true, ...devEcho(env, url, password) }, 202);
    }
    // --- Zabudnuté heslo: odkaz e-mailom (vždy rovnaká odpoveď, neprezradí existenciu účtu) ---
    if (path === '/api/auth/reset' && req.method === 'POST') {
      const b = await readJson(req, 4096);
      const email = cleanEmail(b.email);
      if (!validEmail(email)) return err('invalid_email', 400);
      if (await overLimit(db, 'rst:' + ip, MAX_IP_FAILS, IP_WINDOW_MS)) return err('too_many_attempts', 429);
      await bump(db, 'rst:' + ip, IP_WINDOW_MS);
      const u = await one(db, 'SELECT id FROM users WHERE email = ?', email);
      if (u && !(await overLimit(db, 'mail:' + email, MAX_MAILS_PER_ADDRESS, IP_WINDOW_MS))) {
        const token = randomHex(32);
        await db.batch([
          db.prepare('DELETE FROM password_resets WHERE user_id = ? OR expires_at < ?').bind(u.id, now()),
          db.prepare('INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256(enc.encode(token)), u.id, now(), now() + RESET_MINUTES * 60000),
        ]);
        await bump(db, 'mail:' + email, IP_WINDOW_MS);
        await sendMail(env, { to: email, ...resetMail({ link: `${appUrl(url)}#reset=${token}` }) });
        return json({ ok: true, sent: true, ...(env.MAIL_DEV === '1' && ['localhost', '127.0.0.1'].includes(url.hostname) ? { devToken: token } : {}) }, 202);
      }
      return json({ ok: true, sent: true }, 202);
    }
    if (path === '/api/auth/reset/confirm' && req.method === 'POST') {
      const b = await readJson(req, 4096);
      if (!/^[0-9a-f]{64}$/.test(String(b.token || ''))) return err('invalid_token', 400);
      const r = await one(db, 'SELECT p.user_id, p.expires_at, u.email FROM password_resets p JOIN users u ON u.id = p.user_id WHERE p.token_hash = ?', await sha256(enc.encode(b.token)));
      if (!r || r.expires_at < now()) return err('invalid_token', 400);
      const password = await setGeneratedPassword(db, r.user_id, r.email);
      await db.batch([
        db.prepare('DELETE FROM password_resets WHERE user_id = ?').bind(r.user_id),
        db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(r.user_id),
      ]);
      await sendMail(env, { to: r.email, ...passwordMail({ email: r.email, password, appUrl: appUrl(url), reason: 'reset' }) });
      return json({ ok: true, sent: true, email: r.email, ...devEcho(env, url, password) });
    }
    // --- Prihlásenie ---
    if (path === '/api/auth/login' && req.method === 'POST') {
      const b = await readJson(req, 8 * 1024);
      const email = cleanEmail(b.email);
      if (!validEmail(email) || !(validKey(b.key) || validKey(b.authKey))) return err('invalid_credentials', 401);
      if (await tooManyFails(db, email, ip)) return err('too_many_attempts', 429);
      const u = await one(db, 'SELECT id, salt, verifier, kdf FROM users WHERE email = ?', email);
      if (!u || !(await checkPassword(u, b))) { await recordFail(db, email, ip); return err('invalid_credentials', 401); }
      await run(db, 'DELETE FROM login_attempts WHERE k = ?', email);
      const r = await resolveSpace(db, u.id, b);
      if (r.error) return r.error;
      const c = await startSession(db, u.id, r.spaceId, secure);
      const s = await getSessionById(db, u.id, r.spaceId);
      return json(meResponse(s, await teamsOf(db, u.id)), 200, { 'Set-Cookie': c });
    }

    const s = await getSession(req, db, access);
    if (path === '/api/auth/me') return s ? json(meResponse(s, await teamsOf(db, s.user_id))) : err('unauthorized', 401);
    if (!s) return err('unauthorized', 401);
    const admin = s.role === 'owner' || s.role === 'admin';

    if (path === '/api/auth/logout' && req.method === 'POST') {
      await run(db, 'DELETE FROM sessions WHERE token_hash = ?', s.token_hash);
      return json({ ok: true }, 200, { 'Set-Cookie': cookie(cookieName(secure), '', 0, secure) });
    }
    if (path === '/api/auth/password' && req.method === 'POST') {
      // Vlastné heslo si nastaviť nedá – server vygeneruje nové a pošle ho e-mailom (overí sa aktuálne heslo).
      const b = await readJson(req, 4096);
      const u = await one(db, 'SELECT salt, verifier, kdf FROM users WHERE id = ?', s.user_id);
      if (await tooManyFails(db, 'pw:' + s.user_id, ip)) return err('too_many_attempts', 429);
      if (!(await checkPassword(u, b))) { await recordFail(db, 'pw:' + s.user_id, ip); return err('invalid_credentials', 401); }
      const old = u;
      const password = await setGeneratedPassword(db, s.user_id, s.email);
      try {
        await sendMail(env, { to: s.email, ...passwordMail({ email: s.email, password, appUrl: appUrl(url), reason: 'renew' }) });
      } catch (e) {
        await run(db, 'UPDATE users SET salt = ?, verifier = ?, kdf = ? WHERE id = ?', old.salt, old.verifier, old.kdf, s.user_id); // bez e-mailu ostáva staré heslo
        throw e;
      }
      await run(db, 'DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', s.user_id, s.token_hash);
      return json({ ok: true, sent: true, ...devEcho(env, url, password) });
    }
    if (path === '/api/auth/profile' && req.method === 'POST') {
      const b = await readJson(req, 4096);
      await run(db, 'UPDATE users SET name = ? WHERE id = ?', cleanName(b.name), s.user_id);
      return json({ ok: true });
    }
    if (path === '/api/auth/switch' && req.method === 'POST') {
      const b = await readJson(req, 4096);
      const r = await resolveSpace(db, s.user_id, b);
      if (r.error) return r.error;
      await run(db, 'UPDATE sessions SET space_id = ? WHERE token_hash = ?', r.spaceId, s.token_hash);
      const ns = await getSessionById(db, s.user_id, r.spaceId);
      return json(meResponse(ns, await teamsOf(db, s.user_id)));
    }
    if (path === '/api/auth/account' && req.method === 'DELETE') {
      const b = await readJson(req, 4096);
      const u = await one(db, 'SELECT salt, verifier, kdf FROM users WHERE id = ?', s.user_id);
      if (viaAccess) {
        if (cleanEmail(b.confirmEmail) !== s.email) return err('confirm_email', 400);
      } else {
        if (await tooManyFails(db, 'pw:' + s.user_id, ip)) return err('too_many_attempts', 429);
        if (!(await checkPassword(u, b))) { await recordFail(db, 'pw:' + s.user_id, ip); return err('invalid_credentials', 401); }
      }
      // Tímy, ktoré používateľ vlastní: odovzdať ďalšiemu členovi, prázdne zmazať.
      for (const t of await all(db, "SELECT id FROM spaces WHERE owner_id = ? AND type = 'team'", s.user_id)) {
        const next = await one(db, "SELECT user_id FROM members WHERE space_id = ? AND user_id <> ? ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END, joined_at LIMIT 1", t.id, s.user_id);
        if (next) await db.batch([db.prepare('UPDATE spaces SET owner_id = ? WHERE id = ?').bind(next.user_id, t.id), db.prepare("UPDATE members SET role = 'owner' WHERE space_id = ? AND user_id = ?").bind(t.id, next.user_id)]);
        else await run(db, 'DELETE FROM spaces WHERE id = ?', t.id);
      }
      await run(db, "DELETE FROM spaces WHERE owner_id = ? AND type = 'personal'", s.user_id);
      await run(db, 'DELETE FROM settings WHERE user_id = ?', s.user_id);
      await run(db, 'DELETE FROM users WHERE id = ?', s.user_id);
      return json({ ok: true }, 200, { 'Set-Cookie': cookie(cookieName(secure), '', 0, secure) });
    }

    // --- Tím ---
    if (path.startsWith('/api/team')) {
      if (s.type !== 'team') return err('not_team', 400);
      if (path === '/api/team/members' && req.method === 'GET') {
        return json({ members: await all(db, 'SELECT u.id, u.email, u.name, m.role, m.joined_at FROM members m JOIN users u ON u.id = m.user_id WHERE m.space_id = ? ORDER BY m.joined_at', s.space_id) });
      }
      if (path === '/api/team/leave' && req.method === 'POST') {
        if (s.role === 'owner') return err('owner_cannot_leave', 400);
        await db.batch([
          db.prepare('DELETE FROM members WHERE space_id = ? AND user_id = ?').bind(s.space_id, s.user_id),
          db.prepare('DELETE FROM settings WHERE space_id = ? AND user_id = ?').bind(s.space_id, s.user_id),
          db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(s.token_hash),
        ]);
        return json({ ok: true }, 200, { 'Set-Cookie': cookie(cookieName(secure), '', 0, secure) });
      }
      if (!admin) return err('forbidden', 403);
      if (path === '/api/team/invite' && req.method === 'POST') {
        const code = inviteCode();
        await run(db, 'UPDATE spaces SET invite_code = ? WHERE id = ?', code, s.space_id);
        return json({ inviteCode: code });
      }
      if (path === '/api/team' && req.method === 'PATCH') {
        const b = await readJson(req, 4096);
        const name = cleanName(b.name);
        if (!name) return err('team_name_required', 400);
        await run(db, 'UPDATE spaces SET name = ?, data_rev = ? WHERE id = ?', name, now(), s.space_id);
        return json({ ok: true });
      }
      const m = path.match(/^\/api\/team\/members\/([0-9a-f-]{36})$/);
      if (m) {
        const target = await one(db, 'SELECT role FROM members WHERE space_id = ? AND user_id = ?', s.space_id, m[1]);
        if (!target) return err('not_found', 404);
        if (target.role === 'owner') return err('cannot_change_owner', 400);
        if (target.role === 'admin' && s.role !== 'owner') return err('forbidden', 403);
        if (req.method === 'DELETE') {
          await db.batch([
            db.prepare('DELETE FROM members WHERE space_id = ? AND user_id = ?').bind(s.space_id, m[1]),
            db.prepare('DELETE FROM settings WHERE space_id = ? AND user_id = ?').bind(s.space_id, m[1]),
            db.prepare('DELETE FROM sessions WHERE space_id = ? AND user_id = ?').bind(s.space_id, m[1]),
          ]);
          return json({ ok: true });
        }
        if (req.method === 'POST') {
          const b = await readJson(req, 1024);
          if (!['admin', 'member'].includes(b.role)) return err('bad_role', 400);
          await run(db, 'UPDATE members SET role = ? WHERE space_id = ? AND user_id = ?', b.role, s.space_id, m[1]);
          return json({ ok: true });
        }
      }
      return err('not_found', 404);
    }

    // --- Dáta ---
    if (path === '/api/data' && req.method === 'GET') {
      const since = Math.max(0, Number(url.searchParams.get('since')) || 0);
      const me = meResponse(s, undefined);
      // Nič nové od poslednej synchronizácie → odpoveď len z dotazu na reláciu (1 dotaz do D1).
      if (since && since >= (s.data_rev || 0) && since >= (s.settings_rev || 0)) return json({ now: Math.max(since, s.data_rev || 0, s.settings_rev || 0), unchanged: true, me });
      const items = await all(db, `SELECT i.coll, i.key, i.data, i.updated_at, COALESCE(NULLIF(u.name, ''), u.email) AS by_name
        FROM items i LEFT JOIN users u ON u.id = i.updated_by WHERE i.space_id = ? AND i.updated_at > ? ORDER BY i.updated_at LIMIT 5000`, s.space_id, since);
      const defs = await one(db, "SELECT data, updated_at FROM settings WHERE space_id = ? AND user_id = ''", s.space_id);
      const mine = await one(db, 'SELECT data, updated_at FROM settings WHERE space_id = ? AND user_id = ?', s.space_id, s.user_id);
      return json({
        now: now(),
        me,
        items: items.map((i) => ({ coll: i.coll, key: i.key, data: i.data == null ? null : JSON.parse(i.data), updatedAt: i.updated_at, by: i.by_name })),
        settings: { defaults: defs ? JSON.parse(defs.data) : {}, mine: mine ? JSON.parse(mine.data) : {}, defaultsUpdatedAt: defs?.updated_at || 0 },
      });
    }
    if (path === '/api/data' && req.method === 'POST') {
      const b = await readJson(req, 2 * 1024 * 1024);
      const items = Array.isArray(b.items) ? b.items : [];
      if (items.length > MAX_ITEMS) return err('too_many_items', 413);
      const t = now();
      const stmts = [];
      for (const it of items) {
        if (!COLLECTIONS.has(it.coll) || typeof it.key !== 'string' || !it.key || it.key.length > 200) return err('bad_item', 400);
        const data = it.data == null ? null : JSON.stringify(it.data);
        if (data && data.length > MAX_ITEM_BYTES) return err('item_too_large', 413);
        stmts.push(db.prepare('INSERT OR REPLACE INTO items (space_id, coll, key, data, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)').bind(s.space_id, it.coll, it.key, data, t, s.user_id));
      }
      if (b.settings && typeof b.settings === 'object') {
        const d = JSON.stringify(b.settings);
        if (d.length > MAX_SETTINGS_BYTES) return err('settings_too_large', 413);
        stmts.push(db.prepare('INSERT OR REPLACE INTO settings (space_id, user_id, data, updated_at) VALUES (?, ?, ?, ?)').bind(s.space_id, s.user_id, d, t));
      }
      if (b.defaults && typeof b.defaults === 'object') {
        if (!admin || s.type !== 'team') return err('forbidden', 403);
        const d = JSON.stringify(b.defaults);
        if (d.length > MAX_SETTINGS_BYTES) return err('settings_too_large', 413);
        stmts.push(db.prepare("INSERT OR REPLACE INTO settings (space_id, user_id, data, updated_at) VALUES (?, '', ?, ?)").bind(s.space_id, d, t));
      }
      const sharedChanged = items.length > 0 || Boolean(b.defaults);
      if (sharedChanged) stmts.push(db.prepare('UPDATE spaces SET data_rev = ? WHERE id = ?').bind(t, s.space_id));
      if (b.settings) stmts.push(db.prepare('UPDATE members SET settings_rev = ? WHERE space_id = ? AND user_id = ?').bind(t, s.space_id, s.user_id));
      if (stmts.length) await db.batch(stmts);
      // fresh = medzi poslednou synchronizáciou klienta a týmto zápisom nikto iný nič nezmenil → klient nemusí sťahovať.
      const since = Number(b.since) || 0;
      const fresh = since > 0 && (s.data_rev || 0) <= since && (s.settings_rev || 0) <= since;
      return json({ ok: true, now: t, fresh });
    }
    return err('not_found', 404);
  } catch (e) {
    if (e.status) return err(e.message, e.status);
    throw e;
  }
}

async function getSessionById(db, userId, spaceId) {
  return one(db, `SELECT u.id AS user_id, u.email, u.name AS user_name, sp.id AS space_id, sp.type, sp.name AS space_name, sp.invite_code, m.role
    FROM users u JOIN spaces sp ON sp.id = ? JOIN members m ON m.space_id = sp.id AND m.user_id = u.id WHERE u.id = ?`, spaceId, userId);
}
