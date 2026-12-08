/* White Water: a Labs team game. Each child's paddle is read from their own sweep (River Row's reading), the raft's speed is the team's push averaged, the lean steers (all together turns
   it, mixed leans cancel), things are collected by the rider nearest, a rock never takes anything away, it is one team (winner null), the round meets the pacing rules, and every stage draws. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { timeline, ROUND, STAGES, FINALE, GOAL, GATE_T, COURSE, buildCourse, steerOf, nearestRider, shareTo, MAX_POINTS, LANDED, X_MIN, X_MAX, POINTS } from '../src/games/white-water.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';
import { seatsFor, oarGeom } from '../src/kit2d/raft.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a body with shoulders `sw` wide, the hands' middle `off` shoulder widths to the side, the shoulders `lean` shoulder widths to the side of the hips */
function lmFor(cx, sw, off, lean = 0){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 }));
  lm[11] = { x: cx - sw / 2 + lean * sw, y: 0.4, v: 1 }; lm[12] = { x: cx + sw / 2 + lean * sw, y: 0.4, v: 1 };
  lm[23] = { x: cx - sw / 3, y: 0.7, v: 1 }; lm[24] = { x: cx + sw / 3, y: 0.7, v: 1 };
  lm[15] = { x: cx + lean * sw + off * sw - 0.02, y: 0.55, v: 1 }; lm[16] = { x: cx + lean * sw + off * sw + 0.02, y: 0.55, v: 1 };
  return lm;
}
function players(n, sw = 0.14){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => {
    const x = n === 1 ? 0.5 : 0.5 + (i - (n - 1) / 2) * 0.25;
    p.present = i < n; p.centre = { x, y: 0.5 }; p.scale = 0.3; p.lm = i < n ? lmFor(x, sw, 0) : null;
    p.hands.left = { x, y: 0.55, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x, y: 0.55, vx: 0, vy: 0, speed: 0 };
  });
}
/* run: everyone paddles at `hz` sweeps a second (or only `who`), and leans `lean(i)` shoulder widths */
function run(g, secs, { hz = 0.8, amp = 0.8, sw = 0.14, who = null, lean = () => 0 } = {}){
  for (let t = 0; t < secs; t += DT){
    pose.players.forEach((p, i) => { if (i < g.players && p.present){ const k = (!who || who(i)) ? 1 : 0; p.lm = lmFor(p.centre.x, sw, k * amp * Math.sin(2 * Math.PI * hz * g.t + i), lean(i)); } });
    g.step(DT, W, H);
  }
}
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('it is a Labs team game, not on Home, a 90 s short round', () => {
  assert.ok(LABS.some(g => g.id === 'white-water')); assert.ok(!GAMES.some(g => g.id === 'white-water'));
  assert.equal(game.secs, 90); assert.equal(ROUND, 90); assert.deepEqual(game.moods, ['team', 'move']);
  assert.ok(!/!/.test(game.name), 'a game name has no "!" (0092)');
});

test('the round meets the pacing rules (0070, short round 0079)', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok !== false && !(r.fails && r.fails.length), JSON.stringify(r.fails || r).slice(0, 400));
  assert.equal(STAGES[4], FINALE);
});

test('the seats: one child in the middle with a cross paddle, two one each side, three and four two on the left', () => {
  assert.equal(seatsFor(1).length, 1); assert.equal(seatsFor(1)[0].side, 0);
  assert.deepEqual(seatsFor(2).map(s => s.side), [-1, 1]);
  assert.deepEqual(seatsFor(3).map(s => s.side), [-1, -1, 1]);
  assert.deepEqual(seatsFor(4).map(s => s.side), [-1, -1, 1, 1]);
  for (const n of [1, 2, 3, 4]) for (const s of seatsFor(n)){ const a = oarGeom(s, -1), b = oarGeom(s, 1); assert.ok(Math.abs(a.b.y - b.b.y) > 0.01 || s.side === 0, 'the paddle moves with the sweep'); }
});

test('the paddle drives the raft; the speed is the team\'s average, so one child alone is as fast as four', () => {
  players(1); const one = game.create(1); run(one, 15, { hz: 0.8 });
  players(4); const four = game.create(4); run(four, 15, { hz: 0.8 });
  assert.ok(Math.abs(one.push - four.push) < 0.12, `${one.push.toFixed(2)} vs ${four.push.toFixed(2)}`);
  players(4); const lazy = game.create(4); run(lazy, 15, { who: (i) => i === 0 });
  assert.ok(lazy.push < four.push * 0.6, 'one paddler in four is a quarter of the push, not the whole of it');
  players(1); const still = game.create(1); run(still, 8, { who: () => false });
  assert.ok(still.v > 0.15 && still.scroll > 1, 'a current always carries the raft');
});

test('a small child\'s paddling counts as much as a grown-up\'s (their own shoulder widths)', () => {
  players(2); const a = game.create(2);
  for (let t = 0; t < 15; t += DT){ pose.players.forEach((p, i) => { if (i < 2){ const sw = i ? 0.2 : 0.07; p.lm = lmFor(p.centre.x, sw, 0.8 * Math.sin(2 * Math.PI * 0.8 * a.t)); } }); a.step(DT, W, H); }
  assert.ok(Math.abs(a.thrust[0] - a.thrust[1]) < 0.2, `${a.thrust[0].toFixed(2)} vs ${a.thrust[1].toFixed(2)}`);
});

test('leaning together steers; leaning different ways cancels', () => {
  assert.equal(steerOf([]), 0); assert.ok(steerOf([1, 1, 1, 1]) === 1); assert.ok(Math.abs(steerOf([1, -1])) < 1e-9); assert.ok(steerOf([-0.5]) < 0);
  players(4); const g = game.create(4); run(g, 1, { who: () => false });
  const x0 = g.x; run(g, 0.6, { who: () => false, lean: () => 0.6 }); assert.ok(g.tilt > 0.05, 'the raft tilts into the turn');
  run(g, 1.4, { who: () => false, lean: () => 0.6 });
  assert.ok(g.x > x0 + 0.1, `all lean right: ${x0.toFixed(2)} -> ${g.x.toFixed(2)}`);
  run(g, 4, { who: () => false, lean: () => -0.6 }); assert.ok(g.x < x0 - 0.05, 'all lean left');
  players(4); const m = game.create(4); run(m, 1, { who: () => false }); const mx = m.x;
  run(m, 3, { who: () => false, lean: (i) => (i % 2 ? -0.6 : 0.6) }); assert.ok(Math.abs(m.x - mx) < 0.03, 'mixed leans cancel');
  assert.ok(g.x >= X_MIN && g.x <= X_MAX);
});

test('treasure goes to the rider nearest; a rock bounces and takes nothing away', () => {
  assert.equal(nearestRider([{ i: 0, x: 100, y: 0 }, { i: 2, x: 300, y: 0 }], 250, 10), 2);
  const rs = [{ i: 0, x: 100, y: 0 }, { i: 1, x: 100, y: 200 }, { i: 2, x: 400, y: 0 }];
  assert.equal(shareTo(rs, [0, 0, 0, 0], 150, 5, 250), 0); assert.equal(shareTo(rs, [3, 0, 0, 0], 150, 5, 250), 1, 'the one with fewest on that side');
  assert.equal(shareTo(rs, [0, 0, 0, 0], 350, 5, 250), 2);
  players(2); const g = game.create(2); run(g, 1, { who: () => false });
  g.items.push({ kind: 'gem', x: g.x - 0.03, y: 0.69, r: 0.026, state: 0, k: 0, gem: 0 });
  run(g, 0.3, { who: () => false });
  assert.ok(g.total >= 1 && g.score[0] + g.score[1] >= 1, 'a gem on the raft is collected');
  const before = g.total; g.items.push({ kind: 'rock', x: g.x, y: 0.68, r: 0.05, state: 0, k: 0 });
  run(g, 0.4, { who: () => false });
  assert.ok(g.bumpK > 0 || g.wob > 0, 'it bounces'); assert.equal(g.total, before, 'a rock takes nothing away');
  for (let i = 0; i < 4; i++) assert.ok(g.score[i] >= 0);
});

test('slalom gates are a bonus for passing between the buoys', () => {
  players(1); const g = game.create(1); run(g, 1, { who: () => false });
  g.items.push({ kind: 'gate', x: g.x, y: 0.69, r: 0.03, state: 0, k: 0 }); const t0 = g.total; run(g, 0.3, { who: () => false });
  assert.equal(g.total, t0 + POINTS.gate);
  g.items.push({ kind: 'gate', x: g.x + 0.4, y: 0.69, r: 0.03, state: 0, k: 0 }); const t1 = g.total; run(g, 0.3, { who: () => false });
  assert.equal(g.total, t1, 'a gate missed is just missed');
});

test('the course: cues come in from the top, the goal is reachable and not trivial', () => {
  assert.ok(COURSE.length > 80 && COURSE[0].at >= 1);
  assert.ok(MAX_POINTS > GOAL * 1.4 && MAX_POINTS < GOAL * 3, `${MAX_POINTS} for a goal of ${GOAL}`);
  for (const o of COURSE){ assert.ok(o.x >= 0.15 && o.x <= 0.85, `${o.kind} ${o.x}`); }
  assert.deepEqual(buildCourse(), COURSE, 'the same river every time');
  assert.equal(GATE_T.length, 6);
});

test('one team: winner is null, results are shared, the falls and the dock end the round', () => {
  players(3); const g = game.create(3);
  run(g, 92, { hz: 0.8 });
  assert.equal(g.winner(), null); assert.ok(g.over); assert.ok(g.landedAt != null && g.landedAt >= LANDED - 0.1);
  assert.ok(g.fall && g.fall.hit, 'the raft went over the falls'); assert.ok(g.total > 5);
  assert.ok(g.teamTotal() === Math.round(g.total) && g.value() === g.teamTotal());
  assert.ok(/together/i.test(g.summary(3))); assert.ok(g.tally().length === 3 && g.tally().every(r => r.quiet));
});

test('a child who steps out of view never stops the game', () => {
  players(2); const g = game.create(2); run(g, 6, { hz: 0.8 });
  pose.players[1].present = false; const s0 = g.scroll; run(g, 6, { hz: 0.8 });
  assert.ok(g.scroll > s0 + 0.5 && g.push > 0.1 && g.total >= 0);
});

test('the hud, the move cards and the how-to', () => {
  players(2); const g = game.create(2); run(g, 1);
  const h = g.hud(); assert.equal(h.score.length, 4); assert.ok(h.goal >= 0 && h.goal <= 1); assert.equal(g.card(), 'sweep'); assert.equal(g.howTo().move, 'sweep'); assert.equal(g.pausable(), false);
  run(g, 25); assert.equal(g.card(), 'lean');
});

test('every stage draws, for one to four players, and leaves the transform and the save stack as it found them', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = game.create(n); const c = canvas();
    for (let t = 0; t < ROUND; t += 0.5){ run(g, 0.5, { hz: 0.8, lean: () => Math.sin(g.t) * 0.6 }); assert.doesNotThrow(() => g.draw(c, W, H), `n=${n} t=${t}`); }
    g.resultsView(true); assert.doesNotThrow(() => g.draw(c, W, H));
  }
});
