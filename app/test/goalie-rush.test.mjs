/* Goalie Rush: first person, balls kicked at everyone in the goal, over and over. The plan meets the pacing rules; everybody gets the same balls, faster and faster; a glove in the way is a save,
   and nothing else is; the family is one team on a road of matches, and enough saves light the flags and win; a gold ball is three; a small child's arms reach as far across their part of the goal as a grown-up's; a missed ball costs nothing; no Cubo is drawn; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, shotsFor, ROUND, STAGES, RAPID, RAPID_GAP, RAPID_SECS, GOLD, POINTS, CELEBRATE, FINALE } from '../src/games/goalie-rush/game.js';
import { matchAt, PLACES, ROAD, MATCHES, FLAGS } from '../src/games/goalie-rush/campaign.js';
import { FOOT } from '../src/games/goalie-rush/art.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, REST = [0.4, -0.95];
/* child i, `size` the length of their torso, one hand reaching to `to` ([across, up] from the middle of the shoulders, in torso lengths, as an arm can) and the other hanging */
function stand(i, n, size = 0.15, to = REST, side = 1, both = false){
  const p = pose.players[i], x = (i + 0.5) / n, at = (dx, up) => ({ x: x + dx * size * H / W, y: 0.5 - up * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0));
  lm[11] = at(-0.34, 0); lm[12] = at(0.34, 0); lm[23] = at(-0.25, -1); lm[24] = at(0.25, -1);
  const hand = (d) => { const [ax, up] = both || d === side ? to : REST, l = Math.hypot(ax - 0.34, up), k = Math.min(1, 1 / l); return { ...at(d * (0.34 + (ax - 0.34) * k), up * k), vx: 0, vy: 0, speed: 0 }; };
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: size * 2.4, lm, clm: null, hands: { left: hand(-1), right: hand(1) } });
}
function players(n, size){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, size); }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* a child who reaches for every ball kicked at them */
const keeper = (i, n, size) => (g) => { const b = g.ballFor(i); stand(i, n, size, b ? b.reach : REST, b ? b.side : 1, !!b?.both); };

test('a test game: 90 s, one move, the whole body, no words or move card in play', () => {
  assert.ok(LABS.some(g => g.id === 'goalie-rush') && !GAMES.some(g => g.id === 'goalie-rush'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.deepEqual(game.moves, ['reach']); assert.equal(game.noHands, true);
  const g = game.create(2); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'reach');
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('everybody gets the same balls, faster every stage, with rapid fire twice and a golden one when it is due', () => {
  const [a, b] = [shotsFor(0), shotsFor(3)];
  assert.deepEqual(a.map(s => [s.at, s.kind]), b.map(s => [s.at, s.kind])); assert.notDeepEqual(a.map(s => s.spot), b.map(s => s.spot));
  const gapAt = (t) => { const n = a.findIndex(s => s.at >= t); return +(a[n + 1].at - a[n].at).toFixed(3); };
  for (const s of STAGES) assert.equal(gapAt(s.from), +(s.gap * matchAt(0).pace).toFixed(3));
  for (const t of RAPID) assert.ok(a.filter(s => s.at >= t && s.at < t + RAPID_SECS).length >= Math.floor(RAPID_SECS / (RAPID_GAP * matchAt(0).pace)));
  for (const t of GOLD) assert.equal(a.find(s => s.at >= t).kind, 'gold');
  assert.ok(a.every(s => s.at < CELEBRATE)); assert.ok(!a.some(s => s.spot === 'low' && s.at < STAGES[1].from)); assert.ok(a.some(s => s.at >= FINALE && s.kind === 'gold'));
});

test('a child who reaches for every ball saves them all, whatever their size and however many play', () => {
  for (const n of [1, 2, 3, 4]) for (const size of [0.1, 0.2]){
    players(n, size);
    const g = run(game.create(n), ROUND, (h) => { for (let i = 0; i < n; i++) keeper(i, n, size)(h); });
    for (let i = 0; i < n; i++) assert.ok(g.saves[i] >= g.faced[i] * 0.95, `${n} playing, size ${size}, child ${i}: ${g.saves[i]} of ${g.faced[i]}`);
  }
});

test('hands that hang save next to nothing and lose nothing, and nobody is told they lost to another child', () => {
  players(2); const g = run(game.create(2), ROUND + DT, keeper(0, 2));
  assert.ok(g.saves[1] < g.faced[1] * 0.15, `${g.saves[1]} of ${g.faced[1]}`);
  assert.equal(g.over, true); assert.equal(g.winner(), -1); assert.equal(g.teamTotal(), g.score[0] + g.score[1]);
  assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]);
});

test('a save is worth its ball, once, and the ball is knocked back up the pitch', () => {
  players(1); const g = run(game.create(1), GOLD[0] - 1, keeper(0, 1)), was = g.score[0], saves = g.saves[0];
  while (g.saves[0] === saves || g.live.findLast(b => b.saved)?.kind !== 'gold'){ keeper(0, 1)(g); g.step(DT, W, H); assert.ok(g.t < GOLD[0] + 6); }
  assert.equal(g.score[0] - was, (g.saves[0] - saves - 1) * POINTS.ball + POINTS.gold);
  const b = g.live.findLast(o => o.saved), z = g.where(b).z; g.step(DT, W, H); assert.ok(g.where(b).z > z);
});

test('nobody is kicked at while they are away, and they are when they are back', () => {
  players(2); const g = run(game.create(2), 10), faced = g.faced[1];
  pose.players[1].present = false; run(g, 20); assert.equal(g.faced[1], faced);
  stand(1, 2); run(g, 25); assert.ok(g.faced[1] > faced);
});

test('a child alone has no winner, and the mouse is a glove', () => {
  players(1); pose.mouse.active = true;
  const m = run(game.create(1), 15, (h) => { const b = h.ballFor(0); if (b) Object.assign(pose.mouse, { x: b.x / W, y: FOOT - b.up / H }); });
  pose.mouse.active = false; assert.ok(m.saves[0] >= 5); assert.equal(m.winner(), null);
});

test('first person: a pair of gloves each, in their place, and no Cubo', () => {
  players(4); const g = run(game.create(4), 5);
  g.kids.forEach((k, i) => { assert.equal(k.hands.length, 2); assert.ok(k.hands[0].x < g._place(i) && k.hands[1].x > g._place(i)); });
  assert.ok(!/\b(figure|body|drawCubos|crew)\b\(/.test(readFileSync(new URL('../src/games/goalie-rush/game.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/games/goalie-rush/art.js', import.meta.url), 'utf8')));
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n); g.draw(c, W, H); for (const t of [5, 14, 24, 46, 80, 89]){ run(g, t, keeper(0, n)); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});

/* the shell makes every round for four players: a child alone still has the whole goal */
test('only the children who joined share the goal', () => {
  players(1); pose.admit = new Set([0]);
  try { const g = run(game.create(4), 1), alone = game.create(1);
    assert.equal(g.players, 1); assert.equal(g.lane, alone.lane); assert.deepEqual(g.shots, alone.shots);
  } finally { pose.admit = null; }
});

/* ---------- the campaign ---------- */
test('the road: every match can be won by children who reach, none by hands that hang, at any size and number', () => {
  for (const match of [...Array(ROAD).keys(), 40]) for (const [n, size] of match % 5 ? [[2, 0.15]] : [[1, 0.1], [4, 0.2]]){
    players(n, size);
    const g = run(game.create(n, { match }), ROUND, (h) => { for (let i = 0; i < n; i++) keeper(i, n, size)(h); });
    assert.ok(g.won, `match ${match}, ${n} playing: ${g.lit.length} flags`);
    players(n, size); assert.ok(!run(game.create(n, { match }), ROUND).won, `match ${match} won by doing nothing`);
  }
});

test('each match is a little harder, the first is kind, and a place teaches its kick only after the first stage', () => {
  for (let m = 1; m < 40; m++){ const [a, b] = [matchAt(m - 1), matchAt(m)]; assert.ok(b.pace <= a.pace && b.need >= a.need); }
  assert.ok(matchAt(0).pace > 1 && matchAt(0).need < 0.5);
  for (let m = 0; m < ROAD; m++){
    const all = shotsFor(0, 0, matchAt(m)), odd = all.filter(s => s.trick);
    assert.ok(odd.length >= 3 && odd.every(s => s.at >= STAGES[1].from && matchAt(m).place.tricks.includes(s.trick)), `match ${m}: ${odd.length}`);
    assert.equal(all.filter(s => s.kind === 'giant').length, m % MATCHES === MATCHES - 1 ? 1 : 0);
  }
});

test('a giant ball takes both gloves', () => {
  for (const both of [false, true]){
    let saved = false; players(1);
    run(game.create(1, { match: 2 }), ROUND, (g) => { stand(0, 1, 0.15, [0, 0.55], 1, both); saved ||= g.live.some(b => b.kind === 'giant' && b.saved); });
    assert.equal(saved, both);
  }
});

test('a win is kept and the next round is the next match; a miss keeps the same one, and says so kindly', () => {
  const kept = {}, was = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } });
  try {
    players(1); const lost = run(game.create(1), ROUND); lost.finish(W, H);
    assert.equal(lost.outro(DT, W, H), true); assert.match(lost.headline(), /Try again/); assert.equal(game.create(1).match.m, 0);
    for (let m = 0; m < MATCHES; m++){
      players(1); const g = run(game.create(1), ROUND, keeper(0, 1)); assert.equal(g.match.m, m); assert.equal(g.lit.length, FLAGS); g.finish(W, H);
      assert.equal(g.outro(DT, W, H), false); if (m === MATCHES - 1) assert.equal(g.headline(), `On to ${PLACES[1].name}!`);
    }
    assert.equal(game.create(1).match.place, PLACES[1]);
  } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: was }); }
});

test('no bears kick (the owner, 2026-12-31), and the neighbours are all different', () => {
  const pics = PLACES.map(p => p.pic); assert.equal(new Set(pics).size, PLACES.length); assert.ok(!pics.some(p => /bear/.test(p)));
});
