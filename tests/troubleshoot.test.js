import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEMS, TS_CATEGORIES, WHERE, VIDEO_TIPS } from '../js/troubleshoot.js';
import { GLOSSARY } from '../js/glossary.js';

const CAL_STEPS = ['temp', 'flow', 'pa', 'mvs', 'retraction'];

test('every problem is complete and bilingual', () => {
  const ids = new Set();
  for (const p of PROBLEMS) {
    assert.ok(!ids.has(p.id), p.id);
    ids.add(p.id);
    assert.ok(TS_CATEGORIES[p.cat], p.id);
    assert.ok(p.title.sk && p.title.en && p.symptom.sk && p.symptom.en, p.id);
    assert.ok(p.causes.sk.length && p.causes.sk.length === p.causes.en.length, p.id);
    assert.ok(p.fixes.length >= 2, p.id);
    for (const f of p.fixes) {
      assert.ok(WHERE[f.where], `${p.id} where`);
      const L = (x) => (typeof x === 'string' ? x : x.sk && x.en);
      assert.ok(L(f.path) && L(f.param) && L(f.change), `${p.id} fix`);
    }
    if (p.cal) assert.ok(CAL_STEPS.includes(p.cal), p.id);
    if (p.glossary) assert.ok(GLOSSARY.some((g) => g.sk === p.glossary), `${p.id} glossary ${p.glossary}`);
    for (const k of ['bad', 'good']) {
      assert.match(p.art[k], /^<svg viewBox="0 0 120 90"[^>]*>.*<\/svg>$/s, p.id);
      assert.doesNotMatch(p.art[k], /NaN|undefined/, p.id);
    }
  }
  assert.ok(PROBLEMS.length >= 15);
});

test('video tips point to existing problems', () => {
  for (const v of VIDEO_TIPS) {
    assert.match(v.url, /^https:\/\/(youtu\.be|youtube\.com)\//);
    if (v.problem) assert.ok(PROBLEMS.some((p) => p.id === v.problem));
  }
});
