/* Where Hedgehog Hollow's five rocks sit (shares of the screen): the meadow seen from above at a slant (no sky: the owner, 2026-12-14,
   "all we see is the ground"), the rocks standing on it, spaced out in a staggered W: three further up, two lower down. All kept in from
   both sides (clear of the move card, 0159) and low enough that a small child far from the camera can reach the upper faces
   (the playtest rig's 1c: the faces sit between 0.42 and 0.74 of the screen's height).
   (x, y) is the middle of a rock's foot. The rock is the Base's mossy rock: a big boulder and a small one beside it; `flip` mirrors it,
   so the big boulder is always on the side toward the middle. Its hedgehog lives behind the big boulder. */
export const HOLES = [
  { x: 0.22, y: 0.67, flip: true }, { x: 0.5, y: 0.65, flip: false }, { x: 0.78, y: 0.67, flip: false },
  { x: 0.36, y: 0.985, flip: true }, { x: 0.64, y: 0.985, flip: false }
];
/* a rock's height, and a hedgehog's (fully up), as shares of the screen's height; the hedgehog is narrower than the big boulder, so
   nothing of it shows past the rock's sides while it hides */
export const ROCK = 0.2, HOG = 0.75 * ROCK;
/* the big boulder's middle, from the rock's middle, as a share of the rock's height (the painting is 496 x 310, its boulder centred at
   x 165) */
const BOULDER = -0.27;
export const rockH = (i, H) => ROCK * H;
export const hogH = (i, H) => HOG * H;
export const rockXY = (i, W, H) => ({ x: HOLES[i].x * W, y: HOLES[i].y * H });
/* where hedgehog i stands: behind the big boulder */
export const holeXY = (i, W, H) => ({ x: HOLES[i].x * W + (HOLES[i].flip ? -1 : 1) * BOULDER * ROCK * H, y: HOLES[i].y * H });
/* its feet line, in pixels: low enough that a hidden hedgehog is wholly behind the boulder, high enough that one fully up shows its
   whole face with its paws on the boulder's top */
export const footY = (i, H) => HOLES[i].y * H - rockH(i, H) * 0.85;
