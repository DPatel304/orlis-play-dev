/* Hedgehog Hollow: a LABS reach game; a hand near a hedgehog that is up bops it (one point, three for the golden one), a hedgehog nobody
   bops giggles and ducks away (nothing is lost), the rocks stay clear of the sides, no words or goal bar in play, the round meets the
   pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, faceOf, ROUND, FINALE, GOLDEN_PTS, LIFE } from '../src/games/hedgehog-hollow/game.js';
import { HOLES, holeXY, rockXY, rockH, hogH, footY, ROCK } from '../src/games/hedgehog-hollow/layout.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n children standing in a row, both hands down at their sides (away from every hedgehog) */
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.2;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = null;
    p.hands.left = { x: 0.02, y: 0.99, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.98, y: 0.99, vx: 0, vy: 0, speed: 0 };
  });
}
const run = (g, secs) => { for (let t = 0; t < secs; t += DT) g.step(DT, W, H); };
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a Labs game, not on Home yet, with a name with no "!"', () => {
  assert.ok(LABS.some(g => g.id === 'hedgehog-hollow'));
  assert.ok(!GAMES.some(g => g.id === 'hedgehog-hollow'));
  assert.deepEqual(game.moves, ['reach']);
  assert.equal(game.theme, 'spring');
  assert.equal(game.secs, 90);
  assert.ok(!/!/.test(game.name));
});

test('the round meets the pacing rules (90 s short round)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok, JSON.stringify(r.rules.filter(x => !x.ok)));
  assert.equal(ROUND, 90);
});

test('the rocks and the hedgehogs stay in from both sides and below the top, and do not overlap', () => {
  for (let i = 0; i < HOLES.length; i++){
    const r = rockXY(i, W, H), w = rockH(i, H) * 496 / 310;
    assert.ok(r.x - w / 2 > W * 0.12 && r.x + w / 2 < W * 0.88, 'rock ' + i + ' clear of the sides');
    assert.ok(footY(i, H) - hogH(i, H) > H * 0.08, 'hedgehog ' + i + ' below the score chips');
    for (let k = i + 1; k < HOLES.length; k++){
      const q = rockXY(k, W, H);
      assert.ok(Math.abs(r.x - q.x) > w * 1.05 || Math.abs(r.y - q.y) > rockH(i, H) * 1.2, 'rocks ' + i + ' and ' + k + ' spaced out');
    }
  }
  assert.ok(ROCK > 0.15);
});

test('a hedgehog hides behind its rock: while it cues only its spine tips clear the clip line', () => {
  for (let i = 0; i < HOLES.length; i++){
    const s = hogH(i, H), top = (up) => footY(i, H) + (1 - up) * s * 0.95 - 1.1 * s;   /* (its spines reach 1.1 of its height) */
    assert.ok(footY(i, H) - top(0.15) <= 0.3 * s, 'hedgehog ' + i + ' shows only its spine tips while it cues');
    assert.ok(footY(i, H) - top(1) >= 1.0 * s, 'hedgehog ' + i + ' shows its whole face when up');
  }
});

test('no words in play and no goal bar (the owner, 2026-12-14)', () => {
  players(2); const g = game.create(2); run(g, 50);
  const h = g.hud();
  assert.equal(h.words, undefined); assert.equal(h.goal, undefined); assert.equal(h.moment, undefined);
  assert.equal(h.scoreStyle, 'face');
});

test('nobody bops: hedgehogs come and go, nothing is lost, no score', () => {
  players(1); const g = game.create(1);
  let most = 0, seen = 0, prev = new Set();
  for (let t = 0; t < ROUND; t += DT){ g.step(DT, W, H); most = Math.max(most, g.hogs.length); for (const h of g.hogs) if (!prev.has(h)){ seen++; prev.add(h); } }
  assert.ok(seen >= 25, 'plenty of hedgehogs in a round: ' + seen);
  assert.ok(most <= HOLES.length);
  assert.equal(g.total, 0); assert.ok(g.over);
});

test('one at a time in the warm-up (first 15 s)', () => {
  players(1); const g = game.create(1);
  for (let t = 0; t < 15; t += DT){ g.step(DT, W, H); assert.ok(g.hogs.filter(h => h.state === 'up' || h.state === 'rise').length <= 1); }
});

test('a hand on a hedgehog that is up bops it: dizzy, a point for that child', () => {
  players(2); const g = game.create(2);
  let h = null;
  for (let t = 0; t < 20 && !h; t += DT){ g.step(DT, W, H); h = g.hogs.find(x => x.state === 'up' && !x.gold); }
  assert.ok(h);
  const f = faceOf(h, W, H);
  pose.players[1].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H);
  assert.equal(h.state, 'dizzy'); assert.equal(g.score[1], 1); assert.equal(g.score[0], 0);
  g.step(DT, W, H); assert.equal(g.score[1], 1, 'one bop per hedgehog');
});

test('a hedgehog only peeking (its cue) cannot be bopped yet', () => {
  players(1); const g = game.create(1);
  let h = null;
  for (let t = 0; t < 10 && !h; t += DT){ g.step(DT, W, H); h = g.hogs.find(x => x.state === 'cue'); }
  const f = faceOf({ ...h, up: 1 }, W, H);
  pose.players[0].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H); assert.equal(g.total, 0);
});

test('the golden hedgehog: every child can bop it once for GOLDEN_PTS', () => {
  players(2); const g = game.create(2);
  let gold = null;
  for (let t = 0; t < 60 && !gold; t += DT){ g.step(DT, W, H); gold = g.hogs.find(x => x.gold && x.state === 'up'); }
  assert.ok(gold, 'a golden hedgehog by 0:60');
  const f = faceOf(gold, W, H);
  pose.players[0].hands.left = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  pose.players[1].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 };
  g.step(DT, W, H); g.step(DT, W, H);
  assert.equal(g.score[0], GOLDEN_PTS); assert.equal(g.score[1], GOLDEN_PTS);
  assert.ok(g.summary(2).includes('golden'));
});

test('the party: more than one hedgehog at once after the finale starts', () => {
  players(1); const g = game.create(1); run(g, FINALE + 4);
  assert.ok(g.hogs.filter(h => h.state !== 'duck').length >= 2);
});

test('a child alone who bops every hedgehog scores well; results are colour rows; one child has no winner', () => {
  players(1); const g = game.create(1);
  for (let t = 0; t < ROUND; t += DT){
    const h = g.hogs.find(x => x.state === 'up' && !x.hitBy.has(0));
    if (h){ const f = faceOf(h, W, H); pose.players[0].hands.right = { x: f.x, y: f.y, vx: 0, vy: 0, speed: 0 }; }
    else pose.players[0].hands.right = { x: 0.98, y: 0.99, vx: 0, vy: 0, speed: 0 };
    g.step(DT, W, H);
  }
  assert.ok(g.total >= 25, 'bops: ' + g.total);
  assert.equal(g.tally().length, 1); assert.equal(g.winner(), null);
});

test('every stage draws without throwing (no pictures in Node: the code fallbacks)', () => {
  for (const n of [1, 4]){
    players(n); const g = game.create(n), c = canvas();
    for (let t = 0; t < ROUND + 1; t += 0.5){ run(g, 0.5); g.draw(c, W, H); }
    assert.ok(LIFE.cue > 1);
  }
});
