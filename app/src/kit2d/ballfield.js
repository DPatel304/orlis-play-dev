/* Big Swing's ballpark as a little world with a camera (2D kit, drawn with a simple perspective so the camera can rise and follow a hit ball; the owner,
   2026-12-08: "the view needs to be a little higher ... the camera should follow the ball and see where it lands").
   World units are metres of a toy park: home plate at the origin, x to the right, y up, z out towards centre field. The bases are 18 m apart, Lobbo's mound is
   13 m out, the outfield fence is an arc FENCE m from home between the foul lines (45 degrees either side), a little higher than a grown-up.
   A camera is { P: [x, y, z], T: [x, y, z], f } (where it is, what it looks at, the focal length in screen heights). project() turns a world point into
   { x, y, s, z } (s: screen pixels per metre there); the drawing functions paint the sky, the hills, the field, the fence and the fielders. */
import { color, alpha } from '../games/assets/palette.js';
import { OBJECT } from '../games/balloon-look.js';
import { star } from './ballpark.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const FENCE = 62;               /* the outfield fence, metres from home */
export const FENCE_H = 2.6;
export const BASE_GAP = 18;
export const MOUND_Z = 13;
export const FOUL = Math.PI / 4;       /* the foul lines, either side of straight out */
const D = BASE_GAP / Math.SQRT2;
export const BASES = { home: [0, 0], first: [D, D], second: [0, 2 * D], third: [-D, D] };
/* where the fielders wait (x, z): three in the outfield, two in the infield */
export const FIELDERS = [[-27, 40], [0, 48], [27, 40], [-12, 24], [12, 24]];
/* the home camera: a little up and behind the batter, looking out over the diamond (higher than the first build) */
export const HOME_CAM = { P: [0.4, 6.5, -11], T: [0.4, 0, 12], f: 1.6 };

/* ---------- the camera ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/* the camera's frame, for this screen */
export function view(cam, W, H){
  const fwd = norm(sub(cam.T, cam.P)), right = norm(cross([0, 1, 0], fwd)), up = cross(fwd, right);
  return { P: cam.P, fwd, right, up, f: cam.f * H, W, H, near: 0.4 };
}
const toCam = (v, p) => { const d = sub(p, v.P); return [dot(d, v.right), dot(d, v.up), dot(d, v.fwd)]; };
const toScreen = (v, c) => ({ x: v.W / 2 + v.f * c[0] / c[2], y: v.H / 2 - v.f * c[1] / c[2], s: v.f / c[2], z: c[2] });
/* a world point on the screen (null behind the camera) */
export function project(v, p){ const c = toCam(v, p); return c[2] < v.near ? null : toScreen(v, c); }
/* a ground polygon (world points), cut at the near plane, as a screen path */
function poly(c, v, pts){
  const cs = pts.map(p => toCam(v, p)), out = [];
  for (let i = 0; i < cs.length; i++){
    const a = cs[i], b = cs[(i + 1) % cs.length], ina = a[2] >= v.near, inb = b[2] >= v.near;
    if (ina) out.push(a);
    if (ina !== inb){ const k = (v.near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, v.near]); }
  }
  if (out.length < 3) return false;
  c.beginPath(); out.forEach((q, i) => { const s = toScreen(v, q); i ? c.lineTo(s.x, s.y) : c.moveTo(s.x, s.y); }); c.closePath();
  return true;
}
const fill = (c, v, pts, col) => { if (poly(c, v, pts)){ c.fillStyle = col; c.fill(); } };
const arcPts = (R, a0, a1, n, cx = 0, cz = 0, y = 0) => { const o = []; for (let k = 0; k <= n; k++){ const a = a0 + (a1 - a0) * k / n; o.push([cx + Math.sin(a) * R, y, cz + Math.cos(a) * R]); } return o; };
const line = (c, v, a, b, col, w) => {
  const A = toCam(v, a), B = toCam(v, b); let p = A, q = B;
  if (p[2] < v.near && q[2] < v.near) return;
  if (p[2] < v.near){ const k = (v.near - p[2]) / (q[2] - p[2]); p = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, v.near]; }
  if (q[2] < v.near){ const k = (v.near - q[2]) / (p[2] - q[2]); q = [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k, v.near]; }
  const s0 = toScreen(v, p), s1 = toScreen(v, q);
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(s0.x, s0.y); c.lineTo(s1.x, s1.y); c.stroke();
};

/* ---------- the sky and the far land ---------- */
function cloud(c, x, y, s){
  c.fillStyle = color('earth.snow');
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.85, 0.2, 0.7], [0.35, -0.45, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
}
/* the horizon on the screen, and how far the view has turned (for the sky's drift) */
function horizon(v){
  const flat = norm([v.fwd[0], 0, v.fwd[2]]), far = project(v, [v.P[0] + flat[0] * 1e5, v.P[1], v.P[2] + flat[2] * 1e5]);
  return { y: far ? far.y : -v.H, turn: Math.atan2(flat[0], flat[2]) };
}
function sky(c, v, dusk){
  const { W, H } = v, h = horizon(v), hy = Math.max(-H, Math.min(H * 1.2, h.y)), shift = -h.turn * v.f;
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, 0, W, H);
  const g = c.createLinearGradient(0, hy - H * 0.9, 0, hy);
  g.addColorStop(0, color(dusk ? 'dusk.deep' : 'sky.high')); g.addColorStop(0.6, color(dusk ? 'dusk.rose' : 'sky.mid')); g.addColorStop(1, color(dusk ? 'sky.sunGlow' : 'sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, Math.max(0, hy) + 4);
  if (hy <= 0) return h;
  const wrap = (x) => ((x % (W * 2.2)) + W * 2.2) % (W * 2.2) - W * 0.6;
  if (!dusk){
    const sx = wrap(W * 0.16 + shift), sy = hy - H * 0.36, sun = c.createRadialGradient(sx, sy, 0, sx, sy, H * 0.32);
    sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(0.25, alpha('sky.sun', 0.55)); sun.addColorStop(1, alpha('sky.sun', 0));
    c.fillStyle = sun; c.fillRect(0, 0, W, hy); c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(sx, sy, H * 0.055, 0, TAU); c.fill();
    for (const [x, y, s] of [[0.36, 0.3, 0.034], [0.74, 0.36, 0.03], [0.93, 0.22, 0.024], [1.4, 0.3, 0.03], [-0.2, 0.25, 0.028]]) cloud(c, wrap(W * x + shift * 0.9), hy - H * y, H * s);
  }
  /* far mountains with snow on top, then the far hills (they turn with the view, as far things do) */
  const peaks = [[0.05, 0.2], [0.2, 0.27], [0.33, 0.18], [0.5, 0.3], [0.64, 0.2], [0.8, 0.26], [0.95, 0.19], [1.1, 0.24]];
  for (const [px, ph] of peaks){
    const x = wrap(W * px + shift * 0.97), w = H * ph * 1.4, top = hy - H * ph * 0.62;
    c.fillStyle = color('dusk.high'); c.beginPath(); c.moveTo(x - w, hy + 2); c.lineTo(x - w * 0.12, top + H * 0.01); c.quadraticCurveTo(x, top - H * 0.012, x + w * 0.12, top + H * 0.01); c.lineTo(x + w, hy + 2); c.fill();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(x - w * 0.28, top + H * ph * 0.17); c.lineTo(x - w * 0.12, top + H * 0.01); c.quadraticCurveTo(x, top - H * 0.012, x + w * 0.12, top + H * 0.01); c.lineTo(x + w * 0.28, top + H * ph * 0.17);
    c.lineTo(x + w * 0.12, top + H * ph * 0.12); c.lineTo(x, top + H * ph * 0.19); c.lineTo(x - w * 0.12, top + H * ph * 0.12); c.closePath(); c.fill();
  }
  c.fillStyle = color('meadow.far'); c.beginPath(); c.moveTo(0, hy + 2);
  for (let x = 0; x <= W; x += W / 24){ const u = (x - shift * 0.95) / W; c.lineTo(x, hy - H * (0.05 + 0.035 * Math.sin(u * 5.3) + 0.02 * Math.sin(u * 11.7 + 1))); }
  c.lineTo(W, hy + 2); c.fill();
  return h;
}

/* ---------- the park ---------- */
export function field(c, v, { dusk = 0, t = 0 } = {}){
  const { W, H } = v;
  sky(c, v, dusk > 0.5);
  /* the land beyond the fence and the grass inside it */
  fill(c, v, [[-600, 0, -40], [600, 0, -40], [600, 0, 700], [-600, 0, 700]], color('meadow.lawn'));
  beyondGround(c, v);
  beyond(c, v, t);
  fill(c, v, [[-80, 0, -14], [80, 0, -14], ...arcPts(FENCE + 1, FOUL + 0.35, -FOUL - 0.35, 28)], color('meadow.fresh'));
  /* mowing stripes: wedges fanning out from home */
  for (let k = -6; k < 6; k += 2){ const a0 = k * 0.12, a1 = a0 + 0.12; fill(c, v, [[0, 0, 0], [Math.sin(a0) * FENCE, 0, Math.cos(a0) * FENCE], [Math.sin(a1) * FENCE, 0, Math.cos(a1) * FENCE]], color('meadow.grass')); }
  /* the infield dirt (an arc round the mound) and the grass square inside the bases */
  fill(c, v, [[0, 0, -3.5], [D + 3, 0, D - 3], ...arcPts(27, FOUL + 0.06, -FOUL - 0.06, 18, 0, 0.5), [-D - 3, 0, D - 3]], color('earth.sand'));
  const g = 1.6; fill(c, v, [[0, 0, g], [D - g, 0, D], [0, 0, 2 * D - g], [-D + g, 0, D]], color('meadow.fresh'));
  fill(c, v, arcPts(2.8, 0, TAU, 16, 0, MOUND_Z), color('earth.clay', 'light'));
  fill(c, v, arcPts(3.6, 0, TAU, 16, 0, 0), color('earth.sand'));
  /* the foul lines and the bases */
  const lw = Math.max(1.5, v.f * 0.0016);
  for (const s of [-1, 1]) line(c, v, [0, 0, 0], [s * Math.sin(FOUL) * FENCE, 0, Math.cos(FOUL) * FENCE], alpha('earth.snow', 0.9), lw * 3);
  for (const k of ['first', 'second', 'third']){ const [x, z] = BASES[k]; fill(c, v, [[x - 0.5, 0, z], [x, 0, z + 0.5], [x + 0.5, 0, z], [x, 0, z - 0.5]], color('earth.snow')); }
  fill(c, v, [[-0.45, 0, 0.2], [0.45, 0, 0.2], [0.45, 0, -0.2], [0, 0, -0.5], [-0.45, 0, -0.2]], color('earth.snow'));
  fence(c, v, t);
}
/* the fence with its planks, star boards and bunting */
function fence(c, v, t){
  const n = 30, a0 = -FOUL - 0.35, a1 = FOUL + 0.35;
  const bottom = arcPts(FENCE, a0, a1, n), top = arcPts(FENCE, a0, a1, n, 0, 0, FENCE_H);
  for (let k = 0; k < n; k++){
    fill(c, v, [bottom[k], bottom[k + 1], top[k + 1], top[k]], color(k % 2 ? 'room.wood' : 'room.woodLight'));
  }
  for (let k = 0; k < n; k++) line(c, v, top[k], top[k + 1], color('room.woodDark'), Math.max(2, v.f * 0.004));
  /* the bunting, a rope and flags in the object colours */
  for (let k = 0; k < n; k++){
    const a = top[k], b = top[k + 1], m = [(a[0] + b[0]) / 2, FENCE_H + 0.6, (a[2] + b[2]) / 2];
    const pa = project(v, [a[0], FENCE_H + 0.8, a[2]]), pb = project(v, [b[0], FENCE_H + 0.8, b[2]]), pm = project(v, m);
    if (!pa || !pb || !pm) continue;
    c.strokeStyle = color('shade.inkSoft'); c.lineWidth = Math.max(1, pm.s * 0.05); c.beginPath(); c.moveTo(pa.x, pa.y); c.quadraticCurveTo(pm.x, pm.y + pm.s * 0.25, pb.x, pb.y); c.stroke();
    const s = pm.s * 0.55; c.fillStyle = color(OBJECT[[0, 1, 3, 1][k % 4]]); c.beginPath(); c.moveTo(pm.x - s, pm.y + pm.s * 0.1); c.lineTo(pm.x + s, pm.y + pm.s * 0.1); c.lineTo(pm.x, pm.y + pm.s * 0.1 + s * 1.4); c.fill();
  }
  for (const a of [-0.45, 0, 0.45]){
    const p = project(v, [Math.sin(a) * (FENCE - 0.1), FENCE_H * 0.55, Math.cos(a) * (FENCE - 0.1)]); if (!p) continue;
    const s = p.s; c.fillStyle = color('earth.snow'); c.beginPath(); if (c.roundRect) c.roundRect(p.x - s * 1.3, p.y - s * 0.7, s * 2.6, s * 1.4, s * 0.3); else c.rect(p.x - s * 1.3, p.y - s * 0.7, s * 2.6, s * 1.4); c.fill();
    star(c, p.x, p.y, s * 0.5, color('ui.gold'));
  }
  void t;
}

/* ---------- the fielders: Lobbo's friends, little round toy robots with a big mitt ---------- */
/* at screen point p (their feet), s pixels a metre; mitt up 0..1 (a catch), dir which way they run, hop 0..1 */
export function fielder(c, p, s, { tint = 'thing.teal', mitt = 0, t = 0, run = 0, cheer = 0 } = {}){
  const R = s * 0.55, bob = run ? Math.abs(Math.sin(t * 14)) * R * 0.25 : cheer ? Math.abs(Math.sin(t * 8)) * R * 0.35 : 0, y = p.y - R * 1.05 - bob, x = p.x;
  c.save(); c.lineWidth = Math.max(1.2, R * 0.08); c.strokeStyle = INK(); c.lineJoin = 'round';
  c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, p.y, R * 0.9, R * 0.22, 0, 0, TAU); c.fill();
  /* feet */
  for (const d of [-1, 1]){ c.fillStyle = INK(); c.beginPath(); c.ellipse(x + d * R * 0.35, p.y - R * 0.12 - (run && (d > 0) === (Math.sin(t * 14) > 0) ? R * 0.15 : 0), R * 0.22, R * 0.14, 0, 0, TAU); c.fill(); }
  c.fillStyle = color(tint); c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color(tint, 'light'); c.beginPath(); c.ellipse(x - R * 0.35, y - R * 0.45, R * 0.28, R * 0.14, -0.5, 0, TAU); c.fill();
  /* a cap */
  c.fillStyle = color('thing.orange'); c.beginPath(); c.arc(x, y - R * 0.25, R * 0.82, Math.PI * 1.08, Math.PI * 1.92); c.closePath(); c.fill(); c.stroke();
  /* eyes */
  for (const d of [-1, 1]){ c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(x + d * R * 0.3, y + R * 0.05, R * 0.2, R * 0.24, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK(); c.beginPath(); c.arc(x + d * R * 0.28, y + R * 0.1, R * 0.09, 0, TAU); c.fill(); }
  /* the mitt: low at the side, raised for a catch */
  const mx = x + R * (1.05 - 0.4 * mitt), my = y + R * (0.35 - 1.6 * mitt);
  c.fillStyle = color('thing.cocoa'); c.beginPath(); c.ellipse(mx, my, R * 0.42, R * 0.48, 0.3, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('thing.cocoa', 'light'); c.beginPath(); c.ellipse(mx - R * 0.05, my - R * 0.05, R * 0.2, R * 0.24, 0.3, 0, TAU); c.fill();
  if (cheer){ c.fillStyle = color(tint); c.beginPath(); c.arc(x - R * 1.0, y - R * 0.9, R * 0.22, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}

/* ---------- the world past the fence (the owner, 2026-12-09: "make the background behind the stadium more interesting and make it so you can hit way
   beyond the end of the stadium"): a lane out to a little town, a duck pond, a windmill, a big wheel, a water tower with a star, orchards, hills, hot-air
   balloons, and distance boards every 50 m so a big hit can be read. Everything is a billboard standing on the ground (drawn far first). ---------- */
export const POND = { x: -58, z: 118, r: 24 };
const DISTS = [100, 150, 200, 250];
function beyondGround(c, v){
  /* a lane from the fence out to the town, a field of stripes, the pond with a sandy rim */
  fill(c, v, [[-4, 0, FENCE + 4], [4, 0, FENCE + 4], [14, 0, 330], [2, 0, 330]], color('earth.path'));
  fill(c, v, [[30, 0, 95], [95, 0, 95], [110, 0, 150], [40, 0, 150]], color('autumn.straw'));
  for (let k = 0; k < 5; k++) fill(c, v, [[32 + k * 14, 0, 95], [38 + k * 14, 0, 95], [52 + k * 14, 0, 150], [46 + k * 14, 0, 150]], color('autumn.hay'));
  fill(c, v, arcPts(POND.r + 3, 0, TAU, 28, POND.x, POND.z), color('earth.sand'));
  fill(c, v, arcPts(POND.r, 0, TAU, 28, POND.x, POND.z), color('sea.sunlit'));
  fill(c, v, arcPts(POND.r * 0.6, 0, TAU, 24, POND.x - 4, POND.z + 4), color('sea.far', 'light'));
  /* the distance lines: a dotted chalk arc every 50 m */
  for (const R of DISTS) for (let k = -8; k <= 8; k += 2){ const a0 = k * 0.05, a1 = a0 + 0.05; line(c, v, [Math.sin(a0) * R, 0, Math.cos(a0) * R], [Math.sin(a1) * R, 0, Math.cos(a1) * R], alpha('earth.snow', 0.7), Math.max(1, v.f * 0.0015)); }
}
const r0 = rnd(31);
const WORLD = (() => {
  const o = [], r = r0;
  /* houses of the little town, out along the lane */
  const roofs = ['earth.brick', 'earth.plumRoof', 'thing.teal', 'thing.orange'], walls = ['shade.card', 'earth.peach', 'sky.sun', 'earth.path'];
  for (let k = 0; k < 22; k++){ const x = -70 + r() * 160, z = 200 + r() * 120; if (Math.abs(x - 8) < 10) continue; o.push({ kind: 'house', x, z, w: 9 + r() * 5, h: 6 + r() * 4, roof: roofs[k % 4], wall: walls[(k * 3) % 4] }); }
  /* trees: a row behind the fence with gaps, orchards and woods further out */
  for (let k = 0; k < 18; k++){ const a = -0.95 + k * 0.11 + r() * 0.04, R = FENCE + 9 + r() * 6; o.push({ kind: 'tree', x: Math.sin(a) * R, z: Math.cos(a) * R, s: 3 + r() * 1.5 }); }
  for (let k = 0; k < 30; k++){ const x = -160 + r() * 330, z = 140 + r() * 260; if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 6 || Math.abs(x - 8) < 9) continue; o.push({ kind: 'tree', x, z, s: 4 + r() * 3 }); }
  o.push({ kind: 'windmill', x: -110, z: 170, s: 1 }, { kind: 'wheel', x: 120, z: 230, s: 1 }, { kind: 'tower', x: 40, z: 340, s: 1 });
  for (const R of DISTS) o.push({ kind: 'sign', x: -26 - R * 0.05, z: R, d: R });
  /* hot-air balloons, high up */
  o.push({ kind: 'balloon', x: -70, z: 260, y: 70, c: 0 }, { kind: 'balloon', x: 90, z: 330, y: 95, c: 1 }, { kind: 'balloon', x: 10, z: 420, y: 120, c: 3 });
  /* far hills */
  for (let k = 0; k < 7; k++) o.push({ kind: 'hill', x: -300 + k * 100, z: 470 + (k % 2) * 40, s: 60 + (k % 3) * 18 });
  return o;
})();
function beyond(c, v, t){
  const list = [];
  for (const o of WORLD){ const p = project(v, [o.x, o.y || 0, o.z]); if (p && p.x > -v.W && p.x < v.W * 2) list.push([p, o]); }
  list.sort((a, b) => b[0].z - a[0].z);
  /* (things the following camera flies right past fade out rather than fill the screen) */
  for (const [p, o] of list){
    const a = o.kind === 'hill' || o.kind === 'balloon' ? 1 : clamp01((p.z - 14) / 16);
    if (a <= 0) continue;
    if (a < 1){ c.save(); c.globalAlpha *= a; THING[o.kind](c, p, p.s, o, t); c.restore(); } else THING[o.kind](c, p, p.s, o, t);
  }
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const box = (c, x, y, w, h) => { c.beginPath(); c.rect(x, y, w, h); };
const THING = {
  hill(c, p, s, o){ c.fillStyle = color('meadow.grass'); c.beginPath(); c.ellipse(p.x, p.y, o.s * s * 1.4, o.s * s * 0.45, 0, Math.PI, TAU); c.fill(); },
  tree(c, p, s, o){
    const R = o.s * s; if (R < 0.6) return;
    c.fillStyle = color('earth.bark'); box(c, p.x - R * 0.12, p.y - R * 0.9, R * 0.24, R * 0.9); c.fill();
    c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(p.x, p.y - R * 1.4, R * 0.8, 0, TAU); c.arc(p.x - R * 0.45, p.y - R * 1.05, R * 0.55, 0, TAU); c.arc(p.x + R * 0.45, p.y - R * 1.05, R * 0.55, 0, TAU); c.fill();
    c.fillStyle = color('meadow.grass'); c.beginPath(); c.arc(p.x - R * 0.28, p.y - R * 1.62, R * 0.22, 0, TAU); c.fill();
  },
  house(c, p, s, o){
    const w = o.w * s, h = o.h * s; if (w < 1.5) return;
    c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(0.6, w * 0.02);
    c.fillStyle = color(o.wall); box(c, p.x - w / 2, p.y - h, w, h); c.fill(); c.stroke();
    c.fillStyle = color(o.roof); c.beginPath(); c.moveTo(p.x - w * 0.6, p.y - h); c.lineTo(p.x, p.y - h * 1.75); c.lineTo(p.x + w * 0.6, p.y - h); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('thing.cocoa'); box(c, p.x - w * 0.09, p.y - h * 0.45, w * 0.18, h * 0.45); c.fill();
    c.fillStyle = color('sky.mid'); for (const d of [-1, 1]){ box(c, p.x + d * w * 0.3 - w * 0.08, p.y - h * 0.75, w * 0.16, h * 0.22); c.fill(); c.stroke(); }
  },
  windmill(c, p, s, o, t){
    const h = 22 * s; c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(0.8, h * 0.012);
    c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(p.x - h * 0.18, p.y); c.lineTo(p.x - h * 0.1, p.y - h); c.lineTo(p.x + h * 0.1, p.y - h); c.lineTo(p.x + h * 0.18, p.y); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('earth.brick'); c.beginPath(); c.moveTo(p.x - h * 0.14, p.y - h); c.lineTo(p.x, p.y - h * 1.18); c.lineTo(p.x + h * 0.14, p.y - h); c.closePath(); c.fill(); c.stroke();
    const cx = p.x, cy = p.y - h * 0.98;
    for (let k = 0; k < 4; k++){ const a = t * 0.8 + k * Math.PI / 2; c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = color('earth.snow'); box(c, -h * 0.05, -h * 0.62, h * 0.1, h * 0.55); c.fill(); c.stroke(); c.restore(); }
    c.fillStyle = INK(); c.beginPath(); c.arc(cx, cy, h * 0.04, 0, TAU); c.fill();
  },
  wheel(c, p, s, o, t){
    const R = 17 * s, cx = p.x, cy = p.y - R * 1.15; c.strokeStyle = INK(); c.lineWidth = Math.max(0.8, R * 0.025);
    c.beginPath(); c.moveTo(p.x - R * 0.5, p.y); c.lineTo(cx, cy); c.lineTo(p.x + R * 0.5, p.y); c.stroke();
    c.strokeStyle = color('shade.card'); c.lineWidth = Math.max(1, R * 0.05); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
    for (let k = 0; k < 8; k++){ const a = t * 0.25 + k * TAU / 8, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      c.strokeStyle = color('shade.card'); c.lineWidth = Math.max(0.6, R * 0.02); c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke();
      c.fillStyle = color(OBJECT[k % 4]); c.beginPath(); c.arc(x, y + R * 0.1, R * 0.11, 0, TAU); c.fill(); }
    c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(cx, cy, R * 0.08, 0, TAU); c.fill();
  },
  tower(c, p, s){
    const h = 26 * s, w = 10 * s; c.strokeStyle = color('shade.inkSoft'); c.lineWidth = Math.max(0.8, w * 0.05);
    c.beginPath(); for (const d of [-1, 1]){ c.moveTo(p.x + d * w * 0.4, p.y); c.lineTo(p.x + d * w * 0.25, p.y - h * 0.62); } c.moveTo(p.x - w * 0.36, p.y - h * 0.2); c.lineTo(p.x + w * 0.31, p.y - h * 0.45); c.stroke();
    c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(p.x, p.y - h * 0.8, w * 0.55, h * 0.2, 0, 0, TAU); c.fill();
    c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.ellipse(p.x, p.y - h * 0.97, w * 0.4, h * 0.06, 0, 0, TAU); c.fill();
    star(c, p.x, p.y - h * 0.8, w * 0.26, color('ui.gold'));
  },
  sign(c, p, s, o){
    const w = 9 * s, h = 4.2 * s; if (w < 4) return;
    c.fillStyle = color('room.woodDeep'); box(c, p.x - w * 0.04, p.y - h * 1.6, w * 0.08, h * 1.6); c.fill();
    c.fillStyle = color('shade.card'); c.strokeStyle = color('thing.orange'); c.lineWidth = Math.max(1, h * 0.1);
    c.beginPath(); if (c.roundRect) c.roundRect(p.x - w / 2, p.y - h * 2.3, w, h, h * 0.25); else box(c, p.x - w / 2, p.y - h * 2.3, w, h); c.fill(); c.stroke();
    c.fillStyle = INK(); c.font = `800 ${Math.round(h * 0.62)}px Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`${o.d} m`, p.x, p.y - h * 1.78);
  },
  balloon(c, p, s, o, t){
    const R = 7 * s, y = p.y + Math.sin(t * 0.6 + o.c) * R * 0.1; if (R < 1) return;
    c.strokeStyle = INK(); c.lineWidth = Math.max(0.6, R * 0.04);
    c.beginPath(); c.moveTo(p.x - R * 0.45, y + R * 0.7); c.lineTo(p.x - R * 0.18, y + R * 1.35); c.moveTo(p.x + R * 0.45, y + R * 0.7); c.lineTo(p.x + R * 0.18, y + R * 1.35); c.stroke();
    c.fillStyle = color('thing.cocoa'); box(c, p.x - R * 0.2, y + R * 1.3, R * 0.4, R * 0.3); c.fill();
    c.save(); c.beginPath(); c.ellipse(p.x, y, R * 0.85, R, 0, 0, TAU); c.clip();
    c.fillStyle = color(OBJECT[o.c % 4]); c.fillRect(p.x - R, y - R, R * 2, R * 2);
    c.fillStyle = color('earth.snow'); for (const d of [-0.5, 0.15]) c.fillRect(p.x + d * R, y - R, R * 0.32, R * 2);
    c.restore();
    c.beginPath(); c.ellipse(p.x, y, R * 0.85, R, 0, 0, TAU); c.stroke();
  }
};
