/* Big Sticky: a ball each, and the biggest wins. The plan meets the pacing rules; small things stick and big ones bounce; running rolls, leaning steers; nobody is ever stuck or stays tiny; whoever
   plays well beats whoever does not; the magnet, the showers and the finale do what they say. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { BigSticky } from '../src/games/big-sticky/game.js';
import { EDGE, FINALE, HUGE, HUNGRY, newField, ROUND, SMALL, startOf, STICKS, timeline } from '../src/games/big-sticky/field.js';
import { panesFor } from '../src/games/big-sticky/view3d.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, rand = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/* child i does { run 0..1, lean -1..1 }, told to the game without a body */
function make(n, act = () => ({}), seed){
  pose.mouse.active = false; pose.players.forEach((p, i) => Object.assign(p, { present: i < n, centre: { x: (i + 0.5) / n, y: 0.5 }, lm: null }));
  const g = new BigSticky(n, seed); g._read = () => { g._come(); for (const i of g.seats){ const a = act(i, g); Object.assign(g.balls[i], { run: a.run || 0, steer: a.lean || 0 }); } }; g._come(); return g;
}
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9){ g.step(DT, W, H); each(g); } return g; };
const good = (i, g) => ({ run: 1, lean: g.wantFor(i) });
const thing = (g, h, x, z) => { const o = { ...g.things[0], h, w: h / 2, x, z, x0: x, z0: z, gone: -99, walks: null }; g.things = [o]; return o; };

test('a test game (LABS): 90 s, the whole body, and the plan meets every pacing rule', () => {
  assert.ok(LABS.some(g => g.id === 'big-sticky') && !GAMES.some(g => g.id === 'big-sticky')); assert.equal(game.secs, 90); assert.equal(game.noHands, true);
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('the valley: everything inside it, nothing inside anything else, and fruit straight ahead of every child', () => {
  const starts = [0, 1, 2, 3].map(n => startOf(n, 4)), all = newField(rand(), starts); assert.ok(all.length > 700, `${all.length}`);
  for (const o of all) assert.ok(Math.hypot(o.x, o.z) < EDGE);
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) assert.ok(Math.hypot(all[a].x - all[b].x, all[a].z - all[b].z) >= all[a].w + all[b].w, `${all[a].kind.slot} ${all[b].kind.slot}`);
  for (const s of starts) assert.ok(all.filter(o => o.h < SMALL * STICKS && Math.hypot(o.x - s.x, o.z - s.z) < 20).length >= 6);
});

test('a small thing sticks and the ball grows; a big one is a soft bounce that costs nothing', () => {
  const at = (h) => { const g = make(1, () => ({ run: 1 })), b = g.balls[0]; Object.assign(b, { x: 0, z: 0, turn: 0 }); g.balls.slice(1).forEach(o => { o.x = 100; }); return [g, b, thing(g, h, 0, -4)]; };
  { const [g, b, o] = at(0.5); run(g, 2); assert.equal(b.stuck.length, 1); assert.ok(b.size > SMALL && o.gone > 0); }
  { const [g, b, o] = at(5); let back = false; run(g, 3, () => { back ||= b.bumped > 0; assert.ok(Math.hypot(b.x - o.x, b.z - o.z) > b.r); }); assert.ok(back); assert.equal(b.stuck.length, 0); assert.equal(b.size, SMALL); }
});

test('running rolls faster than standing still, which still creeps on; a lean to the right goes right', () => {
  const far = (act) => { const g = make(1, act), b = g.balls[0]; Object.assign(b, { x: 0, z: 0, turn: 0 }); g.things = []; run(g, 2); return b; };
  const fast = far(() => ({ run: 1 })), slow = far(() => ({})), right = far(() => ({ run: 1, lean: 1 })), left = far(() => ({ run: 1, lean: -1 }));
  assert.ok(-fast.z > -slow.z * 2 && slow.z < -1); assert.ok(right.x > 1 && left.x < -1);
});

test('a good player ends up as big as a house, whoever just stands there grows too, and playing well wins', () => {
  for (const seed of [1, 2, 3]){
    const one = run(make(1, good, seed), ROUND); assert.ok(one.balls[0].size > 7 && one.balls[0].size <= HUGE, `${one.balls[0].size}`);
    const still = run(make(1, () => ({}), seed), ROUND); assert.ok(still.balls[0].size > SMALL * 2 && still.balls[0].size < one.balls[0].size * 0.8, `${still.balls[0].size}`);
    const two = run(make(2, (i, g) => i ? { run: 0.2 } : good(i, g), seed), ROUND + DT); assert.equal(two.winner(), 0, two.score.join(' ')); assert.ok(two.over);
  }
});

test('nobody goes long without something sticking, and every ball stays in the valley', () => {
  const g = make(4, (i, g) => i % 2 ? { run: 1 } : good(i, g)), last = [0, 0, 0, 0]; let worst = 0;
  run(g, ROUND, () => g.seats.forEach(i => { const b = g.balls[i]; assert.ok(Math.hypot(b.x, b.z) <= EDGE + 1 && Number.isFinite(b.x)); last[i] = b.stuck.at(-1)?.at ?? 0; worst = Math.max(worst, g.idle - last[i]); }));
  assert.ok(worst < HUNGRY * 3, `${worst} s`);
});

test('a rainbow cube pulls things in; in the finale everything sticks, houses too', () => {
  const g = make(1, () => ({})), b = g.balls[0]; Object.assign(b, { x: 0, z: 0, turn: 0, magnet: 3 }); const o = thing(g, 0.5, 1.8, 0); run(g, 1); assert.ok(o.gone > 0);
  const h = make(1, () => ({ run: 1 })); thing(h, 9, 0, -9); Object.assign(h.balls[0], { x: 0, z: 0, turn: 0, size: 3, r: 3 }); h.t = FINALE; h.next = 5; h.step(DT, W, H); assert.ok(h.all); run(h, FINALE + 3); assert.ok(h.balls[0].stuck.length);
});

test('two balls that meet bounce apart, and neither loses anything', () => {
  const g = make(2, () => ({ run: 1 })), [a, b] = g.balls; g.things = []; Object.assign(a, { x: 0, z: 4, turn: 0, size: 2, r: 2 }); Object.assign(b, { x: 0, z: -4, turn: Math.PI }); let hit = false;
  run(g, 3, () => { hit ||= a.bumped > 0; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (a.r + b.r) * 0.95); }); assert.ok(hit); assert.ok(a.size >= 2 && b.size >= SMALL);
});

test('always four balls: cubs roll the ones no child does, are never the biggest, and one is taken over by a child who comes in late', () => {
  const g = make(1, good); g.players = 2; run(g, 40); assert.equal(g.rolling.length, 4); for (const b of g.rolling) assert.ok(b.size <= g.lead * 1.02);
  pose.players[1].present = true; g.step(DT, W, H); assert.equal(g.rolling.length, 4); assert.equal(g.rolling.filter(b => b.bear).length, 2); assert.ok(g.balls[1].size > SMALL); assert.equal(g.tally().length, 2);
});

test('a child has a part of the screen, as big as the others; a tie is a tie, and one child has nobody to beat', () => {
  for (const [n, parts] of [[1, 1], [2, 2], [3, 4], [4, 4]]) assert.equal(panesFor(n, W, H).reduce((a, q) => a + q.w * q.h, 0) + panesFor(n, W, H).length, W * H + parts);
  const g = make(2); g.step(DT, W, H); g.final = [30, 30]; assert.equal(g.winner(), -1); g.final = [30, 31]; assert.equal(g.winner(), 1); assert.equal(make(1).winner(), null);
});

test('a whole round as the shell plays it (create, startStep, step, finish), with the mouse for a body: it rolls by itself, and the results are there', () => {
  pose.players.forEach((p, i) => Object.assign(p, { present: false, lm: null })); const g = game.create(1); pose.mouse.active = true;
  for (let k = 0; k < 30; k++) g.startStep(DT, W, H); assert.equal(g.t, 0);
  const { x, z } = g.balls[0]; run(g, 5); assert.ok(g.balls[0].run > 0.9 && Math.hypot(g.balls[0].x - x, g.balls[0].z - z) > 5);
  run(g, ROUND + DT); assert.ok(g.over); g.finish(W, H); g.holdStep(DT, W, H); assert.ok(g.tally()[0].value > 20); pose.mouse.active = false;
});
