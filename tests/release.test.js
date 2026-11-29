import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION, RELEASE_DATE } from '../js/version.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const log = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');

test('version is consistent across package.json, js/version.js and CHANGELOG.md', () => {
  assert.equal(VERSION, pkg.version);
  assert.match(log, new RegExp(`## \\[${VERSION.replace(/\./g, '\\.')}\\] - ${RELEASE_DATE}`));
  assert.match(log, /## \[Unreleased\]/);
  assert.match(log, new RegExp(`^\\[${VERSION.replace(/\./g, '\\.')}\\]: `, 'm'));
});
