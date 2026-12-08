/* Paint Plane and the Scroll type (0121, 0124): the plane follows its child, paint brings a thing's colour back for the child whose drop it was and
   the painted thing stays on the ground, a grey drop only bounces, gifts, the Rainbow Burst charges from landed paint only and fires on arms up,
   the Big Balloon always wakes in time, each child keeps their own score, the round meets the pacing rules, four places, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { L } from '../src/tracking/pose-shared.js';
import game, { SPEC, ROUND, BOSS_AT, BEAM_AT, KINDS, zoneAt, SCROLL } from '../src/games/paint-plane.js';
import { dull } from '../src/games/paint-plane-art.js';
import { color } from '../src/games/assets/palette.js';
import { POD, FIRE, shapeOf, timelineOf, superAsks } from '../src/games/types/scroll.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, A = W / H;
/* a body standing at picture x, arms down or both up over the head */
function bodyAt(x, up = false){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 0 }));
  const set = (i, dx, y) => { lm[i] = { x: x + dx, y, v: 1 }; };
  set(L.NOSE, 0, 0.3); set(L.L_SHOULDER, -0.05, 0.42); set(L.R_SHOULDER, 0.05, 0.42); set(L.L_HIP, -0.035, 0.66); set(L.R_HIP, 0.035, 0.66);
  set(L.L_ELBOW, -0.07, up ? 0.3 : 0.52); set(L.R_ELBOW, 0.07, up ? 0.3 : 0.52); set(L.L_WRIST, -0.07, up ? 0.15 : 0.62); set(L.R_WRIST, 0.07, up ? 0.15 : 0.62);
  set(L.L_KNEE, -0.035, 0.8); set(L.R_KNEE, 0.035, 0.8);
  return lm;
}
function players(xs, ups = []){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = xs[i];
    p.present = x != null; if (x == null) return;
    p.lm = bodyAt(x, !!ups[i]); p.centre = { x, y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* a fresh game with the beats, gifts and surprises turned off, for one thing at a time */
function quiet(n){ const g = game.create(n); g.beats = []; g.fired = new Set(['g0', 'g1', ...SPEC.surprises.map((_, i) => 's' + i), ...SPEC.words.map((_, i) => 'w' + i)]); g.celebrated = 0; return g; }

test('it is a Labs game, not on Home yet, whole-body, with its own name', () => {
  assert.ok(LABS.some(g => g.id === 'paint-plane'));
  assert.ok(!GAMES.some(g => g.id === 'paint-plane'));
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
  assert.equal(game.noHands, true, 'nothing is touched: no hand orbs (0110)');
  assert.deepEqual(game.moves, ['side', 'reach']);
});

test('the planes are half the size of the type\'s pods and fly low at the bottom of the screen (owner)', () => {
  const g = game.create(4);
  assert.equal(g.pod.y, 0.92); assert.ok(g.pod.y > POD.y);
  for (let n = 0; n < 4; n++) assert.ok(Math.abs(SPEC.pod.k[n] - POD.k[n] / 2) < 1e-9, 'half: ' + n);
  assert.ok(g.pod.y * H + g.podK() * H * 0.8 * 0.75 < H, 'the tail stays on screen');
});

test('each flyer sits above where its child stands (spread about the middle), and follows when they step', () => {
  players([0.35, 0.65]);
  const g = quiet(2);
  run(g, 1.5);
  assert.ok(g.pods[0].x < 0.5 && g.pods[1].x > 0.5);
  assert.ok(Math.abs(g.pods[0].x - (0.5 - 0.15 * POD.gain)) < 0.03, 'gain about the middle: ' + g.pods[0].x);
  players([0.55, 0.65]);
  run(g, 2);
  assert.ok(g.pods[0].x > 0.55, 'it followed the step: ' + g.pods[0].x);
  assert.ok(Math.abs(g.bodyFor(g.pods[1].x) - 0.65) < 0.02);
});

test('paint that lands brings a house its colour back for the child whose drop it was; the painted house stays and slides on with the town', () => {
  players([0.3, 0.7]);
  const g = quiet(2);
  run(g, 0.5);
  g._thing('house', g.pods[1].x, g.t + 0.6, 0, KINDS.house);
  const h = g.things[g.things.length - 1];
  run(g, 1.6);
  assert.equal(g.score[1], KINDS.house.pts); assert.equal(g.score[0], 0);
  assert.equal(h.done, true); assert.equal(h.by, 1);
  assert.ok(g.things.includes(h), 'still there, painted');
  const y0 = h.y; run(g, 0.5); assert.ok(Math.abs(h.y - y0 - SCROLL * 0.5) < 0.01, 'moving with the ground');
  assert.equal(h.x, h.x0, 'ground things do not bob');
});

test('a painted thing is not hit again: paint flies on over it', () => {
  players([0.5]);
  const g = quiet(1);
  run(g, 0.5);
  g._thing('tree', g.pods[0].x, g.t + 0.6, 0, KINDS.tree);
  run(g, 3);
  assert.equal(g.score[0], KINDS.tree.pts, 'counted once');
});

test('a drizzle cloud takes two drops (the first leaves the painter\'s splash), then turns white and floats away smiling', () => {
  players([0.5]);
  const g = quiet(1);
  run(g, 0.5);
  g._thing('cloud', g.pods[0].x, g.t + 0.6, 0, KINDS.cloud);
  const cl = g.things[g.things.length - 1];
  run(g, 2);
  assert.equal(cl.happy, true); assert.equal(cl.lastSeat, 0);
  assert.equal(g.score[0], KINDS.cloud.pts);
});

test('a grey drop only bounces the plane: nothing is lost, it keeps flying and firing', () => {
  players([0.5]);
  const g = quiet(1);
  run(g, 0.5);
  g.score[0] = 7; g.pods[0].triple = 5;
  g.drops.push({ x: g.pods[0].x, y: g.pod.y - 0.1, r: 0.022, vy: 0.3 });
  run(g, 0.5);
  assert.ok(g.pods[0].bump > 0, 'bumped');
  assert.equal(g.score[0], 7); assert.ok(g.pods[0].triple > 0, 'the triple paint is kept');
  g.shots = []; run(g, 0.4); assert.ok(g.shots.length > 0, 'still firing');
});

test('flying into a gift gives that child triple paint or a buddy plane', () => {
  players([0.5]);
  const g = quiet(1);
  run(g, 0.5);
  g.gifts.push({ x: g.pods[0].x, y: g.pod.y - 0.15, kind: 'triple', t: 0 });
  run(g, 1.2);
  assert.ok(g.pods[0].triple > 0);
  const n0 = g.shots.length; g.shots = []; run(g, FIRE.every * 1.01);
  assert.ok(g.shots.length >= 3, 'three at once');
});

test('the Rainbow Burst charges only from the child\'s own landed paint (not from time), and arms up fires it and paints everything on screen', () => {
  players([0.5]);
  const g = quiet(1);
  run(g, 20);
  assert.equal(g.pods[0].charge, 0, 'flying about with nothing to hit charges nothing');
  for (let k = 0; k < g._hitsNeeded(); k++) g._charge(0);
  assert.equal(g.superReady(0), true);
  assert.equal(g.card(), 'reach');
  for (let k = 0; k < 5; k++) g._thing('house', 0.1 + k * 0.2, g.t + 1, 0, KINDS.house);
  players([0.5], [true]);
  run(g, 1.2);
  assert.equal(g.pods[0].charge, 0, 'used up');
  assert.equal(g.pods[0].supers, 1);
  assert.equal(g.things.filter(t => !t.done).length, 0, 'everything on screen painted');
  assert.equal(g.moment.spec && g.moment.spec.text, 'Rainbow Burst!');
  assert.ok(g.score[0] >= 5);
});

test('charged from 0:15 only (the warm-up teaches the step)', () => {
  players([0.5]);
  const g = quiet(1);
  run(g, 1);
  for (let k = 0; k < 100; k++) g._charge(0);
  assert.equal(g.pods[0].charge, 0);
});

test('the Big Balloon drifts in and always wakes up by ' + BEAM_AT + ' s, even if no star lands', () => {
  players([0.5]);
  const g = game.create(1);
  g.beats = [];
  g.t = BOSS_AT - 0.5;
  pose.players[0].present = false;                     /* (nobody firing) */
  run(g, 2);
  assert.ok(g.boss);
  run(g, BEAM_AT - BOSS_AT + 0.5);
  assert.equal(g.boss.state, 'happy');
  assert.equal(g.cheer, 1);
});

test('each child keeps their own score; the best wins; a tie is a tie', () => {
  players([0.3, 0.7]);
  const g = quiet(2);
  g.score[0] = 12; g.score[1] = 9;
  assert.equal(g.winner(), 0);
  assert.ok(g.tally().every(r => !r.quiet));
  g.score[1] = 12; assert.equal(g.winner(), -1);
  assert.equal(g.hud().score, g.score);
});

test('the round: the pacing rules pass; the Rainbow Burst is asked for 2 or 3 times', () => {
  const r = checkTimeline(game.timeline());
  assert.ok(r.ok && r.warns === 0, JSON.stringify(r.rules.filter(x => x.status !== 'pass'), null, 1));
  const ups = superAsks(SPEC); assert.ok(ups.length >= 2 && ups.length <= 3);
  assert.ok(ups[0] >= 15);
});

test('four places to fly over (owner: variety): town, park, farm, fairground; each wave brings things of its place', () => {
  assert.deepEqual(SPEC.zones.map(z => z.id), ['town', 'park', 'farm', 'fair']);
  assert.equal(zoneAt(0), 'town'); assert.equal(zoneAt(6), 'park'); assert.equal(zoneAt(11), 'farm'); assert.equal(zoneAt(16), 'fair');
  const by = { town: new Set(), park: new Set(), farm: new Set(), fair: new Set() };
  game.create(1).beats.forEach((t, k) => { const w = SPEC.waveAt(k, t); const z = t < 25 ? 'town' : t < 50 ? 'park' : t < 75 ? 'farm' : 'fair'; by[z].add(w.kind); assert.ok(KINDS[w.kind], w.kind); });
  for (const z in by) assert.ok(by[z].size >= 2, z + ' has variety: ' + [...by[z]]);
  assert.equal([...by.town].some(k => by.farm.has(k)), false, 'the farm is not more town');
});

test('the town is grey until painted, and paint is its real colour: dull() keeps the lightness order and has no colour of its own', () => {
  const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  for (const n of ['earth.brick', 'meadow.fresh', 'sea.far', 'toy.yellow']){ const [r, g, b] = hex(dull(n)); assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 30, n + ' is grey: ' + dull(n)); assert.notEqual(dull(n), color(n)); }
  const L = (n) => hex(dull(n)).reduce((a, v) => a + v, 0);
  assert.ok(L('toy.yellow') > L('thing.cocoa'), 'a light colour stays a light grey');
});

test('the wave shapes put their things inside the sky', () => {
  for (const s of ['line', 'v', 'zig', 'snake', 'ring', 'pair']){
    for (const [dx] of shapeOf(s, 6, 0.5, A)) assert.ok(0.5 + dx > 0 && 0.5 + dx < 1, s);
  }
});

test('a whole round with four children, two of them stepping about, plays to the end and draws in every stage', () => {
  const g = game.create(4);
  const c = canvas();
  players([0.2, 0.4, 0.6, 0.8]);
  g.draw(c, W, H);
  for (let t = 0; t < ROUND + 0.5; t += DT){
    players([0.2 + Math.sin(t) * 0.1, 0.4, 0.6 + Math.sin(t * 0.7) * 0.1, 0.8], [false, false, t % 30 < 1, false]);
    g.step(DT, W, H);
    if (Math.abs(t % 5) < DT) g.draw(c, W, H);
  }
  assert.ok(g.over);
  assert.equal(g.boss.state, 'happy');
  assert.ok(g.score.slice(0, 4).every(s => s > 0), 'everyone scored: ' + g.score);
  assert.ok(g.things.some(t => t.done && KINDS[t.kind].ground), 'painted things on the ground at the end');
  g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H);
  assert.ok(g.summary(4));
});
