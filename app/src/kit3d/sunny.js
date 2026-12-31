/* THE SUNNY PAINTED LOOK for a theme's 3D place (the owner, 2026-12-15: "I'm really not happy with the 3d look ... It looks so bland"; he picked
   direction A, "Sunny painted", from the mockups in the project's orlis/3d-look/). The places (spring3d.js, summer3d.js) keep Blender's painted
   models drawn unlit with their light baked in; this adds what made them look flat:
     - COLOUR: the painted colours a step richer (`richer`), and never dimmed by the polish's tone mapping (`painted`): before, a soft palette was
       darkened and desaturated a second time by the exposure.
     - A REAL SUN: a low sun from the upper left whose shadows fall on the ground (`groundShadows`: an invisible copy of the ground that only
       catches shadows, tinted with the ground's own deep colour), so things and Cubo stand IN the place instead of floating on round blobs.
       The governor turns them off on a slow PC (tier.shadow 0), and the round blobs come back.
     - A CLEARER SKY: the dome a step bluer at the top, the haze thinner (`deeperSky`).
     - SET DRESSING: grass tufts, flower clumps and soft light and shade patches on the ground (`dressing`), one instanced draw each,
       never on the lane where Cubo walks.
   Palette names only; no texture or model files (a place hands in the models it was given). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { col } from './geo.js';
import { POLISH } from './polish.js';

/* the look as data: one place to tune it */
export const SUNNY = {
  sat: 1.3,                                       /* how much richer the painted colours are (1: as painted) */
  sky: { top: 'touch.skyBlue', amount: 0.4, fogScale: 1.8 },
  sun: { from: [-15, 11, -4], opacity: 0.45, map: 2048, box: [-24, 24, 18, -16], catch: [-30, 30, -12, 16] },   /* where the sun is, relative to the camera's x; the shadows' strength; the shadow box */
  lane: { z: 0.3, half: 1.4, x: 17.5 },           /* where nothing is scattered: the lane Cubo walks */
  /* the polish for a sunny place (polish.js POLISH with a few numbers changed): no darkening exposure, a touch more colour, contrast and warmth */
  polish: { ...POLISH, exposure: 1.0, grade: { ...POLISH.grade, saturation: 1.12, contrast: 1.08, warmth: 0.04, vignette: 0.18 } }
};

/* the painted colours a step richer (in the shader: the model's colours stay palette colours on the CPU) */
export function richer(mat, sat = SUNNY.sat){
  if (!mat || mat.userData.sunny) return mat;
  mat.userData.sunny = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float sunL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = max(mix(vec3(sunL), diffuseColor.rgb, ${sat.toFixed(2)}), 0.0); }`);
  };
  mat.customProgramCacheKey = () => 'sunny' + sat.toFixed(2);
  mat.needsUpdate = true;
  return mat;
}
/* a painted (unlit) material: richer, and kept out of the tone mapping so its palette colours are not dimmed */
export function painted(mat, sat){ richer(mat, sat); mat.toneMapped = false; return mat; }

/* the sky dome's colours pulled toward a clearer blue at the top; the fog pushed back */
export function deeperSky(dome, fog, S = SUNNY.sky){
  if (dome){
    const c = dome.geometry.attributes.color, p = dome.geometry.attributes.position, v = new THREE.Vector3(), top = col(S.top), cc = new THREE.Color();
    for (let i = 0; i < c.count; i++){ v.fromBufferAttribute(p, i).normalize(); cc.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(top, Math.min(1, Math.max(0, v.y) * 2.2) * S.amount); c.setXYZ(i, cc.r, cc.g, cc.b); }
    c.needsUpdate = true;
    dome.material.toneMapped = false;
  }
  if (fog){ fog.near *= S.fogScale; fog.far *= S.fogScale; }
}

/* the ground's height, read once from the world mesh (an average per 1-unit cell; 0 where there is none): for standing the dressing on it */
export function heightField(geo){
  const cells = new Map(), p = (geo.index ? geo.toNonIndexed() : geo).attributes.position, key = (x, z) => Math.floor(x) + ',' + Math.floor(z);
  for (let i = 0; i < p.count; i++){ const k = key(p.getX(i), p.getZ(i)), c = cells.get(k); if (c){ c[0] += p.getY(i); c[1]++; } else cells.set(k, [p.getY(i), 1]); }
  return (x, z) => { const c = cells.get(key(x, z)); return c ? c[0] / c[1] : 0; };
}

/* SUN SHADOWS on the ground: casters cast, a shadow-only copy of the ground catches them. Returns { on(enabled), follow(x) } */
export function groundShadows({ scene, renderer, sun, ground, tint, heightAt, S = SUNNY.sun }){
  const mat = new THREE.ShadowMaterial({ color: tint, opacity: S.opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.toneMapped = false;
  /* the catcher: a light sheet over the play area that follows the ground's height (not the whole Blender ground a second time: it is many times the triangles) */
  const [cx0, cx1, cz0, cz1] = S.catch, cg = new THREE.PlaneGeometry(cx1 - cx0, cz1 - cz0, Math.round((cx1 - cx0) / 1.2), Math.round((cz1 - cz0) / 1.2));
  cg.rotateX(-Math.PI / 2); cg.translate((cx0 + cx1) / 2, 0, (cz0 + cz1) / 2);
  const hgt = heightAt || heightField(ground.geometry), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setY(i, hgt(cp.getX(i), cp.getZ(i)) + 0.01);
  cg.computeVertexNormals();
  const catcher = new THREE.Mesh(cg, mat); catcher.receiveShadow = true; catcher.renderOrder = 2; scene.add(catcher);
  const sh = sun.shadow, [l, r, t, b] = S.box;
  sh.mapSize.set(S.map, S.map); Object.assign(sh.camera, { left: l, right: r, top: t, bottom: b, near: 1, far: 90 }); sh.camera.updateProjectionMatrix();
  sh.bias = -0.0006; sh.normalBias = 0.02;
  const me = {
    catcher, mat, enabled: false, renderer,
    on(enabled, size = S.map){
      const R = me.renderer; if (!R) return;
      me.enabled = !!enabled; R.shadowMap.enabled = me.enabled; R.shadowMap.type = THREE.PCFShadowMap; sun.castShadow = me.enabled; catcher.visible = me.enabled;
      if (me.enabled && sh.mapSize.x !== size){ sh.mapSize.set(size, size); if (sh.map){ sh.map.dispose(); sh.map = null; } }
    },
    /* the sun keeps the same angle while the camera moves across */
    follow(x){ sun.position.set(x + S.from[0], S.from[1], S.from[2]); sun.target.position.set(x, 0, -2); sun.target.updateMatrixWorld(); },
    dispose(){ mat.dispose(); cg.dispose(); }
  };
  return me;
}

/* a soft round patch: opaque in the middle, fading to nothing at its edge (vertex alpha: no texture) */
function softDisc(){
  const g = new THREE.CircleGeometry(1, 24); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++){ const d = Math.hypot(p.getX(i), p.getZ(i)); c.set([1, 1, 1, Math.max(0, 1 - d) ** 1.3], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g;
}
/* a painted tuft: n blades, darker at the root, lighter at the tip (drawn unlit like the Blender models) */
function tuft(n, h, w, lean){
  const parts = []; for (let k = 0; k < n; k++){ const b = new THREE.ConeGeometry(w, h, 3, 1, true); b.translate(0, h / 2, 0); b.rotateZ((k - (n - 1) / 2) * lean); b.rotateY(k * 2.4); parts.push(b); }
  const t = mergeGeometries(parts); parts.forEach(p => p.dispose());
  const p = t.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++){ const k = 0.72 + 0.4 * Math.min(1, p.getY(i) / h); c.set([k, k, k], i * 3); }
  t.setAttribute('color', new THREE.BufferAttribute(c, 3)); return t;
}
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* SET DRESSING: a group of instanced things scattered on the ground, never on the lane.
   plan: { tufts: [{ n, area: [x0, x1, z0, z1], colours: [names], size: [a, b], blades, h, w, lean }], flowers: { n, area, colours, size },
           patches: { n, area, colours, size: [a, b], squash: [a, b], opacity }, models: [{ geo, at: [[x, z, size, turn, lie]] }] }
   heightAt(x, z): the ground's height there. Returns the group (one draw per kind). */
export function dressing(plan, heightAt = () => 0, { seed = 99, lane = SUNNY.lane } = {}){
  const g = new THREE.Group(), r = rng(seed), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const onLane = (x, z) => Math.abs(z - lane.z) < lane.half && Math.abs(x) < lane.x;
  const spot = (area) => { for (let k = 0; k < 40; k++){ const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]); if (!onLane(x, z)) return [x, z]; } return null; };
  /* (the small things cast no shadow: too small to see one, and the shadow pass would draw them all a second time) */
  const scatter = (geo, mat, n, area, colours, size, tilt = 0.25) => {
    const im = new THREE.InstancedMesh(geo, mat, n); let k = 0;
    for (let i = 0; i < n; i++){
      const p = spot(area); if (!p) continue; const sc = size[0] + r() * (size[1] - size[0]);
      m4.compose(v.set(p[0], heightAt(p[0], p[1]) - 0.02, p[1]), q.setFromEuler(e.set((r() - 0.5) * tilt, r() * 6.28, (r() - 0.5) * tilt)), s3.set(sc, sc, sc));
      im.setMatrixAt(k, m4); if (colours) im.setColorAt(k, col(colours[k % colours.length])); k++;
    }
    im.count = k; im.frustumCulled = false; g.add(im); return im;
  };
  for (const T of plan.tufts || []){
    const mat = painted(new THREE.MeshBasicMaterial({ vertexColors: true, color: T.tint ? col(T.tint) : 0xffffff }));
    scatter(tuft(T.blades || 5, T.h || 0.2, T.w || 0.028, T.lean ?? 0.5), mat, T.n, T.area, T.colours, T.size || [0.7, 1.4]);
  }
  if (plan.flowers){
    const F = plan.flowers, head = new THREE.SphereGeometry(0.05, 5, 3); head.scale(1, 0.6, 1); head.translate(0, 0.2, 0);
    const heads = mergeGeometries([0, 1, 2, 3, 4].map(k => { const h = head.clone(), a = k * 1.256; h.translate(Math.cos(a) * 0.12, (k % 2) * 0.05, Math.sin(a) * 0.12); return h; }));
    scatter(heads, painted(new THREE.MeshBasicMaterial()), F.n, F.area, F.colours, F.size || [0.6, 0.9]);
  }
  if (plan.patches){
    const P = plan.patches, mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: P.opacity ?? 0.18, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    mat.toneMapped = false;
    const im = new THREE.InstancedMesh(softDisc(), mat, P.n); let k = 0;
    for (let i = 0; i < P.n; i++){
      const p = spot(P.area); if (!p) continue; const sc = P.size[0] + r() * (P.size[1] - P.size[0]), sq = P.squash[0] + r() * (P.squash[1] - P.squash[0]);
      m4.compose(v.set(p[0], heightAt(p[0], p[1]) + 0.015, p[1]), q.setFromEuler(e.set(0, r() * 6.28, 0)), s3.set(sc, 1, sc * sq)); im.setMatrixAt(k, m4); im.setColorAt(k, col(P.colours[k % P.colours.length])); k++;
    }
    im.count = k; im.renderOrder = 1; im.frustumCulled = false; g.add(im);
  }
  for (const M of plan.models || []){
    if (!M.geo) continue;
    const im = new THREE.InstancedMesh(M.geo.clone(), painted(new THREE.MeshBasicMaterial({ vertexColors: true })), M.at.length);
    M.at.forEach(([x, z, sc, turn, lie], i) => { m4.compose(v.set(x, heightAt(x, z) + (lie ? 0.03 : 0), z), q.setFromEuler(e.set(lie ? -1.45 : 0, lie ? 0 : turn, lie ? turn : 0)), s3.set(sc, sc, sc)); im.setMatrixAt(i, m4); });
    im.castShadow = !M.at.some(a => a[4]); im.frustumCulled = false; g.add(im);   /* (things lying flat cast no shadow) */
  }
  return g;
}

/* the whole look on a place, in one call (spring3d.js, summer3d.js): richer painted ground, a clearer sky, the dressing, and the sun's shadows.
   Returns { add(o) (a thing or Cubo added to the place: it casts), blob(b) (a round shadow: shown only while the sun's shadows are off),
   tier(t) (the governor's step: shadows on while t.shadow > 0), follow(x) (the sun keeps its angle as the camera moves), dispose() } */
export function sunnyPlace({ scene, renderer, sun, ground, dome, tint, plan, heightAt }){
  painted(ground.material);
  deeperSky(dome, scene.fog);
  const hgt = heightAt || heightField(ground.geometry), dress = plan ? dressing(plan, hgt) : null;
  if (dress) scene.add(dress);
  const sh = groundShadows({ scene, renderer, sun, ground, tint, heightAt: hgt }); sh.catcher.visible = false;
  const blobs = [];
  const cast = (o) => o.traverse(m => { if (m.isMesh && !blobs.includes(m)) m.castShadow = true; });
  const me = {
    sh, dress, blobs,
    /* the place's renderer, once it has one (the scene is built first) */
    use(r){ sh.renderer = r; return me; },
    add(o){ cast(o); return o; },
    blob(b){ blobs.push(b); b.visible = !sh.enabled; return b; },
    tier(t){ sh.on(t.shadow > 0, Math.max(1024, t.shadow * 2)); for (const b of blobs) b.visible = !sh.enabled; },
    follow(x){ sh.follow(x); },
    dispose(){ sh.dispose(); }
  };
  return me;
}
