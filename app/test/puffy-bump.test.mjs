/* Puffy Bump: bumps, falls and bursts on the ice; the penguins; whose go it is; the longest go wins; playing well pays. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { MOVES, SECS } from '../src/games/puffy-bump/intro.js';
import game, { crowd } from '../src/games/puffy-bump/game.js';
import { Ice, newBird, newKid, plan, radius, CLIMB, FULL, GROW, LEAK } from '../src/games/puffy-bump/bump.js';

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

test('a bubble swells, trembles and lets its air out: small again, still on the ice, and the penguins blown away', () => {
  let puffs = 0; const ice = iceOf(1, 5, (what) => { puffs += what === 'puff'; }), k = ice.kids[0], small = radius(k);
  go(ice, GROW, []); assert.ok(radius(k) > small * 1.5); assert.equal(puffs, 0); const b = newBird(100, 1, ice.half, 'walk'); b.climb = 0; b.s = 0.3; ice.kids.push(b);
  while (!puffs && ice.t < 20) go(ice, DT, []); assert.ok(b.vs > 0.5); go(ice, LEAK + 0.1, []); assert.ok(!k.off && radius(k) < small * 1.1);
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

test('everybody gets one chance, in the order they stand; the longest wins', () => {
  players(3); pose.players[0].centre.x = 0.9; const g = game.create(3), ups = []; g.step(DT, W, H); assert.deepEqual(g.seats, [1, 2, 0]);
  for (let n = 0; n < 3; n++){ onIce(g); ups.push(g.up); g.lasted = [5, 9, 7][n]; g._tell('off', g.me); while (g.phase === 'out' && !g.over) g.step(DT, W, H); }
  assert.deepEqual(ups, [1, 2, 0]); assert.equal(g.over, true); assert.deepEqual(g.score.slice(0, 3), [7, 5, 9]); assert.equal(g.winner(), 2); assert.equal(g.value(), 9); assert.equal(g.tally().length, 3);
  g.best[0] = 9.4; assert.equal(g.winner(), -1); const score = [...g.score]; g.holdStep(DT, W, H); assert.deepEqual(g.score, score);
});

test('only falling off the side ends a go: no time does, and the ice gets so small that nobody stays for ever', () => {
  players(1); const g = onIce(game.create(1)); g._penguins = () => {}; g.ice.kids.length = 1; run(g, 100); assert.equal(g.phase, 'on'); assert.ok(!g.me.off);
  delete g._penguins; run(g, 90); assert.equal(g.over, true); assert.ok(g.ice.half < 0.3 && g.score[0] > 100); assert.equal(g.winner(), null);
});

test('a child who walked away does not hold up the others', () => {
  players(2); const g = game.create(2); g.step(DT, W, H); pose.players[0].present = false; run(g, 7); assert.equal(g.phase, 'on');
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

test('whoever waits watches the one on the ice, and gasps at a hard bump', () => {
  players(3); const g = onIce(game.create(3)), ahead = () => g._waits(1); g.me.s = 0.5; assert.ok(ahead().every(k => !k.gasps) && ahead()[0].eyes > ahead()[1].eyes); g.me.s = -0.6; assert.ok(ahead().every(k => k.eyes < 0));
  g._tell('bump', g.me, newBird(100, 1, 0.7, 'walk'), 1); assert.ok(ahead().every(k => k.gasps)); run(g, 0.8); assert.ok(g.gasp < 0.7);
});

test('the entrance is a tiny round: a bump, a jump over a slider, a fall, the next one on the ice; then a clean start', () => {
  assert.equal(game.entrance, SECS); assert.ok(SECS < 12); assert.deepEqual(MOVES.map(m => m[2]), ['lean', 'lean', 'jump', 'lean']);
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop(){} }) : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const [n, dt] of [[1, DT], [3, DT], [3, 1 / 20]]){
    players(n); const g = game.create(n), told = [], tell = g._tell.bind(g); g._tell = (what, a, b, hard) => { if (what === 'off') told.push(a.bird ? 'penguin' : 'cubo'); if (what === 'bump' || what === 'hop') told.push(what); tell(what, a, b, hard); };
    for (let u = 0; u < SECS; u += dt){ g.entering = u; g.startStep(dt, W, H); g.draw(c, W, H); }
    assert.deepEqual(told, ['bump', 'penguin', 'hop', 'penguin', 'bump', 'cubo', 'penguin']); assert.equal(g.up, n > 1 ? 1 : 0); assert.equal(g.phase, 'hop');
    g.entering = null; g.startStep(dt, W, H); g.draw(c, W, H); assert.equal(g.t, 0); assert.ok(g.score.every(v => !v) && !g.went.includes(true)); assert.equal(g.up, 0); assert.equal(g.phase, 'hop'); assert.equal(g.u, 0); assert.equal(g.ice.kids.length, 1);
  }
});

test('a slider jumped over is cheered, and whoever fell in climbs out onto their floe', () => {
  const told = [], ice = iceOf(1, 5, (what) => told.push(what)), k = ice.kids[0], b = Object.assign(newBird(100, -1, ice.half, 'dive'), { climb: 0, wiggle: 0, s: -0.3 }); ice.kids.push(b); ice.step(DT, [{ jump: true }]);
  go(ice, 0.7, []); assert.equal(told.filter(w => w === 'over').length, 1); assert.ok(!k.hit);
  players(2); const g = onIce(game.create(2)); g._tell('over', g.me); assert.ok(g.proud && g._waits(1)[0].glad);
  g.ice._fall(g.me, 1); while (g.phase !== 'hop') g.step(DT, W, H); assert.equal(g.home.i, 0); run(g, 0.6); assert.equal(g.home, null);
});
