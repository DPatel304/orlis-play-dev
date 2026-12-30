/* The cube character in 3D, from behind AND from the front: the same little character as the 2D one (src/toolbox/avatar-art.js, decision 0042), built from rounded boxes and spheres in code, soft and cute, no outlines.
   Its proportions are the 2D body's (BODY in avatar-art.js, all as fractions of the head's size, scaled so the whole character is 1 RH tall, hat excluded): a cube head about 1.25 times the body's width, a short boxy
   torso with no neck, straight block arms and legs, dark square feet. The face is the 2D face: tall oval eyes with a white shine, a smile or a grin (no cheeks: 0075). The four players are the four band colours
   (DEFAULT_PLAYER_FAVS in tracking/pose-shared.js) with a cap, a beanie or a bow (GENERIC in toolbox/crew.js), or nothing.

     const R = buildCharacter(LOOK, look)           look: { colour: 'sky', top: 'none' | 'cap' | 'beanie' | 'bow' (| 'crown' | 'flower' | 'ears'), face: { eyes, mouth }, extra }
     poseCharacter(R, LOOK, { X, Z, t, pose, air, scale, rot, turn }, dt, lean)
     faceTo(R, 'front' | 'back')                    a runner is seen from BEHIND by default (it runs away from the camera); 'front' turns it to face the viewer
   Poses: 'stand', 'run' (the stomp: 3 steps a second, on the same clock as the 2D one, avatar-art.js stompRig), 'jump' (a hop: t seconds into a 0.8 s hop), 'duck' (a crouch: depth (t - 0.3) / 0.3), 'lean' (a side
   step, tilted by `lean`) and 'cheer'. The old names the Run engine uses ('stomp', 'hop', 'crouch', 'side') work too. The runner stands with its feet at y = 0, faces -z, and is placed at (X, air, -Z).
   reach (in the third argument): both arms held out in front of him, 0..1, in 'stand' and 'lean'.
   Free it with disposeCharacter(R). Colours are palette names only. */
import * as THREE from 'three';
import { LP } from './toys.js';
import { col, shapes, disposeTree } from './geo.js';
import { litMaterial } from './gl.js';
import { normalizeLook } from '../toolbox/look.js';
import { wornOf, EYE_DROP } from '../toolbox/accessories.js';
import { wearParts } from './accessories3d.js';
import { clamp } from '../math.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/* the 2D body's numbers (avatar-art.js: head 0.46 x 0.42, torso 0.37 x 0.28, legs 0.19 long and 0.17 wide with a 0.03 gap, arms 0.255 long and 0.11 wide, a 0.07 hand, a 0.05 foot; all of the head's size S,
   the whole character 0.875 S) in RH: one S is 1 / 0.875 RH */
const U = 1 / 0.875;
export const PROPORTIONS = {
  head: { w: 0.46 * U, h: 0.42 * U, d: 0.5, r: 0.115 },
  body: { w: 0.37 * U, h: 0.28 * U, d: 0.3, r: 0.085 },
  leg: { w: 0.17 * U, len: 0.19 * U, gap: 0.03 * U, d: 0.2, top: 0.03 * U, foot: 0.06 },
  arm: { w: 0.11 * U, len: 0.255 * U, gap: 0.025 * U, d: 0.15, hand: 0.07 * U },
  height: 1
};
const P = PROPORTIONS;
const HIP = P.leg.len;                                        /* where the legs join the body (y) */
const BODY_Y = HIP + P.body.h / 2 - 0.012;                     /* the torso's middle */
const HEAD_Y = BODY_Y + P.body.h / 2 + P.head.h / 2 - 0.017;   /* the head's middle: the cube sits right on the torso (no neck) */
const SHOULDER = BODY_Y + P.body.h / 2 - 0.03;
const ARM_X = P.body.w / 2 + P.arm.gap + P.arm.w / 2;
const LEG_X = P.leg.gap / 2 + P.leg.w / 2;

export const POSES = ['stand', 'run', 'jump', 'duck', 'lean', 'cheer'];
export const ACCESSORIES = ['none', 'cap', 'beanie', 'bow'];
const ALIAS = { run: 'stomp', jump: 'hop', duck: 'crouch', lean: 'side' };

/* The accessory's colour, by palette name, FROM THE LOOK, the way the 2D character reads it (avatar-art.js resolve: the look's second colour, `outfitColour`; a white one, 'shade.card', becomes 'ui.go' so a hat
   never vanishes into a white body). Nothing is chosen here: change a look's colour in toolbox/look.js or toolbox/crew.js and both kits follow. A crown is gold, a flower white and ears the body's own, as in 2D. */
const FIXED = { crown: 'ui.gold', flower: 'shade.card', ears: null };
export function hatColour(look){
  const top = look && look.top;
  if (!top || top === 'none') return null;
  if (top in FIXED) return FIXED[top] || 'fav.' + normalizeLook(look).colour;
  if (!['cap', 'beanie', 'bow'].includes(top)) return null;
  const o = normalizeLook(look).outfitColour;
  return o === 'shade.card' ? 'ui.go' : o;
}

/* ---------- the face (the 2D face, avatar-art.js drawHead) ----------
   Seen from the front. 2D x runs to the right of the picture; the character faces -z, so a viewer in front has local +x on their left: fx() turns a 2D x into a local one. Sizes are of S (the 2D head's size),
   put into RH with U. The face sits a hair in front of the cube's front (z = -d / 2). */
const fx = (x) => -x * U;
const fy = (y) => y * U;
function faceParts(p, look, w, h, d){
  const ink = 'shade.ink', z0 = -d / 2, S = 1;
  const eyes = (look.face && look.face.eyes) || 'dot', mouth = (look.face && look.face.mouth) || 'smile';
  const hw = 0.46 * S, hh = 0.42 * S, er = 0.05 * S, ex = hw * 0.2, shift = -hw * 0.04;
  /* the eyes: tall ovals with a shine (dot, wide), arcs (happy, the winking eye), lines (sleepy) */
  for (const s of [-1, 1]){
    const cx = s * ex + shift, rx = er * 0.64, ry = er * 0.98;
    const wink = eyes === 'wink' && s > 0, happy = eyes === 'happy' || wink;
    if (happy){ p.add(shapes.torus(er * 0.85 * U, 0.007 * U, 6, 14, Math.PI * 0.7), p.tint(col(ink)), { x: fx(cx), y: fy(-er * 0.45), z: z0 - 0.002, rz: Math.PI / 2 - Math.PI * 0.35 }); continue; }
    if (eyes === 'sleepy'){ p.add(shapes.box(rx * 2 * U, 0.014 * U, 0.01), p.tint(col(ink)), { x: fx(cx), y: 0, z: z0 - 0.002 }); continue; }
    const k = eyes === 'wide' ? 1.3 : 1.2;
    p.sp(1, ink, { x: fx(cx), y: 0, z: z0 - 0.001, sx: rx * k * U, sy: ry * k * U, sz: 0.012 });
    p.sp(1, 'earth.snow', { x: fx(cx - rx * 0.3 * k), y: fy(ry * 0.34 * k), z: z0 - 0.01, sx: rx * 0.4 * k * U, sy: rx * 0.4 * k * U, sz: 0.006 });
  }
  /* the mouth */
  const my = -hh * 0.22, mx = shift;
  if (mouth === 'grin' || mouth === 'open'){
    const wd = (mouth === 'open' ? 0.075 : 0.065) * S, dp = (mouth === 'open' ? 0.08 : 0.05) * S;
    p.add(new THREE.CircleGeometry(1, 20, Math.PI, Math.PI), p.tint(col(ink)), { x: fx(mx), y: fy(my + 0.012 * S), z: z0 - 0.003, ry: Math.PI, sx: wd * U, sy: dp * U });
    p.sp(0.034 * U, 'touch.bubblegum', { x: fx(mx), y: fy(my + 0.012 * S - dp * 0.7), z: z0 - 0.006, sy: 0.55, sz: 0.25 });
  } else if (mouth === 'gasp' || mouth === 'o'){
    p.sp(1, ink, { x: fx(mx), y: fy(my - 0.015 * S), z: z0 - 0.002, sx: (mouth === 'o' ? 0.02 : 0.036) * U, sy: (mouth === 'o' ? 0.028 : 0.056) * U, sz: 0.012 });
  } else {                                                            /* smile (and the cat, tongue: the same smile) */
    p.add(shapes.torus(0.052 * U, 0.008 * U, 6, 16, Math.PI * 0.6), p.tint(col(ink)), { x: fx(mx), y: fy(my + 0.025 * S), z: z0 - 0.002, rz: -Math.PI / 2 - Math.PI * 0.3 });
    if (mouth === 'tongue') p.sp(0.018 * U, 'touch.bubblegum', { x: fx(mx - 0.008), y: fy(my - 0.02 * S), z: z0 - 0.006, sy: 1.2, sz: 0.3 });
  }
  /* no cheeks: the 3D face is the 2D face, and the 2D crew has none (decision 0075) */
  void h; void w;
}

/* the hat, on the head (its middle at y = 0): the 2D accessories */
function hatParts(p, look, w, h, d){
  const hat = hatColour(look);
  if (!hat) return;
  const top = h / 2;
  if (look.top === 'cap'){ p.sp(w * 0.54, hat, { y: top - 0.03, sy: 0.36, sx: 0.98, sz: 0.95 }); p.rb(w * 0.8, 0.04, d * 0.42, col(hat, 'shade'), { y: top - 0.03, z: -d * 0.55 }, 0.02); }
  else if (look.top === 'beanie'){ p.sp(w * 0.55, hat, { y: top - 0.04, sy: 0.55 }); p.rb(w * 0.98, 0.1, d * 0.98, col(hat, 'shade'), { y: top - 0.045 }, 0.05); p.sp(0.06, col(hat, 'light'), { y: top + w * 0.27 }); }
  else if (look.top === 'bow'){ for (const s of [-1, 1]) p.add(new THREE.ConeGeometry(0.15, 0.24, 8), p.tint(col(hat)), { x: s * 0.15 + w * 0.12, y: top + 0.05, z: 0.04, rz: s * Math.PI / 2 }); p.sp(0.07, hat, { x: w * 0.12, y: top + 0.05, z: 0.04 }); }
  else if (look.top === 'crown'){ for (let k = -1; k <= 1; k++) p.add(new THREE.ConeGeometry(0.07, 0.16, 6), p.tint(col(hat)), { x: k * 0.15, y: top + 0.07 }); p.rb(w * 0.55, 0.07, d * 0.5, hat, { y: top + 0.01 }, 0.03); }
  else if (look.top === 'flower'){ for (let k = 0; k < 5; k++) p.sp(0.045, hat, { x: w * 0.18 + Math.cos(k / 5 * TAU) * 0.07, y: top + 0.03 + Math.sin(k / 5 * TAU) * 0.07, z: 0.05 }); p.sp(0.04, 'ui.gold', { x: w * 0.18, y: top + 0.03, z: 0.06 }); }
  else if (look.top === 'ears'){ for (const s of [-1, 1]) p.rb(0.09, 0.22, 0.09, hat, { x: s * w * 0.22, y: top + 0.1 }, 0.04); }
}

/* where a worn item goes (accessories3d.js): the head and the torso, each about its own middle. The glasses sit EYE_DROP below the eyes, and the eyes are where the face puts them (faceParts) */
const HEAD_AT = { w: P.head.w, h: P.head.h, d: P.head.d, top: P.head.h / 2, front: -P.head.d / 2, back: P.head.d / 2,
  eyes: [1, -1].map(s => fx(s * -0.46 * 0.2 - 0.46 * 0.04)), gy: -EYE_DROP * U };
const BODY_AT = { w: P.body.w, h: P.body.h, d: P.body.d, top: P.body.h / 2, front: -P.body.d / 2, back: P.body.d / 2, bottom: -P.body.h / 2 };
/* what a built character depends on: a game rebuilds its Cubo when this changes (the colour, the old top, and what the child wears) */
export function lookKey(look){
  const w = wornOf(look);
  return JSON.stringify([look && look.colour, look && look.top, w ? [w.hat, w.face, w.neck, w.back] : null]);
}

/* Build a character. `style` is a look (LOOK in look.js; for the tint, the segments, the squish), `look` the player's look, `mats` an optional { lit } to share (the Run director gives each runner its own, so a ghost
   can fade alone); with none, the character makes its own and frees it in disposeCharacter. */
export function buildCharacter(style, look, mats = null){
  const L = look, body = 'fav.' + L.colour, shade = col(body, 'shade'), own = !mats;
  const lit = mats ? mats.lit : litMaterial(style);
  if (own) lit.userData.ghostable = true;
  const root = new THREE.Group(), turner = new THREE.Group(), pivot = new THREE.Group(), rig = new THREE.Group(), m = {};
  pivot.position.y = 0.5; rig.position.y = -0.5; root.add(turner); turner.add(pivot); pivot.add(rig);     /* (the pivot: a tumble turns the runner about its middle; the turner: which way it faces) */
  const mk = (name, parts, pos) => {
    const g = parts.build(), mesh = new THREE.Mesh(g, lit);
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.position.set(...pos);
    rig.add(mesh); m[name] = mesh; return mesh;
  };
  let p = new LP(style);
  p.rb(P.head.w, P.head.h, P.head.d, body, {}, P.head.r);
  /* what the child wears (0106, 0107): the same items as the 2D character (toolbox/accessories.js), each a small 3D model (accessories3d.js) merged into the head or the torso.
     A worn hat takes the place of the older built-in tops (cap, beanie, bow...), as one hat at a time */
  const wear = wornOf(L);
  if (!(wear && wear.hat)) hatParts(p, L, P.head.w, P.head.h, P.head.d);
  wearParts(p, wear, 'head', HEAD_AT);
  const head = mk('head', p, [0, HEAD_Y, 0]);
  /* the face, its own small mesh on the head, and the jump's face beside it: at the top of a jump the 2D character makes the wow face (figure.js
     FRAMES.jump: wide eyes, an open "oh"), so the 3D one swaps faces for the flight (look sheet, 2026-12-13) */
  const faceMesh = (lk) => { const q = new LP(style); faceParts(q, lk, P.head.w, P.head.h, P.head.d); const f = new THREE.Mesh(q.build(), lit); head.add(f); return f; };
  m.face = faceMesh(L);
  m.faceWow = faceMesh({ ...L, face: { ...(L.face || {}), eyes: 'wide', mouth: 'gasp' } }); m.faceWow.visible = false;
  p = new LP(style); p.rb(P.body.w, P.body.h, P.body.d, body, {}, P.body.r); wearParts(p, wear, 'body', BODY_AT); mk('body', p, [0, BODY_Y, 0]);
  /* arms: a block that hangs from the shoulder, the hand a pale cap on its FRONT half only (from behind the arm just ends in its own colour, as in 2D) */
  for (const [n, s] of [['armL', -1], ['armR', 1]]){
    p = new LP(style);
    const cy = (P.arm.w - P.arm.len) / 2, hand = P.arm.hand;
    p.rb(P.arm.w, P.arm.len, P.arm.d, s < 0 ? shade : body, { y: cy }, P.arm.w * 0.42);
    p.rb(P.arm.w * 0.98, hand, P.arm.d * 0.55, col(body, 'light'), { y: cy - P.arm.len / 2 + hand / 2 + 0.004, z: -P.arm.d * 0.3 }, hand * 0.4);
    mk(n, p, [s * ARM_X, SHOULDER, 0]);
  }
  /* legs: a block that hangs from the hip, in the shade tone, with a dark square foot (ink, as the 2D foot: avatar-art.js limb's INK) */
  for (const [n, s] of [['legL', -1], ['legR', 1]]){
    p = new LP(style);
    const top = P.leg.top, len = P.leg.len + top, cy = (top - P.leg.len) / 2;
    p.rb(P.leg.w, len, P.leg.d, shade, { y: cy }, P.leg.w * 0.4);
    p.rb(P.leg.w * 1.02, P.leg.foot, P.leg.d + 0.05, 'shade.ink', { y: -P.leg.len + P.leg.foot / 2, z: -0.025 }, P.leg.foot * 0.42);
    mk(n, p, [s * LEG_X, HIP, 0]);
  }
  return { root, turner, pivot, m, own, lit, key: lookKey(L), jig: { off: 0, offV: 0, sq: 0, sqV: 0 }, last: -1 };
}

/* turn a character to face the viewer ('front': the face and the hands show) or away ('back': a runner seen from behind, the default) */
export function faceTo(R, which){ R.turner.rotation.y = which === 'front' ? Math.PI : 0; return R; }

/* a second-order spring (the squish): follows `target`, overshoots and settles */
function spring(s, key, target, dt, k = 180, c = 11){
  const a = k * (target - s[key]) - c * s[key + 'V']; s[key + 'V'] += a * dt; s[key] += s[key + 'V'] * dt;
}

/* Pose a built character from { X, Z, t, pose, air, scale, rot, turn } and the engine's per-runner lean. dt: seconds since the last frame (the spring). */
export function poseCharacter(R, style, rec, dt, lean = 0){
  const { m, root } = R, sq = style.squish || 0;
  const t = rec.t || 0, pose = ALIAS[rec.pose] || rec.pose;
  let dy = 0, sy = 1, sx = 1, tilt = 0, footSpread = 0, legS = [1, 1], legSwing = [0, 0], armRot = [0, 0], armS = [1, 1], armFwd = [0, 0], wow = false, headDrop = 0, sink = 0;
  if (pose === 'stomp'){
    const n = Math.max(0, t) * 3, step = Math.floor(n), fr = n - step, f = step % 2 ? 1 : -1;          /* f: the foot that lifts (-1 left, +1 right) as in the 2D rig */
    const up = Math.sin(Math.PI * fr), land = fr > 0.72 ? Math.sin(Math.PI * (fr - 0.72) / 0.28) : 0;
    for (const [i, d] of [[0, -1], [1, 1]]){
      const lifted = d === f;
      legS[i] = lifted ? 1 - 0.5 * up : 1; legSwing[i] = lifted ? 0.45 * up : 0;
      armRot[i] = d * ((7 + 9 * (lifted ? 0.2 : 0.8 + 0.2 * up)) * DEG);
      armS[i] = lifted ? 1 - 0.05 * up : 1 - 0.38 * (0.45 + 0.55 * up);
      armFwd[i] = lifted ? 0.03 * up : -0.07 * up;
    }
    dy = -0.04 * land; sy = 1 - 0.05 * land; sx = 1 + 0.035 * land * (1 + sq);
  } else if (pose === 'hop'){
    const u = clamp(t / 0.8, 0, 1);
    const pre = u < 0.14 ? 1 - u / 0.14 : 0, post = u > 0.86 ? (u - 0.86) / 0.14 : 0, flight = Math.sin(Math.PI * clamp((u - 0.1) / 0.8, 0, 1));
    const sqz = Math.max(pre, post);
    sy = 1 - (0.2 + 0.1 * sq) * sqz + (0.1 + 0.06 * sq) * flight; sx = 1 + (0.16 + 0.08 * sq) * sqz - (0.06 + 0.03 * sq) * flight; dy = -0.05 * sqz;
    footSpread = 0.05 * flight;
    armRot = [-(0.3 + 2.2 * flight), 0.3 + 2.2 * flight]; legS = [1 - 0.15 * flight, 1 - 0.15 * flight];
    wow = flight > 0.5;                                                                           /* the wow face at the top, as in 2D */
  } else if (pose === 'crouch'){
    /* the 2D crouch (avatar-art.js RIGS.crouch): the legs shrink to about a third with the knees out, the body squashes a little, the head sinks
       between the shoulders and both arms go up over the head (look sheet, 2026-12-13: the 3D duck had its arms low and forward) */
    const crouch = clamp((t - 0.3) / 0.3, 0, 1);
    sy = 1 - 0.15 * crouch; sx = 1 + 0.08 * crouch; headDrop = 0.12 * crouch; sink = HIP * 0.62 * crouch;      /* (sink: the whole body goes down as far as the legs shrink, so the feet stay on the floor) */
    footSpread = 0.07 * crouch; legS = [1 - 0.62 * crouch, 1 - 0.62 * crouch];
    armRot = [-2.6 * crouch, 2.6 * crouch]; armS = [1, 1]; armFwd = [-0.4 * crouch, -0.4 * crouch];
  } else if (pose === 'side'){
    tilt = clamp(lean * 0.1, -0.3, 0.3); armRot = [-0.4, 0.4];
  } else if (pose === 'cheer'){
    const b = Math.abs(Math.sin(t * 15)); dy = 0.03 * b; armRot = [-2.5, 2.5];
    sy = 1 + 0.03 * b;
  } else {                                                                                         /* 'stand': a slow breath, arms low */
    const b = Math.sin(t * 2.4 + 1); dy = 0.006 * b; sy = 1 + 0.012 * b; armRot = [-0.06 + 0.04 * b, 0.06 - 0.04 * b];
  }
  /* the squish: the head follows the body late and wobbles */
  const J = R.jig; if (!(dt > 0 && dt < 0.2)) dt = 1 / 60;
  spring(J, 'off', -dy * 1.2 - (sy - 1) * 0.35, dt, 160, 9);
  const squ = Math.max(0, 1 - sy);
  spring(J, 'sq', squ, dt, 140, 8);
  /* placement */
  root.position.set(rec.X || 0, Math.max(0, rec.air || 0) - sink * (rec.scale || 1), -(rec.Z || 0));
  root.scale.setScalar(rec.scale || 1);
  root.rotation.set(0, 0, -tilt); R.pivot.rotation.x = -(rec.rot || 0);
  if (rec.turn != null) R.turner.rotation.y = rec.turn;
  const bsq = 1 + (J.sq - squ) * 0.4;
  m.body.position.y = BODY_Y + dy * 0.7; m.body.scale.set(sx * (1 + 0.15 * J.sq), sy * bsq, sx * (1 + 0.15 * J.sq));
  m.head.position.y = HEAD_Y + dy + J.off * 0.6 + (sy - 1) * 0.3; m.head.scale.set(1 + (sx - 1) * 0.8 + 0.1 * J.sq, 1 + (sy - 1) * 0.8 - 0.1 * J.sq, 1 + (sx - 1) * 0.8 + 0.1 * J.sq);
  m.head.rotation.z = -J.off * 1.5 + tilt * 0.4;
  m.head.position.y -= headDrop;
  m.faceWow.visible = wow; m.face.visible = !wow;
  for (const [i, n, s] of [[0, 'armL', -1], [1, 'armR', 1]]){
    const a = m[n]; a.position.set(s * ARM_X, SHOULDER + dy * 0.6, armFwd[i] * 0.3); a.rotation.set((rec.reach || 0) * Math.PI / 2, 0, armRot[i] * (1 - (rec.reach || 0))); a.scale.set(1, armS[i], 1);
  }
  for (const [i, n, s] of [[0, 'legL', -1], [1, 'legR', 1]]){
    const l = m[n]; l.position.set(s * (LEG_X + footSpread), HIP + dy * 0.2, 0.0); l.scale.set(1, legS[i], 1); l.rotation.x = legSwing[i];
  }
}

/* the Run engine's names for the same two calls (the art contract of src/games/types/run.js) */
export const buildRunner = buildCharacter;
export const poseRunner = poseCharacter;

/* the runner's ghost (the camera has lost them): faded */
export function setGhost(R, on){
  R.root.traverse((o) => { if (o.isMesh){ const mt = o.material; if (mt.userData.ghostable){ mt.opacity = on ? 0.75 : 1; mt.transparent = on; } } });
}

/* free a character (its geometries, and its material when it made it itself) */
export function disposeCharacter(R){
  if (!R || R.gone) return;
  R.gone = true;
  const keep = R.own ? null : R.lit;
  const seen = new Set();
  R.root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const m = o.material; if (!m || m === keep || seen.has(m)) return;
    seen.add(m); for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
    m.dispose();
  });
  if (R.root.parent) R.root.parent.remove(R.root);
}
void disposeTree;
