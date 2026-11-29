// Vydanie novej verzie: npm run release -- <major|minor|patch|X.Y.Z>
// Presunie sekciu [Unreleased] v CHANGELOG.md pod novú verziu s dátumom a zvýši verziu v package.json a js/version.js.
import { readFileSync, writeFileSync } from 'node:fs';

const arg = process.argv[2] || 'patch';
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const [ma, mi, pa] = pkg.version.split('.').map(Number);
const next = /^\d+\.\d+\.\d+$/.test(arg) ? arg
  : arg === 'major' ? `${ma + 1}.0.0` : arg === 'minor' ? `${ma}.${mi + 1}.0` : arg === 'patch' ? `${ma}.${mi}.${pa + 1}` : null;
if (!next) { console.error('Použitie: npm run release -- <major|minor|patch|X.Y.Z>'); process.exit(1); }
const date = new Date().toISOString().slice(0, 10);

let log = readFileSync('CHANGELOG.md', 'utf8');
const m = log.match(/## \[Unreleased\]\n([\s\S]*?)(?=\n## \[)/);
if (!m || !m[1].trim()) { console.error('CHANGELOG.md: sekcia [Unreleased] je prázdna – najprv popíš zmeny.'); process.exit(1); }
log = log.replace(m[0], `## [Unreleased]\n\n## [${next}] - ${date}\n${m[1].replace(/^\n+/, '\n')}`);
const repo = 'https://github.com/bucala/3DPrintGenWizard';
log = log.replace(/\[Unreleased\]: .*\n/, `[Unreleased]: ${repo}/compare/v${next}...HEAD\n[${next}]: ${repo}/compare/v${pkg.version}...v${next}\n`);
writeFileSync('CHANGELOG.md', log);

pkg.version = next;
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
const v = readFileSync('js/version.js', 'utf8')
  .replace(/VERSION = '[^']+'/, `VERSION = '${next}'`)
  .replace(/RELEASE_DATE = '[^']+'/, `RELEASE_DATE = '${date}'`);
writeFileSync('js/version.js', v);
console.log(`Verzia ${next} (${date}) pripravená. Ďalej: git commit -am "Release v${next}" && git tag v${next} && git push --follow-tags`);
