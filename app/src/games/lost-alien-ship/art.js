/* Lost Alien Ship's art (LABS; the brief: docs/lost-alien-ship/README.md). Everything is drawn at 1080 p sizes times u = H / 1080.
   The still pictures (the inside of the ship, the garden) are baked once with sprite(); the moving parts are drawn live.
   Colours by palette name only: the ship's lilac (shade.*), Zib in thing.orange, the room's one object colour thing.teal, lit things ui.gold.
   Player colours are never used here: the children's own characters and their mitts are drawn by the game file. */
import { color, alpha, sprite, drawTheme, themeOn, aiOn, drawPic } from '../../../kit/index.js';

const TAU = Math.PI * 2;
export const INK = () => color('shade.ink');
export const OBJ = 'thing.teal';       /* wires, plugs, pumps and fuel */
export const ZIB = 'thing.orange';     /* Zib's body */
export const WALL_BASE = 0.66;         /* where the back wall meets the deck, as a share of H */

const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };
function baked(c, key, w, h, paint){
  const k = scaleOf(c);
  return sprite(key + '|' + k, Math.ceil(w * k), Math.ceil(h * k), (g) => { g.scale(k, k); paint(g, w, h); });
}
export const rr = (c, x, y, w, h, q) => { q = Math.min(q, w / 2, h / 2); c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* a four-point sparkle */
export function sparkle(c, x, y, r, name = 'earth.snow', rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = color(name); c.fill(); c.lineWidth = Math.max(1, r * 0.12); c.strokeStyle = INK(); c.stroke(); c.restore();
}

/* ================= the inside of the ship (baked) ================= */
function porthole(g, x, y, r, u){
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
  g.fillStyle = color('space.deep'); g.fillRect(x - r, y - r, r * 2, r * 2);
  const s = rnd(Math.round(x) + 7); g.fillStyle = color('space.star');
  for (let i = 0; i < 14; i++){ g.beginPath(); g.arc(x - r + s() * r * 2, y - r + s() * r * 2, (1.5 + s() * 2) * u, 0, TAU); g.fill(); }
  g.fillStyle = color('space.planet'); g.beginPath(); g.arc(x + r * 0.35, y + r * 0.3, r * 0.35, 0, TAU); g.fill();
  g.restore();
  g.lineWidth = 14 * u; g.strokeStyle = color('toy.steel'); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.lineWidth = 4 * u; g.strokeStyle = INK(); g.beginPath(); g.arc(x, y, r + 7 * u, 0, TAU); g.stroke();
}
/* a soft pool of light: a round glow squashed to rx by ry */
function pool(g, x, y, rx, ry, name, a){
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const l = g.createRadialGradient(0, 0, 0, 0, 0, rx); l.addColorStop(0, alpha(name, a)); l.addColorStop(1, alpha(name, 0));
  g.fillStyle = l; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
}
function paintRoom(g, W, H, kind){
  const u = H / 1080, wb = H * WALL_BASE;
  const sky = g.createLinearGradient(0, 0, 0, wb); sky.addColorStop(0, color('space.glow')); sky.addColorStop(0.28, color('shade.mid')); sky.addColorStop(0.3, color('shade.light')); sky.addColorStop(1, color('space.nebula'));
  g.fillStyle = sky; g.fillRect(0, 0, W, wb);
  g.fillStyle = alpha('touch.grape', 0.22); g.fillRect(0, 0, W, wb);
  pool(g, W / 2, H * 0.42, W * 0.5, H * 0.4, 'sky.sunGlow', 0.6);          /* the ship's warm lamplight in the middle of the wall */
  g.fillStyle = color('night.star'); g.globalAlpha = 0.55;
  for (let x = 60 * u; x < W; x += 120 * u){ g.beginPath(); g.arc(x, H * 0.07 + Math.sin(x / u) * 10 * u, 6 * u, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  /* the hull's ribs */
  g.strokeStyle = alpha('shade.mid', 0.5); g.lineWidth = 22 * u;
  for (const x of [W * 0.08, W * 0.92]){ const s = x < W / 2 ? 1 : -1; g.beginPath(); g.moveTo(x, wb); g.quadraticCurveTo(x + s * 60 * u, H * 0.25, W / 2 - s * 300 * u, H * 0.15); g.stroke(); }
  /* wall panels */
  g.fillStyle = alpha('shade.card', 0.28); g.strokeStyle = alpha('shade.mid', 0.4); g.lineWidth = 4 * u;
  const pw = 280 * u, gap = 40 * u, n = Math.ceil(W / (pw + gap)) + 1, x0 = (W - (n * pw + (n - 1) * gap)) / 2;
  for (let i = 0; i < n; i++){ rr(g, x0 + i * (pw + gap), H * 0.36, pw, H * 0.26, 26 * u); g.fill(); g.stroke(); }
  if (kind !== 'antenna') for (const x of kind === 'wires' ? [W * 0.24, W * 0.935] : [W * 0.25, W * 0.7]) { pool(g, x, H * 0.36, 230 * u, 230 * u, 'space.star', 0.45); porthole(g, x, H * 0.36, 90 * u, u); }   /* (clear of the move card, the vent, the wires' panel and the fuel room's door) */
  /* the deck */
  const f = g.createLinearGradient(0, wb, 0, H); f.addColorStop(0, color('shade.mid')); f.addColorStop(1, color('shade.light'));
  g.fillStyle = f; g.fillRect(0, wb, W, H - wb);
  g.fillStyle = alpha('touch.grape', 0.25); g.fillRect(0, wb, W, H - wb);
  g.save(); g.beginPath(); g.rect(0, wb, W, H - wb); g.clip(); pool(g, W / 2, H * 0.84, W * 0.42, H * 0.17, 'sky.sunGlow', 0.4); g.restore();
  g.strokeStyle = alpha('shade.card', 0.35); g.lineWidth = 3 * u;
  for (let k = 1; k < 5; k++){ const y = wb + (H - wb) * (k / 5) ** 1.4; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = alpha('shade.shadow', 0.25); g.fillRect(0, wb, W, 10 * u);
}
export function room(c, W, H, kind){
  const s = baked(c, 'las|room|' + kind + '|' + Math.round(W) + 'x' + Math.round(H), W, H, (g) => paintRoom(g, W, H, kind));
  if (s) c.drawImage(s, 0, 0, W, H); else paintRoom(c, W, H, kind);
}

/* ================= the back garden at dusk (baked) ================= */
function paintGarden(g, W, H){
  const u = H / 1080;
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, color('night.sky')); sky.addColorStop(0.55, color('dusk.deep')); sky.addColorStop(0.8, color('dusk.rose')); sky.addColorStop(1, color('dusk.rose'));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const r = rnd(11); g.fillStyle = color('night.star');
  for (let i = 0; i < 60; i++){ g.globalAlpha = 0.3 + r() * 0.6; g.beginPath(); g.arc(r() * W, r() * H * 0.5, (1.5 + r() * 2.5) * u, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  g.fillStyle = color('night.moon'); g.beginPath(); g.arc(W * 0.83, H * 0.17, 60 * u, 0, TAU); g.fill();
  g.fillStyle = color('night.farHills'); g.beginPath(); g.moveTo(0, H * 0.7); g.bezierCurveTo(W * 0.3, H * 0.6, W * 0.6, H * 0.72, W, H * 0.62); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = color('earth.sand'); for (let x = 0; x < W; x += 70 * u){ rr(g, x, H * 0.66, 46 * u, 120 * u, 14 * u); g.fill(); } g.fillRect(0, H * 0.7, W, 18 * u);
  g.fillStyle = color('earth.bark'); rr(g, W * 0.08, H * 0.4, 46 * u, 300 * u, 12 * u); g.fill();
  g.fillStyle = color('meadow.deep');
  for (const [dx, dy, q] of [[0, 0, 130], [-90, 50, 100], [90, 40, 110], [0, -80, 100]]){ g.beginPath(); g.arc(W * 0.08 + 23 * u + dx * u, H * 0.38 + dy * u, q * u, 0, TAU); g.fill(); }
  g.fillStyle = color('meadow.leaf'); g.beginPath(); g.moveTo(0, H * 0.78); g.bezierCurveTo(W * 0.4, H * 0.74, W * 0.7, H * 0.8, W, H * 0.76); g.lineTo(W, H); g.lineTo(0, H); g.fill();
}
/* the garden on the Strange Planet theme (the owner, 2026-12-12: "Strange planet. Let's put lost alien ship in strange planet too"): the theme's sky, planet and hills, and its painted
   neighbours watching the launch from the edges, clear of the ship in the middle (GARDEN: [slot, x, foot y, height], shares of W and H) */
export const GARDEN = [['dino-long', 0.17, 0.7, 0.2], ['giant-fern', 0.05, 1.02, 0.4], ['alien-critter-1', 0.27, 0.98, 0.17], ['alien-plant', 0.95, 1.02, 0.46], ['friendly-robot', 0.79, 0.98, 0.2], ['alien-critter-3', 0.68, 1.0, 0.13]];
export function planetGarden(c, W, H, t = 0){
  if (!themeOn('outer') || !drawTheme(c, W, H, 'outer', { t })) return false;
  for (const [id, x, foot, h] of GARDEN) if (aiOn(id)) drawPic(c, id, W * x, H * (foot - h / 2), H * h, { flip: x > 0.5 && id !== 'alien-plant' });
  return true;
}
export function garden(c, W, H){
  if (planetGarden(c, W, H)) return;
  const s = baked(c, 'las|garden|' + Math.round(W) + 'x' + Math.round(H), W, H, (g) => paintGarden(g, W, H));
  if (s) c.drawImage(s, 0, 0, W, H); else paintGarden(c, W, H);
}

/* ================= the room's door and its lamps ================= */
/* (x, base): the middle of the door's foot. lamps lit of `of`; open 0..1 slides the halves apart */
export function shipDoor(c, x, base, u, lamps, of, open = 0, t = 0){
  const w = 300 * u, h = 380 * u;
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('shade.mid'); rr(c, x - w / 2 - 24 * u, base - h - 24 * u, w + 48 * u, h + 24 * u, 70 * u); c.fill();
  c.fillStyle = color('space.deep'); rr(c, x - w / 2, base - h, w, h, 56 * u); c.fill();
  if (open > 0){ /* the light of the next room through the gap */
    const g = c.createRadialGradient(x, base - h * 0.5, 10 * u, x, base - h * 0.5, w); g.addColorStop(0, alpha('ui.gold', 0.7 * open)); g.addColorStop(1, alpha('ui.gold', 0));
    c.fillStyle = g; rr(c, x - w / 2, base - h, w, h, 56 * u); c.fill();
  }
  const half = (w / 2) * (1 - open);
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 5 * u;
  if (half > 2){ rr(c, x - w / 2, base - h, half, h, 20 * u); c.fill(); c.stroke(); rr(c, x + w / 2 - half, base - h, half, h, 20 * u); c.fill(); c.stroke(); }
  const gap = Math.min(76, 300 / Math.max(1, of - 1)) * u, lr = Math.min(22, gap / u * 0.36) * u;    /* (up to seven lamps fit over the door) */
  for (let i = 0; i < of; i++){
    const lx = x + (i - (of - 1) / 2) * gap, ly = base - h - 70 * u, on = i < lamps;
    if (on){ const g = c.createRadialGradient(lx, ly, 4 * u, lx, ly, 60 * u); g.addColorStop(0, alpha('ui.gold', 0.8)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 60 * u, 0, TAU); c.fill(); }
    c.fillStyle = on ? color('ui.gold') : color('shade.shadow'); c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.fill(); c.lineWidth = 4 * u; c.strokeStyle = INK(); c.stroke();
  }
  c.restore();
  void t;
}

/* ================= Zib ================= */
/* Zib, the lost alien: round and orange, one big eye, two bobbly feelers, floats on a little hover ring. (x, y) the middle of the body; s about 100 at full size.
   arm, arm2: 'down' | 'up' | 'point' | 'wave' (left and right). face: 'smile' | 'grin' | 'happy' (eye shut, smiling) | 'oh'. look -1..1 where the eye looks. */
export function zib(c, x, y, s, { face = 'smile', arm = 'down', arm2 = 'down', look = 0, tilt = 0, glow = true, t = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s / 100, s / 100); c.lineJoin = 'round'; c.lineCap = 'round';
  if (glow){ const g = c.createRadialGradient(0, 70, 4, 0, 70, 90); g.addColorStop(0, alpha('ui.gold', 0.55)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.ellipse(0, 78, 90, 34, 0, 0, TAU); c.fill(); }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(0, 62, 52, 14, 0, 0, TAU); c.fill(); c.stroke();
  for (const d of [-1, 1]){
    const bob = Math.sin(t * 3 + d) * 4;
    c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(d * 22, -48); c.quadraticCurveTo(d * 30, -90, d * 46, -100 + bob); c.stroke();
    c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(d * 48, -102 + bob, 12, 0, TAU); c.fill(); c.lineWidth = 5; c.stroke();
  }
  const ends = { down: [62, 34], up: [70, -60], point: [92, -8], wave: [66 + Math.sin(t * 10) * 10, -70] };
  for (const [d, a] of [[-1, arm], [1, arm2]]){
    const [ex, ey] = ends[a] || ends.down;
    c.strokeStyle = INK(); c.lineWidth = 22; c.beginPath(); c.moveTo(d * 40, 8); c.quadraticCurveTo(d * 60, 0, d * ex, ey); c.stroke();
    c.strokeStyle = color(ZIB); c.lineWidth = 13; c.stroke();
    c.fillStyle = color(ZIB); c.beginPath(); c.arc(d * ex, ey, 11, 0, TAU); c.fill(); c.lineWidth = 5; c.strokeStyle = INK(); c.stroke();
  }
  c.fillStyle = color(ZIB); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.ellipse(0, 4, 54, 60, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(0, 26, 32, 28, 0, 0, TAU); c.fill();
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -16, 26, 28, 0, 0, TAU); c.fill(); c.lineWidth = 5; c.stroke();
  if (face === 'happy'){ c.lineWidth = 7; c.beginPath(); c.arc(look * 8, -10, 14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  else { c.fillStyle = INK(); c.beginPath(); c.arc(look * 9, -14, 13, 0, TAU); c.fill(); c.fillStyle = color('shade.card'); c.beginPath(); c.arc(look * 9 + 5, -19, 4.5, 0, TAU); c.fill(); }
  c.strokeStyle = INK(); c.lineWidth = 5;
  if (face === 'oh'){ c.fillStyle = INK(); c.beginPath(); c.ellipse(0, 22, 8, 10, 0, 0, TAU); c.fill(); }
  else { c.beginPath(); c.arc(0, 14, face === 'smile' ? 12 : 16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 32, 12, 9, 6, 0, 0, TAU); c.fill(); }
  c.restore();
}
/* Zib's pet: a round peach fluff peeping out of a vent (k 0..1: how far out) */
export function petVent(c, x, y, u, k, t = 0){
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('shade.mid'); rr(c, x - 70 * u, y, 140 * u, 70 * u, 16 * u); c.fill(); c.strokeStyle = INK(); c.lineWidth = 5 * u; c.stroke();
  if (k > 0){
    c.beginPath(); c.rect(x - 80 * u, y - 120 * u, 160 * u, 122 * u); c.clip();
    const py = y + 10 * u + (1 - k) * 50 * u;
    c.fillStyle = color('earth.peach'); c.beginPath(); c.arc(x, py, 40 * u, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * 14 * u, py - 12 * u, 6 * u, 0, TAU); c.fill(); }
    c.strokeStyle = INK(); c.lineWidth = 3 * u; for (let k2 = -2; k2 <= 2; k2++){ c.beginPath(); c.moveTo(x + k2 * 12 * u, py - 38 * u); c.lineTo(x + k2 * 14 * u + Math.sin(t * 6 + k2) * 3 * u, py - 50 * u); c.stroke(); }
  }
  c.restore();
}

/* ================= room 1: plugs and wires ================= */
/* a plug socket. state: 'off' | 'lit' (waiting: glows, the ring pulses) | 'done' (plugged). R its radius in pixels */
export function plug(c, x, y, R, state, t = 0, near = 0){
  const u = R / 44;
  if (state !== 'off'){
    const gr = 120 * u * (state === 'lit' ? 1 + 0.08 * Math.sin(t * 5) : 1);
    const g = c.createRadialGradient(x, y, 10 * u, x, y, gr); g.addColorStop(0, alpha('ui.gold', state === 'done' ? 0.7 : 0.5 + 0.2 * near)); g.addColorStop(1, alpha('ui.gold', 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, gr, 0, TAU); c.fill();
  }
  c.fillStyle = color(OBJ); c.strokeStyle = INK(); c.lineWidth = 6 * u; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = state === 'off' ? color('shade.shadow') : color('ui.gold'); c.beginPath(); c.arc(x, y, R * 0.55, 0, TAU); c.fill(); c.lineWidth = 4 * u; c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ rr(c, x + d * 9 * u - 4 * u, y - 12 * u, 8 * u, 24 * u, 3 * u); c.fill(); }
  if (state === 'lit'){ c.lineWidth = 7 * u; c.strokeStyle = color('shade.card'); c.beginPath(); c.arc(x, y, R + (18 + 6 * Math.sin(t * 5)) * u, 0, TAU); c.stroke(); }
}
/* the dotted ghost hand that drifts to a waiting plug (the hint, no words); a 0..1 */
export function ghostHand(c, x, y, u, dir = 1, a = 1){
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= 0.75 * a; c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = color('shade.card'); c.strokeStyle = color('shade.mid'); c.lineWidth = 5 * u; c.setLineDash([12 * u, 9 * u]);
  c.beginPath(); c.ellipse(0, 0, 34 * u, 40 * u, 0, 0, TAU); c.fill(); c.stroke();
  for (let k = 0; k < 4; k++){ rr(c, (-30 + k * 17) * u, -78 * u, 14 * u, 46 * u, 7 * u); c.fill(); c.stroke(); }
  rr(c, -58 * u, -20 * u, 40 * u, 15 * u, 7 * u); c.fill(); c.stroke();
  c.setLineDash([]); c.restore();
}
/* the point u (0..1) along a wire from a to b, which droops in the middle */
export function wirePoint(ax, ay, bx, by, sag, f){
  const mx = (ax + bx) / 2, my = Math.max(ay, by) + sag;
  return [(1 - f) ** 2 * ax + 2 * (1 - f) * f * mx + f * f * bx, (1 - f) ** 2 * ay + 2 * (1 - f) * f * my + f * f * by];
}
/* a wire from plug a to plug b; litA / litB how far it glows from each end (0..1); done: both ends in and it sparks */
export function wire(c, ax, ay, bx, by, u, litA, litB, t = 0){
  const sag = 90 * u, mx = (ax + bx) / 2, my = Math.max(ay, by) + sag;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = INK(); c.lineWidth = 20 * u; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
  c.strokeStyle = color(OBJ, 'shade'); c.lineWidth = 11 * u; c.stroke();
  const seg = (f0, f1) => { c.strokeStyle = color('ui.gold'); c.lineWidth = 12 * u; c.beginPath(); for (let k = 0; k <= 20; k++){ const [x, y] = wirePoint(ax, ay, bx, by, sag, f0 + (f1 - f0) * k / 20); if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); };
  if (litA > 0.001) seg(0, Math.min(1, litA));
  if (litB > 0.001) seg(1 - Math.min(1, litB), 1);
  c.restore();
  if (litA + litB >= 1){ const [x, y] = wirePoint(ax, ay, bx, by, sag, 0.5); for (let k = 0; k < 4; k++) sparkle(c, x + Math.cos(k * 1.6 + t * 3) * 40 * u, y - 16 * u + Math.sin(k * 2 + t * 4) * 26 * u, 14 * u, k % 2 ? 'ui.gold' : 'earth.snow', t * 2 + k); }
}
/* the broken panel the wires mend; fixed 0..1 */
export function panel(c, x, y, u, fixed, t = 0){
  c.save();
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6 * u; rr(c, x - 170 * u, y - 110 * u, 340 * u, 220 * u, 30 * u); c.fill(); c.stroke();
  for (let i = 0; i < 6; i++){ const on = (i + 0.5) / 6 < fixed; c.fillStyle = on ? color('ui.gold') : color('shade.shadow'); c.beginPath(); c.arc(x - 120 * u + i * 48 * u, y - 60 * u, 15 * u, 0, TAU); c.fill(); c.lineWidth = 4 * u; c.stroke(); }
  c.fillStyle = color('space.deep'); rr(c, x - 130 * u, y - 25 * u, 260 * u, 105 * u, 18 * u); c.fill();
  c.strokeStyle = color('ui.gold'); c.lineWidth = 6 * u; c.beginPath();
  for (let k = 0; k <= 40; k++){ const xx = x - 115 * u + k * 5.75 * u, yy = y + 28 * u + Math.sin(k * 0.6 - t * 4) * 26 * u * Math.max(0.05, fixed); if (k) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
  c.stroke(); c.restore();
}

/* ================= room 2: pumps, pipes, the tank ================= */
/* a springy pump; pressed 0..1. (x, base) the middle of its foot */
export function pump(c, x, base, u, pressed = 0, glow = 0){
  const h = (120 - pressed * 55) * u;
  c.save(); c.lineJoin = 'round';
  if (glow > 0){ const g = c.createRadialGradient(x, base - h, 10 * u, x, base - h, 140 * u); g.addColorStop(0, alpha('ui.gold', 0.55 * glow)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, base - h, 140 * u, 0, TAU); c.fill(); }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 5 * u; rr(c, x - 70 * u, base - 26 * u, 140 * u, 30 * u, 12 * u); c.fill(); c.stroke();
  c.lineWidth = 7 * u; c.beginPath(); for (let k = 0; k <= 8; k++){ const yy = base - 26 * u - (h - 30 * u) * k / 8; c.lineTo(x + (k % 2 ? 22 : -22) * u, yy); } c.stroke();
  c.fillStyle = color(OBJ); c.lineWidth = 6 * u; c.beginPath(); c.ellipse(x, base - h, 76 * u, 26 * u, 0, Math.PI, 0); c.lineTo(x + 76 * u, base - h + 8 * u); c.lineTo(x - 76 * u, base - h + 8 * u); c.closePath(); c.fill(); c.stroke();
  if (pressed > 0.5){ c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 6 * u; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * 90 * u, base - h); c.lineTo(x + d * 130 * u, base - h - 18 * u); c.stroke(); c.beginPath(); c.moveTo(x + d * 92 * u, base - h + 22 * u); c.lineTo(x + d * 135 * u, base - h + 22 * u); c.stroke(); } }
  c.restore();
}
export function blob(c, x, y, r){ c.fillStyle = color(OBJ); c.strokeStyle = INK(); c.lineWidth = r * 0.27; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = alpha('shade.card', 0.6); c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, TAU); c.fill(); }
export function bubble(c, x, y, r){ c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = Math.max(1, r * 0.25); c.fillStyle = alpha('shade.card', 0.18); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = alpha('shade.card', 0.8); c.beginPath(); c.arc(x - r * 0.4, y - r * 0.4, r * 0.18, 0, TAU); c.fill(); }
/* the glass fuel tank, centred at (x, y), w x h, filled to `fill` */
export function tank(c, x, y, w, h, u, fill, t = 0){
  c.save(); rr(c, x - w / 2, y - h / 2, w, h, w / 2); c.clip();
  c.fillStyle = alpha('shade.card', 0.45); c.fillRect(x - w / 2, y - h / 2, w, h);
  const top = y + h / 2 - h * fill;
  if (fill > 0.001){
    c.fillStyle = color(OBJ); c.beginPath(); c.moveTo(x - w / 2, top);
    for (let k = 0; k <= 10; k++) c.lineTo(x - w / 2 + w * k / 10, top + Math.sin(k * 1.4 + t * 3) * 8 * u);
    c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.fill();
    for (let k = 0; k < 7; k++){ const by = y + h / 2 - ((k * 53 * u + t * 60 * u) % Math.max(1, h * fill)); if (by > top + 12 * u) bubble(c, x - w * 0.3 + (k * 37 * u) % (w * 0.6), by, (8 + (k % 3) * 4) * u); }
  }
  c.restore();
  c.save(); c.strokeStyle = INK(); c.lineWidth = 7 * u; rr(c, x - w / 2, y - h / 2, w, h, w / 2); c.stroke();
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 10 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w * 0.3, y - h * 0.3); c.lineTo(x - w * 0.3, y + h * 0.1); c.stroke();
  for (let k = 1; k < 3; k++){ c.strokeStyle = INK(); c.lineWidth = 4 * u; c.beginPath(); c.moveTo(x + w / 2 - 30 * u, y + h / 2 - h * k / 3); c.lineTo(x + w / 2 - 6 * u, y + h / 2 - h * k / 3); c.stroke(); }
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6 * u;
  rr(c, x - w / 2 - 20 * u, y - h / 2 - 34 * u, w + 40 * u, 44 * u, 18 * u); c.fill(); c.stroke();
  rr(c, x - w / 2 - 20 * u, y + h / 2 - 10 * u, w + 40 * u, 44 * u, 18 * u); c.fill(); c.stroke();
  c.restore();
}
/* a pipe along points; blobs: where fuel blobs ride along it (0..1 each) */
export function pipe(c, pts, u, blobs = []){
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const path = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
  path(); c.strokeStyle = INK(); c.lineWidth = 36 * u; c.stroke(); path(); c.strokeStyle = color('toy.steel'); c.lineWidth = 24 * u; c.stroke();
  if (blobs.length){
    const seg = []; let L = 0; for (let i = 1; i < pts.length; i++){ const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    for (const f of blobs){ let at = f * L; for (let i = 0; i < seg.length; i++){ if (at <= seg[i]){ const k = seg[i] ? at / seg[i] : 0; blob(c, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, 15 * u); break; } at -= seg[i]; } }
  }
  c.restore();
}

/* ================= room 3: the big screen, home, the dish ================= */
/* the screen: (sx, sy) its middle, sw x sh. home at (hx, hy) inside it, with its ring filled `ring` (0..1); `glow` when the beam is on it */
export function screen(c, sx, sy, sw, sh, u, { hx, hy, ring = 0, on = 0, t = 0, wave = 0 } = {}){
  c.save();
  c.fillStyle = color('shade.mid'); rr(c, sx - sw / 2 - 26 * u, sy - sh / 2 - 26 * u, sw + 52 * u, sh + 52 * u, 60 * u); c.fill(); c.strokeStyle = INK(); c.lineWidth = 6 * u; c.stroke();
  rr(c, sx - sw / 2, sy - sh / 2, sw, sh, 40 * u); c.clip();
  c.fillStyle = color('space.deep'); c.fillRect(sx - sw / 2, sy - sh / 2, sw, sh);
  const r = rnd(21); c.fillStyle = color('space.star');
  for (let i = 0; i < 70; i++){ c.globalAlpha = 0.4 + r() * 0.6 * (0.7 + 0.3 * Math.sin(t * 2 + i)); c.beginPath(); c.arc(sx - sw / 2 + r() * sw, sy - sh / 2 + r() * sh, (1.5 + r() * 2.5) * u, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  c.fillStyle = alpha('space.nebula', 0.18); c.beginPath(); c.ellipse(sx - sw * 0.3, sy - sh * 0.13, 170 * u, 80 * u, 0.3, 0, TAU); c.fill();
  /* the target ring round home: dashed, and filled in gold as far as `ring` */
  if (on > 0){ const g = c.createRadialGradient(hx, hy, 20 * u, hx, hy, 200 * u); g.addColorStop(0, alpha('ui.gold', 0.35 * on)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, 200 * u, 0, TAU); c.fill(); }
  c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = 10 * u; c.setLineDash([22 * u, 16 * u]); c.beginPath(); c.arc(hx, hy, 120 * u, 0, TAU); c.stroke(); c.setLineDash([]);
  if (ring > 0.001){ c.strokeStyle = color('ui.gold'); c.lineWidth = 14 * u; c.lineCap = 'round'; c.beginPath(); c.arc(hx, hy, 120 * u, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, ring)); c.stroke(); }
  /* home: a smiling ringed planet (it waves its ring when `wave`) */
  c.fillStyle = color('space.planet'); c.strokeStyle = INK(); c.lineWidth = 5 * u; c.beginPath(); c.arc(hx, hy, 66 * u, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = color('earth.peach'); c.lineWidth = 12 * u; c.beginPath(); c.ellipse(hx, hy, 110 * u, 26 * u, -0.25 + Math.sin(t * 8) * 0.2 * wave, 0.1, Math.PI - 0.1); c.stroke();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(hx + d * 20 * u, hy - 10 * u, 7 * u, 0, TAU); c.fill(); }
  c.lineWidth = 5 * u; c.strokeStyle = INK(); c.beginPath(); c.arc(hx, hy + 4 * u, 18 * u, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.restore();
}
/* the beam from the dish's tip toward (tx, ty) */
export function beam(c, x0, y0, tx, ty, u, t = 0, on = 0){
  c.save(); c.strokeStyle = alpha('ui.gold', 0.7 + 0.25 * on); c.lineWidth = 12 * u; c.setLineDash([4 * u, 30 * u]); c.lineDashOffset = -t * 120 * u; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
  const a = Math.atan2(ty - y0, tx - x0), px = x0 + (tx - x0) * 0.85, py = y0 + (ty - y0) * 0.85;
  for (let k = 1; k < 4; k++){ c.strokeStyle = alpha('ui.gold', 0.6 / k); c.lineWidth = 5 * u; c.beginPath(); c.arc(px, py, (20 + k * 22) * u, a - Math.PI / 2 - 0.9, a - Math.PI / 2 + 0.9); c.stroke(); }
  c.restore();
}
/* the dish on its console, tilted by `tilt` radians (right is positive); returns the tip */
export function dish(c, x, y, u, tilt){
  c.save(); c.lineJoin = 'round';
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 6 * u; rr(c, x - 100 * u, y - 40 * u, 200 * u, 90 * u, 26 * u); c.fill(); c.stroke();
  rr(c, x - 16 * u, y - 80 * u, 32 * u, 46 * u, 8 * u); c.fill(); c.stroke();
  c.translate(x, y - 70 * u); c.rotate(tilt);
  c.fillStyle = color('shade.card'); c.beginPath(); c.ellipse(0, -30 * u, 130 * u, 52 * u, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
  c.lineWidth = 8 * u; c.beginPath(); c.moveTo(0, 10 * u); c.lineTo(0, -104 * u); c.stroke();
  c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(0, -110 * u, 16 * u, 0, TAU); c.fill(); c.lineWidth = 5 * u; c.stroke();
  c.restore();
  return [x + Math.sin(tilt) * 110 * u, y - 70 * u - Math.cos(tilt) * 110 * u];
}
/* the big curved arrow (the lean hint): dir -1 left, 1 right; a 0..1 */
export function leanArrow(c, x, y, u, dir, a = 1){
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= 0.9 * a; c.translate(x, y); c.scale(dir, 1);
  c.strokeStyle = color('shade.card'); c.lineWidth = 22 * u; c.lineCap = 'round'; c.beginPath(); c.arc(0, 220 * u, 260 * u, -Math.PI * 0.72, -Math.PI * 0.3); c.stroke();
  const ex = 260 * u * Math.cos(-Math.PI * 0.3), ey = 220 * u + 260 * u * Math.sin(-Math.PI * 0.3);
  c.fillStyle = color('shade.card'); c.beginPath(); c.moveTo(ex + 36 * u, ey + 10 * u); c.lineTo(ex - 22 * u, ey - 30 * u); c.lineTo(ex - 6 * u, ey + 42 * u); c.closePath(); c.fill();
  c.restore();
}

/* ================= outside: the ship ================= */
/* the ship: a round friendly saucer with a glass dome; (x, y) the middle of its body, s its scale (1 at 1080 p = 660 px wide).
   flame 0..1 (the engines), zib: draw Zib in the dome; wave: 0 Zib holds on (the countdown), 1 waves one arm, 2 both; lights: the rim lights on */
export function ship(c, x, y, s, { tilt = 0, flame = 0, smoke = 0, zib: zibIn = false, wave = 1, lights = 1, t = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  if (flame > 0){
    for (const [d, k] of [[-1, 1], [0, 1.25], [1, 1]]){
      const fx = d * 130, fy = 80, fl = flame * k * (1 + 0.12 * Math.sin(t * 30 + d));
      c.fillStyle = color('ui.gold'); c.beginPath(); c.moveTo(fx - 34, fy); c.quadraticCurveTo(fx, fy + 260 * fl, fx + 34, fy); c.fill();
      c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(fx - 16, fy); c.quadraticCurveTo(fx, fy + 140 * fl, fx + 16, fy); c.fill();
    }
  }
  c.strokeStyle = INK(); c.lineWidth = 12; c.lineCap = 'round';
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 150, 40); c.lineTo(d * 220, 130); c.stroke(); c.fillStyle = color('toy.steel'); rr(c, d * 220 - 34, 122, 68, 20, 8); c.fill(); c.lineWidth = 6; c.stroke(); c.lineWidth = 12; }
  const dome = () => { c.beginPath(); c.ellipse(0, -40, 150, 140, 0, Math.PI, 0); c.closePath(); };
  dome(); c.fillStyle = alpha('sky.low', 0.85); c.fill();
  if (zibIn){ c.save(); dome(); c.clip(); zib(c, 0, wave > 1 ? -92 : -100, 95, { face: wave ? 'happy' : 'oh', arm: wave > 1 ? 'wave' : 'down', arm2: wave ? 'wave' : 'up', glow: false, t: wave > 1 ? t * 1.4 : t }); c.restore(); }
  dome(); c.strokeStyle = INK(); c.lineWidth = 8; c.stroke();
  c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 12; c.beginPath(); c.arc(-40, -60, 90, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
  c.fillStyle = color('toy.steel'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 330, 90, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('shade.light'); c.beginPath(); c.ellipse(0, 20, 300, 56, 0, 0, Math.PI); c.fill();
  c.fillStyle = color(ZIB); rr(c, -330, -14, 660, 26, 13); c.fill(); c.lineWidth = 5; c.stroke();
  for (let k = -4; k <= 4; k++){
    const on = (k + 4) / 9 < lights, blink = on && Math.sin(t * 6 + k) > -0.6;
    c.fillStyle = blink ? (k % 2 ? color('ui.gold') : color('earth.snow')) : color('shade.shadow');
    c.beginPath(); c.arc(k * 66, 46 - Math.abs(k) * 4, 14, 0, TAU); c.fill(); c.lineWidth = 4; c.stroke();
  }
  c.restore();
  if (smoke > 0){ c.save(); c.globalAlpha *= smoke; c.fillStyle = alpha('shade.light', 0.85); for (const [dx, dy, r] of [[180, -170, 46], [230, -240, 62], [300, -320, 76]]){ c.beginPath(); c.arc(x + dx * s, y + (dy - Math.sin(t + dx) * 10) * s, r * s, 0, TAU); c.fill(); } c.restore(); }
}
/* ================= the blast off ================= */
/* steam and smoke round the engines of a ship sitting at (x, ground): k 0..1, more and bigger puffs as the gauge fills, rising and drifting out both sides */
export function steam(c, x, ground, u, k, t = 0){
  if (k <= 0) return;
  const n = 3 + Math.round(k * 9);
  c.save();
  for (let j = 0; j < n; j++){
    const side = j % 2 ? 1 : -1, ph = (t * (0.55 + 0.25 * k) + j * 0.618) % 1, ex = side * (40 + (j % 3) * 70) * u;
    const px = x + ex + side * ph * (90 + 160 * k) * u, py = ground - 10 * u - ph * (80 + 170 * k) * u, r = (16 + ph * 46) * u * (0.6 + 0.8 * k);
    c.globalAlpha = (1 - ph * ph) * Math.min(1, 0.55 + k);
    c.fillStyle = color('earth.snow'); c.strokeStyle = alpha('shade.mid', 0.8); c.lineWidth = 3 * u;
    c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
}
/* the big puff as the engines fire: clouds rolling out along the ground both ways; k 0..1 through it */
export function groundCloud(c, x, ground, u, k){
  if (k >= 1) return;
  c.save(); c.globalAlpha *= 1 - k * k;
  const spread = (120 + 760 * Math.sqrt(k)) * u;
  for (let j = 0; j < 14; j++){
    const f = (j % 7) / 6, side = j < 7 ? -1 : 1, px = x + side * spread * (0.25 + 0.75 * f), py = ground - (14 + (j % 3) * 22) * u - k * 40 * u * (1 - f), r = (70 - 30 * f) * u * (0.7 + 0.6 * k);
    c.fillStyle = color(j % 3 ? 'earth.snow' : 'shade.light'); c.strokeStyle = alpha('shade.mid', 0.7); c.lineWidth = 3 * u;
    c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
}
/* the trail of flame under a climbing ship: from (x, y) straight down for len px, k the ship's scale (1 full size); it flickers */
export function flameTrail(c, x, y, len, k, u, t = 0){
  c.save(); c.lineJoin = 'round';
  const w = 120 * u * k, wob = (q) => Math.sin(t * 31 + q) * 10 * u * k;
  const g = c.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, color('earth.snow')); g.addColorStop(0.25, color('ui.gold')); g.addColorStop(0.7, color('thing.orange')); g.addColorStop(1, alpha('thing.orange', 0));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.55 + wob(1), y + len * 0.5, x + wob(2), y + len); c.quadraticCurveTo(x + w * 0.55 + wob(3), y + len * 0.5, x + w, y); c.closePath(); c.fill();
  c.fillStyle = alpha('earth.snow', 0.9); c.beginPath(); c.moveTo(x - w * 0.4, y); c.quadraticCurveTo(x + wob(4) * 0.5, y + len * 0.45, x + w * 0.4, y); c.closePath(); c.fill();
  c.restore();
}
/* the countdown over the garden: n big round lamps that light gold one by one; go: all of them flash white-hot together, pulsing (no numbers, no words); a: fade */
export function countLamps(c, x, y, u, lit, n, go = false, t = 0, a = 1){
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; const gap = 150 * u, R = 50 * u, w = (n - 1) * gap + 2 * R + 50 * u;
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6 * u; rr(c, x - w / 2, y - R - 25 * u, w, 2 * R + 50 * u, R + 25 * u); c.fill(); c.stroke();
  for (let i = 0; i < n; i++){
    const lx = x + (i - (n - 1) / 2) * gap, on = go || i < lit, name = go ? 'earth.snow' : 'ui.gold', pop = on && !go ? 1 : go ? 1 + 0.08 * Math.sin(t * 18) : 1;
    if (on){ const g = c.createRadialGradient(lx, y, 6 * u, lx, y, R * 2.2); g.addColorStop(0, alpha('ui.gold', go ? 0.95 : 0.8)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(lx, y, R * (go ? 2.8 : 2.2), 0, TAU); c.fill(); }
    c.fillStyle = on ? color(name) : color('shade.light'); c.beginPath(); c.arc(lx, y, R * pop, 0, TAU); c.fill(); c.lineWidth = 5 * u; c.strokeStyle = INK(); c.stroke();
    if (on){ c.fillStyle = alpha('shade.card', 0.7); c.beginPath(); c.arc(lx - R * 0.35, y - R * 0.35, R * 0.22, 0, TAU); c.fill(); }
  }
  c.restore();
}
/* the power gauge on the ship's side in the finale: a row of lamps, `k` of `n` lit */
export function gauge(c, x, y, u, k, n){
  c.save(); const w = n * 56 * u + 24 * u;
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 5 * u; rr(c, x - w / 2, y - 34 * u, w, 68 * u, 34 * u); c.fill(); c.stroke();
  for (let i = 0; i < n; i++){ const lx = x - w / 2 + 40 * u + i * 56 * u, on = i < k; c.fillStyle = on ? color('ui.gold') : color('shade.light'); c.beginPath(); c.arc(lx, y, 18 * u, 0, TAU); c.fill(); c.lineWidth = 4 * u; c.stroke(); }
  c.restore();
}

/* ================= the cover (0100): the ship come down crooked in the garden, a puff of smoke, Zib waving beside it, a loose plug glowing ================= */
export function coverArt(c, W, H){
  const cx = W / 2, k = Math.min(W / 1920, H / 1080) * (W / H < 1.4 ? 1.55 : 1.05);   /* a square tile shows the middle of the scene, bigger */
  garden(c, W, H);
  ship(c, cx + 40 * k, H * 0.62, 0.95 * k, { tilt: -0.12, smoke: 1, lights: 0.6, t: 0.4 });
  zib(c, cx - 300 * k, H * 0.44, 150 * k, { face: 'grin', arm: 'down', arm2: 'wave', look: -0.6, tilt: -0.15, t: 0.4 });
  c.save(); c.strokeStyle = INK(); c.lineWidth = 18 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx + 230 * k, H * 0.66); c.quadraticCurveTo(cx + 320 * k, H * 0.8, cx + 390 * k, H * 0.76); c.stroke(); c.strokeStyle = color(OBJ); c.lineWidth = 10 * k; c.stroke(); c.restore();
  plug(c, cx + 400 * k, H * 0.755, 44 * k, 'lit', 0.3);
}
