/* Puffy Bump: bumps, falls and bursts on the ice; the penguins; whose go it is; the longest go wins; playing well pays. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { crowd, GOES, LONGEST } from '../src/games/puffy-bump/game.js';
import { Ice, newBird, newKid, plan, radius, BACK, CLIMB, FULL, GROW } from '../src/games/puffy-bump/bump.js';

const DT = 1 / 30, W = 1920, H = 1080;
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/* n children standing in a row, seen only as a middle: no lean */
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => Object.assign(p, { present: i < n, centre: { x: (i + 0.5) / Math.max(1, n), y: 0.5 }, scale: 0.3, lm: null }));
}
const run = (g, secs) => { for (const end = g.t + secs - 1e-9; g.t < end;) g.step(DT, W, H); return g; };
const iceOf = (n, seed = 5, tell) => { const ice = new Ice(seeded(seed), tell); ice.kids = Array.from({ length: n }, (_, i) => newKid(i, (i - (n - 1) / 2) * 0.3)); return ice; };
const go = (ice, secs, moves) => { for (let t = 0; t < secs; t += DT) ice.step(DT, ice.kids.map((k, i) => moves[i]?.(ice, k) || {})); return ice; };
/* how long goes last when a mind that looks three times a second plays them, shortest first */
function goes(mind, N = 5){
  const secs = [], real = Math.random; Math.random = seeded(77);
  try { for (let n = 0; n < N; n++){
    players(1); const g = game.create(1); let f = 0, now = {}, was; g._move = () => now = f++ % 10 ? { ...now, jump: false } : mind(g.ice, g.me, Math.random);
    while (!g.over){ g.step(DT, W, H); if (was === 'on' && g.phase === 'out') secs.push(g.lasted); was = g.phase; }
  } } finally { Math.random = real; }
  return secs.sort((a, b) => a - b);
}
const middle = (list) => list[list.length >> 1];
/* straight to child's go on the ice, past the hop */
const onIce = (g) => { while (g.phase !== 'on') g.step(DT, W, H); return g; };

test('leaning on and on takes you over the end; you teeter and splash', () => {
  const told = [], ice = iceOf(1, 5, (what) => told.push(what)), k = ice.kids[0];
  while (!told.includes('splash') && ice.t < 9) go(ice, DT, [() => ({ lean: 1 })]);
  assert.deepEqual(told.filter(w => ['teeter', 'off', 'splash'].includes(w)), ['teeter', 'off', 'splash']);
  assert.ok(k.off);
});

test('a bump throws the lighter one further', () => {
  const ice = iceOf(2), [a, b] = ice.kids; a.big = 0.8; go(ice, 0.4, [() => ({ lean: 1 }), () => ({})]); while (!b.hit && ice.t < 4) go(ice, DT, [() => ({ lean: 1 })]);
  assert.ok(Math.abs(b.vs) > Math.abs(a.vs), `${a.vs} ${b.vs}`);
});

test('a bubble swells, trembles and bursts, so nobody sits in the middle for ever', () => {
  let burst = 0; const ice = iceOf(1, 5, (what) => { burst += what === 'burst'; }), small = radius(ice.kids[0]);
  go(ice, GROW, []); assert.ok(radius(ice.kids[0]) > small * 1.9); assert.equal(burst, 0);
  go(ice, FULL + 0.3, []); assert.equal(burst, 1); assert.ok(ice.kids[0].off); go(ice, BACK, []); assert.ok(!ice.kids[0].off, 'a burst bubble is not a fall: straight back');
});

test('a penguin climbs on; a slider warns, then shoots across and off; a jump clears it', () => {
  for (const jumps of [false, true]){
    const ice = iceOf(1), k = ice.kids[0], b = newBird(100, -1, ice.half, 'dive', 4); ice.kids.push(b);
    go(ice, CLIMB - 0.1, []); assert.ok(b.climb > 0 && ice.on.length === 1); go(ice, 0.5, []); assert.ok(Math.abs(b.vs) < 0.05, 'it wiggles first');
    let hit = false; while (!b.off && ice.t < 6){ go(ice, DT, [() => ({ jump: jumps && b.vs > 0 && k.s - b.s < 0.3 && b.s < k.s })]); hit ||= k.hit > 0; }
    assert.equal(hit, !jumps); if (jumps) assert.ok(b.off && !k.off);
  }
});

test('playing well lasts longer than standing still, which beats waving about; the crowd grows', () => {
  const [good, still, wild] = [plan, () => ({}), (ice, k, rand) => ({ lean: Math.sign(rand() - 0.5), jump: rand() < 0.1 })].map(m => middle(goes(m)));
  assert.ok(good > still * 1.4 && still > wild, [good, still, wild].join()); assert.ok(good > 15 && good < 35);
  assert.ok(crowd(30).walk > crowd(1).walk && !crowd(1).dive && crowd(30).papa && !crowd(1).papa);
});

test('everybody gets the same number of goes, in the order they stand; the longest go is the score', () => {
  players(3); pose.players[0].centre.x = 0.9; const g = game.create(3), ups = []; g.step(DT, W, H); assert.deepEqual(g.seats, [1, 2, 0]);
  for (let n = 0; n < 3 * GOES; n++){ onIce(g); ups.push(g.up); g.lasted = [5, 9, 7, 8, 4, 7][n]; g._tell('off', g.me); while (g.phase === 'out' && !g.over) g.step(DT, W, H); }
  assert.deepEqual(ups, [1, 2, 0, 1, 2, 0]); assert.equal(g.over, true); assert.deepEqual(g.score.slice(0, 3), [7, 8, 9]); assert.equal(g.winner(), 2); assert.equal(g.value(), 9); assert.equal(g.tally().length, 3);
  g.best[1] = 9.4; assert.equal(g.winner(), -1); const score = [...g.score]; g.holdStep(DT, W, H); assert.deepEqual(g.score, score);
});

test('a child who walked away does not hold up the others; nobody stays on for ever; alone there is no winner', () => {
  players(2); const g = game.create(2); g.step(DT, W, H); pose.players[0].present = false; run(g, 7); assert.equal(g.phase, 'on');
  g.lasted = LONGEST; g.step(DT, W, H); assert.equal(g.phase, 'out'); assert.equal(g.score[0], LONGEST);
  players(1); const one = game.create(1); one.step(DT, W, H); assert.equal(one.winner(), null);
});

test('a jump made a hair off the ice, after a little bump, happens on landing', () => {
  const ice = iceOf(1), k = ice.kids[0]; k.h = 0.02; ice.step(DT, [{ jump: true }]); assert.ok(k.h < 0.05); go(ice, 0.2, []); assert.ok(k.h > 0.1);
});

test('somebody too close to the one whose go it is freezes the ice until they step apart; the others may sit together; a small lean is full power', () => {
  players(3); const g = onIce(game.create(3)), [a, b, c] = pose.players; assert.equal(g.close, null);
  a.centre.x = 0.2; b.centre.x = 0.7; c.centre.x = 0.74; run(g, 0.5); assert.equal(g.close, null);
  a.centre.x = 0.66; run(g, 0.5); assert.deepEqual(g.close, [0, 1]);
  const t = g.ice.t; run(g, 1); assert.equal(g.ice.t, t); a.centre.x = 0.2; run(g, 0.5); assert.equal(g.close, null); assert.ok(g.ice.t > t);
  players(1); const one = onIce(game.create(1)); one.leans.step = () => [{ lean: 0.46 }]; run(one, 0.1); assert.equal(one.kid(0).lean, 1);
});

test('the lesson shows the lean, then the jump; help stops once they have moved; the mouse can play', () => {
  players(1); const g = game.create(1); g.startStep(DT, W, H);
  assert.deepEqual(g.howTo().steps.map(s => s.move), ['lean', 'jump']); assert.equal(g.teach(1), true); assert.equal(g.needs(0), 'lean');
  pose.mouse.active = true; pose.mouse.x = 0.9; run(g, 0.5); assert.ok(g.kid(0).lean > 0.5); assert.equal(g.needs(0), null);
  pose.mouse.clicks++; run(g, 0.1); assert.ok(g.kid(0).h > 0); pose.mouse.active = false;
});
