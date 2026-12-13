/* Mock-ups of a better-looking Pterry (owner, 2026-12-09: "Can we make pterry look better?"), shown in the real scene: the real scene is driven as in art.js,
   its own Pterry is hidden and one of these designs flies in its place (same place, turn and wing beat). ?d=0 current, 1 buddy, 2 glider, 3 explorer; window.mk.hero(true) for a close 3/4 view. */
import * as THREE from '../../app/node_modules/three/build/three.module.js';
import { createSkyArt } from '../../app/src/games/ptero-flight/sky-3d.js';
import { Parts, shapes, col } from '../../app/src/kit3d/geo.js';
import { litMaterial } from '../../app/src/kit3d/gl.js';
import { LOOK } from '../../app/src/kit3d/look.js';
const Q = new URLSearchParams(location.search), W = +(Q.get('w') || 960), H = Math.round(W * 9 / 16), D = +(Q.get('d') || 0);
let SCENE = null, CAM = null, HERO = false;
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
const art = createSkyArt(); art.init(W, H);
{ const r = art.renderer, R0 = r.render.bind(r); r.render = (scene, camera) => { if (scene && scene.isScene && scene.fog){ SCENE = scene; CAM = camera; beforeRender(); } return R0(scene, camera); }; }
let t = 0, x = 0, z = 0, head = 0, last = 0;
function view(){ return { t, f: t / 90, x, z, head, alt: 2.6 + Math.sin(t * 0.3), bank: Math.sin(t * 0.2) * 0.4, pitch: 0, flap: t * 4, wob: 0, flock: 0, wonders: [], treats: [], puffs: [] }; }
function set(v){ const dt = 1 / 30; while (last < v){ last += dt; t = last; head = 0.25 * Math.sin(t * 0.07); x += Math.sin(head) * 4.2 * dt; z += Math.cos(head) * 4.2 * dt; art.update(view(), dt); } }

/* ---------- the designs (local: +y up, -z forward, wings along x) ---------- */
const S = (r, ws = 16, hs = 12) => shapes.sphere(r, ws, hs);
function membrane(sgn, pts, depth = 0.06){
  const sh = new THREE.Shape(); pts.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); if (sgn < 0) g.scale(-1, 1, 1); return g;
}
function curve(sgn, pts){ /* a smooth closed outline through points (Catmull-Rom), for rounder wings */
  const cr = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), true, 'centripetal'); return cr.getPoints(48).map(v => [v.x, v.y]);
}
const DESIGNS = {
  /* 1: Buddy - round and cuddly, big shiny eyes that show from behind, rosy cheeks, a two-colour crest, two-tone wings */
  1: {
    body(p){
      p.add(S(0.78), 'touch.lagoon', { sz: 1.35 });
      p.add(S(0.6), 'earth.peach', { y: -0.28, z: -0.1, sx: 0.95, sy: 0.7, sz: 1.5 });
      p.add(S(0.74), 'touch.lagoon', { y: 0.62, z: -1.25 });
      for (const s of [-1, 1]){
        p.add(S(0.27), 'earth.snow', { x: s * 0.45, y: 0.82, z: -1.52, sx: 0.75 });
        p.add(S(0.15), 'shade.ink', { x: s * 0.58, y: 0.84, z: -1.62, sx: 0.6 });
        p.add(S(0.055, 8, 6), 'earth.snow', { x: s * 0.64, y: 0.92, z: -1.66 });
        p.add(S(0.14, 10, 8), 'toy.pink', { x: s * 0.52, y: 0.42, z: -1.74, sz: 0.5, sy: 0.7 });
      }
      p.add(shapes.cone(0.27, 1.0, 14), 'toy.orange', { y: 0.5, z: -2.3, rx: -Math.PI / 2 });
      p.add(shapes.cone(0.2, 0.7, 12), 'autumn.amber', { y: 0.32, z: -2.1, rx: -Math.PI / 2 - 0.12 });
      p.add(shapes.cone(0.32, 1.7, 12), 'toy.orange', { y: 1.28, z: -0.75, rx: Math.PI / 2 - 0.75 });
      p.add(shapes.cone(0.22, 1.1, 12), 'toy.yellow', { y: 1.5, z: -1.05, rx: Math.PI / 2 - 0.35 });
      p.add(shapes.cone(0.2, 1.2, 10), 'touch.lagoon', { z: 1.4, rx: Math.PI / 2 });
      p.add(shapes.rbox(0.42, 0.08, 0.42, 0.04), 'toy.yellow', { z: 2.05, ry: Math.PI / 4 });
      for (const s of [-1, 1]) p.add(S(0.16, 10, 8), 'toy.orange', { x: s * 0.3, y: -0.62, z: 0.5, sz: 1.4 });
    },
    wing(p, sgn){
      p.add(membrane(sgn, curve(sgn, [[0, 0.35], [1.8, 0.55], [3.9, 0.12], [3.5, -0.3], [2.7, -0.75], [1.6, -1.0], [0.6, -1.25], [0, -0.9]])), 'autumn.amber', { y: 0.05, z: -0.3, sx: 1.25, sz: 1.55 });
      p.add(membrane(sgn, curve(sgn, [[3.0, 0.32], [3.95, 0.1], [3.55, -0.32], [2.9, -0.45]])), 'toy.yellow', { y: 0.09, z: -0.3, sx: 1.25, sz: 1.55 });
      p.add(shapes.capsule(0.14, 4.3, 3, 8), 'touch.lagoon', { x: sgn * 2.5, y: 0.14, z: -0.9, rz: Math.PI / 2, ry: sgn * 0.08 });
      for (const k of [0, 1, 2]) p.add(shapes.cone(0.07, 0.35, 6), 'shade.card', { x: sgn * (2.3 + k * 0.14), y: 0.2, z: -1.15 - k * 0.05, rx: -Math.PI / 2 });
    }
  },
  /* 2: Glider - a sleeker, more real pterosaur: long head and beak, a long swept crest, long pointed wings with a stripe */
  2: {
    body(p){
      p.add(shapes.capsule(0.46, 1.8, 6, 14), 'touch.lagoon', { rx: Math.PI / 2 });
      p.add(S(0.42), 'earth.peach', { y: -0.2, z: -0.2, sx: 0.9, sy: 0.7, sz: 2.2 });
      p.add(shapes.capsule(0.3, 0.8, 4, 10), 'touch.lagoon', { y: 0.3, z: -1.55, rx: Math.PI / 2 - 0.4 });
      p.add(S(0.5), 'touch.lagoon', { y: 0.6, z: -2.0, sz: 1.45 });
      p.add(shapes.cone(0.24, 2.0, 14), 'toy.orange', { y: 0.5, z: -3.3, rx: -Math.PI / 2 });
      p.add(shapes.cone(0.3, 2.6, 12), 'toy.red', { y: 1.0, z: -0.9, rx: Math.PI / 2 - 0.35, sx: 0.4 });
      for (const s of [-1, 1]){ p.add(S(0.17), 'earth.snow', { x: s * 0.36, y: 0.78, z: -2.2 }); p.add(S(0.1), 'shade.ink', { x: s * 0.44, y: 0.8, z: -2.27 }); p.add(S(0.035, 6, 4), 'earth.snow', { x: s * 0.48, y: 0.86, z: -2.3 }); }
      p.add(shapes.cone(0.12, 1.8, 8), 'touch.lagoon', { z: 1.9, rx: Math.PI / 2 });
      p.add(shapes.rbox(0.36, 0.06, 0.5, 0.03), 'toy.red', { z: 2.85, ry: Math.PI / 4 });
    },
    wing(p, sgn){
      p.add(membrane(sgn, curve(sgn, [[0, 0.3], [2.4, 0.5], [5.0, 0.15], [4.2, -0.15], [2.6, -0.65], [1.0, -1.05], [0, -0.8]])), 'autumn.amber', { y: 0.05, z: -0.3, sx: 1.1, sz: 1.4 });
      p.add(membrane(sgn, [[1.2, 0.25], [4.2, 0.08], [4.1, -0.02], [1.2, -0.05]], 0.02), 'toy.yellow', { y: 0.11, z: -0.55, sx: 1.1, sz: 1.4 });
      p.add(shapes.capsule(0.11, 5.4, 3, 8), 'touch.lagoon', { x: sgn * 2.9, y: 0.13, z: -0.75, rz: Math.PI / 2, ry: sgn * 0.06 });
      for (const k of [0, 1, 2]) p.add(shapes.cone(0.06, 0.4, 6), 'shade.card', { x: sgn * (2.0 + k * 0.15), y: 0.2, z: -1.0 - k * 0.05, rx: -Math.PI / 2 });
    }
  },
  /* 3: Explorer - Buddy dressed for the sky: flying goggles and a red scarf that streams out behind */
  3: { body(p){ DESIGNS[1].body(p);
      p.add(shapes.torus(0.62, 0.09, 8, 28), 'fur.brown', { y: 1.02, z: -1.25, rx: Math.PI / 2 - 0.25 });
      for (const s of [-1, 1]){ p.add(shapes.torus(0.2, 0.07, 8, 18), 'toy.yellow', { x: s * 0.26, y: 1.22, z: -1.66, rx: -0.35 }); p.add(shapes.cyl(0.17, 0.17, 0.06, 18), 'sea.sunlit', { x: s * 0.26, y: 1.22, z: -1.66, rx: Math.PI / 2 - 0.35 }); }
      p.add(shapes.torus(0.62, 0.17, 8, 24), 'toy.red', { y: 0.2, z: -0.72, rx: Math.PI / 2 + 0.2, sx: 1, sy: 0.9 });
    }, wing(p, sgn){ DESIGNS[1].wing(p, sgn); }, scarf: true }
};
const lit = litMaterial(LOOK);
function build(d){
  const g = new THREE.Group(), bp = new Parts(); d.body(bp); g.add(new THREE.Mesh(bp.build(), lit));
  const wings = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 0.4, 0.1, 0); const wp = new Parts(); d.wing(wp, s); piv.add(new THREE.Mesh(wp.build(), lit)); g.add(piv); return piv; });
  let scarf = null;
  if (d.scarf){ scarf = [0, 1].map(k => { const segs = []; let parent = g; for (let i = 0; i < 6; i++){ const piv = new THREE.Group(); if (i === 0) piv.position.set(0.22 - k * 0.44, 0.25, -0.35); else piv.position.set(0, 0, 0.45); const m = new THREE.Mesh(shapes.rbox(0.34 - i * 0.02, 0.05, 0.48, 0.02), new THREE.MeshStandardMaterial({ color: col('toy.red'), roughness: 0.8 })); m.position.z = 0.22; piv.add(m); parent.add(piv); parent = piv; segs.push(piv); } return segs; }); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, wings, scarf };
}
let mine = null, orig = null;
function findPterry(scene){ /* the real Pterry: the first group of a body and two wing pivots */
  let found = null; scene.traverse(o => { if (!found && o.isGroup && o.children.length === 3 && o.children[1].isGroup && o.children[2].isGroup && o.children[0].isMesh) found = o; }); return found;
}
function beforeRender(){
  if (!orig){ orig = findPterry(SCENE); if (!orig) return; }
  if (D && !mine){ mine = build(DESIGNS[D]); SCENE.add(mine.g); }
  if (mine){ orig.visible = false; mine.g.position.copy(orig.position); mine.g.quaternion.copy(orig.quaternion); mine.wings[0].rotation.z = orig.children[1].rotation.z * 1.6; mine.wings[1].rotation.z = orig.children[2].rotation.z * 1.6;
    if (mine.scarf) mine.scarf.forEach((segs, k) => segs.forEach((s, i) => { s.rotation.x = 0.18 * Math.sin(t * 9 - i * 0.9 + k); s.rotation.y = 0.12 * Math.sin(t * 7 - i * 0.7 + k * 2) + (k ? -0.12 : 0.12) * (i === 0); })); }
  if (HERO){ const P = orig, f = new THREE.Vector3(0, 0, -1).applyQuaternion(P.quaternion), r = new THREE.Vector3(1, 0, 0).applyQuaternion(P.quaternion);
    CAM.position.copy(P.position).addScaledVector(f, 9.5).addScaledVector(r, 3.2).add(new THREE.Vector3(0, 3.6, 0)); CAM.up.set(0, 1, 0); CAM.lookAt(P.position.clone().addScaledVector(f, 0.4)); CAM.updateMatrixWorld(); }
}
window.mk = { set, render(){ art.render(c, W, H); }, hero(v){ HERO = v; } };
set(0.01); art.render(c, W, H);
