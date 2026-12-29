/* Basketball Shootout's court, in metres, and the ball's physics: plain numbers, no pictures, so the 3D view (view3d.js), the flat one (art.js) and the tests all read the same place.

   We look out of our own eyes: one camera in the middle, and each child's hoop straight ahead of it along a line of their own (yaw), so everybody's shot is a straight one.
   A child's own space: x across, y up from the ground, z how far ahead of the eyes. */
import { clamp } from '../../../kit/index.js';

export const EYE = 1.6, LIFT = 0.15, HALF = 0.72;                 /* the eyes' height, how far over their level the middle of the picture is, and half the picture's width, a metre ahead (they look level, so every post stands straight) */
export const FAR = 4.6, RIM_Y = 2.6, RIM = 0.27, TUBE = 0.022;     /* the hoop: how far, how high, the rim's radius and its bar's */
export const BOARD = { w: 0.97, h: 0.68, y: 0.24, z: 0.42, d: 0.06 };      /* the board's size, its middle over the rim, its face behind the rim's middle, how thick */
export const BALL = 0.115, NET = 0.38;                              /* the ball's radius, how deep the net hangs */
const GAPS = [0, 0.5, 0.44, 0.33];                                  /* between two hoops across the picture, a metre ahead */
const G = 9.8, OVER = 0.7, STEP = 1 / 240;                          /* gravity, how far over the rim a shot peaks, the physics' own step (s) */

/* the court for n children: yaw(slot), how far ahead a ball is held, how far a hoop may glide (so no two touch and no rim leaves the picture), how far to the side hands may go */
export const court = (n) => ({ n, yaw: (slot) => Math.atan((slot - (n - 1) / 2) * GAPS[n - 1]), hold: n > 3 ? 1.5 : 1.2, sway: n > 3 ? 0.45 : 0.7, side: n > 3 ? 0.1 : 0.22 });

/* a point of a child's space in a W x H picture: { x, y, k: pixels to a metre there } */
export function project(W, H, yaw, x, y, z){
  const X = z * Math.sin(yaw) + x * Math.cos(yaw), Z = z * Math.cos(yaw) - x * Math.sin(yaw), k = W / 2 / HALF / Math.max(0.05, Z);
  return { x: W / 2 + X * k, y: H / 2 - (y - EYE - LIFT * Z) * k, k };
}

/* a shot from p that comes down through the height of the rim at (x, z): its velocity, and how long it takes */
export function aim(p, x, z){
  const top = Math.max(p.y, RIM_Y) + OVER, vy = Math.sqrt(2 * G * (top - p.y)), secs = vy / G + Math.sqrt(2 * (top - RIM_Y) / G);
  return { vx: (x - p.x) / secs, vy, vz: (z - p.z) / secs, secs };
}
export const flightSecs = (y) => aim({ x: 0, y, z: 0 }, 0, 0).secs;

/* push a ball out of something it is touching: n the way out, deep how far in, vx the hoop's own speed; true if it hit */
function bounce(b, nx, ny, nz, deep, vx, back){
  b.x += nx * deep; b.y += ny * deep; b.z += nz * deep;
  const v = (b.vx - vx) * nx + b.vy * ny + b.vz * nz; if (v >= 0) return 0;
  b.vx -= (1 + back) * v * nx; b.vy -= (1 + back) * v * ny; b.vz -= (1 + back) * v * nz; return -v;
}
/* move a ball on to the time `now`: it falls, comes off the rim, the board and the ground, and hangs a moment in the net. hoopAt(t) where the hoop is.
   tell(what, speed) hears 'rim', 'board', 'ground', and once 'in' or 'miss'. In fixed steps, so the same shot always ends the same way */
export function fly(b, now, hoopAt, tell = () => {}){
  while (b.t + STEP <= now){
    const h0 = hoopAt(b.t), h = hoopAt(b.t += STEP), hv = (h - h0) / STEP, was = b.y;
    b.vy -= G * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.z += b.vz * STEP;
    const x = b.x - h, y = b.y - RIM_Y, z = b.z - FAR, r = Math.hypot(x, z) || 1e-6;
    if (b.netted){                                                   /* (in the net: it goes where the net goes, and slows) */
      if (y > -NET){ b.x = h + x * 0.97; b.z = FAR + z * 0.97; b.vx = hv; b.vz *= 0.97; b.vy = Math.max(b.vy, -2.4); }
    } else {
      const rx = x / r * (r - RIM), rz = z / r * (r - RIM), d = Math.hypot(rx, y, rz) || 1e-6;
      if (d < BALL + TUBE){ const hit = bounce(b, rx / d, y / d, rz / d, BALL + TUBE - d, hv, 0.5); if (hit > 0.4) tell('rim', hit); }
      const bx = x - clamp(x, -BOARD.w / 2, BOARD.w / 2), by = y - clamp(y, BOARD.y - BOARD.h / 2, BOARD.y + BOARD.h / 2), bz = z - clamp(z, BOARD.z, BOARD.z + BOARD.d), e = Math.hypot(bx, by, bz);
      if (e > 0 && e < BALL){ const hit = bounce(b, bx / e, by / e, bz / e, BALL - e, hv, 0.62); if (hit > 0.4) tell('board', hit); }
      if (was > RIM_Y && b.y <= RIM_Y && r < RIM - TUBE){ b.netted = true; b.done || tell('in', 0); b.done = true; }
      else if (!b.done && b.vy < 0 && y < -0.5){ b.done = true; tell('miss', 0); }
    }
    if (b.y < BALL && b.vy < 0){ tell('ground', -b.vy); b.y = BALL; b.vy *= -0.6; b.vx *= 0.7; b.vz *= 0.7; b.landed ??= b.t; }
  }
  return b;
}
/* does this ball go in, if the hoop stays where hoopAt says? (played out on a copy) */
export function goesIn(b, hoopAt){ let yes = false; fly({ ...b }, b.t + 4, hoopAt, (what) => { yes ||= what === 'in'; }); return yes; }
