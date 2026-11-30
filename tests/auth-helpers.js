// Testovacie pomôcky: falošná väzba Email Service (zachytáva e-maily) a registrácia s heslom z e-mailu.
import { handleApi } from '../src/api.js';
import { fakeD1 } from './d1-fake.js';
import { passwordKey } from '../src/accounts.js';

export const BASE = 'https://app.test';
export const MIGRATIONS = ['0001_accounts.sql', '0002_revisions.sql', '0003_generated_passwords.sql'];
export const wrongKey = (ch = 'f') => ch.repeat(64);

export function newEnv({ mail = true } = {}) {
  const env = { DB: fakeD1(MIGRATIONS.map((f) => new URL('../migrations/' + f, import.meta.url))), mails: [] };
  if (mail) {
    env.MAIL_FROM = 'noreply@app.test';
    env.EMAIL = { send: async (m) => { env.mails.push(m); return { messageId: 'm' + env.mails.length }; } };
  }
  return env;
}
export const mailsTo = (env, email) => env.mails.filter((m) => m.to === email);
export function passwordFor(env, email) {
  const m = [...mailsTo(env, email)].reverse().find((x) => /Heslo: /.test(x.text));
  return m ? m.text.match(/Heslo: (\S+)/)[1] : null;
}
export const keyOf = async (env, email) => passwordKey(email, passwordFor(env, email));

export function client(env, { ip } = {}) {
  let cookie = '';
  const call = async (method, path, body, extra = {}) => {
    const headers = { 'Content-Type': 'application/json', Origin: extra.origin || BASE, Cookie: cookie };
    if (ip || extra.ip) headers['CF-Connecting-IP'] = extra.ip || ip;
    const res = await handleApi(new Request(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
    const sc = res.headers.get('Set-Cookie');
    if (sc) cookie = sc.split(';')[0];
    return { status: res.status, body: await res.json(), setCookie: sc, headers: res.headers };
  };
  /** Registrácia (heslo príde e-mailom) + prihlásenie týmto heslom. */
  const signup = async (body) => {
    const r = await call('POST', '/api/auth/register', body);
    if (r.status !== 202) return r;
    const email = String(body.email).trim().toLowerCase();
    const login = { email, key: await keyOf(env, email), mode: body.mode };
    if (body.mode === 'work') {
      const teams = env.DB.raw.prepare("SELECT s.id FROM spaces s JOIN members m ON m.space_id = s.id JOIN users u ON u.id = m.user_id WHERE u.email = ? AND s.type = 'team' ORDER BY m.joined_at DESC").all(email);
      if (teams[0]) login.spaceId = teams[0].id;
    }
    return call('POST', '/api/auth/login', login);
  };
  return { call, signup, get cookie() { return cookie; } };
}
