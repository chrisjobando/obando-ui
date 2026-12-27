import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';

const archive = process.argv[2];
assert(archive, 'Usage: node scripts/check-pack.mjs <archive.tgz>');

function read(path) {
  const data = execFileSync('tar', ['-xOzf', archive, `package/${path}`]);
  assert(data.length, `Empty file: ${path}`);
  return data;
}

const manifest = JSON.parse(read('package.json').toString());
assert.equal(manifest.name, '@chrisjobando/obando-ui');
assert.equal(manifest.version, JSON.parse(readFileSync('package.json', 'utf8')).version);
assert.equal(manifest.type, 'module');
assert.equal(manifest.license, 'MIT');
assert(read('LICENSE').equals(readFileSync('LICENSE')), 'Packed LICENSE differs from the repository');
assert.deepEqual(manifest.exports, {
  './brand/glasses.svg': './brand/glasses.svg',
  './brand/glasses-light.svg': './brand/glasses-light.svg',
  './brand/glasses-dark.svg': './brand/glasses-dark.svg',
  './honeycomb.svg': './dist/honeycomb.svg',
  './style.css': './dist/style.css',
  './refined.css': './dist/refined.css',
  './refined': { types: './dist/refined.d.ts', default: './dist/refined.js' },
  './parallax': { types: './dist/parallax.d.ts', default: './dist/parallax.js' },
  './svelte': { types: './dist/index.d.ts', svelte: './dist/index.js', default: './dist/index.js' },
  './preview': { types: './dist/preview/index.d.ts', svelte: './dist/preview/index.js', default: './dist/preview/index.js' },
  './package.json': './package.json'
});

for (const file of ['brand/glasses.svg', 'brand/glasses-light.svg', 'brand/glasses-dark.svg', 'dist/honeycomb.svg',
  'dist/refined.css', 'dist/refined.js', 'dist/refined.d.ts', 'dist/interactions.js', 'dist/interactions.d.ts',
  'dist/momentum.js', 'dist/momentum.d.ts', 'dist/reorder.js', 'dist/reorder.d.ts',
  'dist/navigation.js', 'dist/navigation.d.ts', 'dist/action-menu.js', 'dist/action-menu.d.ts',
  'dist/badge.js', 'dist/badge.d.ts', 'dist/lift.js', 'dist/lift.d.ts', 'dist/table.js', 'dist/table.d.ts',
  'dist/internal/Disclosure.svelte', 'dist/internal/Disclosure.svelte.d.ts',
  'dist/internal/choice-drag.js', 'dist/internal/choice-drag.d.ts',
  'dist/internal/gesture.js', 'dist/internal/gesture.d.ts',
  'dist/internal/motion.js', 'dist/internal/motion.d.ts', 'dist/internal/transition.js', 'dist/internal/transition.d.ts',
  'dist/preview/index.js', 'dist/preview/index.d.ts', 'dist/preview/viewport.js', 'dist/preview/viewport.d.ts',
  'dist/preview/PreviewShell.svelte', 'dist/preview/PreviewShell.svelte.d.ts', 'dist/preview/preview.css']) {
  assert(read(file).equals(readFileSync(file)), `Packed ${file} differs from the build`);
}

const components = readdirSync('src/lib').filter(file => file.endsWith('.svelte'));
assert(components.length, 'Expected Svelte components in src/lib');
const expected = { parallax: ['parallax', './parallax.js'], lift: ['lift', './lift.js'] };
for (const file of components) {
  read(`dist/${file}`);
  read(`dist/${file}.d.ts`);
  expected[posix.basename(file, '.svelte')] = ['default', `./${file}`];
}
for (const file of ['dist/index.js', 'dist/index.d.ts']) {
  const source = ts.createSourceFile(file, read(file).toString(), ts.ScriptTarget.Latest);
  const exports = {};
  for (const statement of source.statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly || !statement.exportClause ||
        !ts.isNamedExports(statement.exportClause) || !statement.moduleSpecifier) continue;
    for (const { name, propertyName, isTypeOnly } of statement.exportClause.elements) {
      if (isTypeOnly) continue;
      exports[name.text] = [propertyName?.text ?? name.text, statement.moduleSpecifier.text];
    }
  }
  assert.deepEqual(exports, expected, `Unexpected re-exports in ${file}`);
}
for (const file of ['dist/parallax.js', 'dist/parallax.d.ts']) {
  assert.match(read(file).toString(), /export (?:declare )?function parallax\(/);
}

const notices = read('FONT-LICENSES.txt').toString();
const css = read('dist/style.css').toString();
const assets = new Set();
for (const [, url] of css.matchAll(/url\(\s*['"]?([^'")]+?)['"]?\s*\)/gi)) {
  if (url.startsWith('data:') || url.startsWith('#')) continue;
  assert(!url.startsWith('/'), `Expected a relative CSS URL: ${url}`);
  const path = posix.join('dist', url.split(/[?#]/)[0]);
  const data = read(path);
  if (path.endsWith('.woff2')) {
    assert.equal(data.toString('ascii', 0, 4), 'wOF2', `Invalid WOFF2 header: ${path}`);
  }
  assets.add(path);
}
for (const [font, name] of [['outfit', 'Outfit'], ['ibm-plex-sans', 'IBM Plex Sans']]) {
  assert(assets.has(`dist/${font}.woff2`), `Missing CSS reference to ${font}.woff2`);
  assert(notices.includes(name), `Missing font notice for ${name}`);
}

console.log(`Verified ${archive}: ${components.length} components and declarations, public entries, CSS, fonts and notices.`);
