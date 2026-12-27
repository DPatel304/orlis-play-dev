/* Basketball Shootout: everyone shoots hoops at once. The plan meets the pacing rules; hands up is one shot, however long they stay up; every shot goes in while the hoops stand
   still and a gliding hoop has to be timed; golden balls are worth two; a miss costs nothing; a ball on its way in as the time runs out counts; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, ROUND, GOLD, GLIDES, RELOAD, goldAt, glideAt } from '../src/games/basketball-shootout/game.js';
import { layout } from '../src/games/basketball-shootout/art.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* n children standing in a row, hands down */
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => {
    const x = (i + 0.5) / Math.max(1, n), lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })); lm[0].y = 0.3;
    Object.assign(p, { present: i < n, centre: { x, y: 0.5 }, scale: 0.3, lm: i < n ? lm : null });
  });
}
const hands = (i, up, both = true) => { for (const w of both ? [15, 16] : [16]) pose.players[i].lm[w].y = up ? 0.15 : 0.5; };
const run = (g, secs, each = () => {}) => { for (const end = g.t + secs - 1e-9; g.t < end;){ each(g); g.step(DT, W, H); } return g; };
const shoot = (g, i, n = 1) => { for (let k = 0; k < n; k++){ hands(i, true); run(g, 0.3); hands(i, false); run(g, 0.3); } return g; };
const at = (n, t) => { players(n); return run(game.create(n), t); };
/* a child who shoots once a second */
const steady = (i) => (g) => hands(i, g.t % 1 < 0.4);

test('a test game: 90 s, one move, the whole body, no move card or words in play', () => {
  assert.ok(LABS.some(g => g.id === 'basketball-shootout') && !GAMES.some(g => g.id === 'basketball-shootout'));
  assert.equal(game.secs, 90); assert.deepEqual(game.moves, ['lift']); assert.equal(game.noHands, true);
  const g = game.create(2); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'lift');
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('hands up is one shot, however long they stay up; one hand is enough, and lowering them brings the next ball', () => {
  const g = at(1, 1); hands(0, true); run(g, 2); assert.equal(g.shots[0], 1); assert.equal(g.score[0], 1);
  hands(0, false); run(g, 0.4); hands(0, true, false); run(g, 0.2); assert.equal(g.shots[0], 2);
});

test('a hand the camera loses for a frame is not a second shot, and nobody shoots faster than the balls come', () => {
  const g = at(1, 1); hands(0, true); run(g, 0.6);
  for (const w of [15, 16]) pose.players[0].lm[w].v = 0; run(g, DT); for (const w of [15, 16]) pose.players[0].lm[w].v = 1; run(g, 0.5); assert.equal(g.shots[0], 1);
  hands(0, false); run(g, 0.5); const from = g.shots[0]; let k = 0;
  run(g, 5, () => hands(0, (k++ >> 2) % 2)); assert.ok(g.shots[0] - from <= 5 / RELOAD + 1);
});

test('every shot goes in while the hoops stand still, and only for the child who shot it', () => {
  const g = shoot(at(2, 1), 0, 8); run(g, 1.5); assert.deepEqual(g.score.slice(0, 2), [8, 0]);
});

test('a gliding hoop has to be timed: straight under it goes in, far to the side bounces off and costs nothing', () => {
  const [{ from, secs }] = GLIDES, lands = 0.95;
  const middle = at(1, from + secs - lands), before = middle.score[0]; shoot(middle, 0); run(middle, 1.5); assert.equal(middle.score[0], before + 1);
  const side = at(1, from + secs * 1.25 - lands); shoot(side, 0); run(side, 1.5); assert.equal(side.shots[0], 1); assert.equal(side.score[0], 0);
  run(side, 2); assert.equal(side.balls.length, 0, 'and the ball is gone');
});

test('the hoops only ever glide inside their times, in step, and stay on the screen; the golden balls always find them still', () => {
  for (let t = 0; t <= ROUND; t += 0.1){ assert.ok(Math.abs(glideAt(t)) <= 1); if (goldAt(t)) assert.equal(glideAt(t), 0); }
  for (const n of [1, 2, 3, 4]){ const L = layout(W, H, n), rim = L.half + L.sway; assert.ok(L.x(0) - rim > 0 && L.x(n - 1) + rim < W); if (n > 1) assert.ok(L.x(1) - L.x(0) > L.hoop * 0.47, 'no two hoops touch'); }
});

test('a golden ball is worth two', () => { const g = at(1, GOLD[0][0] + 0.2); shoot(g, 0); run(g, 1.5); assert.equal(g.score[0], 2); });

test('a ball on its way in as the time runs out counts, once; nothing thrown after that does', () => {
  const g = at(2, ROUND - 0.4); hands(0, true); run(g, 0.5); assert.equal(g.over, true); assert.equal(g.score[0], 0);
  g.finish(W, H); assert.equal(g.score[0], 2); hands(0, false);
  for (let t = 0; t < 2.5; t += DT){ hands(1, t > 1); g.holdStep(DT, W, H); }
  assert.deepEqual(g.score.slice(0, 2), [2, 0]);
});

test('the most points wins; a tie is nobody; a child who never shoots loses nothing; a child alone just has a score', () => {
  players(2); const g = run(game.create(2), ROUND, steady(0)); assert.equal(g.winner(), 0); assert.equal(g.score[1], 0);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]); g.score[1] = g.score[0]; assert.equal(g.winner(), -1);
  assert.equal(at(1, 1).winner(), null);
});

test('children coming and going keep their places and their points', () => {
  const g = shoot(at(3, 1), 1, 2); run(g, 1.5); const x = g.kids[1].x;
  pose.players[1].present = false; run(g, 2); pose.players[1].present = true; pose.players[1].centre.x = 0.95; run(g, 1); assert.equal(g.kids[1].x, x); assert.equal(g.score[1], 2);
});

test('the mouse can play it: a click is a shot', () => {
  players(1); pose.mouse.active = true; const g = run(game.create(1), 1);
  for (let k = 0; k < 3; k++){ pose.mouse.clicks++; run(g, 0.7); } run(g, 1); assert.equal(g.score[0], 3); pose.mouse.active = false;
});

test('it draws at every stage with the save stack balanced', () => {
  const st = { depth: 0, min: 0 }, c = new Proxy(() => c, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; } : k === 'restore' ? () => { st.min = Math.min(st.min, --st.depth); } : () => c, set: () => true, apply: () => c });
  players(4); const g = game.create(4); g.draw(c, W, H); g.startStep(DT, W, H);
  for (const t of [2, 14, 27, 35, 47, 76, 88]){ run(g, t - g.t, steady(1)); g.draw(c, W, H); }
  g.resultsView(true); g.draw(c, W, H); assert.deepEqual(st, { depth: 0, min: 0 });
});
