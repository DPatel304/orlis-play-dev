/* Robot Rope: two robots turn a rope and everyone jumps it together. Every round's plan is its own, keeps the pacing rules, gets quicker, and fools everybody with ropes that hang, dawdle or go
   back; a jump in time is a star (three on a golden rope); too early or none is a flight off the screen, and out until the next round, stars kept; the round ends with the last one out; a Cubo is there for every child all round and follows jumps only,
   hopping along by itself while the camera cannot see the child; the mouse can play; and every part draws with the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { EARLY, LATE, timeline } from '../src/games/robot-rope/game.js';
import { ROUND, plan, ropeAt } from '../src/games/robot-rope/turns.js';
import { FLY, TRIPS } from '../src/games/robot-rope/fly.js';
import { FOOT, midOf } from '../src/games/robot-rope/art.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, SEED = 1, BEATS = plan(SEED), MOST = BEATS.length + 2 * 4;
const make = (n) => game.create(n, SEED);
function players(n){
  pose.mouse.active = false; pose.mouse.clicks = 0;
  pose.players.forEach((p, i) => {
    const x = (i + 0.5) / Math.max(1, n);
    Object.assign(p, { present: i < n, centre: { x, y: 0.5 }, scale: 0.3, lm: i < n ? Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })) : null });
  });
}
/* child i's body is off the ground, a real hop's arc, when the hop began at `at` */
const hopping = (i, t, at) => {
  const u = (t - at) / 0.5, up = u > 0 && u < 1 ? 0.06 * 4 * u * (1 - u) : 0, p = pose.players[i];
  p.centre.y = 0.5 - up; for (const a of [27, 28]) p.lm[a].y = 0.5 - up;
};
const to = (g, t, each = () => {}) => { while (g.t < t - 1e-9){ each(g); g.step(DT, W, H); } return g; };
/* a child who jumps `before` seconds ahead of every rope */
const jumper = (i, before = 0.3) => (g) => { const b = BEATS.find(o => g.t < o.t - before + 0.6); hopping(i, g.t, b ? b.t - before : 999); };
const SEEDS = Array.from({ length: 60 }, (_, k) => k * 7919 + 1);

test('on Home (0284): 90 s, whole body, one move, no words or move card in play', () => {
  assert.ok(GAMES.some(g => g.id === 'robot-rope') && !LABS.some(g => g.id === 'robot-rope'));
  assert.equal(game.secs, 90); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['jump']);
  const h = make(2).hud(); assert.equal(h.words, undefined); assert.equal(h.card, undefined); assert.equal(h.top.badges.length, 1); assert.equal(make(1).hud().top, null);
});

test('every round is a different plan; each keeps the pacing rules, gets quicker, and leaves time for a jump at each rope', () => {
  assert.notDeepEqual(plan(1), plan(2)); assert.deepEqual(plan(5), plan(5));
  for (const seed of SEEDS){
    const turns = plan(seed), r = checkTimeline(timeline(turns)), gaps = (a, b) => { const g = turns.slice(1).map((o, k) => o.t - turns[k].t).filter((_, k) => turns[k].t >= a && turns[k].t < b); return g.reduce((x, y) => x + y, 0) / g.length; };
    assert.ok(r.ok && !r.fails, seed + JSON.stringify(r.rules.filter(x => x.status === 'fail')));
    assert.equal(turns.filter(b => b.gold).length, 4); assert.ok(turns.at(-1).t > 84 && turns.at(-1).t <= 87.5);
    assert.ok(turns.every((o, k) => !k || o.t - turns[k - 1].t > EARLY + LATE), 'one jump is never read for two ropes'); assert.ok(gaps(70, 90) < gaps(0, 20) * 0.9, 'quicker');
  }
});

test('plain ropes only for the first turns, then hanging, slowing and turning back, first one at a time and then mixed', () => {
  for (const seed of SEEDS){
    const turns = plan(seed), kinds = turns.map(b => b.kind), tricks = kinds.filter(k => k !== 'plain');
    assert.ok(turns.every(b => b.t < 18 ? b.kind === 'plain' : true)); assert.deepEqual(tricks.slice(0, 3), ['hang', 'slow', 'back']);
    assert.ok(tricks.length >= 8 && tricks.length < turns.length * 0.75, `${tricks.length} of ${turns.length}`);
  }
});

test('the rope never jumps, is under the feet on every beat, and does what each trick says', () => {
  for (const seed of SEEDS.slice(0, 12)){
    const turns = plan(seed), at = (t) => ropeAt(turns, t);
    for (let t = 0, was = at(0); t < ROUND; t += 1 / 120){ const a = at(t), d = Math.abs(a - was); assert.ok(Math.min(d, 2 * Math.PI - d) < 0.21, `${seed} at ${t}`); was = a; }
    for (const b of turns){
      assert.ok(Math.abs(at(b.t - 1e-6)) < 0.01);
      if (b.kind === 'hang') assert.ok(Math.abs(at(b.drop - 0.5)) > 3 && b.t - b.drop < 0.6 + 1e-9, 'high over the heads, then down in no time');
      if (b.kind === 'slow') assert.ok(Math.abs(at(b.drop - 0.6)) < 1.6 && Math.abs(at(b.drop)) > 0.9, 'low already, and hardly moving');
      if (b.kind === 'back') assert.ok(Math.sign(at(b.drop)) === -Math.sign(at(b.t - 0.1)), 'comes from the other side after all');
    }
  }
  assert.ok(midOf(0) < FOOT && midOf(0) > FOOT - 0.02 && midOf(Math.PI) < 0.35, 'just over the ground, and clear of the heads');
});

test('jumping every rope wins a star each and three for a golden one; standing still is out at the first rope', () => {
  players(2); const g = to(make(2), ROUND + 0.1, jumper(0));
  assert.deepEqual(g.score.slice(0, 2), [MOST, 0]); assert.equal(g.over, true); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), MOST);
  assert.deepEqual([g.tries, g.cleared], [BEATS.length + 1, BEATS.length]); assert.equal(g.tally().length, 2);
});

test('a jump a little late still counts, one far too soon does not', () => {
  players(1); assert.equal(to(make(1), 14, jumper(0, -0.1)).score[0], 3);
  players(1); const g = to(make(1), 14, jumper(0, 1.1)); assert.equal(g.score[0], 0); assert.equal(g.over, true);
});

test('whoever jumps in time is off the ground as the rope goes under, whenever they set off, and higher on a golden rope', () => {
  for (const before of [0.15, 0.3, 0.45]){
    players(1); const g = make(1), lift = new Map();
    to(g, 27, (g) => { jumper(0, before)(g); const b = BEATS.find(o => Math.abs(o.t - g.t) < DT / 2 + 1e-6); if (b) lift.set(b.t, g._lift(0)); });
    for (const [t, l] of lift) assert.ok(l > 0.02, `${before} s ahead, rope at ${t}: ${l}`);
    assert.ok(lift.size >= 6);
  }
});

test('a child the rope catches flies off and is out for good, keeping their stars; the others play on; the round ends when nobody is left', () => {
  players(2); const both = (g) => { jumper(0)(g); jumper(1)(g); if (g.t > 9 && g.t < 11) hopping(1, g.t, 999); if (g.t > 20) hopping(0, g.t, 999); }, g = to(make(2), 9, both), t = BEATS[2].t; assert.equal(g.run, 2);
  to(g, t + LATE - 0.1, both); assert.ok(g.kids[1].fly.t < 0 && !g.kids[0].fly, 'the rope has them');
  to(g, t + LATE + 0.1, both); assert.ok(g.kids[1].fly.t > 0);
  to(g, t + LATE + FLY + 0.1, both); assert.equal(g._cubo(1, 0.28), null); assert.equal(g.over, false);
  to(g, 20, both); assert.equal(g.score[1], 2); assert.equal(g.score[0], 5); assert.ok(g.run > 0);
  while (!g.over && g.t < 40){ both(g); g.step(DT, W, H); } assert.ok(g.t < 27); assert.equal(g.tally().length, 2);
});

test('a jump just as the rope has them still saves them', () => {
  players(1); const g = to(make(1), BEATS[0].t + 0.15); assert.ok(g.kids[0].fly); g.watch.step = () => [0]; g.step(DT, W, H); assert.equal(g.kids[0].fly, null); g.watch.step = () => []; assert.equal(g.over, false); to(g, 5); assert.equal(g.score[0], 1); assert.equal(g.kids[0].fly, null);
});

test('every flight starts in the child\'s place and ends with nothing to see, and only one Cubo at a time is against the glass', () => {
  for (const [name, trip] of Object.entries(TRIPS)) for (const d of [-1, 1]) for (const x of [0.31, 0.5, 0.69]){
    const o = { W, H, x: x * W, y: 850, h: 240, d }, path = Array.from({ length: 241 }, (_, k) => trip(k / 240 * FLY, o)), near = (k) => Math.hypot(k.x - o.x, k.y - o.y);
    assert.ok(near(path[0]) < 2, name); const end = path.at(-1), half = o.h * (end.k ?? 0) / 2;
    assert.ok(end.star != null ? Math.abs(end.star) < 0.01 : end.x < -half || end.x > W + half || end.y > H + half, `${name} ${JSON.stringify(end)}`);
  }
  players(4); const g = make(4); let glass = 0; to(g, 12, () => { glass = Math.max(glass, g.kids.filter(k => k.fly?.trip === 'splat').length); }); assert.equal(glass, 1);
});

test('the Cubo of a child the camera cannot see stays, hops along by itself, and is never caught; the places stay', () => {
  players(3); const g = to(make(3), 2), spots = [0, 1, 2].map(i => g._spot(i)); assert.deepEqual([...spots].sort(), spots);
  pose.players[1].present = pose.players[2].present = false; let caught = 0; const lift = [];
  to(g, 40, () => { jumper(0)(g); if (g.kids.some(k => k.fly)) caught++; if (BEATS.some(b => Math.abs(b.t - g.t) < DT / 2)) lift.push(g._lift(2)); assert.ok(g._cubo(1, 0.28)); });
  assert.equal(caught, 0); assert.ok(lift.length > 8 && lift.every(l => l > 0.02)); assert.equal(g.score[1] + g.score[2], 0);
  players(3); pose.players[0].centre.x = 0.9; to(g, 44, jumper(2)); assert.ok(g.score[2] > 0); assert.deepEqual([0, 1, 2].map(i => g._spot(i)), spots);
  pose.players.forEach(p => { p.present = false; }); to(g, 56); assert.ok(g.over, 'nobody is there any more');
});

test('a child away for more than a moment rests in grey: their Cubo stands still, and a rope just as they are seen again spares them', () => {
  players(1); pose.admit = new Set([0]); const g = to(make(1), BEATS[1].t - 0.5, jumper(0)), p = pose.players[0]; Object.assign(p, { present: false, goneAt: pose.clock() - 5000, lostFor: 0 });
  to(g, BEATS[1].t + 1); assert.equal(g._lift(0), 0); to(g, BEATS[2].t - 0.2); assert.equal(g.kids[0].fly, null);
  p.present = true; to(g, BEATS[2].t + 1); assert.equal(g.kids[0].fly, null); to(g, BEATS[3].t + 1); assert.ok(g.kids[0].fly, 'and is caught by the next one'); pose.admit = null;
});

test('the shell makes every round for four: only who joined has a Cubo, in the middle between the robots', () => {
  players(2); pose.admit = new Set([0, 1]);
  try { const g = to(make(4), 1); assert.deepEqual(g._seats(), [0, 1]); assert.ok(Math.abs(g._spot(0) + g._spot(1) - 1) < 1e-9); } finally { pose.admit = null; }
});

test('arms and legs are never read: the same Cubo whatever the hands do', () => {
  players(1); const g = to(make(1), 2), still = JSON.stringify(g._cubo(0, 0.28)); for (const a of [13, 14, 15, 16, 25, 26]) pose.players[0].lm[a] = { x: 0.1, y: 0.1, v: 1 };
  g.step(DT, W, H); assert.equal(JSON.stringify(g._cubo(0, 0.28)), still);
});

test('through "Finished!" the Cubos still hop with the children, and nothing more is won', () => {
  players(1); const g = to(make(1), ROUND + 0.1, jumper(0)), won = g.teamTotal(); let hopped = false;
  for (let t = 0; t < 1.5; t += DT){ hopping(0, t, 0.5); g.holdStep(DT, W, H); hopped ||= !!g.kids[0].hop; }
  assert.ok(hopped && g.fin); assert.equal(g.teamTotal(), won);
});

test('the mouse can play it: a click is a jump', () => {
  players(1); pose.mouse.active = true; const g = make(1);
  to(g, 14, (g) => { if (BEATS.some(b => Math.abs(b.t - 0.3 - g.t) < DT / 2)) pose.mouse.clicks++; }); assert.equal(g.score[0], 4); pose.mouse.active = false;
});

test('it draws at every stage with the save stack balanced', () => {
  const st = { depth: 0, min: 0 }, c = new Proxy(() => c, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; } : k === 'restore' ? () => { st.min = Math.min(st.min, --st.depth); } : () => c, set: () => true, apply: () => c });
  players(4); const g = make(4); g.draw(c, W, H); g.startStep(DT, W, H);
  for (const t of [3.6, 4.2, 5, 5.5, 6.2, 12.2, 26, 26.4, 58, 76, 87.1, 90.1]){ to(g, t, jumper(1)); g.draw(c, W, H); }
  g.resultsView(true); g.draw(c, W, H); assert.deepEqual(st, { depth: 0, min: 0 });
});
