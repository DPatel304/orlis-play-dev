/* The Sandbox viewer's 3D picture (games/types/sandbox.js): the theme's place (the level's place(), e.g. createSpring3D with its Blender
   meadow), the level's things drawn unlit with the light Blender baked into them (the painted look, 0153), Cubo (the kit's 3D
   character, softly lit), a soft round shadow under each, and a camera that follows the Cubos along the lane.

   Made once by the game and kept. get() is null with no WebGL (Node, the tests: the game draws a flat stand-in), and for up to WAIT ms while the
   Blender models load; a model that never loads (or ?models=code) is drawn as a plain code shape, so nothing is ever missing.
   The kit loads no model itself: the level hands in model(slot) and world(), as a game hands in its pictures. */
import * as THREE from 'three';
import { LOOK } from './look.js';
import { litMaterial, webglAvailable } from './gl.js';
import { shapes, Parts } from './geo.js';
import { buildCharacter, poseCharacter } from './character.js';
import { painted } from './sunny.js';

const TAU = Math.PI * 2;
export const WAIT = 3000;   /* ms to wait for the models before drawing with code shapes */
/* the camera: how far back, how high, and where it looks, following the Cubos (it steps back when they spread out) */
export const SANDBOX_CAM = { d: 9.6, y: 2.1, lookY: 1.45, lookZ: -1, keep: 12.5, spread: 5, back: 0.75 };

/* a plain code shape for a thing whose model is missing: { shape, colour, w, h } */
function codeGeo(T, wing){
  const p = new Parts(), cd = T.code || {}, c = cd.colour || 'meadow.grass', w = cd.w || 1, h = cd.h || 1;
  if (wing) p.add(shapes.sphere(0.2, 10, 6), c, { x: T.fly === 'bird' ? -0.06 : 0.2, sy: 0.12, sz: T.fly === 'bird' ? 0.55 : 1 });
  else if (cd.shape === 'tree'){ p.add(shapes.cyl(0.2, 0.26, h * 0.55, 8), 'earth.bark', { y: h * 0.27 }); p.add(shapes.sphere(w / 2, 14, 10), c, { y: h * 0.72 }); }
  else if (cd.shape === 'box') p.add(shapes.box(w, h, Math.min(w, 2.6)), c, { y: h / 2 });
  else if (cd.shape === 'disc') p.add(shapes.cyl(w / 2, w / 2, 0.05, 24), c, { y: 0.03, sz: 0.7 });
  else p.add(shapes.sphere(0.5, 14, 10), c, { y: h / 2, sx: w, sy: h, sz: Math.min(w, 1) });
  return p.build();
}
const footOf = (T) => (T.foot != null ? T.foot : T.solid ? Math.max(...T.solid.map(([l, r]) => (r - l) / 2)) : 0.8);

export function createSandboxArt(L){
  let A = null, waitFrom = 0, dead = false;
  const ready = () => !L.modelsOn() || ((!L.world || L.world()) && L.slots.every(s => L.model(s)));
  const me = {
    /* the picture for a W x H canvas at pixel ratio dpr, or null (no WebGL, or the models still loading) */
    get(W, H, dpr){
      if (dead) return null;
      if (!A){
        if (!webglAvailable()){ dead = true; return null; }
        if (!ready()){ const now = performance.now(); waitFrom ||= now; if (now - waitFrom < WAIT) return null; }
        A = build(L, W, H, dpr);
        if (!A){ dead = true; return null; }
      }
      A.sp.resize(W, H, dpr);
      return A;
    },
    dispose(){ if (A){ A.dispose(); A = null; } }
  };
  return me;
}

function build(L, W, H, dpr){
  const sp = L.place({ W, H, dpr, pics: {}, world: L.world ? L.world() : null });
  if (!sp.renderer){ sp.dispose(); return null; }
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), lit = litMaterial(LOOK);
  lit.side = THREE.DoubleSide;
  if (sp.sunny) painted(flat);   /* the sunny painted look (sunny.js): the things' baked colours a step richer, never dimmed */
  let models = 0; const geos = new Map();
  const mesh = (T, slot, wing = false) => {
    let g = geos.get(slot);
    if (!g){ const m = L.model(slot); g = m ? { geo: m.clone(), mat: flat } : { geo: codeGeo(T, wing), mat: lit }; if (m) models++; geos.set(slot, g); }
    return new THREE.Mesh(g.geo, g.mat);
  };
  /* the things: a group per spot (its wiggle and its flight move the group) */
  const things = [];
  for (const T of L.things) T.at.forEach(([x, z, s, turn = 0], k) => {
    const g = new THREE.Group(); g.add(mesh(T, T.slot));
    g.position.set(x, 0, z); g.rotation.y = turn; g.scale.setScalar(s);
    const it = { T, g, x, z, s, ph: k * 2.1 + x * 0.3 };
    if (T.wing){
      it.wings = [mesh(T, T.wing, true), mesh(T, T.wing, true)];
      if (T.fly === 'bird'){ for (const w of it.wings) w.position.set(0.02, 0.27, 0); it.wings[0].position.z = 0.13; it.wings[1].position.z = -0.13; it.wings[1].scale.z = -1; }
      else it.wings[1].scale.x = -1;
      g.add(...it.wings);
    }
    if (T.fly) it.shadow = sp.blob(x, z, 0.25);
    else if (footOf(T) > 0) sp.blob(x, z, footOf(T) * s);
    sp.add(g); things.push(it);
  });
  const perch = things.find(it => it.T.fly === 'bird');
  const A = {
    sp, things, cubos: [], cam: { x: 0, d: SANDBOX_CAM.d }, bird: { state: 'perch', t: 0, dir: 1 }, models,
    get canvas(){ return sp.canvas; },
    info(){ return { ...sp.stats, tier: sp.gov.tier, models }; },
    draw(game, dt){ drawFrame(A, game, dt, perch); },
    dispose(){ for (const R of A.cubos) if (R) R.R.root.removeFromParent(); sp.dispose(); flat.dispose(); lit.dispose(); }
  };
  return A;
}

/* one frame: the Cubos stand where the game says, the things move, the camera follows, and the picture is made */
function drawFrame(A, game, dt, perch){
  const sp = A.sp, t = game.t, shown = game.shown(), C0 = SANDBOX_CAM;
  for (const C of game.cubos){
    let R = A.cubos[C.seat];
    if (!R){ R = A.cubos[C.seat] = { R: buildCharacter(LOOK, game.lookOf(C.seat)), turn: Math.PI, shadow: sp.blob(C.x, C.z, 0.42) }; sp.add(R.R.root); }
    const on = shown.includes(C.seat); R.R.root.visible = on; R.shadow.visible = on; if (!on) continue;
    const moving = Math.hypot(C.vx, C.vz) > 0.4, idle = C.ground && !moving;
    /* facing: the way it walks; standing still a moment, it turns to face the camera */
    const want = idle && C.t - C.stillSince > 1.2 ? Math.PI : C.heading;
    let d = want - R.turn; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    R.turn += d * Math.min(1, dt * 10);
    const pose = !C.ground ? 'jump' : moving ? 'run' : C.cheer > 0 ? 'cheer' : 'stand';
    const pt = !C.ground ? 0.1 + Math.min(C.airT, 0.7) * 0.55 : moving ? C.runT : C.t;
    poseCharacter(R.R, LOOK, { X: C.x, Z: -C.z, t: pt, pose, air: C.y, scale: 1, turn: R.turn }, dt);
    const f = game.floorOf(C.x, C.y, C.z), up = Math.max(0, C.y - f);
    R.shadow.position.set(C.x, f + 0.02, C.z); R.shadow.scale.setScalar(Math.max(0.2, 0.42 - up * 0.12));
  }
  /* the bird flies a loop when a Cubo comes near its perch, and comes back */
  const B = A.bird; B.t += dt;
  if (perch){
    const near = game.cubos.filter(C => shown.includes(C.seat) && Math.hypot(C.x - perch.x, C.z - perch.z) < 1.8);
    if (B.state === 'perch' && B.t > 1.5 && near.length){ B.state = 'fly'; B.t = 0; B.dir = near[0].x < perch.x ? 1 : -1; game.sound('chirp'); }
    else if (B.state === 'fly' && B.t > 4.2){ B.state = 'perch'; B.t = 0; }
  }
  for (const it of A.things){
    const w = t - (game.wig.get(it.T.id) ?? -9), wig = w < 0.7 ? Math.sin(w * 22) * (0.7 - w) * 0.12 : 0;
    if (it.T.fly === 'butterfly'){
      const p = it.ph;
      const x = it.x + Math.sin(t * 0.6 + p) * 1.3, z = it.z + Math.cos(t * 0.45 + p) * 0.9, y = 1.25 + Math.sin(t * 1.7 + p) * 0.35 + Math.sin(t * 9 + p) * 0.04;
      const vx = Math.cos(t * 0.6 + p) * 0.78, vz = -Math.sin(t * 0.45 + p) * 0.4;
      it.g.position.set(x, y, z); it.g.rotation.set(0.25, Math.atan2(vx, vz), 0);
      const fl = 0.25 + Math.abs(Math.sin(t * 14 + p)) * 1.0;
      if (it.wings){ it.wings[0].rotation.z = fl; it.wings[1].rotation.z = -fl; }
      it.shadow.position.set(x, 0.02, z); it.shadow.scale.setScalar(0.18);
    } else if (it.T.fly === 'bird'){
      const u = B.state === 'fly' ? Math.min(1, B.t / 4.2) : 0, s = Math.sin(u * Math.PI), y0 = it.T.perch ?? 0;
      const x = it.x + Math.sin(u * TAU) * 2.6 * B.dir, y = y0 + s * 2.4 + (B.state === 'perch' ? Math.max(0, Math.sin(t * 5)) * 0.02 : 0), z = it.z - s * 1.6;
      const vx = Math.cos(u * TAU) * B.dir;
      it.g.position.set(x, y, z); it.g.rotation.set(0, B.state === 'fly' ? (vx >= 0 ? 0 : Math.PI) : -0.5 + Math.sin(t * 0.8) * 0.4, B.state === 'fly' ? 0.15 * Math.sin(u * TAU * 2) : 0);
      const fl = B.state === 'fly' ? Math.sin(t * 20) * 0.9 : Math.sin(t * 3) * 0.05 - 0.05;
      if (it.wings){ it.wings[0].rotation.x = -fl; it.wings[1].rotation.x = fl; }
      it.shadow.position.set(x, 0.02, z); it.shadow.scale.setScalar(Math.max(0.1, 0.22 - s * 0.1));
    } else {
      let sy = 1 + wig, sxz = 1 - wig * 0.5;
      if (it.T.bounce){ const b = t - game.boingAt, k = b < 0.5 ? Math.sin(b * 25) * (0.5 - b) * 0.35 : 0; sy -= k; sxz += k * 0.6; }
      it.g.scale.set(it.s * sxz, it.s * sy, it.s * sxz);
    }
  }
  /* the camera: follows Cubo across and a little in depth, and steps back when several Cubos spread out */
  const cs = game.cubos.filter(C => shown.includes(C.seat)), xs = cs.map(C => C.x), zs = cs.map(C => C.z);
  const mid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0, mz = zs.length ? zs.reduce((a, b) => a + b, 0) / zs.length : 0;
  const tx = Math.max(-C0.keep, Math.min(C0.keep, mid)), td = C0.d + Math.max(0, spread - C0.spread) * C0.back;
  const k = Math.min(1, dt * 3);
  A.cam.x += (tx - A.cam.x) * k; A.cam.d += (td - A.cam.d) * k; A.cam.z = (A.cam.z ?? 0) + (mz * 0.6 - (A.cam.z ?? 0)) * k;
  sp.look([A.cam.x, C0.y + (A.cam.d - C0.d) * 0.25, A.cam.d + A.cam.z], [A.cam.x, C0.lookY, C0.lookZ + A.cam.z]);
  sp.render(t);
}
