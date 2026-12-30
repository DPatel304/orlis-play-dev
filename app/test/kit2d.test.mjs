/* The 2D kit (src/kit2d/index.js, decision 0074): every name it exports is the very same object as in the module it comes from, and the file
   itself holds no raw colour codes, no network and no eval. The list of what comes from where is read from the kit file, so a new line there
   is checked without touching this test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const kitUrl = new URL('../src/kit2d/index.js', import.meta.url);
const src = readFileSync(fileURLToPath(kitUrl), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '');                 /* the comments out */
const kit = await import(kitUrl.href);

/* [kit name, original name, module path] from every `export { a, b as c } from 'path'` */
const lines = [...code.matchAll(/export\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)];
const pairs = lines.flatMap(([, list, path]) => list.split(',').map(s => s.trim()).filter(Boolean).map(s => {
  const m = s.match(/^(\w+)(?:\s+as\s+(\w+))?$/); assert.ok(m, 'cannot read: ' + s);
  return [m[2] || m[1], m[1], path];
}));

test('the kit exports something from every group, each name once, and only plain re-exports', () => {
  assert.ok(pairs.length > 80, 'only ' + pairs.length + ' names');
  assert.equal(new Set(pairs.map(p => p[0])).size, pairs.length, 'a name is exported twice');
  assert.equal(Object.keys(kit).length, pairs.length, 'the kit exports a name that is not a plain re-export');
});

test('every kit name is the same object as the original module\'s export', async () => {
  for (const [name, orig, path] of pairs){
    const mod = await import(new URL(path, kitUrl).href);
    assert.ok(orig in mod, `${path} has no ${orig}`);
    assert.ok(name in kit, `the kit lacks ${name}`);
    assert.strictEqual(kit[name], mod[orig], `${name} is not ${path}'s ${orig}`);
  }
});

test('the kit file has no raw colour codes, and no network, fetch or eval', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(src), 'a hex colour code');
  assert.ok(!/\b(?:rgba?|hsla?)\s*\(/.test(src), 'an rgb/hsl colour');
  for (const bad of [/\bfetch\s*\(/, /\beval\s*\(/, /new\s+Function/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /https?:\/\//, /\bimport\s*\(/, /require\s*\(/])
    assert.ok(!bad.test(code), 'found ' + bad);
});

test('the kit reaches only files in app/src/games and app/src/toolbox', () => {
  for (const [, , path] of pairs) assert.match(path, /^\.\.\/(games|toolbox)\//, path);
});
