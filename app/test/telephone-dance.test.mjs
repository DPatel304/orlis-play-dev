/* Telephone Dance: a dance passed from child to child. The plan against the pacing rules; Cubo's dances; a dance read back from body points as it was danced; how much of one
   survives in another; whole rounds with scripted dancers, one to four, one who wanders off, and nobody at all. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, PLAYER_COLORS } from '../src/tracking/pose.js';
import { bodyFromAngles } from '../src/games/labs/mirror-cubo-math.js';
import { CubeKid } from '../src/ui/cube-kid.js';
import { checkTimeline } from '../src/games/pacing.js';
import { GAMES, LABS } from '../src/games/index.js';
import game, { turnLine } from '../src/games/telephone-dance/game.js';
import { MOVES, PASSES, TURN, GO, DANCE, RATE, FRAMES, ROUND, REVEAL, PARTY, timeline, frame, at, newDance, hipsOf, read, survived } from '../src/games/telephone-dance/dance.js';

const DT = 1 / 30, W = 1920, H = 1080, rnd = (s = 7) => CubeKid.seededRandom(s);
/* child i of n in frame f, their torso T picture heights */
const points = (f, x, T) => bodyFromAngles(f, { x: x + f.x * T * 9 / 16, y: 0.6 - f.up * T, torso: T, lean: f.lean });
function stand(i, n, f = frame(), T = 0.16){
  const x = (i + 0.5) / n; Object.assign(pose.players[i], { present: true, lm: points(f, x, T), clm: null, centre: { x, y: 0.5 } });
}
function players(n){ pose.mouse.active = false; pose.players.forEach(p => { p.present = false; }); for (let i = 0; i < n; i++) stand(i, n); }
/* a round to `until`; dances(i, frame asked) is what child i does */
function run(g, n, until, dances = (i, f) => f, T){ while (g.t < until - 1e-9){ for (let i = 0; i < n; i++) if (pose.players[i].present) stand(i, n, dances(i, g.ask(i)) || frame(), T); g.step(DT, W, H); } return g; }

test('on Home (0284): 90 s, the whole body, one move, no words or score in play', () => {
  assert.ok(GAMES.some(g => g.id === 'telephone-dance') && !LABS.some(g => g.id === 'telephone-dance'));
  assert.equal(game.secs, ROUND); assert.equal(game.noHands, true); assert.deepEqual(game.moves, ['dance']);
  players(2); const g = run(game.create(2), 2, 30); assert.equal(g.hud().words, undefined); assert.ok(g.hud().score.every(v => v === 0)); assert.equal(g.card, undefined);
});

test('the plan meets every pacing rule', () => {
  const r = checkTimeline(timeline()); assert.ok(r.ok, JSON.stringify(r.rules.filter(x => x.status === 'fail')));
});

test('a dance is four moves, one of each kind, four seconds, and another round has another', () => {
  const a = newDance(rnd(3)), b = newDance(rnd(99));
  assert.equal(a.length, FRAMES); assert.equal(MOVES.length, DANCE); assert.notDeepEqual(a, b); assert.ok(a.some(f => Math.abs(f.up) > 0.2));
  assert.deepEqual(at(a, 0), a[0]); assert.deepEqual(at(a, 99).armL.map(Math.round), a.at(-1).armL.map(Math.round));
});

test('a dance is read back as it was danced, by a small child and a grown-up', () => {
  for (const T of [0.09, 0.2]) for (const s of [1, 2, 3, 4, 5]){
    const d = newDance(rnd(s)), home = hipsOf(points(frame(), 0.5, T)), got = d.map(f => read(points(f, 0.5, T), home));
    assert.ok(survived(d, got) > 0.98, `size ${T}, dance ${s}: ${survived(d, got)}`);
    got.forEach((f, i) => assert.ok(Math.abs(f.up - d[i].up) < 0.02 && Math.abs(f.x - d[i].x) < 0.02));
  }
});

test('what survives: all of the same dance, a little late too; none of standing still; less with a move changed, less again with another dance', () => {
  const a = newDance(rnd(3)), late = a.map((_, i) => at(a, i / RATE - 0.4)), changed = a.map((f, i) => i / RATE > 2 && i / RATE < 3 ? frame() : f), other = newDance(rnd(99));
  assert.equal(survived(a, a), 1); assert.ok(survived(a, late) > 0.85); assert.equal(survived(a, a.map(() => frame())), 0);
  assert.ok(survived(a, changed) < 0.9 && survived(a, changed) > 0.5); assert.ok(survived(a, other) < survived(a, changed));
});

test('the dance goes left to right and round again, each child shown the one before', () => {
  for (const n of [1, 2, 3, 4]){
    players(n); const g = run(game.create(n, { rnd: rnd() }), n, REVEAL + DT);
    assert.deepEqual(g.versions.map(v => v.who), [-1, ...Array.from({ length: PASSES }, (_, k) => k % n)]);
    assert.ok(g.versions.every(v => v.track.length === FRAMES)); assert.ok(g.kept > 90, `${n} perfect dancers keep it: ${g.kept}`);
  }
});

test('a changed move is passed on, wears the crown, and costs some of the score', () => {
  players(3); const wave = frame({ armL: [-20, -160], armR: [100, 10], legR: [40, 40] });
  const g = game.create(3, { rnd: rnd() }); run(g, 3, ROUND + DT, (i, f) => f && i === 1 && g.t < 2 * TURN ? wave : f);
  assert.equal(g.funniest, 2); assert.ok(g.versions[2].kept < 0.5); assert.ok(g.versions[3].kept > 0.9, 'the next child danced what they saw'); assert.ok(g.kept < 95 && g.kept > 60, `one of five turns went wrong: ${g.kept}`);
  assert.equal(g.over, true); assert.equal(g.winner(), null); assert.equal(g.teamTotal(), g.kept); assert.match(g.summary(), /remembered \d+%/);
  assert.deepEqual(g.tally().map(r => [r.color, r.quiet]), [0, 1, 2].map(i => [PLAYER_COLORS[i], true]));
});

test('a child who has gone is passed over, one who goes in the middle passes the dance on as it was, and nobody at all ends well', () => {
  players(2); const g = run(game.create(2, { rnd: rnd() }), 2, TURN - 1); pose.players[1].present = false; run(g, 2, 3 * TURN + GO); assert.ok(g.versions.slice(1).every(v => v.who === 0));
  pose.players[0].present = false; run(g, 2, 4 * TURN + DT); assert.ok(g.versions[4].skipped); assert.equal(g.versions[4].track, g.versions[3].track);
  players(0); const e = run(game.create(2), 0, ROUND + DT); assert.equal(e.teamTotal(), 0); assert.equal(e.summary(), null); assert.deepEqual(e.tally(), []);
});

test('it draws at every stage with the save stack balanced, before the first step too, and How to play fits one child or more', () => {
  let depth = 0; const grad = { addColorStop(){} };
  const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; assert.ok(depth >= 0); } : /Gradient$/.test(k) ? () => grad : k === 'measureText' ? () => ({ width: 10 }) : () => {} });
  for (const n of [1, 4]){
    players(n); const g = game.create(n); g.draw(c, W, H);
    for (const t of [1, 5, 7.5, 9, 13, 30, 45, REVEAL + 1, 66, 72, PARTY + 2, 89]){ run(g, n, t); g.draw(c, W, H); }
    g.holdStep(DT, W, H); g.draw(c, W, H); assert.equal(g.howTo().steps.length, n > 1 ? 3 : 2);
  }
  assert.equal(depth, 0); assert.match(turnLine(0), /turn!$/);
});
