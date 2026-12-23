/* Sandcastle Guard (0217): a turret for each child who steps in, squat and lift builds it, running shoots faster and shakes a crab off, rolling hits
   harder, a crab that sits long enough takes one block, a castle nobody guards falls slowly, and one that stands at the end has won. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { ROUND, CHEER, WAVE, WAVES, CRABS, COST, FULL, FIRE, GATE, PLACES, SandcastleGuard, reachOf } from '../src/games/sandcastle-guard/game.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, SEATS = [0, 1, 2, 3];
/* a body standing still at the middle; `low`: squatting, `up`: hands over the head */
function stand(i, { low = false, up = false } = {}){
  const p = pose.players[i], y = 0.5 + (low ? 0.1 : 0), lm = Array.from({ length: 33 }, () => ({ x: 0.5, y, v: 1 }));
  lm[11].y = lm[12].y = y - 0.12; lm[23].y = lm[24].y = y + 0.12; lm[25].y = lm[26].y = y + 0.25; lm[27].y = lm[28].y = 0.9;
  Object.assign(p, { present: true, centre: { x: 0.5, y }, scale: 0.3, lm }); for (const s of ['left', 'right']) p.hands[s] = { x: 0.5, y: up ? 0.1 : y + 0.1, vx: 0, vy: 0, speed: 0 };
}
function start(...here){ pose.mouse.active = false; for (const i of SEATS){ pose.players[i].present = false; if (here.includes(i)) stand(i); } const g = game.create(4); g.step(DT, W, H); g.nextCrab = Infinity; return g; }
const run = (g, secs) => { for (let t = 0; t < secs && !g.over; t += DT) g.step(DT, W, H); };
const dig = (g, i = 0) => { stand(i, { low: true }); run(g, 0.3); stand(i, { up: true }); run(g, 0.3); stand(i); run(g, 0.1); };
const seat = (g, kind, to) => { const c = g.spawn(kind, to); Object.assign(c, { x: to.x, y: g.edgeOf(to), mood: 'sit', age: 0 }); return c; };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a LABS test game in the Summer theme: five waves in five minutes', () => {
  assert.ok(LABS.some(g => g.id === 'sandcastle-guard') && !GAMES.some(g => g.id === 'sandcastle-guard'));
  assert.equal(game.theme, 'summer'); assert.equal(game.secs, 300); assert.equal(WAVES.length * WAVE.secs, ROUND);
  assert.ok(WAVE.rush < WAVE.secs - 10, 'a breather after every wave');
});

test('a turret for each child who steps in, whatever their seat, and a stronger gatehouse', () => {
  const g = start(1);
  assert.deepEqual(g.turrets.map(tw => tw.seat), [1]); assert.equal(g.gate.blocks, GATE[0]); assert.equal(g.gate.x, PLACES[0][1]);
  stand(3); run(g, 3);
  assert.deepEqual(g.turrets.map(tw => tw.seat), [1, 3]); assert.equal(g.gate.blocks, GATE[1]);
  assert.ok(Math.abs(g.turrets[1].x - PLACES[1][1]) < 0.01);
});

test('squat, then lift: a scoop; enough scoops are a block, and a taller turret shoots farther', () => {
  const g = start(0), tw = g.turrets[0]; run(g, 0.5);
  for (let k = 0; k < COST[1] - 1; k++) dig(g);
  assert.equal(tw.sand, COST[1] - 1); assert.equal(tw.blocks, 1);
  dig(g); assert.equal(tw.blocks, 2); assert.ok(reachOf(2) > reachOf(1)); assert.ok(COST.every((c, i) => !i || c > COST[i - 1]));
  tw.blocks = FULL; dig(g); assert.equal(tw.blocks, FULL);
});

test('a scoop nobody lifts pours itself; standing still builds nothing', () => {
  const g = start(0); run(g, 3); assert.equal(g.turrets[0].sand, 0);
  stand(0, { low: true }); run(g, 0.4); stand(0); run(g, 1); assert.equal(g.turrets[0].sand, 0); run(g, 1); assert.equal(g.turrets[0].sand, 1);
});

test('a turret shoots by itself; running makes it faster and rolling makes it hit harder', () => {
  const shots = (kid) => {
    const g = start(0); g._bodies = () => Object.assign(g.kids[0], kid);
    const c = g.spawn('k', g.turrets[0]); c.hp = 1000; c.y = 0.65; c.x = g.turrets[0].x; const y = c.y; let n = 0;
    for (let t = 0; t < FIRE * 6; t += DT){ c.y = y; const b = new Set(g.bubbles); g.step(DT, W, H); n += g.bubbles.filter(q => !b.has(q)).length; }
    return { n, hits: 1000 - c.hp };
  };
  const plain = shots({}), ran = shots({ run: 1 }), rolled = shots({ roll: true });
  assert.ok(plain.n >= 5); assert.ok(ran.n > plain.n * 1.6); assert.equal(rolled.n, plain.n); assert.equal(rolled.hits, plain.hits * 2);
});

test('a crab that sits long enough takes one block and leaves, and its turret cannot shoot meanwhile', () => {
  const g = start(0), tw = g.turrets[0]; tw.blocks = 3;
  const c = seat(g, 's', tw), far = g.spawn('s', tw); far.y = 0.6; far.x = tw.x; far.lane = 0;
  run(g, 2); assert.equal(g.bubbles.length, 0); assert.equal(tw.blocks, 3);
  run(g, CRABS.s.sit - 2 + 0.2); assert.equal(tw.blocks, 2); assert.equal(c.mood, 'off');
});

test('running shakes a crab off and saves the block; the gatehouse takes everyone', () => {
  const g = start(0, 1), tw = g.turrets[0]; g._bodies = (dt) => { g._shake(tw, 0, dt, W, H); };
  const c = seat(g, 's', tw); run(g, CRABS.s.shake + 0.1); assert.equal(c.mood, 'up'); assert.equal(tw.blocks, 1); assert.equal(g.score[0], 1);
  const d = seat(g, 's', g.gate); run(g, CRABS.s.shake + 0.1); assert.equal(d.mood, 'sit'); run(g, CRABS.s.shake); assert.equal(d.mood, 'up');
});

test('crabs leave a flat turret for the gatehouse, and the castle falls when that has crumbled', () => {
  const g = start(0), tw = g.turrets[0]; tw.blocks = 0;
  const c = g.spawn('s', tw); run(g, DT * 2); assert.equal(c.to, g.gate);
  g.gate.blocks = 1; seat(g, 's', g.gate); run(g, CRABS.s.sit + 0.2);
  assert.equal(g.phase, 'lost'); assert.equal(g.over, false); assert.equal(g.headline(), 'So close! Wave 1 of 5');
  run(g, CHEER + 0.2); assert.ok(g.over);
});

test('a castle nobody guards falls, but it takes minutes', () => {
  for (const here of [[0], SEATS]){ const g = start(...here); g.nextCrab = WAVE.first; run(g, ROUND); assert.equal(g.phase, 'lost'); assert.ok(g.t > 90, `it fell at ${g.t.toFixed(0)} s`); if (process.env.SHOW) console.log('unguarded, falls at', g.t); }
});

test('a castle that still stands at the end has won, on the clock', () => {
  const g = start(0); g._waves = () => {}; run(g, ROUND - CHEER + 0.2); assert.equal(g.phase, 'won'); assert.equal(g.headline(), 'You saved the castle!'); assert.equal(g.winner(), null);
  run(g, CHEER); assert.ok(g.over); assert.ok(g.t <= ROUND + 0.5);
});

test('the move cards: digging first, running with the first crab that sits or the second wave, rolling with the third', () => {
  const g = start(0); assert.equal(g.card(), 'squat');
  g.t = 20; assert.equal(g.card(), null); g.sat = 19; assert.equal(g.card(), 'run'); g.sat = null; g.t = WAVE.secs + 1; assert.equal(g.card(), 'run'); g.t = WAVE.secs * 2 + 1; assert.equal(g.card(), 'scrub');
});

test('every stage draws with no pictures, for one child and four', () => {
  for (const here of [[0], SEATS]){ const g = new SandcastleGuard(4), c = canvas(); g.draw(c, W, H); for (const i of here) stand(i); g.holdStep(DT, W, H); while (!g.over){ run(g, 5); g.draw(c, W, H); } }
});
