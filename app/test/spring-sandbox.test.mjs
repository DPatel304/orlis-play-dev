/* Spring Sandbox (a Sandbox viewer, games/types/sandbox.js) from its own folder: a keyboard-only look at the ten Spring things in 3D, never a game
   (the owner, 2026-12-13). No camera (passive), no clock, no score; Cubo walks across and in depth, jumps onto the hedge and the fence, is stopped by
   their sides, and the strawberry bounces it; every thing has its Blender model and a code stand-in; it is in LABS, not on Home. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import game, { THINGS } from '../src/games/spring-sandbox/game.js';
import { newCubo, stepCubo, solidsOf, MOVE, BOUNDS } from '../src/games/types/sandbox.js';
import { LABS, GAMES, byId } from '../src/games/index.js';

const SOLIDS = solidsOf(THINGS);
const run = (C, secs, mx, mz = 0, jumpAt = []) => { const ev = []; for (let i = 0; i < secs * 60; i++){ const o = stepCubo(C, 1 / 60, mx, mz, jumpAt.includes(i), SOLIDS); if (o.landed || o.bounced) ev.push({ i, ...o, x: C.x, y: C.y }); } return ev; };

test('Spring Sandbox is a keyboard-only viewer off Home: no camera, no clock, no score, ten Spring things', () => {
  assert.equal(game.id, 'spring-sandbox'); assert.equal(game.theme, 'spring');
  assert.equal(game.passive, true, 'the camera is never turned on'); assert.equal(game.endless, true); assert.deepEqual(game.moves, []); assert.ok(!game.noHands);
  const g = game.create(1), h = g.hud(); assert.ok(h.hideClock && h.hideScore); assert.deepEqual(g.tally(), []); assert.match(g.howTo().text, /Arrow keys/);
  assert.ok(!GAMES.includes(game) && !LABS.includes(game) && byId(game.id) === game, 'a viewer, off Home and All games since 2026-12-16, opened by its address'); assert.deepEqual(game.moods, ['calm']);
  assert.equal(new Set(THINGS.map(t => t.id)).size, 10, 'ten Spring things');
  for (const T of THINGS) for (const slot of [T.slot, T.wing].filter(Boolean))
    assert.ok(existsSync(fileURLToPath(new URL(`../src/art/models/${slot}.glb`, import.meta.url))), slot + ' has its Blender model');
  for (const T of THINGS) assert.ok(T.code && T.code.colour, T.id + ' has a code stand-in in a palette colour');
});

test('it runs with no WebGL, moved by its input: across, in depth, within the level', () => {
  const g = game.create(1); g.input = { x: 1, z: 1, jump: false };
  for (let i = 0; i < 20 * 30; i++){ g.input.jump = i % 45 === 0; g.step(1 / 30, 1920, 1080); }
  const C = g.cubos[0];
  assert.ok(C.x > 5 && C.x <= BOUNDS.x[1], 'walked right: ' + C.x.toFixed(1));
  assert.equal(C.z, BOUNDS.z[1], 'walked toward the camera, to the edge');
  const fake = { fillStyle: '', createLinearGradient: () => ({ addColorStop(){} }), fillRect(){}, getTransform: () => ({ a: 1 }) };
  g.draw(fake, 1920, 1080);   /* (no WebGL: the flat stand-in, no throw) */
});

test('Cubo jumps onto the fence, walks off it, is stopped by the strawberry\'s side and bounced high from its top', () => {
  const C = newCubo(-1, 0);
  assert.deepEqual(run(C, 1, 1), [], 'no landings walking on the flat');
  assert.ok(C.x < 0.38 - MOVE.half + 1e-6, 'stopped by the fence: ' + C.x);
  assert.ok(run(C, 0.9, 1, 0, [0]).some(e => e.landed && Math.abs(e.y - 0.78) < 1e-6), 'landed on the fence rail');
  run(C, 3, 1);
  assert.equal(C.y, 0, 'walked off the fence end onto the grass');
  assert.ok(C.x <= 7.5 - MOVE.half + 1e-6, 'stopped by the strawberry\'s side: ' + C.x);
  let top = 0; const B = newCubo(6.8, 0);
  for (let i = 0; i < 180; i++){ stepCubo(B, 1 / 60, i < 40 ? 1 : 0, 0, i === 0, SOLIDS); top = Math.max(top, B.y); }
  assert.ok(B.bounced >= 1 && top > 2.5, 'the strawberry bounced Cubo high: ' + top.toFixed(2));
});

test('things are solid only where they stand: Cubo walks round the fence in front of it', () => {
  const C = newCubo(-1, 1.2);
  run(C, 2, 1);
  assert.ok(C.x > 4, 'in front of the fence nothing stops it: ' + C.x.toFixed(1));
  const D = newCubo(2, 2); run(D, 1.5, 0, -1);
  assert.ok(D.z > 0.15 && D.z < 0.6, 'walking back into the fence, stopped at its front: ' + D.z.toFixed(2));
});

test('the hedge is climbable with one jump, and a jump in the air does nothing (no double jump)', () => {
  const C = newCubo(-2.9, 0);
  assert.ok(run(C, 1.2, -1, 0, [5, 20]).some(e => e.landed && Math.abs(e.y - 1.2) < 1e-6), 'landed on the hedge top');
  assert.equal(C.jumps, 1, 'one jump: the second press was in the air');
});
