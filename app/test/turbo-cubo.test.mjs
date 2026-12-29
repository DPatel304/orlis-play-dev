/* Turbo Cubo: a kart race with a part of the screen for each child. The plan meets the pacing rules; a turned wheel steers and a lean does when the hands are down; whoever steers beats whoever does not,
   and nobody is ever stuck; a present is used with both arms up and does what it says; whoever is behind drives faster; the furthest wins. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { ROUND, SPEED, timeline, wheelOf } from '../src/games/turbo-cubo/game.js';
import { ahead, HALF, LAP, placeAt, nearest, PRESENTS, ROAD } from '../src/games/turbo-cubo/track.js';
import { panesFor } from '../src/games/turbo-cubo/view3d.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* child i, holding a wheel turned `turn` radians (right is +), or with both arms up */
function stand(i, n, { turn = 0, up = false, down = false } = {}){
  const p = pose.players[i], x = (i + 0.5) / n, lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), at = (k, dx, y) => { lm[k] = { x: x + dx, y, v: 1 }; };
  at(0, 0, 0.3); at(11, -0.05, 0.4); at(12, 0.05, 0.4); at(23, -0.04, 0.62); at(24, 0.04, 0.62);
  const dy = Math.tan(turn) * 0.06 * 16 / 9, y = up ? 0.12 : down ? 0.7 : 0.47;
  for (const [s, el, wr] of [[-1, 13, 15], [1, 14, 16]]){ at(el, s * 0.06, up ? 0.25 : 0.5); at(wr, s * 0.06, y + (up || down ? 0 : s * dy)); }
  const hand = (k) => ({ ...lm[k], vx: 0, vy: 0, speed: 0 });
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: 0.3, lm, clm: null, hands: { left: hand(15), right: hand(16) } });
}
function make(n){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n); return game.create(n); }
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ each(g); g.step(DT, W, H); } return g; };
const driver = (i, n) => (g) => stand(i, n, { turn: g.wantFor(i, 0.2) * 0.75 });

test('a test game: 90 s, the whole body, and the plan meets every pacing rule', () => {
  assert.ok(LABS.some(g => g.id === 'turbo-cubo') && !GAMES.some(g => g.id === 'turbo-cubo'));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.equal(game.noHands, true);
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('the road is a closed loop that never comes near itself, and everything on it is on it', () => {
  const [a, b] = [placeAt(0), placeAt(LAP - 0.01)]; assert.ok(Math.hypot(a.X - b.X, a.Z - b.Z) < 1.5);
  for (let d = 0; d < LAP; d += 5){ const p = placeAt(d); for (let e = d + 40; e < d + LAP - 40; e += 5){ const q = placeAt(e); assert.ok(Math.hypot(p.X - q.X, p.Z - q.Z) > HALF * 2 + 4, `${d} and ${e}`); } }
  assert.ok(nearest(placeAt(100, 3).X, placeAt(100, 3).Z).far < 4); assert.ok(PRESENTS.every(([at, x]) => at >= 0 && at < 1 && Math.abs(x) < HALF)); assert.ok(ROAD.length > 300);
  assert.equal(ahead(LAP - 1, 1) > 0, true);
});

test('a wheel turned right steers right, a level one straight, and hands down are no wheel', () => {
  make(1);
  stand(0, 1, { turn: 0.6 }); assert.ok(wheelOf(pose.players[0]) > 0.5);
  stand(0, 1, { turn: -0.6 }); assert.ok(wheelOf(pose.players[0]) < -0.5);
  stand(0, 1); assert.equal(Math.abs(wheelOf(pose.players[0])), 0);
  stand(0, 1, { down: true }); assert.equal(wheelOf(pose.players[0]), null);
});

test('whoever steers beats whoever does not, who still gets round', () => {
  const g = run(make(2), ROUND, driver(0, 2));
  assert.ok(g.score[0] > g.score[1], g.score.join(' ')); assert.equal(g.winner(), 0); assert.ok(g.score[1] > SPEED * ROUND * 0.6, `${g.score[1]} m`);
});

test('both arms up uses the present, once', () => {
  for (const [kind, did] of [['strawberry', g => g.karts[0].turbo > 0], ['ball', g => g.loose.some(o => o.kind === 'ball')], ['puddle', g => g.loose.some(o => o.kind === 'puddle')]]){
    const g = run(make(1), 5, driver(0, 1)); g.karts[0].item = kind; g.karts[0].held = 0; assert.equal(g.card(), 'lift');
    run(g, 7, () => stand(0, 1)); g.karts[0].item = kind; assert.ok(!did(g) || kind === 'strawberry');
    let done = false; run(g, 9, () => { stand(0, 1, { up: true }); done ||= did(g) && !g.karts[0].item; }); assert.ok(done, kind);
  }
});

test('each child has a part of the screen, as big as the others, that together fill it', () => {
  for (const [n, parts] of [[1, 1], [2, 2], [3, 4], [4, 4]]){ const p = panesFor(n, W, H); assert.equal(p.length, parts); assert.equal(p.reduce((a, q) => a + q.w * q.h, 0), W * H); assert.equal(new Set(p.map(q => q.w + 'x' + q.h)).size, 1); }
});

test('only the children who are here race, with cubs in the places left; whoever comes later starts beside the last one', () => {
  make(1); const g = run(game.create(4), 20);
  assert.equal(g.all.filter(k => !k.bear).length, 1); assert.equal(g.all.length, 4); assert.equal(g.panes(W, H).length, 1);
  stand(1, 2); g.step(DT, W, H); assert.equal(g.all.filter(k => !k.bear).length, 2); assert.ok(Math.abs(g.karts[1].d - g.karts[0].d) < 2);
});
