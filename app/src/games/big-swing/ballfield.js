/* Big Swing's ballpark as a little world with a camera (2D kit, drawn with a simple perspective so the camera can rise and follow a hit ball; the owner,
   2026-12-08: "the view needs to be a little higher ... the camera should follow the ball and see where it lands").
   World units are metres of a toy park: home plate at the origin, x to the right, y up, z out towards centre field. The bases are 18 m apart, the pitcher's mound is
   13 m out, the outfield fence is an arc FENCE m from home between the foul lines (45 degrees either side), a little higher than a grown-up.
   A camera is { P: [x, y, z], T: [x, y, z], f } (where it is, what it looks at, the focal length in screen heights). project() turns a world point into
   { x, y, s, z } (s: screen pixels per metre there); the drawing functions paint the sky, the hills, the field, the fence and the fielders. */
import { color, alpha, OBJECT, themeOn, drawPic, treeAt, drawLayer, ridgeAt, aiOn, pic } from '../../../kit/index.js';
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
export const FIELDERS = [[-27, 40], [5, 48], [27, 40], [-6, 24], [6, 24]];
/* the home camera: just behind and above the batter with a wide view, so the whole field shows, the fence from end to end (the owner, 2026-12-21: "zoom out a bit so we can see the entire field") */
export const HOME_CAM = { P: [0.4, 6, -8], T: [0.4, -1.1, 12], f: 1.05 };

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
/* a ground shape with a soft rim of another colour round it, w metres wide */
const soft = (c, v, pts, col, rim, w) => { if (!poly(c, v, pts)) return; const m = project(v, pts[0]) || { s: 10 }; c.lineJoin = 'round'; c.strokeStyle = rim; c.lineWidth = Math.max(2, Math.min(m.s, 40) * w * 0.4); c.stroke(); c.fillStyle = col; c.fill(); };
/* a ground polygon with its corners rounded, r metres back from each */
const rounded = (pts, r) => pts.flatMap((p, i) => {
  const at = (q) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), k = Math.min(0.5, r / l); return [p[0] + (q[0] - p[0]) * k, 0, p[2] + (q[2] - p[2]) * k]; };
  const a = at(pts.at(i - 1)), b = at(pts[(i + 1) % pts.length]);
  return [0, 0.2, 0.4, 0.6, 0.8, 1].map(u => [0, 1, 2].map(n => (1 - u) ** 2 * a[n] + 2 * u * (1 - u) * p[n] + u * u * b[n]));
});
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
  /* the Summer theme (0154: Big Swing is Summer's second 2D game): the beach sky, the painted sun and Summer's clouds; field() lays soft hills over its land (hills). The Spring theme stays as it was, for when Summer's pictures aren't here; the code mountains and hills when neither's are, and at dusk */
  if (!dusk && summerOn() && summerSky(c, v, hy, shift, wrap)) return h;
  if (!dusk && themeOn('spring') && springSky(c, v, hy, shift, wrap)) return h;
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

/* Summer's sky over the hills */
const summerOn = () => themeOn('summer') && aiOn('sun');
function summerSky(c, v, hy, shift, wrap){
  const { W, H } = v;
  /* (the beach's blue reaches down to the horizon: the stadium's horizon is high on the screen, so the sky's whole fade fits above it) */
  const g = c.createLinearGradient(0, Math.min(0, hy - H * 0.5), 0, hy); g.addColorStop(0, color('sky.clear')); g.addColorStop(1, color('beach.skyLow'));
  c.fillStyle = g; c.fillRect(0, 0, W, Math.max(0, hy) + 4);
  if (!cornerSafe(c, W, wrap(W * 0.8 + shift), () => drawPic(c, 'sun', wrap(W * 0.8 + shift), hy - H * 0.17, H * 0.15))) return false;
  for (const [id, x, y, s] of [['cloud-puffy', 0.2, 0.15, 0.08], ['cloud-long', 0.56, 0.08, 0.035], ['cloud-small', 0.4, 0.21, 0.045], ['cloud-puffy', 1.3, 0.14, 0.08], ['cloud-long', -0.25, 0.1, 0.035]]) drawPic(c, id, wrap(W * x + shift * 0.9), hy - H * y, H * s);
  return true;
}
/* the soft hills past the fence, over the meadow from just under the horizon (the owner picked them over the sea, 2026-12-21), sliding with the view */
function hills(c, v){
  const { W, H } = v, h = horizon(v), hy = Math.max(-H, Math.min(H * 1.2, h.y)), shift = -h.turn * v.f;
  if (hy >= H) return;
  for (const [id, low, tall, k, lit] of [['layer-far', 0.05, 0.12, 0.97, 0.15], ['layer-mid', 0.12, 0.13, 0.95, 0.55]]) drawLayer(c, W, H, id, hy / H + low, tall, { shift: -(shift * k) / (H * tall * 12), wide: 1.5, lit });
}

const SPRING_FAR = 0.24, SPRING_MID = 0.13;   /* the far and middle strips' heights (screen heights): lower than a 2D game's, the stadium's horizon is far away */
function springSky(c, v, hy, shift, wrap){
  const { W, H } = v;
  const g = c.createLinearGradient(0, hy - H * 0.9, 0, hy); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, Math.max(0, hy) + 4);
  if (!cornerSafe(c, W, wrap(W * 0.7 + shift), () => drawPic(c, 'sun', wrap(W * 0.7 + shift), hy - H * 0.4, H * 0.2))) return false;
  for (const [id, x, y, s] of [['cloud-puffy', 0.36, 0.32, 0.1], ['cloud-long', 0.74, 0.4, 0.045], ['cloud-small', 0.93, 0.25, 0.06], ['cloud-puffy', 1.4, 0.3, 0.09], ['cloud-long', -0.2, 0.27, 0.04]]) drawPic(c, id, wrap(W * x + shift * 0.9), hy - H * y, H * s);
  const tile = (hh) => H * hh * 8 * 1.5, sh = (k, hh) => -(shift * k) / tile(hh);
  drawLayer(c, W, H, 'layer-far', hy / H, SPRING_FAR, { shift: sh(0.97, SPRING_FAR), wide: 1.5 });
  /* a row of muted trees along the middle hills */
  for (const [i, [x, th]] of [[0.08, 0.07], [0.23, 0.055], [0.41, 0.065], [0.58, 0.05], [0.77, 0.07], [0.94, 0.06], [1.15, 0.065], [1.4, 0.055]].entries()){
    const tx = wrap(W * x + shift * 0.95), foot = ridgeAt('layer-mid', W, H, tx, hy / H + 0.004, SPRING_MID, { shift: sh(0.95, SPRING_MID), wide: 1.5 }) + H * 0.012;
    drawPic(c, treeAt('tree-green', i), tx, foot - th * H / 2, th * H, { alpha: 0.85 });
  }
  drawLayer(c, W, H, 'layer-mid', hy / H + 0.004, SPRING_MID, { shift: sh(0.95, SPRING_MID), wide: 1.5 });
  return true;
}

/* ---------- the park ---------- */
/* the trees behind the fence ([angle, metres from home, height, wide]): a few in uneven groups, open hill between (the owner, 2026-12-21: the tall hedge "looks too planned") */
const TREES = [[-0.44, 73, 9.5, 0], [-0.37, 78, 7, 1], [0.31, 76, 8.5, 1], [0.39, 70, 11.5, 0], [0.66, 80, 7.5, 0], [0.95, 72, 10, 1], [1.1, 70, 12.5, 0], [-1.02, 74, 9, 0], [-1.2, 70, 12, 1]].sort((a, b) => b[1] - a[1]);
function trees(c, v){
  for (const [a, R, h, wide] of TREES){ const p = project(v, [Math.sin(a) * R, 0, Math.cos(a) * R]); if (p) drawPic(c, treeAt('tree-green', wide), p.x, p.y - h * p.s * 0.47, h * p.s); }
}
/* reveal 0..1: the world past the fence (beyond), only for a really big hit that comes down at `to`; past: draws what is beyond the fence (a home run's ball), so the fence stands in front of it */
/* the ground in the sun: a colour lit toward the horizon and deeper toward us */
const sunlitGround = (c, v, far, near) => { const y = horizon(v).y, g = c.createLinearGradient(v.W * 0.35, y, v.W * 0.65, Math.max(v.H, y + v.H * 0.6)); g.addColorStop(0, far); g.addColorStop(1, near); return g; };
export function field(c, v, { dusk = 0, t = 0, reveal = 0, to = [0, 0, 1], past = null } = {}){
  const { W } = v, grass = sunlitGround(c, v, color('meadow.lawn'), color('meadow.fresh', 'shade'));
  sky(c, v, dusk > 0.5);
  /* the land beyond the fence, the hills' own green so it runs on into them */
  fill(c, v, [[-600, 0, -40], [600, 0, -40], [600, 0, 700], [-600, 0, 700]], color(!(dusk > 0.5) && (summerOn() || themeOn('spring')) ? 'meadow.fresh' : 'meadow.lawn'));
  if (!(dusk > 0.5) && summerOn()) hills(c, v);
  if (reveal > 0){ c.save(); c.globalAlpha *= reveal; beyond(c, v, t, to); c.restore(); }
  trees(c, v);
  fill(c, v, [[-80, 0, -14], [80, 0, -14], ...arcPts(FENCE + 1, FOUL + 0.35, -FOUL - 0.35, 28)], grass);
  /* mowing stripes: wedges fanning out from home */
  for (let k = -6; k < 6; k += 2){ const a0 = k * 0.12, a1 = a0 + 0.12; fill(c, v, [[0, 0, 0], [Math.sin(a0) * FENCE, 0, Math.cos(a0) * FENCE], [Math.sin(a1) * FENCE, 0, Math.cos(a1) * FENCE]], alpha('meadow.sunlit', 0.22)); }
  /* the infield dirt (an arc round the mound) and the grass square inside the bases: rounded corners, and a soft paler rim where dirt meets grass */
  const dirt = [[0, 0, -3.5], [D + 3, 0, D - 3], ...arcPts(27, FOUL + 0.06, -FOUL - 0.06, 18, 0, 0.5), [-D - 3, 0, D - 3]], g = 1.6, sand = sunlitGround(c, v, color('earth.path'), color('earth.sand')), rim = alpha('earth.path', 0.7);
  const infield = [rounded(dirt, 3), arcPts(3.8, 0, TAU, 40)];
  for (const pts of infield) soft(c, v, pts, sand, rim, 0.9);
  for (const pts of infield) fill(c, v, pts, sand);      /* (over the rims where the two meet) */
  soft(c, v, rounded([[0, 0, g], [D - g, 0, D], [0, 0, 2 * D - g], [-D + g, 0, D]], 2.6), grass, rim, 0.7);
  soft(c, v, arcPts(2.8, 0, TAU, 40, 0, MOUND_Z), sand, rim, 0.6);
  /* the foul lines and the bases */
  const lw = Math.max(1.5, v.f * 0.0016);
  for (const s of [-1, 1]) line(c, v, [0, 0, 0], [s * Math.sin(FOUL) * FENCE, 0, Math.cos(FOUL) * FENCE], alpha('earth.snow', 0.9), lw * 3);
  for (const k of ['first', 'second', 'third']){ const [x, z] = BASES[k]; fill(c, v, [[x - 0.5, 0, z], [x, 0, z + 0.5], [x + 0.5, 0, z], [x, 0, z - 0.5]], color('earth.snow')); }
  fill(c, v, [[-0.45, 0, 0.2], [0.45, 0, 0.2], [0.45, 0, -0.2], [0, 0, -0.5], [-0.45, 0, -0.2]], color('earth.snow'));
  if (past) past();
  fence(c, v, t);
}
/* a picture laid on a flat upright piece of the world: its top-left corner at a, top-right at b, bottom-left at d (screen points; an even stretch, which is close
   enough for a piece this narrow); sx, sw: the slice of the picture across */
function quad(c, im, a, b, d, sx = 0, sw = im.width){
  c.save(); c.transform((b.x - a.x) / sw, (b.y - a.y) / sw, (d.x - a.x) / im.height, (d.y - a.y) / im.height, a.x, a.y); c.drawImage(im, sx, 0, sw, im.height, 0, 0, sw, im.height); c.restore();
}
/* the painted fence (the owner, 2026-12-12: "paint a small fence and repeat it multiple times"): one panel with its bunting, repeated round the arc */
const PANEL_H = 3.6;
const SLICES = 8;      /* each panel in narrow upright slices, so its rails follow the curve and meet the next panel's */
function paintedFence(c, v){
  const im = pic('fence-panel-bunting'), a1 = FOUL + 0.35, n = SLICES * Math.max(2, Math.round(2 * a1 * FENCE / (PANEL_H * im.width / im.height))), da = 2 * a1 / n, sw = im.width / SLICES;
  const at = (k, y) => { const an = -a1 + k * da; return project(v, [Math.sin(an) * FENCE, y, Math.cos(an) * FENCE]); };
  for (let k = 0; k < n; k++){
    const A = at(k, PANEL_H), B = at(k + 1, PANEL_H), D0 = at(k, 0); if (!A || !B || !D0 || Math.max(A.x, B.x) < -v.W * 0.2 || Math.min(A.x, B.x) > v.W * 1.2) continue;      /* (a slice right beside the camera would smear across the picture) */
    quad(c, im, A, B, D0, (k % SLICES) * sw, sw);
  }
}
/* the fence with its planks and bunting (no star boards: the owner, 2026-12-21) */
function fence(c, v, t){
  if (aiOn('fence-panel-bunting')) return paintedFence(c, v);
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

/* ---------- the world past the fence, for a really big hit only (the owner, 2026-12-23: "hitting the ball outside the stadium is cool, but we need something going on
   behind the stadium"; he picked a pond with a waterfall and the woodland together, from pictures) ----------
   A pond straight out, with a waterfall, a drifting boat and two bears watching; a sleeping bear by its cave to the left; squirrels to and fro, bluebirds over the pond, butterflies,
   flower bushes, and trees in uneven groups with open grass between. All painted art the kit has, standing on the ground, far first. */
const POND = [2, 150, 27, 24];                     /* its middle (x, z) and how far it reaches (x, z) */
const shore = (k) => Array.from({ length: 48 }, (_, i) => { const a = i * TAU / 48, w = k * (1 + 0.06 * Math.sin(a * 3 + 1)); return [POND[0] + Math.cos(a) * POND[2] * w, 0, POND[1] + Math.sin(a) * POND[3] * w]; });
const BANKS = [[1.08, 'earth.sand'], [1, 'sea.far'], [0.8, 'sea.sunlit']].map(([k, col]) => [shore(k), col]);
export const inPond = (x, z) => Math.hypot((x - POND[0]) / POND[2], (z - POND[1]) / POND[3]) < 0.95;
/* the woods: groups of [x, z, trees, how wide]; then everything else, [picture, x, z, metres tall, how it moves, ...] */
const WOODS = [[-52, 112, 5, 22], [50, 118, 6, 22], [-88, 150, 6, 34], [92, 160, 7, 36], [-22, 214, 5, 26], [34, 222, 6, 30], [-72, 226, 7, 40], [84, 240, 7, 40], [0, 290, 7, 60], [-80, 300, 8, 60], [84, 310, 8, 60], [0, 360, 8, 150]];
const LIFE = [
  ['waterfall', 2, 172, 20], ['boat', 6, 148, 4, 'drift'], ['reeds', -27, 134, 6], ['reeds', -23, 129, 5], ['reeds', 30, 138, 6], ['mossy-rock', -30, 156, 4], ['mossy-rock', 32, 158, 4],
  ['bear-awake', -15, 118, 4.5, 'bob'], ['bear-peek', -10.5, 119, 3.2, 'bob'], ['bear-cave', -52, 142, 11], ['bear-sleep', -52, 137, 4.4, 'sleep'],
  ['squirrel-run', 8, 98, 3.2, 'run', 13], ['squirrel-run', 24, 108, 2.8, 'run', 10], ['squirrel-run', -38, 122, 3, 'run', 9], ['squirrel-run', 46, 176, 3.4, 'run', 14], ['squirrel-run', -34, 190, 3.4, 'run', 14], ['squirrel-run', 8, 236, 3.4, 'run', 14],
  ['bluebird', -10, 128, 2.6, 'fly', 13], ['bluebird', 8, 140, 2.4, 'fly', 17], ['bluebird', 40, 165, 2.8, 'fly', 15], ['bluebird', -45, 175, 2.8, 'fly', 15], ['bluebird', 0, 230, 2.8, 'fly', 14],
  ['butterfly', 2, 103, 1.6, 'flit', 4], ['butterfly', -20, 112, 1.5, 'flit', 5], ['butterfly', 34, 116, 1.5, 'flit', 5], ['butterfly', -44, 134, 1.6, 'flit', 4],
  ['blossom-bush', -28, 114, 4], ['blossom-bush', 34, 124, 4.6], ['blossom-bush', -38, 150, 4.4], ['blossom-bush', 44, 192, 5], ['blossom-bush', -14, 196, 5], ['blossom-bush', 14, 254, 5], ['stump', 40, 142, 3], ['stump', -36, 206, 3],
  /* where the ball comes down when it is pulled left or right */
  ['squirrel-run', -52, 246, 3.4, 'run', 12], ['squirrel-run', 66, 246, 3.4, 'run', 12], ['blossom-bush', -44, 258, 5], ['blossom-bush', 54, 262, 5], ['bluebird', -60, 256, 2.8, 'fly', 9], ['bluebird', 64, 258, 2.8, 'fly', 9]
].map(([id, x, z, h, how, far], k) => ({ id, x, z, h, how, far, ph: k * 1.7 }));
const WORLD = (() => {
  const r = rnd(31), o = LIFE.slice();
  for (const [x, z, n, w] of WOODS) for (let k = 0; k < n; k++) o.push({ wide: r() < 0.5 ? 1 : 0, x: x + (r() - 0.5) * w, z: z + (r() - 0.5) * w, h: 8 + r() * 7 });
  return o.sort((a, b) => b.z - a.z);
})();
/* how each kind moves at time t: { x, y (metres), flip, id, sx, sy (a stretch) } */
const MOVES = {
  drift: (o, t) => ({ x: Math.sin(t * 0.25) * 5, y: Math.sin(t * 1.6) * 0.12 }),
  bob: (o, t) => ({ y: Math.abs(Math.sin(t * 4 + o.ph)) * 0.35 }),
  sleep: (o, t) => ({ sy: 1 + 0.03 * Math.sin(t * 1.8) }),
  run: (o, t) => { const a = t * 6 / o.far + o.ph; return { x: Math.sin(a) * o.far / 2, y: Math.abs(Math.sin(t * 7 + o.ph)) * 0.7, flip: Math.cos(a) < 0 }; },
  fly: (o, t) => { const a = t * 0.7 + o.ph; return { x: Math.sin(a) * 9, y: o.far + Math.sin(t * 2 + o.ph), flip: Math.cos(a) < 0, id: Math.sin(t * 14 + o.ph) > 0 ? 'bluebird-up' : 'bluebird-down' }; },
  flit: (o, t) => ({ x: Math.sin(t * 0.9 + o.ph) * 2.5, y: o.far + Math.sin(t * 2.3 + o.ph), sx: 0.45 + 0.55 * Math.abs(Math.sin(t * 9 + o.ph)) })
};
/* to: where the ball comes down. The camera flies along the line from home to there, so no tree stands on that line, and what it flies right past fades out (the taller, the sooner) */
function beyond(c, v, t, to){
  const far = Math.hypot(to[0], to[2]) || 1;
  for (const [pts, col] of BANKS) fill(c, v, pts, color(col));
  for (const o of WORLD){
    if (o.wide != null && Math.abs(o.x * to[2] - o.z * to[0]) / far < 9 && Math.hypot(o.x, o.z) < far + 8) continue;
    const m = o.how ? MOVES[o.how](o, t) : {}, p = project(v, [o.x + (m.x || 0), m.y || 0, o.z]); if (!p) continue;
    const h = o.h * p.s, near = clamp01((p.z / o.h - 1) * 2); if (h < 2 || near <= 0 || p.x < -h || p.x > v.W + h) continue;
    c.save(); c.globalAlpha *= near; c.translate(p.x, p.y); c.scale(m.sx || 1, m.sy || 1); drawPic(c, m.id || o.id || treeAt('tree-green', o.wide), 0, -h * 0.47, h, { flip: !!m.flip }); c.restore();
  }
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
/* the sun turns with the view, so it can pass the players' badges in the top left corner: there it fades away (the playtest, 2026-12-16: it covered them).
   Draws with draw() and returns what it returned (whether the picture is there). */
function cornerSafe(c, W, x, draw){
  const a = clamp01((x - W * 0.34) / (W * 0.08));
  c.save(); c.globalAlpha *= a; const ok = draw(); c.restore();
  return ok;
}
