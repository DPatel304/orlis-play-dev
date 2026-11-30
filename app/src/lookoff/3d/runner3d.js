/* The runners in 3D: the cube character from behind, built from boxes and spheres in code. Two builds, one rig:
     'mitten' (style C): a cube head, a small body, FLOATING sphere hands and blocky feet near the body, no arms or legs (the chibi toy look), hull-outlined;
     'blocky' (style D): a rounded cube head on a rounded body with straight block arms and legs that pump and lift, squishy (a spring in the head, squash and stretch).
   Both stomp, hop (squash and stretch), crouch (duck), lean and cheer on the same clock as the 2D look: the engine hands `runner(c, P, x, Z, look, t, pose, air, scale)` a clock `t` where the stomp is 3 steps a second
   (src/ui/avatar-art.js `stompRig`: step = floor(3 t), the foot that lifts alternates, the arm opposite it goes up), a hop is `t` seconds into a 0.8 s hop, a crouch's depth is (t - 0.3) / 0.3.
   The runner stands with its feet at y = 0, faces -z (away from the camera: we see its back), is 1 RH tall (hat excluded). The accessories are the look's `top`: cap, beanie, bow (and a crown, ears, a flower). */
import * as THREE from 'three';
import { LP } from './toys.js';
import { col, smoothed } from './geo.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;

/* the hat colour (by palette name): not the body's own hue, or it would vanish into the head */
const HAT = { cap: ['touch.mint', 'touch.skyBlue'], beanie: ['touch.sunflower', 'touch.tangerine'], bow: ['touch.bubblegum', 'touch.grape'], crown: ['ui.gold', 'ui.gold'], flower: ['shade.card', 'shade.card'], ears: ['fav.sky', 'fav.sky'] };
const SAME = { cap: ['green', 'teal'], beanie: ['yellow', 'orange'], bow: ['pink', 'red', 'purple'] };
export function hatColour(top, colour){ const h = HAT[top]; if (!h) return null; return (SAME[top] || []).includes(colour) ? h[1] : h[0]; }

/* the head's flat features seen from behind: a pale ear disc each side, a swirl of hair-colour on the back */
function headParts(p, look, L, y, w, h, d){
  const base = 'fav.' + L.colour;
  p.rb(w, h, d, base, { y }, Math.min(w, h) * (look.toon ? 0.14 : 0.36));
  const c = 'fav.' + L.colour;
  /* flat, drawn-on features (seen from behind there is no face: a pale ear disc each side) */
  for (const s of [-1, 1]) p.add(new THREE.CircleGeometry(h * 0.17, 14), p.tint(col(c, 'light')), { x: s * (w / 2 + 0.004), y: y + h * 0.02, ry: s * Math.PI / 2 });
  const hat = hatColour(L.top, L.colour);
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

export function buildRunner(style, pl, mats){
  const L = pl, mit = style.runner === 'mitten', body = 'fav.' + L.colour, shade = col(body, 'shade');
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
  if (mit){
    /* head (with its hat), body, floating hands, floating feet */
    let p = new LP(style); headParts(p, style, L, 0, 0.68, 0.54, 0.6); mk('head', p, style.outline && style.outline.hero, [0, 0.74, 0]);
    p = new LP(style); p.rb(0.42, 0.32, 0.32, body, { y: 0 }, 0.1); mk('body', p, style.outline && style.outline.hero, [0, 0.34, 0]);
    for (const [n, s] of [['handL', -1], ['handR', 1]]){ p = new LP(style); p.sp(0.115, body, { sx: 1 }); mk(n, p, style.outline && style.outline.prop * 1.3, [s * 0.36, 0.36, 0]); }
    for (const [n, s] of [['footL', -1], ['footR', 1]]){ p = new LP(style); p.rb(0.22, 0.13, 0.3, shade, { y: 0 }, 0.05); mk(n, p, style.outline && style.outline.prop * 1.3, [s * 0.16, 0.075, 0.03]); }
  } else {
    let p = new LP(style); headParts(p, style, L, 0, 0.7, 0.58, 0.64); mk('head', p, null, [0, 0.72, 0]);
    p = new LP(style); p.rb(0.44, 0.32, 0.36, body, { y: 0 }, 0.13); mk('body', p, null, [0, 0.31, 0]);
    for (const [n, s] of [['armL', -1], ['armR', 1]]){ p = new LP(style); p.rb(0.15, 0.3, 0.17, body, { y: -0.15 }, 0.07); mk(n, p, null, [s * 0.3, 0.44, 0]); }
    for (const [n, s] of [['legL', -1], ['legR', 1]]){ p = new LP(style); p.rb(0.18, 0.2, 0.21, shade, { y: -0.1 }, 0.08); mk(n, p, null, [s * 0.11, 0.18, 0.01]); }
  }
  return { root, pivot, m, mit, key: JSON.stringify([L.colour, L.top]), jig: { off: 0, offV: 0, sq: 0, sqV: 0 }, last: -1 };
}

/* a second-order spring (the squish): follows `target`, overshoots and settles */
function spring(s, key, target, dt, k = 180, c = 11){
  const a = k * (target - s[key]) - c * s[key + 'V']; s[key + 'V'] += a * dt; s[key] += s[key + 'V'] * dt;
}

/* Pose a built runner from the engine's record { X, Z, t, pose, air, scale, look, alpha } and the engine's per-runner state (offV for a lean). dt: seconds since the last frame (the spring). */
export function poseRunner(R, style, rec, dt, lean = 0){
  const { m, root, mit } = R, sq = style.squish;
  const t = rec.t, pose = rec.pose === 'run' ? 'stomp' : rec.pose;
  let dy = 0, sy = 1, sx = 1, tilt = 0, hx = 0.36, handUp = [0, 0], handFwd = [0, 0], footUp = [0, 0], footSpread = 0, legS = [1, 1], armRot = [0, 0], armS = [1, 1], headTilt = 0, crouch = 0;
  if (pose === 'stomp'){
    const n = Math.max(0, t) * 3, step = Math.floor(n), fr = n - step, f = step % 2 ? 1 : -1;          /* f: the foot that lifts (-1 left, +1 right) as in the 2D rig */
    const up = Math.sin(Math.PI * fr), land = fr > 0.72 ? Math.sin(Math.PI * (fr - 0.72) / 0.28) : 0;
    for (const [i, d] of [[0, -1], [1, 1]]){
      const lifted = d === f;
      footUp[i] = lifted ? 0.17 * up : 0;
      legS[i] = lifted ? 1 - 0.5 * up : 1;
      handUp[i] = lifted ? -0.03 * up : 0.11 * up + 0.02; handFwd[i] = lifted ? 0.03 * up : -0.07 * up;
      armRot[i] = d * ((7 + 9 * (lifted ? 0.2 : 0.8 + 0.2 * up)) * Math.PI / 180);
      armS[i] = lifted ? 1 - 0.05 * up : 1 - 0.38 * (0.45 + 0.55 * up);
    }
    dy = -0.04 * land; sy = 1 - 0.05 * land; sx = 1 + 0.035 * land * (1 + sq);
  } else if (pose === 'hop'){
    const u = clamp(t / 0.8, 0, 1);
    const pre = u < 0.14 ? 1 - u / 0.14 : 0, post = u > 0.86 ? (u - 0.86) / 0.14 : 0, flight = Math.sin(Math.PI * clamp((u - 0.1) / 0.8, 0, 1));
    const sqz = Math.max(pre, post);
    sy = 1 - (0.2 + 0.1 * sq) * sqz + (0.1 + 0.06 * sq) * flight; sx = 1 + (0.16 + 0.08 * sq) * sqz - (0.06 + 0.03 * sq) * flight; dy = -0.05 * sqz;
    footUp = [0.1 * flight, 0.1 * flight]; footSpread = 0.05 * flight;
    handUp = [0.3 * flight, 0.3 * flight]; hx = 0.36 + 0.07 * flight;
    armRot = [-(0.3 + 2.2 * flight) , 0.3 + 2.2 * flight]; armS = [1, 1]; legS = [1 - 0.15 * flight, 1 - 0.15 * flight];
  } else if (pose === 'crouch'){
    crouch = clamp((t - 0.3) / 0.3, 0, 1);
    sy = 1 - 0.3 * crouch; sx = 1 + 0.1 * crouch; dy = -0.06 * crouch;
    handFwd = [-0.1, -0.1]; handUp = [-0.05, -0.05]; footSpread = 0.05; legS = [1 - 0.4 * crouch, 1 - 0.4 * crouch]; armRot = [0.5, -0.5]; armS = [0.8, 0.8];
  } else if (pose === 'side'){
    tilt = clamp(lean * 0.1, -0.3, 0.3); armRot = [-0.4, 0.4]; handUp = [0.05, 0.05];
  } else if (pose === 'cheer'){
    const b = Math.abs(Math.sin(t * 15)); dy = 0.03 * b; handUp = [0.5 + 0.06 * b, 0.5 + 0.06 * b]; armRot = [-2.5, 2.5]; armS = [1, 1]; hx = 0.4;
    sy = 1 + 0.03 * b;
  } else {                                                                                         /* 'stand': a slow breath, hands low */
    const b = Math.sin(t * 2.4 + 1); dy = 0.006 * b; sy = 1 + 0.012 * b; armRot = [-0.06 + 0.04 * b, 0.06 - 0.04 * b];
  }
  /* the squish: the head follows the body late and wobbles (D) */
  const J = R.jig; if (!(dt > 0 && dt < 0.2)) dt = 1 / 60;
  spring(J, 'off', -dy * 1.2 - (sy - 1) * 0.35, dt, 160, 9);
  const squ = Math.max(0, 1 - sy);
  spring(J, 'sq', squ, dt, 140, 8);
  /* placement */
  root.position.set(rec.X, Math.max(0, rec.air), -rec.Z);
  root.scale.setScalar(rec.scale || 1);
  root.rotation.set(0, 0, -tilt); R.pivot.rotation.x = -(rec.rot || 0);
  if (mit){
    const bodyY = 0.34 + dy * 0.8;
    m.body.position.y = bodyY; m.body.scale.set(sx, sy, sx);
    m.head.position.y = 0.74 + dy + (sy - 1) * 0.25; m.head.scale.set(1 + (sx - 1) * 0.6, 1 + (sy - 1) * 0.6, 1 + (sx - 1) * 0.6);
    m.head.rotation.z = headTilt;
    for (const [i, n, s] of [[0, 'handL', -1], [1, 'handR', 1]]){ const h = m[n]; h.position.set(s * (hx + (pose === 'hop' ? 0.04 : 0)), 0.36 + handUp[i] + dy * 0.5, handFwd[i] + (pose === 'crouch' ? 0 : 0)); h.scale.setScalar(1); }
    for (const [i, n, s] of [[0, 'footL', -1], [1, 'footR', 1]]){ const f = m[n]; f.position.set(s * (0.16 + footSpread), 0.075 + footUp[i], 0.03 - (footUp[i] > 0.01 ? 0.06 * (footUp[i] / 0.17) : 0)); f.scale.set(1 + (sx - 1) * 0.5, crouch ? 0.8 : 1, 1); f.rotation.x = -footUp[i] * 1.8; }
  } else {
    const bodyY = 0.31 + dy * 0.7, bsq = 1 + (J.sq - squ) * 0.4;
    m.body.position.y = bodyY; m.body.scale.set(sx * (1 + 0.15 * (J.sq)), sy * bsq, sx * (1 + 0.15 * J.sq));
    m.head.position.y = 0.72 + dy + J.off * 0.6 + (sy - 1) * 0.3; m.head.scale.set(1 + (sx - 1) * 0.8 + 0.1 * J.sq, 1 + (sy - 1) * 0.8 - 0.1 * J.sq, 1 + (sx - 1) * 0.8 + 0.1 * J.sq);
    m.head.rotation.z = -J.off * 1.5 + tilt * 0.4;
    for (const [i, n, s] of [[0, 'armL', -1], [1, 'armR', 1]]){
      const a = m[n]; a.position.set(s * 0.3, 0.44 + dy * 0.6, handFwd[i] * 0.3); a.rotation.z = armRot[i] * (s < 0 ? 1 : 1); a.scale.set(1, armS[i], 1);
      if (pose === 'stomp') a.rotation.z = armRot[i];
    }
    for (const [i, n, s] of [[0, 'legL', -1], [1, 'legR', 1]]){ const l = m[n]; l.position.set(s * (0.11 + footSpread), 0.18 + dy * 0.2 + (pose === 'stomp' ? 0.0 : 0), 0.01); l.scale.set(1, legS[i], 1); l.position.y += footUp[i] * 0.5; }
  }
}

/* the runner's ghost (the camera has lost them): faded */
export function setGhost(R, on){
  R.root.traverse((o) => { if (o.isMesh){ const mt = o.material; if (mt.userData.ghostable){ mt.opacity = on ? 0.35 : 1; mt.transparent = on; } } });
}
