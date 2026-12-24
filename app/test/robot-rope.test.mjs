/* Robot Rope: two robots turn a rope and everyone jumps it together. The plan meets the pacing rules; the rope is under the feet on every beat and always comes down in the same time; a jump in
   time is a star (three on a golden rope), too early or none is a tumble that costs nothing; the children's Cubos float over every rope they jump; nobody is needed for the rope to go on; the
   mouse can play; and every part draws with the save stack balanced. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { BEATS, GOLD, ROUND, FALL, EARLY, LATE, ropeAt, timeline } from '../src/games/robot-rope/game.js';
import { FOOT, midOf } from '../src/games/robot-rope/art.js';
import { checkTimeline } from '../src/games/pacing.js';
import { LABS, GAMES } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, MOST = BEATS.length + 2 * GOLD.length;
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

test('a test game: 90 s, whole body, one move, no words or move card in play', () => {
  assert.ok(LABS.some(g => g.id === 'robot-rope') && !GAMES.some(g => g.id === 'robot-rope'));
  assert.equal(game.secs, 90); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['jump']);
  const h = game.create(2).hud(); assert.equal(h.words, undefined); assert.equal(h.card, undefined); assert.equal(h.top.badges.length, 1); assert.equal(game.create(1).hud().top, null);
});

test('the plan meets the pacing rules, and every rope is in it', () => {
  const tl = timeline(), r = checkTimeline(tl);
  assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
  for (const b of BEATS) assert.ok(tl.moments.some(m => m.t === b.t && m.move === 'jump'));
});

test('the rope waits over the heads, comes down in front in FALL seconds, is under the feet on the beat and goes up behind', () => {
  for (const { t } of BEATS){
    assert.equal(ropeAt(t - FALL - 0.01), Math.PI); assert.ok(ropeAt(t - 0.3) > 0 && ropeAt(t - 0.3) < Math.PI); assert.equal(ropeAt(t), -Math.PI * 0); assert.ok(ropeAt(t + 0.2) < 0);
  }
  assert.ok(midOf(0) < FOOT && midOf(0) > FOOT - 0.02 && midOf(Math.PI) < 0.35, 'just over the ground, and clear of the heads');
  for (let k = 1; k < BEATS.length; k++) assert.ok(BEATS[k].t - BEATS[k - 1].t > EARLY + LATE, 'one jump is never read for two ropes');
});

test('jumping every rope wins a star each and three for a golden one; standing still wins none and loses nothing', () => {
  players(2); const g = to(game.create(2), ROUND + 0.1, jumper(0));
  assert.deepEqual(g.score.slice(0, 2), [MOST, 0]); assert.equal(g.over, true); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), MOST);
  assert.deepEqual([g.tries, g.cleared, g.best], [BEATS.length * 2, BEATS.length, 0]); assert.equal(g.tally().length, 2);
});

test('a jump a little late still counts, one far too soon does not', () => {
  players(1); assert.equal(to(game.create(1), 14, jumper(0, -0.1)).score[0], 3);
  players(1); const g = to(game.create(1), 14, jumper(0, 1.4)); assert.equal(g.score[0], 0);
});

test('whoever jumps in time is off the ground as the rope goes under, whenever they set off, and higher on a golden rope', () => {
  for (const before of [0.15, 0.4, 0.7]){
    players(1); const g = game.create(1), lift = new Map();
    to(g, 27, (g) => { jumper(0, before)(g); const b = BEATS.find(o => Math.abs(o.t - g.t) < DT / 2 + 1e-6); if (b) lift.set(b.t, g._lift(0)); });
    for (const [t, l] of lift) assert.ok(l > 0.02, `${before} s ahead, rope at ${t}: ${l}`);
    assert.ok(lift.size >= 6);
  }
});

test('a caught child tumbles for a moment, and the team count of clean turns starts again', () => {
  players(2); const both = (g) => { jumper(0)(g); if (g.t < 14) jumper(1)(g); }, g = to(game.create(2), 14, both); assert.equal(g.run, 3);
  to(g, 15.5 + LATE + 0.05, both); assert.equal(g.run, 0); assert.ok(g.kids[1].dizzy > 0 && !g.kids[0].dizzy); to(g, 18, both); assert.equal(g.kids[1].dizzy, 0);
});

test('children coming and going never stop the rope, and they keep their places', () => {
  players(3); const g = to(game.create(3), 5), spots = [0, 1, 2].map(i => g._spot(i)); assert.deepEqual([...spots].sort(), spots);
  pose.players.forEach(p => { p.present = false; }); to(g, 40); players(3); pose.players[0].centre.x = 0.9; to(g, 44, jumper(2)); assert.ok(g.score[2] > 0); assert.deepEqual([0, 1, 2].map(i => g._spot(i)), spots);
  to(g, ROUND + 0.1); assert.ok(g.over);
});

test('through "Finished!" the Cubos still hop with the children, and nothing more is won', () => {
  players(1); const g = to(game.create(1), ROUND + 0.1), won = g.teamTotal(); let hopped = false;
  for (let t = 0; t < 1.5; t += DT){ hopping(0, t, 0.5); g.holdStep(DT, W, H); hopped ||= !!g.kids[0].hop; }
  assert.ok(hopped && g.fin); assert.equal(g.teamTotal(), won);
});

test('the mouse can play it: a click is a jump', () => {
  players(1); pose.mouse.active = true; const g = game.create(1);
  to(g, 14, (g) => { if (BEATS.some(b => Math.abs(b.t - 0.3 - g.t) < DT / 2)) pose.mouse.clicks++; }); assert.equal(g.score[0], 3); pose.mouse.active = false;
});

test('it draws at every stage with the save stack balanced', () => {
  const st = { depth: 0, min: 0 }, c = new Proxy(() => c, { get: (t, k) => k === 'width' ? 10 : k === Symbol.toPrimitive ? () => 0 : k === 'save' ? () => { st.depth++; } : k === 'restore' ? () => { st.min = Math.min(st.min, --st.depth); } : () => c, set: () => true, apply: () => c });
  players(4); const g = game.create(4); g.draw(c, W, H); g.startStep(DT, W, H);
  for (const t of [3.6, 4.2, 12.2, 26, 26.4, 58, 76, 87.1, 90.1]){ to(g, t, jumper(1)); g.draw(c, W, H); }
  g.resultsView(true); g.draw(c, W, H); assert.deepEqual(st, { depth: 0, min: 0 });
});
