/* Goalie Rush: balls kicked at everyone in the goal, over and over. The plan meets the pacing rules; everybody gets the same balls, faster and faster; a glove, the head or the tummy in the way
   is a save, and nothing else is; a gold ball is three; a small child covers as much of the goal as a grown-up; a missed ball costs nothing; the Cubo's hands are where they are drawn; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, shotsFor, ROUND, STAGES, RAPID, RAPID_GAP, RAPID_SECS, GOLD, POINTS, CELEBRATE, FINALE } from '../src/games/goalie-rush/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, ARMS = { high: [0.7, -0.7], mid: [1, 0], low: [0.7, 0.7], down: [0.1, 1] };
/* child i's body, `size` tall for its shoulders and hips, the arm on `side` pointing to `spot` and the other hanging */
function stand(i, n, size = 0.15, spot = 'down', side = 1){
  const p = pose.players[i], x = (i + 0.5) / n, at = (dx, y) => ({ x: x + dx * size * H / W, y, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0.5));
  lm[0] = at(0, 0.5 - size * 0.55); lm[2] = at(-0.1, 0.5 - size * 0.6); lm[5] = at(0.1, 0.5 - size * 0.6);
  for (const [d, sh, el, wr, hip, kn, an] of [[-1, 11, 13, 15, 23, 25, 27], [1, 12, 14, 16, 24, 26, 28]]){
    const [ax, ay] = ARMS[d === side ? spot : 'down'];
    lm[sh] = at(d * 0.35, 0.5); lm[el] = at(d * (0.35 + ax * 0.5), 0.5 + ay * size * 0.5); lm[wr] = at(d * (0.35 + ax), 0.5 + ay * size);
    lm[hip] = at(d * 0.25, 0.5 + size); lm[kn] = at(d * 0.25, 0.5 + size * 1.8); lm[an] = at(d * 0.25, 0.5 + size * 2.6);
  }
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: size, lm, clm: null });
}
function players(n, size){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, size); }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* a child who reaches for every ball kicked at them */
const keeper = (i, n, size) => (g) => { const b = g.ballFor(i); stand(i, n, size, b && b.spot !== 'centre' ? b.spot : 'down', b ? b.side : 1); };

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
  for (const s of STAGES) assert.equal(gapAt(s.from), s.gap);
  for (const t of RAPID) assert.ok(a.filter(s => s.at >= t && s.at < t + RAPID_SECS).length >= Math.floor(RAPID_SECS / RAPID_GAP));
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

test('a child who stands still saves only the balls that hit them, loses nothing, and the one who reaches wins', () => {
  players(2); const g = run(game.create(2), ROUND + DT, keeper(0, 2));
  assert.ok(g.saves[1] > 0 && g.saves[1] < g.faced[1] * 0.3, `${g.saves[1]} of ${g.faced[1]}`);
  assert.equal(g.over, true); assert.equal(g.winner(), 0);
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

test('the same score is a tie, a child alone has no winner, and the mouse is a glove', () => {
  players(2); const g = run(game.create(2), 1); g.score[0] = g.score[1] = 3; assert.equal(g.winner(), -1);
  players(1); pose.mouse.active = true;
  const m = run(game.create(1), 15, (h) => { const b = h.ballFor(0); if (b) Object.assign(pose.mouse, { x: b.x / W, y: 0.93 - b.up / H }); });
  pose.mouse.active = false; assert.ok(m.saves[0] >= 5); assert.equal(m.winner(), null);
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n); g.draw(c, W, H); for (const t of [5, 14, 24, 46, 80, 89]){ run(g, t, keeper(0, n)); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});
