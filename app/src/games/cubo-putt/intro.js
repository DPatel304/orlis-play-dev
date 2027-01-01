/* Cubo Putt's entrance, before the first Ready, Set, GO!: the long-neck from its feet up, looking down at us, and it calls; over its back and down the whole hole to the tee; the children's own Cubos hop in with their putters; and we land behind the ball.
   ARRIVALS: on every hole after that we see its big thing first, and glide to the tee. Pure: where the camera is and who stands where; view3d.js draws it. */
import { clamp, lerp } from '../../../kit/index.js';
import { floorAt } from './course.js';
import { HOLES } from './holes.js';

const CUT = 4.2;
export const SECS = 7.9, CALL = 0.9, BACK = 1.9, MEET = 4.7, CHEER = 5.85, FLY = 6.7, IN = 7.7, ARRIVES = 2.8;
export const KID = 2.5, BESIDE = 1.2, EYES = [0.25, 3.1, -5.8, 0.25, 1.6, 10];      /* how tall the Cubos are; how far from its ball one stands to putt; where we play from, behind the ball (to the right, up, ahead of it), and the point looked at */
const HOP = 0.45, BALL_Z = HOLES[0].tee[1], LINE = BALL_Z + 0.45, DECK = floorAt(HOLES[0], 0, LINE), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* where the Cubos come in: child m of n, in a row at the tee (one alone: where it putts from) */
const placeOf = (m, n) => n > 1 ? (m - (n - 1) / 2) * (n > 3 ? 1.35 : 1.7) : -BESIDE;
export const lands = (k, n) => MEET + k * Math.min(0.4, 0.9 / n);
/* where we look from, one after the other (two at the same time: a cut): [when, x, y, z, and the point looked at] */
const SHOTS = [[0, 1.5, 2.4, -4.5, 3.2, 5, -12.5], [BACK, 2.4, 3.6, -5.6, 3.7, 7.6, -12], [BACK, -5.5, 9, -21, 0.5, 3, -13], [CUT, -1.5, 6.5, 2.5, 0, 2, -13], [CUT, -1.7, 2.9, -8.2, -0.8, 1.7, LINE], [MEET + 0.3, -1.6, 2.4, -7.3, -0.8, 1.6, LINE], [FLY, -1.5, 2.3, -7, -0.8, 1.7, LINE], [FLY + 0.5, 5.2, 2.6, -3.1, -0.6, 1.5, LINE - 1], [IN, EYES[0], DECK + EYES[1], BALL_Z - EYES[2], EYES[3], DECK + EYES[4], BALL_Z - EYES[5]]];

export function entrance(u, n){
  const k = clamp(SHOTS.findLastIndex(s => u >= s[0]), 0, SHOTS.length - 2), a = SHOTS[k], b = SHOTS[k + 1], e = smooth((u - a[0]) / (b[0] - a[0])), [x, y, z, ...look] = a.slice(1).map((p, m) => lerp(p, b[m + 1], e));
  const go = clamp((u - FLY) / (IN - FLY), 0, 1), up = smooth((u - CHEER) / 0.2) * (1 - go), near = lerp(1, 1.15, (n - 1) / 3);
  const kids = u < MEET - HOP ? [] : Array.from({ length: n }, (_, m) => { const from = lands(m, n), v = (u - from + HOP) / HOP; return { x: placeOf(m, n), z: LINE, floor: DECK, y: v < 0 ? 9 : v < 1 ? 4 * (1 - v * v) : Math.abs(Math.sin((u - CHEER) * 9)) * 0.45 * up, tall: v < 0 ? 0.001 : KID, turn: lerp(-0.15, -Math.PI / 2, n > 1 ? 0 : smooth(go * 1.6)), swing: n < 2 && go > 0.45 ? 0 : null, landed: u - from, lift: up }; });
  return { cam: { x, y, z: u >= CUT && u < FLY ? lerp(LINE, z, near) : z, at: look }, kids, joy: up, bumped: u > CALL ? u - CALL : 9 };
}
/* u seconds after coming to a hole: from beside its big thing to HOME, where we play from */
export function arrival(u, { big: [x, y, z] }, home){ const k = smooth((u - 1.1) / (ARRIVES - 1.1)), s = x > 0 ? -1 : 1, from = [x + s * 6.5 - u * s, y + 4.6, z + 8.5], mix = (a, b) => a.map((v, n) => lerp(v, b[n], k)), [cx, cy, cz] = mix(from, [home.x, home.y, home.z]); return { x: cx, y: cy, z: cz, at: mix([x, y - 0.6, z], home.at) }; }
