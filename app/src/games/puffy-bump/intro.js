/* Puffy Bump's entrance, before the first Ready, Set, GO!: one penguin climbs onto the quiet ice and has a look round; then the whole gang, and a big papa who makes it rock; the children's own Cubos hop onto their floes and cheer;
   and the penguins slide off into the sea to wait for them. It ends on the picture play begins with. Pure: where we look from and who stands where; game.js draws it. Lengths in screen heights, times in seconds. */
import { clamp, lerp } from '../../../kit/index.js';
import { aboard, BIRD, CLIMB, ease, HALF, PAPA, TOP } from './bump.js';

const HOP = 0.5, WALK = 0.3, SLIDE = 0.55;
export const CUT = 4.3, THUMP = 3.3, GLAD = 3.45, MEET = 4.9, CHEER = 5.9, LEAVE = 6.5, SECS = 7.9;
/* the penguins: when each pops up, at which end, where it walks to, its size */
export const GANG = [[0.1, 1, 0.12, BIRD], [1.3, -1, -0.16, BIRD], [1.45, 1, 0.32, BIRD], [1.6, -1, -0.34, BIRD], [1.8, -1, -0.54, BIRD], [THUMP - CLIMB, 1, 0.57, PAPA]].map(([at, side, to, r], n) => ({ at, side, to, r, goes: LEAVE + n * 0.07 }));
export const lands = (k, n) => MEET + k * Math.min(0.25, 0.8 / n);
/* where we look from (two at the same time: a cut): [when, x, y, how close]. Close by the first penguin, back for the gang, along the floes (always as close: a Cubo is kept as a picture a size), and back to where we play from */
const shots = (xs) => [[0, 0.62, 0.74, 2.5], [1.5, 0.5, 0.7, 2.3], [2.9, 0, 0.5, 1], [CUT, 0, 0.5, 1], [CUT, xs[0], 0.82, 1.8], [MEET, xs[0], 0.82, 1.8], [CHEER - 0.1, xs.at(-1), 0.82, 1.8], [LEAVE, 0, 0.5, 1], [SECS, 0, 0.5, 1]];

/* u seconds in, with the children's floes at xs: the camera, how the ice tips, the penguins, and how high above its floe each Cubo is (null: not here yet) */
export function entrance(u, xs){
  const S = shots(xs), k = clamp(S.findLastIndex(s => u >= s[0]), 0, S.length - 2), e = ease((u - S[k][0]) / (S[k + 1][0] - S[k][0])), [x, y, zoom] = [1, 2, 3].map(m => lerp(S[k][m], S[k + 1][m], e));
  const v = u - THUMP, tip = v < 0 ? 0 : 0.13 * (1 - Math.exp(-3 * v) * Math.cos(8 * v)) * (1 - ease((u - LEAVE) / 0.9)), at = (s, h) => [Math.cos(tip) * s + Math.sin(tip) * h, TOP + Math.sin(tip) * s - Math.cos(tip) * h];
  const birds = GANG.filter(b => u >= b.at).map((b) => {
    const { side, to, r, goes } = b, tall = r * 2.5, on = u - b.at - CLIMB, from = side * (HALF - 0.09), far = Math.abs(from - to), way = Math.sign(to - from), s = from + way * Math.min(far, Math.max(0, on) * WALK), glad = u > GLAD && u < CUT;
    if (on < 0) return { tall, ...aboard(1 + on / CLIMB, tall, -side, at(from, r), tip, u) };
    if (u > goes){ const w = (u - goes) / SLIDE, off = Math.max(0, w - 1) * SLIDE, [bx, by] = at(s + side * (HALF + 0.03 - Math.abs(s)) * Math.min(1, w) ** 2 + side * off * 0.5, r); return { x: bx, y: by + off * off * 1.6, tall, pose: 'flap', turn: tip + side * 1.45 * ease(w * 3) }; }
    const [bx, by] = at(s, r + (glad ? Math.abs(Math.sin((u - GLAD) * 9 + s * 9)) * 0.03 : v > 0 && r < PAPA ? Math.max(0, 0.05 - v * v * 1.5) * Math.min(1, v * 12) : 0));
    return { x: bx, y: by, tall, pose: glad ? 'flap' : 'stand', face: glad ? 'happy' : 'smile', turn: tip + (s !== to ? Math.sin(u * 13) * 0.12 : 0) };
  });
  const kids = xs.map((_, n) => { const w = (u - lands(n, xs.length) + HOP) / HOP; return w < 0 ? null : w < 1 ? 0.5 * (1 - w * w) : u > CHEER ? Math.abs(Math.sin((u - CHEER) * 8 + n)) * 0.03 * (1 - ease((u - SECS + 0.5) / 0.4)) : 0; });
  return { cam: { x, y, zoom }, tip, birds, kids };
}
/* where the sea is when a penguin of the gang falls in, and when */
export const SPLASHES = GANG.map(b => ({ at: b.goes + SLIDE + 0.3, x: b.side * (HALF + 0.18), r: b.r }));
