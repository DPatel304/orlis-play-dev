/* Sandcastle Guard (0218): a turret for each child who steps in, squat and lift builds it (then mends the gatehouse), rolling the arms shoots faster, hands up and
   a wiggle shakes a crab off (a friend's too), a crab that sits long enough takes one block, and the waves go on, ever harder, until the gatehouse is down. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { CHEER, WAVE, WAVES, KING, CRABS, COST, FULL, FIRE, GATE, MEND, HELP, PLACES, SandcastleGuard, reachOf, toughOf } from '../src/games/sandcastle-guard/game.js';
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

test('it is a LABS test game in the Summer theme with no clock, a breather after every wave', () => {
  assert.ok(LABS.some(g => g.id === 'sandcastle-guard') && !GAMES.some(g => g.id === 'sandcastle-guard'));
  assert.equal(game.theme, 'summer'); assert.equal(game.endless, true); assert.ok(WAVE.rush < WAVE.secs - 10);
  const h = start(0).hud(); assert.equal(h.hideClock, true); assert.equal(h.top.badges[0].value, 1, 'the wave instead');
});

test('the waves go on: the Crab King first in every fifth, and tougher crabs from the sixth on', () => {
  const g = start(0), first = (w) => { g.t = w * WAVE.secs; g.crabs = []; g._waves(); g.t = g.nextCrab; g._waves(); return g.crabs[0]; };
  assert.deepEqual([3, 4, 5, 9, 14].map(w => first(w).kind === 'k'), [false, true, false, true, true]); assert.equal(KING, 5);
  assert.equal(toughOf(WAVES.length - 1), 1); assert.ok(first(9).hp > first(4).hp * 3); assert.ok(first(9).shake > first(4).shake * 3);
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
  tw.blocks = FULL; g.gate.blocks = 2; for (let k = 0; k < MEND; k++) dig(g);
  assert.equal(tw.blocks, FULL); assert.equal(g.gate.blocks, 3, 'a full turret: the sand mends the gatehouse');
  g.gate.blocks = GATE[0]; dig(g); assert.equal(g.gate.sand, 0, 'never above its first height');
});

test('a scoop nobody lifts pours itself; standing still builds nothing', () => {
  const g = start(0); run(g, 3); assert.equal(g.turrets[0].sand, 0);
  stand(0, { low: true }); run(g, 0.4); stand(0); run(g, 1); assert.equal(g.turrets[0].sand, 0); run(g, 1); assert.equal(g.turrets[0].sand, 1);
});

test('a turret shoots by itself, and up to twice as fast while its child rolls their arms', () => {
  const shots = (roll) => {
    const g = start(0); g._bodies = () => { g.kids[0].roll = roll; };
    const c = g.spawn('k', g.turrets[0]); c.hp = 1000; c.y = 0.65; c.x = g.turrets[0].x; const y = c.y;
    for (let t = 0; t < FIRE * 6; t += DT){ c.y = y; g.step(DT, W, H); }
    return { hits: 1000 - c.hp, glow: g.turrets[0].glow };
  };
  const plain = shots(0), rolled = shots(1);
  assert.ok(plain.hits >= 4); assert.ok(rolled.hits > plain.hits * 1.6); assert.equal(plain.glow, 0); assert.ok(rolled.glow > 0.9, 'and it glows');
});

test('both hands up and going from side to side is a wiggle; hands held still, one hand, low hands or a lift are not', () => {
  const wiggled = (sway, y = 0.1, one = false) => {
    const g = start(0); let n = 0;
    for (let t = 0; t < 3; t += DT){ stand(0, { up: true }); const x = 0.5 + sway * Math.sin(t * 7); for (const s of ['left', 'right']) Object.assign(pose.players[0].hands[s], { x, y: one && s === 'left' ? 0.7 : y }); g.step(DT, W, H); n += g.kids[0].wiggle ? DT : 0; }
    return n;
  };
  assert.ok(wiggled(0.03) > 2); assert.equal(wiggled(0.002), 0); assert.equal(wiggled(0.03, 0.7), 0); assert.equal(wiggled(0.03, 0.1, true), 0);
  const g = start(0); dig(g); assert.equal(g.kids[0].wiggle, false);
});

test('a crab that sits long enough takes one block and leaves, and its turret cannot shoot meanwhile', () => {
  const g = start(0), tw = g.turrets[0]; tw.blocks = 3;
  const c = seat(g, 's', tw), far = g.spawn('s', tw); far.y = 0.6; far.x = tw.x; far.lane = 0;
  run(g, 2); assert.equal(g.bubbles.length, 0); assert.equal(tw.blocks, 3);
  run(g, CRABS.s.sit - 2 + 0.2); assert.equal(tw.blocks, 2); assert.equal(c.mood, 'off');
});

test('a wiggle shakes the crab off and saves the block; with none on their own turret it helps a friend, a bit slower', () => {
  const g = start(0, 1), [a, b] = g.turrets, only = (seat) => { g._bodies = (dt) => g._shake(g.turretOf(seat), seat, dt, W, H); };
  only(0); const c = seat(g, 's', a), d = seat(g, 's', b); run(g, CRABS.s.shake + 0.1);
  assert.equal(c.mood, 'up'); assert.equal(d.mood, 'sit'); assert.equal(a.blocks, 1); assert.equal(g.score[0], 1); assert.ok(g.freed);
  run(g, CRABS.s.shake / HELP - 0.3); assert.equal(d.mood, 'sit'); run(g, 0.5); assert.equal(d.mood, 'up'); assert.equal(b.blocks, 1);
});

test('the Crab King on the gatehouse takes everyone wiggling, before any other crab', () => {
  const g = start(0, 1); g._bodies = (dt) => g._shake(g.turrets[0], 0, dt, W, H);
  const c = seat(g, 's', g.turrets[0]), k = seat(g, 'k', g.gate); run(g, 1);
  assert.equal(c.shaken, 0); assert.ok(Math.abs(k.shaken - 0.5) < 0.05, 'one of two children: half as fast');
  g._bodies = (dt) => { for (const i of [0, 1]) g._shake(g.turrets[i], i, dt, W, H); }; run(g, CRABS.k.shake); assert.equal(k.mood, 'up'); assert.match(g.hud().moment.text, /Crab King/);
});

test('crabs leave a flat turret for the gatehouse, and the castle falls when that has crumbled', () => {
  const g = start(0), tw = g.turrets[0]; tw.blocks = 0;
  const c = g.spawn('s', tw); run(g, DT * 2); assert.equal(c.to, g.gate);
  g.gate.blocks = 1; seat(g, 's', g.gate); run(g, CRABS.s.sit + 0.2);
  assert.equal(g.phase, 'lost'); assert.equal(g.over, false); assert.equal(g.headline(1, null, false), 'You reached wave 1!'); assert.equal(g.headline(1, null, true), 'New record! Wave 1'); assert.equal(g.winner(), null); const stood = g.value();
  run(g, CHEER + 0.2); assert.ok(g.over); assert.equal(g.value(), stood, 'the record is how long the castle stood');
});

test('a castle nobody guards falls, but it takes minutes', () => {
  for (const here of [[0], SEATS]){ const g = start(...here); g.nextCrab = WAVE.first; run(g, 600); assert.equal(g.phase, 'lost'); assert.ok(g.t > 90, `it fell at ${g.t.toFixed(0)} s`); if (process.env.SHOW) console.log('unguarded, falls at', g.t); }
});

test('the move cards: digging first, the wiggle when a crab sits down (until one is shaken off), rolling with the second wave', () => {
  const g = start(0); assert.equal(g.card(), 'squat');
  g.t = 20; assert.equal(g.card(), null); g.sat = 19; assert.equal(g.card(), 'wiggle'); g.freed = true; assert.equal(g.card(), null); g.t = WAVE.secs + 1; assert.equal(g.card(), 'scrub');
});

test('every stage draws with no pictures, for one child and four', () => {
  for (const here of [[0], SEATS]){ const g = new SandcastleGuard(4), c = canvas(); g.draw(c, W, H); for (const i of here) stand(i); g.holdStep(DT, W, H); while (!g.over){ run(g, 5); g.draw(c, W, H); } }
});
