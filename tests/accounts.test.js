import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generatePassword, passwordKey } from '../src/accounts.js';
import { newEnv, client, passwordFor, keyOf, mailsTo, wrongKey } from './auth-helpers.js';

test('generated passwords: format, entropy alphabet, uniqueness', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const p = generatePassword();
    assert.match(p, /^[a-hj-km-np-z2-9]{5}(-[a-hj-km-np-z2-9]{5}){3}$/);
    assert.ok(!/[01ilo]/.test(p.replace(/-/g, '')));
    seen.add(p);
  }
  assert.equal(seen.size, 200);
});

test('registration: the server generates the password and e-mails it; user-chosen passwords are ignored', async () => {
  const env = newEnv();
  const a = client(env);
  const r = await a.call('POST', '/api/auth/register', { email: 'Jana@Example.com ', name: 'Jana', mode: 'private', authKey: 'a'.repeat(64), password: 'Firma2024!' });
  assert.equal(r.status, 202);
  assert.deepEqual(r.body, { ok: true, sent: true }); // heslo sa nevracia (iba e-mailom)
  assert.equal(r.setCookie, null); // registrácia neprihlasuje – najprv treba heslo z e-mailu
  const mails = mailsTo(env, 'jana@example.com');
  assert.equal(mails.length, 1);
  assert.equal(mails[0].from.email, 'noreply@app.test');
  const pw = passwordFor(env, 'jana@example.com');
  assert.ok(pw && mails[0].html.includes(pw));
  // vlastný authKey z požiadavky sa nepoužil
  assert.equal((await a.call('POST', '/api/auth/login', { email: 'jana@example.com', authKey: 'a'.repeat(64), mode: 'private' })).status, 401);
  const ok = await a.call('POST', '/api/auth/login', { email: 'jana@example.com', key: await passwordKey('jana@example.com', ` ${pw} `), mode: 'private' });
  assert.equal(ok.status, 200);
  assert.match(ok.setCookie, /HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
  const row = env.DB.raw.prepare('SELECT * FROM users').get();
  assert.equal(row.kdf, 2);
  assert.ok(!JSON.stringify(row).includes(pw) && !JSON.stringify(row).includes(await passwordKey('jana@example.com', pw)));
});

test('registration of an existing e-mail does not reveal it and only notifies the owner', async () => {
  const env = newEnv();
  await client(env).signup({ email: 'jana@example.com', mode: 'private' });
  const pw = passwordFor(env, 'jana@example.com');
  const again = await client(env).call('POST', '/api/auth/register', { email: 'jana@example.com', mode: 'private' });
  assert.deepEqual([again.status, again.body], [202, { ok: true, sent: true }]);
  assert.equal(passwordFor(env, 'jana@example.com'), pw); // heslo sa nezmenilo
  assert.match(mailsTo(env, 'jana@example.com').at(-1).text, /účet už existuje/);
});

test('without a configured mail service no account is created', async () => {
  const env = newEnv({ mail: false });
  const r = await client(env).call('POST', '/api/auth/register', { email: 'x@y.sk', mode: 'work', createTeam: 'T' });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, 'mail_unavailable');
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM spaces').get().n, 0);
});

test('without mail, register and reset answer the same for known and unknown e-mails', async () => {
  const env = newEnv();
  await client(env).signup({ email: 'known@x.sk', mode: 'private' });
  const off = { ...env, EMAIL: undefined, MAIL_FROM: undefined, MAIL_DEV: undefined };
  for (const path of ['/api/auth/register', '/api/auth/reset']) for (const email of ['known@x.sk', 'unknown@x.sk']) {
    const r = await client(off).call('POST', path, { email, mode: 'private' });
    assert.deepEqual([r.status, r.body.error], [503, 'mail_unavailable'], `${path} ${email}`);
  }
});

test('legacy accounts (user-chosen PBKDF2 password) still sign in until a new password is generated', async () => {
  const env = newEnv();
  const a = client(env);
  await a.signup({ email: 'old@x.sk', mode: 'private' });
  // simulácia staršieho účtu: kdf = 1 a overovač z PBKDF2 kľúča
  const legacy = 'c'.repeat(64);
  const { createHash } = await import('node:crypto');
  const salt = 'ab'.repeat(16);
  const verifier = createHash('sha256').update(Buffer.concat([Buffer.from(salt, 'hex'), Buffer.from(legacy, 'hex')])).digest('hex');
  env.DB.raw.prepare('UPDATE users SET kdf = 1, salt = ?, verifier = ? WHERE email = ?').run(salt, verifier, 'old@x.sk');
  const b = client(env);
  assert.equal((await b.call('POST', '/api/auth/login', { email: 'old@x.sk', key: await keyOf(env, 'old@x.sk'), mode: 'private' })).status, 401);
  assert.equal((await b.call('POST', '/api/auth/login', { email: 'old@x.sk', key: wrongKey('d'), authKey: legacy, mode: 'private' })).status, 200);
  // nové heslo nahradí staré (vlastné) heslo vygenerovaným
  const r = await b.call('POST', '/api/auth/password', { authKey: legacy, key: wrongKey('d') });
  assert.equal(r.status, 200);
  assert.equal(env.DB.raw.prepare('SELECT kdf FROM users WHERE email = ?').get('old@x.sk').kdf, 2);
  assert.equal((await client(env).call('POST', '/api/auth/login', { email: 'old@x.sk', authKey: legacy, mode: 'private' })).status, 401);
  assert.equal((await client(env).call('POST', '/api/auth/login', { email: 'old@x.sk', key: await keyOf(env, 'old@x.sk'), mode: 'private' })).status, 200);
});

test('new password: requires the current one, is e-mailed, signs out other devices, keeps the old one if mail fails', async () => {
  const env = newEnv();
  const a = client(env);
  await a.signup({ email: 'r@x.sk', mode: 'private' });
  const other = client(env);
  await other.call('POST', '/api/auth/login', { email: 'r@x.sk', key: await keyOf(env, 'r@x.sk'), mode: 'private' });
  assert.equal((await a.call('POST', '/api/auth/password', { key: wrongKey() })).status, 401);
  const oldPw = passwordFor(env, 'r@x.sk');
  const send = env.EMAIL.send;
  env.EMAIL.send = async () => { throw new Error('down'); };
  assert.equal((await a.call('POST', '/api/auth/password', { key: await keyOf(env, 'r@x.sk') })).status, 503);
  env.EMAIL.send = send;
  assert.equal((await client(env).call('POST', '/api/auth/login', { email: 'r@x.sk', key: await passwordKey('r@x.sk', oldPw), mode: 'private' })).status, 200);
  const r = await a.call('POST', '/api/auth/password', { key: await keyOf(env, 'r@x.sk') });
  assert.deepEqual([r.status, r.body.sent], [200, true]);
  assert.notEqual(passwordFor(env, 'r@x.sk'), oldPw);
  assert.equal((await other.call('GET', '/api/auth/me')).status, 401); // ostatné zariadenia odhlásené
  assert.equal((await a.call('GET', '/api/auth/me')).status, 200);
  assert.equal((await a.call('DELETE', '/api/auth/account', { key: await keyOf(env, 'r@x.sk') })).status, 200);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);
});

test('forgotten password: link by e-mail, one-time token, new password e-mailed, no account enumeration', async () => {
  const env = newEnv();
  const a = client(env);
  await a.signup({ email: 'z@x.sk', mode: 'private' });
  const oldPw = passwordFor(env, 'z@x.sk');
  const anon = client(env);
  const unknown = await anon.call('POST', '/api/auth/reset', { email: 'nobody@x.sk' });
  const known = await anon.call('POST', '/api/auth/reset', { email: 'z@x.sk' });
  assert.deepEqual([unknown.status, unknown.body], [202, { ok: true, sent: true }]);
  assert.deepEqual([known.status, known.body], [202, { ok: true, sent: true }]);
  assert.equal(mailsTo(env, 'nobody@x.sk').length, 0);
  const link = mailsTo(env, 'z@x.sk').at(-1).text.match(/#reset=([0-9a-f]{64})/);
  assert.ok(link);
  assert.equal(passwordFor(env, 'z@x.sk'), oldPw); // samotná žiadosť heslo nemení
  assert.equal((await anon.call('POST', '/api/auth/reset/confirm', { token: 'f'.repeat(64) })).status, 400);
  const c = await anon.call('POST', '/api/auth/reset/confirm', { token: link[1] });
  assert.deepEqual([c.status, c.body.email], [200, 'z@x.sk']);
  assert.notEqual(passwordFor(env, 'z@x.sk'), oldPw);
  assert.equal((await anon.call('POST', '/api/auth/reset/confirm', { token: link[1] })).status, 400); // jednorazový
  assert.equal((await a.call('GET', '/api/auth/me')).status, 401); // všetky relácie zrušené
  assert.equal((await anon.call('POST', '/api/auth/login', { email: 'z@x.sk', key: await keyOf(env, 'z@x.sk'), mode: 'private' })).status, 200);
  // spam: najviac 3 e-maily na adresu za hodinu
  for (let i = 0; i < 5; i++) await anon.call('POST', '/api/auth/reset', { email: 'z@x.sk' });
  assert.ok(mailsTo(env, 'z@x.sk').length <= 5);
});

test('work mode: shared data, personal settings overrides and team defaults', async () => {
  const env = newEnv();
  const owner = client(env);
  const r = await owner.signup({ email: 'owner@firma.sk', name: 'Šéf', mode: 'work', createTeam: 'Dielňa' });
  assert.equal(r.status, 200);
  assert.equal(r.body.mode, 'work');
  assert.equal(r.body.space.role, 'owner');
  const invite = r.body.space.inviteCode;
  assert.match(invite, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);

  const member = client(env);
  assert.equal((await member.call('POST', '/api/auth/register', { email: 'peter@firma.sk', mode: 'work', invite: 'zzzzz-zzzzz' })).status, 404);
  const m = await member.signup({ email: 'peter@firma.sk', name: 'Peter', mode: 'work', invite: invite.toLowerCase() });
  assert.equal(m.status, 200);
  assert.equal(m.body.space.role, 'member');
  assert.equal(m.body.space.inviteCode, undefined);

  await owner.call('POST', '/api/data', { items: [{ coll: 'calProfiles', key: 'H2S:0.4:PLA', data: { flow: 0.97 } }, { coll: 'spools', key: 's1', data: { name: 'PLA Black', remaining: 800 } }],
    defaults: { printer: 'H2S', nozzle: '0.4', lang: 'sk' }, settings: { theme: 'dark' } });
  const d = await member.call('GET', '/api/data?since=0');
  assert.equal(d.body.items.length, 2);
  assert.equal(d.body.items.find((i) => i.key === 's1').by, 'Šéf');
  assert.deepEqual(d.body.settings.defaults, { printer: 'H2S', nozzle: '0.4', lang: 'sk' });
  assert.deepEqual(d.body.settings.mine, {});
  await member.call('POST', '/api/data', { settings: { nozzle: '0.6' } });
  assert.equal((await member.call('POST', '/api/data', { defaults: { printer: 'A1' } })).status, 403);
  assert.deepEqual((await member.call('GET', '/api/data')).body.settings.mine, { nozzle: '0.6' });
  assert.deepEqual((await owner.call('GET', '/api/data')).body.settings.mine, { theme: 'dark' });
  const before = (await owner.call('GET', '/api/data')).body.now;
  await member.call('POST', '/api/data', { items: [{ coll: 'spools', key: 's1', data: null }] });
  const delta = await owner.call('GET', `/api/data?since=${before - 1}`);
  assert.deepEqual(delta.body.items.map((i) => [i.key, i.data]), [['s1', null]]);
  assert.equal((await owner.call('POST', '/api/data', { items: [{ coll: 'hack', key: 'x', data: 1 }] })).status, 400);

  const priv = client(env);
  await priv.call('POST', '/api/auth/login', { email: 'peter@firma.sk', key: await keyOf(env, 'peter@firma.sk'), mode: 'private' });
  assert.equal((await priv.call('GET', '/api/data')).body.items.length, 0);

  const members = (await owner.call('GET', '/api/team/members')).body.members;
  assert.equal(members.length, 2);
  assert.equal((await member.call('GET', '/api/team/members')).status, 200);
  assert.equal((await member.call('POST', '/api/team/invite')).status, 403);
  const peter = members.find((x) => x.email === 'peter@firma.sk');
  assert.equal((await owner.call('DELETE', `/api/team/members/${peter.id}`)).status, 200);
  assert.equal((await member.call('GET', '/api/data')).status, 401);
});

test('work login: no team, choose team, join by invite at login', async () => {
  const env = newEnv();
  const a = client(env);
  await a.signup({ email: 'a@x.sk', mode: 'private' });
  const ka = await keyOf(env, 'a@x.sk');
  const noTeam = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', key: ka, mode: 'work' });
  assert.equal(noTeam.status, 409);
  assert.equal(noTeam.body.error, 'no_team');
  const t1 = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', key: ka, mode: 'work', createTeam: 'Tím 1' });
  await a.call('POST', '/api/auth/switch', { mode: 'work', createTeam: 'Tím 2' });
  const choose = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', key: ka, mode: 'work' });
  assert.equal(choose.body.error, 'choose_team');
  assert.equal(choose.body.teams.length, 2);
  const ok = await a.call('POST', '/api/auth/login', { email: 'a@x.sk', key: ka, mode: 'work', spaceId: t1.body.space.id });
  assert.equal(ok.body.space.name, 'Tím 1');
  const b = client(env);
  await b.signup({ email: 'b@x.sk', mode: 'private' });
  const j = await b.call('POST', '/api/auth/login', { email: 'b@x.sk', key: await keyOf(env, 'b@x.sk'), mode: 'work', invite: t1.body.space.inviteCode });
  assert.equal(j.body.space.id, t1.body.space.id);
});

test('security: rate limit and origin check', async () => {
  const env = newEnv();
  const a = client(env);
  await a.signup({ email: 'r@x.sk', mode: 'private' });
  assert.equal((await a.call('POST', '/api/data', { settings: {} }, { origin: 'https://evil.test' })).status, 403);
  const c = client(env);
  for (let i = 0; i < 10; i++) await c.call('POST', '/api/auth/login', { email: 'r@x.sk', key: wrongKey(), mode: 'private' });
  assert.equal((await c.call('POST', '/api/auth/login', { email: 'r@x.sk', key: await keyOf(env, 'r@x.sk'), mode: 'private' })).status, 429);
});

test('traffic: unchanged pulls cost one query, own writes stay fresh', async () => {
  const env = newEnv();
  const a = client(env);
  await a.signup({ email: 'o@x.sk', mode: 'work', createTeam: 'T' });
  const first = await a.call('GET', '/api/data?since=0');
  assert.equal(first.body.me.space.name, 'T');
  let queries = 0;
  const orig = env.DB.prepare;
  env.DB.prepare = (sql) => { queries++; return orig(sql); };
  const same = await a.call('GET', `/api/data?since=${first.body.now}`);
  assert.equal(same.body.unchanged, true);
  assert.equal(queries, 1);
  env.DB.prepare = orig;
  const w = await a.call('POST', '/api/data', { since: same.body.now, items: [{ coll: 'spools', key: 's1', data: { n: 1 } }] });
  assert.equal(w.body.fresh, true);
  assert.equal((await a.call('GET', `/api/data?since=${w.body.now}`)).body.unchanged, true);
  const b = client(env);
  const inv = (await a.call('GET', '/api/auth/me')).body.space.inviteCode;
  await b.signup({ email: 'b@x.sk', mode: 'work', invite: inv });
  await new Promise((r) => setTimeout(r, 5));
  await b.call('POST', '/api/data', { items: [{ coll: 'spools', key: 's2', data: { n: 2 } }] });
  const w2 = await a.call('POST', '/api/data', { since: w.body.now, items: [{ coll: 'spools', key: 's3', data: { n: 3 } }] });
  assert.equal(w2.body.fresh, false);
  const pull = await a.call('GET', `/api/data?since=${w.body.now}`);
  assert.ok(pull.body.items.some((i) => i.key === 's2'));
  const before = (await a.call('GET', '/api/data?since=0')).body.now;
  await new Promise((r) => setTimeout(r, 5));
  await b.call('POST', '/api/data', { settings: { theme: 'dark' } });
  assert.equal((await a.call('GET', `/api/data?since=${before}`)).body.unchanged, true);
});
