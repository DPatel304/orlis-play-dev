/* Dance Like Cubo: the numbers. The turns of a round (which pose, the surprises), Cubo's dances, how well a body matches a pose, and the pacing checker's timeline made
   from the same plan. No drawing and no browser, so every part is tested alone (test/mirror-me.test.mjs).

   Angles are the kit's CubeKid's (from mirror-cubo-math.js): degrees, 0 straight down, +90 toward the screen's right, 180 straight up; an arm is [upper, fore],
   a leg [thigh, shin]. The children see themselves mirrored, so copying Cubo as he looks on screen is copying him as a mirror would. Only directions are
   compared, never sizes or places, so a small child copies as well as a grown-up. */
import { angleDiff, CubeKid } from '../../../kit/index.js';
const { POSES, STAND, MATCH, anglesOf, seededRandom } = CubeKid;

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the round */
/* A turn is TURN seconds, four bars of the song: Cubo dances, freezes in a pose DANCE seconds in (the music stops), everyone copies it for COPY seconds, and the
   music comes back with the stars. Nine turns fill 0:00-1:12. The finale (1:12-1:27) never stops the music: a new pose every FAST seconds. Then everyone dances. */
export const ROUND = 90, TURN = 8, DANCE = 4, COPY = 3, TURNS = 9, FINALE = 72, FAST = 3, FINALE_POSES = 5;
/* a child's best match counts from a moment after the freeze (time to see it) up to the judging */
export const SETTLE = 0.5;
/* and it must be held this long (s), so a dance that happens to pass through the pose is no copy */
export const HOLD = 0.35;
export const ZONES = [
  { id: 'warm',   t0: 0,  t1: 25, kind: 'zone',   energy: 'warm' },
  { id: 'build',  t0: 25, t1: 50, kind: 'zone',   energy: 'build' },
  { id: 'peak',   t0: 50, t1: 75, kind: 'zone',   energy: 'peak' },
  { id: 'finale', t0: 75, t1: 90, kind: 'finale', energy: 'finale' }
];

/* Cubo's poses (Strike a Pose's shapes, plus a few of its own): a family each, so the pacing timeline knows what is asked */
export const CUBO_POSES = {
  ...Object.fromEntries(Object.keys(POSES).map(id => [id, { ...anglesOf(id), move: POSES[id].move }])),
  'teapot':   { armL: [-35, 55], armR: [125, 150], legL: STAND.legL, legR: STAND.legR, lean: 14, move: 'lean' },
  'superhero':{ armL: [-50, -50], armR: [170, 176], legL: STAND.legL, legR: STAND.legR, lean: 0, move: 'reach' },
  'wave':     { armL: [-10, -6], armR: [150, 120], legL: STAND.legL, legR: STAND.legR, lean: 0, move: 'reach' },
  'robot':    { armL: [-90, 180], armR: [90, 0], legL: STAND.legL, legR: STAND.legR, lean: 0, move: 'reach' }
};

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the dances */
/* Each dance is a shape and its other half (the same shape mirrored when none is given), one on each beat. */
const flip = (p) => ({ armL: p.armR.map(a => -a), armR: p.armL.map(a => -a), lean: -(p.lean || 0) });
const D = (a, b = flip(a)) => [a, b];
export const DANCES = {
  sway:  D({ armL: [-160, -175], armR: [120, 150], lean: 9 }),
  disco: D({ armL: [-50, 30], armR: [140, 140], lean: -7 }),
  pump:  D({ armL: [-85, -170], armR: [85, 170] }, { armL: [-60, -100], armR: [60, 100] }),
  wave:  D({ armL: [-115, -75], armR: [65, 105], lean: 5 }),
  robot: D({ armL: [-90, -170], armR: [90, 10] }),
  swing: D({ armL: [-75, -40], armR: [-20, -45], lean: 8 })
};
const DANCE_IDS = Object.keys(DANCES);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const mixPose = (a, b, k) => ({ armL: mix(a.armL, b.armL, k), armR: mix(a.armR, b.armR, k), legL: mix(a.legL, b.legL, k), legR: mix(a.legR, b.legR, k), lean: a.lean + (b.lean - a.lean) * k });
/* Cubo's whole body n beats into the song: he reaches each beat's shape a little after it lands, and his knees dip on it */
export function danceAt(id, n){
  const beat = Math.floor(n), half = DANCES[id], u = Math.min(1, (n - beat) * 1.7), k = u * u * (3 - 2 * u), at = (b) => fullPose(half[((b % 2) + 2) % 2]);
  const dip = 4 + 20 * Math.sin(Math.min(1, (n - beat) * 1.4) * Math.PI);
  return { ...mixPose(at(beat - 1), at(beat), k), legL: [-dip, dip * 0.6], legR: [dip, -dip * 0.6] };
}

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the plan */
/* The surprises (about every 12 s) */
export const SURPRISES = [
  { t: 10, kind: 'leap' },          /* a great leap in the middle of the dance */
  { t: 20, kind: 'golden' },        /* turn 2: a copy is worth two */
  { t: 33, kind: 'trick' },         /* turn 4: Cubo freezes, and it was only a trick */
  { t: 44, kind: 'wobbly' },        /* turn 5: everyone goes funhouse for the copy */
  { t: 55, kind: 'golden' },        /* golden from here on */
  { t: 65, kind: 'topple' },        /* turn 8: Cubo dances so hard he topples over, and springs up again */
  { t: 72, kind: 'all-together' },  /* the finale */
  { t: 87, kind: 'celebrate' }      /* everyone dances */
];
export const TRICK = 0.8, TOPPLE = 2.2, LEAP = 0.9;   /* how long each lasts (s) */

/* The poses by turn: reach shapes while the main move is taught, a lean from turn 4; the finale brings in the leg-out shapes. */
const BY_TURN = [['y'], ['up-right', 'up-left'], ['t', 'superhero'], ['robot', 'wave'], ['lean-left', 'lean-right'], ['goal'], ['superhero', 'up-left'], ['teapot'], ['robot', 'goal']];
const FINALE_BY_STEP = [['star'], ['kick-left', 'kick-right'], ['y', 'superhero'], ['lean-left', 'lean-right', 'teapot'], ['star']];

/* The steps of a round: { k, t0 (the dance starts), snap (the freeze), judge, pose, dance, golden, wobbly, finale, move }. rnd: a 0..1 random source
   (Math.random in play, seeded in tests). */
export function planRound(rnd = Math.random){
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length], first = Math.floor(rnd() * DANCE_IDS.length);
  const step = (k, t0, dance, copy, pose, o) => ({ k, t0, snap: t0 + dance, judge: t0 + dance + copy, pose, dance: DANCE_IDS[(first + k) % DANCE_IDS.length], move: CUBO_POSES[pose].move, ...o });
  return [
    ...BY_TURN.map((p, k) => step(k, k * TURN, DANCE, COPY, pick(p), { golden: k === 2 || k >= 7, wobbly: k === 5, finale: false })),
    ...FINALE_BY_STEP.map((p, j) => step(TURNS + j, FINALE + j * FAST, 0, FAST, pick(p), { golden: true, wobbly: false, finale: true }))
  ];
}

/* The pacing checker's timeline (src/games/pacing.js; `node tools/pacing-check.mjs mirror-me`), from the same plan the game runs. The freeze and the judging are
   each an action, cued two seconds ahead by the dance; the round has no rests (0079). */
export function timeline(steps = planRound(seededRandom(7))){
  const moments = [], cues = [];
  const act = (t, move) => { moments.push({ t, move, kind: 'action' }); cues.push({ t: t - 2, move }); };
  for (const s of steps){ if (!s.finale) act(s.snap, s.move); act(s.judge, s.move); }
  for (const s of SURPRISES) moments.push({ t: s.t, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: ['lean', 'side'] }, cues };
}

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the pose */
/* Legs and a lean count in a pose only when it really uses them (a leg well away from standing, a lean of more than LEAN_MIN degrees), so nobody is marked
   down for how they happen to stand. */
const LEG_MIN = 20, LEAN_MIN = 8;
const legUsed = (leg, stand) => leg && (angleDiff(leg[0], stand[0]) > LEG_MIN || angleDiff(leg[1], stand[1]) > LEG_MIN);

/* Cubo's pose by name: { armL, armR, legL?, legR?, lean? } (legs and lean only where it asks for them) */
export function cuboPose(id){
  const a = CUBO_POSES[id], p = { armL: a.armL, armR: a.armR };
  if (legUsed(a.legL, STAND.legL)) p.legL = a.legL;
  if (legUsed(a.legR, STAND.legR)) p.legR = a.legR;
  if (Math.abs(a.lean || 0) > LEAN_MIN) p.lean = a.lean;
  return p;
}
/* the whole body to draw a pose with (standing legs, no lean where it leaves them out) */
export const fullPose = (p) => ({ armL: p.armL, armR: p.armR, legL: p.legL || STAND.legL, legR: p.legR || STAND.legR, lean: p.lean || 0 });

/* How well a body (bodyAngles) copies a pose: Strike a Pose's kind match (MATCH: an arm inside TOL degrees is full marks, nothing past SPAN more; a copy
   counts when the mean is at least FIT and no part is under PART_MIN, below). Arms must be seen to judge at all; legs and lean only where the pose has them. */
/* (a copy also needs every part at least PART_MIN, stricter than Strike a Pose's 50: a free pose often has one arm simply down, and an arm 40 degrees out
   should not pass as a hand on the hip) */
export const PART_MIN = 60;
const pctOf = (err, tol, span) => Math.round(Math.max(0, Math.min(1, 1 - Math.max(0, err - tol) / span)) * 100);
export function matchPose(b, p){
  const parts = {};
  if (!b || !b.armL || !b.armR || !p) return { parts, overall: null, fit: false, perfect: false };
  const limb = (got, want, tol, span) => pctOf((angleDiff(got[0], want[0]) + angleDiff(got[1], want[1])) / 2, tol, span);
  parts.armL = limb(b.armL, p.armL, MATCH.TOL, MATCH.SPAN); parts.armR = limb(b.armR, p.armR, MATCH.TOL, MATCH.SPAN);
  if (p.legL && b.legL) parts.legL = limb(b.legL, p.legL, MATCH.LEG_TOL, MATCH.LEG_SPAN);
  if (p.legR && b.legR) parts.legR = limb(b.legR, p.legR, MATCH.LEG_TOL, MATCH.LEG_SPAN);
  if (p.lean != null && b.lean != null) parts.lean = pctOf(angleDiff(b.lean, p.lean), MATCH.LEAN_TOL, MATCH.LEAN_SPAN);
  const v = Object.values(parts), overall = Math.round(v.reduce((s, x) => s + x, 0) / v.length);
  const fit = overall >= MATCH.FIT && v.every(x => x >= PART_MIN);
  return { parts, overall, fit, perfect: fit && overall >= MATCH.PERFECT };
}

export { seededRandom, STAND };
