/* Museum Heist on Skates: the numbers. A run is a straight way through the museum, measured in metres (a Cubo is one tall); its course is made once and skated by both pairs. */
import { clamp } from '../../../kit/index.js';

export const SPEED = 7, FASTER = 1.8, SECS = 60, LEN = SPEED * SECS;      /* m/s at the start, how much faster a clean pair gets, and the way to the van at the slowest */
export const EDGE = 2.9, LANE = 2.5, WIDE = 1.3;                          /* how far from the middle a pair can steer, where things stand, and how near is a bump */
export const STEER = 5.5, TUG = 0.9;                                      /* m/s sideways at a full lean; seconds of leaning apart before the vase slips */
/* the slip: slowed to SLOW of the speed; JUMPS from each of the two (the pair together: a half each) catch it; it comes down every FALL seconds, a crack each time; after HELP it is let into their hands */
export const SLOW = 0.3, JUMPS = 4, TOGETHER = 0.45, FALL = 5.5, HELP = 10, GRACE = 1.6, CRACKS = 6;
/* the guard: the time to stop in, the time he looks, and how much is moving (screen widths a second, as Sleepy Bear's wobble) */
export const WARN = 1.6, LOOK = 2.6, MOVING = 0.2;
export const BELL = 1, BELL_FROM = 0.1, BELL_TO = 0.86;                    /* seconds both hold their hands up; the part of the way it can ring in */
export const PICK = 12, DWELL = 0.9, AWAY = 4;                            /* the longest a pair takes to choose, how long a hand stays on a card, and the getaway */

export const TRAPS = ['puddle', 'bear', 'egg'];
/* seconds into a run at SPEED: what comes. A gate leaves one side of the hall open; a beam is ducked under; the trap places are for the other pair's traps */
const PLAN = [[5, 'gate'], [9, 'gate'], [13, 'gate'], [17, 'beam'], [21, 'trap'], [25, 'gate'], [29, 'beam'], [33, 'trap'], [37, 'gate'], [41, 'beam'], [47, 'guard'], [53, 'gate'], [56.5, 'beam']];

/* the museum's own course: { at (m), kind, open: the side that is free, -1 0 1 } */
export function newCourse(rnd = Math.random){
  let open = rnd() < 0.5 ? -1 : 1;
  return PLAN.map(([t, kind], i) => { open = i > 2 && open && rnd() < 0.25 ? 0 : -open || (rnd() < 0.5 ? -1 : 1); return { at: t * SPEED, kind, open }; });
}
/* the course with a pair's two traps in it, fresh for a run */
export function withTraps(course, traps){
  let n = 0; return course.map(o => ({ ...o, kind: o.kind === 'trap' ? traps[n++ % traps.length] : o.kind, done: false, hit: false }));
}
/* where the things to steer round stand when the pair is d metres away; the egg rolls from wall to wall */
export const spots = (o, d = 0) => o.kind === 'gate' || o.kind === 'puddle' ? [-1, 0, 1].filter(s => s !== o.open).map(s => s * LANE)
  : o.kind === 'bear' ? [0] : o.kind === 'egg' ? [LANE * (o.open || 1) * Math.cos(d * 0.15)] : [];
export const bumps = (o, x) => spots(o).some(s => Math.abs(s - x) < WIDE);
/* the free place nearest to x (a pair standing as statues rolls there by itself) */
export const freeX = (o, x) => [-EDGE, -LANE, 0, LANE, EDGE].filter(s => !bumps(o, s)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x;

/* what the vase is worth at the van, in thousands: a crack costs 100, and every second over the fastest run 10 */
export const worth = (cracks, secs) => Math.round(clamp(1000 - cracks * 100 - Math.max(0, secs - LEN / (SPEED + FASTER)) * 10, 50, 1000));

/* the pacing checker's timeline: one run */
export function timeline(){
  const MOVE = { gate: 'lean', trap: 'lean', beam: 'duck', guard: 'freeze' }, acts = PLAN.map(([t, kind]) => ({ t, move: MOVE[kind], kind: 'action' }));
  return {
    secs: SECS, short: true,
    zones: [['the long hall', 0, 35, 'warm'], ['the trap room', 35, 45, 'build'], ['the way out', 45, SECS, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: { warm: 'zone', build: 'setpiece', finale: 'finale' }[energy], energy })),
    moments: [...acts, { t: 50, move: 'freeze', kind: 'action' }, ...[11, 21, 33, 47, 58].map((t) => ({ t, move: t === 58 ? 'celebrate' : 'trap', kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'lean', extra: ['duck', 'freeze'] }, cues: [...acts, { t: 50, move: 'freeze' }].map(({ t, move }) => ({ t: t - 2, move }))
  };
}
