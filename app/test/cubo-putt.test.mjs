/* Cubo Putt: a putt is read the same for a small child and a grown-up, from either side, and drawing slowly back is none; further back rolls further and the same putt always ends the same; a ball never gets stuck or leaves the green but into
   the stream; each hole's big thing does what it should; all eight can be played; children take turns; fewer putts are more points; nobody can hold the game up; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { MOST, POINTS, WAIT } from '../src/games/cubo-putt/game.js';
import { ahead, floorAt, over, putt, roll } from '../src/games/cubo-putt/course.js';
import { HOLES, jaw } from '../src/games/cubo-putt/holes.js';
import { ARRIVES, arrival, entrance, SECS } from '../src/games/cubo-putt/intro.js';
import { handsAway, newPutter, putterStep } from '../src/games/cubo-putt/swing.js';
import { planPutt } from '../tools/playtest/putt-plan.mjs';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, hole = (name) => HOLES.find(h => h.name === name);
/* child i of n, their hands drawn `away` torso lengths to one side, leaning by `lean` shoulder widths */
function stand(i, n, { size = 0.15, away = 0, lean = 0 } = {}){
  const x = (i + 0.5) / n, at = (dx, dy) => ({ x: x + dx * size * H / W, y: 0.4 + dy * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0)), tip = lean * 0.68;
  lm[11] = at(-0.34 + tip, 0); lm[12] = at(0.34 + tip, 0); lm[23] = at(-0.25, 1); lm[24] = at(0.25, 1);
  const y = Math.sqrt(Math.max(0, 1 - away * away)), hand = (d) => ({ ...at(tip + away + d, y), vx: 0, vy: 0, speed: 0 });
  Object.assign(pose.players[i], { present: true, centre: { x, y: 0.5 }, scale: size * 2.4, lm, clm: null, hands: { left: hand(-0.05), right: hand(0.05) } });
}
function players(n, o){ pose.mouse.active = false; pose.mouse.clicks = 0; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, o); }
const run = (g, secs) => { for (let t = 0; t < secs - 1e-9; t += DT) g.step(DT, W, H); return g; };
const ready = (g) => !g.ball && !g.show && g.rest <= 0 && g.arrive >= ARRIVES && !g.over;
/* one ball to its end: what happened, and where it is */
const send = (h, aim, power, from = h.tee, t = 0) => { const b = putt(power, aim, ...from), heard = []; let u = 0; while (!b.done && u < 30){ roll(b, h, DT, (what) => heard.push(what), t + u); u += DT; } return { ...b, heard, secs: u }; };
/* the whole round, everybody putting as somebody who knows the holes; `off` is how badly (rad) */
function round(n, off = 0){ players(n); const g = run(game.create(n), DT), turns = []; let k = 0; for (let t = 0; t < 3000 && !g.over; t += DT){ if (ready(g)){ const w = planPutt(g.hole, g.kids[g.up], g.now); g.kids[g.up].aim = w.aim + off * Math.sin(++k * 7); turns.push([g.n, g.up]); g.putt(w.power); } g.step(DT, W, H); } return { g, turns }; }

test('a test game with an entrance and no clock, the whole body', () => {
  assert.ok(LABS.some(g => g.id === 'cubo-putt') && !GAMES.some(g => g.id === 'cubo-putt'));
  assert.ok(game.hideClock && game.endless && game.noHands); assert.equal(game.entrance, SECS); assert.equal(game.create(1).hud().hideClock, true);
});

test('a putt is read the same at any size and from either side; drawing slowly back is none, and hanging hands are none', () => {
  const swing = (path, size) => { const s = newPutter(); let got = null; for (const away of path){ stand(0, 1, { size, away }); const p = putterStep(s, handsAway(pose.players[0]), DT); if (p != null) got = p; } return got; };
  const ramp = (a, b, secs) => Array.from({ length: Math.round(secs / DT) }, (_, k, n = Math.round(secs / DT)) => a + (b - a) * (k + 1) / n), still = Array(20).fill(0);
  const swung = (far) => [...still, ...ramp(0, far, 0.4), ...Array(30).fill(far), ...ramp(far, -far * 0.6, 0.25)], powers = [0.09, 0.15, 0.25].flatMap(size => [-0.6, 0.6].map(far => swing(swung(far), size)));
  for (const p of powers) assert.ok(Math.abs(p - powers[0]) < 0.02 && p > 0.4 && p < 0.7, powers.join());
  assert.ok(swing(swung(0.85), 0.15) > 0.95 && swing(swung(0.35), 0.15) < 0.25);
  assert.equal(swing([...still, ...ramp(0, 0.6, 0.4), ...ramp(0.6, 0, 3)], 0.15), null); assert.equal(swing([...still, ...ramp(0, 0.15, 0.3), ...ramp(0.15, 0, 0.2)], 0.15), null);
});

test('eight holes; any putt on any of them comes to an end, on the green, in the cup or in the stream', () => {
  assert.equal(HOLES.length, 8);
  for (const h of HOLES) for (let k = 0; k < 60; k++){ const b = send(h, k * 0.37, 0.1 + 0.9 * (k * 0.618 % 1), h.tee, k * 0.3); assert.ok(b.done === 'in' || b.done === 'stop' && over(h, b.x, b.z) || b.done === 'lost' && h.greens.some(g => g.open), `${h.name} ${k}: ${JSON.stringify(b)}`); }
  assert.deepEqual(send(HOLES[0], 0.1, 0.6), send(HOLES[0], 0.1, 0.6)); assert.ok(send(hole('egg'), 0, 0.15).z > send(hole('egg'), 0, 0.3).z + 1);
});

test('each big thing does what it should', () => {
  const neck = hole('long-neck'); assert.equal(send(neck, 0, 0.8).done, 'in', 'straight between the feet'); assert.ok(send(neck, 0.12, 0.6).heard.includes('post')); for (const [near, far] of [neck.keep]) for (let p = 0.4; p < 0.7; p += 0.01){ const b = send(neck, 0.02, p); assert.ok(b.done === 'in' || b.z > near || b.z < far, 'nothing stays under it'); }
  const stream = hole('stream'), slow = send(stream, 0, 0.53), fast = send(stream, 0, 0.75); assert.ok(slow.heard.includes('fly') && slow.done === 'lost' && fast.heard.includes('land') && fast.z < stream.stream[1]);
  const mouth = hole('mouth'), when = (ok) => { let t = 0; while (!ok(t + 1.1)) t += 0.05; return t; }, shut = send(mouth, 0, 0.7, mouth.tee, when(t => jaw(t) < 0.05)), wide = send(mouth, 0, 0.7, mouth.tee, when(t => jaw(t) > 0.95)); assert.ok(shut.z > mouth.mouth.z && wide.heard.includes('burp') && wide.z < mouth.mouth.out[1]);
  for (const n of ['loop', 'over the back']){ const h = hole(n), soft = send(h, 0, 0.55), hard = send(h, 0, 0.95); assert.ok(soft.heard.includes('ride') && soft.z > h.ride.pts[0][2], `${n}: too soft comes back`); assert.ok(hard.z < h.ride.pts[0][2] - 1, `${n}: ${hard.z}`); }
  const egg = hole('egg'), at = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map(t => send(egg, 0, 0.7, egg.tee, t).heard.includes('post')); assert.ok(at.includes(true) && at.includes(false), 'the egg is in the way, and then it is not');
});

test('the way somebody looks from every tee is a way on, and every hole has ups and downs or something that moves', () => {
  for (const h of HOLES){ const a = ahead(h, ...h.tee); assert.ok(Math.abs(a) < 0.5, `${h.name}: ${a}`); const floors = h.greens.flatMap(g => g.edge.map(([x, z]) => floorAt(h, x, z))); assert.ok(Math.max(...floors) - Math.min(...floors) > 0.3 || h.posts || h.ride || h.mouth, h.name); }
});

test('a whole round: all eight holes, one child alone and four in turns, most holes near par', { timeout: 120000 }, () => {
  for (const n of [1, 4]){
    const { g, turns } = round(n, 0.03); assert.ok(g.over && g.n === 7, `${n}: hole ${g.n + 1}`); const on = (h) => turns.filter(t => t[0] === h).map(t => t[1]);
    for (let h = 0; h < 8; h++){ assert.deepEqual(on(h).slice(0, n), [0, 1, 2, 3].slice(0, n), 'everybody tees off once, left to right'); assert.ok(on(h).length <= n * (HOLES[h].par + 2), `${HOLES[h].name}: ${on(h).length} putts for ${n}`); }
    for (let i = 0; i < n; i++) assert.ok(g.score[i] >= 8 * POINTS[2], g.score.join());
  }
});

test('fewer putts are more points; after the most of them the ball hops in by itself', () => {
  const holed = (putts) => { players(1); const g = run(game.create(1), 1), k = g.kids[0]; k.putts = putts - 1; k.aim = 0; g.putt(0.8); run(g, 6); return g.score[0]; }; assert.deepEqual([1, 2, 3, 5].map(holed), [30, 20, 10, 10]);
  players(1); const g = run(game.create(1), 1); g.kids[0].putts = MOST - 1; g.putt(0.1); run(g, 4); assert.equal(g.score[0], 10); run(g, 6); assert.equal(g.n, 1, 'and on to the next hole');
});

test('a ball in the stream comes back to where it was hit', () => {
  players(1); const g = run(game.create(1), 1); g._tee(3); run(g, ARRIVES + 0.2); g.putt(0.53); run(g, 6); assert.deepEqual([g.kids[0].x, g.kids[0].z, g.kids[0].putts, g.score[0]], [0, -2, 1, 0]); assert.ok(ready(g));
});

test('nobody can hold the game up: one who only stands there, and one who has gone, are helped along', () => {
  players(2); const g = run(game.create(2), 1); assert.equal(g.up, 0); run(g, WAIT); assert.equal(g.kids[0].putts, 1); for (let k = 0; k < 600 && !(g.up === 1 && ready(g)); k++) g.step(DT, W, H); assert.equal(g.up, 1); pose.players[1].present = false; run(g, 3); assert.equal(g.kids[1].putts, 1);
});

test('a lean turns the view and the ball goes there; a swing putts; with the mouse a click does', () => {
  players(1, { lean: 0.4 }); const g = run(game.create(1), 1.5), aim = g.kids[0].aim; assert.ok(Math.abs(aim) > 0.1, `${aim}`);
  for (const away of [0, 0, 0, -0.3, -0.6, -0.6, -0.6, -0.3, 0.1]){ stand(0, 1, { away }); run(g, DT * 2); } assert.equal(g.kids[0].putts, 1); assert.equal(Math.sign(g.ball.vx), Math.sign(aim));
  players(1); pose.mouse.active = true; const m = run(game.create(1), 1); Object.assign(pose.mouse, { x: 0.5, y: 0.53 }); run(m, 0.3); pose.mouse.clicks++; run(m, 0.2); pose.mouse.active = false; assert.equal(m.kids[0].putts, 1);
});

test('the most points win; a child alone has no winner; one who left is not lost', () => {
  players(3); const g = run(game.create(3), 1); g.score = [20, 90, 40, 0]; pose.players[1].present = false; run(g, 1); assert.equal(g.winner(), 1); assert.deepEqual(g.tally().map(r => r.color), PLAYER_COLORS.slice(0, 3)); players(1); assert.equal(run(game.create(1), 1).winner(), null);
});

test('the entrance and every arrival end where play begins', () => {
  players(1); const g = run(game.create(1), 1), home = g._home(), last = entrance(SECS, 1).cam; for (const c of ['x', 'y']) assert.ok(Math.abs(last[c] - home[c]) < 0.3, `${c}: ${last[c]} ${home[c]}`);
  for (const h of HOLES){ const c = arrival(ARRIVES, h, home); assert.ok(Math.hypot(c.x - home.x, c.y - home.y, c.z - home.z) < 1e-6); } assert.equal(entrance(SECS - 0.1, 4).kids.length, 4);
});
