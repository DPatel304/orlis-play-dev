/* Mirror Me (LABS): the numbers. The turns of a round (who leads, the picture ideas, the surprises), a pose made from a leader's body, how well a copier's body
   matches it, and the pacing checker's timeline made from the same plan. No drawing and no browser, so every part is tested alone (test/mirror-me.test.mjs).

   Angles are Strike a Pose's (strike-a-pose-poses.js, from mirror-cubo-math.js): degrees, 0 straight down, +90 toward the screen's right, 180 straight up; an
   arm is [upper, fore], a leg [thigh, shin]. Both the leader and the copiers see themselves mirrored, so copying the cut-out as it looks on screen is copying
   it as a mirror would. Only directions are compared, never sizes or places, so a small child copies a grown-up as well as the other way round. */
import { angleDiff } from '../../../kit/index.js';
import { CubeKid } from '../../../kit/index.js';
const { POSES, STAND, MATCH, anglesOf, seededRandom } = CubeKid;

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the round */
/* A turn is TURN seconds: the leader poses for POSE seconds ("Snap!" at the end of it turns their pose into the cut-out), the others copy for COPY seconds,
   then the reveal (stars, the crown, the funhouse) plays while the next turn starts. Nine turns fill 0:00-1:12; the finale (1:12-1:30) is Cubo leading
   everyone at once, a new pose every FAST seconds; the round ends on the pose gallery. */
export const ROUND = 90, TURN = 8, POSE = 3, COPY = 4, TURNS = 9, FINALE = 72, FAST = 3, FINALE_POSES = 5;
/* the copy window: a copier's best match counts from a moment after the snap (time to see it) up to the judging */
export const SETTLE = 0.6;
export const ZONES = [
  { id: 'warm',   t0: 0,  t1: 25, kind: 'zone',   energy: 'warm' },
  { id: 'build',  t0: 25, t1: 50, kind: 'zone',   energy: 'build' },
  { id: 'peak',   t0: 50, t1: 75, kind: 'zone',   energy: 'peak' },
  { id: 'finale', t0: 75, t1: 90, kind: 'finale', energy: 'finale' }
];
export const zoneAt = (t) => ZONES.find(z => t >= z.t0 && t < z.t1) || ZONES[ZONES.length - 1];

/* Cubo's poses (from Strike a Pose's shapes, plus a few of its own): a family each, so the move card and the pacing timeline know what is asked */
export const CUBO_POSES = {
  ...Object.fromEntries(Object.keys(POSES).map(id => [id, { ...anglesOf(id), move: POSES[id].move }])),
  'teapot':   { armL: [-35, 55], armR: [125, 150], legL: STAND.legL, legR: STAND.legR, lean: 14, move: 'lean' },
  'superhero':{ armL: [-50, -50], armR: [170, 176], legL: STAND.legL, legR: STAND.legR, lean: 0, move: 'reach' },
  'wave':     { armL: [-10, -6], armR: [150, 120], legL: STAND.legL, legR: STAND.legR, lean: 0, move: 'reach' },
  'robot':    { armL: [-90, 180], armR: [90, 0], legL: STAND.legL, legR: STAND.legR, lean: 0, move: 'reach' }
};
/* the picture ideas a leader may use (a bubble over their mirror; no reading): each is also the pose Cubo helps with when a leader's own pose cannot be read */
export const IDEAS = {
  teapot:   { pose: 'teapot' },
  rocket:   { pose: 'goal' },
  star:     { pose: 'star' },
  robot:    { pose: 'robot' },
  flamingo: { pose: 'kick-right' },
  tree:     { pose: 'y' }
};
export const IDEA_IDS = Object.keys(IDEAS);

/* The surprises (about every 12 s). A turn surprise changes one turn (or the turns from it on); the round ones are only said. */
export const SURPRISES = [
  { t: 8,  kind: 'your-turn' },          /* the first child leads */
  { t: 19, kind: 'golden-mirror' },      /* turn 2: a copy is worth two */
  { t: 32, kind: 'cubo-butts-in' },      /* turn 4: Cubo jumps in with a silly lean */
  { t: 43, kind: 'wobbly-mirrors' },     /* turn 5: every mirror goes funhouse for the copy */
  { t: 56, kind: 'golden-mirrors' },     /* turns 7 and 8 are golden */
  { t: 67, kind: 'cubo-copies-too' },    /* turn 8: Cubo copies the leader too, and topples over */
  { t: 72, kind: 'all-together' },       /* the finale */
  { t: 87, kind: 'celebrate' }           /* the pose gallery */
];

/* Who leads each turn: 'cubo', or 'kid' (the next child in turn, by seat, among the children in view). One child alone leads every few turns and Cubo copies
   them; with more children Cubo leads the first turn (to show how) and butts in once. */
export const LEADERS = {
  solo:  ['cubo', 'kid', 'cubo', 'cubo', 'cubo', 'kid', 'cubo', 'kid', 'cubo'],
  group: ['cubo', 'kid', 'kid', 'kid', 'cubo', 'kid', 'kid', 'kid', 'kid']
};
/* Cubo's poses by turn (only for turns Cubo leads): reach shapes while the main move is taught, a lean when Cubo butts in, then anything; the finale brings
   in the leg-out shapes. */
const CUBO_BY_TURN = { 0: ['y', 'up-right'], 2: ['t', 'superhero', 'goal'], 3: ['wave', 'up-left'], 4: ['teapot', 'lean-left', 'lean-right'], 6: ['superhero', 'lean-right', 'robot'], 8: ['goal', 'teapot', 'lean-left'] };
const FINALE_BY_STEP = [['star'], ['kick-left', 'kick-right'], ['y', 'superhero'], ['lean-left', 'lean-right', 'teapot'], ['star']];

/* The steps of a round: { k, t0 (start), snap (the pose is fixed), judge, leader ('cubo' | 'kid'), pose (Cubo's, when he leads), idea, golden, wobbly,
   cuboCopies, finale, move }. solo: one child playing. rnd: a 0..1 random source (Math.random in play, seeded in tests). */
export function planRound(solo, rnd = Math.random){
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
  const steps = [], lead = solo ? LEADERS.solo : LEADERS.group;
  let lastIdea = null;
  for (let k = 0; k < TURNS; k++){
    const t0 = k * TURN, leader = lead[k];
    const pose = leader === 'cubo' ? pick(CUBO_BY_TURN[k] || ['y', 't', 'goal']) : null;
    const ideas = IDEA_IDS.filter(i => i !== lastIdea), idea = leader === 'kid' ? pick(ideas) : null;
    if (idea) lastIdea = idea;
    steps.push({
      k, t0, snap: t0 + POSE, judge: t0 + POSE + COPY, leader, pose, idea,
      golden: k === 2 || k >= 7, wobbly: k === 5, butt: k === 4, cuboCopies: leader === 'kid' && (solo || k === 8), finale: false,
      move: pose ? CUBO_POSES[pose].move : 'reach'
    });
  }
  for (let j = 0; j < FINALE_POSES; j++){
    const t0 = FINALE + j * FAST, pose = pick(FINALE_BY_STEP[j]);
    steps.push({ k: TURNS + j, t0, snap: t0, judge: t0 + FAST, leader: 'cubo', pose, idea: null, golden: true, wobbly: false, butt: false, cuboCopies: false, finale: true, move: CUBO_POSES[pose].move });
  }
  return steps;
}

/* The pacing checker's timeline (src/games/pacing.js; `node tools/pacing-check.mjs mirror-me`), from the same plan the game runs. The leader's snap and the
   copiers' judging are each an action (the main move is making and copying a pose; Cubo's lean and leg-out shapes are the extra moves), each with a cue two
   seconds ahead (the bulbs and the idea bubble); the round has no rests (0079). */
export function timeline(steps = planRound(false, seededRandom(7))){
  const moments = [], cues = [];
  const act = (t, move) => { moments.push({ t, move, kind: 'action' }); cues.push({ t: t - 2, move }); };
  for (const s of steps){ if (!s.finale) act(s.snap, s.move); act(s.judge, s.move); }
  for (const s of SURPRISES) moments.push({ t: s.t, move: s.kind, kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'reach', extra: ['lean', 'side'] }, cues };
}

/* ---------------------------------------------------------------------------------------------------------------------------------------------- the pose */
/* Legs and a lean count in a pose only when the leader really used them (a leg well away from standing, a lean of more than LEAN_MIN degrees): a leader who
   just waves their arms is copied on the arms, and nobody is marked down for how they happen to stand. */
export const LEG_MIN = 20, LEAN_MIN = 8, LEAN_MAX = 28;
const legUsed = (leg, stand) => leg && (angleDiff(leg[0], stand[0]) > LEG_MIN || angleDiff(leg[1], stand[1]) > LEG_MIN);

/* A pose to copy, from a leader's body (bodyAngles: arms, legs, lean, null where not seen): { armL, armR, legL?, legR?, lean? }, or null when it cannot be
   copied: both arms must be seen, and it must be far enough from just standing there that standing would not pass for it. */
export function poseFrom(b){
  if (!b || !b.armL || !b.armR) return null;
  const p = { armL: [...b.armL], armR: [...b.armR] };
  if (legUsed(b.legL, STAND.legL)) p.legL = [...b.legL];
  if (legUsed(b.legR, STAND.legR)) p.legR = [...b.legR];
  if (b.lean != null && Math.abs(b.lean) > LEAN_MIN) p.lean = Math.max(-LEAN_MAX, Math.min(LEAN_MAX, b.lean));
  return matchPose(STAND, p).fit ? null : p;
}
/* Cubo's pose by name, in the same form (legs and lean only where it asks for them) */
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

/* Who leads a 'kid' turn: the next child in seat order after the last child who led, among those in view now (null: nobody, so Cubo leads instead) */
export function nextLeader(present, last){
  if (!present.length) return null;
  const sorted = [...present].sort((a, b) => a - b);
  return sorted.find(i => i > last) ?? sorted[0];
}
export { seededRandom, STAND };
