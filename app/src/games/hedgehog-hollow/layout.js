/* Where Bop the Bears' seven bears pop up (the owner, 2026-12-23: no leaf piles, and zoomed out about 1.5 times "so it is more challenging"):
   each one hides behind a tree stump on the autumn meadow. The two at the screen's sides slide out sideways; the five in the meadow (two
   further back, three in front) rise straight up.
   Spot 0 is the left stump, 1 and 2 the back row, 3 to 5 the front row, 6 the right stump.
   A bear's `up` (0..1) is how far out it is: 0 hidden, 1 fully out. */
import { BEAR_TALL, FACE_AT } from '../../../kit/index.js';

/* a bear's size (its s, a share of the screen's height; the picture is BEAR_TALL of it) and a stump's height (a share of H) */
export const BEAR = 0.2, STUMP = 0.22, SIDE_STUMP = 0.31;
/* y is the foot of the stump (share of H); listed back to front, except the sides. No two bears ever overlap, all seven up included */
export const SPOTS = [
  { side: -1, y: 0.73 }, { x: 0.38, y: 0.8 }, { x: 0.62, y: 0.8 }, { x: 0.26, y: 0.97 }, { x: 0.5, y: 0.97 }, { x: 0.74, y: 0.97 }, { side: 1, y: 0.73 }
];
/* the side stumps' inner edge, from the screen's edge (share of H) */
export const EDGE = 0.213;
/* spots side by side, for twins */
export const PAIRS = [[1, 2], [3, 4], [4, 5], [0, 6]];

export const bearS = (H) => BEAR * H;
export const isSide = (i) => !!SPOTS[i].side;
/* the middle of bear i, in pixels: a meadow bear stays put, a side bear slides out from its stump */
export function bearX(i, up, W, H){
  const sp = SPOTS[i];
  if (!sp.side) return sp.x * W;
  const edge = sp.side < 0 ? EDGE * H : W - EDGE * H;
  return edge - sp.side * (-0.63 + 0.92 * up) * bearS(H);
}
/* the top of bear i's ears, in pixels: a meadow bear rises from just under its stump's rim, a side bear stays at its height */
export function bearTop(i, up, W, H){
  return SPOTS[i].y * H - (isSide(i) ? 1.45 * bearS(H) : (STUMP - 0.02 + 0.18 * up) * H);
}
/* the line a meadow bear is cut at (nothing of it below its stump), in pixels */
export const feetY = (i, H) => (SPOTS[i].y - 0.03) * H;
/* the middle of bear i's face, in pixels */
export function faceXY(i, up, W, H){ return { x: bearX(i, up, W, H), y: bearTop(i, up, W, H) + FACE_AT * bearS(H) }; }
export { BEAR_TALL, FACE_AT };
