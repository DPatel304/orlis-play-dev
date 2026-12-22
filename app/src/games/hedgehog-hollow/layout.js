/* Where Bop the Bears' five bears pop up (the owner, 2026-12-17: look B, "Autumn stumps", with "the hedgehogs popping up on the bottom and sides
   of the screen", and bears in place of hedgehogs). The Autumn theme side-on: three bears rise from behind a bank of leaf piles along the bottom,
   and one slides out sideways from behind a big old stump at each side.
   Spot 0 is the left stump, 1 to 3 the bottom from left to right, 4 the right stump.
   A bear's `up` (0..1) is how far out it is: 0 hidden, CUE_UP only its ears (bottom) or an ear and a cheek (side) showing, 1 fully out. */
import { BEAR_TALL, FACE_AT } from '../../../kit/index.js';

/* a bear's size (its s, a share of the screen's height; the picture is BEAR_TALL of it) */
export const BEAR = 0.3;
/* (no two bears ever overlap, all five up included: the bottom three stand closer in and lower than the side two) */
export const SPOTS = [
  { side: -1, y: 0.6 }, { x: 0.35, y: 0.924 }, { x: 0.5, y: 0.924 }, { x: 0.65, y: 0.924 }, { side: 1, y: 0.6 }
];
/* the stumps' inner edge, from the screen's edge (share of H), and the top of the bottom leaf bank (share of H) */
export const EDGE = 0.32, BANK_TOP = 0.86;
/* how far out a bear is while it cues (its ears wiggling above the cover) */
export const CUE_UP = 0.3;
/* spots side by side, for twins */
export const PAIRS = [[1, 2], [2, 3], [0, 4]];

export const bearS = (H) => BEAR * H;
const isSide = (i) => !!SPOTS[i].side;
/* the middle of bear i, in pixels: a bottom bear stays put, a side bear slides in from the stump */
export function bearX(i, up, W, H){
  const sp = SPOTS[i];
  if (!sp.side) return sp.x * W;
  const edge = sp.side < 0 ? EDGE * H : W - EDGE * H;
  return edge - sp.side * (-0.63 + 0.87 * up) * bearS(H);
}
/* the top of bear i's ears, in pixels: a bottom bear rises, a side bear stays at its height */
export function bearTop(i, up, W, H){
  const sp = SPOTS[i], s = bearS(H), feet = sp.y * H;
  return isSide(i) ? feet - 1.02 * s : feet + 0.12 * s - up * 1.14 * s;
}
/* the line a bottom bear is cut at (nothing of it below the leaf bank's foot), in pixels */
export const feetY = (i, H) => SPOTS[i].y * H;
/* the middle of bear i's face, in pixels */
export function faceXY(i, up, W, H){ return { x: bearX(i, up, W, H), y: bearTop(i, up, W, H) + FACE_AT * bearS(H) }; }
export { BEAR_TALL, FACE_AT, isSide };
