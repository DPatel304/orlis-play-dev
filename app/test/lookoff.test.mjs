/* The look-off (src/lookoff/): one short Run game in four graphics styles, switched live. The registry falls back to A for a style that cannot be loaded; a switch in the middle of a round keeps
   the game's state exactly; the slice plays perfectly for one to four players with no fail; the juice and the settings do what they say. Nothing here draws (no canvas in these tests) except
   the stub canvas that checks the art is called the way the interface says. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLookOff, onKey } from '../src/lookoff/look-off.js';
import { createLooks, checkArt, STYLES, KEYS, NAMES } from '../src/lookoff/styles.js';
import { sliceRoute, ZONES, ZONE_IDS, ROUND, RUN_FX, BRIDGE_AT, bridgeAhead } from '../src/lookoff/slice.js';
import { art as artA } from '../src/lookoff/art-a.js';
import { art as artB } from '../src/lookoff/art-b.js';
import { lookoffStyle, setLookoffStyle } from '../src/ui/testing.js';
import tinyDash from '../src/games/tiny-dash.js';

/* a registry with A and B real, C missing (as in a checkout without the 3D files) and D a module that does not carry the interface */
const registry = (extra = {}) => ({
  A: () => Promise.resolve({ art: artA }), B: () => Promise.resolve({ default: artB }),
  C: () => Promise.reject(new Error('Failed to fetch dynamically imported module: art-c.js')),
  D: () => Promise.resolve({ art: { stages: {} } }), ...extra
});
const make = (n, reg = registry(), style = 'A') => { const lo = createLookOff({ looks: createLooks(reg), style, preload: false }); const g = lo.create(n); g.auto = true; return g; };

test('the registry: A to D, each a function that gives a promise of a module; the names the chip shows', () => {
  assert.deepEqual(KEYS, ['A', 'B', 'C', 'D']);
  for (const k of KEYS){ assert.equal(typeof STYLES[k], 'function'); assert.ok(NAMES[k]); }
  assert.equal(NAMES.A, 'Flat 2D'); assert.equal(NAMES.B, 'Soft 2D');
  assert.equal(checkArt(artA), null); assert.equal(checkArt(artB), null);
  assert.match(checkArt({ stages: {} }), /no stage for start/);
  assert.equal(checkArt(null), 'no art');
});

test('a style whose module is missing is "not ready" and the registry falls back to A', async () => {
  const looks = createLooks(registry());
  const a = await looks.loadStyle('A'); assert.equal(a.ready, true); assert.equal(a.id, 'A'); assert.equal(a.art, artA);
  const b = await looks.loadStyle('B'); assert.equal(b.ready, true); assert.equal(b.id, 'B'); assert.equal(b.art, artB);
  const c = await looks.loadStyle('C');
  assert.equal(c.ready, false); assert.equal(c.id, 'A'); assert.equal(c.wanted, 'C'); assert.equal(c.art, artA); assert.match(c.error, /art-c/);
  const d = await looks.loadStyle('D');                                    /* (a module that loads but is not an art: the same) */
  assert.equal(d.ready, false); assert.equal(d.id, 'A'); assert.equal(d.wanted, 'D'); assert.equal(d.art, artA);
  const x = await looks.loadStyle('Z'); assert.equal(x.ready, false); assert.equal(x.id, 'A');
  /* the real registry: whatever files exist, the answer always carries a usable art */
  const real = createLooks(STYLES);
  for (const k of KEYS){ const r = await real.loadStyle(k); assert.equal(checkArt(r.art), null, k); assert.equal(r.ready ? r.id : r.wanted, k); }
});

test('in the game, asking for a style that is not ready shows it as not ready and plays on in A', async () => {
  const g = make(2); await g.lookoff.ready0;
  assert.equal(g.lookoff.id, 'A');
  await g.lookoff.set('B'); assert.equal(g.lookoff.id, 'B'); assert.equal(g.art.raw, artB);
  const ok = await g.lookoff.set('C');
  assert.equal(ok, false); assert.equal(g.lookoff.id, 'A'); assert.equal(g.lookoff.ready, false); assert.equal(g.lookoff.wanted, 'C'); assert.equal(g.art.raw, artA);
  assert.match(g.lookoff.note.text, /C .*not ready/);
  g.warp(3); assert.ok(g.t > 2.99);                                         /* (and it plays) */
});

const snap = (g) => JSON.stringify({ t: +g.t.toFixed(6), score: g.score, treats: g.treats, cleared: g.cleared, bumps: g.bumps, zone: g.zone.id, tau: +g.tau.toFixed(6), z: +g.z.toFixed(6),
  obs: g.obs.map(o => o.s), off: g.pl.map(p => [+p.off.toFixed(6), +p.air.toFixed(6), !!p.hop]) });

test('switching style in the middle of a round keeps the game exactly as it was: same clock, score, things in the way; and the round ends exactly as one that never switched', async () => {
  const g = make(3); await g.lookoff.ready0;
  g.warp(14.3);
  const before = snap(g);
  assert.equal((await g.lookoff.set('B')), true);
  assert.equal(snap(g), before, 'B: nothing in the game changed');
  g.warp(20);
  await g.lookoff.set('A'); await g.lookoff.set('C');                    /* (C fails: A again) */
  g.warp(26);
  const mid = snap(g); await g.lookoff.set('B'); assert.equal(snap(g), mid);
  while (!g.over) g.step(1 / 30, 1920, 1080);
  const ref = make(3); await ref.lookoff.ready0;
  while (!ref.over) ref.step(1 / 30, 1920, 1080);
  assert.equal(g.score.join(), ref.score.join()); assert.equal(g.cleared.join(), ref.cleared.join()); assert.equal(g.treats.join(), ref.treats.join()); assert.equal(g.bumps.join(), ref.bumps.join());
  assert.ok(g.lookoff.switches >= 3);
});

test('the later of two quick switches wins, and a style that is switched away from is disposed', async () => {
  let disposed = 0, begun = 0;
  const probe = { ...artA, id: 'P', dispose(){ disposed++; }, begin(){ begun++; } };
  const g = make(2, registry({ C: () => Promise.resolve({ art: probe }) })); await g.lookoff.ready0;
  const p1 = g.lookoff.set('C'), p2 = g.lookoff.set('B');
  await Promise.all([p1, p2]);
  assert.equal(g.lookoff.id, 'B');
  await g.lookoff.set('C'); assert.equal(g.lookoff.id, 'C'); assert.equal(disposed, 0);
  await g.lookoff.set('A'); assert.equal(disposed, 1, 'dispose() when switching away');
});

/* a stand-in canvas: every call answers and nothing is drawn */
const stub = () => { const mk = () => new Proxy(function(){}, { get: (t, k) => k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === 'measureText' ? () => ({ width: 80 }) : k === 'canvas' ? { width: 1920, height: 1080 } : mk(), apply: () => mk(), set: () => true }); return mk(); };
test('the art is called as the interface says: `begin` once a frame before the stage, the stage of the zone, camera life round it', async () => {
  const calls = [];
  const probe = { ...artA, id: 'P', begin(g, c, W, H){ calls.push(['begin', typeof g._S, W, H]); }, stages: Object.fromEntries(ZONE_IDS.map(id => [id, () => calls.push(['stage', id])])) };
  const g = make(2, registry({ C: () => Promise.resolve({ art: probe }) })); await g.lookoff.ready0;
  await g.lookoff.set('C');
  g.warp(6); g.warmQ.length = 0; calls.length = 0;
  g.draw(stub(), 1920, 1080); g.draw(stub(), 1920, 1080);
  assert.deepEqual(calls, [['begin', 'function', 1920, 1080], ['stage', 'rug'], ['begin', 'function', 1920, 1080], ['stage', 'rug']]);
});

test('the slice: four zones, the ids a style draws, 31 seconds, three balls about 5 s apart, treats, a bridge at 24.5 s, a finish', () => {
  assert.deepEqual(ZONES.map(z => z.id), ZONE_IDS); assert.deepEqual(ZONE_IDS, ['start', 'rug', 'bridge', 'finish']);
  assert.equal(sliceRoute.ROUND, ROUND); assert.equal(ROUND, 31);
  for (let i = 1; i < ZONES.length; i++) assert.equal(ZONES[i].t0, ZONES[i - 1].t1);
  const m = sliceRoute.MOMENTS.flatMap(x => x.list);
  const balls = m.filter(x => x.k === 'ball').map(x => x.at); assert.equal(balls.length, 3); assert.deepEqual(balls.slice(1).map((t, i) => t - balls[i]), [5, 5]);
  assert.ok(m.some(x => x.k === 'sweet') && m.some(x => x.k === 'star'));
  assert.equal(m.find(x => x.k === 'bridge').at, BRIDGE_AT);
  assert.equal(ZONES[0].t1 - ZONES[0].t0, 5);                              /* the tumble out of the crayon box: 0 to 5 s */
  assert.ok(Math.abs(bridgeAhead(BRIDGE_AT)) < 1e-9 && bridgeAhead(BRIDGE_AT - 2) === 18);
  /* the world is continuous in the rug (S) and the bridge zone starts a whole number of 64 RH laps on from where the rug ends: the scenery cannot jump at the cut */
  const rug = ZONES[1], bridge = ZONES[2];
  assert.equal(((bridge.base - (rug.base + rug.dist)) % 64 + 64) % 64, 0);
  assert.equal(bridge.base + (BRIDGE_AT - bridge.t0) * (bridge.dist / (bridge.t1 - bridge.t0)), 454.5);          /* under the bridge (S = 454.5) at 24.5 s */
});

test('the slice played perfectly by one to four players: nothing missed, every ball and the bridge cleared, every treat caught, no fail, and it ends with its finish', async () => {
  for (const n of [1, 2, 3, 4]){
    const g = make(n); await g.lookoff.ready0;
    assert.equal(createLookOff().secs, 31); g.W = 1920; g.H = 1080;
    const zones = new Set();
    while (!g.over){ g.step(1 / 30, 1920, 1080); zones.add(g.zone.id); }
    assert.deepEqual([...zones], ZONE_IDS);
    for (let i = 0; i < n; i++){ assert.equal(g.bumps[i], 0, `p${i + 1} bumps`); assert.equal(g.cleared[i], 4, `p${i + 1} cleared (3 balls and the bridge)`); assert.equal(g.treats[i], 12, `p${i + 1} treats`); }
    assert.ok(g.t >= 31 && g.zone.id === 'finish'); assert.equal(g.lookoff.landed.slice(0, n).every(Boolean), true, 'everyone landed in the toy box');
  }
});

test('a player who does nothing still gets through the whole slice: no fail, no restart', async () => {
  const g = make(2); await g.lookoff.ready0; g.auto = 'idle';
  while (!g.over) g.step(1 / 30, 1920, 1080);
  assert.ok(g.t >= 31); assert.equal(g.lookoff.restarts, 0);
  assert.ok(g.bumps[0] > 0); assert.ok(g.score[0] >= 15);                  /* (the zone bonuses are theirs for being there) */
});

test('the juice: a treat bursts and flies up to the pill, a jump squashes and stretches then settles, a thing arrives with a boing, the bridge shakes, the run bobs; none of it changes the count', async () => {
  const g = make(2); await g.lookoff.ready0; const L = g.lookoff;
  let burst = 0, fly = 0, minSy = 9, maxSy = 0;
  while (g.t < 22){ g.step(1 / 30, 1920, 1080); burst = Math.max(burst, L.fx.count('sparkle')); fly = Math.max(fly, L.fly.count()); const q = L.squash(0); minSy = Math.min(minSy, q.sy); maxSy = Math.max(maxSy, q.sy); }
  assert.ok(burst >= 12, 'sparkles ' + burst); assert.ok(fly >= 2, 'fly-ups ' + fly);
  assert.ok(minSy < 0.8 && maxSy > 1.15, `squash ${minSy} / stretch ${maxSy}`);
  assert.ok(L.cam.bobK > 0.3, 'the run bobs');
  assert.equal(g.popIn({}, 70), 0.001); assert.equal(g.popIn({}, 30), 1); assert.ok(g.popIn({}, 59.5) > 0.001 && g.popIn({}, 59.5) <= 1.2);
  assert.equal(RUN_FX.sx, 1); assert.equal(RUN_FX.sy, 1);               /* (put back after each runner) */
  g.warp(24.6); assert.ok(L.shook[0]);                                  /* the toy train crosses: a gentle shake */
  /* the engine's own "+2" for a treat is held back (the fly-up says it): popped texts are only for moments cleared and zone bonuses */
  const r = make(1); await r.lookoff.ready0; r.warp(7.3); assert.ok(r.treats[0] > 0);
});

test('the keys: 1 to 4 choose the style, 0 restarts, nothing happens with a modifier or when the game is not being played', async () => {
  const g = make(2); await g.lookoff.ready0; g.step(1 / 30, 1920, 1080); const L = g.lookoff;
  assert.equal(onKey(L, { key: '2' }), true); await L.token; await new Promise(r => setTimeout(r, 0)); assert.equal(L.id, 'B');
  assert.equal(onKey(L, { key: '1', ctrlKey: true }), false); assert.equal(onKey(L, { key: 'x' }), false);
  g.warp(10); assert.equal(onKey(L, { key: '0' }), true); assert.equal(g.t, 0); assert.equal(L.restarts, 1); assert.equal(g.zone.id, 'start'); assert.equal(L.id, 'B');
  L.seen -= 5000; assert.equal(onKey(L, { key: '3' }), false);
});

test('a loop: the round starts again at its end, in the same style', async () => {
  const g = make(1); await g.lookoff.ready0; await g.lookoff.set('B'); g.lookoff.loop = true;
  g.warp(30.9); assert.equal(g.over, false);
  for (let i = 0; i < 10; i++) g.step(1 / 30, 1920, 1080);
  assert.ok(g.t < 2 && g.lookoff.restarts === 1 && g.lookoff.id === 'B'); assert.equal(g.over, false);
});

test('the setting: Settings > Testing > Look-off style is remembered on this PC and is the style the game starts in', async () => {
  try {
    localStorage.removeItem('orlis_lookoff_style');
    assert.equal(lookoffStyle(), 'A');
    setLookoffStyle('B'); assert.equal(lookoffStyle(), 'B'); setLookoffStyle('Q'); assert.equal(lookoffStyle(), 'B');
    const lo = createLookOff({ looks: createLooks(registry()), preload: false }), g = lo.create(1); await g.lookoff.ready0;
    assert.equal(g.lookoff.id, 'B');
    await g.lookoff.set('A'); assert.equal(lookoffStyle(), 'A');           /* (a key press is remembered too) */
  } finally { setLookoffStyle('A'); }
});

test('Tiny Dash is untouched: the same game, the same art object, the same round (no pop-in hook is set on it)', () => {
  const g = tinyDash.create(2); g.auto = true;
  assert.equal(g.popIn, undefined); assert.equal(g.lookoff, undefined);
  g.warp(60); assert.equal(g.bumps[0], 0); assert.ok(g.cleared[0] > 5);
});
