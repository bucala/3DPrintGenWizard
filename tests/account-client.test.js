import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { deriveAuthKey, readCollections, writeCollections, diffCollections, applyRemote, personalOverrides, effectiveSettings, isPersonalKey } from '../js/account.js';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

test('auth key derivation is deterministic, email-salted and hex', async () => {
  const a = await deriveAuthKey('Jana@Example.com ', 'tajneheslo', 1000);
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(a, await deriveAuthKey('jana@example.com', 'tajneheslo', 1000));
  assert.notEqual(a, await deriveAuthKey('peter@example.com', 'tajneheslo', 1000));
  assert.notEqual(a, await deriveAuthKey('jana@example.com', 'ine', 1000));
});

test('collections round-trip through storage', () => {
  const m = new Map([['spools', JSON.stringify([{ id: 'b', added: '2026-01-02' }, { id: 'a', added: '2026-01-01' }])], ['maintCounters', '{"spools":3}'], ['calProfiles', '{"H2S:0.4:PLA":{"flow":0.97}}']]);
  const cols = readCollections((k) => m.get(k));
  assert.deepEqual(Object.keys(cols.spools), ['b', 'a']);
  assert.deepEqual(cols.maintCounters, { main: { spools: 3 } });
  const out = new Map();
  writeCollections((k, v) => out.set(k, v), cols);
  assert.deepEqual(JSON.parse(out.get('spools')).map((s) => s.id), ['b', 'a']);
});

test('diff detects new, changed and deleted items', () => {
  const snap = { calProfiles: { x: { flow: 1 } }, spools: { a: { r: 1 }, b: { r: 2 } } };
  const cur = { calProfiles: { x: { flow: 0.95 } }, spools: { a: { r: 1 }, c: { r: 3 } } };
  assert.deepEqual(diffCollections(snap, cur).map((i) => [i.coll, i.key, i.data]), [
    ['calProfiles', 'x', { flow: 0.95 }], ['spools', 'c', { r: 3 }], ['spools', 'b', null],
  ]);
});

test('remote changes apply unless the local item has unsent edits', () => {
  const snap = { spools: { a: { r: 1 }, b: { r: 2 } } };
  const cur = { spools: { a: { r: 1 }, b: { r: 99 } } }; // b lokálne upravené
  const { cur: c2, snap: s2 } = applyRemote(cur, snap, [{ coll: 'spools', key: 'a', data: { r: 5 } }, { coll: 'spools', key: 'b', data: { r: 7 } }, { coll: 'spools', key: 'z', data: { r: 0 } }]);
  assert.deepEqual(c2.spools, { a: { r: 5 }, b: { r: 99 }, z: { r: 0 } });
  assert.deepEqual(s2.spools.b, { r: 7 });
  const del = applyRemote(c2, s2, [{ coll: 'spools', key: 'a', data: null }]);
  assert.ok(!('a' in del.cur.spools));
});

test('personal overrides keep only differences from team defaults', () => {
  const defaults = { printer: 'H2S', nozzle: '0.4', lang: 'sk' };
  const mine = personalOverrides({ printer: 'H2S', nozzle: '0.6', lang: 'sk', theme: 'dark' }, defaults);
  assert.deepEqual(mine, { nozzle: '0.6', theme: 'dark' });
  assert.deepEqual(effectiveSettings(defaults, mine), { printer: 'H2S', nozzle: '0.6', lang: 'sk', theme: 'dark' });
  assert.ok(isPersonalKey('guide:h2s:x') && isPersonalKey('nozzle') && !isPersonalKey('spools'));
});
