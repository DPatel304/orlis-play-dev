/* The Run game type (src/games/types/run.js, types/run-route.js): Tiny Dash is data and art on top of one engine, the engine exports its route's timeline for the pacing checker (decision 0070),
   and a second Run game made from nothing but data plays through. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRunGame, runTimeline } from '../src/games/types/run.js';
import { makeRoute, M, MOVE_OF, HANDLE } from '../src/games/types/run-route.js';
import { ZONES, MOMENTS, SURPRISES, CELEBRATE, ROUND, route } from '../src/games/tiny-dash/route.js';
import { art, LEAP } from '../src/games/tiny-dash/stages.js';
import { pose } from '../src/tracking/pose.js';
import tinyDash from '../src/games/tiny-dash/game.js';
import { checkTimeline } from '../src/games/pacing.js';

const status = (r, id) => r.rules.find(x => x.id === id).status;

test('Tiny Dash is a Run game: the engine, its route (data) and its art', () => {
  assert.equal(typeof tinyDash.create, 'function'); assert.equal(typeof tinyDash.timeline, 'function');
  assert.equal(tinyDash.secs, ROUND); assert.equal(route.ROUND, ROUND);
  assert.deepEqual(tinyDash.moves, ['run', 'jump', 'duck']);
  for (const z of ZONES) assert.equal(typeof art.stages[z.id], 'function', 'a stage drawer for ' + z.id);
  for (const z of ZONES) assert.ok(['zone', 'setpiece', 'rest', 'finale'].includes(z.kind) && ['warm', 'build', 'peak', 'rest', 'finale'].includes(z.energy), z.id);
  const g = tinyDash.create(2);
  assert.equal(g.R, route); assert.equal(g.art, art);
});

test('the timeline of the route: zones, an action for every ask (treats and the train\'s own stars are not asks), the surprises, the busy things and the celebration, the moves, a cue ahead of each action', () => {
  const tl = tinyDash.timeline();
  assert.equal(tl.secs, ROUND);
  assert.deepEqual(tl.zones.map(z => [z.id, z.t0, z.t1]), ZONES.map(z => [z.id, z.t0, z.t1]));
  const all = MOMENTS.flatMap(m => m.list), asks = all.filter(m => HANDLE[m.k] !== 'treat' && !(m.k === 'tstar' && !m.off)), passive = all.filter(m => m.k === 'tstar' && !m.off);
  assert.equal(tl.moments.filter(m => m.kind === 'action').length, asks.length);
  assert.equal(tl.moments.filter(m => m.kind === 'surprise' && m.move === 'surprise').length, SURPRISES.filter(s => !s.busy).length);
  assert.equal(tl.moments.filter(m => m.kind === 'busy').length, passive.length + SURPRISES.filter(s => s.busy).length);
  assert.equal(tl.moments.filter(m => m.move === 'celebrate').length, 1);
  assert.equal(tl.moments.find(m => m.move === 'celebrate').t, CELEBRATE);
  assert.equal(tl.cues.length, asks.length);
  assert.equal(tl.moves.main, 'run');
  assert.deepEqual(tl.moves.extra, ['jump', 'duck']); assert.equal(tl.short, true, 'a short round (0079)');
  for (const m of asks){
    const move = MOVE_OF[HANDLE[m.k]];
    assert.ok(tl.moments.some(x => x.kind === 'action' && x.t === m.at && x.move === move), `${m.k} at ${m.at}`);
    assert.ok(tl.cues.some(c => c.move === move && Math.abs(m.at - c.t - 1.8) < 1e-6), `a cue 1.8 s ahead of ${m.k} at ${m.at}`);
  }
  /* the celebration is the first runner landing in the toy box (the finish's start + the leap's run and hop) */
  assert.ok(Math.abs(CELEBRATE - (ZONES.find(z => z.id === 'finish').t0 + LEAP.t0 + LEAP.run + LEAP.hop)) < 1e-9);
  assert.deepEqual(runTimeline(route), tl);
});

test('Tiny Dash under the 0070 rules: the pacing checker passes every rule, with no warnings (1:30 short round 0079: no rests, the finale the last 15 s, an action every 3-5 s, a surprise every 10-15 s, two extra moves)', () => {
  const r = checkTimeline(tinyDash.timeline());
  for (const x of r.rules) assert.equal(x.status, 'pass', x.id + ': ' + JSON.stringify(x.notes));
  assert.equal(r.ok, true); assert.equal(r.warns, 0);
});

/* ---------- a second Run game, from data alone ---------- */
/* a 24-second round on Tiny Dash's floor world and art: its own zones, its own moments (a ball, a sweet, a paint puddle: the engine still has the step), no engine code */
const MINI_ZONES = [
  { id: 'start', name: 'Start', t0: 0, t1: 6, world: 'floor1', run: true, dist: 22.4, base: 0, go: 2.4, ramp: 2.2, kind: 'zone', energy: 'warm', hint: ['sparkles', 'Stomp to go!'] },
  { id: 'rug', name: 'Rug', t0: 6, t1: 24, world: 'floor1', run: true, dist: 163.2, base: 22.4, kind: 'zone', energy: 'build', hint: ['soccerball', 'Run, jump, catch!'] }
];
const MINI_MOMENTS = [{ zone: 'rug', list: [M('ball', 9), M('sweet', 12), M('paint', 15), M('ball', 19), M('star', 21.5)] }];
const mini = () => createRunGame({
  id: 'mini-run', name: 'Mini Run', stars: 1, accent: tinyDash.accent, moves: ['run', 'jump', 'side'],
  route: makeRoute({ round: 24, zones: MINI_ZONES, moments: MINI_MOMENTS, surprises: [{ t: 12, what: 'a twist' }], celebrate: 23, moves: { main: 'run' } }),
  art
});

test('a new Run game from a route description and an existing art: it plays perfectly to its end, for 1 to 4 players, and exports its timeline', () => {
  const game = mini();
  assert.equal(game.secs, 24); assert.equal(game.id, 'mini-run');
  for (const n of [1, 2, 3, 4]){
    const g = game.create(n); g.auto = true; g.W = 1920; g.H = 1080;
    while (!g.over) g.step(1 / 30, 1920, 1080);
    for (let i = 0; i < n; i++){ assert.equal(g.bumps[i], 0); assert.ok(g.cleared[i] >= 2, 'cleared ' + g.cleared[i]); }
    assert.ok(g.t >= 24);
  }
  const tl = game.timeline();
  assert.equal(tl.secs, 24); assert.equal(tl.zones.length, 2); assert.deepEqual(tl.moves.extra, ['jump', 'side']);
  assert.equal(checkTimeline(tl).ok, false);          /* (24 s: far from 3:00; the checker reads any Run game) */
});

test('a player who does nothing still finishes the new game: no-fail comes with the engine', () => {
  const g = mini().create(3); g.auto = 'idle';
  while (!g.over) g.step(1 / 30, 1920, 1080);
  assert.ok(g.t >= 24); assert.equal(g.cleared.reduce((a, b) => a + b, 0), 0); assert.equal(g.value() >= 0, true);
});

/* the shell makes every round for four players */
test('only the children who joined run', () => {
  pose.admit = new Set([0, 1]);
  try { const g = tinyDash.create(4), two = tinyDash.create(2); g.step(1 / 60, 1920, 1080);
    assert.equal(g.players, 2); assert.equal(g.obs.length, two.obs.length); assert.equal(g._lane(0), two._lane(0));
  } finally { pose.admit = null; }
});
