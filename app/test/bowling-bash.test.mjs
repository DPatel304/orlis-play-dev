/* Bowling Bash: one long lane, turns, and a camera that follows the ball. An arm that hangs and swings up is one ball, either arm, any size of child, only on their own turn; the pins fall by where they are
   hit; what a strike and golden pins pay; everybody has the same number of balls and the game ends by itself, with nobody moving too; the camera goes out with the ball and comes back to the next child. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { GOES, STRIKE, WAIT, special, slideAt } from '../src/games/bowling-bash/game.js';
import { BALL, EYE, GIANT, HALF, LINE, project, rack, RACK, run as roll, slide, SPOTS, standing, STOP } from '../src/games/bowling-bash/lane.js';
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
const run = (g, secs, each = () => {}) => { for (const end = g.t + secs - 1e-9; g.t < end && !g.over;){ each(g); g.step(DT, W, H); } return g; };
const swing = (g, i, { n = 1, side = 0, T = 0.13, by = 0 } = {}) => { for (let k = 1; k <= 8; k++){ arm(i, n, -1 + k * 0.14, side, T, by); g.step(DT, W, H); } arm(i, n, -1, 0, T, by); return g; };
const at = (n) => { players(n); return run(game.create(n), 1); };
/* on to the next child's turn */
const back = (g) => { for (let k = 0; k < 400 && g.trip !== 'home'; k++) g.step(DT, W, H); return run(g, 0.5); };
/* a ball sent so that it gets to x (m from the middle) at the front pin: how many go down */
const down = (x, power = 1.15, r = BALL) => { const L = { pins: rack(false), balls: [{ i: 0, x: 0, y: BALL, z: LINE, way: x / (RACK - LINE), vy: 0, vz: 8, top: 19, r, grow: r, power, bend: 0, hits: 0, spin: 0 }] }; for (let t = 0; t < 5; t += DT) roll(L, DT); return 10 - standing(L).length; };

test('a test game in turns, with no clock: one move, the whole body, no words in play', () => {
  assert.ok(LABS.some(g => g.id === 'bowling-bash') && !GAMES.some(g => g.id === 'bowling-bash'));
  assert.equal(game.endless, true); assert.deepEqual(game.moves, ['bowl']); assert.equal(game.noHands, true);
  const g = at(2); assert.equal(g.hud().hideClock, true); assert.equal(g.hud().words, undefined); assert.equal(g.needs(0), 'bowl'); assert.equal(g.needs(1), null, 'only the child whose turn it is is helped');
});

test('a swing is one ball, with either arm and at any size; hanging or waving arms are none', () => {
  for (const T of [0.07, 0.13, 0.22]) for (const n of [0, 1]){ players(1, T); const g = run(game.create(1), 1); assert.equal(g.balls[0], 0); swing(g, 0, { n, T }); assert.equal(g.balls[0], 1, `arm ${n}, size ${T}`); }
  players(1); arm(0, 1, 0.8); const g = run(game.create(1), 5, (h) => arm(0, 1, 0.5 + 0.4 * Math.sin(h.t * 9))); assert.equal(g.balls[0], 0);
});

test('only the child whose turn it is bowls; then it is the next one\'s, with ten new pins', () => {
  const g = at(3); swing(g, 1); assert.deepEqual(g.balls, [0, 0, 0, 0]); swing(g, 0); swing(g, 0); assert.equal(g.balls[0], 1, 'no second ball while the first is rolling');
  back(g); assert.equal(g.up, 1); assert.equal(standing(g.lane).length, 10); assert.equal(g.kids[1].z, LINE); assert.ok(Math.abs(g.kids[0].x) > HALF, 'the one who bowled waits beside the lane'); swing(g, 1); assert.equal(g.balls[1], 1);
});

test('the pins fall by where they are hit: near the middle is a strike, further out fewer, the edge a few; a giant ball takes them all', () => {
  assert.equal(down(0), 10); assert.equal(down(0.3), 10); assert.equal(down(-0.3), 10); const side = down(1.3), edge = down(2.5); assert.ok(side >= 4 && side < 9, `${side}`); assert.ok(edge >= 1 && edge < 6, `${edge}`);
  for (const x of [0, 0.6, 1.3, 2]) assert.equal(down(x), down(-x), 'the same on both sides'); assert.ok(down(1, 1.6, GIANT) >= 8); assert.equal(SPOTS.length, 10);
});

test('the rails keep a ball on the lane', () => {
  const L = { pins: rack(false), balls: [{ i: 0, x: 0, y: BALL, z: LINE, way: 0.3, vy: 0, vz: 8, top: 19, r: BALL, grow: BALL, power: 1, bend: 0, hits: 0, spin: 0 }] }; let far = 0, rail = 0;
  for (let t = 0; t < 2; t += DT){ roll(L, DT, (w) => { rail += w === 'rail'; }); for (const b of L.balls) far = Math.max(far, Math.abs(b.x)); } assert.ok(rail > 0 && far < HALF);
});

test('a strike pays its pins and ten more, for that child only; golden pins pay double', () => {
  const g = at(2); swing(g, 0); run(g, 5); assert.equal(g.score[0], 10 + STRIKE); assert.equal(g.score[1], 0); assert.equal(g.strikes[0], 1);
  const h = at(2); h.round = GOES[2] - 1; assert.equal(h.kind, 'gold'); swing(h, 0); run(h, 5); assert.equal(h.score[0], (10 + STRIKE) * 2);
});

test('every time round is the same for everybody: a giant ball and sliding pins on the way, golden pins last', () => {
  for (const all of GOES.slice(1)){ const list = Array.from({ length: all }, (_, n) => special(n, all)); assert.equal(list.at(-1), 'gold'); assert.equal(list[0], ''); assert.ok(list.includes('giant')); assert.ok(list.slice(0, -1).every(k => k !== 'gold' && k !== undefined)); }
  const g = at(2); g.round = 1; swing(g, 0); assert.equal(g.lane.balls[0].grow, GIANT);
  for (let t = 0; t < 20; t += DT){ const L = { pins: rack(false) }; slide(L, slideAt(t)); assert.ok(L.pins.every(p => Math.abs(p.x) < HALF)); assert.ok(Math.abs(slideAt(t + DT) - slideAt(t)) < 0.05); }
});

test('the ball goes where the arm and the feet send it, with help; a step to the side while it rolls bends it', () => {
  const sent = (o) => { const g = at(1); if (o.by) run(g, 0.6, () => { for (const n of [0, 1]) arm(0, n, -1, 0, 0.13, o.by); }); swing(g, 0, o); const b = g.lane.balls[0]; return b.x + b.way * (RACK - b.z); };
  assert.ok(sent({ side: 0.6 }) > sent({}) + 0.3); assert.ok(sent({ side: -0.5 }) < sent({}) - 0.2); assert.ok(sent({ by: 0.6 }) > sent({}) + 0.2);
  const end = (by) => { const g = at(1); swing(g, 0); run(g, 1.4, () => { for (const n of [0, 1]) arm(0, n, -1, 0, 0.13, by); }); return g.lane.balls[0].x; }; assert.ok(end(0.6) > end(0) + 0.2 && end(-0.6) < end(0) - 0.2);
});

test('the camera races along behind the ball, stops short of the pins, and comes back to the line', () => {
  const g = at(2); assert.equal(g.cam.z, 0); swing(g, 0); let gap = 0, last = 0, far = 0;
  run(g, 3, () => { const b = g.lane.balls[0]; if (b && !b.hits) gap = Math.max(gap, b.z - g.cam.z); assert.ok(g.cam.z >= last - 1e-6 || g.trip !== 'chase', 'it never goes back while it follows'); last = g.cam.z; far = Math.max(far, last); });
  assert.ok(gap < 12, `the ball gets ${gap.toFixed(1)} m ahead`); assert.ok(far > STOP - 0.5 && far <= STOP + 0.01); back(g); assert.ok(Math.abs(g.cam.z) < 0.01 && Math.abs(g.cam.y - EYE) < 0.01);
});

test('everybody has the same number of balls and the game ends by itself, also with nobody moving or a child gone', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = run(game.create(n), 200, (h) => { for (let i = 0; i < n; i++) arm(i, 1, i === h.up && h.trip === 'home' ? Math.min(0.2, -1 + (h.t % 1.4) * 2) : -1); });
    assert.ok(g.over); assert.deepEqual(g.balls.slice(0, n), Array(n).fill(GOES[n])); assert.ok(g.t < 110, `${n} playing: ${g.t.toFixed(0)} s`);
  }
  players(2); const g = run(game.create(2), 12 * (WAIT + 8)); assert.ok(g.over); assert.deepEqual(g.balls.slice(0, 2), [GOES[2], GOES[2]]);
  const h = at(2); pose.players[0].present = false; run(h, 4); assert.equal(h.balls[0], 1, 'a child who is gone has their ball rolled for them');
});

test('the most points wins; a tie is nobody; a child alone just has a score; only who joined plays', () => {
  const g = at(2); swing(g, 0); run(g, 5); assert.equal(g.winner(), 0); assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]); g.score[1] = g.score[0]; assert.equal(g.winner(), -1); assert.equal(at(1).winner(), null);
  players(1); pose.admit = new Set([0]); const h = run(game.create(4), 0.5); pose.admit = null; assert.equal(h.players, 1); assert.equal(h.goes, GOES[1]);
  players(1); const l = run(game.create(2), 1); swing(l, 0); back(l); players(2); run(l, 0.2); assert.equal(l.up, 1, 'a child who comes in late has the next turn');
});

test('the pins and everybody are on the screen: at the line, and when the ball gets there', () => {
  const g = at(4); for (const i of [0, 1, 2, 3]){ const { x, z } = g.kids[i], p = project(W, H, x, 0, z), top = project(W, H, x, 1.3, z); assert.ok(p.x > W * 0.03 && p.x < W * 0.97 && p.y < H && top.y > H * 0.2, `child ${i}`); }
  for (const cam of [undefined, { x: 0, y: EYE, z: STOP }]) for (const [x, z] of SPOTS){ const p = project(W, H, x, 2.3, z, cam); assert.ok(p.x > 0 && p.x < W && p.y > H * 0.15); }
});

test('the mouse can play: a click is a ball', () => {
  players(1); Object.assign(pose.mouse, { active: true, x: 0.33 }); const g = run(game.create(1), 1); for (let k = 0; k < 2; k++){ pose.mouse.clicks++; run(g, 0.1); back(g); } assert.equal(g.balls[0], 2); assert.ok(g.score[0] > 5); pose.mouse.active = false;
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  for (const n of [1, 4]){ players(n); const g = game.create(n); g.draw(c, W, H); g.startStep(DT, W, H); run(g, 1); swing(g, 0); for (let k = 0; k < 9; k++){ run(g, 0.7); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); game.cover(c, W, H); }
  assert.equal(depth, 0);
});
