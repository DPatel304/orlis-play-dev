/* Big Swing: a Labs versus game. Every child bats at once with their own ball in First swings and the finale, and in between two or more take even turns; a swing (River Row's stroke reading) while the ball is in its window is a hit, a swing
   outside it is nothing, no swing is a soft miss that takes nothing away; scores are each child's own; golden balls after 0:50 are worth 3; the lanes never overlap;
   the round meets the pacing rules and every stage draws for one to four players. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, ROUND, STAGES, FINALE, PITCH, PITCHES, POINTS, laneOf, ringOf, kindAt, turnLen, TURN_PITCHES, UP, BENCH, benchSeat } from '../src/games/big-swing.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a body with shoulders `sw` wide and the hands' middle `off` shoulder widths to the side */
function lmFor(cx, sw, off){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 }));
  lm[11] = { x: cx - sw / 2, y: 0.4, v: 1 }; lm[12] = { x: cx + sw / 2, y: 0.4, v: 1 };
  lm[23] = { x: cx - sw / 3, y: 0.7, v: 1 }; lm[24] = { x: cx + sw / 3, y: 0.7, v: 1 };
  lm[15] = { x: cx + off * sw - 0.02, y: 0.55, v: 1 }; lm[16] = { x: cx + off * sw + 0.02, y: 0.55, v: 1 };
  return lm;
}
const SW = 0.12;
function players(n){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.22;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lmFor(x, SW, 0.8) : null;
    p.hands.left = { x, y: 0.55, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x, y: 0.55, vx: 0, vy: 0, speed: 0 };
  });
}
/* run the round to `until`, everyone holding the bat ready (hands to the right), and swinging across when `swing(i, t)` says so */
function run(g, until, swing = () => false){
  while (g.t < until){
    pose.players.forEach((p, i) => { if (i < g.players && p.present) p.lm = lmFor(p.centre.x, SW, swing(i, g.t) ? -0.9 : 0.8); });
    g.step(DT, W, H);
  }
}
/* swing as each ball arrives (a quick sweep across for 0.3 s around its arrival) */
const onTime = (who = () => true) => (i, t) => who(i) && PITCHES.some(T => t >= T - 0.15 + i * PITCH.stagger && t < T + 0.15 + i * PITCH.stagger);
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a Labs game, not on Home, a 90 s versus round with no "!" in its name and no hand dots', () => {
  assert.ok(LABS.some(g => g.id === 'big-swing')); assert.ok(!GAMES.some(g => g.id === 'big-swing'));
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['move', 'versus']);
  assert.ok(!/!/.test(game.name)); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['sweep']);
});

test('the round meets the pacing rules (short round), swinging only', () => {
  const tl = timeline(), r = checkTimeline(tl);
  assert.ok(r.ok !== false && !(r.fails && r.fails.length), JSON.stringify(r.fails || r).slice(0, 400));
  assert.deepEqual(tl.moves, { main: 'sweep', extra: [] });
  assert.ok(tl.moments.filter(m => m.kind === 'action').every(m => m.move === 'sweep'));
  assert.equal(STAGES[3], FINALE);
});

test('a ball comes to every child every 4 s', () => {
  players(4); const g = game.create(4); run(g, 20);
  for (let i = 0; i < 4; i++){ const n = g.hits[i] + g.misses[i] + g.balls.filter(b => b.i === i && b.state === 'fly' && b.tA <= 20).length; assert.ok(n >= 4, `seat ${i}: ${n}`); }
  for (let k = 1; k < PITCHES.length; k++) assert.equal(PITCHES[k] - PITCHES[k - 1], 4);
});

test('a swing in the window is a hit; holding still is a soft miss that takes nothing away', () => {
  players(2); const g = game.create(2); run(g, 24, onTime((i) => i === 0));
  assert.ok(g.hits[0] >= 5, `swinger hit ${g.hits[0]}`); assert.equal(g.misses[0], 0);
  assert.equal(g.hits[1], 0); assert.ok(g.misses[1] >= 5); assert.equal(g.score[1], 0, 'a miss never costs anything');
  assert.equal(g.score[0], g.hits[0] * POINTS.hit, 'before the balloons a hit is 1');
});

test('a swing far from the ball does not count', () => {
  players(1); const g = game.create(1);
  run(g, 24, (i, t) => PITCHES.some(T => t >= T + 1.5 && t < T + 1.8));
  assert.equal(g.hits[0], 0);
});

test('scores are each child\'s own: a child alone scores as much as a child among four; the winner is the top, a tie is -1', () => {
  players(1); const one = game.create(1); run(one, 24, onTime());
  players(4); const four = game.create(4); run(four, 24, onTime((i) => i !== 2));
  assert.equal(one.score[0], four.score[0]);
  assert.equal(four.score[2], 0);
  assert.equal(four.winner(), -1, 'three tied at the top');
  players(4); const g = game.create(4); run(g, 24, onTime((i) => i === 3));
  assert.equal(g.winner(), 3);
  assert.equal(g.tally().length, 4); assert.equal(one.tally().length, 1); assert.equal(one.winner(), null);
});

test('golden balls (3) come after 0:50 and giant ones (3) in the finale; a hit into a balloon is 2', () => {
  assert.equal(kindAt(20, 0), 'ball'); assert.equal(kindAt(55, 2), 'gold'); assert.equal(kindAt(55, 3), 'ball'); assert.equal(kindAt(80, 3), 'giant');
  players(1); const g = game.create(1); run(g, ROUND, onTime());
  assert.ok(g.hits[0] >= 20, `${g.hits[0]} hits`);
  assert.ok(g.score[0] > g.hits[0] * 1.6, `${g.score[0]} points from ${g.hits[0]} hits`);
  assert.ok(g.over);
});

test('the lanes for one to four children never overlap', () => {
  for (const n of [1, 2, 3, 4]){
    const spans = Array.from({ length: n }, (_, k) => { const L = laneOf(k, n), R = ringOf(L, W, H); return [R.x - R.r, L.x * W + L.h * H * 0.3]; });
    for (const [a0, a1] of spans) assert.ok(a0 >= -1 && a1 <= W + 1, `n=${n} lane inside the screen`);
    for (let k = 1; k < n; k++) assert.ok(spans[k][0] >= spans[k - 1][1] - 2, `n=${n}: lane ${k} meets lane ${k - 1}`);
  }
});

test('every stage draws for one to four players, and after the round', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = game.create(n);
    for (const at of [1, 4, 13, 27, 38, 53, 63, 77, 85, 89.9]){ run(g, at, onTime()); g.draw(canvas(), W, H); assert.ok(g.hud()); }
    g.resultsView(true); g.holdStep(0.1); g.draw(canvas(), W, H); g.resultsView(false);
  }
});

/* swing at your own ball as it arrives (whoever is up) */
const atMine = (g, who = () => true) => (i, t) => { if (!who(i)) return false; const b = g.nextBall(i); return !!b && t >= b.tA - 0.15 && t < b.tA + 0.15; };
const ballsIn = (g, i, t0, t1) => g.log.filter(b => b.i === i && b.tA >= t0 && b.tA < t1);
function logged(n){ players(n); const g = game.create(n); g.log = []; const push = g.balls.push.bind(g.balls);
  const wrap = () => { const arr = g.balls; arr.push = (...b) => { g.log.push(...b); return Array.prototype.push.apply(arr, b); }; };
  wrap(); const step = g.step.bind(g); g.step = (...a) => { const before = g.balls; step(...a); if (g.balls !== before) wrap(); }; void push; return g; }

test('taking turns: a turn has up to 3 balls and shares the 12 turn balls out evenly', () => {
  assert.equal(TURN_PITCHES.length, 12); assert.ok(TURN_PITCHES[0] >= STAGES[1] && TURN_PITCHES.at(-1) < FINALE);
  assert.equal(turnLen(2), 3); assert.equal(turnLen(3), 2); assert.equal(turnLen(4), 3);
  assert.equal(turnLen(4, 1), 1); assert.equal(turnLen(2, 5), 3); assert.equal(turnLen(3, 5), 4);
});

test('with two to four children, everyone bats at once at first and in the finale, and in turns in between: the same number of balls and golden balls each', () => {
  for (const n of [2, 3, 4]){
    const g = logged(n); run(g, ROUND, atMine(g));
    for (let i = 0; i < n; i++){
      assert.equal(ballsIn(g, i, 0, STAGES[1]).length, 6, `n=${n} seat ${i}: a ball each pitch in First swings`);
      const turn = ballsIn(g, i, STAGES[1], FINALE);
      assert.equal(turn.length, 12 / n, `n=${n} seat ${i}: ${turn.length} turn balls`);
      assert.equal(turn.filter(b => b.kind === 'gold').length, 12 / n / turnLen(n), `n=${n} seat ${i}: one golden ball a turn`);
      assert.equal(ballsIn(g, i, FINALE, ROUND + 1).length, 4, `n=${n} seat ${i}: every finale ball`);
    }
    for (const T of TURN_PITCHES) assert.equal(g.log.filter(b => b.tA === T).length, 1, `n=${n}: one ball at ${T}`);
    assert.equal(g.winner(), -1, `n=${n}: hitting everything, all tie`);
  }
});

test('only the batter\'s swing counts in turns: a child on the bench swinging gets nothing', () => {
  const g = logged(2); run(g, STAGES[1]);
  const before = [g.score[0], g.score[1], g.hits[1]];
  run(g, FINALE - 1, (i, t) => i === 1 && TURN_PITCHES.some(T => t >= T - 0.15 && t < T + 0.15));
  const mine = ballsIn(g, 1, STAGES[1], FINALE);
  assert.equal(mine.length, 6);
  assert.equal(g.score[0], before[0], 'seat 0 never swung');
  assert.equal(g.hits[1] - before[2], 6, 'seat 1 hit its own six balls and nothing more');
  assert.ok(mine.every(b => b.state === 'hit'));
  assert.equal(g.score[1] - before[1], mine.reduce((a, b) => a + b.pts, 0), 'swinging during the other child\'s turn earned nothing');
});

test('a child who is away when their turn comes is skipped; the others bat', () => {
  const g = logged(3); run(g, STAGES[1] - 3, atMine(g));
  pose.players[1].present = false; run(g, FINALE - 3, atMine(g));
  assert.equal(ballsIn(g, 1, STAGES[1], FINALE).length, 0);
  assert.equal(ballsIn(g, 0, STAGES[1], FINALE).length + ballsIn(g, 2, STAGES[1], FINALE).length, TURN_PITCHES.filter(T => T < FINALE - 3 + PITCH.fly + 0.01).length);
});

test('the batter\'s spot and its ring stay clear of the bench and inside the screen', () => {
  const R = ringOf(UP, W, H);
  assert.ok(R.x - R.r > 0);
  assert.ok(UP.x * W + UP.h * H * 0.3 < BENCH.x0 * W, 'the batter is left of the bench');
  assert.ok(BENCH.x1 <= 1);
  for (const m of [1, 2, 3]) for (let k = 0; k < m; k++){ const b = benchSeat(k, m); assert.ok((b.x - b.h * 0.3 * 9 / 16) * W > UP.x * W + UP.h * H * 0.3, `bench seat ${k} of ${m} clear of the batter`); assert.ok(b.x + b.h * 0.15 <= 1); }
});
