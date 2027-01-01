/* Cubo Putt's entrance, before the first Ready, Set, GO!: the volcano from its foot, rumbling, and it blows; back down the whole hole, past the dinosaurs, to the tee; the children's own Cubos hop in with their putters; and we land in our own shoes.
   Pure: at u seconds in, with n playing, where the camera is and who stands where. view3d.js draws it. */
import { clamp, lerp } from '../../../kit/index.js';
import { EYE } from './course.js';

const CUT = 4.35;
export const SECS = 8, BLOW = 1.15, BACK = 2.5, MEET = 4.9, CHEER = 6.05, FLY = 7, IN = 7.45;
export const KID = 1.5, SPOT = 4, placeOf = (k, n) => (k - (n - 1) / 2) * 1.75;      /* how tall the Cubos are, and where they stand: m ahead of our eyes, and to the side */
const HOP = 0.45, TEE = 0.6 - SPOT, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const lands = (k, n) => MEET + k * Math.min(0.4, 0.9 / n);
/* where we look from, one after the other (two at the same time: a cut): [when, x, y, z, and the point looked at] */
const SHOTS = [[0, -3.6, 0.9, -15, 2.3, 5.2, -25.5], [BACK - 0.4, -2.2, 1.5, -14.2, 2.3, 6, -25.5], [3.4, 1.3, 5.8, -9, 1, 2, -22], [CUT, 1.2, 4.2, -1.5, 0.4, 2.1, -16], [CUT, 2.3, 1.3, -8.4, 0.1, 1.05, TEE], [MEET + 0.3, 1.5, 1.15, -7.5, 0.1, 1.05, TEE], [FLY, 0.8, 1.05, -7.2, 0, 1.1, TEE], [IN, 0, EYE, 0, 0, EYE, -10]];

export function entrance(u, n){
  const k = clamp(SHOTS.findLastIndex(s => u >= s[0]), 0, SHOTS.length - 2), a = SHOTS[k], b = SHOTS[k + 1], e = smooth((u - a[0]) / (b[0] - a[0])), [x, y, z, ...look] = a.slice(1).map((p, m) => lerp(p, b[m + 1], e));
  const go = clamp((u - FLY) / (IN - FLY), 0, 1), up = smooth((u - CHEER) / 0.2) * (1 - go), near = lerp(1, 1.25, (n - 1) / 3), rumble = u < BLOW ? smooth(u / BLOW) : 0;
  const kids = u < MEET - HOP || u > FLY + (IN - FLY) * 0.38 ? [] : Array.from({ length: n }, (_, m) => { const from = lands(m, n), v = (u - from + HOP) / HOP; return { x: placeOf(m, n), z: TEE, y: v < 0 ? 9 : v < 1 ? 4 * (1 - v * v) : Math.abs(Math.sin((u - CHEER) * 9)) * 0.45 * up, tall: v < 0 ? 0.001 : KID, turn: -0.15, landed: u - from, lift: up }; });
  return { cam: { x: x * (u >= CUT && u < IN ? near : 1), y, z: u >= CUT && u < FLY ? lerp(TEE, z, near) : z, at: look }, kids, rumble, blown: u >= BLOW && u < BLOW + 2.6 ? u - BLOW : null, joy: Math.max(up, clamp(1 - Math.abs(u - BLOW - 0.5), 0, 1)) };
}
