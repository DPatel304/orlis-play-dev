/* Cubo Putt's eight holes, easy to hard, each with one big thing of its own (the owner, 2027-01-01). All in metres; how they play is in course.js, how they look in view3d.js and things.js.
   GREENS: each the corners of its felt, with a bumper along every side but the OPEN ones; a TEE and a CUP; WAY: where somebody who knows the hole looks when the cup is hidden, the furthest first.
   CLIMBS [from z, to z, how much it rises] (or from x to x, with a 1 after it), a BOWL, its rim higher than its middle; POSTS [x, z, r]: what a ball bounces off, still or by the time; KEEP [z, z]: where no ball may stay lying.
   THING: what things.js builds, BIG the middle of it, for the camera; HERD [model, x, z, size, turn], and EGGS, a nest beside it. */
import { clamp } from '../../../kit/index.js';
import { FLOOR } from './course.js';

const TAU = Math.PI * 2, TRIKE = 'pterry-trike', NECK = 'pterry-longneck';
/* the swinging tail: from where, how long, how far it swings (rad) and how fast; it bends, more towards its tip */
export const TAIL = { x: -3.5, z: -9.5, long: 4.5, wide: 1.15, fast: 1.5 }, tailAt = (t) => TAIL.wide * Math.sin(t * TAIL.fast);
/* the egg that rolls from side to side, and the dinosaur's mouth, open a little longer than it is shut (0 shut, 1 wide open) */
export const EGG = { z: -9, r: 0.95, far: 1.55, fast: 1.45 }, eggAt = (t) => EGG.far * Math.sin(t * EGG.fast), jaw = (t) => clamp(0.9 + 1.5 * Math.sin(t * 1.3), 0, 1);

/* the loop, as the line a ball runs along: where, how big, and how far to the side it comes out */
const loop = ({ x, z, r, shift }) => Array.from({ length: 49 }, (_, k) => { const a = k / 48 * TAU; return [x + shift * a / TAU, FLOOR + r - r * Math.cos(a), z - r * Math.sin(a)]; });
/* the long-neck the last ball rides over, as the model is (its head towards +x), its neck bent down in front of it: BOW moves a point of it there. BACK: the line from the grass over its tail and its back to the top of its head */
export const NECKS = { z: -19.5, size: 0.66, at: 3.2, from: 6.5, bend: 1.75 };
export const bow = (x, y) => { const k = clamp((y - NECKS.from) / 4.5, 0, 1) * clamp(x - 1.5, 0, 1), c = Math.cos(k * NECKS.bend), s = Math.sin(k * NECKS.bend); return [NECKS.at + (x - NECKS.at) * c + (y - NECKS.from) * s, NECKS.from - (x - NECKS.at) * s + (y - NECKS.from) * c]; };
const BACK = [[-16, 0], [-14, 0.35], [-12, 1.3], [-10, 2.9], [-8, 4.9], [-6, 6.5], [-4, 7.5], [-2, 7.9], [0, 8.1], [1.5, 8.4], [2.3, 9.6], [2.8, 10.8], [3.3, 12.6], [3.8, 14.2], [4.4, 15.1]].map(([x, y]) => x < 1.5 ? [x, y] : bow(x, y)).map(([x, y]) => [0, FLOOR + y * NECKS.size, NECKS.z - x * NECKS.size]);

export const HOLES = [
  /* up a slope, between the long-neck's feet, and down to a round green that brings the ball to the cup */
  { name: 'long-neck', par: 2, thing: 'neck', big: [0, 4, -13.4], tee: [0, -2], cup: [0, -25], greens: [{ edge: [[-2.2, 1.6], [2.2, 1.6], [2.2, -20], [4.4, -22.6], [4.4, -26.6], [2.4, -29], [-2.4, -29], [-4.4, -26.6], [-4.4, -22.6], [-2.2, -20]] }],
    climbs: [[-4, -8, 1.5], [-16.2, -20.2, -1.5]], bowl: { x: 0, z: -25, from: 1, to: 4.6, up: 0.55 }, posts: [[-1.72, -12.6, 0.66], [1.72, -12.6, 0.66], [-1.72, -14.2, 0.66], [1.72, -14.2, 0.66]], keep: [-10.9, -15.9], duck: [-8.4, -18.9], herd: [[TRIKE, 8.6, -24.5, 0.4, Math.PI + 0.3]], eggs: [5.6, -19] },
  /* up to a corner, bouncy toadstools, a slanted side that sends a good putt round, and down */
  { name: 'toadstools', par: 2, thing: 'stools', big: [0, 1.5, -9], tee: [0, -2], cup: [10.4, -13.1], way: [[0.1, -12.9]], greens: [{ edge: [[-2.2, 1.6], [2.2, 1.6], [2.2, -11], [12.6, -11], [12.6, -15.2], [1.1, -15.2], [-2.2, -11.9]] }],
    climbs: [[-3, -7, 1], [3, 7.4, -1, 1]], gives: 1, posts: [[0.3, -7.6, 0.3], [-1, -9.9, 0.3], [5.4, -12.1, 0.3]], herd: [[NECK, -8.4, -15, 0.42, -0.2], [TRIKE, 9, -6.4, 0.35, Math.PI + 0.55]], eggs: [5.8, -8.2] },
  /* a giant egg rolls from side to side: wait for it, then past it and up */
  { name: 'egg', par: 2, thing: 'egg', big: [0, 1, -9], tee: [0, -2], cup: [1.4, -19], greens: [{ edge: [[-2.7, 1.6], [2.7, 1.6], [2.7, -6.4], [3.1, -6.8], [3.1, -21.5], [-3.1, -21.5], [-3.1, -6.8], [-2.7, -6.4]] }],
    climbs: [[-11.5, -15.5, 1.2]], posts: (t) => [[eggAt(t), EGG.z, EGG.r]], keep: [EGG.z + 1.5, EGG.z - 1.5], herd: [[TRIKE, -6.6, -10, 0.45, 0.1], [NECK, 10, -21, 0.42, Math.PI + 0.3]], eggs: [5.6, -12] },
  /* fast enough up the slope, and the ball flies over the stream */
  { name: 'stream', par: 2, thing: 'stream', big: [0, 1, -12], tee: [0, -2], cup: [0, -21.5], greens: [{ edge: [[-2.1, 1.6], [2.1, 1.6], [2.1, -10], [-2.1, -10]], open: [2] }, { edge: [[-3.4, -13], [3.4, -13], [3.4, -23], [1.8, -25], [-1.8, -25], [-3.4, -23]], open: [0] }],
    climbs: [[-3, -9, 1.7], [-11.4, -11.6, -1.5]], stream: [-10.1, -12.9], herd: [[TRIKE, 7, -17, 0.42, Math.PI + 0.4], [NECK, -10, -20, 0.42, -0.2]], eggs: [5.6, -6] },
  /* the long-neck beside the green sweeps its tail over it: behind it, and round to the right */
  { name: 'tail', par: 3, thing: 'tail', big: [-2, 2, -9.5], tee: [0.4, -2], cup: [4.4, -19.6], way: [[1.2, -18]], greens: [{ edge: [[-2.4, 1.6], [2.4, 1.6], [2.4, -14.6], [6.4, -16.6], [6.4, -22], [-0.4, -22], [-2.4, -20]] }],
    climbs: [[-12.5, -16, 0.9]], posts: (t) => Array.from({ length: 6 }, (_, k) => { const u = (k + 1) / 6, a = tailAt(t) * u; return [TAIL.x + TAIL.long * u * Math.cos(a), TAIL.z + TAIL.long * u * Math.sin(a), 0.72 - 0.47 * u]; }), keep: [TAIL.z + 3.6, TAIL.z - 3.4], herd: [[TRIKE, 10, -12, 0.42, Math.PI + 0.3]], eggs: [5.8, -9] },
  /* into the sleeping dinosaur's mouth while it is open; it swallows, and out at the other end */
  { name: 'mouth', par: 3, thing: 'mouth', big: [0, 1.8, -11], tee: [0, -2], cup: [2.2, -26.6], way: [[0, -10.9]], greens: [{ edge: [[-2.3, 1.6], [2.3, 1.6], [2.3, -10], [1.1, -11.2], [1.1, -11.6], [-1.1, -11.6], [-1.1, -11.2], [-2.3, -10]], open: [4] }, { edge: [[-2, -19.6], [2, -19.6], [4, -22.5], [4, -29], [-2.4, -29], [-4, -27], [-4, -22.5]] }],
    climbs: [[-7.5, -10.5, 0.35], [-21, -24, 0.5]], mouth: { z: -11.2, wide: 1.1, out: [0, -19.9], fast: 5.5, open: (t) => jaw(t) > 0.45 }, high: [-9.4, -20.4, 6], herd: [[TRIKE, 8.4, -23, 0.4, Math.PI + 0.3]], eggs: [5.4, -9] },
  /* fast enough, and the ball goes all the way round the loop; then a slanted side and the corner */
  { name: 'loop', par: 3, thing: 'loop', big: [1.3, 2, -10], tee: [0, -1.8], cup: [-2.8, -21.6], way: [[2.5, -21.9], [0, -9.9]], greens: [{ edge: [[-1.15, 1.6], [1.15, 1.6], [1.15, -10], [-1.15, -10]], open: [2] }, { edge: [[1.45, -10], [3.75, -10], [3.75, -21.3], [1.5, -23.6], [-4.6, -23.6], [-4.6, -19.6], [1.45, -19.6]], open: [0] }],
    ride: { pts: loop({ x: 0, z: -10, r: 2.2, shift: 2.6 }), wide: 1.15 }, high: [-7.4, -12.6, 5.5], climbs: [[1, -3.4, 0.45, 1]], herd: [[NECK, 12, -17, 0.45, Math.PI + 0.2], [TRIKE, -7, -9, 0.42, 0]], eggs: [6, -8] },
  /* hard and straight: up the long-neck's tail, over its back and off its head, to the green behind */
  { name: 'over the back', par: 3, thing: 'back', big: [0, 4, -20], tee: [0, -2], cup: [1.2, -35.5], way: [[0, BACK[0][2]]], ride: { pts: BACK, wide: 0.85, flies: true }, high: [-16, -30, 9], herd: [[TRIKE, 7.2, -11, 0.5, Math.PI + 0.4], [NECK, -9.5, -31, 0.42, -0.3]], eggs: [5.2, -5],
    greens: [{ edge: [[-2.3, 1.6], [2.3, 1.6], [2.3, -6.5], [0.85, -8.2], [0.85, BACK[0][2]], [-0.85, BACK[0][2]], [-0.85, -8.2], [-2.3, -6.5]], open: [4] }, { edge: [[-4, -26.8], [4, -26.8], [4, -36.5], [2, -38.5], [-2, -38.5], [-4, -36.5]], open: [0] }], bowl: { x: 1.2, z: -35.5, from: 0.8, to: 4.5, up: 0.4 } }
];
