/* Bowling Bash's lane: its sizes in metres, where a place on it is on the screen, and how the ball and the pins move. x is across from the lane's middle, y up, z along it from where the ball is let go.
   PHYSICS, in fixed small steps: the ball is a heavy disc, a pin a light one. A pin that is hit slides off and topples the way it was sent; the ball turns aside a little. A toppling pin sweeps the
   floor as far as it reaches, and what it touches goes too, so pins take each other down as real ones do. One that is only brushed wobbles and stands. */
import { clamp } from '../../../kit/index.js';

export const HALF = 0.78, GUTTER = 0.2, LONG = 4.6, BALL = 0.23, GIANT = 0.42, PIN = { r: 0.125, h: 0.66 };
const GAP = 0.37, END = LONG + GAP * 3 + 0.35, STEP = 1 / 120, HEAVY = 5, BOUNCE = 0.5, TIP = 0.2;      /* TIP: a pin leaning further than this goes over (radians) */
export const SPOTS = [0, 1, 2, 3].flatMap(row => Array.from({ length: row + 1 }, (_, k) => [(k - row / 2) * GAP, LONG + row * GAP * 0.87]));

/* ---------- the picture ---------- */
/* for each number of children: how high the eyes are (m) and how long the lens is (shares of H), so a lane fills its part of the screen */
export const HORIZON = 0.25, VIEWS = [{ eye: 1.6, lens: 2 }, { eye: 1.95, lens: 1.7 }, { eye: 2.7, lens: 1.45 }, { eye: 3.45, lens: 1.35 }];
/* how far ahead of the eyes the ball is let go */
export const startOf = ({ eye, lens }) => lens * eye / (1 - HORIZON) + 0.75;
/* a place on the lane of the child in place `slot` of n -> { x, y, k: a metre there } in pixels */
export function project(W, H, n, slot, x, y, z){
  const V = VIEWS[n - 1], k = V.lens * H / (startOf(V) + z);
  return { x: W * (slot + 0.5) / n + k * x, y: H * HORIZON + k * (V.eye - y), k };
}

/* ---------- the ball and the pins ---------- */
const spot = ([x, z], n) => ({ n, x, z, vx: 0, vz: 0, tilt: 0, tv: 0, ax: 0, az: 1, down: false });
export const rack = () => SPOTS.map(spot);
/* the pins still up, set straight on their spots again */
export const again = (pins) => pins.filter(p => !p.down).map(p => spot(SPOTS[p.n], p.n));
const moving = (p) => p.tv !== 0 || p.tilt > 0 && !p.down || Math.hypot(p.vx, p.vz) > 0.15;

/* send a pin off at (vx, vz) m/s: a brush only makes it wobble */
function send(p, vx, vz){
  const v = Math.hypot(vx, vz); if (v < 0.05) return;
  if (v > 0.9){ p.vx += vx; p.vz += vz; }
  if (!p.down){ p.ax = vx / v; p.az = vz / v; p.tv = Math.max(p.tv, v * (v > 0.9 ? 2.2 : 1.7)); }
}
/* how near a pin, standing or on its way down, comes to (x, z): [distance, from it to there x, z] */
function near(p, x, z){
  const u = clamp((x - p.x) * p.ax + (z - p.z) * p.az, 0, Math.sin(p.tilt) * PIN.h * 0.85), dx = x - p.x - p.ax * u, dz = z - p.z - p.az * u;
  return [Math.hypot(dx, dz) || 1e-6, dx, dz];
}
function movePin(p, h){
  p.x += p.vx * h; p.z += p.vz * h; const slow = Math.exp(-h * 2.5); p.vx *= slow; p.vz *= slow;
  const wall = HALF + GUTTER - PIN.r; if (Math.abs(p.x) > wall){ p.x = Math.sign(p.x) * wall; p.vx *= -0.4; }      /* (the sides of the pins' end) */
  if (!p.tv && !p.tilt || p.tilt >= Math.PI / 2 && !p.tv) return;
  p.tv += (p.tilt > TIP ? 22 * Math.sin(p.tilt) : -45 * p.tilt - p.tv * 2) * h; p.tilt += p.tv * h;
  if (p.tilt > TIP) p.down = true;
  if (p.tilt <= 0) p.tilt = p.tv = 0;
  if (p.tilt >= Math.PI / 2){ p.tilt = Math.PI / 2; p.tv = p.tv > 3 ? -p.tv * 0.22 : 0; }
}
/* the ball: { x, y, z, vx, vz, r, bend: how it is being leaned aside (m/s2), gutter } ; off: how far the rack has slid; bumpers: rails that keep it on the lane */
function moveBall(b, L, h, say){
  b.vx += b.bend * h; b.x += b.vx * h; b.z += b.vz * h;
  if (b.z > END){ b.vy = (b.vy || 0) - 9.8 * h; b.y += b.vy * h; if (b.y < -1.2) L.ball = null; return; }
  b.vy = b.y > b.r ? (b.vy || 0) - 9.8 * h : 0; b.y = b.gutter ? Math.max(-b.r * 0.5, b.y - h * 2) : Math.max(b.r, b.y + b.vy * h);
  const edge = L.bumpers ? HALF - Math.min(b.r, 0.3) : HALF;
  if (b.gutter || Math.abs(b.x) < edge) return;
  if (L.bumpers || b.r > BALL){ b.x = Math.sign(b.x) * edge; b.vx *= -0.6; b.bend = 0; say('rail'); }
  else { b.gutter = true; b.x = Math.sign(b.x) * (HALF + GUTTER / 2); b.vx = b.bend = 0; say('gutter'); }
}
/* a lane { ball, pins, bumpers, off } goes on by dt; say(what, how hard) hears 'rail', 'gutter' and 'pin' */
export function run(L, dt, say = () => {}){
  for (L.left = (L.left || 0) + dt; L.left >= STEP; L.left -= STEP){
    if (L.ball) moveBall(L.ball, L, STEP, say);
    const b = L.ball;
    for (const p of L.pins){
      movePin(p, STEP);
      if (b && !b.gutter && b.y > 0){
        const [d, dx, dz] = near(p, b.x - L.off, b.z), nx = -dx / d, nz = -dz / d, rel = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz;
        if (d < b.r + PIN.r && rel > 0){
          const j = (1 + BOUNCE) * rel / (1 + 1 / HEAVY); if (!p.down) say('pin', rel);
          if (!p.down && b.r === BALL){ b.vx -= j * nx / HEAVY; b.vz = Math.max(1.5, b.vz - j * nz / HEAVY); }
          send(p, j * nx, j * nz);
        }
      }
      if (!p.tv && Math.hypot(p.vx, p.vz) < 0.3) continue;
      const v = Math.max(Math.hypot(p.vx, p.vz), p.tv * PIN.h * 0.5);
      for (const q of L.pins){
        if (q === p || q.down || q.tv) continue;
        const [d, dx, dz] = near(p, q.x, q.z); if (d > PIN.r * 2) continue;
        send(q, v * 0.55 * (dx / d * 0.6 + p.ax * 0.4), v * 0.55 * (dz / d * 0.6 + p.az * 0.4)); p.vx *= 0.7; p.vz *= 0.7; say('pin', v * 0.5);
      }
    }
  }
}
export const still = (L) => !L.ball && !L.pins.some(moving);
