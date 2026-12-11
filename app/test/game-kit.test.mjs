/* The Orlis game kit (kit/index.js and kit/3d.js, decision 0140): the one thing a game imports from the platform.
   Every name is the very same object as in the module it comes from, each name once, and the 2D entry never loads
   three.js. The list is read from the kit files, so a new line there is checked without touching this test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ENTRIES = ['../kit/index.js', '../kit/3d.js'].map(p => new URL(p, import.meta.url));
const read = (u) => readFileSync(fileURLToPath(u), 'utf8');
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

function parse(url){
  const code = noComments(read(url));
  const pairs = [...code.matchAll(/export\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)].flatMap(([, list, from]) =>
    list.split(',').map(s => s.trim()).filter(Boolean).map(s => {
      const m = s.match(/^(\w+)(?:\s+as\s+(\w+))?$/); assert.ok(m, 'cannot read: ' + s);
      return [m[2] || m[1], m[1], from];
    }));
  const stars = [...code.matchAll(/export\s*\*\s*from\s*'([^']+)'/g)].map(m => m[1]);
  return { pairs, stars };
}

for (const url of ENTRIES){
  const name = path.basename(fileURLToPath(url));
  const { pairs, stars } = parse(url);

  test(`kit/${name}: each name once, and nothing but plain re-exports`, async () => {
    const kit = await import(url.href);
    const fromStars = new Set();
    for (const s of stars) for (const k of Object.keys(await import(new URL(s, url).href))) fromStars.add(k);
    const own = pairs.map(p => p[0]);
    assert.equal(new Set(own).size, own.length, 'a name is listed twice');
    for (const n of own) assert.ok(!fromStars.has(n), `${n} is listed and also comes with ${stars.join(', ')}`);
    assert.equal(Object.keys(kit).length, own.length + fromStars.size, 'the kit exports a name that is not a plain re-export');
  });

  test(`kit/${name}: every name is the same object as the original module's export`, async () => {
    const kit = await import(url.href);
    for (const [n, orig, from] of pairs){
      const mod = await import(new URL(from, url).href);
      assert.ok(orig in mod, `${from} has no ${orig}`);
      assert.strictEqual(kit[n], mod[orig], `${n} is not ${from}'s ${orig}`);
    }
    for (const s of stars){
      const mod = await import(new URL(s, url).href);
      for (const k of Object.keys(mod)) assert.strictEqual(kit[k], mod[k], `${k} is not ${s}'s`);
    }
  });

  test(`kit/${name}: no raw colour codes, no network, fetch or eval`, () => {
    const src = read(url), code = noComments(src);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(src), 'a hex colour code');
    for (const bad of [/\bfetch\s*\(/, /\beval\s*\(/, /new\s+Function/, /XMLHttpRequest/, /WebSocket/, /https?:\/\//, /\bimport\s*\(/, /require\s*\(/])
      assert.ok(!bad.test(code), 'found ' + bad);
  });
}

/* Every file reached by static imports from a start file (relative paths and bare packages). */
function graph(startFile){
  const seen = new Set(), bare = new Set(), todo = [startFile];
  while (todo.length){
    const f = todo.pop();
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    const code = noComments(readFileSync(f, 'utf8'));
    for (const m of code.matchAll(/(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;])import\s*['"]([^'"]+)['"]/g)){
      const spec = m[1] || m[2];
      if (spec.startsWith('.')) todo.push(path.resolve(path.dirname(f), spec));
      else bare.add(spec);
    }
  }
  return { files: seen, bare };
}

test('kit/index.js (2D) never loads three.js or the 3D kit', () => {
  const { files, bare } = graph(fileURLToPath(ENTRIES[0]));
  assert.ok(![...bare].some(b => b === 'three' || b.startsWith('three/')), 'three.js is imported by the 2D kit');
  assert.ok(![...files].some(f => f.includes(`${path.sep}kit3d${path.sep}`)), 'the 3D kit is imported by the 2D kit');
});

test('the reference page names every part of the kit', () => {
  const doc = read(new URL('../../docs/game-kit.md', import.meta.url));
  for (const url of ENTRIES) assert.ok(doc.includes('kit/' + path.basename(fileURLToPath(url))), 'docs/game-kit.md mentions ' + url);
  for (const [n] of parse(ENTRIES[0]).pairs) assert.ok(doc.includes('`' + n + '`'), `docs/game-kit.md lists ${n}`);
});
