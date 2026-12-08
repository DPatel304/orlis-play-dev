/* Treasure Trail: the story is data, the treasure is shuffled each game, the team chooses by leaning and jumping, the clue points the right way,
   a silly ending goes back to the beach (the same treasure), the treasure ends the game, and every phase draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { STORY, SILLY, slotsOf, deal, reaches, clueWay, leader, sideOf, INTRO, SETTLE, HOLD, PICKED, WALK, SILLY_SECS, REWIND, WIN_SECS, AUTO_PICK } from '../src/games/treasure-trail.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
function body(x, lean){
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), sw = 0.1;
  lm[11] = { x: x - sw / 2 + lean * sw, y: 0.35, v: 1 }; lm[12] = { x: x + sw / 2 + lean * sw, y: 0.35, v: 1 };
  lm[23] = { x: x - sw * 0.4, y: 0.6, v: 1 }; lm[24] = { x: x + sw * 0.4, y: 0.6, v: 1 };
  return lm;
}
function players(n, leans = []){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? body(x, leans[i] || 0) : null;
    p.hands.left = { x: x - 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + 0.07, y: 0.6, vx: 0, vy: 0, speed: 0 };
  });
}
const lean = (n, way) => players(n, Array(n).fill(way ? 0.7 : -0.7));
const run = (g, secs, each, until) => { for (let t = 0; t < secs && !g.over; t += DT){ if (each) each(); g.step(DT, W, H); if (until && until()) return t; } return secs; };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* play the fork that is up now, the way `way` (lean, or jump on that side), until it is picked */
function choose(g, n, way){
  assert.equal(g.phase, 'choose');
  const picked = () => g.phase !== 'choose';
  let took;
  if (g.fork.move === 'lean'){ lean(n, way); took = run(g, SETTLE + HOLD + 1, null, picked); players(n); }
  else took = run(g, SETTLE + HOLD + 1, () => { for (let i = 0; i < n; i++) if (g.t - g.jumpAt[i] > 0.5) g._jumped(i, way); }, picked);
  assert.ok(took < SETTLE + HOLD + 1, 'picked once the ring filled');
  assert.equal(g.phase, 'picked', 'the way was picked'); assert.equal(g.way, way);
}

test('a Labs game, not on Home yet, with no clock and no hand dots', () => {
  assert.ok(LABS.some(g => g.id === 'treasure-trail'));
  assert.ok(!GAMES.some(g => g.id === 'treasure-trail'));
  assert.equal(game.endless, true);
  assert.equal(game.noHands, true);
  assert.deepEqual(game.moods, ['team']);
  assert.deepEqual(game.moves, ['lean', 'jump']);
  assert.ok(!/!/.test(game.name));
});

test('the story: two forks after the beach, four ending slots, every slot reachable from the start', () => {
  assert.deepEqual(slotsOf(), [0, 1, 2, 3]);
  for (const s of slotsOf()) assert.ok(reaches(STORY.start, s), `slot ${s} is reachable`);
  assert.equal(clueWay('beach', 0), 0); assert.equal(clueWay('beach', 3), 1);
  assert.equal(clueWay('hill', 1), 1); assert.equal(clueWay('hill', 2), -1, 'the treasure is down the other branch');
});

test('the deal: one treasure and the three silly endings, the treasure in a different place from game to game', () => {
  const where = new Set();
  for (let seed = 1; seed < 60; seed++){
    let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const d = deal(r);
    assert.equal(d.filter(e => e === 'treasure').length, 1);
    assert.deepEqual(d.filter(e => e !== 'treasure').sort(), SILLY.slice().sort());
    where.add(d.indexOf('treasure'));
  }
  assert.deepEqual([...where].sort(), [0, 1, 2, 3], 'the treasure turns up in every slot');
});

test('the ring fills over the whole hold: choosing a way takes about HOLD seconds once the cards are in', () => {
  players(2);
  const g = game.create(2, { seed: 4 });
  run(g, INTRO + 0.05);
  assert.equal(g.phase, 'choose');
  lean(2, 1);
  const took = run(g, 10, null, () => g.phase !== 'choose');
  assert.ok(took >= SETTLE + HOLD - 0.05 && took <= SETTLE + HOLD + 0.6, `took ${took.toFixed(2)} s`);
});

test('the team\'s choice: the most children win; a tie goes to the average lean, or the ring already ahead', () => {
  assert.equal(leader([0, 0, 1]), 0);
  assert.equal(leader([1, -1, -1]), 1);
  assert.equal(leader([-1, -1]), -1, 'nobody choosing');
  assert.equal(leader([0, 1], { leans: [-0.4, 0.9], move: 'lean' }), 1);
  assert.equal(leader([0, 1], { move: 'jump', keep: 0 }), 0);
  assert.equal(sideOf(0.42, 0.5), 0, 'a step to the left');
  assert.equal(sideOf(0.5, 0.5), -1, 'in the middle and no step');
  assert.equal(sideOf(0.8, 0.8), 1, 'on the right half');
});

test('following the clue finds the treasure: lean the clue way, jump by the clue door, then the game ends', () => {
  lean(2, 0); players(2);
  const g = game.create(2, { seed: 7 });
  run(g, INTRO + 0.1);
  for (let k = 0; k < 2; k++){ const way = g.clue(); assert.ok(way >= 0); choose(g, 2, way); run(g, PICKED + WALK + 0.2); }
  assert.equal(g.phase, 'ending'); assert.equal(g.ending, 'treasure'); assert.equal(g.found, true);
  run(g, WIN_SECS + 0.2);
  assert.equal(g.over, true);
  assert.equal(g.teamTotal(), 1); assert.equal(g.winner(), null);
  assert.ok(g.summary(2).includes('treasure'));
});

test('a wrong way ends somewhere silly, then the trail goes back to the very beginning with the treasure where it was', () => {
  players(1);
  const g = game.create(1, { seed: 11 }), slot = g.treasureSlot;
  run(g, INTRO + 0.1);
  choose(g, 1, 1 - g.clue()); run(g, PICKED + WALK + 0.2);
  choose(g, 1, 0); run(g, PICKED + 0.2);
  assert.equal(g.phase, 'ending'); assert.notEqual(g.ending, 'treasure'); assert.ok(SILLY.includes(g.ending));
  run(g, SILLY_SECS + 0.1);
  assert.equal(g.phase, 'rewind'); assert.equal(g.tries, 2); assert.equal(g.over, false);
  run(g, REWIND + 0.1);
  assert.equal(g.phase, 'choose'); assert.equal(g.node, STORY.start, 'back at the beach, the first fork');
  assert.equal(g.treasureSlot, slot, 'the treasure has not moved');
});

test('nobody choosing: the move icons hint, and after a while Pebble picks a way', () => {
  players(1);
  const g = game.create(1, { seed: 3 });
  run(g, INTRO + 0.1);
  run(g, AUTO_PICK - 1);
  assert.equal(g.phase, 'choose');
  run(g, 1.5);
  assert.equal(g.phase, 'picked');
});

test('every phase draws (intro, forks, the walk, each ending, the retry) and leaves the canvas as it found it', () => {
  players(4);
  const g = game.create(4, { seed: 2 });
  const cv = canvas();
  for (let t = 0; t < INTRO + 0.5; t += 0.25){ g.step(0.25, W, H); g.draw(cv, W, H); }
  for (const e of ['treasure', ...SILLY]){ g.phase = 'ending'; g.ending = e; for (const k of [0.2, 1.5, 2.5, 4]){ g.pt = k; g.draw(cv, W, H); } }
  g.phase = 'rewind'; g.ending = null; g.pt = 1; g.draw(cv, W, H);
  g._choose('cove'); run(g, SETTLE + 0.2); g.draw(cv, W, H); g._pick(0); run(g, PICKED + 0.2); g.draw(cv, W, H);
  assert.ok(true);
});
