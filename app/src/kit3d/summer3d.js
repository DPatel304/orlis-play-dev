/* Summer in 3D (decision 0155: "a Summer 3D place first (a beach, sea and sand in Blender, baked light)"): the 2D Summer theme's beach (toolbox/themes.js THEMES.summer:
   the beach sky, a calm sea from the horizon, the sand in front) as a real 3D place, so a 3D game on Summer looks like the 2D ones. It has createSpring3D's shape
   (add, blob, look, render, resize, canvas, stats, gov, dispose), so the 3D sandbox and any 3D game can take either place.

   The beach itself is made in Blender (tools/blender/summer-beach.py, model slot 'summer-beach'), with the light baked in, and handed in by the game as a geometry
   (world: { meadow: model('summer-beach'), clouds: [model('spring-cloud-a'), ...] }), drawn unlit: the painted look. The kit loads no model itself; without one
   (no models, Node, ?models=code) it builds a plain code beach: flat sand, a foam line and the sea to the horizon. The painted sun and clouds are cards, as in Spring.

     const place = createSummer3D({ W, H, dpr, pics: { cloud: [...], sun }, world });
     place.add(thing); place.render(t); show3D(ctx, place.canvas, W, H); ... place.dispose();
   still: true, for a game whose camera never moves: the beach itself is drawn once, as one flat picture laid behind what the game adds (drawn again when the size changes).
   Units: about a child's (Cubo's) height. The play area is flat sand (y = 0) for x within 26 and z from -3 to 15; the sea starts at about z = -7. */
import * as THREE from 'three';
import { LOOK } from './look.js';
import { litMaterial, makeCanvas, makeRenderer, glassMaterial, blobTexture, Governor } from './gl.js';
import { createPolish, POLISH_TIERS, pictureSize, skyFog } from './polish.js';
import { col, disposeTree } from './geo.js';
import { flatPicture } from './flat.js';
import { SUNNY, sunnyPlace, painted } from './sunny.js';

/* Summer as data: the colours (palette names, the 2D Summer theme's) and where things stand */
export const SUMMER3D = {
  sky: { top: 'summer.sky', horizon: 'summer.skyLow' },     /* a step bluer than the 2D beach.sky, so after the polish's exposure it is the 2D sky (look sheet, 2026-12-13: it came out grey) */
  fog: { color: 'beach.skyLow', near: 70, far: 320 },
  sand: 'summer.sand', wet: 'summer.sandWet', foam: 'summer.foam', sea: { near: 'summer.seaNear', far: 'summer.seaFar' },
  seaY: -0.14,
  sun: { at: [-70, 40, -170], r: 10 },
  clouds: [[-52, 30, -160, 26], [12, 40, -180, 20], [56, 27, -150, 14], [-14, 22, -140, 10]],     /* x, y, z, width */
  cloud: { white: 'shade.card' },
  /* the sunny painted look's dressing on the Blender beach (sunny.js, the owner's pick 2026-12-15): palms, shells and starfish (the models the game
     hands in: world.dressing), beach grass on the dunes and the sides, soft ripples of darker sand; never on the lane */
  dress: (D = {}) => ({
    models: [
      { geo: D.palm, at: [[-16, -4.5, 1.3, 0.3], [16.8, -4.2, 1.4, -0.5], [6.5, -5.6, 1.0, 2.2]] },
      { geo: D.shell, at: [[-14.2, 3.1, 0.45, 0.4, 1], [-7.4, 4.6, 0.4, 2.1, 1], [-4.8, -1.9, 0.36, 1.2, 1], [2.6, 3.8, 0.45, 4.2, 1], [6.9, 2.2, 0.24, 0.9, 1], [10.6, 4.9, 0.45, 3.3, 1]] },
      { geo: D.starfish, at: [[-12.1, 5.0, 0.28, 0.2, 1], [-2.2, 3.6, 0.24, 1.4, 1], [4.8, 5.4, 0.3, 2.9, 1], [9.2, -1.7, 0.22, 0.6, 1], [14.1, 5.6, 0.28, 3.8, 1], [-8.8, -1.8, 0.24, 2.2, 1]] }
    ],
    tufts: [
      { n: 260, area: [-30, 30, 10, 20], tint: 'meadow.leaf', blades: 4, h: 0.6, w: 0.025, lean: 0.3 },
      { n: 160, area: [-30, -18, -4, 12], tint: 'meadow.leaf', blades: 4, h: 0.6, w: 0.025, lean: 0.3 },
      { n: 160, area: [18, 30, -4, 12], tint: 'meadow.leaf', blades: 4, h: 0.6, w: 0.025, lean: 0.3 }
    ],
    patches: { n: 50, area: [-24, 24, -5, 13], colours: ['beach.sandDeep', 'shade.card'], size: [1, 3.5], squash: [0.3, 0.45], opacity: 0.35 }
  }),
  shadowTint: ['beach.sandDeep', 0.55]                    /* the sun's shadows on the sand: its deep sand colour, this much of it */
};

/* the ten Summer things in 3D (the beach stall, after the painted awning, took the place of the bucket and spade, which had no 2D piece: look sheet 2026-12-13) (tools/blender/summer-beach.py), each a model slot standing on y = 0 and facing the camera, with the 2D piece it matches */
export const SUMMER_THINGS = [
  ['summer-sandcastle', 'sandcastle'], ['summer-crab', 'crab'], ['summer-seagull', 'seagull'], ['summer-dolphin', 'dolphin'], ['base-ball', 'Keep It Up ball (the one ball, the base toy ball)'],
  ['summer-umbrella', 'Keep It Up umbrella'], ['summer-rock', 'rock-top'], ['summer-fence', 'fence-panel-bunting'], ['summer-hedge', 'hedge-clump'], ['summer-stall', 'awning-piece']
];

/* where the water meets the sand (z), and the sand's height: the same lines as tools/blender/summer-beach.py, so a game can stand things on the Blender beach */
export const shoreZ = (x) => -7.0 + 0.55 * Math.sin(x / 5.5 + 0.4) + 0.25 * Math.sin(x / 2.3 + 1.7);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function beachH(x, z){
  const h = Math.min(0, SUMMER3D.seaY + 0.055 * (z - shoreZ(x)));
  const dune = smooth(15, 27, z) * (1.6 + 0.5 * Math.sin(x / 6.5 + 0.8) + 0.3 * Math.sin(x / 2.9));
  const side = smooth(26, 40, Math.abs(x)) * smooth(-4, 4, z) * (0.9 + 0.3 * Math.sin(z / 3 + x));
  return h + dune + side;
}

export function createSummer3D({ W = 1280, H = 720, look = LOOK, pics = {}, fov = 40, antialias = true, dpr = 1, world = null, sky: ownSky = true, sunny = true, still = false } = {}){
  const S = SUMMER3D, scene = new THREE.Scene(), l = look.light, c = new THREE.Color();
  /* the sky: a dome from the beach's blue down to its pale horizon */
  const top = col(S.sky.top), hor = col(S.sky.horizon);
  const dome = new THREE.SphereGeometry(500, 32, 16), n = dome.attributes.position.count, dc = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++){ v.fromBufferAttribute(dome.attributes.position, i).normalize(); c.copy(hor).lerp(top, Math.min(1, Math.max(0, v.y) * 2.4)); dc.set([c.r, c.g, c.b], i * 3); }
  dome.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10;
  if (ownSky) scene.add(sky);
  skyFog(scene, col(S.fog.color), S.fog.near, S.fog.far);

  const hemi = new THREE.HemisphereLight(col(l.hemiSky), col(S.sand), l.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(col(l.sun), l.sunI); sun.position.set(-18, 26, 14); sun.target.position.set(0, 0, -6); scene.add(sun, sun.target);

  /* the beach: Blender's (unlit, baked light), or the code one (lit): sand with a wet edge, a foam line, the sea from the shore to the horizon */
  let beachMesh = null, sunnyL = null;
  if (world && world.meadow){
    beachMesh = new THREE.Mesh(world.meadow.clone(), new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(beachMesh);
    /* the sunny painted look (sunny.js): on the Blender beach only (the code beach is the fallback, kept as it was) */
    if (sunny) sunnyL = sunnyPlace({ scene, renderer: null, sun, ground: beachMesh, dome: ownSky ? sky : null, tint: col(S.shadowTint[0]).multiplyScalar(S.shadowTint[1]), plan: S.dress(world.dressing), heightAt: beachH });
  } else {
    const lit = litMaterial(look), flat = new THREE.MeshBasicMaterial({ vertexColors: true }), part = (geo, f, mat = lit) => { const p = geo.attributes.position, cc = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++){ f(p.getX(i), p.getZ(i), c); p.setY(i, f.h ? f.h(p.getX(i), p.getZ(i)) : p.getY(i)); cc.set([c.r, c.g, c.b], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(cc, 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, mat); };
    const sand = new THREE.PlaneGeometry(96, 43, 64, 40); sand.rotateX(-Math.PI / 2); sand.translate(0, 0, 8.5);
    const dry = col(S.sand), wet = col(S.wet), foam = col(S.foam);
    const sf = (x, z, out) => { const d = z - shoreZ(x); out.copy(d < 0.35 ? foam : wet).lerp(dry, Math.min(1, Math.max(0, (d - 0.35) / 3))); }; sf.h = beachH;
    scene.add(part(sand, sf));
    const sea = new THREE.PlaneGeometry(700, 420, 70, 60); sea.rotateX(-Math.PI / 2); sea.translate(0, 0, -215);
    const near = col(S.sea.near), far = col(S.sea.far);
    const wf = (x, z, out) => { out.copy(near).lerp(far, 1 - Math.exp(-Math.max(0, shoreZ(x) - z) / 26)); }; wf.h = () => S.seaY;
    scene.add(part(sea, wf, flat));   /* (the sea unlit: lit, the warm sun and sand bounce turn it green) */
  }

  /* the painted sun and clouds on camera-facing cards (or Blender's clouds), as Spring 3D */
  const cards = [], texs = [];
  const card = (img, x, y, z, w) => {
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; texs.push(t);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false }));
    s.scale.set(w, w * img.height / img.width, 1); s.position.set(x, y, z); s.renderOrder = -5; scene.add(s); cards.push(s); return s;
  };
  const cloudPics = (pics.cloud || []).filter(Boolean), cg = world ? (world.clouds || []).filter(Boolean) : [];
  if (ownSky) S.clouds.forEach(([x, y, z, w], i) => {
    if (cloudPics.length){ card(cloudPics[i % cloudPics.length], x, y, z, w); return; }
    if (cg.length){ const g = cg[i % cg.length]; g.computeBoundingBox(); const k = w / (g.boundingBox.max.x - g.boundingBox.min.x), m = new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.scale.setScalar(k); m.position.set(x, y, z); m.lookAt(0, y, 14); m.renderOrder = -5; scene.add(m); return; }
    const m = new THREE.Mesh(new THREE.SphereGeometry(w / 4, 14, 8), new THREE.MeshBasicMaterial({ color: col(S.cloud.white), fog: false })); m.scale.set(1.6, 0.5, 0.3); m.position.set(x, y, z); scene.add(m);
  });
  const [sx, sy, sz] = S.sun.at;
  if (ownSky){
    if (pics.sun) card(pics.sun, sx, sy, sz, S.sun.r * 2.4);
    else { const d = new THREE.Mesh(new THREE.CircleGeometry(S.sun.r, 32), new THREE.MeshBasicMaterial({ color: col('sky.sunGlow'), fog: false })); d.position.set(sx, sy, sz); d.lookAt(0, 3, 14); scene.add(d); }
  }

  /* soft round shadows (a game's things and players) */
  const blobMap = blobTexture(true), blobMat = glassMaterial(col('shade.shadow'), look.blob.alpha, { map: blobMap, offset: true });
  const blobGeo = new THREE.CircleGeometry(1, 20); blobGeo.rotateX(-Math.PI / 2);

  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 1200);
  camera.position.set(0, 2.2, 14); camera.lookAt(0, 2.2, 0);
  const gov = new Governor({ tiers: POLISH_TIERS }); let pix = pictureSize(W, H, dpr, gov.cfg);
  const canvas = makeCanvas(pix.pw, pix.ph), renderer = makeRenderer(canvas, look, antialias);
  let polish = null, lastNow = 0;
  const flat = still ? flatPicture(scene, sunnyL && sunnyL.sh.catcher) : null;
  const applyTier = () => { if (!renderer) return; pix = pictureSize(me.W, me.H, me.dpr, gov.cfg); renderer.setSize(pix.pw, pix.ph, false); polish.resize(pix.pw, pix.ph, gov.cfg); if (sunnyL) sunnyL.tier(gov.cfg); flat?.again(); };
  if (renderer){
    renderer.shadowMap.enabled = false; renderer.setSize(pix.pw, pix.ph, false);
    polish = createPolish(renderer, sunnyL ? { look: SUNNY.polish } : undefined); polish.resize(pix.pw, pix.ph, gov.cfg);
    polish.environment(scene, { top, horizon: hor, ground: col(S.sand), sun: col(l.sun), sunDir: sun.position.clone().normalize(), hemi });
    if (sunnyL){ sunnyL.use(renderer); sunnyL.tier(gov.cfg); }
  }

  const me = {
    scene, camera, canvas, renderer, W, H, dpr, dead: false, meadow: beachMesh, beach: beachMesh, ground: beachH, gov, blobGeo, blobMat, sunny: sunnyL,
    stats: { calls: 0, triangles: 0, frameMs: 16 },
    add(o){ scene.add(o); if (sunnyL) sunnyL.add(o); return o; },
    /* a baked model (a Summer thing) drawn as the place draws its own beach: unlit, its light baked in */
    baked(geo){ const m = new THREE.MeshBasicMaterial({ vertexColors: true }); if (sunnyL) painted(m); return new THREE.Mesh(geo, m); },
    blob(x, z, rr){ const b = new THREE.Mesh(blobGeo, blobMat); b.position.set(x, beachH(x, z) + 0.02, z); b.scale.set(rr, 1, rr); b.renderOrder = 1; scene.add(b); if (sunnyL) sunnyL.blob(b); return b; },
    resize(w, h, d = me.dpr){
      if (w === me.W && h === me.H && d === me.dpr) return me;
      me.W = w; me.H = h; me.dpr = d; camera.aspect = w / h; camera.updateProjectionMatrix(); applyTier(); return me;
    },
    look(pos, at){ camera.position.set(...pos); camera.lookAt(...at); camera.updateMatrixWorld(true); return me; },
    /* t (s): the clouds drift a little, as the 2D ones do */
    render(t = 0){
      if (!renderer) return false;
      cards.forEach((s, i) => { if (i < S.clouds.length) s.position.x = S.clouds[i][0] + Math.sin(t * 0.04 + i * 2) * 4; });
      if (sunnyL) sunnyL.follow(camera.position.x);
      flat?.draw(renderer, camera, pix.pw, pix.ph);
      polish.render(scene, camera);
      const now = typeof performance !== 'undefined' ? performance.now() : 0;
      if (lastNow){ const f = now - lastNow; me.stats.frameMs += (Math.min(f, 200) - me.stats.frameMs) * 0.1; if (gov.frame(f)) applyTier(); }
      lastNow = now; me.stats.calls = renderer.info.render.calls; me.stats.triangles = renderer.info.render.triangles;
      return true;
    },
    dispose(){
      if (me.dead) return; me.dead = true; flat?.again();
      disposeTree(scene); for (const t of texs) t.dispose(); blobGeo.dispose(); blobMat.dispose(); if (blobMap) blobMap.dispose();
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
