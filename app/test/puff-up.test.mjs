/* Puff Up: a balloon pumping race. The plan meets the pacing rules; one squat is one puff, however long it is held; a full balloon lifts its Cubo, scores and comes back as a
   bigger one; rainbow air is two puffs; the giants are worth two and keep the air already in; standing still loses nothing, and everyone flies at the end; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, ROUND, NEEDS, GIANT, GIANT_AT, CELEBRATE_AT, RAINBOWS, FLY, needOf, sizeOf } from '../src/games/puff-up/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n children standing in a row */
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => Object.assign(p, { present: i < n, centre: { x: (i + 0.5) / Math.max(1, n), y: 0.5 }, scale: 0.3, lm: null }));
}
const squat = (i, on = true) => { pose.players[i].centre.y = on ? 0.58 : 0.5; };
const run = (g, secs, each = () => {}) => { for (const end = g.t + secs - 1e-9; g.t < end;){ each(g); g.step(DT, W, H); } return g; };
const puffs = (g, i, n) => { for (let k = 0; k < n; k++){ squat(i); run(g, 0.3); squat(i, false); run(g, 0.3); } return g; };
/* a child who squats once a second */
const steady = (i) => (g) => squat(i, g.t % 1 < 0.5);

test('a test game: 90 s, one move, the whole body, no move card or words in play', () => {
  assert.ok(LABS.some(g => g.id === 'puff-up') && !GAMES.some(g => g.id === 'puff-up'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.deepEqual(game.moves, ['squat']); assert.equal(game.noHands, true);
  const g = game.create(2); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'squat');
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('one squat is one puff, however long it is held', () => {
  players(1); const g = run(game.create(1), 1);
  squat(0); run(g, 2); assert.equal(g.kids[0].air, 1);
  squat(0, false); run(g, 0.5); squat(0); run(g, 0.3); assert.equal(g.kids[0].air, 2);
});

test('a full balloon scores and lifts its own Cubo, pops, and the next one is bigger and takes more puffs', () => {
  players(2); const g = run(game.create(2), 1);
  puffs(g, 0, NEEDS[0]);
  assert.deepEqual(g.score.slice(0, 2), [1, 0]); assert.ok(g.kids[0].fly >= 0); assert.equal(g.kids[1].fly, -1);
  run(g, 1); assert.ok(g._lift(g.kids[0]) > 0 && g._lift(g.kids[1]) === 0);
  run(g, FLY.land); assert.equal(g.kids[0].fly, -1); assert.equal(g.kids[0].air, 0);
  puffs(g, 0, NEEDS[0]); assert.equal(g.score[0], 1); puffs(g, 0, 1); assert.equal(g.score[0], 2);
  for (let n = 1; n < NEEDS.length; n++) assert.ok(needOf(n) > needOf(n - 1) && sizeOf(n) > sizeOf(n - 1));
  assert.ok(sizeOf(0, true) > sizeOf(NEEDS.length - 1));
});

test('rainbow air is two puffs a squat', () => {
  players(1); const g = run(game.create(1), RAINBOWS[0] + 0.5);
  puffs(g, 0, 1); assert.equal(g.kids[0].air, 2);
});

test('a balloon keeps its share of air when it turns giant, and a giant is worth two', () => {
  players(1); const g = run(game.create(1), GIANT_AT - 2);
  puffs(g, 0, 2); run(g, 1); assert.equal(g.kids[0].giant, true); assert.equal(g.kids[0].air, Math.floor(2 / NEEDS[0] * GIANT));
  puffs(g, 0, GIANT - g.kids[0].air); assert.equal(g.score[0], 2);
});

test('a child who stands still loses nothing and still flies at the end, without scoring; the best pumper wins', () => {
  players(2); const g = run(game.create(2), CELEBRATE_AT + 1, steady(0));
  assert.ok(g.kids[1].fly > 0); run(g, 2, steady(0));
  assert.equal(g.over, true); assert.equal(g.score[1], 0); assert.ok(g.score[0] >= 5); assert.equal(g.winner(), 0);
  assert.deepEqual(g.tally().map(r => [r.value, r.color]), [[g.score[0], PLAYER_COLORS[0]], [0, PLAYER_COLORS[1]]]);
  g.holdStep(DT, W, H); assert.ok(g.kids[0].fly > 0 || g.kids[0].popped);
});

test('the same number of balloons is a tie, and a child alone has no winner', () => {
  players(2); const g = run(game.create(2), 1); g.score[0] = g.score[1] = 3; assert.equal(g.winner(), -1);
  players(1); assert.equal(run(game.create(1), 1).winner(), null);
});

test('places go left to right as the children stand, and one who steps out keeps theirs', () => {
  players(3); pose.players[0].centre.x = 0.9; const g = run(game.create(3), 1);
  assert.deepEqual(g.order, [1, 2, 0]);
  pose.players[1].present = false; run(g, 3); assert.deepEqual(g.order, [1, 2, 0]);
});

test('with the mouse a click is a puff', () => {
  players(1); pose.mouse.active = true; const g = run(game.create(1), 1);
  pose.mouse.clicks++; run(g, 0.5); assert.equal(g.kids[0].air, 1);
  pose.mouse.active = false;
});

test('it draws at every moment with the save stack balanced', () => {
  const st = { depth: 0, min: 0 }, c = new Proxy(() => c, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; } : k === 'restore' ? () => { st.min = Math.min(st.min, --st.depth); } : () => c, set: () => true, apply: () => c });
  players(4); const g = game.create(4); g.draw(c, W, H); g.startStep(DT, W, H);
  run(g, ROUND, (g) => { steady(0)(g); if (Math.round(g.t / DT) % 15 === 0) g.draw(c, W, H); });
  g.finish(W, H); g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H);
  assert.deepEqual(st, { depth: 0, min: 0 });
});
