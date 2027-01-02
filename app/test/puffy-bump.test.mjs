/* Puffy Bump: the plan meets the pacing rules; bumps, falls, points and the way back; sitting in the middle does not pay; a child alone has rivals; the round ends with everybody in the air. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, ROUND, FINALE, PLAN, CELEBRATE_AT } from '../src/games/puffy-bump/game.js';
import { Ice, newKid, plan, radius, BACK, FULL, GROW } from '../src/games/puffy-bump/bump.js';
import { checkTimeline } from '../src/games/pacing.js';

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
/* who knocks whom off over some rounds: minds think three times a second */
function rounds(minds, N = 30){
  const points = minds.map(() => 0);
  for (let n = 0; n < N; n++){
    const rand = seeded(n * 77 + 5), ice = iceOf(minds.length, n + 3, (what, a, b) => { if (what === 'off' && b) points[b.i]++; }), now = minds.map(() => ({}));
    for (let f = 0; f < 88 * 30; f++){ if (f % 10 === 0) ice.kids.forEach((k, i) => { now[i] = minds[i](ice, k, rand); }); ice.step(DT, now.map(m => f % 10 ? { ...m, jump: false } : m)); }
  }
  return points.map(p => p / N);
}

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('leaning on and on takes you over the end; you teeter, splash, wait 5 s and drop back in small', () => {
  let out = 0; const told = [], ice = iceOf(1, 5, (what) => told.push(what)), k = ice.kids[0];
  while (!told.includes('splash') && ice.t < 9) go(ice, DT, [() => ({ lean: 1 })]);
  assert.deepEqual(told.filter(w => ['teeter', 'off', 'splash'].includes(w)), ['teeter', 'off', 'splash']);
  while (k.off && ice.t < 20){ out = k.off; go(ice, DT, []); } assert.ok(Math.abs(out - 5) < 0.1, `out for ${out}`); assert.ok(!k.off && k.big < 0.05);
});

test('a bump throws the lighter one further, and who bumped last gets the fall', () => {
  const falls = [], ice = iceOf(2, 5, (what, a, b) => { if (what === 'off') falls.push([a.i, b && b.i]); });
  ice.kids[0].big = 0.8; go(ice, 2.5, [() => ({ lean: 1 }), () => ({})]);
  assert.deepEqual(falls[0], [1, 0]);
});

test('a bubble swells, trembles and bursts, so nobody sits in the middle for ever', () => {
  let burst = 0; const ice = iceOf(1, 5, (what) => { burst += what === 'burst'; }), small = radius(ice.kids[0]);
  go(ice, GROW, []); assert.ok(radius(ice.kids[0]) > small * 1.9); assert.equal(burst, 0);
  go(ice, FULL + 0.3, []); assert.equal(burst, 1); assert.ok(ice.kids[0].off); go(ice, BACK, []); assert.ok(!ice.kids[0].off, 'a burst bubble is not a fall: straight back');
});

test('going after the others beats standing still and beats hiding in the middle', () => {
  const still = rounds([plan, () => ({})]), middle = rounds([plan, (ice, k) => ({ lean: Math.abs(k.s) > 0.1 ? -Math.sign(k.s) : 0 })]);
  assert.ok(still[0] > still[1] * 2, still.join()); assert.ok(middle[0] > middle[1], middle.join());
});

test('the plan: presents, the ice getting smaller, falls worth two at the end, and everybody whizzing round the sky', () => {
  players(2); const g = run(game.create(2), PLAN[0][0] + 0.1); assert.ok(g.gift);
  const wide = g.ice.want; run(g, 15); assert.ok(g.ice.want < wide);
  run(g, FINALE + 0.1 - g.t); const was = g.score[0]; g._tell('off', g.kid(1), g.kid(0)); assert.equal(g.score[0], was + 2);
  run(g, CELEBRATE_AT + 0.5 - g.t); assert.ok(g.ice.kids.every(k => k.out)); run(g, 2); assert.equal(g.over, true);
  const score = [...g.score]; g.holdStep(DT, W, H); assert.deepEqual(g.score, score); assert.equal(g.tally().length, 2); assert.ok(ROUND === 90);
});

test('a child alone has two rivals and no winner; two children have none', () => {
  players(1); const one = run(game.create(1), 1); assert.equal(one.ice.kids.length, 3); assert.equal(one.winner(), null);
  players(2); const two = run(game.create(2), 1); assert.equal(two.ice.kids.length, 2); two.score[0] = two.score[1] = 3; assert.equal(two.winner(), -1); two.score[1]++; assert.equal(two.winner(), 1);
});

test('a jump made a hair off the ice, after a little bump, happens on landing', () => {
  const ice = iceOf(1), k = ice.kids[0]; k.h = 0.02; ice.step(DT, [{ jump: true }]); assert.ok(k.h < 0.05); go(ice, 0.2, []); assert.ok(k.h > 0.1);
});

test('two real people too close together freeze the ice until they step apart; a small lean is full power', () => {
  players(2); const g = run(game.create(2), 1), [a, b] = pose.players; assert.equal(g.close, null);
  a.centre.x = 0.47; b.centre.x = 0.53; run(g, 0.5); assert.deepEqual(g.close, [0, 1]);
  const t = g.ice.t; run(g, 1); assert.equal(g.ice.t, t); a.centre.x = 0.3; b.centre.x = 0.7; run(g, 0.5); assert.equal(g.close, null); assert.ok(g.ice.t > t);
  players(1); const one = run(game.create(1), 0.1); one.lean.step = () => [{ lean: 0.46 }]; run(one, 0.1); assert.equal(one.kid(0).lean, 1);
});

test('the lesson shows the lean, then the jump; help stops once they have moved; the mouse can play', () => {
  players(1); const g = game.create(1); g.startStep(DT, W, H);
  assert.deepEqual(g.howTo().steps.map(s => s.move), ['lean', 'jump']); assert.equal(g.teach(1), true); assert.equal(g.needs(0), 'lean');
  pose.mouse.active = true; pose.mouse.x = 0.9; run(g, 0.5); assert.ok(g.kid(0).lean > 0.5); assert.equal(g.needs(0), null);
  pose.mouse.clicks++; run(g, 0.1); assert.ok(g.kid(0).h > 0); pose.mouse.active = false;
});
