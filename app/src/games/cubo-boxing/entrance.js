/* Cubo Boxing's entrance, before the first Ready, Set, GO!: the giant Cubo jumps into the ring, seen from low and to one side; then, from the opposite corner (the blue one), the children's own Cubos come in just as he did;
   and they leap at us, and we land in the ring with their gloves on.
   Pure: at u seconds in, with n playing, where the camera is and who stands where (m, as the game's: x right, y up, z away). view3d.js draws it. The ring is the same from both ends, so the opposite corner is this one, blue, seen from the other side. */
import { clamp, lerp } from '../../../kit/index.js';

export const SECS = 6.8, LAND = 0.85, CLAPS = [1.35, 1.7], ROAR = 2.05, OVER = 2.9, MEET = 3.35, CLAP = 4.85, CHEER = 5.05, FLY = 5.85, IN = 6.2;
const HOP = 0.45, KID = 2.4, AT = 12, WIDE = 1.95, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, bump = (u, at) => Math.max(0, 1 - Math.abs(u - at) / 0.17), thud = (since) => since > 0 ? Math.exp(-since * 7) * Math.sin(since * 45) : 0;
/* when child k of n lands */
export const lands = (k, n) => MEET + k * Math.min(0.5, 1.2 / n);

export function entrance(u, n, eye = 2.7){
  const since = u - LAND, his = u < OVER, ours = u >= IN, go = clamp((u - FLY) / (IN - FLY), 0, 1), along = smooth((u - OVER) / (FLY - OVER)), near = lerp(0.76, 1.14, (n - 1) / 3), cheer = smooth((u - CHEER) / 0.2);
  /* the camera [x, y, z, and the point it looks at]: low in his corner, low in ours, and then our own eyes */
  const [x, y, z, tx, ty, tz] = his ? [lerp(5.2, 3.6, smooth(u / OVER)), 0.9 + thud(since) * 0.16, lerp(2.4, 3.4, smooth(u / OVER)), 0.3, lerp(3.4, 3, smooth(u / 1.2)), 10.6]
    : ours ? [0, eye - Math.sin(Math.min(1, (u - IN) / 0.35) * Math.PI) * 0.3, 0, 0, eye, 10.6] : [lerp(-3.5, -2.5, along) * near, 0.65 + Array.from({ length: n }, (_, k) => thud(u - lands(k, n))).reduce((a, b) => a + b, 0) * 0.06, AT + lerp(-5.3, -5.7, along) * near, 0, 1.65, AT];
  const dx = tx - x, dz = tz - z, squash = since > 0 ? Math.exp(-since * 6) * Math.cos(since * 16) * 0.2 : 0;
  const kids = his || ours ? [] : Array.from({ length: n }, (_, k) => {
    const at = lands(k, n), v = (u - at + HOP) / HOP, off = k - (n - 1) / 2, clap = bump(u, CLAP), up = cheer * (1 - go), x0 = off * WIDE;
    /* each hand: across, up and toward us, in shares of their height: on guard, together, and held up high; aim: where the knuckles point, along the arm from the shoulder, tipped up a little on guard */
    const hands = [-1, 1].map(s => ({ side: s, x: s * lerp(lerp(0.27, 0.11, clap), 0.31, up), y: lerp(lerp(0.44, 0.46, clap), 1, up), z: lerp(lerp(0.3, 0.38, clap), 0.1, up) })).map(h => ({ ...h, aim: [h.x - h.side * 0.3, h.y - 0.14 - 0.35 * clap, h.z] }));
    return { x: lerp(x0, x + off * 0.8, go), y: v < 0 ? 9 : v < 1 ? 5 * (1 - v * v) : Math.abs(Math.sin((u - CHEER) * 9)) * 0.22 * up + smooth(go) * 1.5, z: lerp(AT, z + 0.9, go * go), tall: KID, hands, landed: u - at };
  });
  return { cam: { x, y, z, yaw: Math.atan2(-dx, dz), pitch: Math.atan2(ty - (ours ? eye : y), Math.hypot(dx, dz)) }, kids, corner: !his && !ours, clap: Math.max(...CLAPS.map(t => bump(u, t))), roar: his ? smooth((u - ROAR) / 0.2) : 0, cheer: his || ours ? 0 : cheer * (1 - go),
    drop: ours ? 1 - smooth((u - IN) / 0.4) : 0, cubo: his ? { y: u < LAND ? 9 * (1 - (u / LAND) ** 2) : 0, puff: -squash, turn: 0.12, rock: -0.12 * smooth((u - ROAR) / 0.2), wow: false, face: 'fierce' } : { wow: false, face: 'smile' } };
}
