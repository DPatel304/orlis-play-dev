/* Pterry Flight's friends along the way (2026-12-23): something on the ground wakes up every few seconds, never on top of anything else, and none of it touches the score. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { FINALE, LANE } from '../src/games/ptero-flight/game.js';
import { FRIENDS, WAKE, ROOM } from '../src/games/ptero-flight/friends.js';
import { landH, toScene, WATER } from '../src/games/ptero-flight/sky-3d.js';

const DT = 1 / 30, W = 1920, H = 1080;
/* a whole round gliding by itself; `each(g)` after every step */
const fly = (each) => { pose.mouse.active = false; pose.players.forEach(q => { q.present = false; q.lm = null; }); const g = game.create(1); while (!g.over){ g.step(DT, W, H); each(g); } return g; };

test('friends wake all through the round, of every kind, well before Pterry is over them', () => {
  const seen = new Map(); let quiet = 0, longest = 0, last = 0;
  for (let n = 0; n < 3; n++) fly(g => {
    for (const f of g.friends.list) if (f.wokeAt != null && !seen.has(f)){ seen.set(f, f.kind); assert.ok(g._ahead(f.x, f.z) > WAKE * 0.4 || g.t < 1, 'woke in view: ' + g._ahead(f.x, f.z)); last = g.t; }
    if (g.t < last) last = 0; quiet = g.t - last; longest = Math.max(longest, quiet);
  });
  const kinds = new Set(seen.values());
  for (const k of FRIENDS) assert.ok(kinds.has(k), k + ' never came: ' + [...kinds]);
  assert.ok(seen.size / 3 > 14, 'about one every four seconds: ' + seen.size / 3 + ' a round');
  assert.ok(longest < 16, 'no long empty stretch: ' + longest.toFixed(1) + ' s');
});

test('they stand where they belong: swimmers in a lake, the rest on dry land, with room round each', () => {
  const seen = new Set();
  fly(g => { for (const f of g.friends.list){
    if (seen.has(f)) continue; seen.add(f);
    const { X, Z } = toScene(f.x, f.z), h = landH(X, Z);
    assert.ok(f.kind === 'swim' ? h < WATER : h > WATER, f.kind + ' at ' + h);
    for (const q of f.path){ const p = toScene(q.x, q.z); assert.ok(landH(p.X, p.Z) > WATER, 'nobody runs into the water'); }
    for (const q of g.friends.list) if (q !== f) assert.ok([q, ...q.path].every(s => Math.hypot(s.x - f.x, s.z - f.z) > ROOM), 'not on top of another');
  } });
  assert.ok(seen.size > 10);
});

test('no points and no words: a hello low over a friend is only a sparkle', () => {
  const g = game.create(1); g.step(DT, W, H); const f = g.friends.list[0], score = [...g.score], found = g.found.length;
  assert.ok(f, 'the first picture has friends in it');
  Object.assign(g, { x: f.x, z: f.z, alt: 1.5 }); g.friends.step(g, DT, false);
  assert.equal(f.met, true); assert.deepEqual(g.score, score); assert.equal(g.found.length, found);
});

test('the finale: the flock comes for good and one rainbow stands ahead, flown under before the end', () => {
  let from = null, under = null;
  const g = fly(g => {
    const v = g.view(); if (g.t < FINALE - 0.1) assert.equal(v.rainbow, null);
    if (v.rainbow){ from ??= g._ahead(v.rainbow.x, v.rainbow.z); if (under == null && g._ahead(v.rainbow.x, v.rainbow.z) < 0) under = g.t; }
    if (g.t > FINALE + 3) assert.equal(v.flock, 1);
  });
  assert.ok(from > 40, 'it rises far ahead: ' + from); assert.ok(under && under < g.t, 'flown under at ' + under); assert.ok(LANE < 104 / 3);
});
