/* Racket Rally: your hand is the racket. The plan meets the pacing rules; a swing through the ball at the right moment sends it back, and nothing else does, whatever a child's size; it goes the way the racket went; Cubo gets the
   balls he can run to and no others; a level each, up for beating him and down for misses; two balls each in the finale; a miss costs nothing; only who joined has a part of the court. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import game, { timeline, ROUND, FINALE, BACK, PAST, TOP, STEP, SURPRISES } from '../src/games/racket-rally/game.js';
import { along, HIM, ME, NET, NET_H, WIDE } from '../src/games/racket-rally/court.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, REST = [0.4, -0.95];
/* child i, `size` the length of their torso, the hand on `side` at [across, up] from the middle of the shoulders in torso lengths, the other hanging */
function stand(i, n, size = 0.15, to = REST, side = 1){
  const x = (i + 0.5) / n, at = (dx, up) => ({ x: x + dx * size * H / W, y: 0.5 - up * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0));
  lm[11] = at(-0.34, 0); lm[12] = at(0.34, 0); lm[23] = at(-0.25, -1); lm[24] = at(0.25, -1);
  const hand = (d) => at(...(d === side ? to : [d * REST[0], REST[1]]));
  Object.assign(pose.players[i], { present: true, centre: { x, y: 0.5 }, scale: size * 2.4, lm, clm: null, hands: { left: hand(-1), right: hand(1) } });
}
function players(n, size){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n, size); }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* a child who waits beside the ball and swings through it as it comes: way 1 across the body, -1 away from it */
const hitter = (i, n, size, way = 1) => (g) => {
  const b = g.ballFor(i); if (!b) return stand(i, n, size);
  const [a, u] = b.reach, left = b.at - g.now, k = Math.min(1, Math.max(0, (0.12 - left) / 0.24)) * 2 - 1; stand(i, n, size, [a - way * b.side * k * 0.6, u - 0.3], b.side);
};

test('a test game: 90 s, one move, no words or move card in play', () => {
  assert.ok(LABS.some(g => g.id === 'racket-rally') && !GAMES.some(g => g.id === 'racket-rally'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.deepEqual(game.moves, ['racket']); assert.equal(game.noHands, true);
  const g = game.create(2); assert.equal(g.hud().words, undefined); assert.equal(g.howTo().move, 'racket');
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a swing on time sends the ball back, whatever the child\'s size and however many play', () => {
  for (const n of [1, 2, 3, 4]) for (const size of [0.1, 0.2]){
    players(n, size); const g = run(game.create(n), ROUND, (h) => { for (let i = 0; i < n; i++) hitter(i, n, size)(h); });
    for (let i = 0; i < n; i++) assert.ok(g.sent[i] > 20 && g.missed[i] <= g.sent[i] * 0.15, `${n} playing, size ${size}, child ${i}: ${g.sent[i]} sent, ${g.missed[i]} missed`);
  }
});

test('hands that hang, or wait right where the ball comes, hit nothing and lose nothing', () => {
  for (const still of [() => REST, (b) => [b.reach[0], b.reach[1] - 0.3]]){
    players(1); let was = null;
    const g = run(game.create(1), 40, (h) => { const b = h.ballFor(0); if (b && b !== was && b.at - h.now < 1){ was = b; } stand(0, 1, 0.15, b && b === was ? still(b) : REST, b?.side); });
    assert.equal(g.sent[0], 0); assert.equal(g.score[0], 0); assert.ok(g.missed[0] > 8);
  }
});

test('the ball goes the way the racket went, over the net and into the court', () => {
  for (const way of [1, -1]){
    players(1); const g = game.create(1), seen = new Set(); let shots = 0;
    run(g, 60, (h) => { hitter(0, 1, 0.15, way)(h); for (const b of h.balls) if (b.leg === 'out' && !seen.has(b.t0)){ seen.add(b.t0); shots++;
      assert.equal(Math.sign(b.to.x), -way * b.side); assert.ok(Math.abs(b.to.x) <= WIDE); const u = (NET - ME) / (HIM - ME); assert.ok(b.kind === 'lob' || along(b, u).y > NET_H * 0.8, `${along(b, u).y}`); } });
    assert.ok(shots > 10);
  }
});

test('Cubo returns what he can run to and is beaten by the rest; a ball back is a point and one past him three more', () => {
  players(1); const g = game.create(1), b = { i: 0, kind: 'ball', leg: 'in', side: 1, reach: [1, 0], from: { x: 0, y: 1.5, z: HIM }, to: { x: 1, y: 1.5, z: ME }, bounce: 0.6, arc: 1, t0: -1, at: 0 };
  assert.equal(g._can(1, 1, 3), true); assert.equal(g._can(4, 0.5, 3), false);
  g.cubo.plan.push({ x: -4, t: 1 }); assert.equal(g._can(3, 1.2, 3), false, 'he is needed on the other side'); g.cubo.plan = [];
  g._past(b); assert.equal(g.score[0], PAST); assert.equal(BACK, 1);
});

test('two in a row past Cubo is a level up, to the top; misses bring it down', () => {
  players(1); const g = game.create(1), b = { i: 0, kind: 'ball', to: { x: 0, y: 1, z: HIM } };
  for (let k = 0; k < STEP * (TOP + 2); k++) g._past(b); assert.equal(g.kids[0].level, TOP);
  const h = run(g, 30); assert.equal(h.kids[0].level, 0);
});

test('surprise balls come to everyone, and the finale has two balls each, never at the same moment', () => {
  players(2); const kinds = [new Set(), new Set()]; let most = 0;
  run(game.create(2), ROUND, (g) => { for (const i of [0, 1]) hitter(i, 2, 0.15)(g); for (const b of g.balls) kinds[b.i].add(b.kind);
    const mine = g.balls.filter(b => b.i === 0 && b.leg === 'in'); if (g.t < FINALE) assert.ok(mine.length < 2); most = Math.max(most, mine.length); if (mine.length > 1) assert.ok(Math.abs(mine[0].at - mine[1].at) > 0.3); });
  for (const k of kinds) for (const kind of ['lob', 'gold', 'beach']) assert.ok(k.has(kind), kind); assert.equal(most, 2); assert.ok(SURPRISES.length >= 7);
});

test('nobody is served while they are away, and they are when they are back', () => {
  players(2); const g = run(game.create(2), 10); pose.players[1].present = false; run(g, 14); const missed = g.missed[1]; run(g, 24);
  assert.equal(g.missed[1], missed); assert.ok(!g.balls.some(b => b.i === 1)); stand(1, 2); run(g, 30); assert.ok(g.missed[1] > missed);
});

test('the most points wins; a child alone has no winner; the mouse can play', () => {
  players(2); const g = run(game.create(2), ROUND + DT, hitter(0, 2, 0.15)); assert.equal(g.over, true); assert.equal(g.winner(), 0); assert.deepEqual(g.tally().map(r => r.color), [PLAYER_COLORS[0], PLAYER_COLORS[1]]);
  players(1); Object.assign(pose.mouse, { active: true, clicks: 0 });
  const m = run(game.create(1), 20, (h) => { const b = h.ballFor(0); if (!b) return; const k = 0.95 / ME; pose.mouse.x = 0.5 + b.to.x * k * H / W; pose.mouse.y = 0.4 + (2.5 - b.to.y) * k; if (Math.abs(b.at - h.now) < DT / 2 + 1e-6) pose.mouse.clicks++; });
  pose.mouse.active = false; assert.ok(m.sent[0] >= 4, `${m.sent[0]}`); assert.equal(m.winner(), null);
});

/* the shell makes every round for four players: a child alone still has the whole court */
test('only the children who joined share the court', () => {
  players(1); const g = run(game.create(4), 1); assert.equal(g.lane, game.create(1).lane); assert.deepEqual([0, 1, 2, 3].map(i => g._plays(i)), [true, false, false, false]);
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n); g.draw(c, W, H); g.startStep(DT, W, H); for (const t of [5, 14, 38, 80, 89]){ run(g, t, hitter(0, n, 0.15)); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  assert.equal(depth, 0);
});
