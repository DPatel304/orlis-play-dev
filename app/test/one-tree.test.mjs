/* One tree for every season (the owner, 2026-12-12: "combine the trees so it's the same asset"): Spring's tree-green has no picture of its
   own; it is autumn-tree.webp recoloured in code (ui/art-slots.js DERIVED). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { DERIVED, springPixel } from '../src/ui/art-slots.js';

const dir = new URL('../src/art/pilot/', import.meta.url);

test('tree-green is the autumn tree recoloured, not a picture of its own', () => {
  assert.equal(DERIVED['tree-green'].from, 'autumn-tree');
  assert.ok(existsSync(new URL('autumn-tree.webp', dir)), 'the one tree picture');
  assert.ok(!existsSync(new URL('tree-green.webp', dir)), 'no separate green tree file');
  assert.ok(readdirSync(dir).filter(f => /^tree-green~\d+\.webp$/.test(f)).length >= 1, 'the old green trees stay as Art picker choices');
});

test('the recolour turns the bright autumn leaves green and leaves the trunk as painted', () => {
  for (const [r, g, b] of [[245, 150, 30], [250, 200, 60], [230, 90, 30]]){
    const [R, G, B] = springPixel(r, g, b);
    assert.ok(G > R && G > B, `leaf ${r},${g},${b} -> ${R},${G},${B} is green`);
  }
  assert.deepEqual(springPixel(90, 50, 30), [90, 50, 30], 'the dark brown trunk is untouched');
  assert.deepEqual(springPixel(120, 80, 60), [120, 80, 60], 'a dull branch is untouched');
  /* the soft, half see-through edge of the leaves turns too (no orange rim) */
  const [R, G] = springPixel(220, 150, 80, 120); assert.ok(G > R, 'a pale edge pixel turns green');
});
