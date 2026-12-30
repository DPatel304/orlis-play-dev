/* Two trees, a round one and its low, wide sister (0205), each one asset for every season (the owner, 2026-12-12: "combine the trees so it's the
   same asset"): the green ones have no pictures of their own; they are the autumn ones recoloured in code (toolbox/art-slots.js DERIVED). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { DERIVED, springPixel } from '../src/toolbox/art-slots.js';

const dir = new URL('../src/assets/pictures/', import.meta.url);

test('the green trees are the autumn trees recoloured, not pictures of their own, and each has its 3D model', () => {
  for (const kind of ['', '-wide']){
    assert.equal(DERIVED['tree-green' + kind].from, 'autumn-tree' + kind);
    assert.ok(existsSync(new URL(`autumn-tree${kind}.webp`, dir)), 'the one picture of tree ' + kind);
    assert.ok(!existsSync(new URL(`tree-green${kind}.webp`, dir)), 'no separate green tree file');
    assert.ok(existsSync(new URL(`../models/spring-tree${kind}.glb`, dir)), 'its 3D twin');
  }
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
