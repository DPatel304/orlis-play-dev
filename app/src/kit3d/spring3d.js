/* Spring in 3D (the owner, 2026-12-11: "can we do 3d spring ... My idea is to make 2d/3d feel like the same family"): the 2D Spring theme's meadow (toolbox/themes.js THEMES.spring) as a real
   3D place, so a 3D game and a 2D one on Spring look like one family. The same palette names as the 2D strips (the sky's high blue fading to the pale horizon, hills from meadow.far in the
   haze to meadow.grass up close, trees in meadow.deep / leaf / fresh on a bark trunk, cloud white), the same light from the upper left, the same layering: far hazy hills, a middle ridge
   with its trees, the near meadow.

   The things far away are flat in 2D and stay flat here: the painted clouds and sun are the very pictures the 2D games use, laid on cards that always face the camera, when the game hands
   them in (`pics`, below). The kit never loads a picture itself (no texture files, test/kit3d.test.mjs): a game passes images it already has (art-slots' pic()), and without them the
   clouds and sun are built in code. Everything near (hills, trees, bushes, rocks) is real 3D built in code.

     const sp = createSpring3D({ W, H, pics: { cloud: [pic('cloud-puffy'), ...], sun: pic('sun') } });
     sp.add(thing); sp.render(t); ctx.drawImage(sp.canvas, 0, 0, W, H); ... sp.dispose();
   With no WebGL (Node) the scene is still built and `renderer` is null: render() does nothing and returns false. */
import * as THREE from 'three';
import { LOOK } from './look.js';
import { litMaterial, makeCanvas, makeRenderer, glassMaterial, blobTexture, Governor } from './gl.js';
import { createPolish, POLISH_TIERS, pictureSize, skyFog } from './polish.js';
import { col, shapes, Parts, disposeTree } from './geo.js';
import { pictureHouse } from './picture-house.js';
import { SUNNY, sunnyPlace } from './sunny.js';

const TAU = Math.PI * 2;
const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* Spring as data: the colours (palette names) and where things stand. Units are metres-ish: the camera stands 3 up, looking at the stage 14 ahead. */
export const SPRING3D = {
  sky: { top: 'sky.high', horizon: 'sky.horizon' },
  fog: { color: 'sky.horizon', near: 45, far: 190 },
  ground: { low: 'meadow.grass', high: 'meadow.lawn' },
  far: { z: -120, n: 9, col: ['sky.low', 'meadow.far'], h: [14, 26], w: [40, 70] },        /* far hazy hills (2D: layer-far) */
  mid: { z: -55, n: 8, col: ['meadow.grass', 'meadow.leaf'], h: [7, 12], w: [26, 40] },          /* the middle ridge (2D: layer-mid), its trees on top */
  near: { z: -22, n: 6, col: ['meadow.lawn', 'meadow.grass'], h: [2.5, 4.5], w: [18, 28] },     /* the near rise (2D: layer-near) */
  tree: { trunk: 'earth.bark', leaves: ['meadow.deep', 'meadow.leaf', 'meadow.grass'] },
  trees: 16, bushes: 14, rocks: 6, flowers: 70,
  mute: 0.35,                                                                                   /* the background trees are muted toward the horizon, as the 2D theme's are */
  meadowFlowers: ['toy.red', 'toy.orange', 'shade.card', 'thing.teal', 'sky.sunGlow'],
  flower: ['toy.pink', 'shade.card', 'sky.sunGlow'],
  rock: 'shade.light',
  cloud: { white: 'shade.card', under: 'sky.mist' },
  sun: { col: 'sky.sunGlow', at: [-60, 48, -150], r: 9 },
  clouds: [[-48, 34, -140, 26], [8, 42, -160, 20], [52, 30, -135, 14], [-12, 26, -120, 10]],     /* x, y, z, width */
  house: { at: [-11, -12], turn: -0.35, size: 0.85 },                                               /* the painted-picture house (picture-house.js), when the game hands in its pictures */
  /* the sunny painted look's dressing on the Blender meadow (sunny.js, the owner's pick 2026-12-15): grass tufts, flower clumps, soft light and shade patches; never on the lane */
  dress: {
    tufts: [{ n: 1400, area: [-24, 24, -10, 9], colours: ['meadow.fresh', 'meadow.grass', 'meadow.lawn'], size: [0.7, 1.4], blades: 4, h: 0.2, w: 0.028, lean: 0.5 }],
    flowers: { n: 140, area: [-22, 22, -9, 8], colours: ['shade.card', 'toy.yellow', 'toy.pink', 'touch.skyBlue', 'toy.orange'], size: [0.6, 0.9] },
    patches: { n: 70, area: [-26, 26, -12, 10], colours: ['meadow.deep', 'meadow.haze'], size: [1.5, 4.5], squash: [0.4, 0.8], opacity: 0.18 }
  },
  shadowTint: ['meadow.deep', 0.45]                                                                  /* the sun's shadows on the meadow: its deep green, this much of it */
};

/* a hill: a squashed half sphere */
function hill(p, x, z, w, h, c){ p.add(shapes.sphere(1, 24, 10), c, { x, y: -h * 0.12, z, sx: w / 2, sy: h, sz: w / 3 }); }
/* a round tree: a trunk and three or four leaf balls, darker below, lighter on the top left (as the 2D tree-green) */
function tree(p, x, y, z, s, r, mute = 0){
  const T = SPRING3D.tree, hz = col(SPRING3D.sky.horizon), m = (n) => col(n).clone().lerp(hz, mute);
  const L = T.leaves.map(m), trunk = m(T.trunk);
  p.add(shapes.cyl(0.18 * s, 0.26 * s, 1.6 * s, 7), trunk, { x, y: y + 0.8 * s, z });
  const ws = mute ? 10 : 14, hs = mute ? 7 : 10;   /* (the far trees are small on screen: fewer segments) */
  p.add(shapes.sphere(1.25 * s, ws, hs), L[0], { x, y: y + 2.4 * s, z });
  p.add(shapes.sphere(0.95 * s, ws, hs), L[1], { x: x - 0.55 * s, y: y + 2.9 * s, z: z + 0.25 * s });
  p.add(shapes.sphere(0.85 * s, ws, hs), L[1], { x: x + 0.6 * s, y: y + 2.7 * s, z: z + 0.1 * s });
  p.add(shapes.sphere(0.7 * s, ws, hs), L[2], { x: x - 0.25 * s + (r - 0.5) * 0.3 * s, y: y + 3.45 * s, z: z + 0.35 * s });
}
function bush(p, x, y, z, s, flowers, r){
  const L = SPRING3D.tree.leaves;
  p.add(shapes.sphere(0.8 * s, 14, 10), L[0], { x, y: y + 0.35 * s, z, sy: 0.8 });
  p.add(shapes.sphere(0.6 * s, 14, 10), L[1], { x: x - 0.55 * s, y: y + 0.3 * s, z: z + 0.2 * s, sy: 0.85 });
  p.add(shapes.sphere(0.55 * s, 14, 10), L[2], { x: x + 0.5 * s, y: y + 0.45 * s, z: z + 0.25 * s, sy: 0.9 });
  if (flowers) for (let k = 0; k < 7; k++){ const a = k * 2.4 + r * 6; p.add(shapes.sphere(0.12 * s, 8, 6), SPRING3D.flower[k % 3], { x: x + Math.cos(a) * 0.6 * s, y: y + 0.55 * s + Math.sin(a * 1.7) * 0.2 * s, z: z + 0.45 * s + Math.sin(a) * 0.2 * s }); }
}
function rock(p, x, y, z, s){ p.add(shapes.sphere(0.6 * s, 14, 10), SPRING3D.rock, { x, y: y + 0.15 * s, z, sy: 0.55, ry: x }); }
/* a code cloud (no picture): white puffs on a flat bottom, a little blue-grey underneath */
function cloud(p, x, y, z, w){
  const C = SPRING3D.cloud, s = w / 6;
  for (const [dx, dy, r] of [[-2, 0, 1.4], [-0.6, 0.7, 1.9], [1.1, 0.4, 1.6], [2.4, -0.1, 1.1]]) p.add(shapes.sphere(r * s, 14, 10), C.white, { x: x + dx * s, y: y + dy * s, z, sz: 0.5 });
  p.add(shapes.sphere(2.6 * s, 14, 8), C.under, { x, y: y - 0.6 * s, z: z - 0.2, sy: 0.25, sz: 0.4 });
}

/* the meadow's height at (x, z): gentle swells, flat around the stage */
export function meadowH(x, z){
  const d = Math.hypot(x / 18, (z + 2) / 9), k = Math.min(1, Math.max(0, d - 0.6));
  return k * (0.6 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.13) + 0.4 * Math.sin(x * 0.05 - z * 0.07));
}

/* shadows: real shadow maps (off by default: everything stands on a soft round shadow instead, which looks the same from the sofa and costs nothing; on, the scenery's and the stage's
   things are drawn a second time each frame for the sun). dpr: the page's pixel ratio (the picture is the TV's own pixels, up to the quality tier's cap). */
/* world: the Spring meadow made in Blender (tools/blender/spring-meadow.py; the owner, 2026-12-13, Pop Party 3D "using blender"), handed in by the game
   as geometries (kit model(): { meadow, clouds: [a, b] }) with the light baked into their colours. Given, it replaces the code's ground, hills, trees,
   flowers and clouds, drawn unlit (the painted look; the kit itself still loads no model file). */
export function createSpring3D({ W = 1280, H = 720, look = LOOK, pics = {}, seed = 7, fov = 40, antialias = true, shadows = false, dpr = 1, world = null, sky: ownSky = true, sunny = true } = {}){
  const S = SPRING3D, r = rng(seed), scene = new THREE.Scene(), l = look.light;
  /* the sky: a dome from the high blue down to the pale horizon (fog off: it IS the far colour) */
  const dome = new THREE.SphereGeometry(400, 32, 16), n = dome.attributes.position.count, dc = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color();
  const top = col(S.sky.top), hor = col(S.sky.horizon);
  for (let i = 0; i < n; i++){ v.fromBufferAttribute(dome.attributes.position, i).normalize(); c.copy(hor).lerp(top, Math.min(1, Math.max(0, v.y) * 2.4)); dc.set([c.r, c.g, c.b], i * 3); }
  dome.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(dome, skyMat); sky.renderOrder = -10; if (ownSky) scene.add(sky);   /* sky: false, the game paints its own sky (scene.background): no dome, clouds or sun */
  skyFog(scene, col(S.fog.color), S.fog.near, S.fog.far);

  /* light: the kit's soft light, the sun from the upper left as in the 2D art */
  const hemi = new THREE.HemisphereLight(col(l.hemiSky), col('meadow.grass'), l.hemi);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(col(l.sun), l.sunI);
  sun.position.set(-18, 26, 14); sun.target.position.set(0, 0, -6); scene.add(sun, sun.target);
  sun.castShadow = shadows; const sh = sun.shadow;
  sh.camera.left = -30; sh.camera.right = 30; sh.camera.top = 24; sh.camera.bottom = -24; sh.camera.near = 1; sh.camera.far = 90; sh.camera.updateProjectionMatrix();
  sh.bias = look.shadow.bias; sh.normalBias = look.shadow.normalBias; sh.radius = look.shadow.radius; sh.mapSize.set(1024, 1024); if (look.shadow.type === 'vsm') sh.blurSamples = 10;

  const mat = litMaterial(look);
  /* the near meadow: one wide sheet with gentle swells, a little lighter on the tops */
  const gg = new THREE.PlaneGeometry(220, 120, 66, 36); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, -40);
  const gp = gg.attributes.position, gc = new Float32Array(gp.count * 3), lo = col(S.ground.low), hi = col(S.ground.high);
  for (let i = 0; i < gp.count; i++){ const x = gp.getX(i), z = gp.getZ(i), h = meadowH(x, z); gp.setY(i, h); c.copy(lo).lerp(hi, Math.min(1, Math.max(0, 0.5 + h))); gc.set([c.r, c.g, c.b], i * 3); }
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 3)); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, mat); ground.receiveShadow = true; scene.add(ground);

  /* the hills, far to near, all one geometry */
  const hp = new Parts();
  for (const band of [S.far, S.mid, S.near]){
    for (let k = 0; k < band.n; k++){
      const x = -110 + (k + 0.2 + r() * 0.6) * 220 / band.n, w = band.w[0] + r() * (band.w[1] - band.w[0]), h = band.h[0] + r() * (band.h[1] - band.h[0]);
      hill(hp, x, band.z + (r() - 0.5) * 8, w, h, band.col[k % 2]);
    }
  }
  const hills = new THREE.Mesh(hp.build(), mat); hills.receiveShadow = true; scene.add(hills);

  /* the trees on the middle ridge and a few nearer; bushes and rocks in the near meadow (one geometry, casting shadows) */
  const tp = new Parts(), feet = [];   /* feet: [x, z, r] a soft round shadow under each tree, bush and rock (one instanced draw) */
  for (let k = 0; k < S.trees; k++){
    const near = k % 5 === 0, x = -80 + (k + r()) * 160 / S.trees, z = near ? -18 - r() * 8 : S.mid.z + 2 + r() * 4;
    const ts = near ? 0.9 + r() * 0.3 : 1.1 + r() * 0.4;
    tree(tp, x, near ? meadowH(x, z) : 3 + r() * 2, z, ts, r(), S.mute);
    if (near) feet.push([x + 0.4, z + 0.3, 1.5 * ts]);
  }
  for (let k = 0; k < S.bushes; k++){ const side = k % 2 ? 1 : -1, x = side * (9 + r() * 22), z = -4 - r() * 12; const bs = 0.9 + r() * 0.6; bush(tp, x, meadowH(x, z), z, bs, k % 3 === 0, r()); feet.push([x + 0.2, z + 0.2, 1.1 * bs]); }
  for (let k = 0; k < S.rocks; k++){ const side = k % 2 ? 1 : -1, x = side * (7 + r() * 18), z = -2 - r() * 10; const rs = 0.8 + r() * 0.7; rock(tp, x, meadowH(x, z), z, rs); feet.push([x + 0.15, z + 0.15, 0.7 * rs]); }
  /* little flowers along the front of the meadow (2D: the flowers in the grass) */
  for (let k = 0; k < S.flowers; k++){
    const x = -16 + r() * 32, z = 4 + r() * 7, y = meadowH(x, z), fc = S.meadowFlowers[k % S.meadowFlowers.length];
    tp.add(shapes.cyl(0.02, 0.02, 0.3, 4), 'meadow.leaf', { x, y: y + 0.15, z });
    for (let m = 0; m < 5; m++){ const a = m * TAU / 5; tp.add(shapes.sphere(0.07, 6, 4), fc, { x: x + Math.cos(a) * 0.08, y: y + 0.32, z: z + Math.sin(a) * 0.08 }); }
    tp.add(shapes.sphere(0.05, 6, 4), 'sky.sunGlow', { x, y: y + 0.34, z: z + 0.02 });
  }
  const things = new THREE.Mesh(tp.build(), mat); things.castShadow = shadows; things.receiveShadow = shadows; scene.add(things);
  let meadowMesh = null;
  const W3 = world && world.meadow ? world : null, flat = W3 ? new THREE.MeshBasicMaterial({ vertexColors: true }) : null;
  if (W3){
    ground.visible = hills.visible = things.visible = false; feet.length = 0;
    meadowMesh = new THREE.Mesh(W3.meadow.clone(), flat); scene.add(meadowMesh);
  }
  /* the sunny painted look (sunny.js): on the Blender meadow only (the code meadow is the fallback, kept as it was) */
  let sunnyL = null;
  if (W3 && sunny) sunnyL = sunnyPlace({ scene, renderer: null, sun, ground: meadowMesh, dome: ownSky ? sky : null, tint: col(S.shadowTint[0]).multiplyScalar(S.shadowTint[1]), plan: S.dress });

  /* the clouds and the sun: the 2D games' painted pictures on camera-facing cards when the game hands them in, else built in code */
  const cards = [], texs = [];
  const card = (img, x, y, z, w) => {
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; texs.push(t);
    const m = new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false }); const s = new THREE.Sprite(m);
    s.scale.set(w, w * img.height / img.width, 1); s.position.set(x, y, z); s.renderOrder = -5; scene.add(s); cards.push(s); return s;
  };
  const cloudPics = (pics.cloud || []).filter(Boolean), cp = new Parts();
  const cg = W3 ? (W3.clouds || []).filter(Boolean) : [];
  if (ownSky) S.clouds.forEach(([x, y, z, w], i) => {
    if (cg.length){ const g = cg[i % cg.length]; g.computeBoundingBox(); const k = w / (g.boundingBox.max.x - g.boundingBox.min.x), m = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.scale.setScalar(k); m.position.set(x, y, z); m.lookAt(0, y, 14); m.renderOrder = -5; scene.add(m); return; }
    const im = cloudPics[i % Math.max(1, cloudPics.length)]; if (im) card(im, x, y, z, w); else cloud(cp, x, y, z, w);
  });
  let codeClouds = null;
  if (cp.list.length){ codeClouds = new THREE.Mesh(cp.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); scene.add(codeClouds); }
  const [sx, sy, sz] = S.sun.at;
  if (!ownSky){ /* the game's own sky */ }
  else if (pics.sun) card(pics.sun, sx, sy, sz, S.sun.r * 2.4);
  else { const d = new THREE.Mesh(new THREE.CircleGeometry(S.sun.r, 32), new THREE.MeshBasicMaterial({ color: col(S.sun.col), fog: false })); d.position.set(sx, sy, sz); d.lookAt(0, 3, 14); scene.add(d); }

  /* a house of painted pictures on a box (picture-house.js) in the meadow, when the game hands in its pictures (pics.house: { front, side, back, roof, gable }) */
  if (pics.house && pics.house.front){
    const [hx, hz] = S.house.at, house = pictureHouse(pics.house);
    house.position.set(hx, meadowH(hx, hz) - 0.05, hz); house.rotation.y = S.house.turn; house.scale.setScalar(S.house.size); scene.add(house);
    feet.push([hx + 0.3, hz + 0.3, 3.2]);
  }
  /* soft round shadows under the stage's things (a game's balloons, players) */
  const blobMap = blobTexture(true), blobMat = glassMaterial(col('shade.shadow'), look.blob.alpha, { map: blobMap, offset: true });
  const blobGeo = new THREE.CircleGeometry(1, 20); blobGeo.rotateX(-Math.PI / 2);
  const _m = new THREE.Matrix4();
  /* shadows off: soft round shadows under the scenery, one draw */
  if (!shadows && feet.length){
    const fb = new THREE.InstancedMesh(blobGeo, blobMat, feet.length); fb.renderOrder = 1;
    feet.forEach(([x, z, rr], i) => fb.setMatrixAt(i, _m.makeScale(rr, 1, rr * 0.8).setPosition(x, meadowH(x, z) + 0.03, z)));
    fb.instanceMatrix.needsUpdate = true; scene.add(fb);
  }

  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 900);
  camera.position.set(0, 2.2, 14); camera.lookAt(0, 3.4, 0);
  /* the quality governor (gl.js): when frames run slow it steps down by itself (smaller shadows, no glow, plain drawing, fewer pixels) and never back up in a round */
  const gov = new Governor({ tiers: POLISH_TIERS }); let pix = pictureSize(W, H, dpr, gov.cfg);
  const canvas = makeCanvas(pix.pw, pix.ph), renderer = makeRenderer(canvas, look, antialias);
  let polish = null, lastNow = 0;
  const applyTier = () => {
    if (!renderer) return; const t = gov.cfg; pix = pictureSize(me.W, me.H, me.dpr, t);
    renderer.setSize(pix.pw, pix.ph, false); polish.resize(pix.pw, pix.ph, t);
    if (sunnyL){ sunnyL.tier(t); return; }
    renderer.shadowMap.enabled = shadows && t.shadow > 0; sun.castShadow = renderer.shadowMap.enabled; if (sun.castShadow){ sh.mapSize.set(t.shadow, t.shadow); if (sh.map){ sh.map.dispose(); sh.map = null; } }
  };
  if (renderer){
    renderer.shadowMap.enabled = shadows;
    renderer.setSize(pix.pw, pix.ph, false);
    polish = createPolish(renderer, sunnyL ? { look: SUNNY.polish } : undefined); polish.resize(pix.pw, pix.ph, gov.cfg);
    polish.environment(scene, { top, horizon: hor, ground: col('meadow.grass'), sun: col(l.sun), sunDir: sun.position.clone().normalize(), hemi });
    if (sunnyL){ sunnyL.use(renderer); sunnyL.tier(gov.cfg); }
  }

  const me = {
    scene, camera, canvas, renderer, W, H, dpr, dead: false, meadow: meadowMesh, ground: meadowH, gov, blobGeo, blobMat, sunny: sunnyL,
    stats: { calls: 0, triangles: 0, frameMs: 16 },
    add(o){ scene.add(o); if (sunnyL) sunnyL.add(o); return o; },
    blob(x, z, rr){ const b = new THREE.Mesh(blobGeo, blobMat); b.position.set(x, meadowH(x, z) + 0.02, z); b.scale.set(rr, 1, rr); b.renderOrder = 1; scene.add(b); if (sunnyL) sunnyL.blob(b); return b; },
    /* the game's canvas changed size */
    resize(w, h, d = me.dpr){
      if (w === me.W && h === me.H && d === me.dpr) return me;
      me.W = w; me.H = h; me.dpr = d; camera.aspect = w / h; camera.updateProjectionMatrix();
      applyTier();
      return me;
    },
    /* the point on the upright plane z (the stage's) under the picture's point (u, v), both 0..1 from the top left; and how many scene units one picture height is there */
    onStage(u, v, z = 0, out = new THREE.Vector3()){
      out.set(u * 2 - 1, 1 - v * 2, 0.5).unproject(camera).sub(camera.position).normalize();
      const k = (z - camera.position.z) / out.z; return out.multiplyScalar(k).add(camera.position);
    },
    unitsPerH(z = 0){ return 2 * Math.abs(camera.position.z - z) * Math.tan(camera.fov * Math.PI / 360); },
    look(pos, at){ camera.position.set(...pos); camera.lookAt(...at); camera.updateMatrixWorld(true); return me; },
    /* t (s): the clouds drift a little, as the 2D ones do */
    render(t = 0){
      if (!renderer) return false;
      cards.forEach((s, i) => { if (i < S.clouds.length) s.position.x = S.clouds[i][0] + Math.sin(t * 0.04 + i * 2) * 4; });
      if (sunnyL) sunnyL.follow(camera.position.x);
      polish.render(scene, camera);
      const now = typeof performance !== 'undefined' ? performance.now() : 0;
      if (lastNow){ const f = now - lastNow; me.stats.frameMs += (Math.min(f, 200) - me.stats.frameMs) * 0.1; if (gov.frame(f)) applyTier(); }
      lastNow = now; me.stats.calls = renderer.info.render.calls; me.stats.triangles = renderer.info.render.triangles;
      return true;
    },
    dispose(){
      if (me.dead) return; me.dead = true;
      disposeTree(scene); for (const t of texs) t.dispose(); blobGeo.dispose(); blobMat.dispose(); if (blobMap) blobMap.dispose();
      if (sun.shadow.map) sun.shadow.map.dispose();
      if (polish) polish.dispose();
      if (sunnyL) sunnyL.dispose();
      scene.clear();
      if (renderer){ try { renderer.dispose(); renderer.forceContextLoss(); } catch { /* gone */ } }
      if (canvas){ try { canvas.width = 1; canvas.height = 1; } catch { /* a fake */ } }
      me.renderer = null; me.canvas = null;
    }
  };
  return me;
}
