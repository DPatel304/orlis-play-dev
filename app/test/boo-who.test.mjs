/* Boo Who: an arm is a flashlight. The plan meets the pacing rules; a ghost keeps its light and nobody can lose; the arm reaches the whole screen whatever a child's size; the flying books only put a light out;
   the giant needs everybody but the party always comes; a team plays well at any size and speed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game from '../src/games/boo-who/game.js';
import { aimOf, away, BOOKS, DARK, EYE, GIANT, HOLD, LATEST, place, ROUND, SURPRISES, timeline } from '../src/games/boo-who/house.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`), rand = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/* child i does what act says: { x, y } points there, 'duck' ducks, null keeps the hands down; told to the game without a body */
function make(n, act = () => null, seed = 7){
  pose.mouse.active = false; pose.players.forEach((p, i) => Object.assign(p, { present: i < n, lm: null }));
  const g = game.create(n, { rnd: rand(seed) });
  g._read = (dt) => { for (let i = 0; i < n; i++){ const k = g.kids[i], a = act(i, g); g.seen[i] = true; k.dark = Math.max(0, k.dark - dt); if (a === 'duck') k.ducked = g.t; k.up = !!a?.x; if (k.up) for (const q of ['x', 'y']) k[q] += (a[q] - k[q]) * (1 - Math.exp(-dt * 7)); } }; return g;
}
const run = (g, until, each = () => {}) => { while (g.t < until - 1e-9 && !g.over){ g.step(DT, W, H); each(g); } return g; };
const good = (i, g) => { const a = g.ask(i); return a?.do === 'duck' ? 'duck' : a; };
const alone = (g, x = 0) => { const o = { ...g._ghost('one', { x, y: 0.5, z: -3 }), sway: 0, born: g.t - 2, life: 99 }; g.ghosts = [o]; g._spawn = () => {}; g.next = SURPRISES.length; return o; };

test('a test game (LABS): 90 s, the whole body, and the plan meets every pacing rule', () => {
  assert.ok(LABS.some(g => g.id === 'boo-who') && !GAMES.some(g => g.id === 'boo-who')); assert.equal(game.secs, 90); assert.equal(game.noHands, true);
  const r = checkTimeline(timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a place on the screen and a place in the house are the same place', () => {
  for (const [x, y] of [[0.5, 0.5], [0.1, 0.3], [0.9, 0.7]]) for (const far of [6, 20]){ const p = place(...away(x, y, far)); near(p.x, x); near(p.y, y); }
  assert.ok(place(0, 0, 0).y > place(0, 2, 0).y && place(1, 0, 0).x > 0.5 && place(0, 0, 0).k > place(0, 0, -9).k && EYE[2] > 0);
});

test('an arm reaches the left, the right, the top and the bottom of where ghosts can be', () => {
  /* a hand an arm's length (0.9 of a torso) from the shoulder, as an elbow and a wrist allow */
  for (const way of [-1, 1]){ assert.ok(aimOf(way * 0.85, way, -0.3)[0] * way > (way > 0 ? 0.86 : -0.14)); const [x] = aimOf(-way * 0.3, way, -0.3); assert.ok(way * (0.5 - x) > 0.25); }
  assert.ok(aimOf(0, 1, -0.8)[1] < 0.2 && aimOf(0, 1, 0.1)[1] > 0.7);
});

test('a second of light and the sheet comes off; a light that slips off loses nothing; two are more than twice as quick', () => {
  const secs = (n, act) => { const g = make(n, act), o = alone(g); let t = 0; while (!o.off && t < 9){ g.step(DT, W, H); t += DT; } return t; }, on = (g) => g.at(g.ghosts[0]) || null;
  const one = secs(1, (i, g) => on(g)), two = secs(2, (i, g) => on(g)); assert.ok(one > HOLD && one < HOLD + 0.8, `${one}`); assert.ok(two < one - HOLD * 0.4, `${two}`);
  let shine = true; const g = make(1, (i, g) => shine ? on(g) : null), o = alone(g); while (o.fill < 0.6) g.step(DT, W, H); shine = false; run(g, g.t + 0.5); const had = o.fill; run(g, g.t + 5); near(o.fill, had);
  shine = true; run(g, g.t + 1.5); assert.equal(g.found, 1); assert.equal(g.kids[0].found, 1);
});

test('a ghost nobody lights floats away by itself, and nothing is counted against anybody', () => {
  const g = make(2), seen = new Set(); run(g, 24, () => g.ghosts.forEach(o => { if (o.bye) seen.add(o.n); })); assert.ok(seen.size > 3); assert.equal(g.found, 0); assert.ok(g.ghosts.length);
});

test('ghosts are always inside the picture, and there is always one to find', () => {
  for (const n of [1, 4]) for (const seed of [1, 2, 3]){ let none = 0, most = 0; run(make(n, good, seed), GIANT - 1, (g) => {
    const open = g.ghosts.filter(o => !o.off && !o.bye); none = open.length ? 0 : none + DT; most = Math.max(most, none);
    for (const o of open) if (g.t - o.born > 1){ const p = g.at(o); assert.ok(p.x > 0.06 && p.x < 0.94 && p.y > 0.08 && p.y < 0.8, `${o.kind} ${p.x} ${p.y}`); }
  }); assert.ok(most < 2, `${most}`); }
});

test('the books put out the light of whoever stands, for a moment, and never of whoever ducks', () => {
  const g = make(2, (i, g) => i && g.flight != null ? 'duck' : null); run(g, BOOKS[0] + 0.4); assert.ok(g.kids[0].dark > 0); assert.equal(g.kids[1].dark, 0); run(g, g.t + DARK + 0.1); assert.equal(g.kids[0].dark, 0);
});

test('the giant: everybody fills their own part, a quick child helps, and the party comes whatever anybody does', () => {
  const party = (n, act) => { const g = make(n, act); let at = 0; run(g, ROUND + DT, () => { at ||= g.giant?.off || 0; }); assert.ok(g.over); return at; };
  for (const n of [1, 2, 4]) assert.ok(party(n, good) < LATEST - 1, `${n}`);
  assert.ok(party(4, (i, g) => i < 3 ? good(i, g) : null) < LATEST); assert.ok(party(4) <= LATEST + 0.1);
});

test('the lesson: a light finds a ghost, then a duck lets the books by, each in its three seconds; a child is only asked for the move of the moment', () => {
  const g = make(1, good), secs = game.create(1).howTo().steps.map(s => s.secs); assert.equal(g.teach(0), false); run(g, g.t + secs[0]); assert.ok(g.found); assert.equal(g.needs(0), 'reach');
  assert.equal(g.teach(1), true); assert.equal(g.ghosts.length, 0); run(g, g.t + 1); assert.equal(g.needs(0), 'duck'); run(g, g.t + secs[1] - 1); assert.equal(g.flock, 1); assert.equal(g.kids[0].dark, 0); assert.equal(g.ghosts.length, 0);
});

test('with no WebGL the flat house draws every part of a round', () => {
  const c = new Proxy({}, { get: (t, p) => t[p] ??= () => ({ addColorStop(){}, width: 1 }), set: (t, p, v) => { t[p] = v; return true; } }), g = make(2, good);
  run(g, ROUND + DT, () => { if (Math.round(g.t / DT) % 10 === 0) g.draw(c, W, H); }); assert.equal(g.view, null);
});

test('children on their own and in fours find plenty, everybody finds some, and the results are the team\'s', () => {
  for (const n of [1, 2, 4]) for (const seed of [1, 2]){ const g = run(make(n, good, seed), ROUND + DT); assert.ok(g.found > 18 + n * 4, `${n}: ${g.found}`); assert.equal(g.teamTotal(), g.found); assert.equal(g.winner(), null); assert.equal(g.tally().length, n); assert.ok(g.tally().every(r => r.value > 4), g.tally().map(r => r.value).join(' ')); }
});
