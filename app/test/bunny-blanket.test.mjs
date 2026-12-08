/* Bunny Blanket: the blanket only exists between two children, catches count for both holders, the bear needs a wide blanket,
   nothing is lost, the round meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { blanketsFor, blanketY, sagOf, timeline, ROUND, STAGES, FINALE, BEAR, GRASS, NET, moveAt } from '../src/games/bunny-blanket.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, A = W / H;
/* n children standing in a row; each holds their hands out at hip height, a little to each side */
function players(n, { y = 0.62, apart = 0.28, reachOut = 0.07 } = {}){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * apart;
    p.present = i < n; p.lm = null; p.centre = { x, y: 0.5 }; p.scale = 0.3;
    p.hands.left = { x: x - reachOut, y, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: x + reachOut, y, vx: 0, vy: 0, speed: 0 };
  });
}
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };
const pt = (x, y) => ({ x, y });

/* (Bunny Blanket was dropped from Labs on 2026-12-08 for Apple Catch, its lean-only rework: the module stays, the game is listed nowhere) */
test('it is listed nowhere (dropped for Apple Catch)', () => {
  assert.ok(!LABS.some(g => g.id === 'bunny-blanket'));
  assert.ok(!GAMES.some(g => g.id === 'bunny-blanket'));
  assert.deepEqual(game.moods, ['team']);
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
});

test('two children make one blanket between their inner hands; three make two; four make three', () => {
  const kid = (i, x) => ({ i, x, hands: [pt(x - 0.07, 0.6), pt(x + 0.07, 0.6)] });
  const two = blanketsFor([kid(1, 0.7), kid(0, 0.3)]);
  assert.equal(two.length, 1);
  assert.equal(two[0].a, 0); assert.equal(two[0].b, 1);
  assert.ok(Math.abs(two[0].A.x - 0.37) < 1e-9 && Math.abs(two[0].B.x - 0.63) < 1e-9, 'from the left child\'s right hand to the right child\'s left hand');
  assert.equal(blanketsFor([kid(0, 0.2), kid(1, 0.5), kid(2, 0.8)]).length, 2);
  assert.equal(blanketsFor([kid(0, 0.2), kid(1, 0.4), kid(2, 0.6), kid(3, 0.8)]).length, 3);
  const solo = blanketsFor([kid(0, 0.5)]);
  assert.equal(solo.length, 1); assert.equal(solo[0].a, 0); assert.equal(solo[0].b, 0, 'a child alone holds it between their own hands');
});

test('the blanket sags more when the hands are close, and is only there between the hands', () => {
  const near = { A: pt(0.45, 0.6), B: pt(0.55, 0.6) }, far = { A: pt(0.2, 0.6), B: pt(0.8, 0.6) };
  assert.ok(sagOf(near, A) > sagOf(far, A));
  assert.equal(blanketY(far, 0.1, A), null);
  assert.ok(blanketY(far, 0.5, A) > 0.6, 'it hangs below the hands in the middle');
});

test('a bunny that falls onto the blanket is caught, and counts for both children holding it', () => {
  players(2);
  const g = game.create(2);
  run(g, 0.2);
  assert.equal(g.segs.length, 1);
  const s = g.segs[0], x = (s.A.x + s.B.x) / 2, yb = blanketY(s, x, A, s.dip);
  g.items.push(g._item('bunny', x, yb - 0.1, { vy: 0.3, lane: 0 }));
  run(g, 0.6);
  assert.equal(g.total, 1);
  assert.equal(g.score[0], 1); assert.equal(g.score[1], 1);
  assert.equal(g.teamTotal(), 1);
  assert.equal(g.winner(), null, 'one team: nobody beats anybody');
  assert.ok(g.tally().every(r => r.quiet), 'no per-child numbers on the stands');
});

test('a bunny that misses lands softly in the grass and hops away: nothing is taken away', () => {
  players(2);
  const g = game.create(2);
  run(g, 0.2);
  g.items.push(g._item('bunny', 0.06, GRASS - 0.05, { vy: 0.3, lane: -1 }));
  g.total = 4;
  run(g, 0.5);
  assert.equal(g.total, 4);
  assert.ok(g.hoppers.some(h => h.missed), 'it hops away');
  assert.ok(g.loose.length >= 1, 'its balloon floats off');
});

test('the bear bounces off a blanket that is too short for him and stays on a wide one', () => {
  players(2, { apart: 0.18, reachOut: 0.02 });            /* close together: a short blanket */
  const g = game.create(2);
  run(g, 0.2);
  const s = g.segs[0];
  assert.ok(s.B.x - s.A.x < BEAR.wide);
  const x = (s.A.x + s.B.x) / 2;
  const bear = g._item('bear', x, blanketY(s, x, A, 0) - 0.05, { vy: BEAR.vy, need: BEAR.wide, w: BEAR.wide * 0.9 });
  g.items.push(bear);
  run(g, 0.8);
  assert.equal(g.bearCaught, false);
  assert.ok(bear.vy < BEAR.vy, 'it bounced off');
  /* they stand further apart: now it stays */
  players(2, { apart: 0.5, reachOut: 0.05 });
  const before = g.total;
  for (let k = 0; k < 180 && !g.bearCaught; k++) g.step(DT, W, H);
  assert.equal(g.bearCaught, true);
  assert.ok(g.total - before >= BEAR.points, 'the bear is worth ' + BEAR.points);
});

test('a child alone can catch with the blanket between their own hands', () => {
  players(1, { reachOut: 0.12 });
  const g = game.create(1);
  run(g, 0.2);
  const s = g.segs[0], x = (s.A.x + s.B.x) / 2;
  g.items.push(g._item('bunny', x, blanketY(s, x, A, s.dip) - 0.08, { vy: 0.3, lane: 0 }));
  run(g, 0.5);
  assert.equal(g.total, 1); assert.equal(g.score[0], 1);
});

test('up high, the bunnies fly in near the top of the children\'s reach: a blanket held low misses them, lifted it catches them', () => {
  players(2);
  const g = game.create(2);
  run(g, 0.2);
  g.t = 60;
  const fly = g._item('high', 0.1, 0.32, { vx: 0.16, baseY: 0.32, lane: -1 });
  g.items.push(fly);
  run(g, 3);
  assert.equal(g.total, 0, 'held at the hips it passes over');
  players(2, { y: 0.32 });
  const fly2 = g._item('high', 0.1, 0.32, { vx: 0.16, baseY: 0.32, lane: -1 });
  g.items.push(fly2);
  run(g, 4);
  assert.ok(g.total >= 1, 'lifted, it is caught');
});

test('the round: the pacing rules pass, and the stages ask for the right moves', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && r.warns === 0, JSON.stringify(r.rules.filter(x => x.status !== 'pass'), null, 1));
  assert.equal(moveAt(8), 'lift'); assert.equal(moveAt(28), 'side'); assert.equal(moveAt(60), 'reach'); assert.equal(moveAt(84), 'lift');
});

test('a whole round with two children holding still plays to the end and draws in every stage', () => {
  players(2);
  const g = game.create(2);
  const c = canvas();
  g.draw(c, W, H);                                         /* (before the first step: How to play) */
  for (let t = 0; t < ROUND + 0.5; t += DT){
    g.step(DT, W, H);
    if (Math.abs(t % 5) < DT) g.draw(c, W, H);
  }
  assert.ok(g.over);
  assert.ok(g.total > 0, 'a blanket held still between them catches some: ' + g.total);
  g.holdStep(DT, W, H); g.draw(c, W, H);
  assert.ok(g.items.length < 60 && g.hoppers.length < 60, 'nothing piles up');
  assert.ok(typeof g.summary(2) === 'string');
});
