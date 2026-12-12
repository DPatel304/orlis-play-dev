/* Pterry Flight 3D (LABS; docs/pterry-sky/README.md): Pterry Flight's own flying, rings, fruit, soft clouds and wonders, drawn in real 3D (kit3d/pterry-sky.js) about three times higher.
   In Node there is no WebGL: the scene fails soft and the game draws the old painted picture, so whole rounds run here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import game, { FLOCK, artOf, disposeArt, PterrySky, LANE } from '../src/games/ptero-flight/game.js';
import ptero, { ROUND, ALT_MIN, ALT_MAX, WONDERS } from '../src/games/ptero-flight/painted.js';
import { createSkyArt, landH, flyBase, toScene, hash2, U, VS, FLY0, WATER } from '../src/games/ptero-flight/sky-3d.js';
import { LABS, GAMES, byId } from '../src/games/index.js';

const DT = 1 / 30, W = 1920, H = 1080;
const arms = (lY, rY, shY = 0.4) => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 1 }));
  Object.assign(lm[11], { x: 0.45, y: shY }); Object.assign(lm[12], { x: 0.55, y: shY });
  Object.assign(lm[15], { x: 0.25, y: lY }); Object.assign(lm[16], { x: 0.75, y: rY });
  return { present: true, lm, scale: 0.3, centre: { x: 0.5, y: 0.5 }, hands: { left: { x: 0.25, y: lY, speed: 0 }, right: { x: 0.75, y: rY, speed: 0 } } };
};
const setup = (list) => { pose.mouse.active = false; pose.players.forEach((q, i) => { if (list[i]) Object.assign(q, list[i]); else { q.present = false; q.lm = null; } }); };
/* a 2D canvas that takes every call and remembers nothing */
const canvas = () => { const f = () => p; const p = new Proxy(f, { get: (t, k) => k === 'width' || k === 'height' ? 10 : k === 'canvas' ? null : k === Symbol.toPrimitive ? () => 0 : f, set: () => true, apply: () => p }); return p; };

test('on Home in the painted game\'s place (0136): the 3D game is Pterry Flight, id and all; the painted one is listed nowhere; the same moods, round and moves', () => {
  assert.ok(GAMES.includes(game)); assert.ok(!LABS.includes(game));
  assert.ok(!GAMES.includes(ptero) && !LABS.includes(ptero), 'the painted game is only the no-WebGL picture now');
  assert.equal(game.id, 'ptero-flight'); assert.equal(byId('ptero-flight'), game);
  assert.equal(game.name, 'Pterry Flight'); assert.equal(game.secs, ROUND); assert.equal(ROUND, 90);
  assert.deepEqual(game.moods, ptero.moods); assert.deepEqual(game.moves, ptero.moves);
  assert.ok(game.create(1) instanceof PterrySky);
});

test('it flies exactly as Pterry Flight: tip the arms to turn, and a whole round finds wonders and gathers rings and fruit', () => {
  setup([arms(0.4, 0.4)]);
  const g = game.create(1), c = canvas();
  let turned = false;
  while (!g.over){
    /* steer for the nearest wonder, the way a child would */
    const w = g.wonders.find(q => !q.got), want = w ? Math.atan2(w.x - g.x, w.z - g.z) : g.head, a = Math.atan2(Math.sin(want - g.head), Math.cos(want - g.head));
    const tip = Math.max(-0.12, Math.min(0.12, a * 0.3)), lift = g.alt > 3 ? 0.08 : g.alt < 2.2 ? -0.08 : 0;
    setup([arms(0.4 - tip + lift, 0.4 + tip + lift)]);
    g.step(DT, W, H);
    if (Math.abs(g.head) > 0.05) turned = true;
    if (Math.round(g.t / DT) % 30 === 0) g.draw(c, W, H);
  }
  assert.ok(turned);
  assert.ok(g.found.length >= 2, 'wonders found: ' + g.found.length);
  assert.ok(g.alt >= ALT_MIN && g.alt <= ALT_MAX);
  assert.ok(g.tally().length === 1 && g.summary().length > 0);
});

test('with no WebGL the scene says so and the game draws its painted picture instead (it still plays)', () => {
  const a = createSkyArt();
  assert.equal(a.init(W, H), false); assert.equal(a.dead, true); assert.equal(a.ready, false);
  assert.equal(a.render(canvas(), W, H), false);
  a.dispose(); a.dispose();
  const art = artOf(); assert.equal(artOf(), art, 'one scene, kept'); disposeArt(); assert.notEqual(artOf(), art, 'a fresh one after dispose');
  setup([arms(0.4, 0.4)]);
  const g = game.create(2); for (let i = 0; i < 90; i++) g.step(DT, W, H);
  assert.doesNotThrow(() => g.draw(canvas(), W, H));
});

test('what the scene is given: Pterry, every wonder by kind, the rings, fruit and soft clouds, and the flock twice a round', () => {
  setup([arms(0.4, 0.4)]);
  const g = game.create(1);
  let kinds = new Set(), flock = 0;
  while (!g.over){ g.step(DT, W, H); const v = g.view(); for (const w of v.wonders) kinds.add(w.kind); if (v.flock > 0.99) flock++;
    assert.ok(v.f >= 0 && v.f <= 1); assert.ok(v.treats.every(q => q.kind === 'ring' || typeof q.kind === 'string'));
    assert.ok(v.wonders.every(w => w.kind >= 0 && w.kind < WONDERS.length && w.age >= 0)); }
  assert.ok(kinds.size >= 4, 'different wonders: ' + [...kinds]);
  assert.ok(flock > 0 && FLOCK.length === 2);
  assert.equal(g.flock() >= 0 && g.flock() <= 1, true);
});

test('the land is the same every time, has water and hills, and Pterry always flies well above it (about three times higher than the painted game)', () => {
  assert.equal(landH(123.4, -567.8), landH(123.4, -567.8)); assert.equal(hash2(1, 2, 3), hash2(1, 2, 3));
  let wet = 0, high = 0, n = 0, lowest = 1e9;
  for (let i = 0; i < 3000; i++){
    const X = (hash2(i, 1) - 0.5) * 8000, Z = (hash2(i, 2) - 0.5) * 8000, h = landH(X, Z); n++;
    if (h < WATER) wet++; if (h > 14) high++;
    lowest = Math.min(lowest, flyBase(X, Z) + ALT_MIN * VS - Math.max(h, WATER));
    assert.ok(flyBase(X, Z) >= FLY0);
  }
  assert.ok(wet / n > 0.03 && wet / n < 0.25, 'water ' + (wet / n).toFixed(2));
  assert.ok(high / n > 0.1, 'hills ' + (high / n).toFixed(2));
  assert.ok(lowest >= 20, 'lowest Pterry flies over the land: ' + lowest.toFixed(1) + ' (trees are 6 to 12 tall)');
  assert.deepEqual(toScene(1, 2), { X: -U, Z: 2 * U });
});

test('forward-only flight (owner, 2026-12-09): Pterry always flies on along the route; a tilt only drifts him across the lane, never out of it, and never turns him round', () => {
  for (const tilt of [[0.25, 0.55], [0.55, 0.25]]){
    setup([arms(...tilt)]);
    const g = game.create(1); let maxLat = 0, prev = { x: g.x, z: g.z }, back = 0;
    while (!g.over){
      g.step(DT, W, H); maxLat = Math.max(maxLat, Math.abs(g.lat));
      const ahead = (g.x - prev.x) * Math.sin(g.rh) + (g.z - prev.z) * Math.cos(g.rh); if (ahead < 0) back++; prev = { x: g.x, z: g.z };
      assert.ok(Math.abs(g.head - g.rh) < 0.3, 'Pterry faces along the route');
    }
    assert.ok(maxLat > LANE * 0.9 && maxLat <= LANE + 1e-9, 'a held tilt reaches the edge of the lane and stops there: ' + maxLat);
    assert.equal(back, 0, 'never flies backward');
    assert.ok(g.dist > 300, 'flies on the whole round: ' + g.dist);
  }
  /* everything to find or bump is placed on the route, inside the lane (where it is placed: lat is its offset across the route at its own spot, so the route's bends don't count) */
  setup([arms(0.4, 0.4)]);
  const g = game.create(1); let n = 0;
  while (!g.over){
    g.step(DT, W, H);
    for (const q of [...g.wonders, ...g.treats, ...g.puffs]){ assert.ok(Number.isFinite(q.lat) && Math.abs(q.lat) <= LANE, 'inside the lane: ' + q.lat); n++; }
  }
  assert.ok(n > 0);
  for (let i = 0; i < 20; i++){ const lat = (i / 19 * 2 - 1) * LANE, p = g._routeAt(30, lat), c = g._routeAt(30, 0); assert.ok(Math.abs(Math.hypot(p.x - c.x, p.z - c.z) - Math.abs(lat)) < 1e-9, 'lat is the distance across the route'); }
});
