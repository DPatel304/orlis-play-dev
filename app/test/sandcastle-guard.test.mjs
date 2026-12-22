/* Sandcastle Guard: a star taken in a hand and given to a tower stacks a bucket, towers blow crabs home by themselves, a full tower's star is a
   bubble blast, a crab that gets through only borrows a shell (all are back at the end), crabs come nearer and bigger, the round meets the pacing
   rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, placeOf, TOWERS, FULL, SHELLS, ROUND, SEEN } from '../src/games/sandcastle-guard/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, away = () => ({ x: 0.5, y: 0.05, vx: 0, vy: 0, speed: 0 });
function start(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => { p.present = i < n; p.centre = { x: 0.5 + (i - (n - 1) / 2) * 0.2, y: 0.5 }; p.lm = null; p.hands.left = away(); p.hands.right = away(); });
  return game.create(n);
}
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const hand = (g, at) => { Object.assign(pose.players[0].hands.right, { x: at.x, y: at.y }); g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
/* one child who gives every star to tower i */
const feed = (g, i, stars) => { while (g.score[0] < stars){ if (g.stars[0] && !g.carry.size) hand(g, g.stars[0]); else if (g.carry.size) hand(g, g.feedSpots()[i]); else run(g, DT); } };

test('it is a LABS test game in the Summer theme, 90 s, and meets the pacing rules', () => {
  assert.ok(LABS.some(g => g.id === 'sandcastle-guard') && !GAMES.some(g => g.id === 'sandcastle-guard'));
  assert.equal(game.theme, 'summer'); assert.equal(game.secs, ROUND);
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r.rules.filter(x => !x.ok)));
});

test('a crab comes nearer: lower on the screen, bigger, and closer to the castle', () => {
  const [far, mid, near] = [0, 0.5, 1].map(z => placeOf({ from: 0.1, z }));
  assert.ok(far.y < mid.y && mid.y < near.y && far.size < mid.size && mid.size < near.size && far.x < mid.x && mid.x < near.x);
  assert.ok(near.size / far.size > 3);
});

test('a star given to a tower stacks a bucket; a tower is full at three; a star then is a bubble blast', () => {
  const g = start(1);
  feed(g, 1, FULL);
  assert.equal(g.level(g.towers[1]), FULL);
  const before = g.towers[1].fed;
  g._crab('king', 0.5, -0.5);
  feed(g, 1, FULL + 1);
  assert.equal(g.towers[1].fed, before); assert.ok(g.bubbles.length > 0);
});

test('with more children a bucket takes more stars', () => {
  assert.deepEqual([1, 2, 3, 4].map(n => start(n).cost()), [1, 2, 3, 3]);
});

test('no towers: crabs get through and borrow shells, nothing ends early, and every shell is back at the end', () => {
  const g = start(1);
  run(g, 60);
  assert.equal(g.shells, 0); assert.equal(g.home, 0); assert.equal(g.over, false);
  run(g, ROUND - 60 + 0.1);
  assert.equal(g.shells, SHELLS); assert.ok(g.over); assert.ok(g.crabs.some(k => k.mood === 'dance' && k.shell));
});

test('a tower blows crabs home by itself, never before they are well up the beach', () => {
  const g = start(1);
  g.towers.forEach(tw => { tw.fed = FULL; });
  for (let t = 0; t < 40; t += DT){ g.step(DT, W, H); assert.ok(g.bubbles.every(b => b.to.z > SEEN)); }
  assert.ok(g.home > 5); assert.equal(g.teamTotal(), g.home); assert.equal(g.winner(), null);
});

test('a child who leaves drops the star; a team keeps one shared result', () => {
  const g = start(2);
  while (!g.stars.length) run(g, DT);
  hand(g, g.stars[0]); assert.equal(g.carry.size, 1);
  pose.players[0].present = false; g.step(DT, W, H);
  assert.equal(g.carry.size, 0); assert.equal(g.tally().length, 2);
});

test('every stage draws with no pictures, for one child and four', () => {
  for (const n of [1, 4]){ const g = start(n), c = canvas(); g.draw(c, W, H); for (let t = 0; t < ROUND; t += 5){ run(g, 5); g.draw(c, W, H); } g.holdStep(DT, W, H); g.draw(c, W, H); }
  assert.equal(TOWERS.length, 4);
});
