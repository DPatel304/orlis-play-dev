/* Cubo Putt's entrance, before the first Ready, Set, GO!: the volcano from its foot, rumbling, and it blows; back down the whole hole, past the dinosaurs, to the tee; the children's own Cubos hop in with their putters; and we land in our own shoes.
   Pure: at u seconds in, with n playing, where the camera is and who stands where. view3d.js draws it. */
import { clamp, lerp } from '../../../kit/index.js';
import { HOLES } from './course.js';

const CUT = 4.35;
export const SECS = 8.1, BLOW = 1.15, BACK = 2.5, MEET = 4.9, CHEER = 6.05, FLY = 6.9, IN = 7.9;
export const KID = 2.5, BESIDE = 1.2, EYES = [0.25, 3.1, -5.8, 0.25, 1.6, 10];      /* how tall the Cubos are; how far from its ball one stands to putt; where we play from, behind the ball (to the right, up, ahead of it), and the point looked at */
const HOP = 0.45, BALL_Z = HOLES[0].tee[1], LINE = BALL_Z + 0.45, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* where the Cubos come in: child m of n, in a row at the tee (one alone: where it putts from) */
const placeOf = (m, n) => n > 1 ? (m - (n - 1) / 2) * 2.3 : -BESIDE;
export const lands = (k, n) => MEET + k * Math.min(0.4, 0.9 / n);
/* where we look from, one after the other (two at the same time: a cut): [when, x, y, z, and the point looked at] */
const [PX, PZ] = HOLES[0].peak, SHOTS = [[0, PX - 5.9, 0.9, PZ + 10.5, PX, 5.2, PZ], [BACK - 0.4, PX - 4.5, 1.5, PZ + 11.3, PX, 6, PZ], [3.3, -5.5, 7.5, -19, 0.5, 3, -14], [CUT, -1.5, 6.5, 2.5, 0, 2, -13], [CUT, -1.7, 2.9, -8.2, -0.8, 1.7, LINE], [MEET + 0.3, -1.6, 2.4, -7.3, -0.8, 1.6, LINE], [FLY, -1.5, 2.3, -7, -0.8, 1.7, LINE], [FLY + 0.5, 5.2, 2.6, -3.1, -0.6, 1.5, LINE - 1], [IN, EYES[0], EYES[1], BALL_Z - EYES[2], EYES[3], EYES[4], BALL_Z - EYES[5]]];

export function entrance(u, n){
  const k = clamp(SHOTS.findLastIndex(s => u >= s[0]), 0, SHOTS.length - 2), a = SHOTS[k], b = SHOTS[k + 1], e = smooth((u - a[0]) / (b[0] - a[0])), [x, y, z, ...look] = a.slice(1).map((p, m) => lerp(p, b[m + 1], e));
  const go = clamp((u - FLY) / (IN - FLY), 0, 1), up = smooth((u - CHEER) / 0.2) * (1 - go), near = lerp(1, 1.25, (n - 1) / 3), rumble = u < BLOW ? smooth(u / BLOW) : 0;
  const kids = u < MEET - HOP ? [] : Array.from({ length: n }, (_, m) => { const from = lands(m, n), v = (u - from + HOP) / HOP; return { x: placeOf(m, n), z: LINE, y: v < 0 ? 9 : v < 1 ? 4 * (1 - v * v) : Math.abs(Math.sin((u - CHEER) * 9)) * 0.45 * up, tall: v < 0 ? 0.001 : KID, turn: lerp(-0.15, -Math.PI / 2, n > 1 ? 0 : smooth(go * 1.6)), swing: n < 2 && go > 0.45 ? 0 : null, landed: u - from, lift: up }; });
  return { cam: { x: x * (u >= CUT && u < IN ? near : 1), y, z: u >= CUT && u < FLY ? lerp(LINE, z, near) : z, at: look }, kids, rumble, blown: u >= BLOW && u < BLOW + 2.6 ? u - BLOW : null, joy: Math.max(up, clamp(1 - Math.abs(u - BLOW - 0.5), 0, 1)) };
}
