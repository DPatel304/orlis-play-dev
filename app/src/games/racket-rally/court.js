/* Racket Rally's court, in metres, and how a ball flies over it: plain numbers, so the 3D view, the flat one and the rules all read the same place.
   x across (0 in the middle), y up from the ground, z how far ahead of our eyes. We look level; the picture is shifted down so the court fills it. */
import { lerp } from '../../../kit/index.js';

export const EYE = 2.5, HORIZON = 0.4, LENS = 0.95;                  /* the eyes' height; the horizon and the camera's length (shares of H) */
export const ME = 4, NET = 7.5, HIM = 11.5, NET_H = 1.05;            /* how far ahead we hit the ball, the net is, and Cubo runs; the net's height */
export const WIDE = 4.3, SIDE = 5, BACK = 12.6;                      /* the furthest to the side a shot lands; the court's side line and back line */

/* a place in a W x H picture: { x, y, k: pixels to a metre there } */
export function project(W, H, { x, y, z }){
  const k = LENS * H / Math.max(0.4, z); return { x: W / 2 + x * k, y: H * HORIZON + (EYE - y) * k, k };
}
/* where a ball is, u (0..1, then on past) of the way from `from` to `to`: up over the net (arc: how high), down to the ground at `bounce` of the way, and up again; bounce 0: it never touches the ground */
export function along({ from, to, bounce, arc }, u){
  const first = u < bounce, s = first ? u / bounce : (u - bounce) / (1 - bounce), [y0, y1, up] = first ? [from.y, 0, arc] : [bounce ? 0 : from.y, to.y, bounce ? 0.35 : arc];
  const y = lerp(y0, y1, s) + up * 4 * s * (1 - s);
  return { x: lerp(from.x, to.x, u), y: Math.abs(y) * (y < 0 ? 0.6 : 1), z: lerp(from.z, to.z, u) };
}
