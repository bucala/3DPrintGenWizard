import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../src/api.js';
import { newEnv, BASE } from './auth-helpers.js';

const TEAM = 'https://dielna.cloudflareaccess.com';
const AUD = 'a'.repeat(64);
const b64u = (buf) => Buffer.from(buf).toString('base64url');

async function keyPair(kid) {
  const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  return { kid, privateKey: kp.privateKey, jwk: { kid, kty: 'RSA', alg: 'RS256', n: jwk.n, e: jwk.e } };
}
async function jwt(k, claims) {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: k.kid, typ: 'JWT' }));
  const p = b64u(JSON.stringify({ aud: [AUD], iss: TEAM, iat: now, exp: now + 3600, type: 'app', ...claims }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k.privateKey, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(sig)}`;
}
const KEY = await keyPair('k1');
const OTHER = await keyPair('k1'); // rovnaké kid, iný kľúč → podvrh
function accessEnv() {
  const env = newEnv({ mail: false });
  Object.assign(env, { ACCESS_TEAM_DOMAIN: TEAM + '/', ACCESS_AUD: AUD, ACCESS_JWKS: { keys: [KEY.jwk] } });
  return env;
}
function as(env, token) {
  let cookie = '';
  return async (method, path, body) => {
    const headers = { 'Content-Type': 'application/json', Origin: BASE, Cookie: cookie };
    if (token) headers['Cf-Access-Jwt-Assertion'] = token;
    const res = await handleApi(new Request(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
    const sc = res.headers.get('Set-Cookie');
    if (sc) cookie = sc.split(';')[0];
    return { status: res.status, body: await res.json(), cookie };
  };
}

test('Access: without a valid signed token the API is closed', async () => {
  const env = accessEnv();
  assert.equal((await as(env, null)('GET', '/api/auth/me')).status, 401);
  assert.equal((await as(env, null)('GET', '/api/data')).body.error, 'access_required');
  assert.equal((await as(env, null)('GET', '/api/health')).status, 200);
  const bad = [
    await jwt(OTHER, { email: 'a@firma.sk' }), // podvrhnutý podpis
    await jwt(KEY, { email: 'a@firma.sk', aud: ['ine-publikum'] }),
    await jwt(KEY, { email: 'a@firma.sk', iss: 'https://iny.cloudflareaccess.com' }),
    await jwt(KEY, { email: 'a@firma.sk', exp: Math.floor(Date.now() / 1000) - 600 }),
    await jwt(KEY, {}), // servisný token bez e-mailu
    'nie.je.jwt',
  ];
  for (const t of bad) assert.equal((await as(env, t)('GET', '/api/auth/access')).status, 401);
  // aj token v cookie CF_Authorization
  const ok = await jwt(KEY, { email: 'a@firma.sk' });
  const res = await handleApi(new Request(BASE + '/api/auth/access', { headers: { Cookie: `CF_Authorization=${ok}` } }), env);
  assert.deepEqual(await res.json(), { enabled: true, email: 'a@firma.sk', name: '' });
});

test('Access: first visit creates a password-less account, team flow works, passwords are disabled', async () => {
  const env = accessEnv();
  const a = as(env, await jwt(KEY, { email: 'Sef@Firma.sk' }));
  const me = await a('POST', '/api/auth/access', { mode: 'work', createTeam: 'Dielňa', name: 'Šéf' });
  assert.equal(me.status, 200);
  assert.deepEqual([me.body.user.email, me.body.mode, me.body.space.role], ['sef@firma.sk', 'work', 'owner']);
  assert.equal(env.DB.raw.prepare('SELECT kdf FROM users').get().kdf, 3);
  await a('POST', '/api/data', { items: [{ coll: 'spools', key: 's1', data: { name: 'PLA' } }] });
  const b = as(env, await jwt(KEY, { email: 'peter@firma.sk' }));
  const joined = await b('POST', '/api/auth/access', { mode: 'work', invite: me.body.space.inviteCode });
  assert.equal(joined.body.space.id, me.body.space.id);
  assert.equal((await b('GET', '/api/data?since=0')).body.items.length, 1);
  // druhé prihlásenie toho istého človeka nevytvorí nový účet
  await as(env, await jwt(KEY, { email: 'sef@firma.sk' }))('POST', '/api/auth/access', { mode: 'private' });
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n, 2);
  for (const path of ['/api/auth/register', '/api/auth/login', '/api/auth/reset', '/api/auth/password']) {
    assert.equal((await b('POST', path, { email: 'peter@firma.sk', key: 'f'.repeat(64) })).body.error, 'use_access', path);
  }
});

test('Access: a session cookie only works for the person Access verified; deletion needs the e-mail', async () => {
  const env = accessEnv();
  const a = as(env, await jwt(KEY, { email: 'a@firma.sk' }));
  const r = await a('POST', '/api/auth/access', { mode: 'private' });
  // ukradnutá relácia použitá s Access identitou iného človeka
  const res = await handleApi(new Request(BASE + '/api/auth/me', { headers: { Cookie: r.cookie, 'Cf-Access-Jwt-Assertion': await jwt(KEY, { email: 'b@firma.sk' }) } }), env);
  assert.equal(res.status, 401);
  assert.equal((await a('GET', '/api/auth/me')).status, 200);
  assert.equal((await a('DELETE', '/api/auth/account', { confirmEmail: 'b@firma.sk' })).status, 400);
  assert.equal((await a('DELETE', '/api/auth/account', { confirmEmail: 'A@firma.sk' })).status, 200);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);
});

test('without Access configured the endpoint reports disabled', async () => {
  const env = newEnv();
  assert.deepEqual((await as(env, null)('GET', '/api/auth/access')).body, { enabled: false });
  assert.equal((await as(env, null)('POST', '/api/auth/access', { mode: 'private' })).status, 404);
});

test('Access: accepts the variable names from the Cloudflare guide and a team domain without https://', async () => {
  const env = newEnv({ mail: false });
  Object.assign(env, { TEAM_DOMAIN: 'dielna.cloudflareaccess.com', POLICY_AUD: AUD, ACCESS_JWKS: JSON.stringify({ keys: [KEY.jwk] }) });
  const r = await as(env, await jwt(KEY, { email: 'x@firma.sk' }))('GET', '/api/auth/access');
  assert.deepEqual(r.body, { enabled: true, email: 'x@firma.sk', name: '' });
});
