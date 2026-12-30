/* The cube kid: the shapes a child can make (Toy Works' wall holes, Dance Like Cubo's poses), how well a body matches one, where a body is drawn, and the
   cube kid drawn from it, with the stars it sees. Shared art: made for Toy Works, used by Dance Like Cubo too, and any game may use it through the kit
   (`CubeKid`), never copied into a game's folder (0140, the owner 2026-12-13: a game's code in its own folder, art shared).

   Angles follow mirror-cubo-math.js: degrees, 0 pointing straight down, +90 toward the screen's right, 180 straight up, -90 toward the screen's left; an arm is
   [upper, fore], a leg [thigh, shin]; "L" is the limb on the screen's left (the player's own left: the picture is mirrored). Only directions are compared, never
   lengths or where the child stands, so a small child and a grown-up fit the same hole, anywhere in their lane. */
import { limbAngles, angleDiff, visOf, SEEN } from '../games/labs/mirror-cubo-math.js';
import { L } from '../tracking/pose-shared.js';
import { color } from '../games/assets/palette.js';
import { BODY as CUBO, jointed } from './avatar-art.js';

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
/* The figure is Cubo himself (avatar-art.js: his very proportions, 0236), built from angles alone. A child is drawn from their own angles and the
   hole from the shape's, through the same function, so a perfect match puts the child exactly in the hole. Everything is in torsos, the unit the games size their lanes by: a figure stands TALL of them. */
const TALL = 3.12, K = TALL / CUBO.tot, HAND = CUBO.hand / 2 * K, LEG = CUBO.legLen / 2 * K;
export const BODY = { shoulderHalf: (CUBO.bw / 2 + CUBO.armGap + CUBO.armW / 2) * K, shoulderDrop: CUBO.armW / 2 * K, hipHalf: (CUBO.legGap + CUBO.legW) / 2 * K, trunk: CUBO.bh * K, head: 0.46 * K, headH: 0.42 * K, neck: -0.015 * K,
  upper: CUBO.elbow * K, fore: (CUBO.armLen - CUBO.armW / 2 - CUBO.elbow) * K - HAND, thigh: LEG, shin: LEG };
/* Joints in PIXELS: { shoulderL, elbowL, wristL, ..., hipL, kneeL, ankleL (the sole), ..., head: { x, y (its middle), size (its width), h, tilt }, torso, S (Cubo's own size),
   lean (radians) }, the hips over x and the lower sole on floorY. */
export function kidBody(ang, torso, x, floorY){
  const B = BODY, lean = (ang.lean || 0) * Math.PI / 180, at = (p, deg, len) => ({ x: p.x + Math.sin(deg * Math.PI / 180) * len * torso, y: p.y + Math.cos(deg * Math.PI / 180) * len * torso });
  /* a point on the body: across and up from the middle of the hips, turned with the lean */
  const on = (ax, up) => ({ x: (Math.cos(lean) * ax + Math.sin(lean) * up) * torso, y: (Math.sin(lean) * ax - Math.cos(lean) * up) * torso });
  const j = { torso, lean, S: K * torso }, sh = B.trunk - B.shoulderDrop;
  j.shoulderL = on(-B.shoulderHalf, sh); j.shoulderR = on(B.shoulderHalf, sh);
  j.hipL = on(-B.hipHalf, 0); j.hipR = on(B.hipHalf, 0);
  j.elbowL = at(j.shoulderL, ang.armL[0], B.upper); j.wristL = at(j.elbowL, ang.armL[1], B.fore);
  j.elbowR = at(j.shoulderR, ang.armR[0], B.upper); j.wristR = at(j.elbowR, ang.armR[1], B.fore);
  j.kneeL = at(j.hipL, ang.legL[0], B.thigh); j.ankleL = at(j.kneeL, ang.legL[1], B.shin);
  j.kneeR = at(j.hipR, ang.legR[0], B.thigh); j.ankleR = at(j.kneeR, ang.legR[1], B.shin);
  j.head = { ...on(0, B.trunk + B.neck + B.headH / 2), size: B.head * torso, h: B.headH * torso, tilt: lean };
  const dx = x, dy = floorY - Math.max(j.ankleL.y, j.ankleR.y);
  for (const k of Object.keys(j)) if (j[k] && typeof j[k] === 'object'){ j[k].x += dx; j[k].y += dy; }
  return j;
}
/* how tall and wide the figure can get, in torsos (arms straight up; a T, and a little more for a lean), for sizing a lane */
export const REACH = { up: Math.max(TALL, BODY.thigh + BODY.shin + BODY.trunk - BODY.shoulderDrop + BODY.upper + BODY.fore + HAND) + 0.1, across: (BODY.shoulderHalf + BODY.upper + BODY.fore + HAND) * 2 + 0.45 };

/* The child's angles to draw with: what the camera sees, standing limbs for what it cannot (their figure never flails about on a guess). */
export function drawnAngles(b){
  return { armL: (b && b.armL) || STAND.armL, armR: (b && b.armR) || STAND.armR, legL: (b && b.legL) || STAND.legL, legR: (b && b.legR) || STAND.legR, lean: b && b.lean != null ? Math.max(-28, Math.min(28, b.lean)) : 0 };
}

/* a steady random for a planned round (the same seed, the same round) */
export function seededRandom(seed = 1){ let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }


/* ------------------------------------------------------------------------------------------------------------------ the cube kid */
/* j: kidBody's joints (pixels); col: the player's colour (a hex from PLAYER_COLORS, or a palette colour); bare: no paper edge (a shape to cut out). */
export const drawKid = (c, j, col, bare = false) => jointed(c, j, col, { bare });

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
/* a shape as 2D Cubo's own pose (avatar-art.js cuboFigure): Cubo beside the loading screen's window makes it too */
const figureOf = ({ armL, armR, legL = STAND.legL, legR = STAND.legR, lean = 0 }) => ({ of: 'stand', arms: [armL, armR], legs: [legL, legR], rot: lean * Math.PI / 180 });
export const CubeKid = { figureOf, STAND, POSES, POSE_IDS, posesFor, anglesOf, MATCH, bodyAngles, matchShape, BODY, kidBody, REACH, drawnAngles, seededRandom, drawKid, star, dizzy };
