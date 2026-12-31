/* Cubo Putt's course, in metres, and how a ball rolls on it: plain numbers, no pictures, so the picture (view3d.js), the game and the tests all read the same place.
   Five greens lie side by side on the beach. x runs to the right along all of them, y away from the children, h up. */
import { clamp } from '../../../kit/index.js';

export const ROUND = 90, FINALE = 75, CELEBRATE = 87.5;
export const BALL = 0.17, HALF = 3.5, NEAR = -0.9, RAIL = 0.13, GAP = 9.5;      /* a ball's radius; half a green's width, where it begins (y), half a rail's width; from one green's middle to the next */
const DRAG = 3, SLOPE = 6, BACK = 0.72, STEP = 1 / 120;                         /* how fast felt slows a ball, how hard a slope pulls it (m/s2), how much speed a rail gives back, the physics' own step (s) */
export const SAILS = { y: 5, high: 2.35, long: 1.95, speed: 1.05, gate: 0.75, shut: 0.27 };   /* the windmill: where it stands, its hub, a sail, turns (rad/s), half its gate, and how near to straight down a sail bars it (rad) */

/* the greens: from when, how long (y), rails inside it [x, y, x, y], the cup, and the way round for whoever has lost theirs. mound: the cup is on top of one. mill: the windmill. rush: a big cup that glides, and a new ball at once */
export const HOLES = [
  { from: 0, end: 8.2, cup: [0, 6.6] },
  { from: 18, end: 9.4, rails: [[-HALF, 3.4, -0.4, 3.4], [HALF, 6.1, 0.6, 6.1]], cup: [-1.5, 8], way: [[0.9, 3.8]] },
  { from: 37, end: 9.4, mill: true, rails: [[-HALF, SAILS.y, -SAILS.gate, SAILS.y], [SAILS.gate, SAILS.y, HALF, SAILS.y]], cup: [2.6, 7.8], way: [[0, SAILS.y + 0.4]] },
  { from: 56, end: 9.4, mound: { high: 0.7, wide: 2.3 }, cup: [0, 6] },
  { from: FINALE, end: 9.4, rush: true, r: 1.25, cup: [0, 6.4] }
].map((o, n) => {
  const X = (n - 2) * GAP, move = ([x, y, x2, y2]) => x2 == null ? [x + X, y] : [x + X, y, x2 + X, y2], w = HALF;
  return { r: 0.36, ...o, n, x: X, cup: move(o.cup), way: (o.way || []).map(move), rails: [[-w, NEAR, w, NEAR], [w, NEAR, w, o.end], [w, o.end, -w, o.end], [-w, o.end, -w, NEAR], ...(o.rails || [])].map(move) };
});
export const holeAt = (t) => HOLES.findLast(h => t >= h.from);
export const endOf = (h) => HOLES[h.n + 1]?.from ?? CELEBRATE;
/* where the cup is (only the last one moves) */
export const cupAt = (h, t) => [h.cup[0] + (h.rush ? Math.sin((t - h.from) * 0.55) * 1.8 : 0), h.cup[1]];
/* the felt's height: flat, but for a mound with a flat top */
export function heightAt(h, x, y){ return h.mound ? h.mound.high * Math.exp(-((Math.hypot(x - h.cup[0], y - h.cup[1]) / h.mound.wide) ** 4)) : 0; }
/* how far (rad) the nearest sail is from straight down */
export const sailOff = (t) => { const a = (t * SAILS.speed) % (Math.PI / 2); return Math.min(a, Math.PI / 2 - a); };

export const speedFor = (metres) => Math.sqrt(2 * DRAG * metres);
/* push a ball out of what it is in: nx, ny the way out, deep how far in; how hard it hit */
function bounce(b, nx, ny, deep){
  b.x += nx * deep; b.y += ny * deep; const v = b.vx * nx + b.vy * ny; if (v >= 0) return 0;
  b.vx -= (1 + BACK) * v * nx; b.vy -= (1 + BACK) * v * ny; return -v;
}
/* roll a ball on for dt. at: when (for what moves), help: how strongly the cup draws a slow ball in, crab: { x, y } or null, tell(what, how hard) hears 'rail', 'sail', 'crab', and at the end 'in' or 'stop'. Always the same for the same putt */
export function roll(b, h, dt, at, { help = 1, crab = null, tell = () => {} } = {}){
  b.left = (b.left || 0) + dt;
  while (b.left >= STEP && !b.done){
    b.left -= STEP; const t = at - b.left, [cx, cy] = cupAt(h, t), dx = cx - b.x, dy = cy - b.y, far = Math.hypot(dx, dy) || 1e-6, was = Math.hypot(b.vx, b.vy), e = 0.02;
    const sx = (heightAt(h, b.x + e, b.y) - heightAt(h, b.x - e, b.y)) / e / 2, sy = (heightAt(h, b.x, b.y + e) - heightAt(h, b.x, b.y - e)) / e / 2, pull = far < h.r * 2.6 && was < 3 ? 5 * help : 0;
    if (far < h.r && was < (h.rush ? 10 : 5.2) * (1.15 - 0.5 * far / h.r)){ b.done = 'in'; tell('in', was); return; }
    b.vx += (dx / far * pull - sx * SLOPE) * STEP; b.vy += (dy / far * pull - sy * SLOPE) * STEP;
    const v = Math.hypot(b.vx, b.vy), slow = Math.max(0, v - DRAG * STEP) / (v || 1); b.vx *= slow; b.vy *= slow; b.x += b.vx * STEP; b.y += b.vy * STEP;
    if (v < DRAG * STEP * 1.5 && Math.hypot(sx, sy) * SLOPE < DRAG && pull < DRAG){ b.vx = b.vy = 0; b.done = 'stop'; tell('stop', 0); return; }
    for (const [x0, y0, x1, y1] of h.rails){
      const ux = x1 - x0, uy = y1 - y0, u = clamp(((b.x - x0) * ux + (b.y - y0) * uy) / (ux * ux + uy * uy), 0, 1), px = b.x - x0 - ux * u, py = b.y - y0 - uy * u, d = Math.hypot(px, py) || 1e-6;
      if (d < BALL + RAIL){ const hard = bounce(b, px / d, py / d, BALL + RAIL - d); if (hard > 0.5) tell('rail', hard); }
    }
    /* a sail in the gate sends it back the way it came */
    if (h.mill && sailOff(t) < SAILS.shut && Math.abs(b.x - h.x) < SAILS.gate && Math.abs(b.y - SAILS.y + 0.35) < BALL + 0.08){ const n = b.y < SAILS.y - 0.35 ? -1 : 1, hard = bounce(b, 0, n, BALL + 0.08 - Math.abs(b.y - SAILS.y + 0.35)); if (hard > 0.5) tell('sail', hard); }
    if (crab){ const px = b.x - crab.x, py = b.y - crab.y, d = Math.hypot(px, py) || 1e-6; if (d < BALL + 0.45){ const hard = bounce(b, px / d, py / d, BALL + 0.45 - d); if (hard > 0.3) tell('crab', hard); } }
  }
}
/* two balls that touch swap what they had towards each other; true if they knocked */
export function knock(a, b){
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6; if (d >= BALL * 2) return false;
  const nx = dx / d, ny = dy / d, deep = (BALL * 2 - d) / 2, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; a.x -= nx * deep; a.y -= ny * deep; b.x += nx * deep; b.y += ny * deep;
  if (v > 0){ a.vx -= v * nx; a.vy -= v * ny; b.vx += v * nx; b.vy += v * ny; } return v > 0.3;
}
/* the next place to putt for from (x, y): the first bend still ahead, else the cup */
export const aimFor = (h, x, y, t) => h.way.find(w => y < w[1] - 0.5) || cupAt(h, t);

/* ---------- the camera ---------- behind and over the children, the same for every green: at x it looks straight away from them */
export const EYE = { y: -7.3, h: 7.1, tilt: 0.57, half: 0.35 };                  /* where it is, how far it looks down (rad), half the picture's height a metre ahead */
export function project(W, H, camX, x, y, h = 0){
  const Y = y - EYE.y, D = h - EYE.h, c = Math.cos(EYE.tilt), s = Math.sin(EYE.tilt), deep = Math.max(0.1, Y * c - D * s), k = H / 2 / EYE.half / deep;
  return { x: W / 2 + (x - camX) * k, y: H / 2 - (D * c + Y * s) * k, k };
}
/* the spot on the felt under a place in the picture (for the mouse) */
export function groundAt(W, H, camX, px, py){
  const c = Math.cos(EYE.tilt), s = Math.sin(EYE.tilt), u = (px - W / 2) / (H / 2) * EYE.half, v = Math.min((H / 2 - py) / (H / 2) * EYE.half, s / c - 0.2), k = EYE.h / (s - v * c);
  return { x: camX + u * k, y: EYE.y + (c + v * s) * k };
}

/* ---------- the plan of the round ---------- */
export const CRAB = 47, GOLD = [10, 28, 66];
export const SURPRISES = [...HOLES.slice(1, 4).map(h => [h.from, 'hole']), ...GOLD.map(t => [t, 'gold']), [CRAB, 'crab'], [FINALE, 'finale'], [CELEBRATE, 'celebrate']].sort((a, b) => a[0] - b[0]);
/* the pacing checker's timeline: they putt all along; from the second green on there is something to aim round */
export function timeline(){
  const acts = Array.from({ length: Math.floor(CELEBRATE / 4) }, (_, k) => 4 + k * 4).map(t => ({ t, move: t < 20 || t % 8 ? 'putt' : 'lean', kind: 'action' }));
  return {
    secs: ROUND, short: true,
    zones: [['straight on', 0, 25, 'warm'], ['bends and windmill', 25, 50, 'build'], ['crab and hill', 50, FINALE, 'peak'], ['the big cup', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...SURPRISES.map(([t, move]) => ({ t, move, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'putt', extra: ['lean'] }, cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}
