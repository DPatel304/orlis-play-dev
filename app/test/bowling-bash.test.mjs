/* Bowling Bash, in first person: everyone bowls at once on a lane of their own. The plan meets the pacing rules; an arm that hangs and swings up is one ball, either arm, any size of child; the pins fall
   as real ones do; a strike, a spare and what they pay; the level goes up and down with how each child does; giant balls and golden pins come to everybody; a miss costs nothing; a ball on its way as
   the time runs out counts; a child the camera loses keeps their ball; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, ROUND, GOLD, GIANTS, GLIDE, TOP, PAYS, STRIKE, SPARE, RAILS, OWN, glideAt } from '../src/games/bowling-bash/game.js';
import { again, BALL, GIANT, GUTTER, HALF, LONG, project, rack, run as roll, SPOTS, still } from '../src/games/bowling-bash/lane.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, A = 16 / 9;
/* child i's arm n (0 left, 1 right) from the middle of their shoulders, in torso lengths; T: how long theirs is in the picture; by: a step to the side */
function arm(i, n, up, side = 0, T = 0.13, by = 0){
  const { lm, centre } = pose.players[i], x = centre.x + by * T / A, s = n ? 1 : -1, at = (dx, y) => ({ x: x + dx * T / A, y: 0.4 - y * T, v: 1 });
  Object.assign(lm[11 + n], at(s * 0.34, 0)); Object.assign(lm[15 + n], at(s * 0.26 + side, up)); Object.assign(lm[13 + n], lm[15 + n]);
}
function players(n, T = 0.13){
  pose.mouse.active = false; pose.mouse.clicks = 0; pose.admit = null;
  pose.players.forEach((p, i) => {
    Object.assign(p, { present: i < n, centre: { x: (i + 0.5) / Math.max(1, n), y: 0.5 }, scale: T * 2.4, lm: i < n ? Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 1 })) : null });
    if (i < n) for (const k of [0, 1]) arm(i, k, -1, 0, T);
  });
}
const run = (g, secs, each = () => {}) => { for (const end = g.t + secs - 1e-9; g.t < end;){ each(g); g.step(DT, W, H); } return g; };
/* a swing of a quarter of a second */
const swing = (g, i, { n = 1, side = 0, T = 0.13, by = 0 } = {}) => { for (let k = 1; k <= 8; k++){ arm(i, n, -1 + k * 0.14, side, T, by); g.step(DT, W, H); } arm(i, n, -1, 0, T, by); return g; };
const at = (n, t, level = 0) => { players(n); const g = game.create(n); g.t = t - 0.5; for (const k of g.kids) k.level = level; return run(g, 0.5); };
const bowler = (i, side = 0) => (g) => arm(i, 1, -1 + clampUp(g.t % 1.6), side), clampUp = (u) => u < 0.3 ? u / 0.3 * 1.1 : 0;
/* a ball sent at x (m from the middle, at the front pin): how many go down */
const down = (x, v = 6.4, o = {}) => { const L = { pins: rack(), off: 0, bumpers: true, ball: { x: 0, y: BALL, z: 0, vx: x * v / LONG, vz: v, r: BALL, bend: 0, ...o } }; for (let t = 0; t < 6 && !still(L); t += DT) roll(L, DT); assert.ok(still(L), 'it comes to rest'); return L.pins.filter(p => p.down).length; };

test('a test game: 90 s, one move, the whole body, no words or move card in play', () => {
  assert.ok(LABS.some(g => g.id === 'bowling-bash') && !GAMES.some(g => g.id === 'bowling-bash'));
  assert.equal(game.secs, 90); assert.deepEqual(game.moves, ['bowl']); assert.equal(game.noHands, true);
  const g = game.create(2); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'bowl'); assert.equal(g.needs(0), 'bowl');
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a swing is one ball, with either arm and at any size; an arm that stays up is not another, and hanging or waving arms are none', () => {
  for (const T of [0.07, 0.13, 0.22]) for (const n of [0, 1]){
    players(1, T); const g = run(game.create(1), 1); assert.equal(g.balls[0], 0); swing(g, 0, { n, T }); assert.equal(g.balls[0], 1, `arm ${n}, size ${T}`);
    arm(0, n, 0.2, 0, T); run(g, 5); assert.equal(g.balls[0], 1);
  }
  const g = at(1, 1); arm(0, 1, 0.8); run(g, 0.2); const n = g.balls[0]; run(g, 5, (h) => arm(0, 1, 0.5 + 0.4 * Math.sin(h.t * 9))); assert.equal(g.balls[0], n);
});

test('the pins fall as real ones do: beside the front pin is a strike, dead centre leaves the two corners, the edge takes a few, and a faster ball is no worse', () => {
  assert.equal(down(0.14), 10); assert.equal(down(-0.14), 10); assert.equal(down(0), 8); const edge = down(0.55); assert.ok(edge > 0 && edge < 7);
  for (let x = 0; x < 0.6; x += 0.1) assert.equal(down(x), down(-x), 'the same on both sides'); assert.ok(down(0.14, 7.5) >= down(0.14, 5));
  assert.equal(SPOTS.length, 10); const left = again(rack().map((p, k) => ({ ...p, down: k > 1, x: 9 }))); assert.deepEqual(left.map(p => p.x), SPOTS.slice(0, 2).map(p => p[0]));
});

test('rails keep a ball on the lane; without them it drops in the gutter and takes nothing', () => {
  const go = (bumpers) => { const L = { pins: rack(), off: 0, bumpers, ball: { x: 0, y: BALL, z: 0, vx: 3, vz: 6, r: BALL, bend: 0 } }, heard = new Set(); let far = 0; for (let t = 0; t < 5; t += DT){ roll(L, DT, (w) => heard.add(w)); far = Math.max(far, Math.abs(L.ball?.x || 0)); } return { heard, far, down: L.pins.filter(p => p.down).length }; };
  const rails = go(true), none = go(false); assert.ok(rails.heard.has('rail') && rails.far < HALF && rails.down > 0); assert.ok(none.heard.has('gutter') && none.far <= HALF + GUTTER); assert.equal(none.down, 0);
});

test('a strike pays its pins and ten more, for that child only, and ten new pins drop in; two balls that leave some pay what fell', () => {
  const g = at(2, 1); swing(g, 0); run(g, 3); assert.equal(g.score[0], 10 + STRIKE); assert.equal(g.score[1], 0); assert.equal(g.strikes[0], 1); assert.equal(g.kids[0].level, 1); assert.equal(g.kids[0].lane.pins.length, 10); assert.equal(g.kids[1].level, 0);
  const s = at(1, 1); s.kids[0].lane.pins = s.kids[0].lane.pins.slice(6); s.kids[0].throws = 1; s.kids[0].lane.pins = s.kids[0].lane.pins.slice(0, 1); swing(s, 0); run(s, 3.5); assert.equal(s.score[0], 1 + SPARE, 'a spare'); assert.equal(s.strikes[0], 0);
});

test('a gutter ball costs nothing, and pins left bring the level back one', () => {
  const g = at(1, 1, TOP); for (let k = 0; k < 2; k++){ swing(g, 0, { side: 1.2 }); run(g, 3.5); } assert.equal(g.balls[0], 2); assert.equal(g.score[0], 0); assert.equal(g.kids[0].level, TOP - 1); assert.equal(g.kids[0].lane.pins.length, 10);
});

test('on the first level the ball is helped to the pins; at the top it goes where the arm and the feet send it', () => {
  const sent = (level, o) => { const g = at(1, 1, level); if (o.by) run(g, 0.6, () => { for (const n of [0, 1]) arm(0, n, -1, 0, 0.13, o.by); }); swing(g, 0, o); const b = g.kids[0].lane.ball; return { ...b, end: b.x + b.vx * (LONG - b.z) / b.vz }; };
  assert.ok(Math.abs(sent(0, { side: 0.4 }).end) < 0.3); assert.ok(sent(TOP, { side: 0.4 }).end > 0.35); assert.ok(sent(TOP, { side: -0.4 }).end < -0.35); assert.ok(sent(TOP, { by: 0.4 }).x > 0.15, 'a step to the side moves the ball');
  assert.ok(OWN.every((o, k) => !k || o > OWN[k - 1])); assert.ok(PAYS.every((p, k) => !k || p >= PAYS[k - 1]));
});

test('a lean bends the ball while it rolls, and standing still does not', () => {
  const end = (by) => { const g = at(1, 1, TOP); swing(g, 0); run(g, 0.5, () => { for (const n of [0, 1]) arm(0, n, -1, 0, 0.13, by); }); return g.kids[0].lane.ball.x; };
  assert.ok(end(0.6) > end(0) + 0.05 && end(-0.6) < end(0) - 0.05); assert.ok(Math.abs(end(0.1) - end(0)) < 0.02);
});

test('giant balls and golden pins come to everybody at their time', () => {
  const g = at(2, GIANTS[0][0] + 0.2); swing(g, 0); swing(g, 1); assert.deepEqual([0, 1].map(i => g.kids[i].lane.ball.r), [GIANT, GIANT]);
  const h = at(1, GOLD[0][0] + 0.1); swing(h, 0); run(h, 3); assert.equal(h.score[0], (10 + STRIKE) * 2);
});

test('the pins slide smoothly, for all of them for a while and always higher up, and stay on the lane', () => {
  for (let level = 0; level <= TOP; level++) for (let t = 0; t < ROUND; t += DT){ assert.ok(Math.abs(glideAt(t, level)) <= GUTTER + 0.02); assert.ok(Math.abs(glideAt(t + DT, level) - glideAt(t, level)) < 0.03); if (level <= RAILS && (t < GLIDE[0] || t > GLIDE[1])) assert.equal(Math.abs(glideAt(t, level)), 0); }
});

test('a ball on its way as the time runs out counts, once; nothing thrown after that does', () => {
  const g = at(1, ROUND - 0.4); swing(g, 0); run(g, 0.2); assert.equal(g.over, true); assert.equal(g.score[0], 0); g.finish(W, H); const won = g.score[0]; assert.ok(won > 0);
  for (let t = 0; t < 4; t += DT){ arm(0, 1, t % 1 < 0.3 ? 0.1 : -1); g.holdStep(DT, W, H); } assert.equal(g.score[0], won);
});

test('the most points wins; a tie is nobody; a child who never bowls loses nothing; a child alone just has a score', () => {
  players(2); const g = run(game.create(2), ROUND, bowler(0)); assert.ok(g.balls[0] > 15); assert.equal(g.winner(), 0); assert.equal(g.score[1], 0);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]); g.score[1] = g.score[0]; assert.equal(g.winner(), -1); assert.equal(at(1, 1).winner(), null);
});

test('a child the camera loses keeps their place, points and ball; only who joined has a lane', () => {
  const g = at(3, 1); swing(g, 1); run(g, 3); const { x } = g.spot(1, 0, 0, 0), won = g.score[1]; pose.players[1].present = false; run(g, 2); assert.equal(g.spot(1, 0, 0, 0).x, x); assert.equal(g.score[1], won); assert.ok(g._ready(g.kids[1]));
  players(1); pose.admit = new Set([0]); const h = run(game.create(4), 0.5); pose.admit = null; assert.equal(h.players, 1); assert.equal(h.seats().length, 1);
});

test('the lanes fit side by side, their pins on the screen and clear of the faces and the clock', () => {
  for (const n of [1, 2, 3, 4]) for (let s = 0; s < n; s++){
    const l = project(W, H, n, s, -HALF - GUTTER, 0, 0), r = project(W, H, n, s, HALF + GUTTER, 0, 0), top = project(W, H, n, s, 0, 0.66, LONG + 1);
    assert.ok(l.x >= W * s / n - 1 && r.x <= W * (s + 1) / n + 1, `${n} playing, lane ${s}`); assert.ok(top.y > H * 0.22 && l.y < H);
  }
});

test('the mouse can play: a click is a ball', () => {
  players(1); Object.assign(pose.mouse, { active: true, x: 0.5 }); const g = run(game.create(1), 1); for (let k = 0; k < 2; k++){ pose.mouse.clicks++; run(g, 3.5); } assert.equal(g.balls[0], 2); assert.ok(g.score[0] > 5); pose.mouse.active = false;
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n); g.draw(c, W, H); g.startStep(DT, W, H); for (const t of [2, 14, 27, 55, 80, 89]){ run(g, t - g.t, bowler(0)); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});
