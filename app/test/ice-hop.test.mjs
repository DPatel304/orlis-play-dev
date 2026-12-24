/* Ice Hop: the plan always moves everyone and meets the pacing rules; a child's own step, against their own spot, picks the ice, side by side or alone; a drift or a turned body is no step;
   the wrong ice is a splash that costs nothing; swapped and golden turns; a child out of sight keeps their place; the results are one team's; every moment draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose } from '../src/tracking/pose.js';
import game from '../src/games/ice-hop/game.js';
import { ROUND, JUDGES, GOLDEN, PICTURES, planRound, swapped, timeline } from '../src/games/ice-hop/round.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';
import { BLURB, ICONS } from '../src/ui/menu.js';

const DT = 1 / 30, W = 1920, H = 1080, WIDE = 0.06;
/* a child whose hips are at x; wide: how wide their shoulders look */
const body = (x, wide = WIDE) => {
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 }));
  [[11, -0.5, 0.35], [12, 0.5, 0.35], [23, -0.3, 0.6], [24, 0.3, 0.6], [27, -0.3, 0.9], [28, 0.3, 0.9]].forEach(([i, k, y]) => { lm[i] = { x: x + k * wide, y, v: 1 }; });
  return lm;
};
const stand = (xs, wide) => { pose.mouse.active = false; pose.players.forEach((p, i) => { p.present = xs[i] != null; p.scale = 0.3; p.lm = p.present ? body(xs[i], wide) : null; p.centre = { x: xs[i] ?? 0.5, y: 0.5 }; }); };
const HOMES = [0.2, 0.4, 0.6, 0.8];
const at = (sides) => sides.map((s, i) => s == null ? null : HOMES[i] + s * WIDE * 1.2);
function started(n){ const g = game.create(n); stand(at(Array(n).fill(0))); g.startStep(DT, W, H); return g; }
const until = (g, t) => { while (g.t < t) g.step(DT, W, H); };
const canvas = () => { const f = () => p, p = new Proxy(f, { get: (t, k) => k === 'width' || k === 'height' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('a test game, read from the whole body, with a blurb and an icon', () => {
  assert.ok(LABS.some(g => g.id === 'ice-hop') && !GAMES.some(g => g.id === 'ice-hop'));
  assert.equal(game.noHands, true);
  assert.ok(BLURB['ice-hop'] && ICONS['ice-hop']);
  for (const f of ['game.js', 'round.js', 'art.js']) assert.ok(!/#[0-9a-f]{3,8}\b/i.test(readFileSync(new URL(`../src/games/ice-hop/${f}`, import.meta.url), 'utf8')), `${f}: palette names only`);
});

test('every round: three different pictures, the called one over the right ice, never the ice that was safe last time', () => {
  for (let n = 0; n < 200; n++) planRound().forEach((turn, k, plan) => {
    assert.equal(new Set(turn.pics).size, 3);
    const f = turn.pics.indexOf(turn.id) - 1;
    assert.equal(turn.swap ? turn.swap.find(v => v !== f) : f, turn.at);
    if (k) assert.notEqual(turn.at, plan[k - 1].at);
    assert.equal(swapped(turn, turn.call), 0);
    if (turn.swap) assert.equal(swapped(turn, turn.judge - 1.2), 1, 'the trade is over with time left to move');
  });
  assert.ok(PICTURES.length >= 10);
});

test('the round meets the pacing rules', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r));
});

test('everyone steps the same way from their own spot: each on the called ice gets a star, the others a splash and nothing worse', () => {
  const g = started(4), { at: safe, judge } = g.turn;
  until(g, 2); stand(at([safe, safe, 0, -safe])); until(g, judge + 0.4);
  assert.deepEqual(g.score, [1, 1, 0, 0]);
  assert.deepEqual(g.kids.map(k => k.wet > 0.5), [false, false, true, true]);
  until(g, g.plan[1].call);
  assert.ok(g.kids.every(k => k.wet === 0), 'the ice is back, and so are they');
});

test('a golden card is worth two', () => {
  const g = started(1); g.t = GOLDEN[0] - 1; g.k = JUDGES.indexOf(GOLDEN[0]);
  g.kids[0].floe = g.turn.at; stand([HOMES[0] + g.turn.at * WIDE]); until(g, GOLDEN[0] + DT);
  assert.equal(g.score[0], 2);
});

test('a slow drift about the room, a sway and a turned body are not steps', () => {
  const g = started(1);
  for (let k = 0; k < 600; k++){ stand([0.2 + k * WIDE / 400]); g.step(DT, W, H); }
  assert.equal(g.kids[0].floe, 0, 'their spot goes with them');
  const h = started(1);
  for (let k = 0; k < 60; k++){ stand([0.2 + Math.sin(k / 5) * WIDE * 0.5]); h.step(DT, W, H); assert.equal(h.kids[0].floe, 0); }
  for (let k = 0; k < 15; k++){ stand([0.2 + WIDE * 0.5], WIDE * 0.4); h.step(DT, W, H); assert.equal(h.kids[0].floe, 0); }
});

test('a child out of sight keeps their place and their spot, and scores nothing meanwhile', () => {
  const g = started(1), { at: safe, judge } = g.turn;
  stand(at([safe])); until(g, 1); stand([]); until(g, judge + 0.1);
  assert.equal(g.kids[0].floe, safe); assert.equal(g.score[0], 0);
  stand(at([0])); g.step(DT, W, H);
  assert.equal(g.kids[0].floe, 0, 'back on their own spot is back in the middle');
});

test('the results are one team\'s, and every moment draws', () => {
  const g = started(3), c = canvas();
  g.draw(c, W, H);
  for (let n = 0; g.t < ROUND; n++){ stand(at([g.turn.at, 0, -1])); g.step(DT, W, H); if (n % 7 === 0) g.draw(c, W, H); }
  assert.ok(g.over);
  assert.equal(g.score[0], JUDGES.length + GOLDEN.length, 'a child who is always there gets every star');
  assert.equal(g.winner(), null);
  assert.equal(g.teamTotal(), g.tally().reduce((a, r) => a + r.value, 0));
  g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H);
});
