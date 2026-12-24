/* The cube kid: the shapes a child can make (Toy Works' wall holes, Dance Like Cubo's poses), how well a body matches one, where a body is drawn, and the
   cube kid drawn from it, with the stars it sees. Shared art: made for Toy Works, used by Dance Like Cubo too, and any game may use it through the kit
   (`CubeKid`), never copied into a game's folder (0140, the owner 2026-12-13: a game's code in its own folder, art shared).

   Angles follow mirror-cubo-math.js: degrees, 0 pointing straight down, +90 toward the screen's right, 180 straight up, -90 toward the screen's left; an arm is
   [upper, fore], a leg [thigh, shin]; "L" is the limb on the screen's left (the player's own left: the picture is mirrored). Only directions are compared, never
   lengths or where the child stands, so a small child and a grown-up fit the same hole, anywhere in their lane. */
import { limbAngles, angleDiff, visOf, SEEN } from '../games/labs/mirror-cubo-math.js';
import { L } from '../tracking/pose-shared.js';
import { color, tone } from '../games/assets/palette.js';

const TAU = Math.PI * 2;
/* ---------------------------------------------------------------------------------------------------------------------------------------------- the shapes */
export const STAND = { armL: [-10, -6], armR: [10, 6], legL: [-5, -3], legR: [5, 3], lean: 0 };
const SQUAT_L = [-62, 18], SQUAT_R = [62, -18];
/* Each shape: its move card (the family it teaches), the arms, and legs or lean only where the shape asks for them (a shape that leaves the legs out is not
   judged on them, and its hole has standing legs). Every shape is far from just standing there, so nobody fits by doing nothing. */
export const POSES = {
  'y':         { move: 'reach', armL: [-145, -145], armR: [145, 145] },
  't':         { move: 'reach', armL: [-90, -90],   armR: [90, 90] },
  'goal':      { move: 'reach', armL: [-90, -178],  armR: [90, 178] },
  'up-left':   { move: 'reach', armL: [-172, -175], armR: [45, 45] },
  'up-right':  { move: 'reach', armL: [-45, -45],   armR: [172, 175] },
  'lean-left': { move: 'lean',  armL: [-128, -128], armR: [-162, -165], lean: -18 },
  'lean-right':{ move: 'lean',  armL: [162, 165],   armR: [128, 128],   lean: 18 },
  'frog':      { move: 'squat', armL: [-90, -178],  armR: [90, 178],    legL: SQUAT_L, legR: SQUAT_R },
  'squat-t':   { move: 'squat', armL: [-90, -90],   armR: [90, 90],     legL: SQUAT_L, legR: SQUAT_R },
  'star':      { move: 'side',  armL: [-130, -130], armR: [130, 130],   legL: [-36, -36], legR: [36, 36] },
  'kick-left': { move: 'side',  armL: [-90, -90],   armR: [90, 90],     legL: [-48, -48], legR: [4, 2] },
  'kick-right':{ move: 'side',  armL: [-90, -90],   armR: [90, 90],     legL: [-4, -2],   legR: [48, 48] }
};
export const POSE_IDS = Object.keys(POSES);
export const posesFor = (move) => POSE_IDS.filter(id => POSES[id].move === move);
/* the full angles of a shape (standing legs and no lean where it leaves them out): what its hole is drawn from */
export function anglesOf(id){
  const p = POSES[id];
  return { armL: p.armL, armR: p.armR, legL: p.legL || STAND.legL, legR: p.legR || STAND.legR, lean: p.lean || 0 };
}

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the match */
/* Kind to children: an arm inside TOL degrees is a full match, and it falls to nothing over SPAN more (a leg: LEG_TOL and LEG_SPAN). A child fits when the mean of the parts judged is at
   least FIT and no part is under PART_MIN (so one arm flung anywhere does not pass on the other's strength). PERFECT is a sparkle, nothing more. */
export const MATCH = { TOL: 22, SPAN: 45, LEG_TOL: 10, LEG_SPAN: 30, LEAN_TOL: 9, LEAN_SPAN: 22, FIT: 66, PART_MIN: 50, PERFECT: 86 };
const pctOf = (err, tol, span) => Math.round(Math.max(0, Math.min(1, 1 - Math.max(0, err - tol) / span)) * 100);

/* The child's own angles from their landmarks, with the limbs the camera cannot see marked (null), and their lean. */
export function bodyAngles(lm){
  const a = limbAngles(lm), vis = (...ix) => ix.every(i => visOf(lm[i]) >= SEEN);
  return {
    armL: vis(L.L_SHOULDER, L.L_ELBOW, L.L_WRIST) ? [a.armL.upper, a.armL.fore] : null,
    armR: vis(L.R_SHOULDER, L.R_ELBOW, L.R_WRIST) ? [a.armR.upper, a.armR.fore] : null,
    legL: vis(L.L_HIP, L.L_KNEE, L.L_ANKLE) ? [a.legL.thigh, a.legL.shin] : null,
    legR: vis(L.R_HIP, L.R_KNEE, L.R_ANKLE) ? [a.legR.thigh, a.legR.shin] : null,
    lean: vis(L.L_SHOULDER, L.R_SHOULDER, L.L_HIP, L.R_HIP) ? a.lean : null
  };
}

/* How well a body (bodyAngles) fits a shape: per part 0..100 (null where it cannot be judged), the overall, and fit. Arms must both be seen to judge at all;
   legs only count where the shape asks for them and the camera sees them (a child whose feet are out of the picture is judged on the rest). */
export function matchShape(b, id){
  const p = POSES[id], parts = {};
  if (!b || !b.armL || !b.armR) return { parts, overall: null, fit: false, perfect: false, judged: 0 };
  const limb = (got, want, tol, span) => pctOf((angleDiff(got[0], want[0]) + angleDiff(got[1], want[1])) / 2, tol, span);
  parts.armL = limb(b.armL, p.armL, MATCH.TOL, MATCH.SPAN); parts.armR = limb(b.armR, p.armR, MATCH.TOL, MATCH.SPAN);
  /* (legs move through smaller angles than arms, so they are judged closer) */
  if (p.legL && b.legL) parts.legL = limb(b.legL, p.legL, MATCH.LEG_TOL, MATCH.LEG_SPAN);
  if (p.legR && b.legR) parts.legR = limb(b.legR, p.legR, MATCH.LEG_TOL, MATCH.LEG_SPAN);
  if (p.lean != null && b.lean != null) parts.lean = pctOf(angleDiff(b.lean, p.lean), MATCH.LEAN_TOL, MATCH.LEAN_SPAN);
  const v = Object.values(parts), overall = Math.round(v.reduce((s, x) => s + x, 0) / v.length);
  const fit = overall >= MATCH.FIT && v.every(x => x >= MATCH.PART_MIN);
  return { parts, overall, fit, perfect: fit && overall >= MATCH.PERFECT, judged: v.length };
}

/* ---------------------------------------------------------------------------------------------------------------------------------------------- a body in a lane */
/* The figure on the path is a chunky cube kid (the kit's character, in proportions that make a shape read from the sofa: long arms, a big head), built from
   angles alone, in torso lengths. A child is drawn from their own angles and the hole from the shape's, through the same function, so a perfect match puts
   the child exactly in the hole. */
export const BODY = { shoulderHalf: 0.5, hipHalf: 0.3, upper: 0.56, fore: 0.52, thigh: 0.55, shin: 0.52, neck: 0.1, head: 0.95, arm: 0.3, leg: 0.36 };
/* Joints in PIXELS: { shoulderL, elbowL, wristL, ..., hipL, kneeL, ankleL, ..., head: { x, y, size, tilt }, torso, lean (radians) }, the hips over x and the
   lower ankle on floorY. */
export function kidBody(ang, torso, x, floorY){
  const B = BODY, lean = (ang.lean || 0) * Math.PI / 180, at = (p, deg, len) => ({ x: p.x + Math.sin(deg * Math.PI / 180) * len * torso, y: p.y + Math.cos(deg * Math.PI / 180) * len * torso });
  const hip = { x: 0, y: 0 }, up = { x: Math.sin(lean), y: -Math.cos(lean) }, across = { x: Math.cos(lean), y: Math.sin(lean) };
  const top = { x: up.x * torso, y: up.y * torso };
  const side = (p, half, s) => ({ x: p.x + across.x * half * torso * s, y: p.y + across.y * half * torso * s });
  const j = { torso, lean };
  j.shoulderL = side(top, B.shoulderHalf, -1); j.shoulderR = side(top, B.shoulderHalf, 1);
  j.hipL = side(hip, B.hipHalf, -1); j.hipR = side(hip, B.hipHalf, 1);
  j.elbowL = at(j.shoulderL, ang.armL[0], B.upper); j.wristL = at(j.elbowL, ang.armL[1], B.fore);
  j.elbowR = at(j.shoulderR, ang.armR[0], B.upper); j.wristR = at(j.elbowR, ang.armR[1], B.fore);
  j.kneeL = at(j.hipL, ang.legL[0], B.thigh); j.ankleL = at(j.kneeL, ang.legL[1], B.shin);
  j.kneeR = at(j.hipR, ang.legR[0], B.thigh); j.ankleR = at(j.kneeR, ang.legR[1], B.shin);
  const hc = B.neck + B.head / 2;
  j.head = { x: top.x + up.x * hc * torso, y: top.y + up.y * hc * torso, size: B.head * torso, tilt: lean };
  const dx = x, dy = floorY - Math.max(j.ankleL.y, j.ankleR.y);
  for (const k of Object.keys(j)) if (j[k] && typeof j[k] === 'object'){ j[k].x += dx; j[k].y += dy; }
  return j;
}
/* how tall and wide the figure can get, in torsos (arms straight up; a T or a star), for sizing a lane */
export const REACH = { up: BODY.thigh + BODY.shin + 1 + BODY.upper + BODY.fore + 0.12, across: BODY.shoulderHalf * 2 + (BODY.upper + BODY.fore) * 2 + 0.3 };

/* The child's angles to draw with: what the camera sees, standing limbs for what it cannot (their figure never flails about on a guess). */
export function drawnAngles(b){
  return { armL: (b && b.armL) || STAND.armL, armR: (b && b.armR) || STAND.armR, legL: (b && b.legL) || STAND.legL, legR: (b && b.legR) || STAND.legR, lean: b && b.lean != null ? Math.max(-28, Math.min(28, b.lean)) : 0 };
}

/* a steady random for a planned round (the same seed, the same round) */
export function seededRandom(seed = 1){ let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }


/* ------------------------------------------------------------------------------------------------------------------ the cube kid */
/* j: kidBody's joints (pixels); col: the player's colour (a hex from PLAYER_COLORS, or a palette colour). */
export function drawKid(c, j, col){
  const T = j.torso, e = Math.max(1.5, T * 0.035), ink = color('shade.ink'), light = tone(col, 'light'), dark = tone(col, 'shade');
  const limb = (pts, w, fill) => {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
    c.strokeStyle = ink; c.lineWidth = w + e * 2; c.stroke(); c.strokeStyle = fill; c.lineWidth = w; c.stroke();
  };
  const unit = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };
  c.save();
  /* legs, each standing in a flat-soled robot boot: a rounded block a little wider than the leg, toes a touch outward, with a dark sole */
  for (const s of ['L', 'R']){
    const h = j['hip' + s], k = j['knee' + s], a = j['ankle' + s], out = s === 'L' ? -1 : 1;
    const up = unit(a, k);
    limb([h, k, { x: a.x + up.x * T * 0.1, y: a.y + up.y * T * 0.1 }], T * 0.36, dark);
    const bw = T * 0.5, bh = T * 0.22, bx = a.x - bw / 2 + out * T * 0.04, by = a.y - bh * 0.4;
    c.beginPath(); c.roundRect(bx, by, bw, bh, [bh * 0.5, bh * 0.5, bh * 0.18, bh * 0.18]);
    c.fillStyle = col; c.fill();
    c.save(); c.clip(); c.fillStyle = dark; c.fillRect(bx, by + bh * 0.72, bw, bh); c.restore();
    c.strokeStyle = ink; c.lineWidth = e * 1.3; c.stroke();
  }
  /* the torso: a rounded block, its right side in shade */
  const q = [j.shoulderL, j.shoulderR, j.hipR, j.hipL], r = T * 0.12;
  c.lineJoin = 'round';
  c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
  c.strokeStyle = ink; c.lineWidth = r * 2 + e * 2; c.stroke();
  c.strokeStyle = col; c.lineWidth = r * 2; c.stroke(); c.fillStyle = col; c.fill();
  c.save(); c.clip();
  c.fillStyle = dark; c.beginPath(); const m = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const a1 = m(j.shoulderL, j.shoulderR, 0.68), b1 = m(j.hipL, j.hipR, 0.68);
  c.moveTo(a1.x, a1.y - T); c.lineTo(a1.x + T * 2, a1.y - T); c.lineTo(b1.x + T * 2, b1.y + T); c.lineTo(b1.x, b1.y + T); c.closePath(); c.fill();
  c.restore();
  /* arms, with light cuffs for hands */
  for (const s of ['L', 'R']){
    const sh = j['shoulder' + s], el = j['elbow' + s], w = j['wrist' + s];
    limb([sh, el, w], T * 0.3, col);
    const d = unit(el, w), hx = w.x + d.x * T * 0.1, hy = w.y + d.y * T * 0.1;
    limb([{ x: w.x - d.x * T * 0.04, y: w.y - d.y * T * 0.04 }, { x: hx, y: hy }], T * 0.3, light);
  }
  /* the head: a cube, light on top, shade on the right, the tall oval eyes with their shine and a soft smile */
  const hd = j.head, hs = hd.size;
  c.save(); c.translate(hd.x, hd.y); c.rotate(hd.tilt || 0);
  c.beginPath(); c.roundRect(-hs / 2, -hs / 2, hs, hs, hs * 0.2); c.fillStyle = col; c.fill();
  c.save(); c.clip(); c.fillStyle = dark; c.fillRect(hs * 0.3, -hs, hs, hs * 2); c.fillStyle = light; c.fillRect(-hs, -hs / 2, hs * 2, hs * 0.14); c.restore();
  c.beginPath(); c.roundRect(-hs / 2, -hs / 2, hs, hs, hs * 0.2); c.strokeStyle = ink; c.lineWidth = e * 1.3; c.stroke();
  for (const sx of [-1, 1]){
    c.beginPath(); c.ellipse(sx * hs * 0.17 - hs * 0.04, hs * 0.0, hs * 0.07, hs * 0.11, 0, 0, TAU); c.fillStyle = ink; c.fill();
    c.beginPath(); c.arc(sx * hs * 0.17 - hs * 0.06, -hs * 0.04, hs * 0.025, 0, TAU); c.fillStyle = color('earth.snow'); c.fill();
  }
  c.beginPath(); c.arc(-hs * 0.04, hs * 0.13, hs * 0.12, Math.PI * 0.15, Math.PI * 0.85); c.strokeStyle = ink; c.lineWidth = e; c.lineCap = 'round'; c.stroke();
  c.restore();
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ stars */
export function star(c, x, y, r, r2 = r * 0.45){
  c.beginPath(); for (let q = 0; q < 10; q++){ const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? r2 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
}
/* little stars going round a head after a bump (funny, never a telling-off) */
export function dizzy(c, x, y, r, t, k){
  c.save(); c.globalAlpha = Math.min(1, k * 2);
  for (let i = 0; i < 3; i++){
    const a = t * 5 + i * TAU / 3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.35;
    c.fillStyle = color('ui.gold'); star(c, px, py, r * 0.28); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, r * 0.04); c.stroke();
  }
  c.restore();
}

/* Everything above as one object; the kit exports it as CubeKid (its names are short and common, so one object keeps them from clashing with the kit's own). */
export const CubeKid = { STAND, POSES, POSE_IDS, posesFor, anglesOf, MATCH, bodyAngles, matchShape, BODY, kidBody, REACH, drawnAngles, seededRandom, drawKid, star, dizzy };
