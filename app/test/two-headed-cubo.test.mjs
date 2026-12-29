/* Two-Headed Cubo: two children share one Cubo, one the arms and one the legs, and race another pair to the car. The plan meets the pacing rules; the arms are only the arms child's and the
   steps only the legs child's; hands are sticky and let go where a thing belongs; a foot goes into its boot and stamps up the toast; a thing in the way holds them up and costs nothing;
   a child with no partner is both; the pair that is away first wins together; with one Cubo there is no race; the mouse can play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { L, pose } from '../src/tracking/pose.js';
import game, { timeline, FIRST, GRAB, JOBS, POP, REACH, ROUND, STAGES } from '../src/games/two-headed-cubo/game.js';
import { PEDAL } from '../src/games/two-headed-cubo/art.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, SIZE = 0.15;
/* child i: hand { side, x, y } held out (torso lengths from the middle of the shoulders), knee -1 or 1 up */
function stand(i, n, { hand = null, knee = 0, size = SIZE } = {}){
  const p = pose.players[i], x = (i + 0.5) / n, at = (dx, dy) => ({ x: x + dx * size * H / W, y: 0.45 + dy * size, v: 1 }), lm = Array.from({ length: 33 }, () => at(0, 0));
  for (const [s, sh, hip, kn, an] of [[-1, L.L_SHOULDER, L.L_HIP, L.L_KNEE, L.L_ANKLE], [1, L.R_SHOULDER, L.R_HIP, L.R_KNEE, L.R_ANKLE]]){
    const up = knee === s ? 0.45 : 0; lm[sh] = at(s * 0.34, 0); lm[hip] = at(s * 0.25, 1); lm[kn] = at(s * 0.25, 1.8 - up); lm[an] = at(s * 0.25, 2.6 - up);
  }
  const put = (s) => hand && hand.side === +(s > 0) ? at(hand.x, hand.y) : at(s * 0.45, 0.95);
  Object.assign(p, { present: true, centre: { x, y: 0.5 }, scale: size * 2.4, lm, clm: null, hands: { left: put(-1), right: put(1) } });
}
function players(n){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n); }
const steps = (g, secs, each = () => {}) => { for (let k = 0; k < secs / DT - 1e-6; k++){ each(k * DT); g.step(DT, W, H); } return g; };
/* child i does what the game needs of them, a knee up and down every 0.6 s */
const helper = (i, n) => (g) => { const { hand, step } = g.help(i), u = (g.t % 0.6) / 0.6, turn = Math.floor(g.t / 0.6) % 2 ? 1 : -1; stand(i, n, { hand, knee: u < 0.5 ? (step === 'march' ? turn : step || 0) : 0 }); };
const play = (g, n, who, until = ROUND) => { while (!g.over && g.t < until){ for (const i of who) helper(i, n)(g); g.step(DT, W, H); } return g; };
/* one knee up and down */
const lift = (g, i, n, knee) => { steps(g, 0.3, () => stand(i, n, { knee })); steps(g, 0.3, () => stand(i, n)); };
const start = (n) => { players(n); return steps(game.create(n), 1); };

test('a test game: 90 s, the whole body, no words or move card in play, both rules in How to play', () => {
  assert.ok(LABS.some(g => g.id === game.id) && !GAMES.some(g => g.id === game.id));
  assert.equal(game.secs, ROUND); assert.equal(ROUND, 90); assert.equal(game.noHands, true);
  const g = game.create(4); assert.equal(g.card, undefined); assert.equal(g.hud().words, undefined); assert.deepEqual(g.howTo().steps.map(s => s.move), ['reach', 'march']);
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline());
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('pairs are made left to right, and a child with no partner is both the arms and the legs', () => {
  const pairs = (n) => { const g = start(n); return g.pairs.map((p, k) => g._who(k)); };
  assert.deepEqual(pairs(4), [{ arms: 0, legs: 1 }, { arms: 2, legs: 3 }]);
  assert.deepEqual(pairs(3), [{ arms: 0, legs: 1 }, { arms: 2, legs: 2 }]);
  assert.deepEqual(pairs(2), [{ arms: 0, legs: 1 }]); assert.deepEqual(pairs(1), [{ arms: 0, legs: 0 }]);
  const g = start(4); pose.players[1].present = false; assert.deepEqual(g._who(0), { arms: 0, legs: 0 });
});

test('the arms are the arms child\'s alone and the steps the legs child\'s alone', () => {
  const g = start(2), b = g.pairs[0].b, hand = { side: 1, x: 1, y: -0.8 };
  lift(g, 0, 2, 1); assert.equal(b.to, 0);
  lift(g, 1, 2, 1); assert.ok(b.to > 0); lift(g, 1, 2, -1); assert.ok(Math.abs(b.to) < 1e-9);
  const y = b.hands[1].y; steps(g, 1, () => stand(1, 2, { hand })); assert.ok(Math.abs(b.hands[1].y - y) < 0.05);
  steps(g, 1, () => stand(0, 2, { hand })); assert.ok(b.hands[1].y < y - 0.2);
});

test('a small child\'s arms reach as far as a grown-up\'s', () => {
  const far = [0.09, 0.2].map(size => { players(1); const g = game.create(1); steps(g, 3, () => stand(0, 1, { size, hand: { side: 1, x: 1, y: 0.4 } })); return g.pairs[0].b.hands[1].x; });
  assert.ok(Math.abs(far[0] - far[1]) < 0.01 && Math.abs(far[0] - REACH) < 0.03, far.join());
});

test('a hand sticks to the shirt and lets go of it on the body; a foot goes into its boot', () => {
  const g = start(1), p = g.pairs[0], shirt = p.things[0];
  while (shirt.state !== 'held'){ const s = g.help(0).hand; stand(0, 1, { hand: s, knee: g.t % 0.6 < 0.3 ? g.help(0).step : 0 }); g.step(DT, W, H); assert.ok(g.t < 15); }
  assert.ok(p.b.hands.some(h => h.hold === shirt)); assert.equal(p.b.shirt, false);
  play(g, 1, [0], g.t + 4); assert.equal(shirt.state, 'done'); assert.equal(p.b.shirt, true);
  play(g, 1, [0], 45); assert.ok(p.stage >= 1); assert.ok(p.b.boots.every(Boolean) && p.b.hats.every(Boolean));
});

test('a stamp on the pedal throws up a slice of toast; one nobody catches drops back and can be thrown again', () => {
  const g = start(1), p = g.pairs[0]; p.stage = 1; p.things = g._things(1); p.b.to = p.b.x = PEDAL - 0.07;
  const up = () => p.things.filter(o => o.state === 'fly').length, was = p.score;
  g._land(p, 0); assert.equal(up(), 0, 'a foot beside the pedal'); g._land(p, 1); assert.equal(up(), 1); g._land(p, 1); assert.equal(up(), 1, 'one at a time');
  steps(g, POP + 0.1, () => stand(0, 1)); assert.equal(up(), 0); assert.equal(p.score, was); assert.equal(p.things.filter(o => o.kind === 'toast' && o.state === 'wait').length, 2);
});

test('a thing on the path holds the Cubo up until the arms knock it away', () => {
  const g = start(2), p = g.pairs[0]; p.stage = 2; p.things = g._things(2); steps(g, 0.5);
  for (let k = 0; k < 20; k++) lift(g, 1, 2, k % 2 ? 1 : -1);
  const at = p.walked; assert.ok(at > 0 && at < STAGES[2][0].at); assert.equal(p.score, 0);
  play(g, 2, [0, 1], g.t + 6); assert.ok(p.walked > at && p.score > 0);
});

test('one, two, three and four who all help get to the car in time, and the round ends once everybody is away', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = play(game.create(n), n, [...Array(n).keys()]);
    assert.ok(g.pairs.every(p => p.home != null), `${n}: ${g.pairs.map(p => p.score)} of ${JOBS}`); assert.ok(g.over && g.t < ROUND);
  }
});

test('the pair that is away first gets the extra points and wins together', () => {
  players(4); const g = play(game.create(4), 4, [2, 3]);
  assert.equal(g.pairs[1].score, JOBS + FIRST); assert.deepEqual(g.winner(), [2, 3]);
  assert.deepEqual(g.tally().map(r => r.value), [g.pairs[0].score, g.pairs[0].score, JOBS + FIRST, JOBS + FIRST]);
  assert.equal(g.teamTotal, undefined); g.pairs[0].score = g.pairs[1].score; assert.equal(g.winner(), -1);
});

test('one Cubo is no race: everybody did it together', () => {
  players(2); const g = play(game.create(2), 2, [0, 1]); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), JOBS);
});

test('the mouse is a hand, and a click a step towards it', () => {
  players(1); const m = pose.mouse, g = game.create(1), b = g.pairs[0].b; Object.assign(m, { active: true, x: 0.6, y: 0.5 }); steps(g, 1);
  assert.ok(Math.hypot(b.hands[1].x - 0.1 * W / H, b.hands[1].y - 0.5) < GRAB); m.clicks = (m.clicks || 0) + 1; steps(g, 0.5); assert.ok(b.to > 0); m.active = false;
});

test('it draws at every stage with the save stack balanced, before the first step too', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  for (const n of [1, 4]){ players(n); const g = game.create(n), who = [...Array(n).keys()]; g.draw(c, W, H); for (let t = 2; !g.over; t += 2){ play(g, n, who, t); g.draw(c, W, H); } g.holdStep(DT, W, H); g.resultsView(true); g.draw(c, W, H); }
  game.cover(c, 600, 600); assert.equal(depth, 0);
});
