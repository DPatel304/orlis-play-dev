/* Cubo Boxing: first person, one giant Cubo with two pads for everybody, and a giant glove to duck. The plan meets the pacing rules; a quick hand at the pad scores and a hand held out does not, whatever the child's
   size and however many play; ducking (or, alone, stepping away) scores and being caught costs no points; a gold pad after it; the last round pushes him back; a slow child is not left behind; nobody scores while away. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, ROUND, ACTS, FINALE, END, LIT, TOP, STEP, FIRST } from '../src/games/cubo-boxing/game.js';
import { CLAP, entrance, FLY, IN, LAND, lands, OVER, SECS } from '../src/games/cubo-boxing/entrance.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, GUARD = [0.35, 0.1], WINDS = ACTS.filter(a => a[1] === 'wind');
/* child i of n, `size` the length of their torso: hands ([across, up] from the middle of the shoulders, in torso lengths), down: crouching */
function stand(i, n, size = 0.15, { left = [-GUARD[0], GUARD[1]], right = GUARD, down = false, z = [0, 0] } = {}){
  const x = (i + 0.5) / n, y0 = 0.5 + (down ? size * 0.9 : 0), at = ([a, u], depth = 0) => ({ x: x + a * size * H / W, y: y0 - u * size, z: -depth * size * H / W, v: 1, vx: 0, vy: 0, speed: 0 }), lm = Array.from({ length: 33 }, () => at([0, 0]));
  lm[11] = at([-0.34, 0]); lm[12] = at([0.34, 0]); lm[15] = at(left, z[0]); lm[16] = at(right, z[1]); lm[23] = at([-0.25, -1]); lm[24] = at([0.25, -1]);
  Object.assign(pose.players[i], { present: true, centre: { x, y: y0 }, scale: size * 2.4, lm, clm: null, hands: { left: lm[15], right: lm[16] } });
}
function players(n, size){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, size); }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* a child who punches every pad, out and back, and ducks if they are told to */
const boxer = (i, n, size, ducks = true) => {
  let k = 0;
  return (g) => { const w = g.wants(i), out = ++k % 12 < 5; stand(i, n, size, w?.flurry ? { [Math.floor(k / 12) % 2 ? 'left' : 'right']: out ? [Math.floor(k / 12) % 2 ? -0.8 : 0.8, 0.2] : (Math.floor(k / 12) % 2 ? [-GUARD[0], GUARD[1]] : GUARD) } : w?.duck ? { down: ducks } : w && out ? { [w.reach[0] < 0 ? 'left' : 'right']: w.reach } : {}); };
};
const all = (n, size) => { const each = Array.from({ length: n }, (_, i) => boxer(i, n, size)); return (g) => each.forEach(f => f(g)); };

test('a test game: 90 s, two moves, no words in play', () => {
  assert.ok(LABS.some(g => g.id === 'cubo-boxing') && !GAMES.some(g => g.id === 'cubo-boxing'));
  assert.equal(game.secs, 90); assert.equal(game.noHands, true); const g = game.create(2);
  assert.equal(g.hud().words, undefined); assert.deepEqual(g.howTo().steps.map(s => s.move), game.moves);
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a child who punches and ducks does well, whatever their size and however many play', () => {
  for (const n of [1, 2, 4]) for (const size of [0.1, 0.2]){
    players(n, size); const g = run(game.create(n), ROUND + DT, all(n, size));
    for (let i = 0; i < n; i++){ assert.ok(g.hits[i] > 40, `${n} playing, size ${size}, child ${i}: ${g.hits[i]} pads`); assert.equal(g.ducks[i], WINDS.length); assert.equal(g.kids[i].level, TOP); }
    assert.equal(g.over, true); assert.equal(g.acts, ACTS.length);
  }
});

test('a hand held out at the pads scores nothing, and loses nothing', () => {
  players(1); const g = run(game.create(1), ROUND, () => stand(0, 1, 0.15, { left: [-0.7, 0.15], right: [0.7, 0.15] }));
  assert.equal(g.hits[0], 0); assert.equal(g.score[0], 0);
});

test('a punch straight at the camera counts too', () => {
  players(1); let k = 0; const g = run(game.create(1), 12, () => { const z = ++k % 12 < 5 ? 0.9 : 0; stand(0, 1, 0.15, { left: [-0.5, 0.1], right: [0.5, 0.1], z: [z, z] }); });
  assert.ok(g.hits[0] >= 4, `${g.hits[0]} pads`);
});

test('he steps back out of reach to rest and to wind up, with no pad out, and the two look different', () => {
  players(1); const f = boxer(0, 1), seen = {};
  run(game.create(1), 32, (g) => { f(g); const a = g.act; if (a){ assert.equal(g.call, null); if (a.part === 1){ const s = g._stance(); seen[a.kind] = [s.face, !!s.mitt]; assert.ok(s.z > 6); } } });
  assert.deepEqual(seen, { rest: ['tired', false], wind: ['fierce', true] });
});

test('the giant glove: down scores and brings a gold pad, standing only goes back a level', () => {
  players(2); const each = [boxer(0, 2), boxer(1, 2, 0.15, false)], play = (h) => each.forEach(f => f(h)), g = game.create(2); while (g.act?.part !== 3 || g.act.kind !== 'wind') run(g, g.t + DT, play);
  const was = [...g.score], level = g.kids[1].level; assert.ok(level > 0); while (g.act.safe == null) run(g, g.t + DT, play);
  assert.ok(g.score[0] > was[0] && g.score[1] === was[1]); assert.equal(g.kids[1].level, level - 1); while (!g.call) run(g, g.t + DT, play); assert.ok(g.call.gold);
});

test('a child alone can step away instead', () => {
  const swing = (dodge) => { players(1); const g = game.create(1); g.teach(1); run(g, g.t + 3, () => { stand(0, 1, 0.15); if (dodge && g.act?.part >= 3) for (const p of pose.players[0].lm) p.x += 0.12; }); return g.ducks[0]; };
  assert.equal(swing(true), 1); assert.equal(swing(false), 0);
});

test('a slow child sets the pace of the pads, and a quick one still pays more', () => {
  players(2); const g = run(game.create(2), 30, boxer(0, 2)); assert.ok(g.kids[0].level > 0); assert.equal(g.kids[1].level, 0); g.call = null;
  while (!g.call) run(g, g.t + DT, () => { stand(0, 2); stand(1, 2); }); assert.equal(+(g.call.until - g.call.from).toFixed(3), LIT[0]);
});

test('it gets tougher with pads in a row, and easier with a miss', () => {
  players(1); const f = boxer(0, 1), g = run(game.create(1), 40, (h) => { if (h.hits[0] < STEP) assert.equal(h.kids[0].level, 0); f(h); });
  const { level } = g.kids[0]; assert.ok(level >= 3); run(g, 44.5, () => stand(0, 1)); assert.ok(g.kids[0].level < level);
});

test('the last round: every quick punch counts and pushes him back, and he ends in the ropes', () => {
  for (const n of [1, 4]){ players(n); const f = all(n), g = run(game.create(n), FINALE + 2, f), was = [...g.hits]; run(g, END - 0.1, f); assert.ok(g.hits.every((h, i) => i >= n || h > was[i] + 10)); assert.ok(g._stance().z > 2); run(g, END + 0.7, f); assert.ok(g.cubo.slide > 5); assert.equal(g.flurry, false); }
  players(1); const idle = run(game.create(1), END, () => stand(0, 1, 0.15, { left: [-0.9, 0.2], right: [0.9, 0.2] })); assert.equal(idle.hits[0], 0);
});

test('a child who is away does not hold up the others, and plays on when they are back', () => {
  players(2); const f = boxer(0, 2), g = run(game.create(2), 8, f); pose.players[1].present = false; const was = g.hits[0]; run(g, 12, f); assert.ok(g.hits[0] > was + 1); assert.equal(g.hits[1], 0);
  run(g, 23, all(2)); assert.ok(g.hits[1]);
});

test('somebody who walked past before GO has no gloves in the round', () => {
  players(2); const g = game.create(4); g.startStep(DT, W, H); assert.equal(g._seats().length, 2); pose.admit = new Set([0]);
  try { pose.players[1].present = false; run(g, 2); assert.deepEqual(g._seats(), [0]); assert.equal(g.tally().length, 1); } finally { pose.admit = null; }
});

test('the best score wins, a tie is a tie, a child alone has no winner, and the mouse can play', () => {
  players(2); const g = run(game.create(2), 12, boxer(0, 2)); assert.equal(g.winner(), 0); g.score[1] = g.score[0]; assert.equal(g.winner(), -1);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]);
  players(1); pose.mouse.active = true; pose.mouse.clicks = 0; let k = 0;
  const m = run(game.create(1), 12, (h) => { const w = h.wants(0); if (w?.reach){ Object.assign(pose.mouse, { x: 0.5 + w.reach[0] / 3, y: 0.5 - w.reach[1] / 2 }); if (++k % 10 === 0) pose.mouse.clicks++; } });
  pose.mouse.active = false; assert.ok(m.hits[0] >= 5); assert.equal(m.winner(), null);
});

test('the loading screen shows a pad to punch, then the glove to duck; the help in play names the move', () => {
  players(1); const g = game.create(1); assert.equal(g.teach(0), false); run(g, FIRST + 0.2); assert.ok(g.call); assert.equal(g.needs(0), 'punch');
  assert.equal(g.teach(1), true); g.step(DT, W, H); assert.equal(g.needs(0), 'duck'); assert.equal(g.call, null);
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n), f = all(n); g.draw(c, W, H); for (const t of [5, 15, 25.5, 27, 28, 30, 80, 87, 89]){ run(g, t, f); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});

test('the entrance: Cubo lands, then in the opposite corner every child\'s Cubo that is playing, and the camera finishes at the children\'s own eyes', () => {
  assert.equal(game.entrance, SECS); assert.ok(SECS < 7);
  for (const n of [1, 2, 3, 4]){
    const at = (u) => entrance(u, n); assert.deepEqual([at(2).kids.length, at(OVER).kids.length, at(IN).kids.length], [0, n, 0]); assert.deepEqual([at(2).corner, at(OVER).corner, at(IN).corner], [false, true, false]); assert.ok(at(0).cubo.y > 5 && at(LAND).cubo.y === 0); assert.ok(lands(0, n) > LAND && lands(n - 1, n) < CLAP && CLAP < FLY); assert.ok(at(CLAP).kids.every(k => k.y === 0), 'all standing when they clap');
    for (let u = OVER; u < IN; u += 0.05) assert.ok(at(u).kids.every(k => k.hands.every(h => h.aim[2] > 0 && h.aim[1] > -0.1)), 'their knuckles face us or the sky, never their own chest');
    assert.ok(Math.abs(at(1).cam.yaw) > 0.3, 'from the side'); assert.ok(at(1).cam.yaw * at(4).cam.yaw < 0, 'and from the other side'); const { cam, drop } = at(SECS); for (const k of ['x', 'z', 'yaw', 'pitch']) assert.ok(Math.abs(cam[k]) < 1e-6, k); assert.ok(Math.abs(cam.y - 2.7) < 1e-6 && drop < 1e-6);
  }
});

test('coming on takes nothing from the round: nobody scores, the clock stands, and it leaves the picture as it was', () => {
  players(3); const g = game.create(3), c = new Proxy({}, { get: (o, k) => k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop(){} }) : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (let u = 0; u < SECS; u += DT){ g.entering = u; g.startStep(DT, W, H); g.draw(c, W, H); } g.entering = null; g.startStep(DT, W, H); g.draw(c, W, H);
  assert.equal(g.t, 0); assert.ok(g.score.every(v => !v)); assert.equal(g.cue, 8 + 3); assert.equal(g.call, null);
});
