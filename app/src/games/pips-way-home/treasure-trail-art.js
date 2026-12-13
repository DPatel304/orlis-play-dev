/* Treasure Trail's art (LABS; the game: treasure-trail.js, its brief: docs/treasure-trail/README.md). Every colour is a palette name.
   Pebble (the otter with the map), the island's scenes, the choice cards and the endings, first drawn in tools/treasure-trail-mock.js and brought here.

   Everything draws in LOGICAL units: 1080 high, LW wide (the screen's width at that scale, so a wider screen shows more beach, never a stretched one).
   The game calls begin(c, LW) once per frame, inside its own save/scale, and every function here draws on that context. */
import { color, alpha } from '../../../kit/index.js';

let c = null, W = 1920;
export const H = 1080;
export function begin(ctx, lw){ c = ctx; W = lw; }
export const INK = () => color('shade.ink');
const GOLD = 'ui.gold';
const TAU = Math.PI * 2;

/* ======================= small pieces ======================= */
export const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function rr(x, y, w, h, q){ c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); }
export function blobPath(x, y, r, n = 9, seed = 1, wob = 0.18){
  const s = rnd(seed); c.beginPath();
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (1 - wob / 2 + s() * wob); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9]; });
  for (let i = 0; i <= n; i++){ const p = pts[i % n], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }
  c.closePath();
}
export function glow(x, y, r, col = GOLD, a = 0.6){ const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
export function sparkle(x, y, r, col = 'earth.snow', rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.12); c.lineJoin = 'round';
  c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore();
}
export function rays(x, y, R, n = 14, a0 = 0, a = 0.16){
  c.save(); c.translate(x, y); c.rotate(a0); c.fillStyle = color('earth.snow'); c.globalAlpha *= a;
  for (let i = 0; i < n; i++){ const ang = i / n * TAU, w = Math.PI / n * 0.55; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, ang - w, ang + w); c.closePath(); c.fill(); }
  c.restore();
}
/* a little twinkle: a sparkle that grows and shrinks (the clue) */
export function twinkle(x, y, r, t, k = 0){ const s = 0.55 + 0.45 * Math.abs(Math.sin(t * 3 + k * 1.7)); sparkle(x, y, r * s, k % 2 ? 'earth.snow' : GOLD, t * 0.6 + k); }

/* ---------- Pebble, the otter with the map ---------- */
export function pebbleHead(x, y, s){
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineJoin = 'round';
  c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 62, -52, 22, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, 82, 72, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, 26, 56, 40, 0, 0, TAU); c.fill();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 30, -12, 10, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(0, 12, 14, 10, 0, 0, TAU); c.fill();
  c.restore();
}
/* (x, base): his feet; s: his height. pose: 'map' (holds it open), 'point' (points with his free paw; dir -1 left, 1 right), 'cheer', 'shrug'.
   face: 'smile', 'happy', 'laugh', 'oh'. extra: 'crown', 'duck', 'cherry', 'feather' on his head. bob: a small hop (0..1) */
export function pebble(x, base, s, { pose = 'map', dir = 1, look = 0, face = 'smile', extra = null, bob = 0, tilt = 0 } = {}){
  c.save(); c.translate(x, base - bob * s * 0.08); c.rotate(tilt); if (dir < 0 && pose === 'point') c.scale(-1, 1); c.scale(s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  const lk = (dir < 0 && pose === 'point') ? -look : look;
  c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 7;
  c.beginPath(); c.moveTo(40, -40); c.quadraticCurveTo(150, -20, 160, -110); c.quadraticCurveTo(130, -40, 30, -70); c.closePath(); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 38, -10, 34, 16, 0, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(0, -100, 78, 100, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, -88, 50, 72, 0, 0, TAU); c.fill();
  c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(0, -186, 62, 20, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(30, -180); c.lineTo(66, -140); c.lineTo(44, -132); c.lineTo(18, -174); c.closePath(); c.fill(); c.stroke();
  /* head */
  c.save(); c.translate(lk * 10, -246); c.lineWidth = 7; c.fillStyle = color('fur.brown');
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 52, -42, 18, 0, TAU); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, 70, 60, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, 22, 46, 32, 0, 0, TAU); c.fill();
  c.fillStyle = INK(); c.strokeStyle = INK();
  if (face === 'happy' || face === 'laugh'){ c.lineWidth = 7; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + lk * 6, -6, 11, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else { for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + lk * 6, -10, 9, 0, TAU); c.fill(); } c.fillStyle = color('shade.card'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + lk * 6 + 3, -14, 3, 0, TAU); c.fill(); } }
  c.fillStyle = INK(); c.beginPath(); c.ellipse(0, 8, 12, 9, 0, 0, TAU); c.fill();
  c.lineWidth = 5;
  if (face === 'laugh' || face === 'oh'){ c.beginPath(); c.ellipse(0, 32, 12, face === 'oh' ? 12 : 9, 0, 0, face === 'oh' ? TAU : Math.PI); c.closePath(); c.fillStyle = color('ui.go'); c.fill(); c.stroke(); }
  else { c.beginPath(); c.moveTo(0, 16); c.lineTo(0, 24); c.arc(-9, 24, 9, 0, Math.PI * 0.8); c.moveTo(0, 24); c.arc(9, 24, 9, Math.PI, Math.PI * 0.2, true); c.stroke(); }
  c.strokeStyle = alpha('shade.ink', 0.7); c.lineWidth = 3; for (const d of [-1, 1]) for (const k of [-1, 1]){ c.beginPath(); c.moveTo(d * 30, 18 + k * 5); c.lineTo(d * 66, 14 + k * 12); c.stroke(); }
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44, 14, 10, 6, 0, 0, TAU); c.fill(); }
  if (extra === 'crown') crown(0, -56, 1);
  if (extra === 'duck') duck(0, -66, 0.8);
  if (extra === 'feather'){ feather(-20, -74, 1.4, -0.5); feather(26, -70, 1.1, 0.6); }
  if (extra === 'cherry'){ c.fillStyle = color('touch.bubblegum'); blobPath(0, -50, 66, 9, 4, 0.3); c.fill(); c.strokeStyle = INK(); c.lineWidth = 5; c.stroke(); c.fillStyle = color('earth.snow'); blobPath(0, -84, 40, 8, 6, 0.3); c.fill(); c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(6, -120, 20, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
  /* arms and the map */
  const arm = (d, ex, ey) => { c.strokeStyle = INK(); c.lineWidth = 30; c.beginPath(); c.moveTo(d * 58, -150); c.quadraticCurveTo(d * 82, -120, ex, ey); c.stroke(); c.strokeStyle = color('fur.brown'); c.lineWidth = 18; c.stroke(); };
  const paw = (px, py) => { c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(px, py, 15, 0, TAU); c.fill(); c.stroke(); };
  if (pose === 'map'){ arm(-1, -70, -120); arm(1, 70, -120); mapScroll(0, -118, 1, 0); }
  else if (pose === 'point'){ arm(-1, -70, -110); arm(1, 150, -210); mapScroll(-40, -110, 0.55, -0.3); paw(150, -210); }
  else if (pose === 'cheer'){ arm(-1, -120, -290); arm(1, 120, -290); paw(-120, -290); paw(120, -290); }
  else { arm(-1, -130, -170); arm(1, 130, -170); paw(-130, -170); paw(130, -170); }
  c.restore();
}
/* the map: a parchment scroll with a dotted trail and a red X */
export function mapScroll(x, y, s, tilt){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 6; rr(-95, -62, 190, 124, 10); c.fill(); c.stroke();
  c.fillStyle = color('earth.sand'); for (const d of [-1, 1]){ rr(d * 95 - 14, -70, 28, 140, 14); c.fill(); c.stroke(); }
  c.strokeStyle = color('earth.bark'); c.lineWidth = 6; c.setLineDash([3, 12]); c.beginPath(); c.moveTo(-60, 40); c.bezierCurveTo(-30, -30, 20, 40, 44, -24); c.stroke(); c.setLineDash([]);
  c.strokeStyle = color('thing.scarlet'); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(32, -36); c.lineTo(58, -10); c.moveTo(58, -36); c.lineTo(32, -10); c.stroke();
  c.restore();
}
export function crown(x, y, s){
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-46, 10); c.lineTo(-52, -40); c.lineTo(-24, -14); c.lineTo(0, -52); c.lineTo(24, -14); c.lineTo(52, -40); c.lineTo(46, 10); c.closePath(); c.fill(); c.stroke();
  for (const [dx, col] of [[-28, 'thing.scarlet'], [0, 'thing.teal'], [28, 'thing.scarlet']]){ c.fillStyle = color(col); c.beginPath(); c.arc(dx, -2, 7, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke(); }
  c.restore();
}
export function duck(x, y, s, { flip = false, bob = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(bob) * 6 * s); c.scale(flip ? -s : s, s); c.lineJoin = 'round'; c.fillStyle = color('toy.yellow'); c.strokeStyle = INK(); c.lineWidth = 5;
  c.beginPath(); c.ellipse(0, 0, 46, 30, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-40, -6); c.lineTo(-62, -24); c.lineTo(-46, 6); c.fill(); c.stroke();
  c.beginPath(); c.arc(30, -32, 24, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.clay'); c.beginPath(); c.ellipse(58, -28, 16, 8, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(36, -38, 4.5, 0, TAU); c.fill();
  c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = 4; c.beginPath(); c.arc(-4, -2, 22, 0.2, 2.2); c.stroke();
  c.restore();
}

/* ---------- the island ---------- */
export function sky({ evening = false } = {}){
  const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color(evening ? 'dusk.high' : 'sky.high')); g.addColorStop(1, color(evening ? 'sky.sunGlow' : 'sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = alpha('shade.card', 0.85);
  for (const [x, y, s] of [[W * 0.2, H * 0.12, 1], [W * 0.62, H * 0.08, 0.8], [W * 0.86, H * 0.2, 0.7]]) for (const [dx, dy, r] of [[0, 0, 50], [50, -18, 60], [104, 0, 46], [52, 14, 52]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
}
export function sea(y0, y1, t = 0){
  c.fillStyle = color('beach.sea'); c.fillRect(0, y0, W, y1 - y0);
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 5; c.lineCap = 'round'; const r = rnd(5);
  for (let i = 0; i < 18; i++){ const x = (r() * W + t * 14) % W, y = y0 + 12 + r() * Math.max(1, y1 - y0 - 20); c.beginPath(); c.arc(x, y, 20, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
}
export function sand(y0){
  c.fillStyle = color('beach.sand'); c.beginPath(); c.moveTo(0, y0); c.bezierCurveTo(W * 0.3, y0 - 30, W * 0.7, y0 + 30, W, y0 - 10); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = alpha('beach.sandDeep', 0.5); const r = rnd(9); for (let i = 0; i < 40; i++){ c.beginPath(); c.ellipse(r() * W, y0 + 40 + r() * (H - y0), 10 + r() * 14, 4, 0, 0, TAU); c.fill(); }
}
export function palm(x, base, s, lean = 0.1, { dark = false, sway = 0 } = {}){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  const tx = lean * 260 + sway * 10, ty = -420;
  c.strokeStyle = INK(); c.lineWidth = 50; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 40, -220, tx, ty); c.stroke();
  c.strokeStyle = color('earth.bark'); c.lineWidth = 38; c.stroke();
  const leaf = dark ? 'meadow.deep' : 'meadow.fresh';
  for (const a of [-2.9, -2.3, -1.6, -0.9, -0.25, 0.35]){
    c.save(); c.translate(tx, ty); c.rotate(a + sway * 0.04); c.fillStyle = color(leaf); c.strokeStyle = INK(); c.lineWidth = 6;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(110, -60, 230, 30); c.quadraticCurveTo(110, 10, 0, 0); c.fill(); c.stroke(); c.restore();
  }
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 5; for (const [dx, dy] of [[-16, 14], [14, 18], [0, 30]]){ c.beginPath(); c.arc(tx + dx, ty + dy, 17, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
export function bush(x, y, r, col = 'meadow.leaf', seed = 2){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 6; blobPath(x, y, r, 10, seed, 0.3); c.fill(); c.stroke(); }
export function rock(x, y, w, h, col = 'space.rock'){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w / 2, y - h, x - w * 0.1, y - h); c.quadraticCurveTo(x + w / 2, y - h * 1.05, x + w / 2, y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = alpha('shade.card', 0.35); c.beginPath(); c.ellipse(x - w * 0.15, y - h * 0.7, w * 0.15, h * 0.12, -0.3, 0, TAU); c.fill(); }
/* a path from the bottom middle off toward (x1, y1), as a soft band; lit 0..1 brightens it (the way chosen) */
export function path(x0, w0, x1, y1, w1, col = 'earth.path', lit = 0){
  c.fillStyle = color(col); c.beginPath(); c.moveTo(x0 - w0 / 2, H); c.bezierCurveTo(x0 - w0 / 2, H - 200, x1 - w1 / 2 + (x0 - x1) * 0.2, y1 + 140, x1 - w1 / 2, y1);
  c.lineTo(x1 + w1 / 2, y1); c.bezierCurveTo(x1 + w1 / 2 + (x0 - x1) * 0.2, y1 + 140, x0 + w0 / 2, H - 200, x0 + w0 / 2, H); c.closePath(); c.fill();
  if (lit > 0){ c.save(); c.globalAlpha *= lit * 0.45; c.fillStyle = color(GOLD); c.fill(); c.restore(); }
}
export function footprints(pts, s = 1, col = GOLD){
  pts.forEach(([x, y], i) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = alpha(col, 0.95); c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = 2; const d = i % 2 ? 1 : -1;
    c.beginPath(); c.ellipse(d * 12, 0, 11, 16, 0, 0, TAU); c.fill(); c.stroke(); for (let k = 0; k < 3; k++){ c.beginPath(); c.arc(d * 12 - 8 + k * 8, -20, 4, 0, TAU); c.fill(); } c.restore(); });
}

/* ---------- the choice cards ---------- */
export function moveIcon(kind, x, y, s = 1){
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = INK(); c.fillStyle = INK(); c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
  const head = (hx, hy) => { c.beginPath(); c.arc(hx, hy, 11, 0, TAU); c.fill(); };
  if (kind === 'lean-left' || kind === 'lean-right'){ const d = kind === 'lean-left' ? -1 : 1; head(d * 18, -36); c.beginPath(); c.moveTo(0, 22); c.lineTo(d * 14, -20); c.moveTo(0, 22); c.lineTo(-10, 42); c.moveTo(0, 22); c.lineTo(10, 42); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(d * 30, 10); c.lineTo(d * 52, 10); c.lineTo(d * 44, 2); c.moveTo(d * 52, 10); c.lineTo(d * 44, 18); c.stroke(); }
  if (kind === 'jump'){ head(0, -40); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 6); c.lineTo(-14, 24); c.moveTo(0, 6); c.lineTo(14, 24); c.moveTo(0, -20); c.lineTo(-20, -40); c.moveTo(0, -20); c.lineTo(20, -40); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(-30, 46); c.lineTo(30, 46); c.stroke(); }
  /* duck: crouched low under a branch (the bar over the head) */
  if (kind === 'duck'){ c.lineWidth = 8; c.beginPath(); c.moveTo(-42, -40); c.lineTo(42, -40); c.stroke(); c.lineWidth = 9; head(0, -10); c.beginPath(); c.moveTo(0, 2); c.lineTo(0, 22); c.moveTo(0, 22); c.lineTo(-18, 30); c.lineTo(-14, 46); c.moveTo(0, 22); c.lineTo(18, 30); c.lineTo(14, 46); c.moveTo(0, 8); c.lineTo(-20, 22); c.moveTo(0, 8); c.lineTo(20, 22); c.stroke(); }
  /* reach: both arms straight up to a round coconut */
  if (kind === 'reach'){ head(0, -14); c.beginPath(); c.moveTo(0, -2); c.lineTo(0, 24); c.lineTo(-12, 46); c.moveTo(0, 24); c.lineTo(12, 46); c.moveTo(0, 0); c.lineTo(-16, -40); c.moveTo(0, 0); c.lineTo(16, -40); c.stroke(); c.beginPath(); c.arc(0, -50, 9, 0, TAU); c.fill(); }
  /* run: on the spot, one knee high, the arms pumping, a puff under the planted foot */
  if (kind === 'run'){ head(0, -38); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 10); c.moveTo(0, 10); c.lineTo(-10, 46); c.moveTo(0, 10); c.lineTo(18, 22); c.lineTo(14, 40); c.moveTo(0, -18); c.lineTo(-18, -4); c.lineTo(-12, -22); c.moveTo(0, -18); c.lineTo(18, -26); c.lineTo(26, -10); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(-34, 46); c.lineTo(-20, 46); c.moveTo(4, 46); c.lineTo(22, 46); c.stroke(); }
  c.restore();
}
/* a choice card: (x, y) its middle, r its radius. pic: the picture's key. votes: the colours of the children choosing it. fill 0..1: the gold ring while the team holds it.
   move: the move icon in its corner. dim: another card is ahead. pop 0..1: chosen (it swells and glows). bounce: the idle hint (the move icon hops). */
export function choiceCard(x, y, r, pic, { votes = [], fill = 0, move = null, dim = false, pop = 0, bounce = 0, t = 0, picOpt = {} } = {}){
  c.save(); if (dim) c.globalAlpha *= 0.72;
  const s = 1 + pop * 0.18; c.translate(x, y); c.scale(s, s); c.translate(-x, -y);
  if (fill > 0 || pop > 0) glow(x, y, r * 2.1, GOLD, 0.3 + Math.max(fill, pop) * 0.3);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, r - 10, 0, TAU); c.clip(); (PIC[pic] || PIC.palms)(x, y, r - 10, picOpt); c.restore();
  c.strokeStyle = alpha('shade.light', 0.9); c.lineWidth = 14; c.beginPath(); c.arc(x, y, r + 16, 0, TAU); c.stroke();
  const f = Math.max(fill, pop);
  if (f > 0){ c.strokeStyle = color(GOLD); c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r + 16, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, f)); c.stroke(); }
  /* the children's pips sit on the ring's lower edge (PIP_DY below the middle), so nothing reaches down to the characters' heads */
  votes.forEach((col, i) => { const px = x + (i - (votes.length - 1) / 2) * 76, py = y + PIP_DY; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.arc(px, py, PIP_R, 0, TAU); c.fill(); c.stroke(); c.fillStyle = col; rr(px - 24, py - 24, 48, 48, 13); c.fill(); c.stroke();
    c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(px + d * 9, py - 4, 4.2, 0, TAU); c.fill(); } c.lineWidth = 4; c.beginPath(); c.arc(px, py + 3, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); });
  if (move){ const hop = Math.abs(Math.sin(t * 7)) * 24 * bounce, mx = x + r * 0.95, my = y - r * 0.8 - hop; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(mx, my, MOVE_R, 0, TAU); c.fill(); c.stroke(); moveIcon(move, mx, my + 3, MOVE_R / 60); }
  c.restore();
}
/* the pictures on the cards */
const PIC = {
  palms: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('earth.path'); c.beginPath(); c.moveTo(x - 20, y + r); c.lineTo(x - 6, y); c.lineTo(x + 6, y); c.lineTo(x + 20, y + r); c.fill(); palm(x - 40, y + r, 0.28, 0.2); palm(x + 40, y + r, 0.28, -0.25, { dark: true }); },
  rocks: (x, y, r) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('beach.sand'); c.fillRect(x - r, y + 20, r * 2, r); rock(x - 30, y + 40, 90, 70); rock(x + 36, y + 46, 70, 50); c.fillStyle = color('beach.crab'); c.beginPath(); c.ellipse(x + 10, y - 20, 16, 11, 0, 0, TAU); c.fill(); },
  door: (x, y, r, o) => { c.fillStyle = color('meadow.grass'); c.fillRect(x - r, y - r, r * 2, r * 2); door(x, y + r * 0.78, 120, 170, o.col || 'earth.clay', 0.9); },
  arch: (x, y, r, o) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); seaArch(x, y + r * 0.7, 0.32, o.col || 'space.rock'); },
  bridge: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - 10, r * 2, 70); c.fillStyle = color('meadow.grass'); c.fillRect(x - r, y + 60, r * 2, r); ropeBridge(x, y + r * 0.95, y - 30, 0.55); },
  stones: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - 40, r * 2, r * 2); steppingStones(x, y + r * 0.85, y - 30, 0.6); },
  turtle: (x, y, r) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); turtle(x, y + 30, 0.42); },
  raft: (x, y, r) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); raft(x, y + 40, 0.42); }
};

/* a door in the hill: col its paint. open 0..1 swings it in (the doorway shows warm light) */
export function door(x, base, w, h, col, s = 1, { open = 0, knocker = true } = {}){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round';
  const shape = (ww) => { c.beginPath(); c.moveTo(-ww / 2, 0); c.lineTo(-ww / 2, -h + ww / 2); c.arc(0, -h + ww / 2, ww / 2, Math.PI, 0); c.lineTo(ww / 2, 0); c.closePath(); };
  c.fillStyle = color('fur.charcoal'); shape(w + 40); c.fill();
  if (open > 0){ c.fillStyle = color('sky.sunGlow'); shape(w); c.fill(); }
  c.save(); c.scale(Math.max(0.05, 1 - open * 0.9), 1); c.translate(-w * 0.5 * open, 0);
  c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 7; shape(w); c.fill(); c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 5; for (const k of [-1, 0, 1]){ c.beginPath(); c.moveTo(k * w * 0.28, -6); c.lineTo(k * w * 0.28, -h + w * 0.42 - (k ? 0 : w * 0.06)); c.stroke(); }
  if (knocker){ c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(w * 0.28, -h * 0.42, w * 0.07, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
  c.restore();
}
/* a rock arch standing in the sea (the cove's two ways); open 0..1 lights the water under it */
export function seaArch(x, base, s, col = 'space.rock', { open = 0 } = {}){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 8;
  c.beginPath(); c.moveTo(-230, 0); c.quadraticCurveTo(-250, -380, 0, -400); c.quadraticCurveTo(250, -380, 230, 0); c.lineTo(120, 0); c.quadraticCurveTo(120, -240, 0, -250); c.quadraticCurveTo(-120, -240, -120, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = alpha('shade.card', 0.3); c.beginPath(); c.ellipse(-130, -300, 50, 22, -0.5, 0, TAU); c.fill();
  if (open > 0){ c.save(); c.globalAlpha *= open; c.fillStyle = color('sky.sunGlow'); c.beginPath(); c.moveTo(-110, 0); c.quadraticCurveTo(-110, -230, 0, -240); c.quadraticCurveTo(110, -230, 110, 0); c.closePath(); c.fill(); c.restore(); }
  c.fillStyle = alpha('shade.card', 0.8); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 175, 0, 70, 12, 0, 0, TAU); c.fill(); }
  c.restore();
}
export function boat(x, y, s, { sail = true, tilt = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  if (sail){ c.strokeStyle = INK(); c.lineWidth = 10; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -300); c.stroke(); c.fillStyle = color('shade.card'); c.lineWidth = 7; c.beginPath(); c.moveTo(10, -290); c.quadraticCurveTo(150, -170, 10, -60); c.closePath(); c.fill(); c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(0, -300); c.lineTo(50, -285); c.lineTo(0, -270); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-230, -40); c.lineTo(230, -40); c.quadraticCurveTo(200, 60, 120, 70); c.lineTo(-120, 70); c.quadraticCurveTo(-200, 60, -230, -40); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); rr(-230, -44, 460, 22, 11); c.fill(); c.stroke();
  c.restore();
}
export function chest(x, y, s, { open = 0, buried = false } = {}){
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
  if (open > 0.3) glow(0, -150, 300, GOLD, 0.8 * open);
  c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 9; rr(-180, -150, 360, 170, 20); c.fill(); c.stroke();
  c.fillStyle = color(GOLD); for (const d of [-1, 1]){ rr(d * 120 - 16, -150, 32, 170, 6); c.fill(); c.stroke(); } rr(-28, -120, 56, 60, 10); c.fill(); c.stroke();
  if (open > 0.5){
    c.save(); c.translate(0, -150);
    c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 9; c.beginPath(); c.moveTo(-185, 0); c.lineTo(-195, -130); c.quadraticCurveTo(0, -200, 195, -130); c.lineTo(185, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color(GOLD); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 120 - 16, 0); c.lineTo(d * 124 - 16, -150); c.lineTo(d * 124 + 16, -152); c.lineTo(d * 120 + 16, 0); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = alpha(GOLD, 0.9); c.beginPath(); c.ellipse(0, 0, 175, 34, 0, Math.PI, 0); c.fill(); c.restore();
    const r = rnd(3); for (let i = 0; i < 26; i++){ const cx = -150 + r() * 300, cy = -150 - r() * 70; c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.ellipse(cx, cy, 22, 14, 0, 0, TAU); c.fill(); c.stroke(); }
    for (const [cx, cy, col] of [[-80, -220, 'thing.scarlet'], [40, -230, 'thing.teal'], [110, -200, 'thing.orange']]){ c.fillStyle = color(col); c.beginPath(); c.moveTo(cx, cy - 26); c.lineTo(cx + 22, cy); c.lineTo(cx, cy + 22); c.lineTo(cx - 22, cy); c.closePath(); c.fill(); c.stroke(); }
  } else {
    c.save(); c.translate(0, -150); c.rotate(-open * 0.6);
    c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 9; c.beginPath(); c.moveTo(-185, 0); c.lineTo(-185, -50); c.quadraticCurveTo(0, -150, 185, -50); c.lineTo(185, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color(GOLD); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 120 - 16, 0); c.lineTo(d * 120 - 16, -80); c.lineTo(d * 120 + 16, -84); c.lineTo(d * 120 + 16, 0); c.closePath(); c.fill(); c.stroke(); }
    c.restore();
  }
  if (buried){ c.fillStyle = color('beach.sand'); c.beginPath(); c.moveTo(-260, 20); c.quadraticCurveTo(-200, -60, -120, -30); c.quadraticCurveTo(0, -10, 120, -40); c.quadraticCurveTo(220, -60, 260, 20); c.closePath(); c.fill(); }
  c.restore();
}
export function pudding(x, base, s, { wob = 0 } = {}){
  c.save(); c.translate(x, base); c.scale(s * (1 + wob * 0.06), s * (1 - wob * 0.06)); c.lineJoin = 'round';
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 210, 36, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('touch.bubblegum'); c.beginPath(); c.moveTo(-160, -6); c.quadraticCurveTo(-170, -220, -40, -230); c.lineTo(40, -230); c.quadraticCurveTo(170, -220, 160, -6); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = alpha('shade.card', 0.6); c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-110, -60); c.quadraticCurveTo(-120, -160, -70, -190); c.stroke();
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 7; blobPath(0, -236, 80, 9, 7, 0.35); c.fill(); c.stroke();
  c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(0, -300, 30, 0, TAU); c.fill(); c.stroke();
  c.restore();
}
/* a splat of pudding on a child's head: (x, top) the top of their head, h their height, k 0..1 how far it has landed */
export function splat(x, top, h, seed, k = 1){
  if (k <= 0) return;
  const s = h / 320;
  c.save(); c.translate(x, top); c.scale(s, s * Math.min(1, k * 1.4));
  c.fillStyle = color('touch.bubblegum'); c.strokeStyle = INK(); c.lineWidth = 6; blobPath(0, 8, 70, 9, seed + 20, 0.35); c.fill(); c.stroke();
  const r = rnd(seed + 5); for (let q = 0; q < 3; q++){ const dx = -50 + r() * 100; c.beginPath(); c.ellipse(dx, 50 + r() * 40 * k, 12, 22, 0, 0, TAU); c.fill(); c.stroke(); }
  c.fillStyle = alpha('shade.card', 0.6); c.beginPath(); c.ellipse(-24, -14, 18, 10, -0.3, 0, TAU); c.fill();
  c.restore();
}
export function squirrel(x, base, s, flip = false, clap = 0){
  c.save(); c.translate(x, base - Math.abs(Math.sin(clap)) * 12 * s); c.scale(flip ? -s : s, s); c.lineJoin = 'round'; c.fillStyle = color('earth.clay'); c.strokeStyle = INK(); c.lineWidth = 6;
  c.beginPath(); c.moveTo(30, -20); c.bezierCurveTo(160, -40, 150, -240, 60, -230); c.bezierCurveTo(120, -180, 90, -80, 30, -70); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, -70, 48, 70, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -160, 44, 0, TAU); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 20, -196); c.lineTo(d * 34, -230); c.lineTo(d * 40, -186); c.fill(); c.stroke(); }
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, -60, 28, 44, 0, 0, TAU); c.fill();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 16, -166, 6, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, -150, 6, 0, TAU); c.fill();
  c.lineWidth = 4; c.beginPath(); c.arc(0, -146, 12, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  c.restore();
}

/* ======================= the scenes (each fills the whole logical picture) ======================= */
export const FLOOR = H * 0.965;
/* where a way's choice card and its door / path end sit, for way k of 2 */
export const wayX = (k) => W * (k ? 0.72 : 0.28);
/* the cards: big and low, near the children (readable from the sofa), their bottom edge (ring and pips) above the characters' heads (FLOOR - 330) */
export const CARD_Y = H * 0.43, CARD_R = 160, MOVE_R = 62, PIP_R = 32, PIP_DY = CARD_R + 22;
export const CARD_BOTTOM = CARD_Y + Math.max(CARD_R + 16 + 8, PIP_DY + PIP_R);   /* the lowest point a card draws (before its pop) */
export const CLUE_Y = H * 0.665;   /* where the scenes' low glints sit: under the cards, above the children */

/* FORK: the beach. Way 0 the palm path into the trees (left), way 1 the rock pools (right). clue: the way the treasure is (its glint and gold footprints). lit: the chosen way's path brightens */
export function beach(t, { clue = -1, lit = [0, 0], reveal = 1 } = {}){
  sky(); sea(H * 0.38, H * 0.52, t); sand(H * 0.52);
  const sway = Math.sin(t * 1.2);
  for (const [x, s, l, d] of [[W * 0.06, 0.95, 0.2, true], [W * 0.2, 0.75, 0.05, false], [W * 0.32, 0.6, -0.15, true]]) palm(x, H * 0.66, s, l, { dark: d, sway });
  bush(W * 0.12, H * 0.66, 90, 'meadow.deep', 3); bush(W * 0.28, H * 0.67, 70, 'meadow.leaf', 5);
  rock(W * 0.7, H * 0.66, 220, 120); rock(W * 0.82, H * 0.68, 300, 170); rock(W * 0.95, H * 0.66, 200, 110);
  c.fillStyle = alpha('beach.sea', 0.9); c.beginPath(); c.ellipse(W * 0.76, H * 0.72, 120, 26, 0, 0, TAU); c.fill();
  c.fillStyle = color('beach.crab'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.ellipse(W * 0.88 + Math.sin(t * 0.8) * 30, H * 0.58, 30, 20, 0, 0, TAU); c.fill(); c.stroke();
  path(W / 2, 520, W * 0.3, H * 0.62, 120, 'earth.path', lit[0]); path(W / 2, 520, W * 0.72, H * 0.62, 120, 'beach.sandDeep', lit[1]);
  if (clue >= 0 && reveal > 0){
    c.save(); c.globalAlpha *= reveal;
    const d = clue ? 1 : -1, pts = [0, 1, 2, 3].map(k => [W * (0.5 + d * (0.08 + k * 0.035)), H * (0.82 - k * 0.045)]);
    footprints(pts, 0.9); twinkle(W * (clue ? 0.74 : 0.28), CLUE_Y, 26, t, 0); twinkle(W * (clue ? 0.66 : 0.36), CLUE_Y - 16, 18, t, 1);
    c.restore();
  }
}
/* FORK: the hill with two doors (way 0 left, way 1 right). clue: the door the treasure is behind gets a twinkling gold star over it. open: each door's swing */
export const DOOR_COLS = ['earth.clay', 'thing.teal'];
export function hill(t, { clue = -1, open = [0, 0], reveal = 1 } = {}){
  sky();
  c.fillStyle = color('meadow.grass'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(0, H * 0.75); c.bezierCurveTo(W * 0.1, H * 0.15, W * 0.9, H * 0.12, W, H * 0.75); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.stroke();
  for (const [x, y] of [[W * 0.2, H * 0.4], [W * 0.5, H * 0.24], [W * 0.78, H * 0.38]]) bush(x, y, 60, 'meadow.leaf', x | 0);
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.82, W, H * 0.18);
  for (let k = 0; k < 2; k++){
    const x = wayX(k);
    if (k === clue && reveal > 0){ c.save(); c.globalAlpha *= reveal; glow(x, H * 0.62, 240, GOLD, 0.3); c.restore(); }
    door(x, H * 0.82, 230, 340, DOOR_COLS[k], 1, { open: open[k] });
    if (k === clue && reveal > 0){ c.save(); c.globalAlpha *= reveal; starShape(x, CARD_Y - CARD_R - 74, 40 + 6 * Math.sin(t * 3)); twinkle(x - 150, H * 0.64, 18, t, 1); twinkle(x + 150, H * 0.62, 18, t, 2); c.restore(); }
  }
}
function starShape(x, y, r){ c.save(); c.translate(x, y); c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
/* FORK: the cove with two rock arches out in the water (way 0 left, way 1 right) and the little boat at the shore. clue: the glint under the treasure's arch */
export const ARCH_COLS = ['space.rock', 'earth.sand'];
export function cove(t, { clue = -1, open = [0, 0], reveal = 1 } = {}){
  sky(); sea(H * 0.4, H * 0.74, t);
  for (let k = 0; k < 2; k++){
    const x = wayX(k);
    if (k === clue && reveal > 0){ c.save(); c.globalAlpha *= reveal; glow(x, H * 0.56, 230, GOLD, 0.35); c.restore(); }
    seaArch(x, H * 0.7, 0.75, ARCH_COLS[k], { open: open[k] });
    if (k === clue && reveal > 0){ c.save(); c.globalAlpha *= reveal; twinkle(x, CLUE_Y, 26, t, 0); twinkle(x - 70, CLUE_Y - 14, 16, t, 1); twinkle(x + 80, CLUE_Y - 22, 18, t, 2); c.restore(); }
  }
  c.fillStyle = color('beach.sand'); c.beginPath(); c.moveTo(0, H * 0.78); c.bezierCurveTo(W * 0.3, H * 0.72, W * 0.7, H * 0.8, W, H * 0.74); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  boat(W * 0.5, H * 0.76 + Math.sin(t * 2) * 4, 0.55, { sail: true, tilt: Math.sin(t * 1.5) * 0.03 });
  rock(W * 0.06, H * 0.84, 200, 110); rock(W * 0.95, H * 0.86, 240, 130);
}

/* ENDING: the treasure cave (the one win). k: seconds into it (the chest bursts open at once, coins fly) */
export function treasureCave(t, k){
  c.fillStyle = color('night.shade'); c.fillRect(0, 0, W, H);
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(W / 2, H * 0.62, W * 0.62, H * 0.72, 0, 0, TAU); c.fill();
  const op = Math.min(1, k / 0.8);
  glow(W / 2, H * 0.55, 900, GOLD, 0.25 + 0.45 * op); rays(W / 2, H * 0.52, 1200, 18, t * 0.05, 0.16 * op);
  c.fillStyle = color('space.shade'); for (const [x, y, r] of [[W * 0.1, H * 0.2, 120], [W * 0.92, H * 0.24, 140], [W * 0.06, H * 0.7, 160], [W * 0.95, H * 0.74, 150]]){ blobPath(x, y, r, 8, x | 0, 0.3); c.fill(); }
  for (const [x, y, col] of [[W * 0.15, H * 0.38, 'thing.teal'], [W * 0.86, H * 0.4, 'thing.orange'], [W * 0.1, H * 0.52, 'thing.scarlet'], [W * 0.9, H * 0.56, 'thing.teal']]){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x + 26, y); c.lineTo(x, y + 30); c.lineTo(x - 26, y); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color('earth.clay'); c.fillRect(0, H * 0.82, W, H * 0.18);
  chest(W / 2, H * 0.72, 1.05, { open: op });
  if (k > 0.6){ const r = rnd(8); for (let i = 0; i < 30; i++){ const sp = 0.6 + r() * 0.8, a = -Math.PI / 2 + (r() - 0.5) * 2.2, d = (k - 0.6) * 520 * sp, x = W / 2 + Math.cos(a) * d, y = H * 0.5 + Math.sin(a) * d + 300 * (k - 0.6) ** 2; if (y > H) continue;
    c.save(); c.translate(x, y); c.rotate(r() * 3 + k * 4); c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 24, 15 + r() * 8, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); } }
}
/* ENDING: the squirrels' party and the giant jelly pudding that goes SPLAT. k: seconds in (the wobble, then the splat at SPLAT_AT) */
export const SPLAT_AT = 1.4;
export function puddingParty(t, k){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('room.wallLight')); g.addColorStop(1, color('room.wall')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = color('room.wood'); c.fillRect(0, H * 0.72, W, H * 0.28);
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 8; rr(W * 0.3, H * 0.62, W * 0.4, 50, 16); c.fill(); c.stroke();
  c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 90); c.quadraticCurveTo(W / 2, 220, W, 90); c.stroke();
  for (let i = 0; i < 16; i++){ const u = (i + 0.5) / 16, x = u * W, y = 90 + 4 * u * (1 - u) * 130; c.fillStyle = color(['thing.orange', 'thing.teal', 'thing.scarlet'][i % 3]); c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x, y + 56); c.closePath(); c.fill(); c.stroke(); }
  const wob = k < SPLAT_AT ? Math.sin(k * 18) * (k / SPLAT_AT) : 0;
  pudding(W * 0.5, H * 0.62, 1.2, { wob });
  if (k >= SPLAT_AT){ const u = Math.min(1, (k - SPLAT_AT) / 0.5); c.fillStyle = color('touch.bubblegum'); c.strokeStyle = INK(); c.lineWidth = 6; const r = rnd(4);
    for (let i = 0; i < 22; i++){ const a = -Math.PI * (0.05 + r() * 0.9), d = (250 + r() * 600) * u; blobPath(W * 0.5 + Math.cos(a) * d, H * 0.4 + Math.sin(a) * d * 0.5 + 200 * u * u, 16 + r() * 22, 7, i, 0.4); c.fill(); c.stroke(); } }
  squirrel(W * 0.08, H * 0.74, 0.9, false, t * 6); squirrel(W * 0.93, H * 0.74, 0.9, true, t * 6 + 1);
}
/* ENDING: the little boat drifts into a duck pond: ducks everywhere */
export function duckPond(t, k){
  sky({ evening: true });
  c.fillStyle = color('meadow.soft'); c.fillRect(0, H * 0.42, W, H);
  for (let i = 0; i < 9; i++) bush(i * W / 8 + 30, H * 0.44, 110, i % 2 ? 'meadow.leaf' : 'meadow.grass', i + 30);
  c.fillStyle = color('beach.sea'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(W / 2, H * 0.8, W * 0.56, H * 0.32, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = color('meadow.deep'); c.lineWidth = 10; c.lineCap = 'round';
  for (const x of [W * 0.06, W * 0.09, W * 0.92, W * 0.95]){ c.beginPath(); c.moveTo(x, H * 0.72); c.quadraticCurveTo(x + 10, H * 0.6, x - 6, H * 0.5); c.stroke(); c.fillStyle = color('earth.bark'); rr(x - 12, H * 0.5, 22, 60, 11); c.fill(); }
  const n = Math.min(6, Math.floor(k * 3));
  const D = [[0.14, 0.72, 1.1, false], [0.86, 0.7, 1, true], [0.22, 0.88, 0.9, false], [0.8, 0.9, 1.2, true], [0.3, 0.62, 0.7, false], [0.7, 0.6, 0.7, true]];
  for (let i = 0; i < n; i++){ const [x, y, s, f] = D[i]; duck(W * x + (f ? 1 : -1) * Math.max(0, 1 - (k - i / 3) * 1.5) * 300, H * y, s, { flip: f, bob: t * 3 + i }); }
  boat(W * 0.5, H * 0.86 + Math.sin(t * 2) * 5, 1.1, { sail: true, tilt: Math.sin(t * 1.3) * 0.04 });
}
/* ENDING: a sleepy, fluffy giant's nose: AH... CHOO! k: seconds in (the build-up, the sneeze at SNEEZE_AT, the cloud) */
export const SNEEZE_AT = 1.6;
export function giantSneeze(t, k){
  sky();
  c.fillStyle = color('meadow.grass'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.5); c.bezierCurveTo(W * 0.1, H * 0.1, W * 0.5, H * 0.1, W * 0.62, H * 0.6); c.lineTo(W * 0.62, H); c.fill(); c.stroke();
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.84, W, H * 0.16);
  const gx = W * 0.27, gy = H * 0.5, pre = k < SNEEZE_AT ? k / SNEEZE_AT : 0, tilt = pre * -0.12 + (k >= SNEEZE_AT ? Math.max(0, 0.15 - (k - SNEEZE_AT) * 0.2) : 0);
  c.save(); c.translate(gx, gy); c.rotate(tilt); c.translate(-gx, -gy);
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(gx, gy, 330, 300, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('shade.light'); for (let i = 0; i < 14; i++){ const a = Math.PI * (1.05 + i / 13 * 0.9); c.beginPath(); c.arc(gx + Math.cos(a) * 320, gy + Math.sin(a) * 290, 60, 0, TAU); c.fill(); }
  c.strokeStyle = INK(); c.lineWidth = 10; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.arc(gx + d * 120, gy - 80, 50, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  c.fillStyle = color('ui.go'); c.beginPath(); c.ellipse(gx + 30, gy + 50, 90 + pre * 20, 70 + pre * 14, 0, 0, TAU); c.fill(); c.lineWidth = 8; c.stroke();
  c.fillStyle = alpha('ui.go', 0.4); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(gx + d * 200, gy + 60, 60, 34, 0, 0, TAU); c.fill(); }
  c.restore();
  if (k >= SNEEZE_AT){ const u = Math.min(1, (k - SNEEZE_AT) / 0.6); c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7;
    for (const [x, y, r, q] of [[0.45, 0.6, 110, 0], [0.56, 0.52, 140, 0.15], [0.68, 0.45, 160, 0.3], [0.82, 0.4, 170, 0.45], [0.96, 0.36, 160, 0.6]]){ const v = Math.max(0, Math.min(1, (u - q) / 0.4)); if (v <= 0) continue; blobPath(W * x, H * y, r * v, 10, (x * 1000) | 0, 0.25); c.fill(); c.stroke(); } }
}
/* the parchment map (the start of the hunt, and the quick retry): u 0..1 how far the gold dot has travelled from `from` (the ending) back to the beach (retry), or along the first stretch (start) */
export function mapBoard(t, u, { back = false } = {}){
  const cx = W / 2, cy = H * 0.42;
  c.save(); c.translate(cx, cy);
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 9; rr(-460, -230, 920, 420, 26); c.fill(); c.stroke();
  c.fillStyle = color('earth.sand'); for (const d of [-1, 1]){ rr(d * 460 - 30, -250, 60, 460, 30); c.fill(); c.stroke(); }
  const a = back ? [-300, -110] : [280, 110], b = back ? [280, 110] : [-300, -110], cp1 = back ? [-200, 80] : [100, -120], cp2 = back ? [100, -120] : [-200, 80];
  const pt = (q) => { const m = 1 - q; return [m * m * m * a[0] + 3 * m * m * q * cp1[0] + 3 * m * q * q * cp2[0] + q * q * q * b[0], m * m * m * a[1] + 3 * m * m * q * cp1[1] + 3 * m * q * q * cp2[1] + q * q * q * b[1]]; };
  c.strokeStyle = color('earth.bark'); c.lineWidth = 8; c.lineCap = 'round'; c.setLineDash([2, 22]); c.beginPath(); c.moveTo(-300, -110); c.bezierCurveTo(-200, 80, 100, -120, 280, 110); c.stroke();
  c.strokeStyle = color(GOLD); c.lineWidth = 14; c.beginPath(); for (let i = 0; i <= 30; i++){ const p = pt(u * i / 30); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); c.setLineDash([]);
  /* the beach (where the hunt starts) and the X (where the treasure is) */
  c.fillStyle = color('beach.sand'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(280, 110, 56, 0, TAU); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.arc(280, 110, 50, 0, TAU); c.clip(); palm(270, 160, 0.16, 0.2); c.restore();
  c.strokeStyle = color('thing.scarlet'); c.lineWidth = 16; c.beginPath(); c.moveTo(-330, -140); c.lineTo(-270, -80); c.moveTo(-270, -140); c.lineTo(-330, -80); c.stroke();
  const p = pt(u); pebbleHead(p[0], p[1] - 10, 46);
  c.restore();
}

/* ======================= the third fork: the jungle river and the lagoon (both LEAN forks) ======================= */
/* a rope bridge going away over the water: (x, near) its near end on the bank, far the y of its far end, s its size */
export function ropeBridge(x, near, far, s = 1, { lit = 0 } = {}){
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const n = 9, wNear = 200 * s, wFar = 70 * s, at = (q) => [near + (far - near) * q, wNear + (wFar - wNear) * q];
  if (lit > 0){ c.save(); c.globalAlpha *= lit * 0.7; glow(x, (near + far) / 2, 260 * s + 60, GOLD, 0.6); c.restore(); }
  for (let i = 0; i < n; i++){ const [y, w] = at(i / (n - 1)), h = Math.max(8, 26 * s * (1 - i / n * 0.6)); c.fillStyle = color(i % 2 ? 'earth.bark' : 'earth.clay'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, 6 * s); rr(x - w / 2, y - h / 2, w, h, h / 2.5); c.fill(); c.stroke(); }
  for (const d of [-1, 1]){
    const [y0, w0] = at(0), [y1, w1] = at(1);
    c.strokeStyle = color('earth.bark'); c.lineWidth = Math.max(5, 12 * s); c.beginPath(); c.moveTo(x + d * w0 / 2, y0 - 110 * s); c.quadraticCurveTo(x + d * (w0 + w1) / 4, (y0 + y1) / 2 - 20 * s, x + d * w1 / 2, y1 - 50 * s); c.stroke();
    c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, 6 * s); rr(x + d * w0 / 2 - 12 * s, y0 - 130 * s, 24 * s, 140 * s, 8 * s); c.fill(); c.stroke(); rr(x + d * w1 / 2 - 6 * s, y1 - 60 * s, 12 * s, 66 * s, 4 * s); c.fill(); c.stroke();
  }
  c.restore();
}
/* stepping stones away over the water */
export function steppingStones(x, near, far, s = 1, { lit = 0 } = {}){
  if (lit > 0){ c.save(); c.globalAlpha *= lit * 0.7; glow(x, (near + far) / 2, 260 * s + 60, GOLD, 0.6); c.restore(); }
  for (let i = 0; i < 6; i++){ const q = i / 5, y = near + (far - near) * q, w = (150 - 95 * q) * s, wig = (i % 2 ? 1 : -1) * 40 * s * (1 - q);
    c.fillStyle = alpha('shade.card', 0.7); c.beginPath(); c.ellipse(x + wig, y + 6 * s, w * 0.62, w * 0.2, 0, 0, TAU); c.fill();
    c.fillStyle = color('space.rock'); c.strokeStyle = INK(); c.lineWidth = Math.max(3, 6 * s); c.beginPath(); c.ellipse(x + wig, y - 4 * s, w / 2, w * 0.2, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = alpha('shade.card', 0.35); c.beginPath(); c.ellipse(x + wig - w * 0.12, y - 10 * s, w * 0.16, w * 0.06, 0, 0, TAU); c.fill(); }
}
/* the friendly turtle floating in the lagoon (way 0 of the lagoon): a smile and a big shell to ride */
export function turtle(x, y, s, { bob = 0, lit = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(bob) * 8 * s); c.scale(s, s); c.lineJoin = 'round';
  if (lit > 0) glow(0, -60, 380, GOLD, 0.5 * lit);
  c.fillStyle = alpha('shade.card', 0.6); c.beginPath(); c.ellipse(0, 30, 300, 34, 0, 0, TAU); c.fill();
  c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = 8;
  for (const [fx, fy, r] of [[-200, 10, -0.5], [200, 10, 0.5]]){ c.save(); c.translate(fx, fy); c.rotate(r); c.beginPath(); c.ellipse(0, 0, 70, 30, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  c.beginPath(); c.arc(250, -70, 70, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(270, -90, 10, 0, TAU); c.fill(); c.lineWidth = 6; c.beginPath(); c.arc(262, -60, 26, 0.15 * Math.PI, 0.75 * Math.PI); c.stroke();
  c.fillStyle = alpha('ui.go', 0.4); c.beginPath(); c.ellipse(290, -58, 14, 9, 0, 0, TAU); c.fill();
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-220, 10); c.quadraticCurveTo(-210, -200, 0, -210); c.quadraticCurveTo(210, -200, 220, 10); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('meadow.leaf'); for (const [px, py, r] of [[-110, -60, 50], [0, -110, 56], [110, -60, 50], [0, -30, 44]]){ blobPath(px, py, r, 6, (px + 300) | 0, 0.12); c.fill(); c.lineWidth = 5; c.stroke(); }
  c.restore();
}
/* the little raft with a flag (way 1 of the lagoon) */
export function raft(x, y, s, { bob = 0, lit = 0 } = {}){
  c.save(); c.translate(x, y + Math.sin(bob) * 8 * s); c.rotate(Math.sin(bob * 0.8) * 0.03); c.scale(s, s); c.lineJoin = 'round';
  if (lit > 0) glow(0, -80, 380, GOLD, 0.5 * lit);
  c.fillStyle = alpha('shade.card', 0.6); c.beginPath(); c.ellipse(0, 30, 290, 30, 0, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 10; c.beginPath(); c.moveTo(60, -20); c.lineTo(60, -300); c.stroke();
  c.fillStyle = color('thing.scarlet'); c.lineWidth = 7; c.beginPath(); c.moveTo(66, -296); c.lineTo(200, -250); c.lineTo(66, -200); c.closePath(); c.fill(); c.stroke();
  for (let i = 0; i < 6; i++){ c.fillStyle = color(i % 2 ? 'earth.bark' : 'earth.clay'); c.strokeStyle = INK(); c.lineWidth = 7; rr(-240 + i * 80, -50, 76, 70, 26); c.fill(); c.stroke(); }
  c.strokeStyle = color('earth.sand'); c.lineWidth = 10; for (const bx of [-150, 150]){ c.beginPath(); c.moveTo(bx, -50); c.lineTo(bx, 20); c.stroke(); }
  c.restore();
}
/* FORK: the jungle river. Way 0 the rope bridge (left), way 1 the stepping stones (right). look 1: the evening light (the other door's river) */
export function river(t, { clue = -1, lit = [0, 0], reveal = 1, look = 0 } = {}){
  sky({ evening: look === 1 });
  c.fillStyle = color('meadow.deep'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.moveTo(0, H * 0.46); for (let i = 0; i <= 8; i++){ const x = i / 8 * W; c.quadraticCurveTo(x - W / 16, H * (0.3 + (i % 2) * 0.06), x, H * 0.44); } c.lineTo(W, H * 0.5); c.lineTo(0, H * 0.5); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('meadow.grass'); c.fillRect(0, H * 0.44, W, H * 0.06);
  sea(H * 0.5, H * 0.64, t * 3);
  c.fillStyle = color('meadow.lawn'); c.beginPath(); c.moveTo(0, H * 0.66); c.bezierCurveTo(W * 0.3, H * 0.62, W * 0.7, H * 0.68, W, H * 0.64); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  palm(W * 0.04, H * 0.7, 0.9, 0.18, { dark: true, sway: Math.sin(t * 1.2) }); palm(W * 0.97, H * 0.72, 0.85, -0.2, { sway: Math.sin(t * 1.2 + 1) });
  bush(W * 0.14, H * 0.47, 70, 'meadow.leaf', 41); bush(W * 0.5, H * 0.46, 60, 'meadow.fresh', 42); bush(W * 0.86, H * 0.47, 70, 'meadow.leaf', 43);
  path(W / 2, 520, W * 0.28, H * 0.66, 160, 'earth.path', lit[0]); path(W / 2, 520, W * 0.72, H * 0.66, 160, 'earth.path', lit[1]);
  ropeBridge(wayX(0), H * 0.68, H * 0.45, 1, { lit: lit[0] });
  steppingStones(wayX(1), H * 0.66, H * 0.48, 1, { lit: lit[1] });
  if (clue >= 0 && reveal > 0){
    c.save(); c.globalAlpha *= reveal;
    const d = clue ? 1 : -1, pts = [0, 1, 2, 3].map(k => [W * (0.5 + d * (0.08 + k * 0.035)), H * (0.86 - k * 0.04)]);
    footprints(pts, 0.9); twinkle(wayX(clue) - 110, CLUE_Y + 10, 24, t, 0); twinkle(wayX(clue) + 120, CLUE_Y, 18, t, 1);
    c.restore();
  }
}
/* FORK: the lagoon. Way 0 ride the turtle (left), way 1 the raft (right). look 1: the evening light */
export function lagoon(t, { clue = -1, lit = [0, 0], reveal = 1, look = 0 } = {}){
  sky({ evening: look === 1 });
  c.fillStyle = color('meadow.fresh'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.ellipse(W * 0.5, H * 0.42, W * 0.18, H * 0.08, 0, Math.PI, 0); c.fill(); c.stroke();
  palm(W * 0.46, H * 0.4, 0.4, 0.15); palm(W * 0.55, H * 0.4, 0.34, -0.2, { dark: true });
  sea(H * 0.42, H * 0.8, t);
  for (let k = 0; k < 2; k++){ if (k === clue && reveal > 0){ c.save(); c.globalAlpha *= reveal; glow(wayX(k), H * 0.64, 240, GOLD, 0.35); c.restore(); } }
  turtle(wayX(0), H * 0.7, 0.62, { bob: t * 2, lit: lit[0] });
  raft(wayX(1), H * 0.71, 0.62, { bob: t * 2 + 1.5, lit: lit[1] });
  c.fillStyle = color('beach.sand'); c.beginPath(); c.moveTo(0, H * 0.82); c.bezierCurveTo(W * 0.3, H * 0.77, W * 0.7, H * 0.84, W, H * 0.79); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  rock(W * 0.05, H * 0.86, 180, 100); rock(W * 0.96, H * 0.88, 220, 120);
  if (clue >= 0 && reveal > 0){ c.save(); c.globalAlpha *= reveal; const x = wayX(clue); twinkle(x - 150, CLUE_Y + 30, 22, t, 0); twinkle(x + 160, CLUE_Y + 20, 18, t, 1); twinkle(x, CLUE_Y - 10, 16, t, 2); c.restore(); }
}

/* ======================= the trail between forks (the transition: side-on, the ground scrolling under Pebble) ======================= */
export const TRAIL_Y = H * 0.6;      /* Pebble's path on the strip: behind the children, so the things he hops over show above their heads */
/* the strip: k seconds along, d the way we walk (-1 left, 1 right), speed in logical px a second; theme 'sand' or 'grass' */
export function trail(t, k, { d = 1, speed = 520, theme = 'sand' } = {}){
  const off = (f) => -d * k * speed * f;
  const wrap = (x, span) => ((x % span) + span) % span;
  sky();
  /* far: hills (and the sea on the sand) */
  if (theme === 'sand'){ sea(H * 0.34, H * 0.46, t); c.fillStyle = color('meadow.deep'); for (let i = -1; i < 5; i++){ const x = wrap(off(0.15) + i * 700, 700 * 5) - 700; c.beginPath(); c.ellipse(x, H * 0.35, 300, 60, 0, Math.PI, 0); c.fill(); } }
  else { c.fillStyle = color('meadow.leaf'); c.strokeStyle = INK(); c.lineWidth = 6; for (let i = -1; i < 5; i++){ const x = wrap(off(0.15) + i * 640, 640 * 5) - 640; c.beginPath(); c.ellipse(x, H * 0.46, 420, 190, 0, Math.PI, 0); c.fill(); c.stroke(); } }
  /* the ground */
  c.fillStyle = color(theme === 'sand' ? 'beach.sand' : 'meadow.grass'); c.fillRect(0, H * 0.46, W, H * 0.54);
  /* middle: palms and bushes, behind the path */
  const span = 2600;
  for (let i = 0; i < 6; i++){ const x = wrap(off(0.55) + i * 470, span) - 300;
    if (i % 3 === 0) palm(x, H * 0.53, 0.5 + (i % 2) * 0.12, (i % 2 ? -0.15 : 0.18), { dark: i % 2 === 1, sway: Math.sin(t * 1.2 + i) });
    else if (theme === 'sand' && i % 3 === 1) rock(x, H * 0.53, 140, 80); else bush(x, H * 0.52, 56, i % 2 ? 'meadow.leaf' : 'meadow.deep', 50 + i); }
  /* the path Pebble trots along, with dotted map-trail marks scrolling by */
  c.fillStyle = color(theme === 'sand' ? 'beach.sandDeep' : 'earth.path'); c.fillRect(0, TRAIL_Y - 30, W, 80);
  c.fillStyle = color('earth.bark'); for (let i = 0; i < 40; i++){ const x = wrap(off(1) + i * 90, 3600) - 300; c.beginPath(); c.arc(x, TRAIL_Y + 10, 6, 0, TAU); c.fill(); }
  /* near: tufts, flowers */
  for (let i = 0; i < 14; i++){ const x = wrap(off(1.3) + i * 260, 3640) - 300, y = H * 0.76 + (i % 4) * 50;
    if (i % 3 === 0){ c.fillStyle = color(i % 2 ? 'ui.gold' : 'earth.snow'); c.strokeStyle = INK(); c.lineWidth = 3; for (let q = 0; q < 5; q++){ const a = q / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 8, 0, TAU); c.fill(); c.stroke(); } c.fillStyle = color('thing.orange'); c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); }
    else { c.fillStyle = alpha(theme === 'sand' ? 'beach.sandDeep' : 'meadow.deep', 0.7); c.beginPath(); c.ellipse(x, y, 26, 8, 0, 0, TAU); c.fill(); } }
}
/* the things to hop over on the trail; kind: 'log', 'puddle', 'crab', 'rock' */
export const HOPS = ['log', 'puddle', 'crab', 'rock'];
export function hurdle(kind, x, base, t = 0){
  c.save(); c.translate(x, base); c.lineJoin = 'round';
  c.strokeStyle = INK(); c.lineWidth = 6;
  if (kind === 'log'){ c.fillStyle = color('earth.bark'); rr(-90, -60, 180, 60, 28); c.fill(); c.stroke(); c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(80, -30, 18, 28, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = color('earth.bark'); c.lineWidth = 4; c.beginPath(); c.ellipse(80, -30, 8, 14, 0, 0, TAU); c.stroke(); }
  else if (kind === 'puddle'){ c.fillStyle = color('beach.sea'); c.beginPath(); c.ellipse(0, -6, 120, 26, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 4; c.beginPath(); c.ellipse(-20, -8, 40 + 10 * Math.sin(t * 4), 8, 0, 0, TAU); c.stroke(); }
  else if (kind === 'crab'){ const w = Math.sin(t * 8) * 6; c.fillStyle = color('beach.crab'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 58, -60 + w * d, 20, 0, TAU); c.fill(); c.stroke(); } c.beginPath(); c.ellipse(0, -30, 60, 36, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 18, -46, 6, 0, TAU); c.fill(); } c.lineWidth = 4; c.beginPath(); c.arc(0, -34, 12, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  else rock(0, 0, 160, 80);
  c.restore();
}
/* the move hint over a thing coming up: the move's icon in a white bubble (kind: 'jump', 'duck', 'reach', 'run') */
export function hopHint(x, y, t, kind = 'jump'){ const hop = Math.abs(Math.sin(t * 7)) * 16; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(x, y - hop, MOVE_R, 0, TAU); c.fill(); c.stroke(); moveIcon(kind, x, y - hop + 3, MOVE_R / 60); }

/* ---------- the other things on the trail (the trek's activities) ---------- */
/* a low branch to duck under: a tree just behind the path, its branch reaching across at about Pebble's head height (BRANCH_LOW over the path), leaves and two short vines.
   x: where the branch's tip is over the path (Pebble ducks as it passes over him). part: 'back' (the tree), 'front' (the branch across the path, drawn over Pebble) or both */
export const BRANCH_LOW = 170;
export function branch(x, base, t = 0, seed = 1, part = 'all'){
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const tx = x + 230, y = base - BRANCH_LOW - 26, sway = Math.sin(t * 2 + seed) * 4;
  /* the trunk, standing on the grass behind the path */
  if (part !== 'front'){
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(tx - 40, base - 70); c.lineTo(tx - 30, base - 560); c.lineTo(tx + 34, base - 560); c.lineTo(tx + 44, base - 70); c.closePath(); c.fill(); c.stroke();
  bush(tx, base - 590, 150, seed % 2 ? 'meadow.deep' : 'meadow.leaf', 20 + seed);
  }
  if (part === 'back'){ c.restore(); return; }
  /* the branch, across the path */
  c.strokeStyle = INK(); c.lineWidth = 46; c.beginPath(); c.moveTo(tx, y - 40); c.quadraticCurveTo(x + 90, y + 6, x - 150, y + sway); c.stroke();
  c.strokeStyle = color('earth.bark'); c.lineWidth = 34; c.stroke();
  for (const [dx, dy, r] of [[-150, -10, 46], [-70, -26, 40], [20, -20, 44], [110, -34, 40]]) bush(x + dx, y + dy + sway * 0.5, r, (dx / 10 + seed) % 2 ? 'meadow.fresh' : 'meadow.leaf', seed + dx);
  c.strokeStyle = color('meadow.deep'); c.lineWidth = 8;
  for (const dx of [-110, 50]){ c.beginPath(); c.moveTo(x + dx, y); c.quadraticCurveTo(x + dx + sway * 2, y + 40, x + dx - 4, y + 64); c.stroke(); bush(x + dx - 4, y + 70, 12, 'meadow.fresh', 3); }
  c.restore();
}
/* a palm leaning over the path with coconuts hanging high (Pebble jumps and grabs them); got: this one has been picked (not drawn any more) */
export const NUT_HIGH = 380;
export function coconut(x, y, r = 26){ c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK(); for (const [dx, dy] of [[-7, -6], [7, -6], [0, 6]]){ c.beginPath(); c.arc(x + dx * r / 26, y + dy * r / 26, 3.4 * r / 26, 0, TAU); c.fill(); } }
export function nutPalm(x, base, t = 0, { got = false, seed = 1 } = {}){
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const bx = x + 260, top = { x: x + 30, y: base - NUT_HIGH - 60 }, sway = Math.sin(t * 1.5 + seed) * 6;
  c.strokeStyle = INK(); c.lineWidth = 50; c.beginPath(); c.moveTo(bx, base - 60); c.quadraticCurveTo(bx + 10, top.y + 40, top.x + sway, top.y); c.stroke();
  c.strokeStyle = color('earth.bark'); c.lineWidth = 38; c.stroke();
  for (const a of [-3.0, -2.4, -1.7, -0.9, -0.3, 0.3]){
    c.save(); c.translate(top.x + sway, top.y); c.rotate(a + Math.sin(t * 1.5 + a) * 0.04); c.fillStyle = color(seed % 2 ? 'meadow.fresh' : 'meadow.leaf'); c.strokeStyle = INK(); c.lineWidth = 6;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(110, -60, 220, 30); c.quadraticCurveTo(110, 10, 0, 0); c.fill(); c.stroke(); c.restore();
  }
  const nx = x + sway, ny = base - NUT_HIGH;
  c.strokeStyle = color('meadow.deep'); c.lineWidth = 6; c.beginPath(); c.moveTo(top.x + sway, top.y + 10); c.lineTo(nx, ny - 20); c.stroke();
  coconut(nx - 30, ny - 24, 20); coconut(nx + 30, ny - 22, 20);
  if (!got) coconut(nx, ny, 28);
  c.restore();
}
/* the friendly wave that chases the team up the beach: a big rolling hump of sea with a foam crest, its front edge at x, rolling the way d */
export function bigWave(x, base, t = 0, d = 1, h = 300){
  c.save(); c.translate(x, base); c.scale(d, 1); c.lineJoin = 'round';
  const w = Math.sin(t * 5) * 8;
  c.fillStyle = color('sea.far'); c.strokeStyle = INK(); c.lineWidth = 7;
  const lo = 34;
  c.beginPath(); c.moveTo(-1400, lo); c.lineTo(-1400, -h * 0.75); c.quadraticCurveTo(-500, -h * 0.9 - w, -140, -h - w); c.quadraticCurveTo(40, -h * 1.05 - w, 50, -h * 0.72); c.quadraticCurveTo(20, -h * 0.5, -40, -h * 0.58 + w * 0.5);
  c.quadraticCurveTo(10, -h * 0.25, 60, 40); c.lineTo(60, lo); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('beach.sea'); c.beginPath(); c.moveTo(-1400, lo); c.lineTo(-1400, -h * 0.45); c.quadraticCurveTo(-600, -h * 0.55, -100, -h * 0.35); c.quadraticCurveTo(-20, -h * 0.2, 20, 40); c.lineTo(20, lo); c.closePath(); c.fill();
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 5;
  for (let i = 0; i < 9; i++){ const fx = -40 - i * 120, fy = -h * (0.98 - i * 0.025) - w + Math.sin(t * 6 + i) * 6; c.beginPath(); c.arc(fx, fy, 30 - i * 1.5, 0, TAU); c.fill(); c.stroke(); }
  for (let i = 0; i < 4; i++){ c.beginPath(); c.arc(40 + Math.sin(t * 7 + i) * 10, 10 - i * 30, 18, 0, TAU); c.fill(); c.stroke(); }
  /* the foam where it runs up the sand */
  for (let i = 0; i < 16; i++){ c.beginPath(); c.arc(40 - i * 90, lo + Math.sin(t * 6 + i * 1.3) * 6, 26, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}

/* ======================= the fourth silly ending: the seagulls' pillow fight ======================= */
export const BURST_AT = 1.5;
export function feather(x, y, s, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(26, -10, 4, 34); c.quadraticCurveTo(-24, -6, 0, -40); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = 3; c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(4, 0, 2, 44); c.stroke();
  c.restore();
}
export function seagull(x, y, s, { flip = false, swing = 0, pillow = true } = {}){
  c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = 6;
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -70, 60, 70, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(10, -170, 46, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('toy.yellow'); c.beginPath(); c.moveTo(48, -176); c.lineTo(96, -164); c.lineTo(48, -150); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(26, -182, 6, 0, TAU); c.fill();
  c.fillStyle = color('toy.yellow'); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 20, 0); c.lineTo(d * 20 - 16, 10); c.lineTo(d * 20 + 16, 10); c.closePath(); c.fill(); c.stroke(); }
  c.save(); c.translate(30, -90); c.rotate(-0.6 + Math.sin(swing) * 0.9);
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(40, 0, 50, 20, 0, 0, TAU); c.fill(); c.stroke();
  if (pillow){ c.fillStyle = color('thing.teal'); rr(70, -60, 120, 90, 30); c.fill(); c.stroke(); c.strokeStyle = alpha('shade.card', 0.7); c.lineWidth = 5; c.beginPath(); c.moveTo(90, -30); c.lineTo(170, -30); c.stroke(); }
  c.restore();
  c.restore();
}
/* ENDING: up on the cliff top the seagulls are having a pillow fight; at BURST_AT the pillows burst and feathers float down on everyone */
export function pillowFight(t, k){
  sky();
  c.fillStyle = color('beach.sea'); c.fillRect(0, H * 0.45, W, H * 0.2);
  c.fillStyle = color('meadow.grass'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(0, H * 0.6); c.bezierCurveTo(W * 0.3, H * 0.54, W * 0.7, H * 0.62, W, H * 0.56); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.84, W, H * 0.16);
  const burst = k >= BURST_AT, sw = t * 7;
  /* (up on the cliff, behind and above the children's heads) */
  seagull(W * 0.3, H * 0.55, 0.62, { swing: sw + 0.7, pillow: !burst }); seagull(W * 0.7, H * 0.55, 0.62, { flip: true, swing: sw + 2.1, pillow: !burst });
  seagull(W * 0.1, H * 0.62, 0.85, { swing: sw, pillow: !burst }); seagull(W * 0.9, H * 0.62, 0.85, { flip: true, swing: sw + 1.4, pillow: !burst });
  if (burst){ const u = k - BURST_AT, r = rnd(12);
    for (let i = 0; i < 46; i++){ const x0 = r() * W, sp = 90 + r() * 120, y = -60 + (r() * 0.5) * H + u * sp - (u < 0.4 ? (0.4 - u) * 300 * r() : 0), x = x0 + Math.sin(u * 2 + i) * 50; if (y > H * 0.95) continue; feather(x, y, 0.8 + r() * 0.6, Math.sin(u * 3 + i) * 0.8); } }
}
