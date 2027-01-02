/* Bowling Bash's lane: one wide lane for everybody, its sizes in metres, where a place on it is on the screen, and how the ball and the pins move. x is across from the middle, y up, z ahead of the eyes.
   The pins are giants, twice as tall as Cubo, and light: a hit sends one up and away, turning over, and what it knocks on its way goes too. */
import { clamp } from '../../../kit/index.js';

export const HALF = 3.5, LINE = 6.7, RACK = LINE + 31, END = RACK + 4, BALL = 0.66, GIANT = 1.15, HELD = 0.33, PIN = { r: 0.4, h: 2.3, mid: 0.92 };      /* half the lane; where the children stand, the lane ends and the front pin is; a ball rolling and in the hand; mid: how high a pin's middle is */
export const EYE = 3, HORIZON = 0.33, LENS = 0.5 / Math.tan(20 * Math.PI / 180);                                                /* how high the eyes are, where they look (share of H), and the lens (shares of H at 1 m) */
export const SPOTS = [0, 1, 2, 3].flatMap(row => Array.from({ length: row + 1 }, (_, k) => [(k - row / 2) * 1.3, RACK + row * 0.86]));
/* the camera { x, y, z } looks straight down the lane from there; at the pins it stops with the front one as far off as it is from here in the picture of the lane's end */
export const HOME = { x: 0, y: EYE, z: 0 }, STOP = RACK - 10.4;
export const project = (W, H, x, y, z, cam = HOME) => { const k = LENS * H / Math.max(0.5, z - cam.z); return { x: W / 2 + k * (x - cam.x), y: H * HORIZON + k * (cam.y - y), k }; };

const NEAR = 1.2, AHEAD = 0.6, FADE = 0.86, WEAK = 0.62, PASS = 0.06, GLANCE = 0.5;      /* a pin that is hit takes the ones next to it (m) that lie the way it was sent (cosine), softer each time until it is too weak, a moment later (s); how hard a ball that only brushes a pin hits it */
const STEP = 1 / 120, GAIN = 13, DOWN = 13, UP = [7.4, 6.2, 8.2, 5.2, 7, 8.8, 5.8, 7.8, 6.6, 4.8], AWAY = [-0.9, 0.3, 1.05, -0.45, 0.75, -1.2, 0.45, 1.35, -0.75, 0.15];      /* gravity; how hard each pin flies up and which way it strays: every pin its own, always the same */
/* ten pins that drop in from the sky, the front one first */
export const rack = (drop = true, gold = false) => SPOTS.map(([x, z], n) => ({ n, x, z, x0: x, z0: z, y: drop ? 13 + n * 0.45 : 0, vx: 0, vy: 0, vz: 0, ax: 1, az: 0, tilt: 0, w: 0, turn: 0, up: true, age: 0, squash: 0, by: -1, gold }));
export const standing = (L) => L.pins.filter(p => p.up);

/* pin p is hit: off it goes along (dx, dz), `power` 0..1.4 hard, by child i */
function launch(p, dx, dz, power, i){
  const d = Math.hypot(dx, dz) || 1, n = p.n, side = dx / d * 1.8 + p.x * 1.1 + AWAY[n] * 1.7; p.up = false; p.age = 0; p.by = i; p.power = power; p.hx = dx / d; p.hz = dz / d; p.sent = false;
  p.vx = side * power; p.vz = (dz / d * 1.4 + AWAY[(n + 3) % 10] * 1.4 - 2.2) * power; p.vy = UP[n] * (0.45 + 0.55 * power); p.w = (5 + (n * 7 % 5)) * power;
  const v = Math.hypot(p.vx, p.vz) || 1; p.ax = p.vx / v; p.az = p.vz / v; p.y = Math.max(p.y, 0.02);
}
/* how high the middle of a pin is when it touches the ground, turned by `tilt` */
const rests = (tilt) => { const c = Math.cos(tilt), s = Math.abs(Math.sin(tilt)); return Math.max(PIN.mid * c + PIN.r * 0.7 * s, (PIN.mid - PIN.h) * c + 0.2 * s, PIN.r * s); };

function movePin(p, h, say){
  p.age += h; p.squash = Math.max(0, p.squash - h * 4);
  if (p.up){
    if (p.y > 0){ p.vy -= 26 * h; p.y += p.vy * h; if (p.y <= 0){ if (p.vy < -6) say('land', p); p.y = 0; p.vy = p.vy < -4 ? p.vy * -0.22 : 0; p.squash = Math.min(1, p.squash + 0.7); if (p.vy) p.y = 1e-4; } }
    return;
  }
  p.x += p.vx * h; p.z += p.vz * h; p.vy -= DOWN * h; p.y += p.vy * h; p.tilt += p.w * h; p.turn += p.w * 0.4 * h;
  const low = rests(p.tilt) - PIN.mid; if (p.y > low) return;
  if (p.vy < -3) say('clatter', p);
  p.y = low; p.vy = Math.abs(p.vy) > 1.6 ? Math.abs(p.vy) * 0.38 : 0; p.vx *= 0.8; p.vz *= 0.8;
  const flat = Math.round((p.tilt - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; p.w = p.vy ? p.w * 0.6 : (flat - p.tilt) * 9;      /* (it comes to lie on its side) */
}
/* a ball: { i, x, y, z, vy, vz, top: as fast as it gets, way: how much it goes across for each m along, bend: how that changes, r, grow: its full size, power, hits } */
function moveBall(b, h){
  if (!b.hits) b.vz = Math.min(b.top, b.vz + GAIN * h); b.way += b.bend * h; b.x += b.way * b.vz * h; b.z += b.vz * h; b.r = Math.min(b.grow, b.r + h * 1.5); b.spin += b.vz / b.r * h;
  if (b.z > END + 0.2){ b.vy -= DOWN * h; b.y += b.vy * h; return; }
  b.vy -= DOWN * h; b.y += b.vy * h; if (b.y < b.r){ b.y = b.r; b.vy = b.vy < -1.5 ? b.vy * -0.35 : 0; }
  const edge = HALF - b.r; if (Math.abs(b.x) > edge){ b.x = Math.sign(b.x) * edge; b.way *= -0.7; b.bend = 0; return 'rail'; }
}
/* the pins that still stand slide to `off` (m) from their places */
export const slide = (L, off) => { for (const p of L.pins) if (p.up) p.x = p.x0 = SPOTS[p.n][0] + off; };
/* the lane { pins, balls } goes on by dt; say(what, whose) hears 'rail' (ball), 'hit' (pin, ball), 'knock' (pin), 'clatter' and 'land' (pin) */
export function run(L, dt, say = () => {}){
  for (L.left = (L.left || 0) + dt; L.left >= STEP; L.left -= STEP){
    for (const p of L.pins) movePin(p, STEP, say);
    for (const b of L.balls){
      if (moveBall(b, STEP)) say('rail', b);
      for (const p of L.pins) if (p.up && p.y < 1.6 && Math.hypot(p.x - b.x, p.z - b.z) < b.r + PIN.r * 0.95){ launch(p, p.x - b.x, p.z - b.z + 0.25, b.power * (GLANCE + (1 - GLANCE) * (p.z - b.z) / (b.r + PIN.r)), b.i); b.vz *= b.hits++ ? 0.95 : 0.6; say('hit', p, b); }
    }
    for (const p of L.pins) if (!p.up && !p.sent && p.age > PASS){
      p.sent = true; if (p.power * FADE < WEAK) continue;
      for (const q of L.pins){ const x = q.x0 - p.x0, z = q.z0 - p.z0, d = Math.hypot(x, z); if (q.up && q.y < 1 && d < NEAR && (x * p.hx + z * p.hz) / d > AHEAD){ launch(q, x + p.hx * 0.3, z + p.hz * 0.3, p.power * FADE, p.by); say('knock', q); } }
    }
    if (L.balls.some(b => b.y < -2.5)) L.balls = L.balls.filter(b => b.y >= -2.5);
  }
}
/* how far a standing pin leans as a ball comes close: it trembles */
export const tremble = (p, balls, t) => { let k = 0; for (const b of balls) if (b.z < p.z) k = Math.max(k, clamp(1 - (p.z - b.z) / 2.6, 0, 1)); return Math.sin(t * 46 + p.n * 2) * 0.05 * k; };
