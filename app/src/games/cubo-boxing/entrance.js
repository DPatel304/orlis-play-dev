/* Cubo Boxing's entrance, before the first Ready, Set, GO!: the giant Cubo jumps into the ring, seen from low and to one side; the children's own Cubos hop in, one by one; and they jump at us, their gloves becoming ours.
   Pure: at u seconds in, with n playing, where the camera is and who stands where (m, as the game's: x right, y up, z away). view3d.js draws it. */
import { clamp, lerp } from '../../../kit/index.js';

export const SECS = 6.4, LAND = 0.85, CLAPS = [1.35, 1.7], ROAR = 2.05, OVER = 2.9, MEET = 3.35, FLY = 5.3;
const HOP = 0.4, KID = 1.75, AT = 7, WIDE = 1.35, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* when child k of n lands */
export const lands = (k, n) => MEET + k * Math.min(0.5, 1.6 / n);

export function entrance(u, n, eye = 2.7){
  const since = u - LAND, over = smooth((u - OVER) / 0.55), back = smooth((u - FLY) / 0.85), roar = smooth((u - ROAR) / 0.2) * (1 - over), shake = since > 0 ? Math.exp(-since * 7) * Math.sin(since * 45) * 0.16 : 0;
  /* the camera [x, y, z, and the point it looks at], from low in the corner, round to the children, and up to our own eyes */
  const spots = [[lerp(5.2, 3.6, smooth(u / OVER)), 0.9, lerp(2.4, 3.4, smooth(u / OVER)), 0.3, lerp(3.4, 3, smooth(u / 1.2)), 10.6], [0, 1.6, 2.1, 0, 1.75, AT], [0, eye, 0, 0, eye, 10.6]];
  const [x, y, z, tx, ty, tz] = spots[0].map((v, k) => lerp(lerp(v, spots[1][k], over), spots[2][k], back)), dx = tx - x, dz = tz - z;
  const clap = Math.max(...CLAPS.map(t => 1 - Math.abs(u - t) / 0.17), 0), squash = since > 0 ? Math.exp(-since * 6) * Math.cos(since * 16) * 0.2 : 0;
  const kids = Array.from({ length: n }, (_, k) => {
    const at = lands(k, n), v = (u - at + HOP) / HOP, on = u - at, hop = on > 0.45 && on < 0.95 ? Math.sin((on - 0.45) / 0.5 * Math.PI) * 0.45 : 0, go = clamp((u - FLY - k * 0.05) / 0.35, 0, 1);
    return { x: (k - (n - 1) / 2) * WIDE * (n > 1 ? 1 : 0), y: v < 0 ? 9 : v < 1 ? 3.6 * (1 - v * v) : hop + go * 1.3, z: AT - go * 2, tall: KID * (1 - smooth(go * 1.4 - 0.4)), punch: hop / 0.45, landed: on, go };
  });
  return { cam: { x, y: y + shake, z, yaw: Math.atan2(-dx, dz), pitch: Math.atan2(ty - y, Math.hypot(dx, dz)) }, kids, clap, roar, back,
    cubo: { y: u < LAND ? 9 * (1 - (u / LAND) ** 2) : 0, puff: -squash, turn: 0.12 * (1 - over), rock: -0.12 * roar, wow: false, face: u < OVER - 0.1 ? 'fierce' : 'smile' } };
}
