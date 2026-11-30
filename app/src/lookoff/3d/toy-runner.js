/* The look-off's style C runner: the "mitten" cube character from behind (a cube head, a small body, FLOATING sphere hands and blocky feet near the body, no arms or legs: the chibi toy look), hull-outlined.
   It is C's own (decision 0074: the toon look is not part of the 3D kit); the kit's character (src/kit3d/character.js) is the soft one. Same rig as the kit's: it stomps, hops, crouches, leans and cheers on the
   engine's clock (3 steps a second, a hop is `t` seconds into a 0.8 s hop, a crouch's depth is (t - 0.3) / 0.3). Stands with its feet at y = 0, faces -z, 1 RH tall. */
import * as THREE from 'three';
import { LP } from '../../kit3d/toys.js';
import { col, smoothed } from '../../kit3d/geo.js';
import { hatColour } from '../../kit3d/character.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;

/* the head seen from behind: a pale ear disc each side, and the hat */
function headParts(p, look, L, y, w, h, d){
  const base = 'fav.' + L.colour;
  p.rb(w, h, d, base, { y }, Math.min(w, h) * 0.14);
  const c = 'fav.' + L.colour;
  for (const s of [-1, 1]) p.add(new THREE.CircleGeometry(h * 0.17, 14), p.tint(col(c, 'light')), { x: s * (w / 2 + 0.004), y: y + h * 0.02, ry: s * Math.PI / 2 });
  const hat = hatColour(L);
  if (hat){
    const top = y + h / 2;
    if (L.top === 'cap'){ p.sp(w * 0.54, hat, { y: top - 0.03, sy: 0.36, sx: 0.98, sz: 0.95 }); p.rb(w * 0.8, 0.04, d * 0.42, hat, { y: top - 0.03, z: -d * 0.55 }, 0.02); p.sp(0.045, 'shade.card', { y: top + w * 0.17 }); }
    else if (L.top === 'beanie'){ p.sp(w * 0.55, hat, { y: top - 0.04, sy: 0.55 }); p.rb(w * 1.02, 0.1, d * 1.04, 'shade.card', { y: top - 0.045 }, 0.05); p.sp(0.1, 'shade.card', { y: top + w * 0.26 }); }
    else if (L.top === 'bow'){ for (const s of [-1, 1]) p.add(new THREE.ConeGeometry(0.15, 0.24, 8), p.tint(col(hat)), { x: s * 0.15 + w * 0.12, y: top + 0.05, z: 0.04, rz: s * Math.PI / 2 }); p.sp(0.07, hat, { x: w * 0.12, y: top + 0.05, z: 0.04 }); }
    else if (L.top === 'crown'){ for (let k = -1; k <= 1; k++) p.add(new THREE.ConeGeometry(0.07, 0.16, 6), p.tint(col(hat)), { x: k * 0.15, y: top + 0.07 }); p.rb(w * 0.55, 0.07, d * 0.5, hat, { y: top + 0.01 }, 0.03); }
    else if (L.top === 'flower'){ for (let k = 0; k < 5; k++) p.sp(0.045, hat, { x: w * 0.18 + Math.cos(k / 5 * TAU) * 0.07, y: top + 0.03 + Math.sin(k / 5 * TAU) * 0.07, z: 0.05 }); p.sp(0.04, 'ui.gold', { x: w * 0.18, y: top + 0.03, z: 0.06 }); }
    else if (L.top === 'ears'){ for (const s of [-1, 1]) p.rb(0.09, 0.22, 0.09, hat, { x: s * w * 0.22, y: top + 0.1 }, 0.04); }
  }
}

export function buildToyRunner(style, pl, mats){
  const L = pl, body = 'fav.' + L.colour, shade = col(body, 'shade');
  const root = new THREE.Group(), pivot = new THREE.Group(), rig = new THREE.Group(), m = {};
  pivot.position.y = 0.5; rig.position.y = -0.5; root.add(pivot); pivot.add(rig);       /* (the pivot: a tumble turns the runner about its middle) */
  const mk = (name, parts, hero, pos) => {
    const g = parts.build(), mesh = new THREE.Mesh(g, mats.lit);
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.position.set(...pos);
    if (style.outline){
      const hull = new THREE.Mesh(smoothed(g), mats.ink(hero)); hull.userData.hull = true; mesh.add(hull);
    }
    rig.add(mesh); m[name] = mesh; return mesh;
  };
  let p = new LP(style); headParts(p, style, L, 0, 0.68, 0.54, 0.6); mk('head', p, style.outline && style.outline.hero, [0, 0.74, 0]);
  p = new LP(style); p.rb(0.42, 0.32, 0.32, body, { y: 0 }, 0.1); mk('body', p, style.outline && style.outline.hero, [0, 0.34, 0]);
  for (const [n, s] of [['handL', -1], ['handR', 1]]){ p = new LP(style); p.sp(0.115, body, { sx: 1 }); mk(n, p, style.outline && style.outline.prop * 1.3, [s * 0.36, 0.36, 0]); }
  for (const [n, s] of [['footL', -1], ['footR', 1]]){ p = new LP(style); p.rb(0.22, 0.13, 0.3, shade, { y: 0 }, 0.05); mk(n, p, style.outline && style.outline.prop * 1.3, [s * 0.16, 0.075, 0.03]); }
  return { root, pivot, m, mit: true, key: JSON.stringify([L.colour, L.top]), jig: { off: 0, offV: 0, sq: 0, sqV: 0 }, last: -1 };
}

/* Pose a built runner from the engine's record { X, Z, t, pose, air, scale, look, alpha } and the engine's per-runner state (offV for a lean). */
export function poseToyRunner(R, style, rec, dt, lean = 0){
  const { m, root } = R;
  const t = rec.t, pose = rec.pose === 'run' ? 'stomp' : rec.pose;
  let dy = 0, sy = 1, sx = 1, tilt = 0, hx = 0.36, handUp = [0, 0], handFwd = [0, 0], footUp = [0, 0], footSpread = 0, headTilt = 0, crouch = 0;
  if (pose === 'stomp'){
    const n = Math.max(0, t) * 3, step = Math.floor(n), fr = n - step, f = step % 2 ? 1 : -1;
    const up = Math.sin(Math.PI * fr), land = fr > 0.72 ? Math.sin(Math.PI * (fr - 0.72) / 0.28) : 0;
    for (const [i, d] of [[0, -1], [1, 1]]){
      const lifted = d === f;
      footUp[i] = lifted ? 0.17 * up : 0;
      handUp[i] = lifted ? -0.03 * up : 0.11 * up + 0.02; handFwd[i] = lifted ? 0.03 * up : -0.07 * up;
    }
    dy = -0.04 * land; sy = 1 - 0.05 * land; sx = 1 + 0.035 * land;
  } else if (pose === 'hop'){
    const u = clamp(t / 0.8, 0, 1);
    const pre = u < 0.14 ? 1 - u / 0.14 : 0, post = u > 0.86 ? (u - 0.86) / 0.14 : 0, flight = Math.sin(Math.PI * clamp((u - 0.1) / 0.8, 0, 1));
    const sqz = Math.max(pre, post);
    sy = 1 - 0.2 * sqz + 0.1 * flight; sx = 1 + 0.16 * sqz - 0.06 * flight; dy = -0.05 * sqz;
    footUp = [0.1 * flight, 0.1 * flight]; footSpread = 0.05 * flight;
    handUp = [0.3 * flight, 0.3 * flight]; hx = 0.36 + 0.07 * flight;
  } else if (pose === 'crouch'){
    crouch = clamp((t - 0.3) / 0.3, 0, 1);
    sy = 1 - 0.3 * crouch; sx = 1 + 0.1 * crouch; dy = -0.06 * crouch;
    handFwd = [-0.1, -0.1]; handUp = [-0.05, -0.05]; footSpread = 0.05;
  } else if (pose === 'side'){
    tilt = clamp(lean * 0.1, -0.3, 0.3); handUp = [0.05, 0.05];
  } else if (pose === 'cheer'){
    const b = Math.abs(Math.sin(t * 15)); dy = 0.03 * b; handUp = [0.5 + 0.06 * b, 0.5 + 0.06 * b]; hx = 0.4;
    sy = 1 + 0.03 * b;
  } else {                                                                                         /* 'stand': a slow breath, hands low */
    const b = Math.sin(t * 2.4 + 1); dy = 0.006 * b; sy = 1 + 0.012 * b;
  }
  root.position.set(rec.X, Math.max(0, rec.air), -rec.Z);
  root.scale.setScalar(rec.scale || 1);
  root.rotation.set(0, 0, -tilt); R.pivot.rotation.x = -(rec.rot || 0);
  const bodyY = 0.34 + dy * 0.8;
  m.body.position.y = bodyY; m.body.scale.set(sx, sy, sx);
  m.head.position.y = 0.74 + dy + (sy - 1) * 0.25; m.head.scale.set(1 + (sx - 1) * 0.6, 1 + (sy - 1) * 0.6, 1 + (sx - 1) * 0.6);
  m.head.rotation.z = headTilt;
  for (const [i, n, s] of [[0, 'handL', -1], [1, 'handR', 1]]){ const h = m[n]; h.position.set(s * (hx + (pose === 'hop' ? 0.04 : 0)), 0.36 + handUp[i] + dy * 0.5, handFwd[i]); h.scale.setScalar(1); }
  for (const [i, n, s] of [[0, 'footL', -1], [1, 'footR', 1]]){ const f = m[n]; f.position.set(s * (0.16 + footSpread), 0.075 + footUp[i], 0.03 - (footUp[i] > 0.01 ? 0.06 * (footUp[i] / 0.17) : 0)); f.scale.set(1 + (sx - 1) * 0.5, crouch ? 0.8 : 1, 1); f.rotation.x = -footUp[i] * 1.8; }
  void dt;
}
