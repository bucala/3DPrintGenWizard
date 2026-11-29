import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../src/api.js';
import { fakeD1 } from './d1-fake.js';

const BASE = 'https://app.test';
const key = (ch) => ch.repeat(64);
function client(env) {
  let cookie = '';
  const call = async (method, path, body, extra = {}) => {
    const res = await handleApi(new Request(BASE + path, { method, headers: { 'Content-Type': 'application/json', Origin: extra.origin || BASE, Cookie: cookie }, body: body ? JSON.stringify(body) : undefined }), env);
    const sc = res.headers.get('Set-Cookie');
    if (sc) cookie = sc.split(';')[0];
    return { status: res.status, body: await res.json(), setCookie: sc };
  };
  return { call, get cookie() { return cookie; } };
}
const newEnv = () => ({ DB: fakeD1(['0001_accounts.sql', '0002_revisions.sql'].map((f) => new URL('../migrations/' + f, import.meta.url))) });

test('private registration, login, me, logout', async () => {
  const env = newEnv();
  const a = client(env);
  const r = await a.call('POST', '/api/auth/register', { email: 'Jana@Example.com ', authKey: key('a'), name: 'Jana', mode: 'private' });
  assert.equal(r.status, 201);
  assert.equal(r.body.mode, 'private');
  assert.equal(r.body.user.email, 'jana@example.com');
  assert.match(r.setCookie, /HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
  assert.equal((await a.call('GET', '/api/auth/me')).status, 200);
  assert.equal((await a.call('POST', '/api/auth/register', { email: 'jana@example.com', authKey: key('b'), mode: 'private' })).status, 409);
  assert.equal((await a.call('POST', '/api/auth/logout')).status, 200);
  assert.equal((await a.call('GET', '/api/auth/me')).status, 401);
  assert.equal((await a.call('POST', '/api/auth/login', { email: 'jana@example.com', authKey: key('b'), mode: 'private' })).status, 401);
  assert.equal((await a.call('POST', '/api/auth/login', { email: 'jana@example.com', authKey: key('a'), mode: 'private' })).status, 200);
  // server neukladá authKey ani heslo
  const row = env.DB.raw.prepare('SELECT * FROM users').get();
  assert.ok(!JSON.stringify(row).includes(key('a')));
});

test('work mode: shared data, personal settings overrides and team defaults', async () => {
  const env = newEnv();
  const owner = client(env);
  const r = await owner.call('POST', '/api/auth/register', { email: 'owner@firma.sk', authKey: key('1'), name: 'Šéf', mode: 'work', createTeam: 'Dielňa' });
  assert.equal(r.status, 201);
  assert.equal(r.body.mode, 'work');
  assert.equal(r.body.space.role, 'owner');
  const invite = r.body.space.inviteCode;
  assert.match(invite, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);

  const member = client(env);
  assert.equal((await member.call('POST', '/api/auth/register', { email: 'peter@firma.sk', authKey: key('2'), mode: 'work', invite: 'zzzzz-zzzzz' })).status, 404);
  const m = await member.call('POST', '/api/auth/register', { email: 'peter@firma.sk', authKey: key('2'), name: 'Peter', mode: 'work', invite: invite.toLowerCase() });
  assert.equal(m.status, 201);
  assert.equal(m.body.space.role, 'member');
  assert.equal(m.body.space.inviteCode, undefined);

  // zdieľaný profil a cievka
  await owner.call('POST', '/api/data', { items: [{ coll: 'calProfiles', key: 'H2S:0.4:PLA', data: { flow: 0.97 } }, { coll: 'spools', key: 's1', data: { name: 'PLA Black', remaining: 800 } }],
    defaults: { printer: 'H2S', nozzle: '0.4', lang: 'sk' }, settings: { theme: 'dark' } });
  const d = await member.call('GET', '/api/data?since=0');
  assert.equal(d.body.items.length, 2);
  assert.equal(d.body.items.find((i) => i.key === 's1').by, 'Šéf');
  assert.deepEqual(d.body.settings.defaults, { printer: 'H2S', nozzle: '0.4', lang: 'sk' });
  assert.deepEqual(d.body.settings.mine, {});
  // člen si zmení len svoje nastavenie, predvolené meniť nesmie
  await member.call('POST', '/api/data', { settings: { nozzle: '0.6' } });
  assert.equal((await member.call('POST', '/api/data', { defaults: { printer: 'A1' } })).status, 403);
  assert.deepEqual((await member.call('GET', '/api/data')).body.settings.mine, { nozzle: '0.6' });
  assert.deepEqual((await owner.call('GET', '/api/data')).body.settings.mine, { theme: 'dark' });
  // zmazanie položky = tombstone
  const before = (await owner.call('GET', '/api/data')).body.now;
  await member.call('POST', '/api/data', { items: [{ coll: 'spools', key: 's1', data: null }] });
  const delta = await owner.call('GET', `/api/data?since=${before - 1}`);
  assert.deepEqual(delta.body.items.map((i) => [i.key, i.data]), [['s1', null]]);
  assert.equal((await owner.call('POST', '/api/data', { items: [{ coll: 'hack', key: 'x', data: 1 }] })).status, 400);

  // súkromný režim toho istého člena nevidí tímové dáta
  const priv = client(env);
  await priv.call('POST', '/api/auth/login', { email: 'peter@firma.sk', authKey: key('2'), mode: 'private' });
  assert.equal((await priv.call('GET', '/api/data')).body.items.length, 0);

  // správa tímu
  const members = (await owner.call('GET', '/api/team/members')).body.members;
  assert.equal(members.length, 2);
  assert.equal((await member.call('GET', '/api/team/members')).status, 200);
  assert.equal((await member.call('POST', '/api/team/invite')).status, 403);
  const peter = members.find((x) => x.email === 'peter@firma.sk');
  assert.equal((await owner.call('DELETE', `/api/team/members/${peter.id}`)).status, 200);
  assert.equal((await member.call('GET', '/api/data')).status, 401); // relácia odobratého člena už neplatí
});

test('work login: no team, choose team, join by invite at login', async () => {
  const env = newEnv();
  const a = client(env);
  await a.call('POST', '/api/auth/register', { email: 'a@x.sk', authKey: key('a'), mode: 'private' });
  const noTeam = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', authKey: key('a'), mode: 'work' });
  assert.equal(noTeam.status, 409);
  assert.equal(noTeam.body.error, 'no_team');
  const t1 = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', authKey: key('a'), mode: 'work', createTeam: 'Tím 1' });
  await a.call('POST', '/api/auth/switch', { mode: 'work', createTeam: 'Tím 2' });
  const choose = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', authKey: key('a'), mode: 'work' });
  assert.equal(choose.body.error, 'choose_team');
  assert.equal(choose.body.teams.length, 2);
  const ok = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', authKey: key('a'), mode: 'work', spaceId: t1.body.space.id });
  assert.equal(ok.body.space.name, 'Tím 1');
  const b = client(env);
  await b.call('POST', '/api/auth/register', { email: 'b@x.sk', authKey: key('b'), mode: 'private' });
  const j = await b.call('POST', '/api/auth/login', { email: 'b@x.sk', authKey: key('b'), mode: 'work', invite: t1.body.space.inviteCode });
  assert.equal(j.body.space.id, t1.body.space.id);
});

test('security: rate limit, origin check, password change', async () => {
  const env = newEnv();
  const a = client(env);
  await a.call('POST', '/api/auth/register', { email: 'r@x.sk', authKey: key('a'), mode: 'private' });
  assert.equal((await a.call('POST', '/api/data', { settings: {} }, { origin: 'https://evil.test' })).status, 403);
  const c = client(env);
  for (let i = 0; i < 10; i++) await c.call('POST', '/api/auth/login', { email: 'r@x.sk', authKey: key('f'), mode: 'private' });
  assert.equal((await c.call('POST', '/api/auth/login', { email: 'r@x.sk', authKey: key('a'), mode: 'private' })).status, 429);
  assert.equal((await a.call('POST', '/api/auth/password', { oldKey: key('b'), newKey: key('c') })).status, 401);
  assert.equal((await a.call('POST', '/api/auth/password', { oldKey: key('a'), newKey: key('c') })).status, 200);
  const d = client(env);
  env.DB.raw.exec('DELETE FROM login_attempts');
  assert.equal((await d.call('POST', '/api/auth/login', { email: 'r@x.sk', authKey: key('c'), mode: 'private' })).status, 200);
  assert.equal((await a.call('DELETE', '/api/auth/account', { authKey: key('c') })).status, 200);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);
});

test('traffic: unchanged pulls cost one query, own writes stay fresh', async () => {
  const env = newEnv();
  const a = client(env);
  await a.call('POST', '/api/auth/register', { email: 'o@x.sk', authKey: key('a'), mode: 'work', createTeam: 'T' });
  const first = await a.call('GET', '/api/data?since=0');
  assert.equal(first.body.me.space.name, 'T');
  // spočítaj dotazy do DB pri nezmenenom stave
  let queries = 0;
  const orig = env.DB.prepare;
  env.DB.prepare = (sql) => { queries++; return orig(sql); };
  const same = await a.call('GET', `/api/data?since=${first.body.now}`);
  assert.equal(same.body.unchanged, true);
  assert.equal(queries, 1);
  env.DB.prepare = orig;
  // vlastný zápis bez cudzích zmien → fresh
  const w = await a.call('POST', '/api/data', { since: same.body.now, items: [{ coll: 'spools', key: 's1', data: { n: 1 } }] });
  assert.equal(w.body.fresh, true);
  assert.equal((await a.call('GET', `/api/data?since=${w.body.now}`)).body.unchanged, true);
  // cudzí zápis medzi tým → nie fresh a ďalšie stiahnutie vráti zmenu
  const b = client(env);
  const inv = (await a.call('GET', '/api/auth/me')).body.space.inviteCode;
  await b.call('POST', '/api/auth/register', { email: 'b@x.sk', authKey: key('b'), mode: 'work', invite: inv });
  await new Promise((r) => setTimeout(r, 5));
  await b.call('POST', '/api/data', { items: [{ coll: 'spools', key: 's2', data: { n: 2 } }] });
  const w2 = await a.call('POST', '/api/data', { since: w.body.now, items: [{ coll: 'spools', key: 's3', data: { n: 3 } }] });
  assert.equal(w2.body.fresh, false);
  const pull = await a.call('GET', `/api/data?since=${w.body.now}`);
  assert.ok(pull.body.items.some((i) => i.key === 's2'));
  // osobné nastavenia druhého člena nespôsobia sťahovanie u prvého
  const before = (await a.call('GET', '/api/data?since=0')).body.now;
  await new Promise((r) => setTimeout(r, 5));
  await b.call('POST', '/api/data', { settings: { theme: 'dark' } });
  assert.equal((await a.call('GET', `/api/data?since=${before}`)).body.unchanged, true);
});
