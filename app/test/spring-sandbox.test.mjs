/* Spring Sandbox (a Sandbox game, games/types/sandbox.js) from its own folder: the round plays with one child and with four; Cubo runs, jumps,
   lands on the hedge and the fence, is stopped by their sides and bounced by the strawberry; first visits count once per thing; the ten things
   each have a Blender model and a code stand-in; and it is a test game in LABS, not on Home. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import game, { THINGS } from '../src/games/spring-sandbox/game.js';
import { newCubo, stepCubo, solidsOf, MOVE } from '../src/games/types/sandbox.js';
import { LABS, GAMES } from '../src/games/index.js';

const SOLIDS = solidsOf(THINGS);
const run = (C, secs, lean, jumpAt = []) => { const ev = []; for (let i = 0; i < secs * 60; i++){ const o = stepCubo(C, 1 / 60, lean, jumpAt.includes(i), SOLIDS); if (o.landed || o.bounced) ev.push({ i, ...o, x: C.x, y: C.y }); } return ev; };

test('Spring Sandbox is a test game in LABS with the Spring theme and ten things, with no clock and no score (0155)', () => {
  assert.equal(game.id, 'spring-sandbox'); assert.equal(game.theme, 'spring'); assert.equal(game.endless, true);
  const h = game.create(1).hud(); assert.ok(h.hideClock && h.hideScore, 'no clock, no score on screen');
  assert.ok(LABS.includes(game) && !GAMES.includes(game), 'in LABS, not on Home');
  assert.deepEqual(game.moves, ['lean', 'jump']); assert.equal(game.noHands, true);
  assert.equal(new Set(THINGS.map(t => t.id)).size, 10, 'ten Spring things');
  for (const T of THINGS) for (const slot of [T.slot, T.wing].filter(Boolean))
    assert.ok(existsSync(fileURLToPath(new URL(`../src/art/models/${slot}.glb`, import.meta.url))), slot + ' has its Blender model');
  for (const T of THINGS) assert.ok(T.code && T.code.colour, T.id + ' has a code stand-in in a palette colour');
});

test('the round plays from its own folder with one child and with four, with no WebGL', () => {
  for (const n of [1, 4]){
    const g = game.create(n); g.input = { lean: Array(n).fill(1), jump: Array(n).fill(false) };
    for (let i = 0; i < 20 * 30; i++){ g.input.jump.fill(i % 45 === 0); g.step(1 / 30, 1920, 1080); }
    assert.ok(g.t > 19.9, n + ' player(s): the round runs');
    assert.equal(g.shown().length, n, 'every child who moved has a Cubo');
    assert.ok(g.cubos.every(C => C.x > 5), 'every Cubo ran right: ' + g.cubos.map(C => C.x.toFixed(1)));
    assert.equal(g.tally().length, n); assert.equal(g.winner(), null);
    const fake = { fillStyle: '', createLinearGradient: () => ({ addColorStop(){} }), fillRect(){}, getTransform: () => ({ a: 1 }) };
    g.draw(fake, 1920, 1080);   /* (no WebGL: the flat stand-in, no throw) */
  }
});

test('Cubo jumps onto the fence, walks off it, is stopped by the strawberry\'s side and bounced high from its top', () => {
  const C = newCubo(0, -1);
  assert.deepEqual(run(C, 1, 1), [], 'no landings while running on the flat');
  assert.ok(C.x < 0.38 - MOVE.half + 1e-6, 'stopped by the fence: ' + C.x);
  const ev = run(C, 0.9, 1, [0]);
  assert.ok(ev.some(e => e.landed && Math.abs(e.y - 0.78) < 1e-6), 'landed on the fence rail');
  run(C, 3, 1);
  assert.equal(C.y, 0, 'walked off the fence end onto the grass');
  assert.ok(C.x <= 7.5 - MOVE.half + 1e-6, 'stopped by the strawberry\'s side: ' + C.x);
  let top = 0; const B = newCubo(0, 6.8);
  for (let i = 0; i < 180; i++){ const o = stepCubo(B, 1 / 60, i < 40 ? 1 : 0, i === 0, SOLIDS); top = Math.max(top, B.y); if (o.bounced) assert.ok(B.vy > MOVE.jump); }
  assert.ok(B.bounced >= 1 && top > 2.5, 'the strawberry bounced Cubo high: ' + top.toFixed(2));
});

test('the hedge is climbable with one jump, and a jump in the air does nothing (no double jump)', () => {
  const C = newCubo(0, -2.9);
  const ev = run(C, 1.2, -1, [5, 20]);
  assert.ok(ev.some(e => e.landed && Math.abs(e.y - 1.2) < 1e-6), 'landed on the hedge top');
  assert.equal(C.jumps, 1, 'one jump: the second press was in the air');
});

test('a first visit to each thing counts once, for each child', () => {
  const g = game.create(1); g.input = { lean: [1], jump: [false] };
  for (let i = 0; i < 90 * 30; i++){ g.input.jump[0] = i % 40 === 0; g.step(1 / 30, 1920, 1080); }
  const n = g.found[0].size;
  assert.ok(n >= 4 && n <= 10, 'visits: ' + n); assert.equal(g.value(), n); assert.match(g.summary(), /of 10 Spring things visited/);
  g.input.lean[0] = -1; for (let i = 0; i < 20 * 30; i++) g.step(1 / 30, 1920, 1080);
  assert.ok(g.found[0].size >= n);
  assert.ok(g.found[0].size <= 10);
});
