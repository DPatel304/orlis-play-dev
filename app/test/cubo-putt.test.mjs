/* Cubo Putt: the plan meets the pacing rules; a putt is read the same for a small child and a grown-up, from either side, and drawing slowly back is none; further back rolls further; the same putt always ends
   the same; rails, sails and the crab send a ball back; one putt is three points, gold counts double; a miss costs nothing; everybody putts at once; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game from '../src/games/cubo-putt/game.js';
import { BALL, CELEBRATE, cupAt, FINALE, GOLD, groundAt, HALF, HOLES, knock, project, roll, ROUND, SAILS, sailOff, speedFor, timeline } from '../src/games/cubo-putt/course.js';
import { handsAway, newPutter, putterStep } from '../src/games/cubo-putt/swing.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* child i of n, their hands drawn `away` torso lengths to one side, leaning by `lean` shoulder widths */
function stand(i, n, { size = 0.15, away = 0, lean = 0 } = {}){
  const x = (i + 0.5) / n, at = (dx, dy) => ({ x: x + dx * size * H / W, y: 0.4 + dy * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0)), tip = lean * 0.68;
  lm[11] = at(-0.34 + tip, 0); lm[12] = at(0.34 + tip, 0); lm[23] = at(-0.25, 1); lm[24] = at(0.25, 1);
  const y = Math.sqrt(Math.max(0, 1 - away * away)), hand = (d) => ({ ...at(tip + away + d, y), vx: 0, vy: 0, speed: 0 });
  Object.assign(pose.players[i], { present: true, centre: { x, y: 0.5 }, scale: size * 2.4, lm, clm: null, hands: { left: hand(-0.05), right: hand(0.05) } });
}
function players(n, o){ pose.mouse.active = false; pose.mouse.clicks = 0; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, o); }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* a child who leans till the line is right, draws back as far as it takes, and swings through */
const golfer = (i, n, size = 0.15) => { let s = 0, far = 0; return (g) => {
  const w = g.wantFor(i); if (!w && s >= 0){ s = 0; return stand(i, n, { size }); }
  if (s >= 0 && s < 0.001 && Math.abs(w.turn) > 0.03) return stand(i, n, { size, lean: Math.sign(w.turn) * 0.3 });
  if (!s) far = 0.26 + 0.59 * w.power; s += DT; if (s > 0.9) s = -0.5; if (s < 0 && s > -DT * 1.5) s = 0;
  stand(i, n, { size, away: s > 0.7 || s < 0 ? 0.1 : -Math.min(far, s * 3) });
}; };
const send = (h, x, y, vx, vy, o = {}, at = h.from + 3) => { const b = { i: 0, x: h.x + x, y, vx, vy }; for (let t = 0; t < 9 && !b.done; t += DT) roll(b, h, DT, at + t, o); return b; };

test('a test game: 90 s, two moves, the whole body', () => {
  assert.ok(LABS.some(g => g.id === 'cubo-putt') && !GAMES.some(g => g.id === 'cubo-putt'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.deepEqual(game.create(1).howTo().steps.map(s => s.move), game.moves); assert.equal(game.noHands, true);
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a putt is read the same at any size and from either side; drawing slowly back is none, and hanging hands are none', () => {
  const swing = (path, size) => { const s = newPutter(); let got = null; for (let t = 0; t < path.length; t++){ stand(0, 1, { size, away: path[t] }); const p = putterStep(s, handsAway(pose.players[0]), DT); if (p != null) got = p; } return got; };
  const ramp = (a, b, secs) => Array.from({ length: Math.round(secs / DT) }, (_, k, n = Math.round(secs / DT)) => a + (b - a) * (k + 1) / n), still = Array(20).fill(0);
  const putt = (far) => [...still, ...ramp(0, far, 0.4), ...Array(30).fill(far), ...ramp(far, -far * 0.6, 0.25)];
  const powers = [0.09, 0.15, 0.25].flatMap(size => [-0.6, 0.6].map(far => swing(putt(far), size)));
  for (const p of powers) assert.ok(Math.abs(p - powers[0]) < 0.02 && p > 0.4 && p < 0.7, powers.join());
  assert.ok(swing(putt(0.85), 0.15) > 0.95 && swing(putt(0.35), 0.15) < 0.25);
  assert.equal(swing([...still, ...ramp(0, 0.6, 0.4), ...ramp(0.6, 0, 3)], 0.15), null); assert.equal(swing([...still, ...ramp(0, 0.15, 0.3), ...ramp(0.15, 0, 0.2)], 0.15), null);
});

test('a harder putt rolls further, the same putt always ends the same, and no ball leaves its green', () => {
  const h = { ...HOLES[0], cup: [99, 99] }, far = (m) => send(h, 0, 0, 0, speedFor(m)).y; assert.ok(Math.abs(far(3) - 3) < 0.15 && far(6) > far(3) + 2.5); assert.equal(far(5), far(5));
  for (const o of HOLES) for (let k = 0; k < 24; k++){ const b = send(o, (k % 4 - 1.5) * 1.6, 0, Math.sin(k) * 8, Math.cos(k) * 8); assert.ok(b.done && Math.abs(b.x - o.x) < HALF && b.y > -0.9 && b.y < o.end, `${o.n} ${k}: ${JSON.stringify(b)}`); }
});

test('straight at the first cup is in, and a hole is in reach of every tee', () => {
  assert.equal(send(HOLES[0], 0, 0, 0, speedFor(7.5)).done, 'in'); assert.equal(send(HOLES[0], 2, 0, 0, speedFor(7.5)).done, 'stop');
  assert.equal(send(HOLES[3], 0, 0, 0, speedFor(8)).done, 'in'); assert.ok(send(HOLES[3], 0, 0, 0, speedFor(5.6)).y < 5, 'too soft for the hill: it rolls back');
});

test('a sail in the gate and the crab send a ball back; an open gate lets it by', () => {
  const h = HOLES[2], when = (ok) => { let t = h.from + 3; while (!ok(sailOff(t + 0.62))) t += DT; return t; }, v = speedFor(12), heard = [];
  const shut = send(h, 0, 0, 0, v, { tell: (w) => heard.push(w) }, when(o => o < 0.05)); assert.ok(heard.includes('sail') && shut.y < SAILS.y, JSON.stringify([shut, heard]));
  assert.ok(send(h, 0, 0, 0, v, {}, when(o => o > 0.7)).y > SAILS.y);
  const hit = []; send(h, 0, 0, 0, v, { crab: { x: h.x, y: 2.7 }, tell: (w) => hit.push(w) }); assert.ok(hit.includes('crab'));
});

test('two balls that meet knock on', () => {
  const a = { x: 0, y: 0, vx: 0, vy: 3 }, b = { x: 0, y: BALL * 1.9, vx: 0, vy: 0 }; assert.ok(knock(a, b)); assert.ok(b.vy > 2.9 && a.vy < 0.1);
});

test('the camera: a spot on the felt and back again', () => {
  for (const [x, y] of [[0, 0], [2.5, 7], [-3, 3]]){ const p = project(W, H, 0, x, y), q = groundAt(W, H, 0, p.x, p.y); assert.ok(p.x > 0 && p.x < W && p.y > H * 0.15 && p.y < H); assert.ok(Math.hypot(q.x - x, q.y - y) < 1e-6); }
});

test('children who putt score on every green, at any size and however many play; nobody waits for anybody', () => {
  for (const [n, size] of [[1, 0.1], [2, 0.2], [4, 0.12]]){
    players(n, { size }); const all = Array.from({ length: n }, (_, i) => golfer(i, n, size)), got = []; let was = 0;
    const g = run(game.create(n), ROUND + DT, (h) => { all.forEach(f => f(h)); const sum = h.score.reduce((a, b) => a + b, 0); if (sum > was){ was = sum; got.push(h.hole.n); } });
    assert.ok([0, 1, 2, 3, 4].every(k => got.includes(k)), `${n} playing: ${got}`); for (let i = 0; i < n; i++) assert.ok(g.score[i] >= 6 && g.kids[i].putts >= 12, `${n} playing, child ${i}: ${g.score[i]} points, ${g.kids[i].putts} putts`);
    assert.equal(g.over, true);
  }
});

test('in with one putt is three points, with two it is two; gold counts double; and a new ball comes', () => {
  const holed = (putts, gold) => { players(1); const g = run(game.create(1), 1), k = g.kids[0]; k.ball.putts = putts - 1; k.ball.gold = gold; g.putt(k, 0.55); run(g, 6); assert.ok(k.ball && k.ball.tee, 'a new ball'); return g.score[0]; };
  assert.deepEqual([holed(1), holed(2), holed(3), holed(5), holed(1, true)], [3, 2, 1, 1, 6]);
});

test('a miss costs nothing: the Cubo goes to the ball and is pointed at the cup', () => {
  players(1); const g = run(game.create(1), 1), k = g.kids[0]; k.aim = 0.6; g.putt(k, 0.3); run(g, 5);
  assert.equal(g.score[0], 0); assert.ok(k.ball.y > 1 && g.ready(k)); const [x, y] = cupAt(g.hole, g.t); assert.ok(Math.abs(k.aim - Math.atan2(x - k.ball.x, y - k.ball.y)) < 1e-6);
});

test('hands that hang never putt; everybody goes on to the next green by the clock; every ball in the finale is gold', () => {
  players(2); const g = game.create(2); for (const h of HOLES){ run(g, h.from + 2); assert.equal(g.hole.n, h.n); for (const i of [0, 1]) assert.ok(Math.abs(g.kids[i].x - h.x) < HALF, `green ${h.n}`); }
  assert.ok(g.t > FINALE && g.balls.every(b => b.gold)); run(g, ROUND); assert.deepEqual(g.kids.slice(0, 2).map(k => k.putts), [0, 0]); assert.equal(g.winner(), -1);
  const f = run(game.create(1), GOLD[0] + DT * 2); assert.equal(f.kids[0].ball.gold, true); assert.ok(CELEBRATE < ROUND);
});

test('the most points win; a child alone has no winner; one who left is not lost', () => {
  players(3); const g = run(game.create(3), 2); g.score = [2, 9, 4, 0]; pose.players[1].present = false; run(g, 4); assert.equal(g.winner(), 1); assert.deepEqual(g.tally().map(r => r.color), PLAYER_COLORS.slice(0, 3));
  players(1); assert.equal(run(game.create(1), 1).winner(), null);
});

test('with the mouse a click putts to where the pointer is', () => {
  players(1); pose.mouse.active = true; const g = run(game.create(1), 1), [x, y] = cupAt(g.hole, 0), p = project(W, H, g.camX, x, y + 0.5); Object.assign(pose.mouse, { x: p.x / W, y: p.y / H }); run(g, 1.2); pose.mouse.clicks++; run(g, 5);
  pose.mouse.active = false; assert.equal(g.score[0], 3);
});

test('the lesson: a straight putt first, then a cup to lean for; and help for whoever has not done a move', () => {
  players(1); const g = game.create(1); g.teach(0); run(g, 0.1); assert.equal(g.kids[0].aim, 0); assert.ok(Math.abs(g.wantFor(0).turn) < 0.01); g.teach(1); run(g, 0.1); assert.ok(Math.abs(g.wantFor(0).turn) > 0.2);
  const h = run(game.create(1), 5); assert.equal(h.needs(0), 'putt'); h.putt(h.kids[0], 0.5); run(h, 25); assert.equal(h.needs(0), 'lean');
});
