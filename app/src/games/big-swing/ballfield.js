/* Big Swing's ballpark as a little world with a camera (2D kit, drawn with a simple perspective so the camera can rise and follow a hit ball; the owner,
   2026-12-08: "the view needs to be a little higher ... the camera should follow the ball and see where it lands").
   World units are metres of a toy park: home plate at the origin, x to the right, y up, z out towards centre field. The bases are 18 m apart, the pitcher's mound is
   13 m out, the outfield fence is an arc FENCE m from home between the foul lines (45 degrees either side), a little higher than a grown-up.
   A camera is { P: [x, y, z], T: [x, y, z], f } (where it is, what it looks at, the focal length in screen heights). project() turns a world point into
   { x, y, s, z } (s: screen pixels per metre there); the drawing functions paint the sky, the hills, the field, the fence and the fielders. */
import { color, alpha, OBJECT, raft, rubberDuck, buoy, log, swimRing, crocodile, lilyPad, reeds, themeOn, drawPic, treeAt, drawLayer, ridgeAt, aiOn, pic } from '../../../kit/index.js';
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
  /* the Summer theme (0154: Big Swing is Summer's second 2D game): the beach sky, the painted sun and Summer's clouds; the sea and the sand past the stadium are laid
     by field() over its land (summerShore). The Spring theme stays as it was, for when Summer's pictures aren't here; the code mountains and hills when neither's are, and at dusk */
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

/* Summer: the sea from the horizon down, then the sand's foam edge and the sand (screen heights; thin, the horizon is far away), sliding with the view as Spring's hills do */
const SUMMER_SEA = 0.07, SUMMER_SAND = 0.08;
const summerOn = () => themeOn('summer') && aiOn('sun');
function summerSky(c, v, hy, shift, wrap){
  const { W, H } = v;
  /* (the beach's blue reaches down to the horizon: the stadium's horizon is high on the screen, so the sky's whole fade fits above it) */
  const g = c.createLinearGradient(0, Math.min(0, hy - H * 0.5), 0, hy); g.addColorStop(0, color('beach.sky')); g.addColorStop(1, color('beach.skyLow'));
  c.fillStyle = g; c.fillRect(0, 0, W, Math.max(0, hy) + 4);
  if (!cornerSafe(c, W, wrap(W * 0.8 + shift), () => drawPic(c, 'sun', wrap(W * 0.8 + shift), hy - H * 0.17, H * 0.15))) return false;
  for (const [id, x, y, s] of [['cloud-puffy', 0.2, 0.15, 0.08], ['cloud-long', 0.56, 0.08, 0.035], ['cloud-small', 0.4, 0.21, 0.045], ['cloud-puffy', 1.3, 0.14, 0.08], ['cloud-long', -0.25, 0.1, 0.035]]) drawPic(c, id, wrap(W * x + shift * 0.9), hy - H * y, H * s);
  return true;
}
function summerShore(c, v){
  const { W, H } = v, h = horizon(v), hy = Math.max(-H, Math.min(H * 1.2, h.y)), shift = -h.turn * v.f;
  if (hy >= H) return;
  const tile = (hh) => H * hh * 8 * 1.2, sh = (k, hh) => -(shift * k) / tile(hh);
  drawLayer(c, W, H, 'layer-sea', hy / H + SUMMER_SEA, SUMMER_SEA, { shift: sh(0.97, SUMMER_SEA), wide: 1.2 });
  drawLayer(c, W, H, 'layer-sand', hy / H + SUMMER_SEA + SUMMER_SAND * 0.85, SUMMER_SAND, { shift: sh(0.95, SUMMER_SAND) + 0.2, wide: 1.2 });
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
/* reveal: draw the world past the hedge (only for a rare, really big hit; the owner, 2026-12-09: "behind the stadium should be some tall, consistent hedges
   that hide what is happening behind ... I don't want to really see what is going on behind the stadium until we hit a really hard ball") */
/* the world past the hedge is put away for now (the owner, 2026-12-11: "in big swing, let's get rid of all the extra stuff behind the stadium for now
   please"): a big hit flies out over plain meadow, and no ball lands in the river. Set true to bring it all back. */
export const PAST_THE_HEDGE = false;
export function field(c, v, { dusk = 0, t = 0, reveal = false } = {}){
  const { W } = v;
  sky(c, v, dusk > 0.5);
  /* the land beyond the fence and the grass inside it (on Summer, the sea and the beach past the stadium: their strips carry the sand on down under the park) */
  if (!(dusk > 0.5) && summerOn()){ summerShore(c, v); fill(c, v, [[-80, 0, -14], [80, 0, -14], ...arcPts(HEDGE.R + 0.5, HEDGE.a, -HEDGE.a, 32)], color('meadow.grass')); }   /* (the park's own grass up to the hedge, so no sand shows under the fence) */
  else fill(c, v, [[-600, 0, -40], [600, 0, -40], [600, 0, 700], [-600, 0, 700]], color(!(dusk > 0.5) && themeOn('spring') ? 'meadow.grass' : 'meadow.lawn'));   /* (on Spring, the middle hills' green, so the land runs on into them) */
  if (reveal && PAST_THE_HEDGE){ beyondGround(c, v, t); beyond(c, v, t); }
  hedge(c, v);
  fill(c, v, [[-80, 0, -14], [80, 0, -14], ...arcPts(FENCE + 1, FOUL + 0.35, -FOUL - 0.35, 28)], color('meadow.grass'));
  /* mowing stripes: wedges fanning out from home */
  for (let k = -6; k < 6; k += 2){ const a0 = k * 0.12, a1 = a0 + 0.12; fill(c, v, [[0, 0, 0], [Math.sin(a0) * FENCE, 0, Math.cos(a0) * FENCE], [Math.sin(a1) * FENCE, 0, Math.cos(a1) * FENCE]], alpha('meadow.lawn', 0.55)); }
  /* the infield dirt (an arc round the mound) and the grass square inside the bases: rounded corners, and a soft paler rim where dirt meets grass */
  const dirt = [[0, 0, -3.5], [D + 3, 0, D - 3], ...arcPts(27, FOUL + 0.06, -FOUL - 0.06, 18, 0, 0.5), [-D - 3, 0, D - 3]], g = 1.6, sand = color('earth.sand'), rim = alpha('earth.path', 0.7);
  const infield = [rounded(dirt, 3), arcPts(3.8, 0, TAU, 40)];
  for (const pts of infield) soft(c, v, pts, sand, rim, 0.9);
  for (const pts of infield) fill(c, v, pts, sand);      /* (over the rims where the two meet) */
  soft(c, v, rounded([[0, 0, g], [D - g, 0, D], [0, 0, 2 * D - g], [-D + g, 0, D]], 2.6), color('meadow.grass'), rim, 0.7);
  soft(c, v, arcPts(2.8, 0, TAU, 40, 0, MOUND_Z), sand, rim, 0.6);
  /* the foul lines and the bases */
  const lw = Math.max(1.5, v.f * 0.0016);
  for (const s of [-1, 1]) line(c, v, [0, 0, 0], [s * Math.sin(FOUL) * FENCE, 0, Math.cos(FOUL) * FENCE], alpha('earth.snow', 0.9), lw * 3);
  for (const k of ['first', 'second', 'third']){ const [x, z] = BASES[k]; fill(c, v, [[x - 0.5, 0, z], [x, 0, z + 0.5], [x + 0.5, 0, z], [x, 0, z - 0.5]], color('earth.snow')); }
  fill(c, v, [[-0.45, 0, 0.2], [0.45, 0, 0.2], [0.45, 0, -0.2], [0, 0, -0.5], [-0.45, 0, -0.2]], color('earth.snow'));
  fence(c, v, t);
}
/* the hedge: a tall, even wall of clipped green just behind the fence, round from one side to the other, taller than the home camera so nothing past it shows */
export const HEDGE = { R: FENCE + 3, h: 7.5, a: 1.45 };
/* a picture laid on a flat upright piece of the world: its top-left corner at a, top-right at b, bottom-left at d (screen points; an even stretch, which is close
   enough for a piece this narrow); sx, sw: the slice of the picture across */
function quad(c, im, a, b, d, sx = 0, sw = im.width){
  c.save(); c.transform((b.x - a.x) / sw, (b.y - a.y) / sw, (d.x - a.x) / im.height, (d.y - a.y) / im.height, a.x, a.y); c.drawImage(im, sx, 0, sw, im.height, 0, 0, sw, im.height); c.restore();
}
/* the painted fence and hedge (the owner, 2026-12-12: "Paint fence and hedge ... paint a small fence and repeat it multiple times"): one fence panel with its
   bunting, repeated round the arc, and one hedge clump repeated along the hedge's top */
export const PAINTED = { panel: 3.6, clump: 4.6, step: 0.55 };
const paintedOn = () => aiOn('fence-panel-bunting') && aiOn('hedge-clump');
function hedge(c, v){
  if (paintedOn()) return paintedHedge(c, v);
  const n = 48, { R, h, a } = HEDGE, bottom = arcPts(R, -a, a, n), top = arcPts(R, -a, a, n, 0, 0, h);
  fill(c, v, [...bottom, ...top.slice().reverse()], color('meadow.deep'));
  /* a lighter band of leaves along the top and soft rounded clumps, all the same, so it reads as one clipped hedge */
  const lip = arcPts(R, -a, a, n, 0, 0, h * 0.86);
  fill(c, v, [...lip, ...top.slice().reverse()], color('meadow.leaf'));
  for (let k = 0; k <= n; k++){
    const q = project(v, top[k]); if (!q) continue;
    const r = Math.max(1, q.s * 1.1); c.fillStyle = color('meadow.leaf'); c.beginPath(); c.arc(q.x, q.y + r * 0.2, r, Math.PI, TAU); c.fill();
  }
  for (let k = 0; k < n; k += 2){
    const an = -a + (k + 0.5) * 2 * a / n, q = project(v, [Math.sin(an) * (R - 0.05), h * 0.45, Math.cos(an) * (R - 0.05)]); if (!q) continue;
    c.fillStyle = alpha('shade.shadow', 0.12); c.beginPath(); c.ellipse(q.x, q.y, q.s * 1.2, q.s * 0.7, 0, 0, TAU); c.fill();
  }
}
function paintedHedge(c, v){
  const n = 48, { R, h, a } = HEDGE, im = pic('hedge-clump'), ch = PAINTED.clump, body = h - ch * 0.62;
  fill(c, v, [...arcPts(R, -a, a, n), ...arcPts(R, -a, a, n, 0, 0, body).reverse()], color('meadow.deep'));
  /* clumps along the top, the middle (the farthest) first so the nearer sides overlap it */
  const cw = ch * im.width / im.height, step = cw * PAINTED.step / R, m = Math.ceil(a / step), order = [];
  for (let k = 0; k <= m; k++){ order.push(k * step); if (k) order.push(-k * step); }
  for (const an of order){
    const q = project(v, [Math.sin(an) * (R + 0.4), h - ch, Math.cos(an) * (R + 0.4)]); if (!q) continue;
    const w = cw * q.s, hh = ch * q.s; c.drawImage(im, q.x - w / 2, q.y - hh, w, hh);
  }
}
function paintedFence(c, v){
  const im = pic('fence-panel-bunting'), ph = PAINTED.panel, pw = ph * im.width / im.height, a1 = FOUL + 0.35, n = Math.max(2, Math.round(2 * a1 * FENCE / pw)), da = 2 * a1 / n;
  /* the panels from the ends inward (the ends are nearer the camera, but the panels never overlap, so any order works) */
  for (let k = 0; k < n; k++){
    const a0 = -a1 + k * da, b0 = a0 + da, P = (an, y) => project(v, [Math.sin(an) * FENCE, y, Math.cos(an) * FENCE]);
    const A = P(a0, ph), B = P(b0, ph), D0 = P(a0, 0); if (!A || !B || !D0 || Math.max(A.x, B.x) < 0 || Math.min(A.x, B.x) > v.W) continue;      /* (a panel right beside the camera would smear across the picture) */
    quad(c, im, A, B, D0);
  }
  for (const a of [-0.45, 0, 0.45]){
    const p = project(v, [Math.sin(a) * (FENCE - 0.1), FENCE_H * 0.4, Math.cos(a) * (FENCE - 0.1)]); if (!p) continue;
    const s = p.s; c.fillStyle = color('earth.snow'); c.beginPath(); if (c.roundRect) c.roundRect(p.x - s * 1.3, p.y - s * 0.7, s * 2.6, s * 1.4, s * 0.3); else c.rect(p.x - s * 1.3, p.y - s * 0.7, s * 2.6, s * 1.4); c.fill();
    star(c, p.x, p.y, s * 0.5, color('ui.gold'));
  }
}
/* the fence with its planks, star boards and bunting */
function fence(c, v, t){
  if (paintedOn()) return paintedFence(c, v);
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
   beyond the end of the stadium"; then: "that pathway beyond the stadium should be removed ... perhaps there is a slow river immediately on the other side.
   The river can feature some of the graphics from the river raft game, and then beyond the river some rural looking houses and wild animals roaming. The
   windmill you have is a nice touch."): a slow river curving round just behind the fence, with Rapid Riders' raft, rubber ducks, buoys, a log, a swim ring,
   the friendly crocodile and the rowing river's lily pads and reeds drifting along it; past it farmhouses, red barns and a silo, a striped field, the
   windmill, a water tower with a star, deer and foxes wandering about, orchards, hills, hot-air balloons, and distance boards every 100 ft.
   Everything stands on the ground as a billboard (drawn far first). (Then, 2026-12-09: "the river needs to be wider and the stuff inside of it
   smaller and more subtle": 68 to 110 m, fewer and smaller things on it, a little faded.) ---------- */
export const RIVER = { r0: 68, r1: 110 };          /* the river's near and far banks, metres from home */
export const inRiver = (x, z) => { const R = Math.hypot(x, z); return PAST_THE_HEDGE && z > 0 && R > RIVER.r0 && R < RIVER.r1; };
const RA = 1.45;                                   /* how far round it curves either side of straight out */
const FLOW = 1.1;                                  /* a slow river: metres a second */
/* the distance boards and chalk arcs, in feet (what the children see; 2026-12-09), each placed at its distance in metres */
const DISTS = [400, 500, 600, 700, 800].map(ft => ({ ft, R: ft / 3.281 }));
function beyondGround(c, v, t){
  const { r0, r1 } = RIVER, n = 40;
  /* the striped field */
  fill(c, v, [[40, 0, 130], [105, 0, 130], [120, 0, 185], [50, 0, 185]], color('autumn.straw'));
  for (let k = 0; k < 5; k++) fill(c, v, [[42 + k * 14, 0, 130], [48 + k * 14, 0, 130], [62 + k * 14, 0, 185], [56 + k * 14, 0, 185]], color('autumn.hay'));
  /* the river: sandy banks, the water, a lighter middle, slow light streaks drifting along it */
  fill(c, v, [...arcPts(r0 - 2.5, -RA, RA, n), ...arcPts(r1 + 2.5, RA, -RA, n)], color('earth.sand'));
  fill(c, v, [...arcPts(r0, -RA, RA, n), ...arcPts(r1, RA, -RA, n)], color('sea.far'));
  fill(c, v, [...arcPts(r0 + 8, -RA, RA, n), ...arcPts(r1 - 8, RA, -RA, n)], color('sea.sunlit'));
  const lw = Math.max(1, v.f * 0.0016);
  for (let k = 0; k < 34; k++){
    const R = r0 + 2 + ((k * 7) % 13) * (r1 - r0 - 4) / 13, a = -RA + (((t * FLOW / R) * 1.6 + k * 0.137) % 1 + 1) % 1 * RA * 2;
    line(c, v, [Math.sin(a) * R, 0, Math.cos(a) * R], [Math.sin(a + 3 / R) * R, 0, Math.cos(a + 3 / R) * R], alpha('earth.snow', 0.5), lw * 1.4);
  }
  /* the distance lines: a dotted chalk arc every 50 m */
  for (const { R } of DISTS) for (let k = -8; k <= 8; k += 2){ const a0 = k * 0.05, a1 = a0 + 0.05; line(c, v, [Math.sin(a0) * R, 0, Math.cos(a0) * R], [Math.sin(a1) * R, 0, Math.cos(a1) * R], alpha('earth.snow', 0.7), lw); }
}
const r0 = rnd(31);
const WORLD = (() => {
  const o = [], r = r0, far = RIVER.r1 + 6;
  /* farmhouses and barns, spread out over the country past the river */
  const roofs = ['earth.brick', 'earth.plumRoof', 'thing.teal', 'thing.orange'], walls = ['shade.card', 'earth.peach', 'sky.sun', 'earth.path'];
  const farms = [[-60, 128], [70, 185], [-150, 210], [10, 250], [140, 290], [-90, 300], [190, 160], [-210, 150], [55, 340], [-30, 190]];
  farms.forEach(([x, z], k) => {
    o.push({ kind: 'house', x, z, w: 9 + r() * 4, h: 6 + r() * 3, roof: roofs[k % 4], wall: walls[(k * 3) % 4] });
    if (k % 2 === 0) o.push({ kind: 'barn', x: x + 15, z: z + 6, s: 1 });
    if (k % 3 === 0) o.push({ kind: 'silo', x: x + 25, z: z + 9, s: 1 });
    for (let m = 0; m < 2; m++) o.push({ kind: 'tree', x: x - 10 - r() * 8, z: z + r() * 10, s: 4 + r() * 2 });
  });
  /* trees: a few along the far bank, orchards and woods further out */
  for (let k = 0; k < 12; k++){ const a = -1.3 + k * 0.23 + r() * 0.06, R = far + 2 + r() * 5; o.push({ kind: 'tree', x: Math.sin(a) * R, z: Math.cos(a) * R, s: 3 + r() * 1.5 }); }
  for (let k = 0; k < 34; k++){ const x = -170 + r() * 340, z = 140 + r() * 260; if (farms.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 30)) continue; o.push({ kind: 'tree', x, z, s: 4 + r() * 3 }); }
  /* reeds along both banks */
  for (let k = 0; k < 16; k++){ const a = -1.3 + k * 0.17 + r() * 0.05, R = k % 2 ? RIVER.r0 - 0.5 : RIVER.r1 + 0.5; o.push({ kind: 'reeds', x: Math.sin(a) * R, z: Math.cos(a) * R }); }
  o.push({ kind: 'windmill', x: -110, z: 170, s: 1 }, { kind: 'tower', x: 40, z: 340, s: 1 });
  for (const { R, ft } of DISTS) o.push({ kind: 'sign', x: -26 - R * 0.05, z: R, d: ft });
  /* wild animals wandering about: deer (one with a fawn) and foxes; each strolls to and fro (x .. x + walk) */
  const roam = [['deer', -22, far + 6, 10], ['deer', -15, far + 9, 7, 0.6], ['fox', 18, far + 4, 12], ['deer', 40, far + 10, 9], ['fox', -45, 132, 14], ['deer', 95, 150, 16], ['deer', 105, 156, 12, 0.6], ['fox', -120, 190, 18], ['deer', -70, 160, 12], ['fox', 60, 230, 16], ['deer', 150, 230, 14]];
  roam.forEach(([kind, x, z, walk, size = 1], k) => o.push({ kind, x, z, walk, size, ph: k * 1.7, sp: kind === 'fox' ? 0.16 : 0.09 }));
  /* hot-air balloons, high up */
  o.push({ kind: 'balloon', x: -70, z: 260, y: 70, c: 0 }, { kind: 'balloon', x: 90, z: 330, y: 95, c: 1 }, { kind: 'balloon', x: 10, z: 420, y: 120, c: 3 });
  /* far hills */
  for (let k = 0; k < 7; k++) o.push({ kind: 'hill', x: -300 + k * 100, z: 470 + (k % 2) * 40, s: 60 + (k % 3) * 18 });
  return o;
})();
/* the things drifting down the slow river (left to right as you look out): Rapid Riders' raft and friends, and lily pads */
const FLOAT = [['raft', 0.12, 0.55], ['duck', 0.3, 0.3], ['duck', 0.32, 0.36], ['pad', 0.45, 0.85], ['log', 0.58, 0.6], ['croc', 0.74, 0.45], ['buoy', 0.88, 0.2], ['pad', 0.02, 0.1]];
function floats(t){
  const L = RA * 2;
  return FLOAT.map(([kind, u, w], k) => {
    const R = RIVER.r0 + 2 + w * (RIVER.r1 - RIVER.r0 - 4), a = -RA + (((u + t * FLOW / R / L) % 1) + 1) % 1 * L;
    return { kind, x: Math.sin(a) * R, z: Math.cos(a) * R, k, edge: Math.min(a + RA, RA - a) };
  });
}
function beyond(c, v, t){
  const list = [];
  for (const o of [...WORLD, ...floats(t)]){
    let x = o.x, dir = 1;
    if (o.walk){ const u = Math.sin(t * o.sp + o.ph); x = o.x + (u + 1) / 2 * o.walk; dir = Math.cos(t * o.sp + o.ph) >= 0 ? 1 : -1; }
    const p = project(v, [x, o.y || 0, o.z]); if (p && p.x > -v.W && p.x < v.W * 2) list.push([p, o, dir]);
  }
  list.sort((a, b) => b[0].z - a[0].z);
  /* (things the following camera flies right past fade out rather than fill the screen; floating things fade in and out at the river's ends) */
  for (const [p, o, dir] of list){
    let a = o.kind === 'hill' || o.kind === 'balloon' ? 1 : clamp01((p.z - 14) / 16);
    if (o.edge != null) a *= 0.85 * clamp01(o.edge / 0.12);
    if (a <= 0) continue;
    c.save(); c.globalAlpha *= a; THING[o.kind](c, p, p.s, o, t, dir); c.restore();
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
    c.fillText(`${o.d} ft`, p.x, p.y - h * 1.78);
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
  },
  barn(c, p, s){
    const w = 14 * s, h = 8 * s; if (w < 2) return;
    c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(0.6, w * 0.015);
    c.fillStyle = color('earth.brick'); box(c, p.x - w / 2, p.y - h, w, h); c.fill(); c.stroke();
    /* the gambrel roof */
    c.fillStyle = color('earth.brick', 'shade'); c.beginPath(); c.moveTo(p.x - w * 0.56, p.y - h); c.lineTo(p.x - w * 0.4, p.y - h * 1.45); c.lineTo(p.x, p.y - h * 1.7); c.lineTo(p.x + w * 0.4, p.y - h * 1.45); c.lineTo(p.x + w * 0.56, p.y - h); c.closePath(); c.fill(); c.stroke();
    /* the big door with its white cross */
    c.fillStyle = color('earth.brick', 'shade'); box(c, p.x - w * 0.18, p.y - h * 0.62, w * 0.36, h * 0.62); c.fill();
    c.strokeStyle = color('earth.snow'); c.lineWidth = Math.max(0.6, w * 0.025); box(c, p.x - w * 0.18, p.y - h * 0.62, w * 0.36, h * 0.62); c.stroke();
    c.beginPath(); c.moveTo(p.x - w * 0.18, p.y - h * 0.62); c.lineTo(p.x + w * 0.18, p.y); c.moveTo(p.x + w * 0.18, p.y - h * 0.62); c.lineTo(p.x - w * 0.18, p.y); c.stroke();
    c.fillStyle = color('earth.snow'); box(c, p.x - w * 0.07, p.y - h * 1.32, w * 0.14, h * 0.2); c.fill();
  },
  silo(c, p, s){
    const w = 5 * s, h = 15 * s; if (w < 1) return;
    c.strokeStyle = INK(); c.lineWidth = Math.max(0.6, w * 0.04);
    c.fillStyle = color('shade.card'); box(c, p.x - w / 2, p.y - h, w, h); c.fill(); c.stroke();
    c.strokeStyle = alpha('shade.shadow', 0.25); for (let k = 1; k < 5; k++){ c.beginPath(); c.moveTo(p.x - w / 2, p.y - h * k / 5); c.lineTo(p.x + w / 2, p.y - h * k / 5); c.stroke(); }
    c.fillStyle = color('thing.teal'); c.strokeStyle = INK(); c.beginPath(); c.arc(p.x, p.y - h, w / 2, Math.PI, TAU); c.closePath(); c.fill(); c.stroke();
  },
  reeds(c, p, s, o, t){ if (s < 1.2) return; reeds(c, p.x, p.y, 2.4 * s, t, 1); },
  /* a deer and a fox, side on, strolling (dir: which way they face); legs step as they go */
  deer(c, p, s, o, t, dir){
    const k = 4.2 * s * o.size; if (k < 2) return;
    const step = Math.sin(t * 6 + o.ph) * 0.12;
    c.save(); c.translate(p.x, p.y); c.scale(dir, 1); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(0.6, k * 0.035);
    c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(0, 0, k * 0.5, k * 0.07, 0, 0, TAU); c.fill();
    /* legs */
    c.strokeStyle = color('thing.cocoa', 'shade'); c.lineWidth = Math.max(0.8, k * 0.07);
    for (const [x, sw] of [[-0.28, step], [-0.18, -step], [0.2, -step], [0.3, step]]){ c.beginPath(); c.moveTo(x * k, -k * 0.42); c.lineTo((x + sw) * k, 0); c.stroke(); }
    c.strokeStyle = INK(); c.lineWidth = Math.max(0.6, k * 0.035);
    /* body, white tail, neck and head */
    c.fillStyle = color('earth.clay'); c.beginPath(); c.ellipse(0, -k * 0.5, k * 0.42, k * 0.17, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(-k * 0.42, -k * 0.58, k * 0.06, k * 0.08, -0.4, 0, TAU); c.fill();
    c.fillStyle = color('earth.clay'); c.beginPath(); c.moveTo(k * 0.25, -k * 0.6); c.lineTo(k * 0.38, -k * 0.92); c.lineTo(k * 0.48, -k * 0.86); c.lineTo(k * 0.4, -k * 0.52); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(k * 0.48, -k * 0.95, k * 0.13, k * 0.09, 0.3, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(k * 0.36, -k * 1.06, k * 0.04, k * 0.08, -0.6, 0, TAU); c.fill(); c.stroke();
    /* spots, eye, nose; little antlers on the grown-ups */
    c.fillStyle = alpha('earth.snow', 0.85); for (const [x, y] of [[-0.15, -0.58], [0.0, -0.6], [0.12, -0.55], [-0.05, -0.5]]){ c.beginPath(); c.arc(x * k, y * k, k * 0.025, 0, TAU); c.fill(); }
    c.fillStyle = INK(); c.beginPath(); c.arc(k * 0.5, -k * 0.98, k * 0.022, 0, TAU); c.arc(k * 0.6, -k * 0.92, k * 0.025, 0, TAU); c.fill();
    if (o.size >= 1){ c.strokeStyle = color('earth.bark'); c.lineWidth = Math.max(0.6, k * 0.03); c.beginPath(); c.moveTo(k * 0.44, -k * 1.02); c.lineTo(k * 0.4, -k * 1.2); c.lineTo(k * 0.33, -k * 1.28); c.moveTo(k * 0.41, -k * 1.15); c.lineTo(k * 0.5, -k * 1.24); c.stroke(); }
    c.restore();
  },
  fox(c, p, s, o, t, dir){
    const k = 2.8 * s; if (k < 2) return;
    const step = Math.sin(t * 9 + o.ph) * 0.1;
    c.save(); c.translate(p.x, p.y); c.scale(dir, 1); c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(0, 0, k * 0.45, k * 0.07, 0, 0, TAU); c.fill();
    c.strokeStyle = INK(); c.lineWidth = Math.max(0.8, k * 0.06);
    for (const [x, sw] of [[-0.2, step], [-0.12, -step], [0.15, -step], [0.22, step]]){ c.beginPath(); c.moveTo(x * k, -k * 0.25); c.lineTo((x + sw) * k, 0); c.stroke(); }
    c.lineWidth = Math.max(0.6, k * 0.035);
    /* the big bushy tail with a white tip */
    c.fillStyle = color('thing.orange'); c.beginPath(); c.ellipse(-k * 0.42, -k * 0.42, k * 0.24, k * 0.1, -0.5 + Math.sin(t * 3 + o.ph) * 0.15, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(-k * 0.6, -k * 0.54, k * 0.06, 0, TAU); c.fill();
    c.fillStyle = color('thing.orange'); c.beginPath(); c.ellipse(0, -k * 0.33, k * 0.3, k * 0.13, 0, 0, TAU); c.fill(); c.stroke();
    /* head with pointy ears and a white chin */
    c.beginPath(); c.moveTo(k * 0.22, -k * 0.5); c.lineTo(k * 0.26, -k * 0.72); c.lineTo(k * 0.34, -k * 0.56); c.lineTo(k * 0.42, -k * 0.72); c.lineTo(k * 0.46, -k * 0.5); c.lineTo(k * 0.62, -k * 0.4); c.lineTo(k * 0.36, -k * 0.3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(k * 0.36, -k * 0.32); c.lineTo(k * 0.6, -k * 0.4); c.lineTo(k * 0.42, -k * 0.42); c.closePath(); c.fill();
    c.fillStyle = INK(); c.beginPath(); c.arc(k * 0.4, -k * 0.5, k * 0.025, 0, TAU); c.arc(k * 0.62, -k * 0.4, k * 0.03, 0, TAU); c.fill();
    c.restore();
  },
  /* on the river (Rapid Riders' things and the rowing river's lily pads, seen a little from above) */
  raft(c, p, s, o, t){ if (s < 0.5) return; raft(c, p.x, p.y - s * 0.6, 3.6 * s, { t, tilt: Math.sin(t * 0.9 + o.k) * 0.06 }); },
  duck(c, p, s, o, t){ if (s < 0.8) return; rubberDuck(c, p.x, p.y - s * 0.4, 0.6 * s, t); },
  buoy(c, p, s, o, t){ if (s < 0.8) return; buoy(c, p.x, p.y - s * 0.4, 0.55 * s, o.k % 2 ? 'thing.scarlet' : 'thing.teal', t); },
  ring(c, p, s, o, t){ if (s < 0.8) return; swimRing(c, p.x, p.y - s * 0.4, 0.7 * s, t); },
  log(c, p, s, o, t){ if (s < 0.5) return; log(c, p.x, p.y - s * 0.3, 4.5 * s, 0.7 * s, 0.05, t); },
  croc(c, p, s, o, t){ if (s < 0.5) return; crocodile(c, p.x, p.y - s * 0.3, 4.5 * s, { t, dir: 1 }); },
  pad(c, p, s, o){ if (s < 0.8) return; c.save(); c.translate(p.x, p.y); c.scale(1, 0.35); lilyPad(c, 0, 0, 1.5 * s, o.k, o.k % 2 === 0); c.restore(); }
};
