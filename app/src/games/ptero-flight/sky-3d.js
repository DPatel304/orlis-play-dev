/* Pterry Flight 3D's scene (LABS; docs/pterry-sky/README.md): Pterry glides high over an endless golden-hour valley in real 3D with the kit's soft look. The owner chose this look from the
   mock-ups (spike3d/pterry-sky/, 2026-12-08: "3d looks gorgeous! Let's do it").

   The world is endless and the same wherever you fly: the land is a height function (rolling hills, winding rivers, lakes, now and then a volcano), drawn as a 5 by 5 ring of square chunks that
   follows Pterry (a chunk that falls behind is rebuilt ahead, one or two a frame). Trees, herds of dinosaurs and clouds come from each chunk's own numbers, so they are always the same in the same place.
   The game (games/pterry-sky.js) keeps the old game's flying, rings, fruit, soft clouds and wonders; it hands this scene a `view` each step and the scene shows it.

   Cost (the TV's PC may have a weak graphics chip): the land is 25 chunk meshes; trees, herds and clouds are one InstancedMesh per kind; trees do not cast shadows (each carries a soft dark
   disc under it instead), only Pterry, the flock, the wonders and the things in the air do. About 80 draw calls and 0.5 to 0.65 million triangles a frame (trees and herds the camera can't see are left out each frame, see cull). The kit's Governor steps down by itself:
   smaller shadows, no shadows, then a smaller picture. Palette names only; it loads no model or texture file itself (the game hands in pictures and Blender models); nothing here reads the camera. */
import * as THREE from 'three';
import {
  LOOK, litMaterial, makeCanvas, makeRenderer, Governor, glassMaterial, createPolish, POLISH_TIERS, pictureSize, dprOf, col, shapes, Parts,
  pastel, disposeTree, show3D
} from '../../../kit/3d.js';
import { alpha, clamp, lerp } from '../../../kit/index.js';
import { createFriends } from './friends-3d.js';

const TAU = Math.PI * 2;
/* the game's world to the scene: U scene units to one game unit across the ground; Pterry flies at FLY0 + alt * VS over the land (the 2D game flew at 1 to 5 units with trees 1 to 2 tall:
   here the trees are 6 to 12 tall and Pterry is 25 to 75 up, about three times higher) */
export const U = 3, VS = 10, FLY0 = 14, CHUNK = 240, SEG = 36, RING = 2, LAND_RING = 3, WATER = 0.4;
/* RING: the chunks round Pterry that have trees, herds and clouds (5 by 5); LAND_RING: the bare land goes one ring further (7 by 7), into the haze, so hills and volcanoes come out of the haze instead of popping in */
export const TREES_PER_CHUNK = 45;
/* a dinosaur farther off than FAR_DINO times its size is drawn from its lighter model (a fifth of the triangles, tools/far-models.mjs), and so is every dinosaur's shadow; the herds within HOP of Pterry hop to say hello */
export const FAR_DINO = 100, HOP = 80;
/* the widest crown (scene units, at size 1), and the half gap trees keep from each other at size 1; no tree stands within WONDER_GAP of a wonder */
export const TREE_R = 5.4, TREE_GAP = 7, WONDER_GAP = 32;
/* the time a frame may spend building land ahead (ms) */
export const CHUNK_MS = 3;
/* the layer only the sun's shadow camera sees: the shadow twins of the trees and herds (see cull) */
const SHADOW_LAYER = 1;

/* ---------- numbers from places ---------- */
export const hash2 = (i, j, s = 0) => { let h = (i * 374761393 + j * 668265263 + s * 2246822519) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = (h ^ (h >>> 16)) >>> 0; return h / 4294967295; };
const sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function vnoise(x, y){
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let k = 0; k < o; k++){ s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };

/* ---------- the land ---------- */
export const VCELL = 1100;
const VR = 120, VH = 64;
/* the volcano in a big cell, if it has one: its middle */
export function volcanoIn(i, j){ if (hash2(i, j, 31) > 0.45) return null; return { x: (i + 0.25 + hash2(i, j, 32) * 0.5) * VCELL, z: (j + 0.25 + hash2(i, j, 33) * 0.5) * VCELL }; }
/* how far a place is from the river's middle (0 on it), and how wet it is (lakes) */
function riverOf(X, Z){ const wx = X + 160 * (fbm(X / 700 + 4, Z / 700) - 0.5), wz = Z + 160 * (fbm(X / 700, Z / 700 + 9) - 0.5); return Math.abs(fbm(wx / 560 + 3, wz / 560 + 9, 3) - 0.5); }
function lakeOf(X, Z){ return fbm(X / 190 - 20, Z / 190 + 40, 3); }
/* the height of the land at a place (scene units; the water is at WATER) */
export function landH(X, Z){
  const hills = sstep(0.38, 0.72, fbm(X / 300 + 11, Z / 300 - 7));
  let h = 3 + 15 * hills + 5 * fbm(X / 60, Z / 60, 3);
  const rv = riverOf(X, Z);
  h = lerp(-3, h * lerp(0.3, 1, sstep(0.012, 0.07, rv)), sstep(0.004, 0.01, rv));
  const lk = lakeOf(X, Z);
  if (lk < 0.3) h = lerp(-3, h, sstep(0.255, 0.3, lk));
  const ci = Math.floor(X / VCELL), cj = Math.floor(Z / VCELL);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++){
    const v = volcanoIn(i, j); if (!v) continue;
    const r = Math.hypot(X - v.x, Z - v.z); if (r >= VR) continue;
    h = Math.max(h, 2) + Math.pow(1 - r / VR, 1.6) * VH - (r < 12 ? (1 - r / 12) * 14 : 0);
  }
  return h;
}
/* the height Pterry and the things in the air fly over: it rises over hills and volcanoes, never dips under FLY0 */
export function flyBase(X, Z){
  let m = landH(X, Z);
  for (let k = 0; k < 6; k++){ const a = k / 6 * TAU; m = Math.max(m, landH(X + Math.cos(a) * 36, Z + Math.sin(a) * 36)); }
  return Math.max(FLY0, m + 10);
}
/* the game's place (x, z across the ground, in game units) in the scene: right stays right as seen from behind */
export const toScene = (x, z) => ({ X: -x * U, Z: z * U });

/* ---------- the art ---------- */
/* Outer World (the owner, 2026-12-13; was Dino Valley, 2026-12-12: "Dino valley for pterry flight"): when the game hands in the theme's painted pictures (`pics`), the far
   mountain ring wears the painted far strip, the trees are the painted cycad, tall fern and fern bush, each a picture turned to face the camera. The kit
   still loads no picture itself (test/kit3d.test.mjs); without pics everything is the code's own, as before.
     createSkyArt(LOOK, { far: img, planet: img }) */
export const DINO3D = { ring: { reps: 5, top: 175, foot: -60 }, tree: { mushroom: 0.25 }, glow: 0.45 };
/* The Blender trial (the owner, 2026-12-13: "try it on pterry flight"): the trees, the herds and the clouds can be models made in Blender
   (app/tools/blender/pterry-scenery.py). The game hands in `models(slot)` (kit model(): a geometry, or null while it loads or when it is off);
   each kind swaps to its model the frame it is ready, and the code shapes below stay as the fallback. */
/* The herds (2026-12-13, app/tools/blender/pterry-dinos.py): the painted Dino Valley dinosaurs in 3D, the lilac long-neck ('pterry-longneck') and the golden round
   horned dinosaur of assets/pictures/dino-round (its slot keeps the old name 'pterry-trike'), each with a face, spots, a pale belly and its back bumps or plates. */
export const MODEL_SLOTS = { trees: ['pterry-tree-round', 'pterry-tree-tall', 'pterry-bush', 'pterry-mushroom-coral', 'pterry-mushroom-teal'], herd: ['pterry-longneck', 'pterry-trike'], far: ['pterry-longneck-far', 'pterry-trike-far'], cloud: 'pterry-cloud' };
export function createSkyArt(look = LOOK, pics = null, models = null){
  const P = pics || {};
  const A = { disposed: false, dead: false, renderer: null, canvas: null, gov: new Governor({ tiers: POLISH_TIERS }), polish: null, dpr: 1, stats: { calls: 0, triangles: 0, ms: 0, frameMs: 16 }, lastNow: 0 };
  let W = 0, H = 0, S = null;
  const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.5, 3200);
  /* the bright 3D look (owner, 2026-12-09, as Tumble Town): bold palette colours with no washed-out pastel tint, more sun and less flat fill light */
  const BRIGHT = { tint: 0, hemi: 2.7, sun: 4.2, back: 0.5 };
  const tint = (n, k = 0.1, t) => pastel(col(n, t), k * BRIGHT.tint);
  const st = { base: null, roll: 0, t: 0, seen: false };

  function mesh(build, o = {}){
    const p = new Parts(); build(p); const g = p.build(); S.geos.add(g);
    const m = new THREE.Mesh(g, o.mat || S.lit); m.castShadow = o.cast !== false; m.receiveShadow = !!o.receive; if (o.parent !== null) (o.parent || S.scene).add(m); return m;
  }
  const Sp = (p, r, c, o = {}, ws = 10, hs = 7) => p.add(shapes.sphere(r, ws, hs), typeof c === 'string' ? tint(c) : c, o);
  const CY = (p, rt, rb, h, c, o = {}, seg = 10) => p.add(shapes.cyl(rt, rb, h, seg), typeof c === 'string' ? tint(c) : c, o);
  const CO = (p, r, h, c, o = {}, seg = 10) => p.add(shapes.cone(r, h, seg), typeof c === 'string' ? tint(c) : c, o);
  const app = (p, parts, o) => { const g = parts.build(); p.append(g, o); g.dispose(); };
  const canvasTex = (w, h, paint) => { const c = makeCanvas(w, h); const g = c && c.getContext && c.getContext('2d'); if (!g) return null; paint(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; S.texs.add(t); return t; };

  const picTex = (im, repeat = false) => { if (!im) return null; const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = THREE.RepeatWrapping; /* (sideways only: wrapped up and down too, the hills' bottom edge showed as a thin line across the sky) */ t.needsUpdate = true; S.texs.add(t); return t; };
  /* ---------- the scene, made once with the renderer ---------- */
  function buildScene(){
    const scene = new THREE.Scene();
    const FOG = col('sky.bright').clone();
    scene.fog = new THREE.Fog(FOG, 160, 780);   /* nearly all haze by the edge of the land ring (the nearest unbuilt land is 720 away), so new land comes out of the haze */
    S = { scene, lit: litMaterial(look), geos: new Set(), mats: new Set(), texs: new Set(), chunks: new Map(), free: [], queue: [], FOG, FOG0: FOG.clone() };
    S.mats.add(S.lit);
    /* the trees and the clouds catch more of the sun than the land (their models' own colours are a step darker) */
    S.leafy = litMaterial(look); S.leafy.color.setRGB(1.3, 1.45, 1.15); S.fluffy = litMaterial(look); S.fluffy.color.setRGB(1.2, 1.2, 1.25); S.rough = litMaterial({ ...look, gloss: 0 }); S.mats.add(S.leafy).add(S.fluffy).add(S.rough);
    buildSky(); buildLights(); buildWater(); buildChunks(); buildInstanced(); buildPterry(); buildThings(); buildRainbow();
    applyTier(true);
  }

  const SUN_DIR = new THREE.Vector3(-0.7, 0.85, 0.45).normalize();
  function buildSky(){
    const g = new THREE.SphereGeometry(2600, 32, 16), n = g.attributes.position.count, a = new Float32Array(n * 3);
    const top = col('sky.clear').clone(), mid = top.clone().lerp(col('touch.skyBlue'), 0.6), low = S.FOG, glow = col('sky.sunGlow');
    const v = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < n; i++){
      v.fromBufferAttribute(g.attributes.position, i).normalize();
      const y = Math.max(0, v.y), toSun = Math.max(0, v.dot(SUN_DIR));
      c.copy(low).lerp(top, sstep(0, 0.14, y)).lerp(mid, sstep(0.1, 0.5, y)).lerp(glow, Math.pow(toSun, 5) * 0.85);
      a.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); S.geos.add(g);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }); S.mats.add(m);
    S.sky = new THREE.Mesh(g, m); S.sky.renderOrder = -2; S.scene.add(S.sky);
    const sunTex = canvasTex(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, alpha('earth.snow', 1)); r.addColorStop(0.18, alpha('sky.sun', 1)); r.addColorStop(0.3, alpha('sky.sunGlow', 0.5)); r.addColorStop(1, alpha('sky.sunGlow', 0)); x.fillStyle = r; x.fillRect(0, 0, 128, 128); });
    if (sunTex){ const sm = new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false, transparent: true }); S.mats.add(sm); S.sun = new THREE.Sprite(sm); S.sun.scale.set(700, 700, 1); S.sun.renderOrder = -1; S.scene.add(S.sun); }
    /* Outer World: the painted ringed planet, low over the far hills (placed each frame, ahead and to the right) */
    if (P.planet){ const pm = new THREE.SpriteMaterial({ map: picTex(P.planet), fog: false, depthWrite: false, transparent: true, opacity: 0.9 }); S.mats.add(pm); S.planet = new THREE.Sprite(pm); S.planet.scale.set(300 * P.planet.width / P.planet.height, 300, 1); S.planet.renderOrder = -1; S.scene.add(S.planet); }
    /* far mountains all round, snow on the tops, softened toward the haze: a ring that goes where Pterry goes (it never comes nearer) */
    const R = 1700, N = 220, p = [], cl = [], idx = [], rock = tint('dusk.deep', 0.25).lerp(S.FOG, 0.35), snow = col('earth.snow').clone().lerp(S.FOG, 0.15), foot = S.FOG.clone();
    for (let i = 0; i <= N; i++){
      const a = i / N * TAU, h = 60 + 420 * Math.pow(fbm(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + 20, 5), 2.2);
      p.push(Math.cos(a) * R, -40, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R);
      const top = rock.clone().lerp(snow, sstep(170, 240, h));
      cl.push(foot.r, foot.g, foot.b, top.r, top.g, top.b);
      if (i < N){ const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); mg.setIndex(idx); S.geos.add(mg);
    const mm = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }); S.mats.add(mm);
    S.range = new THREE.Mesh(mg, mm); S.range.renderOrder = -1; S.scene.add(S.range);
    /* Dino Valley: the painted far strip all round instead (its own ridge line, see-through above it), a little hazed so it sits behind the land */
    const farTex = picTex(P.far, true);
    if (farTex){
      S.range.visible = false;
      const D = DINO3D.ring, pp = [], uv = [], ix = [];
      for (let i = 0; i <= N; i++){ const a = i / N * TAU, u = i / N * D.reps; pp.push(Math.cos(a) * R, D.foot, Math.sin(a) * R, Math.cos(a) * R, D.top, Math.sin(a) * R); uv.push(u, 0, u, 1); if (i < N){ const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(ix); S.geos.add(rg);
      const rm = new THREE.MeshBasicMaterial({ map: farTex, color: col('earth.snow').clone().multiplyScalar(1.45), fog: false, side: THREE.DoubleSide, transparent: true, alphaTest: 0.05, depthWrite: false }); S.mats.add(rm);
      S.painted = new THREE.Mesh(rg, rm); S.painted.renderOrder = -1; S.scene.add(S.painted);
    }
  }

  function buildLights(){
    S.hemi = new THREE.HemisphereLight(col(look.light.hemiSky), col('meadow.soft'), BRIGHT.hemi); S.scene.add(S.hemi);
    const sun = new THREE.DirectionalLight(col('sky.sunGlow'), BRIGHT.sun); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 600 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.camera.layers.enable(SHADOW_LAYER); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
    S.scene.add(sun, sun.target); S.sunL = sun;
    const back = new THREE.DirectionalLight(col('sky.sun'), BRIGHT.back); back.position.set(30, 40, -60); S.scene.add(back);
    /* the polish kit's sky light, made of this sky's colours (it turns the flat hemisphere light down to match) */
    A.polish.environment(S.scene, { top: col('sky.high'), horizon: S.FOG, ground: col('meadow.lawn'), sun: col('sky.sunGlow'), sunDir: SUN_DIR, hemi: S.hemi });
  }

  function buildWater(){
    const m = new THREE.MeshStandardMaterial({ color: col('touch.lagoon').clone().lerp(col('sky.clear'), 0.6), roughness: 0.25, metalness: 0, transparent: true, opacity: 0.6 }); S.mats.add(m);
    const g = new THREE.PlaneGeometry(CHUNK * (LAND_RING * 2 + 2), CHUNK * (LAND_RING * 2 + 2)).rotateX(-Math.PI / 2); S.geos.add(g);
    S.water = new THREE.Mesh(g, m); S.water.position.y = WATER; S.scene.add(S.water);
  }

  /* ---------- the land in chunks ---------- */
  const C = {};
  function landColours(){
    C.sand = tint('earth.sand', 0.1); C.g1 = col('meadow.sunny').clone(); C.g2 = col('meadow.fresh').clone();    /* fresh light greens: bold, never muddy (owner, 2026-12-09), the 2D meadow's own (0208) */
    C.lit = col('meadow.sunlit');
    C.rock = tint('earth.sand', 0.05); C.rockW = tint('earth.path', 0.25); C.ash = tint('fur.brown', 0.05); C.ashD = tint('fur.charcoal', 0.15); C.rust = null;
    if (P.far){ C.ash = col('outer.mint').clone(); C.ashD = col('outer.mintDeep').clone(); C.rust = col('outer.rust'); }   /* Outer World: soft mint volcanoes with rust tops, as the painted far hills */
  }
  function buildChunks(){
    landColours();
    /* the shore, drawn by height for every pixel so it stays crisp from any distance: pale shallows, a line of foam, clean sand and a sunlit lip of grass (0209). Plain matt paint with a touch of sky on it: it fills most of the picture, and the shiny kind took a fifth longer to draw for the same look (2027-01-02) */
    const m = S.landMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: col('earth.snow'), emissiveIntensity: 0.022 }), g3 = (c) => `vec3(${[c.r, c.g, c.b].map(v => v.toFixed(3))})`; S.mats.add(m);
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <color_fragment>', `#include <color_fragment>
float up = vLand.y - ${WATER.toFixed(1)} + 0.22 * sin(vLand.x * 0.21 + sin(vLand.z * 0.13) * 2.0) + 0.12 * sin(vLand.z * 0.47), px = fwidth(up);
vec3 land = mix(diffuseColor.rgb, ${g3(C.lit)}, 0.6 * smoothstep(3.0, 1.7, up));
land = mix(${g3(C.sand)}, land, smoothstep(1.7 - px, 1.7 + px, up));
land = mix(${g3(col('earth.snow'))}, land, smoothstep(0.42 - px, 0.42 + px, up));
diffuseColor.rgb = mix(mix(${g3(col('touch.lagoon'))}, ${g3(col('sea.sunlit'))}, smoothstep(-3.0, -0.2, up)), land, smoothstep(0.05 - px, 0.05 + px, up));`);
    };
    const n = (SEG + 1) * (SEG + 1), idx = [];
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++){ const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    for (let k = 0; k < (LAND_RING * 2 + 1) ** 2; k++){
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setIndex(idx); S.geos.add(g);
      const m = new THREE.Mesh(g, S.landMat); m.receiveShadow = true; m.visible = false; S.scene.add(m);
      S.free.push({ mesh: m, key: null, trees: [], herds: [], clouds: [], volc: null });
    }
  }
  /* fill a chunk's mesh and its lists for chunk (ci, cj). A generator: it yields after every few rows, so a chunk is built over several frames inside a small time budget (keepChunks)
     and flying never stutters. The heights are worked out once on a grid one square wider all round; the normals and the trees' slopes come from that grid. */
  const GN = SEG + 3, HG = new Float32Array(GN * GN);
  const hAt = (i, j) => HG[(j + 1) * GN + (i + 1)];
  function* fillChunk(ch, ci, cj){
    const g = ch.mesh.geometry, P = g.attributes.position.array, Nn = g.attributes.normal.array, Cc = g.attributes.color.array;
    const x0 = ci * CHUNK, z0 = cj * CHUNK, step = CHUNK / SEG, t = new THREE.Color(), nv = new THREE.Vector3();
    for (let j = -1; j <= SEG + 1; j++){ for (let i = -1; i <= SEG + 1; i++) HG[(j + 1) * GN + (i + 1)] = landH(x0 + i * step, z0 + j * step); if (j % 4 === 3) yield; }
    let k = 0;
    for (let j = 0; j <= SEG; j++){
      for (let i = 0; i <= SEG; i++, k++){
        const X = x0 + i * step, Z = z0 + j * step, y = hAt(i, j);
        P[k * 3] = X; P[k * 3 + 1] = y; P[k * 3 + 2] = Z;
        nv.set(hAt(i - 1, j) - hAt(i + 1, j), 2 * step, hAt(i, j - 1) - hAt(i, j + 1)).normalize();
        Nn[k * 3] = nv.x; Nn[k * 3 + 1] = nv.y; Nn[k * 3 + 2] = nv.z;
        const above = y - WATER, m = fbm(X / 34, Z / 34, 3), up = nv.y;
        /* broad soft patches of two greens, and the crowns of the hills in full sun, as in the 2D meadow */
        t.copy(C.g1).lerp(C.g2, sstep(0.4, 0.6, fbm(X / 110, Z / 110, 2)) * 0.6).lerp(C.lit, sstep(7, 24, above) * 0.5);
        t.lerp(_c.copy(C.rock).lerp(C.rockW, m), (1 - sstep(0.5, 0.72, up)) * 0.6);
        const v = nearVolcano(X, Z);
        if (v && v.r < VR * 0.85) t.lerp(_c.copy(C.ash).lerp(C.ashD, m), sstep(VR * 0.85, VR * 0.45, v.r));
        if (v && C.rust && v.r < VR * 0.3) t.lerp(C.rust, sstep(VR * 0.3, VR * 0.18, v.r) * 0.9);
        Cc[k * 3] = t.r; Cc[k * 3 + 1] = t.g; Cc[k * 3 + 2] = t.b;
      }
      if (j % 6 === 5) yield;
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true;
    g.computeBoundingSphere(); g.computeBoundingBox();
    /* its trees (fewer in the outer ring: they are far and small), herds and clouds; heights and slopes read off the grid */
    const hHere = (X, Z) => { const fx = (X - x0) / step, fz = (Z - z0) / step, i = Math.min(SEG - 1, Math.floor(fx)), j = Math.min(SEG - 1, Math.floor(fz)), u = fx - i, w = fz - j;
      return lerp(lerp(hAt(i, j), hAt(i + 1, j), u), lerp(hAt(i, j + 1), hAt(i + 1, j + 1), u), w); };
    ch.ci = ci; ch.cj = cj;
    const trees = [], herds = [], clouds = [];
    /* two herds in most chunks (the owner, 2026-12-21: more dinosaurs), then the trees, which keep clear of them */
    for (let w = 0; w < 2; w++){
      const h = (k) => hash2(ci, cj, k + w * 100); if (h(41) > 0.85) continue;
      const kind = h(42) < 0.6 ? 0 : 1, X0 = x0 + 40 + h(43) * (CHUNK - 80), Z0 = z0 + 40 + h(44) * (CHUNK - 80), n = kind ? 2 : 2 + Math.floor(h(45) * 2);
      for (let q = 0; q < n; q++){
        const a = (q / n + h(46)) * TAU, X = X0 + Math.cos(a) * 17, Z = Z0 + Math.sin(a) * 17, y = hHere(X, Z);
        if (y - WATER < 1) continue;
        herds.push([kind, X, y - 0.2, Z, hash2(q, cj, 7 + w) * TAU, kind && q ? 0.7 : 1.25]);
      }
    }
    const tries = TREES_PER_CHUNK;      /* (all of them; refill shows only some in the outer tree ring and none beyond it) */
    for (let n = 0; n < tries * 3 && trees.length < tries; n++){
      const s = 0.8 + 0.7 * hash2(n, ci + cj, 6), e = TREE_R * s, X = x0 + e + hash2(ci * 977 + n, cj, 1) * (CHUNK - 2 * e), Z = z0 + e + hash2(ci, cj * 977 + n, 2) * (CHUNK - 2 * e), y = hHere(X, Z), above = y - WATER;
      if (above < 1.4 || y > 34 || herds.some(d => Math.hypot(d[1] - X, d[3] - Z) < 20)) continue;
      const forest = fbm(X / 90 + 11, Z / 90 - 4, 3);
      if (forest < 0.6 && hash2(n, ci, cj) > 0.015) continue;      /* small groves with open meadow between (the owner, 2026-12-21: "too many trees") */
      const gi = Math.round((X - x0) / step), gj = Math.round((Z - z0) / step);
      if ((Math.abs(hAt(gi + 1, gj) - hAt(gi - 1, gj)) + Math.abs(hAt(gi, gj + 1) - hAt(gi, gj - 1))) * 3 / step > 5) continue;
      if (trees.some(q => Math.hypot(q[1] - X, q[3] - Z) < TREE_GAP * (q[4] + s))) continue;      /* room for its own crown and a little air (the owner, 2026-12-22: "some of the trees are overlapping") */
      const kind = above > 16 ? 1 : (riverOf(X, Z) < 0.05 && hash2(n, cj, 5) < 0.5 ? 2 : (hash2(n, ci, 4) < 0.6 ? 0 : 1));
      trees.push([kind, X, y - 0.3, Z, s, hash2(n, 3, ci) * TAU]);
    }
    yield;
    for (let q = 0; q < 2; q++) if (hash2(ci, cj, 50 + q) < 0.7){ const hi = hash2(ci, q, cj); clouds.push([x0 + hash2(ci, cj, 52 + q) * CHUNK, 0, z0 + hash2(ci, cj, 54 + q) * CHUNK, hi < 0.3 ? 0.5 + hash2(ci, cj, 56 + q) * 0.4 : 0.9 + hash2(ci, cj, 56 + q) * 0.8, hash2(q, ci, cj) * TAU, 34 + hi * 70]); }
    for (const c of clouds) c[1] = flyBase(c[0], c[2]) + (c[5] < 69 ? 1 + (c[5] - 34) * 0.15 : 60 + (c[5] - 69));            /* below Pterry's lowest, or well above its highest: never in the way */
    /* only now does the chunk show (it was hidden while it was being built) */
    ch.trees = trees; ch.herds = herds; ch.clouds = clouds;
    ch.mesh.visible = true; ch.key = ci + ',' + cj; ch.ci = ci; ch.cj = cj;
    S.dirty = true;
  }
  function nearVolcano(X, Z){
    const ci = Math.floor(X / VCELL), cj = Math.floor(Z / VCELL); let best = null;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++){ const v = volcanoIn(i, j); if (!v) continue; const r = Math.hypot(X - v.x, Z - v.z); if (!best || r < best.r) best = { x: v.x, z: v.z, r }; }
    return best;
  }
  /* keep the 5 by 5 chunks round (X, Z); `all` builds every missing one now (the first frame), else one or two a frame */
  function keepChunks(X, Z, all){
    const ci = Math.floor(X / CHUNK), cj = Math.floor(Z / CHUNK);
    if (ci !== S.ci || cj !== S.cj){
      S.ci = ci; S.cj = cj;
      const want = new Set();
      for (let i = ci - LAND_RING; i <= ci + LAND_RING; i++) for (let j = cj - LAND_RING; j <= cj + LAND_RING; j++) want.add(i + ',' + j);
      S.dirty = true;
      for (const [key, ch] of S.chunks) if (!want.has(key)){ if (ch === S.buildCh){ S.building = null; S.buildCh = null; } S.chunks.delete(key); ch.mesh.visible = false; ch.key = null; ch.trees = []; ch.herds = []; ch.clouds = []; S.free.push(ch); S.dirty = true; }
      S.queue = [...want].filter(k => !S.chunks.has(k)).map(k => k.split(',').map(Number)).sort((a, b) => Math.hypot(a[0] - ci, a[1] - cj) - Math.hypot(b[0] - ci, b[1] - cj));
    }
    /* build the next chunks inside a small budget (CHUNK_MS a frame; the first frame builds them all) */
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now();
    while (all || now() - t0 < CHUNK_MS){
      if (!S.building){
        if (!S.queue.length) break;
        const [i, j] = S.queue.shift(), ch = S.free.pop(); if (!ch) break;
        ch.mesh.visible = false; S.chunks.set(i + ',' + j, ch); S.building = fillChunk(ch, i, j); S.buildCh = ch;
      }
      if (S.building.next().done){ S.building = null; S.buildCh = null; }
    }
  }

  /* ---------- trees, herds, clouds and smoke: one InstancedMesh per kind ---------- */
  function treeGeo(kind){
    const p = new Parts(), trunk = tint('earth.bark', 0.1), blob = tint('meadow.deep', 0.0, 'shade');
    p.add(new THREE.CircleGeometry(2.6, 8).rotateX(-Math.PI / 2), blob, { x: 1.4, y: 0.35, z: -0.9 });                /* the soft dark disc under it (it casts no real shadow) */
    if (kind === 0){ CY(p, 0.35, 0.5, 3, trunk, { y: 1.5 }, 6); Sp(p, 2.6, tint('toy.green', 0.05), { y: 4.6, sy: 0.9 }, 8, 6); Sp(p, 1.5, tint('toy.green', 0.2), { x: -1, y: 5.7, z: 0.6 }, 6, 4); }
    else if (kind === 1){ CY(p, 0.3, 0.4, 2, trunk, { y: 1 }, 5); CO(p, 2.4, 4.2, tint('meadow.deep', 0.05), { y: 3.6 }, 7); CO(p, 1.8, 3.4, tint('meadow.deep', 0.12), { y: 5.6 }, 7); CO(p, 1.1, 2.4, tint('meadow.deep', 0.18), { y: 7.4 }, 7); }
    else { CY(p, 0.28, 0.42, 6.5, trunk, { y: 3.2, rz: 0.12 }, 5); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU; CO(p, 0.8, 4, tint('meadow.leaf', 0.05), { x: Math.cos(a) * 1.6 + 0.4, y: 6.3, z: Math.sin(a) * 1.6, rz: Math.PI / 2 - 0.35, ry: -a, sz: 0.35 }, 4); } }
    return p;
  }
  /* Dino Valley's trees (the owner, 2026-12-12: "the trees look bad. Can you make them more 3d spherical?"): round, lit 3D canopies made of a few
     smooth spheres, so they read as solid trees from every side; kind 0 a big round tree, 1 a tall tree with two round tiers, 2 a low round bush */
  function roundTreeGeo(kind){
    const p = new Parts(), trunk = tint('earth.bark', 0.1), blob = tint('meadow.deep', 0.0, 'shade');
    const ball = (r, c, o) => Sp(p, r, tint(c, 0.04), o, 16, 12);
    if (kind === 0){
      p.add(new THREE.CircleGeometry(3.4, 10).rotateX(-Math.PI / 2), blob, { x: 1.4, y: 0.35, z: -0.9 });
      CY(p, 0.45, 0.65, 4, trunk, { y: 2 }, 8);
      ball(3.2, 'meadow.deep', { y: 6.4 }); ball(2.2, 'meadow.grass', { x: -1.9, y: 7.4, z: 0.9 }); ball(2.1, 'meadow.grass', { x: 1.8, y: 7.1, z: -0.7 }); ball(1.9, 'meadow.leaf', { x: 0.3, y: 8.9, z: 0.4 }); ball(1.7, 'meadow.deep', { x: 0.6, y: 5.6, z: 2 });
    } else if (kind === 1){
      p.add(new THREE.CircleGeometry(2.8, 10).rotateX(-Math.PI / 2), blob, { x: 1.2, y: 0.35, z: -0.8 });
      CY(p, 0.35, 0.55, 8, trunk, { y: 4 }, 8);
      ball(2.6, 'meadow.deep', { y: 6.2 }); ball(2.1, 'meadow.grass', { x: 0.4, y: 9.2, z: -0.3 }); ball(1.5, 'meadow.leaf', { x: -0.3, y: 11.4, z: 0.3 });
    } else {
      ball(1.6, 'meadow.deep', { y: 1.1, sy: 0.85 }); ball(1.2, 'meadow.grass', { x: 1.3, y: 1.0, z: 0.5, sy: 0.85 }); ball(1.1, 'meadow.leaf', { x: -1.1, y: 1.2, z: -0.4, sy: 0.85 });
    }
    return p;
  }
  /* Outer World's mushroom trees (the painted mushroom-tree in 3D): a cream stalk and a soft dome cap with a pale rim and pale spots; kind 3 coral, 4 teal (the smaller) */
  function mushroomGeo(kind){
    const p = new Parts(), blob = tint('meadow.deep', 0.0, 'shade'), coral = kind === 3, H = coral ? 11 : 8, R = coral ? 4.2 : 3.2, spot = col('outer.spot');
    p.add(new THREE.CircleGeometry(R * 0.9, 12).rotateX(-Math.PI / 2), blob, { x: 1.2, y: 0.35, z: -0.8 });
    CY(p, 0.42, 0.6, H, col('outer.stalk'), { y: H / 2 }, 10);
    Sp(p, R, col(coral ? 'outer.coral' : 'outer.teal'), { y: H, sy: 0.32 }, 20, 12);
    Sp(p, R * 0.96, col(coral ? 'outer.coralRim' : 'outer.tealRim'), { y: H - 0.2, sy: 0.1 }, 20, 6);
    for (let k = 0; k < 7; k++){ const a = k / 7 * TAU + 0.3, rr = R * (k % 2 ? 0.55 : 0.78); Sp(p, R * 0.13, spot, { x: Math.cos(a) * rr, y: H + R * 0.32 * Math.sqrt(1 - (rr / R) ** 2) - 0.05, z: Math.sin(a) * rr, sy: 0.4 }, 8, 5); }
    Sp(p, R * 0.15, spot, { y: H + R * 0.32, sy: 0.4 }, 8, 5);
    return p;
  }
  function longneckGeo(c = 'dusk.deep'){
    const p = new Parts(), b = tint(c, 0.1), s = tint(c, 0, 'shade'), ink = col('shade.ink');
    Sp(p, 3, b, { y: 4.4, sx: 1.45, sy: 0.85 }, 12, 8);
    for (const [x, z] of [[-2.4, -1.2], [-2.4, 1.2], [2.2, -1.2], [2.2, 1.2]]) CY(p, 0.75, 0.8, 3.4, s, { x, y: 1.7, z }, 7);
    p.add(shapes.capsule(0.75, 7, 3, 7), b, { x: 5.6, y: 8.6, rz: -0.62 });
    Sp(p, 1.15, b, { x: 8.2, y: 12.3, sx: 1.4 }, 10, 7);
    CO(p, 1.3, 8, b, { x: -7.2, y: 3.8, rz: Math.PI / 2 + 0.25 }, 8);
    Sp(p, 0.24, ink, { x: 8.9, y: 12.8, z: 0.75 }, 6, 4); Sp(p, 0.24, ink, { x: 8.9, y: 12.8, z: -0.75 }, 6, 4);
    for (let k = 0; k < 4; k++) Sp(p, 0.5, tint(c, 0.35), { x: -1.5 + k * 1.1, y: 6.7, z: (k % 2 ? 1 : -1) * 0.8 }, 6, 4);
    return p;
  }
  function trikeGeo(c = 'toy.orange'){
    const p = new Parts(), b = tint(c, 0.1), s = tint(c, 0, 'shade'), frill = tint('toy.orange', 0.05);
    Sp(p, 2.2, b, { y: 2.6, sx: 1.4, sy: 0.85 }, 10, 7);
    for (const [x, z] of [[-1.5, -1], [-1.5, 1], [1.5, -1], [1.5, 1]]) CY(p, 0.55, 0.6, 1.8, s, { x, y: 0.9, z }, 6);
    Sp(p, 1.3, b, { x: 3.4, y: 3, sx: 1.3 }, 10, 7);
    CY(p, 2, 2, 0.4, frill, { x: 2.6, y: 3.8, rz: Math.PI / 2 - 0.4 }, 12);
    CO(p, 0.3, 1.6, col('earth.snow'), { x: 4.2, y: 4.5, z: 0.6, rz: -0.9 }, 6); CO(p, 0.3, 1.6, col('earth.snow'), { x: 4.2, y: 4.5, z: -0.6, rz: -0.9 }, 6);
    CO(p, 0.8, 3, b, { x: -3.6, y: 2.4, rz: Math.PI / 2 + 0.2 }, 7);
    Sp(p, 0.2, col('shade.ink'), { x: 4.25, y: 3.3, z: 0.55 }, 5, 4); Sp(p, 0.2, col('shade.ink'), { x: 4.25, y: 3.3, z: -0.55 }, 5, 4);
    return p;
  }
  function cloudGeo(seed, k = 1){
    const p = new Parts(), cw = tint('shade.card', 0), cs = tint('sky.mist', 0.1); const n = 7 + Math.floor(hash2(seed, 1) * 5);
    for (let i = 0; i < n; i++){ const a = (i / (n - 1) - 0.5) * 2, r = (4 + 4 * hash2(seed, i + 3) * (1 - Math.abs(a) * 0.5)) * k; Sp(p, r, i % 3 ? cw : cs, { x: a * 13 * k, y: r * 0.35 + hash2(seed, i) * 2 * k, z: (hash2(seed, i + 9) - 0.5) * 8 * k, sy: 0.75 }, 12, 8); }
    return p;
  }
  function instanced(parts, cap, o = {}){
    const g = parts.build(); S.geos.add(g);
    const m = new THREE.InstancedMesh(g, o.mat || S.lit, cap); m.count = 0; m.castShadow = !!o.cast; m.receiveShadow = !!o.receive; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.scene.add(m); return m;
  }
  function buildInstanced(){
    const cap = TREES_PER_CHUNK * (RING * 2 + 1) ** 2;
    S.trees = (P.far ? [0, 1, 2, 3, 4] : [0, 1, 2]).map(k => instanced(k > 2 ? mushroomGeo(k) : (P.far ? roundTreeGeo : treeGeo)(k), cap, { mat: S.leafy, cast: !!P.far }));
    S.herd = [instanced(longneckGeo(), 200, { cast: true }), instanced(trikeGeo(), 130, { cast: true })];
    S.lists = new Map([...S.trees, ...S.herd].map(m => [m, []])); [...S.trees, ...S.herd].forEach(m => { if (m.castShadow) twinFor(m); });
    S.herdFar = [instanced(longneckGeo(), 200), instanced(trikeGeo(), 130)]; S.guests = S.herd.map(() => []);
    S.cloudI = instanced(cloudGeo(4), 60, { cast: true, mat: S.fluffy });
    const sm = new THREE.MeshStandardMaterial({ color: col('earth.snow'), emissive: tint('shade.light', 0.1), emissiveIntensity: 0.35, roughness: 1 }); S.mats.add(sm);
    const sp = new Parts(); Sp(sp, 1, tint('shade.light', 0.1), {}, 10, 7);
    S.smoke = instanced(sp, 36, { mat: sm });
    /* the lava in a crater: a dark crust round the edge, molten orange inside it and a hot yellow heart, each a little higher, so it reads as a
       glowing pool (it was one flat orange disc, which from close filled half the screen as a flat orange shape: the pre-beta playtest, 2026-12-13) */
    const gm = new THREE.MeshBasicMaterial({ vertexColors: true }); S.mats.add(gm);
    const gp = new Parts();
    Sp(gp, 1, tint('autumn.rust', 0, 'shade'), { sy: 0.32 }, 16, 6);
    Sp(gp, 0.8, col('toy.orange'), { y: 0.1, sy: 0.3 }, 16, 6);
    for (const [x, z, r] of [[0.12, -0.08, 0.42], [-0.3, 0.2, 0.22], [0.36, 0.3, 0.16]]) Sp(gp, r, col('toy.yellow'), { x, y: 0.2, z, sy: 0.3 }, 12, 5);
    S.glow = instanced(gp, 4, { mat: gm });
  }
  const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function setI(im, i, x, y, z, s, ry, sy = s){ _q.setFromEuler(_e.set(0, ry, 0, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(s, sy, s)); im.setMatrixAt(i, _m); }
  /* ---------- only what can be seen (2026-12-15, the performance audit) ----------
     Trees and herds are kept in lists (refill) and each frame (cull, just before the picture) a tree or dinosaur is drawn only if it is inside the camera's
     view, and casts its shadow only if it is inside the sun's shadow box round Pterry. Before, all of them (about 2,000 trees in the Outer World) were drawn
     every frame, behind the camera too, and drawn again into the shadow map although the map only covers 160 units round Pterry: about 2.7 million triangles
     a frame. Nothing on the screen changes: what is left out could not be seen. The shadows come from a twin of each kind that only the sun sees (layer 1). */
  function keep(im, i, x, y, z, s, r){ _q.setFromEuler(_e.set(0, r, 0, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s)); S.lists.get(im)[i] = [x, y, z, s, Float32Array.from(_m.elements)]; }
  /* a dinosaur for this frame only (the friends, friends-3d.js): `nose` tips it up */
  function dino(k, x, y, z, s, ry, nose){ _q.setFromEuler(_e.set(0, ry, nose, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s)); S.guests[k].push([x, y, z, s, Float32Array.from(_m.elements)]); }
  function twinFor(m){
    const t = new THREE.InstancedMesh(m.geometry, m.material, m.instanceMatrix.count); t.count = 0; t.castShadow = true; t.frustumCulled = false; t.layers.set(SHADOW_LAYER);
    t.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = false; m.userData.twin = t; S.scene.add(t); return t;
  }
  const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere();
  function cull(){
    if (!S.lists) return;
    cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
    const sun = S.sunL, sf = sun.castShadow ? (sun.updateMatrixWorld(), sun.target.updateMatrixWorld(), sun.shadow.updateMatrices(sun), sun.shadow.getFrustum()) : null;
    const gaps = S.wonders.filter(w => w.g.visible).map(w => [w.g.position.x, w.g.position.z, WONDER_GAP]).concat(S.gaps || []), at = S.pterry.g.position;
    for (const [m, list] of S.lists){
      const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const bs = g.boundingSphere, rr = bs.radius + Math.hypot(bs.center.x, bs.center.z), tw = m.userData.twin, a = m.instanceMatrix.array, ta = tw ? tw.instanceMatrix.array : null;
      const h = S.herd.indexOf(m), far = h < 0 ? null : S.herdFar[h], light = far && far.userData.model, fa = far && far.instanceMatrix.array;
      let n = 0, ns = 0, nf = 0;
      const show = (it, hop) => {
        _sph.center.set(it[0], it[1] + bs.center.y * it[3], it[2]); _sph.radius = rr * it[3];        /* (only turned about the up axis, or nearly: a sphere round every way it can face) */
        if (_fr.intersectsSphere(_sph)){
          const off = light && _sph.center.distanceTo(cam.position) > FAR_DINO * it[3], to = off ? fa : a, i = 16 * (off ? nf++ : n++);
          to.set(it[4], i); to[i + 13] += hop;
        }
        if (ta && sf && sf.intersectsSphere(_sph)){ const i = 16 * ns++; ta.set(it[4], i); ta[i + 13] += hop; }
      };
      for (const it of list){
        if (gaps.some(([x, z, r]) => (x - it[0]) ** 2 + (z - it[2]) ** 2 < r * r)) continue;
        const d = far ? Math.hypot(it[0] - at.x, it[2] - at.z) : HOP;
        show(it, d < HOP ? Math.abs(Math.sin(st.t * 5 + it[0])) * 3 * sstep(HOP, HOP * 0.6, d) : 0);
      }
      if (far){ for (const it of S.guests[h]) show(it, 0); far.count = nf; far.instanceMatrix.needsUpdate = true; }
      m.count = n; m.instanceMatrix.needsUpdate = true;
      if (tw){ tw.count = ns; tw.instanceMatrix.needsUpdate = true; }
    }
  }
  function refill(){
    const n = [0, 0, 0, 0, 0], h = [0, 0], cl = { n: 0 };
    for (const ch of S.chunks.values()){
      const d = Math.max(Math.abs(ch.ci - S.ci), Math.abs(ch.cj - S.cj)); if (d > RING) continue;      /* the land ring's outer chunks are bare (they sit in the haze) */
      const nt = d === RING ? Math.floor(ch.trees.length * 0.4) : ch.trees.length;                    /* fewer trees in the outer tree ring: they are far and small */
      for (let q = 0; q < nt; q++){
        let [k, x, y, z, s, r] = ch.trees[q];
        /* Outer World: about 1 tree in 4 is a mushroom tree, coral or teal, picked by where it stands (so it stays the same each time) */
        if (P.far){ const w = hash2(Math.round(x), Math.round(z), 7); if (w < DINO3D.tree.mushroom) k = w < DINO3D.tree.mushroom * 0.55 ? 3 : 4; }
        if (n[k] < S.trees[k].instanceMatrix.count) keep(S.trees[k], n[k]++, x, y, z, s, r);
      }
      for (const [k, x, y, z, r, s] of ch.herds){ if (h[k] < S.herd[k].instanceMatrix.count) keep(S.herd[k], h[k]++, x, y, z, s, r); }
      for (const [x, y, z, s, r] of ch.clouds){ if (cl.n < S.cloudI.instanceMatrix.count) setI(S.cloudI, cl.n++, x, y, z, s, r); }
    }
    S.trees.forEach((m, k) => { S.lists.get(m).length = n[k]; });
    S.herd.forEach((m, k) => { S.lists.get(m).length = h[k]; });
    S.cloudI.count = cl.n; S.cloudI.instanceMatrix.needsUpdate = true;
    S.dirty = false;
  }

  /* swap each kind to its Blender model once it has loaded (the code shape stays until then, and for good if it never comes) */
  function useModels(){
    if (!models){ S.modelsIn = true; return; }
    let all = true;
    const put = (im, slot) => { if (im.userData.model) return; const g = models(slot); if (!g){ all = false; return; } const c = g.clone(); S.geos.add(c); im.geometry = c; if (im.userData.twin && !im.userData.twin.userData.model) im.userData.twin.geometry = c; im.userData.model = slot; };
    S.trees.forEach((m, k) => put(m, MODEL_SLOTS.trees[k])); S.herd.forEach((m, k) => { put(m, MODEL_SLOTS.herd[k]); put(S.herdFar[k], MODEL_SLOTS.far[k]); put(m.userData.twin, MODEL_SLOTS.far[k]); }); put(S.cloudI, MODEL_SLOTS.cloud);
    S.modelsIn = all;
  }

  /* ---------- Pterry and the baby pterosaurs ---------- */
  /* Pterry's look: "Buddy" (owner's pick from the mock-ups, 2026-12-09; spike3d/pterry-sky/looks.js): round and cuddly, big shiny eyes that show from behind, rosy cheeks,
     a two-colour crest, two-tone wings with yellow tips. Local axes: +y up, -z forward, the wings along x; k scales the whole flyer (the baby flock is 0.45). */
  const scaled = (k) => (q = {}) => ({ ...q, x: (q.x || 0) * k, y: (q.y || 0) * k, z: (q.z || 0) * k, sx: (q.sx || 1) * k, sy: (q.sy || 1) * k, sz: (q.sz || 1) * k });
  function membrane(sgn, pts, fine){
    const cr = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), true, 'centripetal'), sh = new THREE.Shape();
    cr.getPoints(fine ? 40 : 18).forEach((v, i) => i ? sh.lineTo(v.x, v.y) : sh.moveTo(v.x, v.y)); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: fine, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8 });
    g.rotateX(-Math.PI / 2); if (sgn > 0) return g;
    g.scale(-1, 1, 1); const f = g.index ? g.toNonIndexed() : g;      /* (mirrored, so its triangles are turned round again: inside out, the left wing had no sun on it) */
    for (const at of Object.values(f.attributes)) for (let i = 0; i < at.count; i += 3) for (let k = 0; k < at.itemSize; k++){ const a = at.getComponent(i + 1, k); at.setComponent(i + 1, k, at.getComponent(i + 2, k)); at.setComponent(i + 2, k, a); }
    return f;
  }
  function wingParts(sgn, k = 1){
    const p = new Parts(), o = scaled(k), fine = k === 1;
    p.add(membrane(sgn, [[0, 0.35], [1.8, 0.55], [3.9, 0.12], [3.5, -0.3], [2.7, -0.75], [1.6, -1.0], [0.6, -1.25], [0, -0.9]], fine), col('autumn.amber'), o({ y: 0.05, z: -0.3, sx: 1.25, sz: 1.55 }));
    p.add(membrane(sgn, [[3.0, 0.32], [3.95, 0.1], [3.55, -0.32], [2.9, -0.45]], fine), col('toy.yellow'), o({ y: 0.09, z: -0.3, sx: 1.25, sz: 1.55 }));
    p.add(shapes.capsule(0.14, 4.3, 3, 8), col('touch.lagoon'), o({ x: sgn * 2.5, y: 0.14, z: -0.9, rz: Math.PI / 2, ry: sgn * 0.08 }));
    for (const q of [0, 1, 2]) p.add(shapes.cone(0.07, 0.35, 6), col('shade.card'), o({ x: sgn * (2.3 + q * 0.14), y: 0.2, z: -1.15 - q * 0.05, rx: -Math.PI / 2 }));
    return p;
  }
  function bodyParts(k = 1){
    const p = new Parts(), o = scaled(k), Sp = (r) => k === 1 ? shapes.sphere(r, 16, 12) : shapes.sphere(r, 9, 6);      /* (the babies are small: a third of the triangles) */
    p.add(Sp(0.78), col('touch.lagoon'), o({ sz: 1.35 }));
    p.add(Sp(0.6), col('earth.peach'), o({ y: -0.28, z: -0.1, sx: 0.95, sy: 0.7, sz: 1.5 }));
    p.add(Sp(0.74), col('touch.lagoon'), o({ y: 0.62, z: -1.25 }));
    for (const s of [-1, 1]){
      p.add(Sp(0.27), col('earth.snow'), o({ x: s * 0.45, y: 0.82, z: -1.52, sx: 0.75 }));
      p.add(Sp(0.15), col('shade.ink'), o({ x: s * 0.58, y: 0.84, z: -1.62, sx: 0.6 }));
      p.add(shapes.sphere(0.055, 8, 6), col('earth.snow'), o({ x: s * 0.64, y: 0.92, z: -1.66 }));
      p.add(shapes.sphere(0.14, 10, 8), col('toy.pink'), o({ x: s * 0.52, y: 0.42, z: -1.74, sz: 0.5, sy: 0.7 }));
    }
    p.add(shapes.cone(0.27, 1.0, 14), col('toy.orange'), o({ y: 0.5, z: -2.3, rx: -Math.PI / 2 }));
    p.add(shapes.cone(0.2, 0.7, 12), col('autumn.amber'), o({ y: 0.32, z: -2.1, rx: -Math.PI / 2 - 0.12 }));
    p.add(shapes.cone(0.32, 1.7, 12), col('toy.orange'), o({ y: 1.28, z: -0.75, rx: Math.PI / 2 - 0.75 }));
    p.add(shapes.cone(0.22, 1.1, 12), col('toy.yellow'), o({ y: 1.5, z: -1.05, rx: Math.PI / 2 - 0.35 }));
    p.add(shapes.cone(0.2, 1.2, 10), col('touch.lagoon'), o({ z: 1.4, rx: Math.PI / 2 }));
    p.add(shapes.rbox(0.42, 0.08, 0.42, 0.04), col('toy.yellow'), o({ z: 2.05, ry: Math.PI / 4 }));
    for (const s of [-1, 1]) p.add(shapes.sphere(0.16, 10, 8), col('toy.orange'), o({ x: s * 0.3, y: -0.62, z: 0.5, sz: 1.4 }));
    return p;
  }
  function buildPterry(){
    const g = new THREE.Group(); g.add(mesh((p) => app(p, bodyParts()), { parent: null }));
    const wings = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(s * 0.4, 0.1, 0); piv.add(mesh((p) => app(p, wingParts(s)), { parent: null })); g.add(piv); return piv; });
    S.scene.add(g); S.pterry = { g, wings };
    /* the baby flock and the friends along the way */
    const tinted = litMaterial(look), foam = glassMaterial(col('earth.snow'), 0.55); S.mats.add(tinted).add(foam);
    S.friends = createFriends({ instanced, dino, lit: S.lit, tinted, glass: foam, birdParts: [bodyParts(0.45), wingParts(-1, 0.45), wingParts(1, 0.45)] });
  }
  /* the finale: a rainbow over the way we go, high enough to fly under at any height */
  function buildRainbow(){
    const m = new THREE.MeshBasicMaterial({ vertexColors: true }); S.mats.add(m);
    S.rainbow = mesh((p) => { ['thing.scarlet', 'thing.orange', 'ui.gold', 'meadow.fresh', 'sea.far', 'dusk.deep'].forEach((c, i) => { p.add(shapes.torus(104 - i * 4, 2.1, 5, 40, Math.PI), col(c)); for (const s of [-1, 1]) p.add(shapes.cyl(2.1, 2.1, 40, 5), col(c), { x: s * (104 - i * 4), y: -20 }); }); }, { mat: m, cast: false });
    S.feet = [-1, 1].map((s) => mesh((p) => app(p, cloudGeo(4), { x: s * 94, y: 1, sx: 1.5, sy: 1.5, sz: 1.5 }), { mat: S.fluffy, cast: false, parent: S.rainbow }));      /* (a cloud on the ground at each end) */
    S.rainbow.frustumCulled = false;
  }

  /* ---------- the wonders, the rings and fruit, the soft clouds ---------- */
  /* the eight wonders of the game (games/ptero-flight.js WONDERS, in that order), big enough to spot from high up (the volcano wonder stays brown in Outer World: mint on the green land was too hard to spot, PR 160's check) */
  const WONDER_GEOS = [
    (p) => { const g = volcanoGeo(); p.append(g, {}); g.dispose(); },
    (p) => app(p, longneckGeo('dino.lilac'), { sx: 2.2, sy: 2.2, sz: 2.2 }),
    (p) => { p.add(shapes.torus(7, 2.2, 6, 16), tint('autumn.hay', 0.05), { y: 1.5, rx: Math.PI / 2 }); Sp(p, 6, tint('autumn.straw', 0.1), { y: 0.5, sy: 0.3 }); for (let k = 0; k < 4; k++){ const a = k / 4 * TAU; Sp(p, 2.6, k % 2 ? tint('toy.orange', 0.2) : col('earth.snow'), { x: Math.cos(a) * 2.6, y: 3.2, z: Math.sin(a) * 2.6, sy: 1.3 }, 12, 9); } },
    (p) => { const b = 'thing.cocoa'; Sp(p, 4, tint(b, 0.15), { y: 9, sx: 1.1, sy: 1.25 }); Sp(p, 3.2, tint('earth.sand', 0.1), { y: 8.5, z: 1.8, sx: 0.8, sy: 1.1 }); Sp(p, 3.6, tint(b, 0.15), { y: 16, z: 2.4, sz: 1.4 }); Sp(p, 0.5, col('shade.ink'), { x: 1.6, y: 17.4, z: 4.4 }, 6, 4); Sp(p, 0.5, col('shade.ink'), { x: -1.6, y: 17.4, z: 4.4 }, 6, 4); for (const s of [-1, 1]){ CY(p, 1.1, 1.3, 6, tint(b, 0.05, 'shade'), { x: s * 2, y: 3 }, 8); p.add(shapes.capsule(0.5, 2.2, 2, 6), tint(b, 0.15), { x: s * 3, y: 11, z: 3, rx: -1 }); } CO(p, 2.4, 11, tint(b, 0.15), { y: 6, z: -7, rx: -Math.PI / 2 - 0.4 }, 10); },
    (p) => { const heads = ['toy.pink', 'toy.yellow', 'toy.orange', 'touch.bubblegum', 'toy.orange']; for (let k = 0; k < 5; k++){ const a = k / 5 * TAU, x = Math.cos(a) * 5, z = Math.sin(a) * 5, h = 10 + (k % 3) * 4; CY(p, 0.45, 0.6, h, tint('meadow.deep', 0.05), { x, y: h / 2, z }, 6); for (let q = 0; q < 6; q++){ const b = q / 6 * TAU; Sp(p, 1.6, tint(heads[k], 0.1), { x: x + Math.cos(b) * 2, y: h + 0.3, z: z + Math.sin(b) * 2, sy: 0.45 }, 8, 6); } Sp(p, 1.2, tint('toy.yellow', 0.05), { x, y: h + 0.8, z }, 8, 6); } },
    (p) => { for (const [x, z, r, h] of [[0, 0, 9, 2.7], [-6, 3, 5, 1.9], [6.5, -3, 5.5, 2.1], [5, 4, 4, 1.4]]) Sp(p, 1, tint('spring.rock', 0.2), { x, z, sx: r, sy: h, sz: r * 0.8 }, 14, 8);      /* (a low, round, sunny rock) */
       p.add(shapes.capsule(1.6, 6, 3, 8), tint('touch.lagoon', 0.05), { y: 4.4, rz: Math.PI / 2 }); Sp(p, 1.7, tint('touch.lagoon', 0.05), { x: 5.4, y: 4.6, sx: 1.3 }); CO(p, 1.2, 7, tint('touch.lagoon', 0.05), { x: -7.2, y: 4.2, rz: Math.PI / 2 }, 8); for (const [x, z] of [[-2, 1.8], [-2, -1.8], [2, 1.8], [2, -1.8]]) p.add(shapes.capsule(0.4, 1.8, 2, 5), tint('touch.lagoon', 0, 'shade'), { x, y: 3.4, z, rx: z > 0 ? 1.1 : -1.1 }); 
      Sp(p, 1.2, tint('touch.lagoon', 0.05), { x: 7.4, y: 4.1, sx: 1.5, sy: 0.6 }); for (const s of [-1, 1]){ Sp(p, 0.55, col('earth.snow'), { x: 6, y: 6, z: s }); Sp(p, 0.3, col('shade.ink'), { x: 6.35, y: 6.15, z: s * 1.15 }); }      /* (a snout and two eyes) */
      for (let k = 0; k < 4; k++) Sp(p, 0.5, tint('touch.sunflower', 0.1), { x: -3 + k * 2, y: 5.9 }); },
    /* the palm: a thick trunk that leans and bends, a full crown of fronds that droop, and its coconuts */
    (p) => { const at = (k) => 0.16 * k * k;
      for (let k = 0; k < 8; k++) CY(p, 2.2 - k * 0.13, 2.6 - k * 0.13, 5.2, tint(k % 2 ? 'earth.bark' : 'autumn.amber', 0.1), { x: at(k), y: 2.5 + k * 4.8, rz: -0.066 * k }, 9);
      for (let k = 0; k < 9; k++){ const a = k / 9 * TAU, c = tint(k % 2 ? 'meadow.leaf' : 'meadow.fresh', 0.05); for (const [d, y, tip, l] of [[4.5, 39.6, 0.15, 5.5], [11, 36.6, 0.75, 5]]) Sp(p, 1, c, { x: 9 + Math.cos(a) * d, y: y + (k % 2), z: Math.sin(a) * d, ry: -a, rz: -tip, sx: l, sy: 1, sz: 2.8 }, 10, 6); }
      for (let k = 0; k < 4; k++) Sp(p, 1.7, tint('thing.cocoa', 0.1), { x: 9 + Math.cos(k * 1.6) * 2, y: 36.6, z: Math.sin(k * 1.6) * 2 }, 9, 7); },
    (p) => { p.add(shapes.rbox(34, 24, 16, 3, 2), tint('autumn.amber', 0.2), { y: 12, z: -9 }); Sp(p, 15, tint('meadow.fresh', 0.1), { y: 24, z: -9, sx: 1.15, sy: 0.18, sz: 0.55 }); CY(p, 14, 14, 0.8, tint('sea.sunlit', 0.05), { y: 0.6, z: 5 }, 20); for (let k = 0; k < 6; k++) Sp(p, 2.2 + (k % 3), col('earth.snow'), { x: (k - 2.5) * 2.2, y: 1.6, z: 1.5 + (k % 2) * 1.5 }, 8, 6); }
  ];
  /* the volcano wonder: one smooth mountain that flares out into the grass, with worn ridges down its sides, a rusty top and lava running down in three soft streams (it was a plain cone: "looks too fake", 2026-12-22) */
  function volcanoGeo(){
    const N = 96, M = 26, pos = [], cl = [], idx = [], c = new THREE.Color(), [grass, rock, rust, dark, lava, hot] = [C.g1.clone().lerp(C.g2, 0.3).multiplyScalar(0.8), tint('fur.brown'), tint('autumn.rust'), tint('fur.charcoal'), col('toy.orange'), col('toy.yellow')];
    const RUNS = [[0.5, 0.62], [2.4, 0.45], [4.3, 0.72]];      /* [the way it runs, how far down (0 the rim, 1 the foot)] */
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++){
      const a = i / N * TAU, s = Math.max(0, (j - 2) / (M - 2)), x = Math.cos(a), z = Math.sin(a);      /* (the first two rings go down into the crater) */
      const worn = fbm(x * 3.2 + 9, z * 3.2 + s * 1.5, 3) - 0.5, r = (j < 2 ? [3, 4.6][j] : 5.4 + 27 * Math.pow(s, 1.25)) * (1 + worn * 0.55 * Math.sin(Math.min(1, s * 1.3) * Math.PI));
      const y = j < 2 ? [27.5, 29.5][j] : 31.2 * Math.pow(1 - s, 1.75) + worn * 5 * (1 - s) - s * 0.6;
      const run = Math.max(...RUNS.map(([w, len]) => { const d = Math.abs(Math.atan2(Math.sin(a - w - Math.sin(s * 7 + w) * 0.12), Math.cos(a - w - Math.sin(s * 7 + w) * 0.12))) * r; return (1 - sstep(0.9, 1.9, d)) * (1 - sstep(len - 0.06, len, s)); }));
      c.copy(rock).lerp(dark, sstep(0.05, -0.25, worn) * 0.35).lerp(rust, (1 - sstep(0.03, 0.2, s + worn * 0.3)) * 0.7).lerp(grass, sstep(0.52, 0.8, s + worn * 0.5));
      if (j < 2) c.copy(dark); else c.lerp(_c.copy(hot).lerp(lava, sstep(0, 0.3, s)), run);
      pos.push(x * r, y, z * r); cl.push(c.r, c.g, c.b);
      if (j < M){ const q = j * N + i, n = j * N + (i + 1) % N; idx.push(q, n, q + N, n, n + N, q + N); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g.toNonIndexed();
  }
  /* each wonder's size: big enough to spot from high up, never taller than about 22, so Pterry (at least 21 over the land, and lower only to find it) never flies into one */
  const WONDER_SIZE = [0.7, 0.75, 2.2, 1.1, 1.2, 1.8, 0.55, 0.9];
  function buildThings(){
    /* a fall of water for the waterfall wonder: a sheet with streaks that run down */
    S.fallTex = canvasTex(64, 128, (x) => { x.fillStyle = alpha('earth.snow', 1); x.fillRect(0, 0, 64, 128); for (let i = 0; i < 40; i++){ x.fillStyle = alpha('sea.sunlit', 0.25 + 0.4 * hash2(i, 5)); x.fillRect(hash2(i, 1) * 64, hash2(i, 2) * 128, 2 + 4 * hash2(i, 3), 20 + 50 * hash2(i, 4)); } });
    if (S.fallTex){ S.fallTex.wrapS = S.fallTex.wrapT = THREE.RepeatWrapping; S.fallTex.repeat.set(2, 1); }
    /* the soft glow of light over a wonder: bright at the foot, gone at the top and at both sides (it always faces the camera, so it has no edges) */
    S.beamTex = canvasTex(32, 64, (x) => { for (let i = 0; i < 32; i++){ const g = x.createLinearGradient(0, 0, 0, 64), side = Math.sin((i + 0.5) / 32 * Math.PI) ** 2; g.addColorStop(0, alpha('earth.snow', 0)); g.addColorStop(1, alpha('earth.snow', side)); x.fillStyle = g; x.fillRect(i, 0, 1, 64); } });
    const fallMat = new THREE.MeshBasicMaterial({ map: S.fallTex, transparent: true, opacity: 0.95, side: THREE.DoubleSide }); S.mats.add(fallMat);
    const fallGeo = new THREE.PlaneGeometry(9, 24); S.geos.add(fallGeo);
    S.wonders = [];
    for (let i = 0; i < 3; i++){
      const g = new THREE.Group(); g.visible = false; S.scene.add(g);
      const kinds = WONDER_GEOS.map((b, k) => { const m = i ? S.wonders[0].kinds[k].clone() : mesh(b, { mat: k ? S.lit : S.rough }); g.add(m);      /* (the three share their shapes, so a round starts quicker) */ m.visible = false; return m; });
      const fall = new THREE.Mesh(fallGeo, fallMat); fall.position.set(0, 12, -0.6); fall.visible = false; g.add(fall);
      const beamM = new THREE.SpriteMaterial({ color: col('sky.sunGlow'), map: S.beamTex, transparent: true, depthWrite: false }); S.mats.add(beamM);
      const beam = new THREE.Sprite(beamM); beam.center.set(0.5, 0); beam.scale.set(34, 60, 1); g.add(beam);
      S.wonders.push({ g, kinds, fall, beam, beamM, kind: -1 });
    }
    /* rings of sparkle and pieces of fruit to fly through */
    const ringMat = new THREE.MeshStandardMaterial({ color: col('touch.sunflower'), emissive: col('sky.sunGlow'), emissiveIntensity: 0.45, roughness: 0.35 }); S.mats.add(ringMat);
    const haloMat = glassMaterial(col('sky.sun'), 0.35); S.mats.add(haloMat);
    const rg = new THREE.TorusGeometry(3.6, 0.5, 8, 28); S.geos.add(rg);
    const hg = new THREE.TorusGeometry(3.6, 1.1, 6, 28); S.geos.add(hg);
    S.rings = []; for (let i = 0; i < 12; i++){ const m = new THREE.Mesh(rg, ringMat); m.castShadow = true; const h = new THREE.Mesh(hg, haloMat); m.add(h); m.visible = false; S.scene.add(m); S.rings.push(m); }
    const FRUITS = {
      apple: (p) => { Sp(p, 2.2, tint('touch.cherry', 0.05), {}, 12, 9); CY(p, 0.15, 0.15, 1.2, tint('earth.bark', 0), { y: 2.4 }, 5); Sp(p, 0.8, tint('meadow.fresh', 0), { x: 0.8, y: 2.6, sy: 0.4 }, 6, 4); },
      pear: (p) => { Sp(p, 2.1, tint('meadow.lawn', 0), { y: -0.5 }, 12, 9); Sp(p, 1.4, tint('meadow.lawn', 0), { y: 1.4 }, 10, 7); CY(p, 0.15, 0.15, 1.2, tint('earth.bark', 0), { y: 3 }, 5); },
      cherry: (p) => { Sp(p, 1.4, tint('touch.cherry', 0), { x: -1.2, y: -0.8 }, 10, 7); Sp(p, 1.4, tint('touch.cherry', 0), { x: 1.2, y: -0.8 }, 10, 7); p.add(shapes.capsule(0.12, 2.4, 2, 4), tint('meadow.deep', 0), { x: -0.6, y: 1, rz: -0.4 }); p.add(shapes.capsule(0.12, 2.4, 2, 4), tint('meadow.deep', 0), { x: 0.6, y: 1, rz: 0.4 }); },
      strawberry: (p) => { CO(p, 2, 3.6, tint('touch.cherry', 0.05), { y: -0.6, rx: Math.PI }, 12); for (let k = 0; k < 5; k++){ const a = k / 5 * TAU; Sp(p, 0.7, tint('meadow.fresh', 0), { x: Math.cos(a) * 0.9, y: 1.3, z: Math.sin(a) * 0.9, sy: 0.4 }, 6, 4); } },
      banana: (p) => { for (let k = 0; k < 5; k++){ const a = (k - 2) * 0.32; Sp(p, 0.9 - Math.abs(k - 2) * 0.12, tint('touch.sunflower', 0.05), { x: Math.sin(a) * 3, y: -Math.cos(a) * 3 + 3, sx: 1.4 }, 8, 6); } },
      orange: (p) => { Sp(p, 2.2, tint('touch.tangerine', 0.05), {}, 12, 9); Sp(p, 0.7, tint('meadow.fresh', 0), { x: 0.6, y: 2.1, sy: 0.4 }, 6, 4); }
    };
    S.fruit = {}; for (const [k, b] of Object.entries(FRUITS)){ S.fruit[k] = []; for (let i = 0; i < 4; i++){ const m = mesh((p) => { const q = new Parts(); b(q); app(p, q, { sx: 0.7, sy: 0.7, sz: 0.7 }); }); m.visible = false; S.fruit[k].push(m); } }
    S.puffs = []; for (let i = 0; i < 4; i++){ const m = mesh((p) => app(p, cloudGeo(9 + i, 0.42))); m.visible = false; S.puffs.push(m); }
  }

  /* ---------- tiers ---------- */
  function applyTier(force){
    const c = A.gov.cfg, r = A.renderer; if (!r || !S) return;
    S.sunL.castShadow = c.shadow > 0;
    if (c.shadow > 0 && (force || S.sunL.shadow.mapSize.x !== c.shadow)){ if (S.sunL.shadow.map){ S.sunL.shadow.map.dispose(); S.sunL.shadow.map = null; } S.sunL.shadow.mapSize.set(c.shadow, c.shadow); }
    sizeTo(W, H, true);
  }
  function sizeTo(w, h, force){
    if (!A.renderer) return;
    const { pw, ph } = pictureSize(w, h, A.dpr, A.gov.cfg);       /* the TV's own pixels, up to the tier's cap (the polish kit) */
    if (A.polish) A.polish.resize(pw, ph, A.gov.cfg);
    if (!force && A.canvas.width === pw && A.canvas.height === ph) return;
    A.canvas.width = pw; A.canvas.height = ph; A.renderer.setSize(pw, ph, false); cam.aspect = pw / ph; cam.updateProjectionMatrix();
  }
  function init(w, h, dpr = 1){
    if (A.renderer || A.dead || A.disposed) return !!A.renderer;
    W = w; H = h; A.dpr = dpr; const sz = pictureSize(w, h, dpr, A.gov.cfg); A.canvas = makeCanvas(sz.pw, sz.ph);
    A.renderer = makeRenderer(A.canvas, look, false);        /* (no canvas antialiasing: the polish kit's multisampling does it) */
    if (!A.renderer){ A.dead = true; A.canvas = null; return false; }
    A.polish = createPolish(A.renderer);
    buildScene(); sizeTo(w, h, true); return true;
  }

  /* ---------- a step ---------- */
  /* view: { t, f (0..1 of the round), x, z, head, alt, bank, pitch, flap, wob, wonders: [{ x, z, kind, got, age }], treats: [{ x, z, alt, kind, got, age }], puffs: [{ x, z, alt, bumped, age }], flock (0..1) } */
  function update(view, dt){
    if (!S) return;
    const t = view.t || 0; st.t = t;
    const { X, Z } = toScene(view.x, view.z), fx = -Math.sin(view.head), fz = Math.cos(view.head);
    if (!S.modelsIn) useModels();
    keepChunks(X, Z, !st.seen); if (S.dirty) refill();
    /* Pterry: over the land at its height, rolling with the turn, nose a little up when climbing */
    const want = flyBase(X, Z);
    st.base = st.base == null || !st.seen ? want : st.base + (want - st.base) * Math.min(1, dt * 1.2);
    st.seen = true;
    const Y = st.base + view.alt * VS, wob = Math.sin(t * 16) * 0.16 * (view.wob || 0);
    st.roll += (view.bank * 0.55 - st.roll) * Math.min(1, dt * 4);
    const P = S.pterry; P.g.position.set(X, Y, Z); P.g.rotation.set(-0.1 - view.pitch * 0.12, Math.PI - view.head, -st.roll + wob, 'YXZ');
    const fl = Math.sin(view.flap) * 0.22;
    P.wings[0].rotation.z = -fl + view.pitch * 0.08; P.wings[1].rotation.z = fl - view.pitch * 0.08;
    /* the camera: behind and above, looking down the way we go */
    cam.position.set(X - fx * 13 - st.roll * 4 * fz, Y + 9, Z - fz * 13 + st.roll * 4 * fx);
    cam.up.set(0, 1, 0); cam.lookAt(X + fx * 40, Y - 10, Z + fz * 40); cam.rotateZ(-st.roll * 0.22);
    /* the flock of baby pterosaurs, now and then flying along beside us (on both sides in the finale), and the friends on the ground */
    const F = S.friends, fk = view.flock || 0; F.begin(); S.guests.forEach(q => { q.length = 0; });
    if (fk > 0.01) for (let i = 0; i < (view.rainbow ? 10 : 5); i++){
      const lr = i < 5 ? 1 : -1, j = i % 5, side = lr * (-9 - (1 - fk) * 30 + j * 2.2 - (view.rainbow ? 5 : 0)), a = i * 1.3 + t * 0.6, ahead = 12 + (j % 3) * 2.4;
      F.flyer(X + fx * ahead - fz * side, Y + 1.6 + (j % 2) * 1.1 + Math.sin(a * 1.4) * 0.5, Z + fz * ahead + fx * side, 1, fx, fz, Math.sin(t * 7 + i) * 0.35, 0.2 * Math.sin(a), -0.1);
    }
    F.draw(view.friends || [], { t, Y, fx, fz }); F.end(); S.gaps = F.near(view.friends || []);
    const rb = view.rainbow, up = rb ? sstep(0, 3, rb.age) : 0; S.rainbow.visible = !!rb || t < 1;      /* (drawn once under the land at the start, so its first real picture has no hitch) */
    if (rb){
      const p = toScene(rb.x, rb.z), y = landH(p.X, p.Z), foot = (s) => landH(p.X + s * 94 * Math.cos(rb.h), p.Z + s * 94 * Math.sin(rb.h));
      S.rainbow.position.set(p.X, y - 110 * (1 - up), p.Z); S.rainbow.rotation.y = -rb.h; S.feet.forEach((c, i) => { c.position.y = Math.max(WATER, foot(i * 2 - 1)) - y; });
    } else S.rainbow.position.set(X, -400, Z);
    /* the light follows us; toward the end the evening comes, warmer */
    const f = clamp(view.f || 0, 0, 1);
    S.sunL.position.copy(SUN_DIR).multiplyScalar(300).add(_p.set(X + fx * 30, 0, Z + fz * 30)); S.sunL.target.position.set(X + fx * 30, 0, Z + fz * 30);
    S.sunL.intensity = lerp(BRIGHT.sun, BRIGHT.sun * 0.83, f); S.sunL.color.copy(col('sky.sunGlow')).lerp(col('earth.peach'), f * 0.6);
    S.scene.fog.color.copy(S.FOG0).lerp(col('dusk.rose'), f * 0.3);
    S.sky.position.set(X, 0, Z); S.range.position.set(X, 0, Z);
    if (S.planet) S.planet.position.set(fx * 0.9 - fz * 0.38, 0.055, fz * 0.9 + fx * 0.38).normalize().multiplyScalar(2200).add(_p.set(X, 0, Z));
    if (S.sun) S.sun.position.copy(SUN_DIR).multiplyScalar(2200).add(_p.set(X, 0, Z));
    S.water.position.set(Math.round(X / CHUNK) * CHUNK, WATER, Math.round(Z / CHUNK) * CHUNK);
    /* smoke from the nearest volcano (and a wonder volcano when there is one) */
    const vs = [];
    const nv = nearVolcano(X + fx * 200, Z + fz * 200); if (nv && nv.r < 900) vs.push({ x: nv.x, z: nv.z, top: landH(nv.x + 13, nv.z) + 1 });
    updateWonders(view, t, vs);
    let si = 0, gi = 0;
    for (const v of vs.slice(0, 2)){
      setI(S.glow, gi++, v.x, v.small ? v.top - 0.3 * v.k : v.top - 6, v.z, v.small ? 4.6 * v.k : 10, 0);
      for (let i = 0; i < 18; i++){ const k = (i / 18 + t * 0.035) % 1, r = (3 + 8 * k) * (0.7 + 0.6 * hash2(i, 3)) * (v.small ? 0.6 * v.k : 1), x = v.x - (v.small ? 18 : 30) * k * k + (hash2(i, 1) - 0.5) * (v.small ? 8 : 16) * k, y = v.top - 4 * (v.small ? v.k : 1) + 46 * k * (v.small ? 0.55 * v.k : 1) + (hash2(i, 2) - 0.5) * 10 * k, z = v.z + 14 * k; setI(S.smoke, si++, x, y, z, r * Math.min(1, 0.4 + k * 6) * Math.min(1, (1 - k) * 3) * clear(x, y, z, 14, 50), 0); }
    }
    S.smoke.count = si; S.smoke.instanceMatrix.needsUpdate = true; S.glow.count = gi; S.glow.instanceMatrix.needsUpdate = true;
    updateAir(view, t, view.head);
    if (S.fallTex) S.fallTex.offset.y = t * 1.2;
  }
  function updateWonders(view, t, vs){
    const list = (view.wonders || []).slice(0, S.wonders.length);
    S.wonders.forEach((w, i) => {
      const o = list[i]; w.g.visible = !!o; if (!o) return;
      if (w.kind !== o.kind){ w.kinds.forEach((m, k) => { m.visible = k === o.kind; }); w.fall.visible = o.kind === 7; w.kind = o.kind; }
      const { X, Z } = toScene(o.x, o.z), y = Math.max(landH(X, Z), WATER);
      w.g.position.set(X, y - 0.4, Z); w.g.rotation.y = (o.x * 7.3) % TAU;
      const age = o.age || 0, rise = o.got ? 1 : sstep(0, 2.2, age);      /* a new wonder grows gently up out of the land far ahead, never pops */
      const pop = o.got ? 1 + 0.25 * Math.sin(Math.min(1, age / 0.5) * Math.PI) : (0.35 + 0.65 * rise) * (1 + 0.04 * Math.sin(t * 3));
      w.g.scale.setScalar(Math.max(0.01, pop)); w.g.position.y -= (1 - rise) * 24; w.kinds[o.kind].scale.setScalar(WONDER_SIZE[o.kind]); w.fall.scale.setScalar(WONDER_SIZE[7]); w.fall.position.set(0, 12 * WONDER_SIZE[7], -0.6 * WONDER_SIZE[7]);
      /* Flown over low, a tall wonder (the long-neck's head, the volcano's crater) came up through Pterry and the camera, filling the screen
         (the pre-beta playtest, 2026-12-13): close by, it sinks just enough that its top stays under Pterry */
      const tops = w.tops || (w.tops = w.kinds.map(m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.y; }));
      const top = w.g.position.y + tops[o.kind] * WONDER_SIZE[o.kind] * w.g.scale.y, pg = S.pterry.g.position;
      w.g.position.y -= Math.max(0, top - (pg.y - 2)) * sstep(12, 7, Math.hypot(X - pg.x, Z - pg.z));
      const near = Math.hypot(X - cam.position.x, Z - cam.position.z), k = (o.got ? Math.max(0, 1 - age / 1.0) : rise) * sstep(30, 90, near);
      w.beam.visible = k > 0.02; w.beamM.opacity = 0.45 * k * (0.8 + 0.2 * Math.sin(t * 3));
      /* the volcano wonder's smoke and lava sit in its own crater, at its size as it is now (the rim's top is 31 up in the model; they were at a
         fixed 30 up, which floated them 8 above the smaller, scaled wonder as a disc in the sky) */
      if (o.kind === 0){ const k = WONDER_SIZE[0] * Math.max(0.01, pop); vs.unshift({ x: X, z: Z, top: w.g.position.y + 31 * k, small: true, k }); }
    });
  }
  /* 1 away from the camera, 0 right at it: a thing we pass closely shrinks away, never fills the screen */
  const clear = (x, y, z, from, to) => sstep(from, to, Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z));
  function updateAir(view, t, head){
    const used = { ring: 0, puff: 0 }, fu = {}; for (const k of Object.keys(S.fruit)) fu[k] = 0;
    for (const q of view.treats || []){
      const { X, Z } = toScene(q.x, q.z), Y = flyBase(X, Z) + q.alt * VS, k = q.got ? Math.max(0, 1 - (q.age || 0) / 0.5) : 1;
      if (k <= 0) continue;
      let m = null;
      if (q.kind === 'ring'){ m = S.rings[used.ring++]; if (!m) continue; m.rotation.set(0, Math.PI - head, 0); m.scale.setScalar(q.got ? 1 + (1 - k) * 0.3 : 1 + 0.05 * Math.sin(t * 4 + q.x)); }
      else { const pool = S.fruit[q.kind]; m = pool && pool[fu[q.kind]++]; if (!m) continue; m.rotation.set(0, t * 1.5 + q.x, 0); m.scale.setScalar(q.got ? 1 + (1 - k) * 0.3 : 1); }
      m.visible = true; m.position.set(X, Y + (q.kind === 'ring' ? 0 : Math.sin(t * 3 + q.x) * 0.6), Z);
      m.scale.multiplyScalar((k > 0.5 ? 1 : k * 2) * clear(X, Y, Z, 5, 15));
    }
    for (let i = used.ring; i < S.rings.length; i++) S.rings[i].visible = false;
    for (const [k, pool] of Object.entries(S.fruit)) for (let i = fu[k]; i < pool.length; i++) pool[i].visible = false;
    for (const q of view.puffs || []){
      const m = S.puffs[used.puff++]; if (!m) break;
      const { X, Z } = toScene(q.x, q.z), k = q.bumped ? Math.max(0, 1 - (q.age || 0) / 0.6) : 1;
      m.visible = k > 0.02; m.position.set(X, flyBase(X, Z) + q.alt * VS - 2, Z); m.rotation.y = q.x; m.scale.setScalar(q.bumped ? 1 + (1 - k) * 0.5 : 1);
    }
    for (let i = used.puff; i < S.puffs.length; i++) S.puffs[i].visible = false;
  }

  /* ---------- a frame ---------- */
  function render(c, w, h){
    if (A.disposed) return false;
    if (!A.renderer && !init(w, h, dprOf(c))) return false;
    if (!S || !st.seen) return false;
    const now = (typeof performance !== 'undefined' ? performance.now() : 0);
    if (A.lastNow){ const f = now - A.lastNow; A.stats.frameMs += (Math.min(f, 200) - A.stats.frameMs) * 0.1; if (A.gov.frame(f)) applyTier(); }
    A.lastNow = now;
    cull();
    const r = A.renderer; A.polish.render(S.scene, cam);
    show3D(c, A.canvas, w, h);
    const info = r.info.render; A.stats.calls = info.calls; A.stats.triangles = info.triangles; A.stats.ms += (((typeof performance !== 'undefined' ? performance.now() : 0) - now) - A.stats.ms) * 0.2;
    return true;
  }
  function dispose(){
    if (A.disposed) return; A.disposed = true;
    if (S){ disposeTree(S.scene); for (const g of S.geos) g.dispose(); for (const m of S.mats) m.dispose(); for (const t of S.texs) t.dispose(); if (S.sunL.shadow.map) S.sunL.shadow.map.dispose(); }
    S = null; if (A.polish){ A.polish.dispose(); A.polish = null; }
    if (A.renderer){ const r = A.renderer; A.renderer = null; try { r.dispose(); r.forceContextLoss(); } catch { /* gone */ } }
  }
  function trisIn(){
    let s = 0, ins = 0;
    if (S) S.scene.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (o.isInstancedMesh) ins += n * o.count; else s += n; });
    return { static: Math.round(s), instanced: Math.round(ins) };
  }
  Object.assign(A, { init, update, render, dispose, applyTier, trisIn, info: () => ({ ...A.stats, tier: A.gov.tier, gl: !!A.renderer, dead: A.dead, chunks: S ? S.chunks.size : 0, trees: S ? S.trees.map(m => m.count) : [] }) });
  Object.defineProperty(A, 'ready', { get: () => !!S });
  return A;
}
