/* Cubo Boxing: first person, pads to punch and a noodle to duck. The plan meets the pacing rules; a quick hand at the lit pad scores and a hand held out does not, whatever the child's size and however many play;
   being down when the noodle comes scores and standing costs nothing; punches burst the big cushion; it gets tougher for whoever does well; nobody scores while away; a child alone has no winner. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, swingAt, ROUND, SWINGS, WIND, BIGS, BURST_PAYS, GOLD, FINALE, LIT, TOP, STEP, FIRST } from '../src/games/cubo-boxing/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, GUARD = [0.35, 0.1];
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
  return (g) => { const w = g.wants(i), out = ++k % 12 < 5; stand(i, n, size, w?.duck ? { down: ducks } : w && out ? { [w.reach[0] < 0 ? 'left' : 'right']: w.reach } : {}); };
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
    for (let i = 0; i < n; i++){ assert.ok(g.hits[i] > 40, `${n} playing, size ${size}, child ${i}: ${g.hits[i]} pads`); assert.equal(g.ducks[i], SWINGS.length); assert.equal(g.kids[i].level, TOP); }
    assert.equal(g.over, true);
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

test('the noodle: down scores, standing only goes back a level, and no pad is lit while he winds up', () => {
  players(2); const each = [boxer(0, 2), boxer(1, 2, 0.15, false)], g = run(game.create(2), SWINGS[0] - 0.1, (h) => { each.forEach(f => f(h)); if (h.t > SWINGS[0] - WIND + 0.1) assert.ok(h.kids.every(k => !k.pads.length)); });
  const was = [...g.score], level = g.kids[1].level; assert.ok(level > 0); run(g, SWINGS[0] + 0.3, (h) => each.forEach(f => f(h)));
  assert.ok(g.score[0] > was[0] && g.score[1] === was[1]); assert.equal(g.kids[1].level, level - 1);
  assert.equal(swingAt(SWINGS[0] - WIND - 0.1), null); for (const at of SWINGS) assert.equal(swingAt(at + 0.01).at, at);
});

test('punches fill the big cushion until it bursts', () => {
  players(1); const g = run(game.create(1), BIGS[0][0] + 0.2), was = g.score[0]; run(g, BIGS[0][1] - 0.1, boxer(0, 1));
  assert.ok(g.score[0] - was >= BURST_PAYS); assert.equal((g.score[0] - was) % BURST_PAYS, 0);
});

test('it gets tougher with good things in a row, and easier with a miss; gold comes when it is due and at the end', () => {
  players(1); const f = boxer(0, 1), g = run(game.create(1), 60, (h) => { while (h.hits[0] < STEP && h.kids[0].level) assert.fail('too soon'); f(h); });
  assert.ok(g.kids[0].level >= 3 && LIT[3] < LIT[0]); const level = g.kids[0].level; run(g, 60 + 5, () => stand(0, 1)); assert.ok(g.kids[0].level < level);
  run(g, FINALE + LIT[0] + 0.5, () => stand(0, 1)); assert.ok(g.kids[0].pads.every(p => p.gold));
  const h = run(game.create(1), GOLD[0] - 0.1, f); let gold = 0; run(h, GOLD[0] + 4, (x) => { gold += x.kids[0].pads.some(p => p.gold) ? 1 : 0; f(x); }); assert.ok(gold);
});

test('nobody has pads while they are away, and they do when they are back', () => {
  players(2); const g = run(game.create(2), 8); pose.players[1].present = false; run(g, 12); assert.equal(g.kids[1].pads.length, 0);
  stand(1, 2); run(g, 14); assert.ok(g.kids[1].pads.length);
});

test('somebody who walked past before GO has no Cubo in the round', () => {
  players(2); const g = game.create(4); g.startStep(DT, W, H); assert.equal(g._seats().length, 2); pose.admit = new Set([0]);
  try { pose.players[1].present = false; run(g, 2); assert.deepEqual(g._seats(), [0]); assert.equal(g.tally().length, 1); } finally { pose.admit = null; }
});

test('the best score wins, a tie is a tie, a child alone has no winner, and the mouse can play', () => {
  players(2); const g = run(game.create(2), 15, boxer(0, 2)); assert.equal(g.winner(), 0); g.score[1] = g.score[0]; assert.equal(g.winner(), -1);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]);
  players(1); pose.mouse.active = true; pose.mouse.clicks = 0; let k = 0;
  const m = run(game.create(1), 10, (h) => { const w = h.wants(0); if (w?.reach){ const p = h.at(0, w.reach); Object.assign(pose.mouse, { x: p.x / W, y: p.y / H }); if (++k % 10 === 0) pose.mouse.clicks++; } });
  pose.mouse.active = false; assert.ok(m.hits[0] >= 5); assert.equal(m.winner(), null);
});

test('the loading screen shows a pad to punch, then a swing to duck; the help in play names the move', () => {
  players(1); const g = game.create(1); assert.equal(g.teach(0), false); run(g, FIRST + 0.2); assert.ok(g.kids[0].pads.length); assert.equal(g.needs(0), 'punch');
  assert.equal(g.teach(1), true); g.step(DT, W, H); assert.equal(g.needs(0), 'duck'); assert.equal(g.kids[0].pads.length, 0);
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n), f = all(n); g.draw(c, W, H); for (const t of [5, 13, 19.5, 20.1, 36, 80, 89]){ run(g, t, f); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});
