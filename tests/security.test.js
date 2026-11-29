import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../src/api.js';
import { SECURITY_HEADERS, CSP, csrfError } from '../src/security.js';
import { fakeD1 } from './d1-fake.js';

const BASE = 'https://app.test';
const key = (ch) => ch.repeat(64);
const newEnv = () => ({ DB: fakeD1(['0001_accounts.sql', '0002_revisions.sql'].map((f) => new URL('../migrations/' + f, import.meta.url))) });
const req = (method, path, body, headers = {}) => new Request(BASE + path, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, ...headers }, body: body ? JSON.stringify(body) : undefined });

test('CSP and security headers are strict', () => {
  assert.match(CSP, /script-src 'self'(;|$)/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(CSP));
  assert.match(CSP, /frame-ancestors 'none'/);
  assert.match(CSP, /object-src 'none'/);
  assert.equal(SECURITY_HEADERS['X-Frame-Options'], 'DENY');
  assert.match(SECURITY_HEADERS['Strict-Transport-Security'], /max-age=\d{8}/);
});

test('CSRF: cross-site origin, cross-site fetch metadata and non-JSON bodies are rejected', async () => {
  const env = newEnv();
  const body = { email: 'x@y.sk', authKey: key('a'), mode: 'private' };
  assert.equal((await handleApi(req('POST', '/api/auth/register', body, { Origin: 'https://evil.test' }), env)).status, 403);
  const noOrigin = new Request(BASE + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site' }, body: JSON.stringify(body) });
  assert.equal((await handleApi(noOrigin, env)).status, 403);
  const form = new Request(BASE + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: BASE }, body: JSON.stringify(body) });
  assert.equal((await handleApi(form, env)).status, 403);
  assert.equal(csrfError(new Request(BASE + '/api/data', { method: 'GET' }), new URL(BASE)), null);
  const ok = await handleApi(req('POST', '/api/auth/register', body), env);
  assert.equal(ok.status, 201);
  assert.match(ok.headers.get('Set-Cookie'), /^__Host-sess=[0-9a-f]{64}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
  assert.equal(ok.headers.get('Content-Security-Policy'), CSP);
  // KV synchronizácia má rovnakú ochranu
  assert.equal((await handleApi(req('DELETE', '/api/sync/' + 'a'.repeat(64), null, { Origin: 'https://evil.test' }), { SYNC: {} })).status, 403);
});

test('rate limits: per e-mail, per IP across accounts and registrations per IP', async () => {
  const env = newEnv();
  const ip = { 'CF-Connecting-IP': '203.0.113.7' };
  for (let i = 0; i < 10; i++) assert.equal((await handleApi(req('POST', '/api/auth/register', { email: `u${i}@t.sk`, authKey: key('a'), mode: 'private' }, ip), env)).status, 201);
  assert.equal((await handleApi(req('POST', '/api/auth/register', { email: 'u10@t.sk', authKey: key('a'), mode: 'private' }, ip), env)).status, 429);
  // skúšanie hesiel naprieč účtami z jednej IP
  let last = 0;
  for (let i = 0; i < 31; i++) last = (await handleApi(req('POST', '/api/auth/login', { email: `u${i % 10}@t.sk`, authKey: key('b'), mode: 'private' }, { 'CF-Connecting-IP': '198.51.100.1' }), env)).status;
  assert.equal(last, 429);
  // iná IP so správnym heslom prejde
  assert.equal((await handleApi(req('POST', '/api/auth/login', { email: 'u9@t.sk', authKey: key('a'), mode: 'private' }, { 'CF-Connecting-IP': '192.0.2.5' }), env)).status, 200);
});

test('team: an admin cannot remove or demote another admin, only the owner can', async () => {
  const env = newEnv();
  const call = async (jar, method, path, body) => {
    const r = await handleApi(new Request(BASE + path, { method, headers: { 'Content-Type': 'application/json', Origin: BASE, Cookie: jar.c || '' }, body: body ? JSON.stringify(body) : undefined }), env);
    const sc = r.headers.get('Set-Cookie'); if (sc) jar.c = sc.split(';')[0];
    return { status: r.status, body: await r.json() };
  };
  const o = {}; const a1 = {}; const a2 = {};
  const reg = await call(o, 'POST', '/api/auth/register', { email: 'o@t.sk', authKey: key('1'), mode: 'work', createTeam: 'T' });
  const code = reg.body.space.inviteCode;
  const r1 = await call(a1, 'POST', '/api/auth/register', { email: 'a1@t.sk', authKey: key('2'), mode: 'work', invite: code });
  const r2 = await call(a2, 'POST', '/api/auth/register', { email: 'a2@t.sk', authKey: key('3'), mode: 'work', invite: code });
  assert.equal((await call(o, 'POST', `/api/team/members/${r1.body.user.id}`, { role: 'admin' })).status, 200);
  assert.equal((await call(o, 'POST', `/api/team/members/${r2.body.user.id}`, { role: 'admin' })).status, 200);
  assert.equal((await call(a1, 'DELETE', `/api/team/members/${r2.body.user.id}`)).status, 403);
  assert.equal((await call(a1, 'POST', `/api/team/members/${r2.body.user.id}`, { role: 'member' })).status, 403);
  assert.equal((await call(o, 'DELETE', `/api/team/members/${r2.body.user.id}`)).status, 200);
});
