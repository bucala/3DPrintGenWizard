import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { costEstimate, gramsFromLength, maintenanceStatus, newSyncCode, validCode, syncId, encryptJson, decryptJson } from '../js/tools.js';
import { DRYING, dryingFor } from '../js/drying.js';
import { MATERIALS } from '../js/kb.js';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

test('cost estimate', () => {
  const c = costEstimate({ grams: 100, pricePerKg: 25, hours: 5, powerW: 200, kwhPrice: 0.2, wastePct: 10, qty: 2, markupPct: 0 });
  assert.equal(c.material, 2.75);
  assert.equal(c.kwh, 1);
  assert.equal(c.energy, 0.2);
  assert.equal(c.total, 2.95);
  assert.equal(c.perPiece, 1.48);
});

test('grams from filament length', () => {
  assert.ok(Math.abs(gramsFromLength(330, 1.75, 1.24) - 984.2) < 1);
});

test('maintenance status by date and spool count', () => {
  const now = new Date('2026-12-01');
  assert.equal(maintenanceStatus({ interval: 'monthly' }, '2026-10-01', {}, now).state, 'due');
  assert.equal(maintenanceStatus({ interval: 'quarterly' }, '2026-11-20', {}, now).state, 'ok');
  assert.equal(maintenanceStatus({ interval: 'monthly' }, undefined, {}, now).state, 'due');
  const cut = { interval: 'spools', every: { spools: 4 } };
  assert.equal(maintenanceStatus(cut, { date: '2026-11-01', spools: 2 }, { spools: 5 }).spoolsLeft, 1);
  assert.equal(maintenanceStatus(cut, { date: '2026-11-01', spools: 2 }, { spools: 6 }).state, 'due');
});

test('sync code, id and end-to-end encryption', async () => {
  const code = newSyncCode();
  assert.ok(validCode(code));
  assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/);
  const id = await syncId(code);
  assert.match(id, /^[0-9a-f]{64}$/);
  assert.equal(id, await syncId(code.toLowerCase().replace(/-/g, ' ')));
  const box = await encryptJson(code, { hello: 'svet', n: 1 });
  assert.ok(!box.data.includes('svet'));
  assert.deepEqual(await decryptJson(code, box), { hello: 'svet', n: 1 });
  await assert.rejects(decryptJson(newSyncCode(), box));
});

test('drying table covers the main materials and links to known ids', () => {
  for (const id of Object.keys(DRYING)) assert.ok(MATERIALS.some((m) => m.id === id), id);
  for (const id of ['PLA', 'PETG', 'ABS', 'TPU', 'PA', 'PC']) assert.ok(dryingFor(id), id);
  assert.equal(dryingFor('PLA').ams2pro.t, 45);
  assert.equal(dryingFor('ABS').ams2pro.partial, true);
});
