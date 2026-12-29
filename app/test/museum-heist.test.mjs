/* Museum Heist on Skates: two pairs take turns to skate out with a vase. Steering is the two together; a slip never ends the run, and only both jumping catches the vase; the other pair picks the traps
   and pulls the alarm; the dearer vase wins for both of its pair; a child alone and a child the camera loses are never stuck. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game from '../src/games/museum-heist/game.js';
import { BELL, bumps, CRACKS, freeX, HELP, JUMPS, LEN, newCourse, PICK, spots, TRAPS, withTraps, worth } from '../src/games/museum-heist/heist.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080, seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function players(n){ pose.players.forEach((p, i) => Object.assign(p, { present: i < n, centre: { x: (i + 0.5) / n, y: 0.5 }, scale: 0.3, lm: null, hands: { left: { x: -1, y: 1 }, right: { x: -1, y: 1 } } })); }
/* a game whose watchers are told what each child does ({ lean, duck, up, jump, move }), so the rules are tested without a body */
function make(n, act = () => ({}), rnd = seeded()){
  players(n); const g = game.create(n, { rnd });
  g._read = () => { g.hops = []; g.kids.forEach((k, i) => { const a = act(i, g) || {}; Object.assign(k, { lean: a.lean || 0, duck: !!a.duck, up: !!a.up, move: a.move || 0 }); if (a.jump){ g.hops.push(i); k.hop = g.t; } }); };
  return g;
}
const run = (g, until, max = 400) => { for (let t = 0; !until(g); t += DT){ assert.ok(t < max, 'took too long'); g.step(DT, W, H); } return g; };
/* a good player: does what the game asks, jumping twice a second */
const good = (i, g) => { const a = g.ask(i); return a ? { lean: a.dir || 0, duck: a.do === 'duck', up: a.do === 'ring', jump: a.do === 'jump' && Math.floor(g.t * 2) !== Math.floor((g.t - DT) * 2) } : {}; };
const skating = (n, act) => run(make(n, act), g => g.started && g.phase === 'run');

test('a test game for the whole body that ends at the van, not at the clock', () => {
  assert.ok(LABS.some(g => g.id === 'museum-heist') && !GAMES.some(g => g.id === 'museum-heist'));
  assert.equal(game.noHands, true); assert.equal(game.finishLine, true); assert.equal(game.create(2).hud().hideClock, true); assert.equal(game.create(2).howTo().steps.length, 4);
});

test('a run meets every pacing rule', () => { const r = checkTimeline(game.timeline()); assert.ok(r.ok && !r.fails, JSON.stringify(r.rules.filter(x => x.status === 'fail'))); });

test('whatever the course and the traps, there is always a way through', () => {
  for (let s = 1; s < 60; s++) for (const a of TRAPS) for (const b of TRAPS) for (const o of withTraps(newCourse(seeded(s)), [a, b])) assert.ok(!bumps(o, freeX(o, 0)), `${o.kind} ${o.open} ${spots(o)}`);
});

test('two pairs, left to right, each with a run through the same museum; every run gets to the van', () => {
  const g = run(make(4, good), g => g.over); assert.deepEqual(g.pairs, [[0, 1], [2, 3]]); assert.equal(g.worths.length, 2);
  for (const w of g.worths) assert.ok(w > 700, `worth ${w}`);
  assert.equal(g.tally().length, 4);
});

test('children who do nothing still get there, with a cracked vase that is worth something', () => {
  const g = run(make(2), g => g.over); assert.ok(g.cracks > 0 && g.cracks <= CRACKS); assert.ok(g.worths[0] >= 50); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), g.worths[0]);
});

test('leaning together steers, leaning apart does not and lets the vase slip', () => {
  const both = skating(2, () => ({ lean: 1 })); run(both, g => g.runT > 0.5); assert.ok(both.x > 1);
  const apart = skating(2, (i) => ({ lean: i ? 1 : -1 })); run(apart, g => g.drop); assert.ok(Math.abs(apart.x) < 0.1);
});

test('one child jumping never catches the vase quickly, both do, and together is faster', () => {
  const secs = (act) => { const g = skating(2, act); g._slip(); const t = g.t; return run(g, g => !g.drop).t - t; };
  const beat = (off) => (i, g) => ({ jump: Math.floor((g.t + (i ? off : 0)) / 1.2) !== Math.floor((g.t - DT + (i ? off : 0)) / 1.2) });
  const alone = secs((i, g) => i ? {} : beat(0)(0, g)), turns = secs(beat(0.6)), together = secs(beat(0));
  assert.ok(alone > HELP); assert.ok(turns < HELP && together < turns, `${alone} ${turns} ${together}`); assert.ok(together >= (JUMPS - 2) * 1.2);
});

test('the guard: statues are left alone, a wriggle makes the vase slip', () => {
  const still = skating(2); still._alert(); run(still, g => !g.guard); assert.equal(still.drop, null);
  const wriggle = skating(2, (i) => ({ move: i ? 1 : 0 })); wriggle._alert(); run(wriggle, g => g.drop); assert.equal(wriggle.guard.caught, true);
});

test('the other pair pull the alarm once, and only both with their hands up', () => {
  const at = (act) => { const g = skating(4, act); g.items = []; g.z = LEN * 0.4; return g; };
  const one = run(at((i) => ({ up: i === 2 })), g => g.runT > BELL * 3); assert.equal(one.guard, null);
  const two = at((i) => ({ up: i > 1 })); run(two, g => g.guard); run(two, g => !g.guard); run(two, g => g.runT > 12); assert.equal(two.guard, null); assert.equal(two.bell.used, true);
});

test('a hand held on a card chooses that trap; nobody choosing holds nothing up', () => {
  const g = make(4); g.step(DT, W, H); assert.equal(g.phase, 'pick');
  pose.players.slice(2).forEach(p => { p.hands.right = { ...g.cardAt(2) }; }); run(g, g => g.phase === 'run', 4); assert.deepEqual(g.traps, [TRAPS[2], TRAPS[2]]);
  run(make(4), g => g.phase === 'run', PICK + 3);
});

test('the dearer vase wins for both of its pair, a tie is a tie, and cracks and seconds both cost', () => {
  const g = make(4); g._pairUp(); g.worths = [700, 800]; assert.equal(g.teamTotal, undefined); assert.deepEqual(g.winner(), [2, 3]); g.worths = [800, 800]; assert.equal(g.winner(), -1);
  assert.ok(worth(1, 50) < worth(0, 50) && worth(0, 60) < worth(0, 50) && worth(CRACKS, 900) > 0);
});

test('one child skates with Cubo, three are a pair and a one, and a child the camera loses is copied from their partner', () => {
  const one = run(make(1, good), g => g.over); assert.ok(one.worths[0] > 700); assert.equal(one.skater3(1).seat, null);
  const three = run(make(3, good), g => g.over); assert.deepEqual(three.pairs, [[0, 1], [2]]);
  const lost = skating(2, good); pose.players[1].present = false; run(lost, g => g.over); assert.ok(lost.worths[0] > 700);
  const empty = skating(2, good); pose.players.forEach(p => { p.present = false; }); run(empty, g => g.over); assert.equal(empty.cracks, 0);
});

test('with no WebGL it still draws every phase, with the save stack balanced', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  const g = make(4, good); g.draw(c, W, H); for (let n = 0; !g.over; n++){ g.step(DT, W, H); if (n % 20 === 0) g.draw(c, W, H); } g.holdStep(DT, W, H); g.draw(c, W, H); game.cover(c, 576, 576);
  assert.equal(depth, 0);
});
