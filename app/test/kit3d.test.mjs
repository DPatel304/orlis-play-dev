/* The 3D kit (src/kit3d/, decision 0074): it loads in Node without WebGL; the cube character builds from the front and from behind in all four band colours and accessories, with the 2D character's proportions and
   its accessory colours read from the look; dispose frees everything; palette names only, no network, no eval, no model files, no camera picture; and the Speed check's 3D step degrades cleanly with no WebGL. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import * as kit from '../src/kit3d/index.js';
import { DEFAULT_PLAYER_FAVS } from '../src/tracking/pose-shared.js';
import { GENERIC } from '../src/toolbox/crew.js';
import { normalizeLook } from '../src/toolbox/look.js';
import { build3dLines, run3dCheck, verdict3d } from '../src/ui/profiles/speedcheck3d.js';
import { buildSpeedReport } from '../src/ui/profiles/speedcheck.js';

const KIT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'kit3d');
const { buildCharacter, poseCharacter, faceTo, disposeCharacter, hatColour, LOOK, PROPORTIONS, POSES } = kit;

test('the kit loads in Node with no WebGL and says so', () => {
  for (const f of ['LOOK', 'Director', 'createArt', 'createStudio', 'createBench', 'buildCharacter', 'poseCharacter', 'Governor', 'TIERS', 'shapes', 'Parts', 'blocks', 'teddy', 'rings', 'dollhouse', 'crayonBox', 'train', 'ballGeo', 'makeCam', 'layoutOf'])
    assert.ok(kit[f], f + ' is exported');
  assert.equal(kit.webglAvailable(), false, 'Node has no WebGL');
  assert.equal(LOOK.outline, null, 'the kit has no outlines'); assert.equal(LOOK.toon, false);
  assert.deepEqual(kit.TIERS.map(t => [t.shadow > 0, t.pr]), [[true, 1], [true, 1], [false, 1], [false, 0.75], [false, 0.5]], 'shadows down, then off, then 0.75, 0.5');
});

test('the cube character builds from the front and from behind, for all four band colours, the accessories kept for Phase 2, and every pose', () => {
  assert.deepEqual(GENERIC.map(g => g.colour), DEFAULT_PLAYER_FAVS, 'the four players are the four band colours');
  assert.deepEqual(GENERIC.map(g => g.top), ['none', 'none', 'none', 'none'], 'no accessories in Phase 1 (0075)');
  const HATS = GENERIC.map((g, i) => ({ ...g, top: ['none', 'cap', 'beanie', 'bow'][i] }));   /* the hats stay buildable for Phase 2 */
  for (const look of [...GENERIC, ...HATS]) for (const view of ['front', 'back']) for (const pose of [...POSES, 'stomp', 'hop', 'crouch', 'side']){
    const R = buildCharacter(LOOK, look); faceTo(R, view);
    assert.equal(Math.abs(R.turner.rotation.y), view === 'front' ? Math.PI : 0);
    assert.doesNotThrow(() => poseCharacter(R, LOOK, { X: 1, Z: 0, t: 0.3, pose, air: 0.2, scale: 1 }, 1 / 60, 2), `${look.colour} ${view} ${pose}`);
    for (const n of ['head', 'body', 'armL', 'armR', 'legL', 'legR']) assert.ok(R.m[n] && R.m[n].geometry.attributes.position.count > 0, n);
    assert.ok(R.m.head.geometry.attributes.position.count + R.m.face.geometry.attributes.position.count > R.m.body.geometry.attributes.position.count, 'the head carries the face and the hat');
    assert.ok(R.m.face.parent === R.m.head && R.m.faceWow.parent === R.m.head, 'the face and the jump\'s wow face ride on the head');
    assert.equal(R.m.faceWow.visible, (pose === 'jump' || pose === 'hop') && R.m.faceWow.visible, 'the wow face shows only in a jump');
    const tris = Object.values(R.m).reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0); assert.ok(tris < 6000, 'a character stays light: ' + tris);
    disposeCharacter(R);
  }
});

test('the 3D character has the 2D one\'s proportions (avatar-art.js BODY: head 0.46 x 0.42, torso 0.37 x 0.28, legs 0.19, arms 0.255, whole 0.875 of the head\'s size)', () => {
  const P = PROPORTIONS, S = 1 / 0.875;
  const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, m + ` ${a} vs ${b}`);
  close(P.head.w, 0.46 * S, 'head w'); close(P.head.h, 0.42 * S, 'head h'); close(P.body.w, 0.37 * S, 'body w'); close(P.body.h, 0.28 * S, 'body h');
  close(P.leg.len, 0.19 * S, 'leg'); close(P.arm.len, 0.255 * S, 'arm'); close(P.arm.w, 0.11 * S, 'arm w'); close(P.leg.w, 0.17 * S, 'leg w');
  const R = buildCharacter(LOOK, GENERIC[0]); poseCharacter(R, LOOK, { X: 0, Z: 0, t: 0, pose: 'stand', air: 0, scale: 1 }, 1 / 60);
  const box = new THREE.Box3().setFromObject(R.root);
  assert.ok(Math.abs(box.min.y) < 0.02, 'the feet stand on the floor'); assert.ok(box.max.y > 0.95 && box.max.y < 1.05, 'one RH tall with no hat: ' + box.max.y);
  disposeCharacter(R);
});

test('the accessory colour comes from the look (toolbox/crew.js GENERIC, toolbox/look.js), the same as the 2D character, and follows a change there', () => {
  for (const look of GENERIC) assert.equal(hatColour(look), null, 'Phase 1: no accessory on ' + look.colour);
  const HATS = GENERIC.map((g, i) => ({ ...g, top: ['none', 'cap', 'beanie', 'bow'][i] }));
  for (const look of HATS.slice(1)){
    const want = normalizeLook(look).outfitColour === 'shade.card' ? 'ui.go' : normalizeLook(look).outfitColour;
    assert.equal(hatColour(look), want, look.top);
  }
  const vertexColours = (R) => { const a = R.m.head.geometry.attributes.color, set = new Set(); for (let i = 0; i < a.count; i++) set.add([a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join()); return set; };
  const pink = buildCharacter(LOOK, HATS[1]), mint = buildCharacter(LOOK, { ...HATS[1], outfitColour: 'touch.mint' });
  const a = vertexColours(pink), b = vertexColours(mint);
  assert.ok([...a].some(c => !b.has(c)), 'a different outfit colour in the look gives a different hat in 3D');
  disposeCharacter(pink); disposeCharacter(mint);
});

test('dispose() frees the character, the studio, a whole Director and the bench, and a second dispose does nothing', () => {
  const R = buildCharacter(LOOK, GENERIC[3]), geos = [], mats = [];
  R.root.traverse(o => { if (o.geometry) geos.push(o.geometry); if (o.material) mats.push(o.material); });
  let freed = 0; for (const x of [...geos, ...new Set(mats)]) x.addEventListener('dispose', () => freed++);
  disposeCharacter(R); disposeCharacter(R);
  assert.equal(freed, geos.length + new Set(mats).size, 'every geometry and its own material freed once');
  const S = kit.createStudio(LOOK, { W: 200, H: 100 }); assert.equal(S.renderer, null, 'no WebGL in Node'); assert.equal(S.render(), false);
  const r2 = buildCharacter(LOOK, GENERIC[1]); S.add(r2.root); const sg = []; S.scene.traverse(o => { if (o.geometry) sg.push(o.geometry); });
  let sf = 0; for (const g of sg) g.addEventListener('dispose', () => sf++);
  S.dispose(); S.dispose(); assert.equal(sf, sg.length); assert.equal(S.scene.children.length, 0);
  const b = kit.createBench({ W: 640, H: 360 }); assert.equal(b.game.players, 4);
  const c = new Proxy({}, { get: (t, k) => k === 'globalAlpha' ? 1 : (...a) => c, set: () => true });
  b.frame(c, 1 / 30); assert.ok(b.info() && b.info().gl === false && b.info().dead === true, 'no WebGL: the bench knows');
  b.dispose(); assert.equal(b.info(), null); assert.doesNotThrow(() => b.dispose());
  const d = new kit.Director(LOOK, { gl: false }); d.dispose(); d.dispose(); assert.equal(d.scene.children.length, 0);
});

test('the kit keeps the rules: palette names only, no network, no eval, no model files, no camera picture', () => {
  const RAW = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z])|\b(?:rgb|hsl)a?\s*\(/gi;
  const files = readdirSync(KIT).filter(f => f.endsWith('.js')).map(f => join(KIT, f));
  assert.ok(files.length >= 10, 'the kit\'s files: ' + files.length);
  /* and a game's own 3D art, which left the kit for its game's folder (0140): any file there that uses kit/3d.js */
  const GAMES = join(KIT, '..', 'games');
  const games3d = readdirSync(GAMES).filter(d => statSync(join(GAMES, d)).isDirectory()).flatMap(d => readdirSync(join(GAMES, d)).filter(f => f.endsWith('.js')).map(f => join(GAMES, d, f)))
    .filter(f => /kit\/3d\.js'/.test(readFileSync(f, 'utf8')));
  assert.ok(games3d.some(f => f.endsWith('sky-3d.js')), 'Pterry Flight\'s 3D sky is checked from its folder');
  for (const f of [...files, ...games3d, join(KIT, '..', 'ui', 'profiles', 'speedcheck3d.js')]){
    const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal((src.match(RAW) || []).length, 0, f + ' has a raw colour code');
    for (const bad of [/\bfetch\s*\(/, /\beval\s*\(/, /new Function/, /XMLHttpRequest/, /https?:\/\//, /WebSocket/, /\.glb|\.gltf|\.obj\b|\.fbx|GLTFLoader|TextureLoader|ImageLoader/, /getUserMedia/, /<video|HTMLVideoElement|\bvideo\b/i])
      assert.ok(!bad.test(src), `${f} must not match ${bad}`);
    for (const m of readFileSync(f, 'utf8').matchAll(/drawImage\(\s*([\w.]+)/g)) assert.ok(!/video|^v$|^cam$/i.test(m[1]), f + ' draws ' + m[1]);
  }
  assert.ok(!statSync(KIT).isFile());
  for (const f of files) assert.ok(!/outline|inkMaterial|MeshToon/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/outline: null|\.outline\b|look\.outline|L\.outline|style\.outline|makeInk|hero|prop/g, '')) || /director\.js|geo\.js|toys\.js|look\.js|character\.js|run-art\.js/.test(f), f + ' has no outline code of its own');
});

test('the Speed check\'s 3D step degrades cleanly with no WebGL: it says so, measures nothing, and the report keeps its shape', async () => {
  const r = await run3dCheck({ secs: 1 });
  assert.equal(r.ok, false); assert.match(r.reason, /WebGL/);
  const lines = build3dLines(r); assert.match(lines.join('\n'), /not measured.*WebGL/); assert.equal(verdict3d(r), 'no data');
  const text = buildSpeedReport({ runs: [], three: r });
  assert.match(text, /== 3D check/); assert.match(text, /not measured/);
  assert.ok(!/3D check/.test(buildSpeedReport({ runs: [] })), 'a check without the step has no 3D section');
  /* with numbers: frames a second, the verdict, the tier the governor settled on */
  const frames = Array.from({ length: 480 }, () => 16.7), sorted = frames;
  const stats = { n: 480, secs: 8, avg: 16.7, fps: 60, typical: sorted[0], p95: 16.7, p99: 16.7, worst: 16.7, slow30: 0, slow20: 0, over100: 0 };
  const ok = { ok: true, secs: 8, size: [1920, 1080], gpu: 'a graphics chip', stats, tier: 0, tiers: 5, calls: 80, triangles: 120000, renderMs: 4 };
  assert.equal(verdict3d(ok), 'smooth'); assert.match(build3dLines(ok).join('\n'), /60 frames a second, smooth[\s\S]*stayed at the best picture/);
  const stepped = { ...ok, tier: 3 }; assert.equal(verdict3d(stepped), 'bumpy'); assert.match(build3dLines(stepped).join('\n'), /stepped down to tier 3 of 0 to 4/);
  assert.equal(verdict3d({ ...ok, stats: { ...stats, fps: 20, p95: 60 } }), 'slow');
});

test('the polish kit (0131): loads with no WebGL, its steps only ever get cheaper, and the picture follows the TV up to the cap', async () => {
  const { POLISH_TIERS, pictureSize, createPolish } = await import('../src/kit3d/polish.js');
  for (let i = 1; i < POLISH_TIERS.length; i++){
    const a = POLISH_TIERS[i - 1], b = POLISH_TIERS[i];
    assert.ok(b.cap <= a.cap && b.shadow <= a.shadow && b.msaa <= a.msaa && (!b.bloom || a.bloom) && (!b.post || a.post), 'tier ' + i + ' costs more than tier ' + (i - 1));
  }
  assert.deepEqual(pictureSize(1920, 1080, 1, POLISH_TIERS[0]), { pw: 1920, ph: 1080 });
  assert.deepEqual(pictureSize(1920, 1080, 2, POLISH_TIERS[0]), { pw: 2560, ph: 1440 });
  assert.deepEqual(pictureSize(1920, 1080, 2, POLISH_TIERS[1]), { pw: 1920, ph: 1080 });
  const P = createPolish(null); assert.equal(P.environment({}, {}), null); P.render(); P.dispose();
});

test('the picture house is two meshes (walls and gables in one, the roof), in plain colours when no pictures are handed in', () => {
  const g = kit.pictureHouse();
  assert.equal(g.children.length, 2, 'two draws: walls and gables, the roof');
  for (const m of g.children) assert.equal(m.material.map, null);
  assert.equal(g.children[0].geometry.attributes.position.count, 4 * 6 + 2 * 3, 'four walls and two gables');
  const box = new THREE.Box3().setFromObject(g);
  assert.ok(Math.abs(box.max.y - (kit.HOUSE.h + kit.HOUSE.roof)) < 1e-6, 'the ridge is the roof height over the walls');
  assert.ok(box.max.x > kit.HOUSE.w / 2 && box.max.z > kit.HOUSE.d / 2, 'the eaves stand out past the walls');
});

test('the 3D character makes the 2D faces and moves of the look sheet: the wow face at the top of a jump, and the crouch keeps its feet on the floor', () => {
  const R = kit.buildCharacter(kit.LOOK, GENERIC[0]);
  kit.poseCharacter(R, kit.LOOK, { X: 0, Z: 0, t: 0.4, pose: 'jump', air: 0.2, scale: 1 }, 1 / 60);
  assert.ok(R.m.faceWow.visible && !R.m.face.visible, 'wow at the top of the jump');
  kit.poseCharacter(R, kit.LOOK, { X: 0, Z: 0, t: 0.3, pose: 'stand', scale: 1 }, 1 / 60);
  assert.ok(!R.m.faceWow.visible && R.m.face.visible, 'the own face when standing');
  for (let k = 0; k < 60; k++) kit.poseCharacter(R, kit.LOOK, { X: 0, Z: 0, t: 1 + k / 60, pose: 'duck', scale: 1 }, 1 / 60);
  R.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(R.m.legL);
  assert.ok(Math.abs(box.min.y) < 0.03, 'the crouching feet are on the floor: ' + box.min.y.toFixed(3));
  kit.disposeCharacter(R);
});

test('the governor steps down on a machine whose every frame is very slow, but not for a few long frames (the performance audit, 2026-12-15)', async () => {
  const { Governor, TIERS } = await import('../src/kit3d/gl.js');
  const g = new Governor();
  for (let i = 0; i < 3; i++) assert.equal(g.frame(800), false, 'a shader compiling: a few long frames are hitches');
  g.frame(16);
  for (let i = 0; i < 4; i++) assert.equal(g.frame(800), false);
  assert.equal(g.tier, 0, 'a run broken by a normal frame starts again');
  assert.equal(g.frame(800), true, 'the fifth long frame in a row steps down'); assert.equal(g.tier, 1);
  const h = new Governor(); let steps = 0;
  for (let i = 0; i < 200; i++) if (h.frame(500)) steps++;
  assert.equal(h.tier, TIERS.length - 1, 'every frame over 300 ms: down to the lightest tier');
  assert.equal(steps, TIERS.length - 1);
  const k = new Governor(); k.locked = true; for (let i = 0; i < 50; i++) k.frame(500); assert.equal(k.tier, 0, 'a locked governor stays');
  const n = new Governor(); for (let i = 0; i < 500; i++) n.frame(16); assert.equal(n.tier, 0, 'a fast machine stays on top');
});
