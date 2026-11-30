/* The look-off's 3D styles C and D (src/lookoff/art-c.js, art-d.js, src/lookoff/3d/): the art of a Run game in three.js.
   1. They load, and fail soft, in a place with no WebGL (Node): the stages draw a placeholder and never throw.
   2. The world-to-3D mapping: the camera of the flat look is reproduced point for point; the camera of each 3D style projects as mapping.js says; and a thing the engine says arrives at the runner (it is judged
      cleared or bumped that very frame) stands at the runners' depth in the 3D scene on that frame.
   3. dispose() frees every geometry, material and texture, and the renderer and its context; the quality governor steps down on slow frames and never back up.
   4. The two styles really differ (C cel-shaded and outlined, D soft with a rim glow and fog), the art contract is whole, and the code keeps the project's rules (palette by name, no network). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createRunGame } from '../src/games/types/run.js';
import { route, ZONES } from '../src/games/tiny-dash-route.js';
import { camera, sxP, syP } from '../src/games/playroom-art.js';
import { art as artC, style as styleC } from '../src/lookoff/art-c.js';
import { art as artD, style as styleD } from '../src/lookoff/art-d.js';
import { LOOKS } from '../src/lookoff/3d/looks.js';
import { FLAT, project, makeCam, layoutOf, toScene } from '../src/kit3d/mapping.js';
import { Director } from '../src/kit3d/director.js';
import { litMaterial, Governor } from '../src/kit3d/gl.js';
import { bandsTexture } from '../src/lookoff/3d/toon.js';
import { GENERIC } from '../src/ui/crew.js';
import { hatColour } from '../src/kit3d/character.js';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src'), ROOT = join(SRC, 'lookoff'), KIT = join(SRC, 'kit3d');
const W = 1920, H = 1080, FRAME = 1 / 30;

/* a 2D context that takes anything and remembers the calls (a gradient, a path, a measure: all answer with the same stand-in) */
function fakeCtx(){
  const calls = []; let alpha = 1;
  const me = new Proxy({}, {
    get(t, k){ if (k === 'globalAlpha') return alpha; if (k === '__calls') return calls; if (k in t) return t[k]; return (...a) => { calls.push(k); return me; }; },
    set(t, k, v){ if (k === 'globalAlpha') alpha = v; else t[k] = v; return true; }
  });
  return me;
}
const gameWith = (art, n = 4) => { const g = createRunGame({ id: 'lookoff-test', unit: 'points', name: 'x', stars: 1, accent: '#000000', moves: ['run'], route, art }).create(n); g.auto = true; return g; };

/* ---------- 1. no WebGL: they fail soft ---------- */
test('the art modules load in Node and keep the Run art contract', () => {
  for (const [a, st, id] of [[artC, styleC, 'c'], [artD, styleD, 'd']]){
    assert.equal(st.id, id); assert.equal(typeof st.name, 'string');
    for (const f of ['runner', 'dxFor', 'begin', 'dispose', 'zoneStep', 'roomsWarm']) assert.equal(typeof a[f], 'function', id + '.' + f);
    assert.equal(typeof a.warmPoses, 'object');
    for (const z of ZONES) assert.equal(typeof a.stages[z.id], 'function', 'a stage drawer for ' + z.id + ' in ' + id);
    assert.equal(typeof a.stages.somethingElse, 'function', 'any zone id of a game gets a stage');
    assert.equal(a.dxFor(3, 1920), 0); assert.equal(a.dxFor(4, 1920), 70); assert.equal(a.dxFor(4, 960), 35);
    assert.equal(a.info(), null, 'nothing is made until a frame is drawn');
  }
});

test('with no WebGL the stages draw a placeholder and the runners as flat blocks, every zone, and never throw', () => {
  for (const art of [artC, artD]){
    const g = gameWith(art), c = fakeCtx();
    for (const z of ZONES){ g.warp(z.t0 + 0.5); assert.doesNotThrow(() => g.draw(c, W, H), 'drawing ' + z.id); }
    assert.ok(c.__calls.includes('fillRect'), 'a placeholder was painted');
    assert.ok(c.__calls.includes('fillText'), 'it says what is missing');
    const info = art.info(); assert.ok(info && info.dead === true && info.gl === false, 'the director noted that there is no WebGL');
    art.dispose(); assert.equal(art.info(), null);
    assert.doesNotThrow(() => art.dispose(), 'dispose twice');
  }
});

test('a frame\'s begin() then the stage draws the runners the engine placed (the flat stand-ins when there is no WebGL)', () => {
  const g = gameWith(artC, 3), c = fakeCtx();
  g.warp(10); artC.begin(g, c, W, H);
  assert.doesNotThrow(() => g.draw(c, W, H));
  assert.ok(c.__calls.filter(k => k === 'fillRect').length >= 3 * 3, 'three runners, a few blocks each');
  artC.dispose();
});

/* ---------- 2. the mapping ---------- */
test('FLAT is the old look\'s camera: every world point lands on the same pixel as playroom-art.js camera()', () => {
  const P = camera(W, H, {}), P4 = camera(W, H, { dx: 70 });
  for (const [X, Y, Z] of [[0, 0, 0], [2.6, 1, 0], [-5, 0, 12], [3, 2.1, 30], [-9, 4, 55], [1, 0.5, 3]]){
    const a = project(FLAT, W, H, X, Y, Z), k = P.k(Z);
    assert.ok(Math.abs(a.x - sxP(P, X, k)) < 1e-6 && Math.abs(a.y - syP(P, Y, k)) < 1e-6, `(${X},${Y},${Z})`);
    const b = project({ ...FLAT, dx: 70 }, W, H, X, Y, Z);
    assert.ok(Math.abs(b.x - sxP(P4, X, k)) < 1e-6, 'with the four-player shift');
  }
});

test('each style\'s three.js camera projects a world point exactly as mapping.js project() says (so layout maths and picture agree)', () => {
  for (const look of [LOOKS.c, LOOKS.d, { cam: FLAT }]){
    for (const dx of [0, 70]){
      const C = { ...look.cam, dx }, cam = new THREE.PerspectiveCamera(C.fov, W / H, 0.1, 400);
      cam.position.set(0, C.height, C.dist); cam.setViewOffset(W, H, -dx, -C.shiftY * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      for (const [X, Y, Z] of [[0, 0, 0], [2, 1, 0], [-4, 0.5, 9], [1, 3, 25], [6, 0, 50]]){
        const p = project(C, W, H, X, Y, Z), v = new THREE.Vector3(...toScene(X, Y, Z)).project(cam), px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H;
        assert.ok(Math.abs(px - p.x) < 0.05 && Math.abs(py - p.y) < 0.05, `${look.id || 'flat'} dx${dx} (${X},${Y},${Z}): ${px.toFixed(2)},${py.toFixed(2)} vs ${p.x.toFixed(2)},${p.y.toFixed(2)}`);
      }
    }
  }
});

test('the 3D cameras keep a runner at the runners\' depth the same size as the flat look (so the HUD and the card fit) and their feet where asked', () => {
  for (const look of [LOOKS.c, LOOKS.d]){
    const a = project(look.cam, W, H, 0, 0, 0), b = project(look.cam, W, H, 0, 1, 0), flat = project(FLAT, W, H, 0, 0, 0), flatTop = project(FLAT, W, H, 0, 1, 0);
    assert.ok(Math.abs((a.y - b.y) - (flat.y - flatTop.y)) < 0.5, look.id + ': a runner is 0.235 of the picture high');
    assert.ok(Math.abs(a.y / H - look.cam.feet) < 1e-9, look.id + ': feet at ' + look.cam.feet);
  }
  assert.ok(LOOKS.c.cam.fov > LOOKS.d.cam.fov, 'C has the wider lens'); assert.ok(LOOKS.c.cam.height < LOOKS.d.cam.height, 'C has the lower camera');
  assert.ok(Math.abs(makeCam({ fov: 36, height: 1 }).dist - 1 / (0.235 * 2 * Math.tan(18 * Math.PI / 180))) < 1e-9);
});

/* play a round perfectly, and watch the first thing of each kind arrive */
function watchArrivals(art, n, until){
  const g = gameWith(art, n), seen = new Map(), out = [];
  const d = new Director(art.look, { gl: false });
  const recs = (game) => Array.from({ length: game.players }, (_, i) => ({ ri: i, X: game._x(i), Z: 0, look: { colour: ['sky', 'green', 'yellow', 'pink'][i], top: ['none', 'cap', 'beanie', 'bow'][i] }, t: game.pl[i].clk, pose: 'run', air: game.pl[i].air, scale: 1, alpha: 1 }));
  while (g.t < until){
    g.step(FRAME, W, H);
    const lay = layoutOf(g), v = lay.v;
    d.update(g, W, H, recs(g));
    for (const th of lay.things){
      const o = g.obs.find(q => q.id === th.id), key = th.id + '#' + th.i, prev = seen.get(key);
      const arrived = th.rel <= 0 && prev && prev.rel > 0;
      if (arrived){
        const decided = o.s[th.i] >= 2;                           /* judged cleared (2) or bumped (3) this very step */
        out.push({ id: th.id, k: th.k, i: th.i, rel: th.rel, v, decided, was: prev.state, step: v * FRAME, t: g.t, scene: d.poolOf(th, key) });
      }
      seen.set(key, { rel: th.rel, state: o.s[th.i] });
    }
  }
  d.dispose();
  return out;
}
Director.prototype.poolOf = function(th, key){ const p = th.k === 'ball' ? this.balls : th.k === 'crayon' ? this.crayons : this.lumps; const it = p.active.get(key); return it ? { z: it.root.position.z, x: it.root.position.x, visible: it.root.visible } : null; };

test('a ball or a crayon the engine says has arrived stands at the runners\' depth in the 3D scene that very frame, in the runner\'s own lane', () => {
  for (const art of [artC, artD]) for (const n of [1, 2, 4]){
    const arr = watchArrivals(art, n, 47);
    const things = arr.filter(a => a.k === 'ball' || a.k === 'crayon');
    assert.ok(things.length >= 3 * n || n === 1 && things.length >= 3, `${art.id} ${n}p: saw ${things.length} arrivals`);
    for (const a of things){
      assert.ok(a.decided, `${art.id} ${a.id}#${a.i}: the engine judged it on the frame it arrived`);
      assert.ok(a.rel > -a.step - 1e-9 && a.rel <= 0, `${a.id}: it is within a frame's travel past the runner (${a.rel.toFixed(3)} of ${a.step.toFixed(3)})`);
      assert.ok(a.scene && a.scene.visible, a.id + ' is in the scene');
      assert.ok(Math.abs(a.scene.z - (-a.rel)) < 1e-9, 'scene z is minus the engine\'s rel');
      assert.ok(Math.abs(a.scene.z) <= a.step + 1e-9, `scene z ${a.scene.z.toFixed(3)} is at the runners' depth (z = 0) to within a frame of travel`);
    }
  }
});

test('the scene\'s placing follows the engine\'s world: the scenery scrolls with game.z, treats and the bridge stand at rel, a runner at its lane', () => {
  const g = gameWith(artC, 4), d = new Director(LOOKS.c, { gl: false });
  const recs = (game) => Array.from({ length: 4 }, (_, i) => ({ ri: i, X: game._x(i), Z: 0, look: { colour: 'sky', top: 'cap' }, t: 0.3, pose: 'stand', air: 0, scale: 1, alpha: 1 }));
  g.warp(27.0); d.update(g, W, H, recs(g));
  /* every treat the layout names is an instance, and the instanced stars and sweets together are that many */
  const lay = layoutOf(g); assert.ok(lay.treats.length > 0);
  assert.equal(d.stars.count + d.sweets.count, Math.min(62, lay.treats.length));
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), first = lay.treats.find(t => t.k === 'sweet');
  if (first){ let found = false; for (let k = 0; k < d.sweets.count; k++){ d.sweets.getMatrixAt(k, m); p.setFromMatrixPosition(m); if (Math.abs(p.z + first.rel) < 1e-6 && Math.abs(p.x - first.X) < 1e-6) found = true; } assert.ok(found, 'the first sweet stands at (X, -rel)'); }
  /* runners at their lanes */
  for (let i = 0; i < 4; i++){ const R = d.runners[i]; assert.ok(R, 'runner ' + i + ' built'); assert.ok(Math.abs(R.root.position.x - g._x(i)) < 1e-9); assert.equal(R.root.position.z, -0); }
  /* the scenery: a lap's group is moved by the world's distance */
  const z0 = g.z, p0 = d.laps.map(l => l.grp.position.z); g.warp(28.0); d.update(g, W, H, recs(g));
  const moved = g.z - z0; assert.ok(moved > 3);
  const q0 = d.laps.map(l => l.grp.position.z);
  assert.ok(q0.every((v, i) => Math.abs(v - p0[i] - moved) < 1e-6 || Math.abs(Math.abs(v - p0[i]) - 64) < 64), 'the laps slide toward the camera as the world goes (or wrap by a lap)');
  /* the bridge: at the bridge's moment it stands at rel, centred, and is gone before and after */
  g.warp(54.0); d.update(g, W, H, recs(g)); const lb = layoutOf(g).things.find(t => t.k === 'bridge');
  assert.ok(lb && d.bridge.visible && Math.abs(d.bridge.position.z + lb.rel) < 1e-9 && d.bridge.position.x === 0);
  g.warp(58.5); d.update(g, W, H, recs(g)); assert.equal(d.bridge.visible, false, 'past the bridge it is gone');
  d.dispose();
});

/* ---------- 3. dispose, and the governor ---------- */
test('dispose() frees every geometry, material and texture the scene made, the renderer and its context, and a second dispose does nothing', () => {
  for (const look of [LOOKS.c, LOOKS.d]){
    const g = gameWith({ ...artC }, 4), d = new Director(look, { gl: false });
    g.warp(33.2);
    const recs = Array.from({ length: 4 }, (_, i) => ({ ri: i, X: g._x(i), Z: 0, look: { colour: ['sky', 'green', 'yellow', 'pink'][i], top: ['none', 'cap', 'beanie', 'bow'][i] }, t: 0.2, pose: 'hop', air: 1, scale: 1, alpha: i === 3 ? 0.35 : 1 }));
    d.update(g, W, H, recs);
    /* everything that can be freed, counted by its own 'dispose' event */
    const geos = new Set(), mats = new Set(), texs = new Set();
    const addMat = (m) => { mats.add(m); for (const v of Object.values(m)) if (v && v.isTexture) texs.add(v); };
    d.scene.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(addMat); });
    for (const it of [...d.balls.items, ...d.crayons.items, ...d.lumps.items]) it.root.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) addMat(o.material); });
    assert.ok(geos.size > 40 && mats.size > 8, `${look.id}: ${geos.size} geometries, ${mats.size} materials`);
    const freed = { g: new Set(), m: new Set(), t: new Set() };
    for (const x of geos) x.addEventListener('dispose', () => freed.g.add(x));
    for (const x of mats) x.addEventListener('dispose', () => freed.m.add(x));
    for (const x of texs) x.addEventListener('dispose', () => freed.t.add(x));
    let rd = 0, ctx = 0;
    d.renderer = { dispose(){ rd++; }, forceContextLoss(){ ctx++; }, info: { render: {}, memory: {} } };
    d.canvas = { width: 1920, height: 1080 };
    d.dispose();
    assert.equal(freed.g.size, geos.size, look.id + ': every geometry freed'); assert.equal(freed.m.size, mats.size, look.id + ': every material freed'); assert.equal(freed.t.size, texs.size, look.id + ': every texture freed');
    assert.equal(rd, 1); assert.equal(ctx, 1, 'the context is released'); assert.equal(d.renderer, null); assert.equal(d.canvas, null);
    assert.equal(d.scene.children.length, 0, 'the scene is emptied'); assert.equal(d.runners.length, 0);
    d.dispose(); assert.equal(rd, 1, 'not twice');
  }
});

test('an art that is disposed can draw again (the owner switches back): it makes a fresh director', () => {
  const g = gameWith(artD, 2), c = fakeCtx();
  g.warp(5); g.draw(c, W, H); const d1 = artD.director; assert.ok(d1);
  artD.dispose(); assert.equal(artD.director, null);
  g.draw(c, W, H); assert.ok(artD.director && artD.director !== d1);
  artD.dispose();
});

test('the quality governor steps down on slow frames, never back up by itself, ignores a hitch, and can be set by a tool', () => {
  const gv = new Governor({ slow: 26, hold: 1, hitch: 300 });
  for (let i = 0; i < 120; i++) gv.frame(16);
  assert.equal(gv.tier, 0, 'fast frames stay at the top');
  gv.frame(2000); gv.frame(900); assert.equal(gv.tier, 0, 'a hitch is not counted');
  let changes = 0; for (let i = 0; i < 400; i++) if (gv.frame(60)) changes++;
  assert.ok(gv.tier >= 2 && changes === gv.tier, 'slow frames walk it down, tier ' + gv.tier);
  const low = gv.tier; for (let i = 0; i < 400; i++) gv.frame(8); assert.equal(gv.tier, low, 'it does not go back up by itself');
  assert.deepEqual(gv.set(0), { shadow: 1024, pr: 1.0 }); assert.equal(gv.set(99).pr, 0.5);
  gv.locked = true; gv.set(0); for (let i = 0; i < 400; i++) gv.frame(90); assert.equal(gv.tier, 0, 'locked: a tool holds it');
});

/* ---------- 4. the two styles, and the rules ---------- */
test('C is cel-shaded and outlined with a low wide camera and ribbons; D is soft with a rim glow, fog, pastel tints and squish', () => {
  const lc = litMaterial(LOOKS.c), ld = litMaterial(LOOKS.d);
  assert.ok(lc.isMeshToonMaterial && !ld.isMeshToonMaterial && ld.isMeshStandardMaterial);
  assert.ok(LOOKS.c.bands.length >= 2 && LOOKS.c.bands.length <= 3, 'two or three flat bands');
  assert.ok(LOOKS.c.outline && LOOKS.c.outline.hero > LOOKS.c.outline.prop, 'bold outlines on characters, thin on props'); assert.equal(LOOKS.d.outline, null);
  assert.equal(LOOKS.c.runner, 'mitten'); assert.equal(LOOKS.d.runner, 'cube');
  assert.ok(LOOKS.c.vfx.ribbon && !LOOKS.d.vfx.ribbon); assert.ok(LOOKS.d.rim && LOOKS.d.fog.near < LOOKS.c.fog.near);
  assert.ok(LOOKS.d.roundness > LOOKS.c.roundness * 3 && LOOKS.d.squish > LOOKS.c.squish);
  const w = new THREE.Color(1, 1, 1), x = LOOKS.d.tint(new THREE.Color(0.2, 0.4, 0.8)); assert.ok(x.r > 0.2 && x.g > 0.4, 'D lightens its colours toward white'); void w;
  const dc = new Director(LOOKS.c, { gl: false }), dd = new Director(LOOKS.d, { gl: false });
  assert.ok(dc.scene.fog && dd.scene.fog); assert.ok(dd.lapTris > dc.lapTris, 'D\'s scenery is rounder (more triangles)');
  assert.ok(dc.starHull && dc.sweetHull && !dd.starHull, 'C outlines its treats, D does not');
  dc.dispose(); dd.dispose();
});

test('the accessories\' colours come from the look (the 2D character\'s source), never from the 3D code', () => {
  assert.equal(hatColour({ colour: 'sky', top: 'none' }), null);
  for (const g of GENERIC) assert.equal(hatColour(g), null, 'Phase 1: no accessories (0075)');
  for (const lk of GENERIC.map((g, i) => ({ ...g, top: ['none', 'cap', 'beanie', 'bow'][i] })).filter(l => l.top !== 'none')){
    const want = lk.outfitColour === 'shade.card' ? 'ui.go' : lk.outfitColour;
    assert.equal(hatColour(lk), want, lk.top + ' of ' + lk.colour);
  }
  assert.equal(hatColour({ ...GENERIC[1], top: 'cap', outfitColour: 'touch.mint' }), 'touch.mint', 'change the look, the 3D hat follows');
  assert.equal(hatColour({ ...GENERIC[2], top: 'beanie', outfitColour: 'ui.gold' }), 'ui.gold');
});

const walk = (d) => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
test('the look-off\'s 3D code keeps the project\'s rules: palette by name (no colour codes), no network, no eval, no camera picture, no model files', () => {
  const RAW = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z])|\b(?:rgb|hsl)a?\s*\(/gi;
  for (const f of [...walk(ROOT), ...walk(KIT)]){
    const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal((src.match(RAW) || []).length, 0, f + ' has a raw colour code');
    for (const bad of [/\bfetch\s*\(/, /\beval\s*\(/, /new Function/, /XMLHttpRequest/, /https?:\/\//, /WebSocket/, /\.glb|\.gltf|\.obj\b|\.fbx|GLTFLoader|TextureLoader|ImageLoader/, /getUserMedia/, /<video|HTMLVideoElement|\bvideo\b/i])
      assert.ok(!bad.test(src), `${f} must not match ${bad}`);
    for (const m of readFileSync(f, 'utf8').matchAll(/drawImage\(\s*([\w.]+)/g)) assert.ok(!/video|^v$|^cam$/i.test(m[1]), f + ' draws ' + m[1]);
  }
});
