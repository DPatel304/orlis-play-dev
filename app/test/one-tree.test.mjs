/* Two trees, a round one and its low, wide sister (0205), each one asset for every season (the owner, 2026-12-12: "combine the trees so it's the
   same asset"): the green ones have no pictures of their own; they are the autumn ones recoloured in code (toolbox/art-slots.js DERIVED). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { DERIVED, springPixel, gumdropPixel, slotsNamed } from '../src/toolbox/art-slots.js';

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

test('the gumdrop aliens are one picture: green, and three colours made from it', () => {
  assert.deepEqual(readdirSync(dir).filter(f => /^gumdrop-(green|pink|purple|yellow)/.test(f)), ['gumdrop-green.webp']);
  for (const k of ['pink', 'purple', 'yellow']) assert.equal(DERIVED['gumdrop-' + k].from, 'gumdrop-green');
  const pink = [[-0.71, 0.85, 0.79, 17, 109], [0.07, 0.23, 0.95, -62, -7], [0.18, 0.42, 0.3, 25, -7]];
  const [r, g, b] = gumdropPixel(pink, [67, 197, 132]); assert.ok(r > 220 && g < 130 && b > 130, `the body turns pink: ${r},${g},${b}`);
  for (const ink of [[43, 37, 80], [255, 216, 77], [255, 255, 255]]) assert.deepEqual(gumdropPixel(pink, [...ink]), ink, 'ink, feelers and eyes stay');
});

test('a downloaded game that names only a recolour is handed the picture it is made from', () => {
  assert.deepEqual(slotsNamed("pic('gumdrop-pink')", { 'gumdrop-green': 1, crab: 1 }), ['gumdrop-green']);
});
