import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleApi } from '../src/api.js';

const kv = () => {
  const m = new Map();
  return { get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); }, m };
};
const id = 'a'.repeat(64);
const req = (method, path, body) => new Request('https://x.test' + path, { method, body: body ? JSON.stringify(body) : undefined, headers: { 'Content-Type': 'application/json' } });

test('sync API stores and returns encrypted boxes', async () => {
  const env = { SYNC: kv() };
  assert.equal((await handleApi(req('GET', `/api/sync/${id}`), env)).status, 404);
  const box = { v: 1, iv: 'aaaa', data: 'bbbb' };
  const put = await handleApi(req('PUT', `/api/sync/${id}`, { box, updated: '2026-11-29T10:00:00Z', device: 'Android' }), env);
  assert.equal(put.status, 200);
  const got = await (await handleApi(req('GET', `/api/sync/${id}`), env)).json();
  assert.deepEqual(got.box, box);
  assert.equal(got.device, 'Android');
  assert.equal((await handleApi(req('DELETE', `/api/sync/${id}`), env)).status, 200);
  assert.equal((await handleApi(req('GET', `/api/sync/${id}`), env)).status, 404);
});

test('sync API rejects bad ids and payloads', async () => {
  const env = { SYNC: kv() };
  assert.equal((await handleApi(req('GET', '/api/sync/123'), env)).status, 404);
  assert.equal((await handleApi(req('PUT', `/api/sync/${id}`, { box: { v: 2 } }), env)).status, 400);
  assert.equal((await handleApi(req('PUT', `/api/sync/${id}`, { box: { v: 1, iv: 'a', data: 'x'.repeat(1100000) }, updated: 'x' }), env)).status, 413);
  assert.equal((await handleApi(req('GET', `/api/sync/${id}`), {})).status, 503);
  assert.equal((await (await handleApi(req('GET', '/api/health'), env)).json()).ok, true);
});
