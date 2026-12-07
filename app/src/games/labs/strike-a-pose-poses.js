/* Strike a Pose (LABS): the numbers. The shapes, how well a child's body matches one, where a body is drawn in a lane, and the round's plan (the walls, the
   surprises, the rests) with the pacing checker's timeline made from it. No drawing and no browser, so every part is tested alone (test/strike-a-pose.test.mjs).

   Angles follow mirror-cubo-math.js: degrees, 0 pointing straight down, +90 toward the screen's right, 180 straight up, -90 toward the screen's left; an arm is
   [upper, fore], a leg [thigh, shin]; "L" is the limb on the screen's left (the player's own left: the picture is mirrored). Only directions are compared, never
   lengths or where the child stands, so a small child and a grown-up fit the same hole, anywhere in their lane. */
import { limbAngles, angleDiff, visOf, SEEN } from './mirror-cubo-math.js';
import { L } from '../../tracking/pose-shared.js';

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

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the round */
/* A 3:00 round (0070), planned, not rolled: the zones, the walls on a steady beat, the surprises at their times; only WHICH shape of a family comes is random.
     0:00  Warm-up: reach shapes only (Y, T, goal posts, one arm up)                      the first 20 s teach the main move only
     0:28  Lean: banana shapes join (new move at 0:30)
     0:56  Rest: Bubble break. Big bubbles drift up the lanes; nothing to fit
     1:16  Squat: frog shapes join (new move at 1:18)
     1:44  Side: star and kick shapes join (new move at 1:50)
     2:10  Rest: Bubble break again
     2:30  Golden walls (a set piece: every wall is gold and worth two)
     2:40  Last bit! Walls come faster, every shape; the celebration runs to the end
   A wall takes APPROACH seconds from the far end of the path to the child; its cue (the hole lights up, a whoosh) is CUE seconds before it arrives. */
export const ROUND = 180, APPROACH = 3.4, CUE = 2, EVERY = 4, FAST = 3, BUBBLE_EVERY = 2.5;
export const ZONES = [
  { id: 'warm',   t0: 0,   t1: 28,  kind: 'zone',     energy: 'warm',   moves: ['reach'] },
  { id: 'lean',   t0: 28,  t1: 56,  kind: 'zone',     energy: 'build',  moves: ['lean', 'reach'] },
  { id: 'rest1',  t0: 56,  t1: 76,  kind: 'rest',     energy: 'rest',   moves: [] },
  { id: 'squat',  t0: 76,  t1: 104, kind: 'zone',     energy: 'build',  moves: ['squat', 'reach', 'lean'] },
  { id: 'side',   t0: 104, t1: 130, kind: 'zone',     energy: 'peak',   moves: ['side', 'squat', 'reach', 'lean'] },
  { id: 'rest2',  t0: 130, t1: 150, kind: 'rest',     energy: 'rest',   moves: [] },
  { id: 'gold',   t0: 150, t1: 160, kind: 'setpiece', energy: 'peak',   moves: ['reach', 'lean', 'squat', 'side'], gold: true, main: true },
  { id: 'finale', t0: 160, t1: 180, kind: 'finale',   energy: 'finale', moves: ['reach', 'lean', 'squat', 'side'] }
];
export const zoneAt = (t) => ZONES.find(z => t >= z.t0 && t < z.t1) || ZONES[ZONES.length - 1];
/* the first wall of each new family: the new move comes in on it (its card, a big moment) */
export const NEW_MOVE_AT = { lean: 33, squat: 80, side: 112 };
/* when the walls arrive: on a steady beat of EVERY seconds through the zones (none in the rests), the set piece's two, then every FAST seconds in the finale */
export const BEATS = [];
for (let t = 5; t < 56; t += EVERY) BEATS.push(t);
for (let t = 80; t < 130; t += EVERY) BEATS.push(t);
BEATS.push(152, 156);
for (let t = 160; t <= ROUND - 1.5; t += FAST) BEATS.push(t);
/* the surprises, about every 12 s: on a wall (peek: a friendly animal peeks through the hole as it comes; golden: worth two, sparkling; wobble: a jelly wall) or in a rest
   (a rainbow bubble). The zone and set-piece starts are surprises too. */
export const SURPRISES = [
  { t: 15, kind: 'peek' }, { t: 27, kind: 'golden' }, { t: 39, kind: 'wobble' }, { t: 51, kind: 'peek' },
  { t: 62, kind: 'rainbow' }, { t: 74, kind: 'rainbow' },
  { t: 86, kind: 'golden' }, { t: 98, kind: 'wobble' }, { t: 122, kind: 'peek' },
  { t: 136, kind: 'rainbow' },
  { t: 150, kind: 'goldrush' }, { t: 160, kind: 'lastbit' }, { t: 170, kind: 'peek' }
];
export const WALL_SURPRISES = new Set(['peek', 'golden', 'wobble']);
export const PEEKERS = ['duck', 'bunny', 'frog', 'penguin', 'cat'];

/* The walls of a round: { t (arrival), id (shape), move, gold, peek, wobble, cue }. rnd: a 0..1 random source (Math.random in play, seeded in tests). */
export function planWalls(rnd = Math.random){
  const walls = [];
  let last = null; const seen = new Set(['reach']);
  const pick = (moves, want) => {
    const fam = want || moves[Math.floor(rnd() * moves.length)];
    const ids = posesFor(fam).filter(id => id !== last);
    const id = ids[Math.floor(rnd() * ids.length)];
    last = id; return id;
  };
  for (const t of BEATS){
    const z = zoneAt(t);
    /* only families already taught, plus a new one from its first wall on */
    const fresh = Object.entries(NEW_MOVE_AT).find(([, at]) => Math.abs(at - t) < 1e-6);
    const allowed = z.moves.filter(m => seen.has(m));
    const want = fresh ? fresh[0] : null;
    const id = pick(allowed.length ? allowed : ['reach'], want);
    seen.add(POSES[id].move);
    walls.push({ t, id, move: POSES[id].move, gold: !!z.gold, peek: null, wobble: false, fresh: !!want, surprise: want ? 'newshape' : null, cue: Math.round((t - CUE) * 100) / 100 });
  }
  /* the wall surprises go on the wall nearest their time + the time it takes to see it coming */
  for (const s of SURPRISES){
    if (!WALL_SURPRISES.has(s.kind)) continue;
    let best = null;
    for (const w of walls) if (!w.gold && !w.peek && !w.wobble && !w.fresh && !w.surprise && (!best || Math.abs(w.t - CUE - s.t) < Math.abs(best.t - CUE - s.t))) best = w;
    if (!best) continue;
    if (s.kind === 'golden') best.gold = true;
    else if (s.kind === 'wobble') best.wobble = true;
    else best.peek = PEEKERS[Math.floor(rnd() * PEEKERS.length)];
    best.surprise = s.kind;
  }
  return walls;
}

/* The pacing checker's timeline (src/games/pacing.js; `node tools/pacing-check.mjs strike-a-pose`), made from the same plan the game runs.
   Fitting a hole IS the main move's ask, so every wall is an 'action' for its family's move with its cue CUE seconds ahead; the wall surprises count when the
   wall can be seen coming (CUE before it arrives); in a rest a bubble drifts up every BUBBLE_EVERY seconds ('busy': something to watch, no move asked). */
export function timeline(walls = planWalls(seededRandom(7))){
  const moments = [], cues = [];
  for (const w of walls){ moments.push({ t: w.t, move: w.move, kind: 'action' }); cues.push({ t: w.cue, move: w.move }); if (w.surprise) moments.push({ t: Math.round((w.t - CUE) * 100) / 100, move: w.surprise, kind: 'surprise' }); }
  for (const s of SURPRISES) if (!WALL_SURPRISES.has(s.kind)) moments.push({ t: s.t, move: s.kind, kind: 'surprise' });
  for (const z of ZONES) if (z.kind === 'rest') for (let t = z.t0 + 1.5; t < z.t1; t += BUBBLE_EVERY) moments.push({ t, move: 'bubble', kind: 'busy', dur: 1 });
  moments.push({ t: ROUND - 2, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, zones: ZONES.map(({ id, t0, t1, kind, energy, main }) => ({ id, t0, t1, kind, energy, ...(main != null ? { main } : {}) })), moments, moves: { main: 'reach', extra: ['lean', 'squat', 'side'] }, cues };
}

/* a small seeded random source (for the timeline and the tests: the same plan every time) */
export function seededRandom(seed = 1){ let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
