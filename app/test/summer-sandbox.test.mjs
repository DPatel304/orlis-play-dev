/* Summer Sandbox (a Sandbox game, games/types/sandbox.js, on the Summer beach, kit3d/summer3d.js) from its own folder: a test game in LABS with ten
   Summer things, each with its Blender model and a code stand-in; it runs with no WebGL, walked by the keys; Cubo lands on the hedge and the fence
   and is bounced by the beach ball; and the things that stand on the lane stand on the flat sand. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import game, { THINGS } from '../src/games/summer-sandbox/game.js';
import { newCubo, stepCubo, solidsOf } from '../src/games/types/sandbox.js';
import { LABS, GAMES, byId } from '../src/games/index.js';
import { SUMMER_THINGS, beachH, shoreZ } from '../src/kit3d/summer3d.js';

const SOLIDS = solidsOf(THINGS);

test('Summer Sandbox is a test game off Home with the Summer theme and its ten Blender things, with no clock and no score (0155)', () => {
  assert.equal(game.id, 'summer-sandbox'); assert.equal(game.theme, 'summer'); assert.equal(game.endless, true); assert.equal(game.passive, true);
  const h = game.create(1).hud(); assert.ok(h.hideClock && h.hideScore);
  assert.ok(!GAMES.includes(game) && !LABS.includes(game) && byId(game.id) === game, 'a viewer, off Home and All games since 2026-12-16, opened by its address'); assert.deepEqual(game.moods, ['calm']);
  assert.deepEqual(THINGS.map(t => t.slot).sort(), SUMMER_THINGS.map(t => t[0]).sort(), 'the ten Summer things, once each');
  for (const T of THINGS) assert.ok(existsSync(fileURLToPath(new URL(`../src/assets/models/${T.slot}.glb`, import.meta.url))), T.slot);
  for (const T of THINGS) assert.ok(T.code && T.code.colour, T.id + ' has a code stand-in in a palette colour');
});

test('everything on the lane or in front of it stands on flat dry sand, and the dolphin is out in the sea', () => {
  for (const T of THINGS) for (const [x, z] of T.at){
    if (T.id === 'dolphin') assert.ok(z < shoreZ(x) - 3, 'the dolphin is in the sea');
    else { assert.equal(beachH(x, z), 0, `${T.id} at ${x}, ${z} is on the flat sand`); assert.ok(Math.abs(x) <= 17.5, T.id + ' is in the level'); }
  }
});

test('it runs from its own folder with no WebGL, Cubo walked by the keys', () => {
  const g = game.create(1); g.input = { x: 1, z: 1, jump: false };
  for (let i = 0; i < 20 * 30; i++){ g.input.jump = i % 45 === 0; g.step(1 / 30, 1920, 1080); }
  assert.ok(g.cubos[0].x > 3, 'walked right');
  const fake = { fillStyle: '', createLinearGradient: () => ({ addColorStop(){} }), fillRect(){}, getTransform: () => ({ a: 1 }) };
  g.draw(fake, 1920, 1080);
});

test('Cubo lands on the hedge and the fence rail with one jump, and the beach ball bounces Cubo high', () => {
  const land = (x0, mx, top) => { const C = newCubo(x0, 0); let ok = false; for (let i = 0; i < 90; i++){ const o = stepCubo(C, 1 / 60, mx, 0, i === 6, SOLIDS); if (o.landed && Math.abs(C.y - top) < 1e-6) ok = true; } return ok; };
  assert.ok(land(-5.2, 1, 1.2), 'onto the hedge');
  assert.ok(land(1.2, 1, 1.02), 'onto the fence rail');
  let top = 0; const B = newCubo(7.1, 0);
  for (let i = 0; i < 180; i++){ stepCubo(B, 1 / 60, i < 40 ? 1 : 0, 0, i === 0, SOLIDS); top = Math.max(top, B.y); }
  assert.ok(B.bounced >= 1 && top > 2.2, 'the ball bounced Cubo high: ' + top.toFixed(2));
});

test('Cubo starts on open sand in both sandboxes, and walks off either way with the arrow keys alone (no jump)', async () => {
  const spring = (await import('../src/games/spring-sandbox/game.js')).default;
  for (const g of [game, spring]){
    const inst = g.create(1), C0 = inst.cubos[0];
    assert.ok(!inst.L.solids.some(s => C0.x > s.x0 - 0.3 && C0.x < s.x1 + 0.3 && C0.z > s.z0 - 0.3 && C0.z < s.z1 + 0.3), `${g.id}: Cubo starts clear of every solid thing`);
    for (const mx of [-1, 1]){
      const i2 = g.create(1); i2.input = { x: mx, z: 0, jump: false }; const x0 = i2.cubos[0].x;
      for (let i = 0; i < 30; i++) i2.step(1 / 30, 1920, 1080);
      assert.ok(Math.abs(i2.cubos[0].x - x0) > 0.5, `${g.id}: one second of ${mx < 0 ? 'left' : 'right'} moves Cubo`);
    }
  }
});
