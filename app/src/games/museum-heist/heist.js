/* Museum Heist on Skates: the numbers. A run is a straight way through the museum, measured in metres (a Cubo is one tall); its course is made once and skated by both pairs. */
import { clamp } from '../../../kit/index.js';

export const SPEED = 7, FASTER = 0.12, SECS = 60, LEN = SPEED * SECS;      /* m/s at the start and after a slip, how much faster every second since then, and the way to the van at the slowest */
export const BEST = (Math.sqrt(SPEED ** 2 + 2 * FASTER * LEN) - SPEED) / FASTER;      /* seconds: a run with no slip at all, 12.2 m/s at the van */
export const EDGE = 2.9, LANE = 2.5, WIDE = 1.3;                          /* how far from the middle a pair can steer, where things stand, and how near is a bump */
export const STEER = 5.5, TUG = 0.9;                                      /* m/s sideways at a full lean; seconds of leaning apart before the vase slips */
/* the slip: slowed to SLOW of the speed; JUMPS from each of the two (the pair together: a half each) catch it; it comes down every FALL seconds, a crack each time; after HELP it is let into their hands */
export const SLOW = 0.3, JUMPS = 4, TOGETHER = 0.45, FALL = 5.5, HELP = 10, GRACE = 1.6, CRACKS = 6;
/* the guard: the time to stop in, the time he looks, and how much is moving (screen widths a second, as Sleepy Bear's wobble) */
export const WARN = 1.6, LOOK = 2.6, MOVING = 0.2;
export const NEXT = 3, AWAY = 4;                                          /* seconds: whose turn it is, and the getaway */

export const TRAPS = ['puddle', 'bear', 'egg'];
/* seconds into a run at SPEED: what comes. A gate leaves one side of the hall open; a beam is ducked under; at a trap place stands one of TRAPS, never the same one twice */
const PLAN = [[5, 'gate'], [9, 'gate'], [13, 'gate'], [17, 'beam'], [21, 'trap'], [25, 'gate'], [29, 'beam'], [33, 'trap'], [37, 'gate'], [41, 'beam'], [47, 'guard'], [53, 'gate'], [56.5, 'beam']];
/* ...and what is added at HARDER (m) for a pair with no crack yet, far enough ahead to see it come */
export const HARDER = 28 * SPEED; const MORE = [[39, 'beam'], [44, 'gate'], [59, 'gate']];

/* the museum's own course: { at (m), kind, open: the side that is free, -1 0 1 } */
export function newCourse(rnd = Math.random){
  let open = rnd() < 0.5 ? -1 : 1, first = Math.floor(rnd() * TRAPS.length); const traps = [first, first + 1 + Math.floor(rnd() * (TRAPS.length - 1))].map(n => TRAPS[n % TRAPS.length]);
  return PLAN.map(([t, kind], i) => { open = i > 2 && open && rnd() < 0.25 ? 0 : -open || (rnd() < 0.5 ? -1 : 1); return { at: t * SPEED, kind: kind === 'trap' ? traps.shift() : kind, open }; });
}
/* the course, fresh for a run */
export const fresh = (course) => course.map(o => ({ ...o, done: false, hit: false }));
/* (a gate added is on the other side from the one before it) */
export const harder = (items) => [...items, ...MORE.map(([t, kind]) => ({ at: t * SPEED, kind, open: -items.findLast(o => o.kind === 'gate' && o.at < t * SPEED).open || 1, done: false, hit: false }))].sort((a, b) => a.at - b.at);
/* where the things to steer round stand when the pair is d metres away; the egg rolls from wall to wall */
export const spots = (o, d = 0) => o.kind === 'gate' || o.kind === 'puddle' ? [-1, 0, 1].filter(s => s !== o.open).map(s => s * LANE)
  : o.kind === 'bear' ? [0] : o.kind === 'egg' ? [LANE * (o.open || 1) * Math.cos(d * 0.15)] : [];
export const bumps = (o, x) => spots(o).some(s => Math.abs(s - x) < WIDE);
/* the free place nearest to x (a pair standing as statues rolls there by itself) */
export const freeX = (o, x) => [-EDGE, -LANE, 0, LANE, EDGE].filter(s => !bumps(o, s)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x;

/* what the vase is worth at the van, in thousands: a crack costs 100, and every second over the fastest run 10 */
export const worth = (cracks, secs) => Math.round(clamp(1000 - cracks * 100 - Math.max(0, secs - BEST) * 10, 50, 1000));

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
