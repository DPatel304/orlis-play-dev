/* Boo Who: the numbers. The bed glides through the house along -z and stays at z = 0 itself: the house comes towards us, `z` metres of it so far. Ghosts float with the bed.
   Places on the screen are shares of its width and height; lengths on it are shares of its height. */
import { clamp, lerp } from '../../../kit/index.js';

export const ROUND = 90, PACE = 1.7, STOP = 5;                               /* seconds; metres a second; how far into the last room the bed stops */
/* the rooms: when the bed is in each, half its width and its height */
export const ROOMS = [['hall', 0, 25, 6, 6.6], ['library', 25, 50, 7.6, 7.4], ['attic', 50, 75, 7, 6.2], ['ballroom', 75, 90, 10.5, 10.5]].map(([id, t0, t1, half, tall]) => ({ id, t0, t1, half, tall }));
export const LONG = 25 * PACE, GIANT = 75, LATEST = 86;                      /* a room's length; when the giant comes, and when its sheet comes off whatever anybody does */
export const zAt = (t) => { const late = t - GIANT; return Math.min(t, GIANT) * PACE + (late > 0 ? STOP * (1 - Math.exp(-late * PACE / STOP)) : 0); };
export const roomAt = (t) => ROOMS.findLast(r => t >= r.t0) || ROOMS[0];

/* the camera, behind the bed and a little above; place() is where a point is on the screen (k: how many screen heights a metre is there), away() the point that far off behind a place on the screen */
export const EYE = [0, 3.15, 7.3], FOV = 50, TILT = 0.0098, ASPECT = 16 / 9;
const F = 0.5 / Math.tan(FOV * Math.PI / 360), S = Math.sin(TILT), K = Math.cos(TILT);
export function place(x, y, z, aspect = ASPECT){ const Y = y - EYE[1], Z = EYE[2] - z, far = Y * -S + Z * K, k = F / far; return { x: 0.5 + x * k / aspect, y: 0.5 - (Y * K + Z * S) * k, k }; }
export function away(sx, sy, far, aspect = ASPECT){ const u = (0.5 - sy) * far / F; return [(sx - 0.5) * aspect * far / F, EYE[1] + u * K - far * S, EYE[2] - far * K - u * S]; }

/* a light: how big it is, how near the middle of a ghost it helps itself to it (and how much), and how fast it follows the hand.
   A child's arm wanders by a tenth of the screen (docs/boo-who/README.md), so the light is wide and a ghost keeps what it has */
export const LIGHT = 0.15, HELP = 0.24, PULL = 0.5, EASE = 7;
export const HOLD = 1.05, TOGETHER = 1.5;                                    /* seconds of light before the sheet comes off; how much more two lights do than twice one */
export const LIFE = [11, 7.5], TOP = 2, GONE = 1.7;                             /* how long a ghost stays (at first, at the end), how tall one is, and how long a friend stays to wave */
export const GIANT_AT = [0, 1, -13], GIANT_TALL = 7.2, GIANT_HOLD = 6;    /* where the giant is, how tall, and the seconds of light from each child */

/* the flying books: when they fly over, how long they can be seen coming, how late a duck is judged (the camera sees it late), how long a light stays out */
export const BOOKS = [36, 52, 67], WARN = 2.2, LATE = 0.18, DARK = 1.3;
/* what pops up besides the ghosts that keep coming: many little ones, a big one that is quicker with two lights, a tower of three */
export const SURPRISES = [[12, 'many'], [25.5, 'big'], [39, 'tower'], [51, 'many'], [63, 'big'], [64, 'tower']];
export const KINDS = { one: { size: 1, hold: 1 }, many: { size: 0.62, hold: 0.45, count: 7 }, big: { size: 1.7, hold: 2.6, count: 1 }, tower: { size: 0.72, hold: 0.7, count: 3 } };
/* who is under the sheets (the asset library's models), how tall or wide, and turned to face us */
export const FRIENDS = [['base-bear', 1.75, 'y', 0], ['summer-crab', 1.75, 'x', 0], ['base-squirrel', 1.5, 'y', 0], ['pterry-trike', 1.35, 'y', 0.5], ['pterry-longneck', 1.7, 'y', 0.6]];
export const SHEETS = ['plain', 'dots', 'stripes', 'checks', 'hem'];

/* where the hand is, as a place on the screen: measured from its own shoulder in torso lengths, so a small child far off reaches as much of the screen as a grown-up (as Cubo in the Crowd's pointer).
   across: outwards from the shoulder's x, way: which side that shoulder is on; low: below the shoulders */
export const aimOf = (across, way, low) => [clamp(0.5 + (across - way * 0.15) * 0.85, 0.04, 0.96), clamp(0.71 + low * 0.68, 0.12, 0.9)];
export const REST = [0.5, 0.86];

/* how the round goes on: 0 at the start, 1 at the giant; more for children who are quick */
export const hard = (t, quick = 0) => clamp(t / GIANT + quick * 0.3, 0, 1.2);
export const lifeAt = (h) => lerp(LIFE[0], LIFE[1], Math.min(1, h));

/* the pacing checker's timeline */
export function timeline(){
  const acts = Array.from({ length: 22 }, (_, i) => 3 + i * 4).map(t => ({ t, move: BOOKS.some(r => Math.abs(r - t) < 2) ? 'duck' : 'reach', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: ROOMS.map(({ id, t0, t1 }, i) => ({ id, t0, t1, kind: i < 3 ? 'zone' : 'finale', energy: ['warm', 'build', 'build', 'finale'][i] })),
    moments: [...acts, ...[...SURPRISES.filter(([t]) => t !== 64), [GIANT, 'giant'], [LATEST, 'celebrate']].map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'reach', extra: ['duck'] }, cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}
