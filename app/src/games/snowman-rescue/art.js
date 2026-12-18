/* Snowman Rescue's art (LABS; the brief: docs/snowman-rescue/README.md). Everything is drawn at 1080 p sizes times u = H / 1080.
   The village square (sky, hills, houses, pines, the snow and the loop's path) is baked once with sprite(); the board pieces, the snowman, the sun, the die,
   the cloud and the sledge are drawn live. Colours by palette name only: snow earth.snow with shade.light shadows, the sky group, ui.gold for what to aim at,
   the object colours for the snowman's things (thing.orange carrot, thing.scarlet scarf, thing.teal hat band). Player colours only for the players' pips on the sledge.
   The pieces on the board are drawn BIG and bold (the owner, on the mock-ups: "the snowman pieces need to be more obvious and visible"): each stands up off its
   space like a real game piece, with a thick ink edge, and the part the snowman needs next glows gold and bobs. */
import { color, alpha, sprite, drawTheme, themeOn, aiOn, drawPic, slot } from '../../../kit/index.js';

const TAU = Math.PI * 2;
export const INK = () => color('shade.ink');
const SNOW = 'earth.snow', SHADOW = 'shade.light', GOLD = 'ui.gold';

const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };
function baked(c, key, w, h, paint){
  const k = scaleOf(c);
  return sprite(key + '|' + k, Math.ceil(w * k), Math.ceil(h * k), (g) => { g.scale(k, k); paint(g, w, h); });
}
export const rr = (c, x, y, w, h, q) => { q = Math.min(q, w / 2, h / 2); c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function glow(c, x, y, r, name = GOLD, a = 0.6){ const g = c.createRadialGradient(x, y, 1, x, y, Math.max(2, r)); g.addColorStop(0, alpha(name, a)); g.addColorStop(1, alpha(name, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function blob(c, x, y, r, n = 9, seed = 1, wob = 0.18){
  const s = rnd(seed); c.beginPath();
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (1 - wob / 2 + s() * wob); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9]; });
  for (let i = 0; i < n; i++){ const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }
  const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.closePath();
}
/* a four-point sparkle */
export function sparkle(c, x, y, r, name = SNOW, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = color(name); c.fill(); c.lineWidth = Math.max(1, r * 0.12); c.strokeStyle = INK(); c.stroke(); c.restore();
}
export function flake(c, x, y, r, name = SNOW, w = 0){
  c.save(); c.translate(x, y); c.strokeStyle = color(name); c.lineCap = 'round'; c.lineWidth = w || Math.max(2, r * 0.16);
  for (let k = 0; k < 6; k++){ c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.28, -r * 0.8); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.28, -r * 0.8); c.stroke(); }
  c.restore();
}

/* ================= the board's geometry ================= */
/* the loop's ellipse for a W x H picture */
/* The ring keeps its right end where it was; its left end stops short of the move card (left side, middle: 0159), so the card never
   covers a space or its piece. The ring is a little narrower and sits a little right of centre (the owner, 2026-12-14). */
export function boardOf(W, H){
  const u = H / 1080, rx0 = Math.min(W * 0.4, 770 * u), right = W / 2 + rx0, card = slot(W, H, 'card');
  const left = Math.max(W / 2 - rx0, card.x + card.w + (TILE_R * 1.05 + 16) * u);
  return { cx: (left + right) / 2, cy: H * 0.565, rx: (right - left) / 2, ry: 318 * u, u };
}
/* where space i of n sits: space 0 at the front; i counts round the loop front, left, back, right. k is the perspective size (0.8 at the back, 1 at the front) */
export function spaceAt(B, i, n){ const a = Math.PI / 2 + i / n * TAU; return { x: B.cx + Math.cos(a) * B.rx, y: B.cy + Math.sin(a) * B.ry, k: 0.8 + 0.2 * (Math.sin(a) + 1) / 2 }; }
export const TILE_R = 84;    /* a front space's radius at 1080 p (the board fills the screen: the owner wants it front and centre) */

/* ================= the village square (baked) ================= */
function pine(g, x, base, h){
  g.fillStyle = color('earth.bark'); g.fillRect(x - h * 0.05, base - h * 0.15, h * 0.1, h * 0.15); g.strokeStyle = INK(); g.lineWidth = Math.max(2, h * 0.03); g.lineJoin = 'round';
  for (let k = 0; k < 3; k++){ const y = base - h * 0.15 - k * h * 0.26, w = h * (0.38 - k * 0.09); g.fillStyle = color(k % 2 ? 'meadow.leaf' : 'meadow.deep'); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - h * 0.42); g.lineTo(x + w, y); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = color(SNOW); g.beginPath(); g.moveTo(x - w * 0.42, y - h * 0.24); g.lineTo(x, y - h * 0.42); g.lineTo(x + w * 0.42, y - h * 0.24); g.quadraticCurveTo(x, y - h * 0.2, x - w * 0.42, y - h * 0.24); g.fill(); }
}
function house(g, x, base, w, h, wall, roof, u){
  g.strokeStyle = INK(); g.lineWidth = 5 * u; g.lineJoin = 'round'; g.fillStyle = color(wall); g.fillRect(x - w / 2, base - h, w, h); g.strokeRect(x - w / 2, base - h, w, h);
  g.fillStyle = color(roof); g.beginPath(); g.moveTo(x - w * 0.62, base - h); g.lineTo(x, base - h - w * 0.5); g.lineTo(x + w * 0.62, base - h); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = color(SNOW); g.beginPath(); g.moveTo(x - w * 0.66, base - h + 4 * u); g.lineTo(x, base - h - w * 0.55); g.lineTo(x + w * 0.66, base - h + 4 * u); g.lineTo(x + w * 0.5, base - h - 10 * u); g.lineTo(x, base - h - w * 0.42); g.lineTo(x - w * 0.5, base - h - 10 * u); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = color('room.glow'); rr(g, x - w * 0.18, base - h * 0.7, w * 0.36, h * 0.32, 6 * u); g.fill(); g.stroke();
}
export const cottagesOn = () => aiOn('snow-cottage-a') && aiOn('snow-cottage-b');
/* the sky, the lilac hills, houses and pines, and the snow (shared by the board, the win and the melt) */
export function village(g, W, H, horizon = 0.25){
  const u = H / 1080, base = H * horizon;
  /* Winter's painted sky, snowy hills and pines, squeezed into the band above the square; the code ones when its pictures aren't here */
  const tH = base / 0.72, k = H / tH;   /* the theme drawn as if the screen were tH tall; its pines kept the old ones' size (about 0.14 H) */
  const painted = themeOn('winter') && drawTheme(g, W, tH, 'winter', { trees: [[0.24, 0.15 * k, 0.02, false], [0.28, 0.11 * k, 0.02, true], [0.72, 0.12 * k, 0.02, true], [0.77, 0.16 * k, 0.02, false]] });
  if (!painted){ const sk = g.createLinearGradient(0, 0, 0, base + 60 * u); sk.addColorStop(0, color('sky.high')); sk.addColorStop(1, color('sky.low')); g.fillStyle = sk; g.fillRect(0, 0, W, H); }
  if (!painted){ g.fillStyle = color(SHADOW); g.beginPath(); g.moveTo(0, base); for (let i = 0; i <= 8; i++) g.quadraticCurveTo(i * W / 8 - W / 16, base - 75 * u, i * W / 8, base); g.lineTo(W, H); g.lineTo(0, H); g.fill(); }
  /* the two painted snowy cottages (the owner, 2026-12-12: "Paint two snowy cottages"), each twice, the orange one where the peach houses were */
  const cottages = cottagesOn();
  for (const [x, w, h, wall, roof] of [[0.05, 130, 120, 'earth.peach', 'earth.brick'], [0.16, 110, 96, 'room.wallLight', 'earth.plumRoof'], [0.84, 120, 104, 'room.wallLight', 'earth.brick'], [0.95, 140, 120, 'earth.peach', 'earth.plumRoof']]){
    if (cottages){ const ch = (h + w * 0.55) * 1.05 * u; drawPic(g, wall === 'earth.peach' ? 'snow-cottage-a' : 'snow-cottage-b', W * x, base + 6 * u - ch / 2, ch, { flip: x > 0.5 }); }
    else house(g, W * x, base, w * u, h * u, wall, roof, u);
  }
  if (!painted) for (const [x, h] of [[0.24, 150], [0.27, 110], [0.73, 130], [0.77, 160]]) pine(g, W * x, base + 8 * u, h * u);
  g.fillStyle = color(SNOW); g.beginPath(); g.moveTo(0, base + 22 * u); g.bezierCurveTo(W * 0.3, base - 20 * u, W * 0.7, base, W, base + 22 * u); g.lineTo(W, H); g.lineTo(0, H); g.fill();
}
export function square(c, W, H){
  const img = baked(c, 'sr-square|' + (themeOn('winter') ? 'w|' : '') + (cottagesOn() ? 'c|' : '') + Math.round(W) + 'x' + Math.round(H), W, H, (g) => {
    village(g, W, H, 0.25);
    const B = boardOf(W, H), u = B.u;
    /* the loop: a packed-snow road with a clear ink edge, so the board reads at a glance from the sofa */
    const road = (w, col) => { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.ellipse(B.cx, B.cy + 12 * u, B.rx, B.ry, 0, 0, TAU); g.stroke(); };
    /* (a blue road, not white on white: the playtest, 2026-12-16 found the board hard to read from the sofa) */
    road(176, alpha(SHADOW, 0.45)); road(150, INK()); road(138, color('sky.mid')); road(96, color('sky.high'));
    g.strokeStyle = alpha('sky.high', 0.6); g.lineWidth = 9 * u; g.setLineDash([4 * u, 28 * u]); g.lineCap = 'round'; g.beginPath(); g.ellipse(B.cx, B.cy + 12 * u, B.rx, B.ry, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    /* the snowman's stage in the middle */
    g.fillStyle = alpha(SHADOW, 0.55); g.beginPath(); g.ellipse(B.cx, B.cy + 128 * u, 250 * u, 66 * u, 0, 0, TAU); g.fill();
    g.strokeStyle = alpha('sky.high', 0.7); g.lineWidth = 6 * u; g.setLineDash([2 * u, 18 * u]); g.beginPath(); g.ellipse(B.cx, B.cy + 128 * u, 250 * u, 66 * u, 0, 0, TAU); g.stroke(); g.setLineDash([]);
  });
  c.drawImage(img, 0, 0, W, H);
}
/* falling snow, drawn live (cheap: dots) */
export function snowfall(c, W, H, t, n = 40, k = 1){
  const r = rnd(5), u = H / 1080; c.fillStyle = alpha(SNOW, 0.9 * k);
  for (let i = 0; i < n; i++){ const sp = 30 + r() * 50, x = (r() * W + Math.sin(t * 0.7 + i) * 30 * u) % W, y = ((r() * H + t * sp * u) % (H + 20 * u)) - 10 * u, s = (3 + r() * 6) * u; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); }
}

/* ================= the sun ================= */
export function sun(c, x, y, r, { face = 'smile', shades = false } = {}){
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.06);
  for (let k = 0; k < 12; k++){ c.save(); c.rotate(k / 12 * TAU); c.beginPath(); c.moveTo(-r * 0.2, -r * 1.05); c.lineTo(0, -r * 1.42); c.lineTo(r * 0.2, -r * 1.05); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = color('sky.sunGlow'); c.beginPath(); c.arc(0, 0, r * 1.06, 0, TAU); c.fill();
  c.fillStyle = color(GOLD); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.55, r * 0.22, r * 0.18, r * 0.11, 0, 0, TAU); c.fill(); }
  c.fillStyle = INK(); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.08); c.lineCap = 'round';
  if (shades){ c.fillStyle = color('fur.charcoal'); for (const d of [-1, 1]){ rr(c, d * r * 0.36 - r * 0.28, -r * 0.3, r * 0.56, r * 0.34, r * 0.12); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-r * 0.08, -r * 0.18); c.lineTo(r * 0.08, -r * 0.18); c.stroke(); c.fillStyle = alpha('shade.card', 0.7); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * r * 0.36 - r * 0.12, -r * 0.2, r * 0.07, r * 0.04, -0.4, 0, TAU); c.fill(); } }
  else if (face === 'sleepy'){ for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.34, -r * 0.14, r * 0.13, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); } }
  else for (const d of [-1, 1]){ c.beginPath(); c.arc(d * r * 0.34, -r * 0.16, r * 0.09, 0, TAU); c.fill(); }
  c.beginPath(); if (face === 'oh'){ c.ellipse(0, r * 0.36, r * 0.12, r * 0.15, 0, 0, TAU); c.fill(); } else { c.arc(0, r * 0.18, r * 0.34, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
  c.restore();
}
export function puddleBlob(c, x, y, rx, ry, seed = 1){
  c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = Math.max(2, ry * 0.18); c.lineJoin = 'round';
  const r = rnd(seed), n = 10, pts = [];
  for (let i = 0; i < n; i++){ const a = i / n * TAU, q = 0.85 + r() * 0.25; pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
  c.beginPath(); for (let i = 0; i < n; i++){ const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }
  c.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = alpha('shade.card', 0.7); c.beginPath(); c.ellipse(x - rx * 0.35, y - ry * 0.25, rx * 0.22, ry * 0.18, 0, 0, TAU); c.fill();
}
function miniHead(c, x, y, r){ c.fillStyle = color(SNOW); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.18); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = color('fur.charcoal'); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.36, y - r * 0.15, r * 0.13, 0, TAU); c.fill(); } c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.7, y + r * 0.12); c.lineTo(x, y + r * 0.26); c.closePath(); c.fill(); }
/* the sun's track along the top: sunrise on the left, `steps` steps, a little puddle with the snowman's face at noon. pos may be fractional (the sun gliding). No numbers. */
export function sunTrack(c, W, H, pos, steps, { cloud = 0, t = 0, warm = 0 } = {}){
  const u = H / 1080, x0 = W * 0.36, x1 = W * 0.9, y = 104 * u, dx = (x1 - x0) / steps;
  c.fillStyle = alpha('shade.card', 0.94); rr(c, x0 - 70 * u, y - 50 * u, x1 - x0 + 160 * u, 100 * u, 50 * u); c.fill();
  for (let i = 0; i < steps; i++){ const x = x0 + i * dx, past = i <= pos + 1e-6; c.fillStyle = color(past ? 'sky.sunGlow' : 'shade.line'); c.strokeStyle = alpha('shade.ink', 0.4); c.lineWidth = 3 * u; c.beginPath(); c.arc(x, y, (past ? 14 : 11) * u, 0, TAU); c.fill(); c.stroke(); }
  puddleBlob(c, x1, y + 6 * u, 44 * u, 18 * u, 2);
  miniHead(c, x1, y - 6 * u + (warm ? Math.sin(t * 9) * 2 * u * warm : 0), 16 * u);
  const sx = x0 + Math.min(pos, steps) * dx;
  sun(c, sx, y, 30 * u, { face: pos >= steps - 2 ? 'oh' : 'smile', shades: pos >= steps - 1e-6 });
  if (cloud > 0){ c.save(); c.globalAlpha *= Math.min(1, cloud); cloudPuff(c, sx + 8 * u, y - 4 * u, 52 * u, { face: 'smile' }); c.restore(); }
  return { x: sx, y };
}

/* ================= the cloud ================= */
const PUFFS = [[-0.75, 0.15, 0.55], [-0.35, -0.25, 0.7], [0.2, -0.35, 0.75], [0.7, 0, 0.6], [0.3, 0.3, 0.55], [-0.3, 0.32, 0.55]];
export function cloudPuff(c, x, y, r, { face = 'smile' } = {}){
  c.save(); c.lineWidth = Math.max(2, r * 0.06); c.strokeStyle = INK(); c.fillStyle = color('shade.card');
  const path = (d) => { c.beginPath(); for (const [dx, dy, k] of PUFFS){ c.moveTo(x + dx * r + (k - d) * r, y + dy * r); c.arc(x + dx * r, y + dy * r, (k - d) * r, 0, TAU); } };
  path(0); c.fill(); c.stroke(); path(0.04); c.fill();
  c.fillStyle = INK(); c.lineCap = 'round';
  if (face === 'puff'){ for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.28, y - r * 0.05, r * 0.1, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.ellipse(x + r * 0.05, y + r * 0.22, r * 0.09, r * 0.11, 0, 0, TAU); c.fill(); c.fillStyle = alpha('ui.go', 0.4); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * r * 0.42, y + r * 0.14, r * 0.14, r * 0.09, 0, 0, TAU); c.fill(); } }
  else if (face === 'smile'){ for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * r * 0.26, y - r * 0.04, r * 0.07, 0, TAU); c.fill(); } c.beginPath(); c.arc(x, y + r * 0.06, r * 0.2, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
  c.restore();
}

/* ================= the snowman ================= */
/* (x, base) where it stands; s its full height. n = how many parts are on, in order: 1 big ball, 2 middle, 3 head, 4 carrot, 5 coal (eyes and smile), 6 scarf, 7 hat.
   ghost: dotted outlines of the parts still to come (the next one glows gold: next). alive: stick arms; dance: 0..1 tilt and arms up. face: 'smile' | 'oops' | 'joy'. */
export const BALLS = [0.21, 0.155, 0.12];
export function snowman(c, x, base, s, n, { ghost = true, alive = false, dance = 0, face = 'smile', next = 0, t = 0 } = {}){
  c.save(); c.translate(x, base); c.rotate(dance * 0.12 * Math.sin(t * 5)); c.lineJoin = 'round'; c.lineCap = 'round';
  const lw = Math.max(2, s * 0.012), ys = []; let y = 0; for (const k of BALLS){ ys.push(y - k * s); y -= k * s * 1.75; }
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const dashed = (on, draw) => { if (!ghost) return; const isNext = on === next; c.strokeStyle = isNext ? color(GOLD) : alpha('shade.mid', 0.8); c.lineWidth = isNext ? lw * (1.4 + pulse * 0.5) : Math.max(2, s * 0.01); c.setLineDash([s * 0.02, s * 0.025]); draw(); c.stroke(); c.setLineDash([]); };
  c.fillStyle = alpha(SHADOW, 0.7); c.beginPath(); c.ellipse(0, 0, BALLS[0] * s * 1.25, BALLS[0] * s * 0.25, 0, 0, TAU); c.fill();
  if (alive && n >= 2){ c.strokeStyle = color('earth.bark'); c.lineWidth = s * 0.022; const my = ys[1];
    for (const d of [-1, 1]){ const wave = dance ? Math.sin(t * 6 + d) * 0.5 + 0.5 : 0, up = 0.2 + wave * 0.8, ex = d * s * 0.34, ey = my - s * (0.08 + up * 0.22);
      c.beginPath(); c.moveTo(d * BALLS[1] * s * 0.6, my); c.lineTo(ex, ey); c.stroke();
      c.beginPath(); c.moveTo(ex - d * s * 0.05, ey + s * 0.02); c.lineTo(ex - d * s * 0.02, ey - s * 0.06); c.moveTo(ex, ey); c.lineTo(ex + d * s * 0.05, ey - s * 0.03); c.stroke(); } }
  for (let i = 0; i < 3; i++){ const r = BALLS[i] * s;
    if (i < n){ c.fillStyle = color(SNOW); c.strokeStyle = INK(); c.lineWidth = lw; c.beginPath(); c.arc(0, ys[i], r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = alpha(SHADOW, 0.55); c.beginPath(); c.arc(0, ys[i], r - lw / 2, Math.PI * 0.05, Math.PI * 0.95); c.arc(-r * 0.1, ys[i] - r * 0.15, r * 0.92, Math.PI * 0.9, Math.PI * 0.1, true); c.fill(); }
    else dashed(i + 1, () => { c.beginPath(); c.arc(0, ys[i], r, 0, TAU); }); }
  const hy = ys[2], hr = BALLS[2] * s;
  if (n >= 3){
    if (n >= 5){ c.fillStyle = color('fur.charcoal');
      if (face === 'joy'){ c.strokeStyle = color('fur.charcoal'); c.lineWidth = hr * 0.11; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * hr * 0.36, hy - hr * 0.2, hr * 0.14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
      else for (const d of [-1, 1]){ c.beginPath(); c.arc(d * hr * 0.36, hy - hr * 0.25, hr * 0.12, 0, TAU); c.fill(); }
      if (face === 'oops'){ c.beginPath(); c.arc(0, hy + hr * 0.5, hr * 0.12, 0, TAU); c.fill(); }
      else for (let k = 0; k < 5; k++){ const a = Math.PI * (0.2 + k * 0.15); c.beginPath(); c.arc(Math.cos(a) * hr * 0.55, hy + Math.sin(a) * hr * (face === 'joy' ? 0.62 : 0.5) - hr * 0.02, hr * 0.07, 0, TAU); c.fill(); }
      c.fillStyle = alpha('ui.go', 0.3); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * hr * 0.62, hy + hr * 0.12, hr * 0.16, hr * 0.1, 0, 0, TAU); c.fill(); } }
    else dashed(5, () => { c.beginPath(); for (const d of [-1, 1]){ c.moveTo(d * hr * 0.36 + hr * 0.12, hy - hr * 0.25); c.arc(d * hr * 0.36, hy - hr * 0.25, hr * 0.12, 0, TAU); } });
    if (n >= 4){ c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = Math.max(2, s * 0.008); c.beginPath(); c.moveTo(0, hy - hr * 0.08); c.lineTo(hr * 0.95, hy + hr * 0.05); c.lineTo(0, hy + hr * 0.2); c.closePath(); c.fill(); c.stroke(); }
    else dashed(4, () => { c.beginPath(); c.moveTo(0, hy - hr * 0.08); c.lineTo(hr * 0.95, hy + hr * 0.05); c.lineTo(0, hy + hr * 0.2); c.closePath(); });
  }
  const ny = ys[1] - BALLS[1] * s * 0.9;
  if (n >= 6) scarf(c, 0, ny, s);
  else if (n >= 2) dashed(6, () => { c.beginPath(); c.ellipse(0, ny, BALLS[1] * s * 0.8, s * 0.03, 0, 0, TAU); });
  const ty = hy - hr * 0.8;
  if (n >= 7) hat(c, 0, ty, s, alive && dance ? -0.25 : -0.08);
  else if (n >= 3) dashed(7, () => { rr(c, -hr * 0.6, ty - hr * 0.9, hr * 1.2, hr * 0.9, 6); c.moveTo(-hr * 0.95, ty); c.lineTo(hr * 0.95, ty); });
  c.restore();
  return { headY: base + hy, midY: base + ys[1], neckY: base + ny, hatY: base + ty, ys: ys.map(v => base + v) };
}
export function scarf(c, x, y, s, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = color('thing.scarlet'); c.strokeStyle = INK(); c.lineWidth = Math.max(2, s * 0.008); c.lineJoin = 'round';
  const w = BALLS[1] * s * 0.95; rr(c, -w, -s * 0.035, w * 2, s * 0.07, s * 0.035); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(w * 0.3, 0); c.lineTo(w * 0.75, s * 0.17); c.lineTo(w * 0.35, s * 0.18); c.lineTo(w * 0.05, s * 0.02); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); for (let k = -2; k <= 2; k++) c.fillRect(k * w * 0.38 - s * 0.006, -s * 0.03, s * 0.012, s * 0.06);
  c.restore();
}
export function hat(c, x, y, s, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); const r = BALLS[2] * s; c.fillStyle = color('fur.charcoal'); c.strokeStyle = INK(); c.lineWidth = Math.max(2, s * 0.008); c.lineJoin = 'round';
  rr(c, -r * 0.62, -r * 1.0, r * 1.24, r * 1.0, r * 0.08); c.fill(); c.stroke();
  rr(c, -r * 1.0, -r * 0.12, r * 2.0, r * 0.2, r * 0.1); c.fill(); c.stroke();
  c.fillStyle = color('thing.teal'); c.fillRect(-r * 0.6, -r * 0.34, r * 1.2, r * 0.18);
  c.restore();
}
/* the melted snowman: a happy puddle, its coal face smiling up, carrot, scarf and hat floating; k 0..1 how far melted (0 = still standing, shrinking) */
export function melted(c, x, base, s, k, t = 0){
  const u = s / 640;
  if (k < 1){ c.save(); c.translate(x, base); c.scale(1 + k * 0.4, 1 - k * 0.9); snowman(c, 0, 0, s, 7, { ghost: false, face: 'oops' }); c.restore(); }
  const a = Math.min(1, k * 1.5);
  c.save(); c.globalAlpha *= a;
  puddleBlob(c, x, base, 430 * u * (0.4 + 0.6 * a), 120 * u * (0.4 + 0.6 * a), 11);
  if (k >= 1){
    c.fillStyle = color('fur.charcoal'); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * 60 * u, base - 20 * u, 14 * u, 10 * u, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 5; i++){ const q = Math.PI * (0.2 + i * 0.15); c.beginPath(); c.ellipse(x + Math.cos(q) * 80 * u, base + Math.sin(q) * 40 * u - 6 * u, 9 * u, 6 * u, 0, 0, TAU); c.fill(); }
    c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 5 * u; c.beginPath(); c.moveTo(x - 10 * u, base - 4 * u); c.lineTo(x + 70 * u, base + 6 * u); c.lineTo(x - 10 * u, base + 16 * u); c.closePath(); c.fill(); c.stroke();
    const bob = Math.sin(t * 2.5) * 6 * u;
    c.save(); c.translate(x - 250 * u, base - 10 * u + bob); c.rotate(-0.25 + Math.sin(t * 2) * 0.05); hat(c, 0, 0, 420 * u); c.restore();
    scarf(c, x + 270 * u, base + 10 * u - bob, 320 * u, 0.15);
    /* blub bubbles rising */
    c.strokeStyle = INK(); c.fillStyle = alpha('shade.card', 0.85); c.lineWidth = 5 * u;
    for (let i = 0; i < 4; i++){ const f = (t * 0.6 + i * 0.27) % 1, bx = x + (i % 2 ? 130 : -120) * u + Math.sin(t * 3 + i) * 8 * u, by = base - 60 * u - f * 200 * u, br = (12 + (i % 3) * 7) * u * (1 - f * 0.4); c.save(); c.globalAlpha *= 1 - f; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  }
  c.restore();
}

/* ================= the pieces on the board ================= */
/* the things a space can hold */
export const PART_OF = { big: 1, middle: 2, head: 3, carrot: 4, coal: 5, scarf: 6, hat: 7 };
/* a piece standing on its space, BIG: r is the space's radius; (x, y) the middle of the space. The balls are drawn at their own sizes with a little
   three-dot stack beside them that shows where they go (the matching dot gold). */
export function piece(c, kind, x, y, r, { bob = 0 } = {}){
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.08);
  const up = y - bob;
  if (kind === 'big' || kind === 'middle' || kind === 'head'){
    const k = { big: 0.74, middle: 0.6, head: 0.48 }[kind], br = r * k, cy = up - br * 0.75;
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y + r * 0.08, br * 1.05, br * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = color(SNOW); c.beginPath(); c.arc(x, cy, br, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = alpha(SHADOW, 0.6); c.beginPath(); c.arc(x, cy, br * 0.92, Math.PI * 0.1, Math.PI * 0.9); c.fill();
    c.fillStyle = alpha('shade.card', 0.9); c.beginPath(); c.ellipse(x - br * 0.38, cy - br * 0.42, br * 0.2, br * 0.12, -0.6, 0, TAU); c.fill();
    /* where it goes: a little stack of three dots, this one gold */
    const sx = x + r * 0.98, want = PART_OF[kind], rs = [0.16, 0.125, 0.095]; let yy = y + r * 0.05;
    for (let i = 0; i < 3; i++){ const q = rs[i] * r; yy -= q; c.fillStyle = i + 1 === want ? color(GOLD) : color('shade.card'); c.lineWidth = Math.max(1.5, r * 0.04); c.beginPath(); c.arc(sx, yy, q, 0, TAU); c.fill(); c.stroke(); yy -= q * 0.85; }
  } else if (kind === 'carrot'){
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y + r * 0.08, r * 0.6, r * 0.16, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, up - r * 0.35); c.rotate(-0.35);
    c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(-r * 0.62, -r * 0.2); c.lineTo(r * 0.72, 0); c.lineTo(-r * 0.62, r * 0.2); c.quadraticCurveTo(-r * 0.75, 0, -r * 0.62, -r * 0.2); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = Math.max(1.5, r * 0.04); for (const q of [-0.2, 0.15]){ c.beginPath(); c.moveTo(q * r, -r * 0.11); c.lineTo(q * r + r * 0.08, -r * 0.03); c.stroke(); }
    c.strokeStyle = color('meadow.fresh'); c.lineWidth = r * 0.13; for (const a of [-0.6, 0, 0.6]){ c.beginPath(); c.moveTo(-r * 0.66, 0); c.lineTo(-r * 0.66 - Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32 - r * 0.05); c.stroke(); }
    c.restore();
  } else if (kind === 'coal'){
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y + r * 0.08, r * 0.6, r * 0.16, 0, 0, TAU); c.fill();
    c.fillStyle = color('fur.charcoal');
    for (const [dx, dy, k, sd] of [[-0.32, -0.5, 0.27, 1], [0.32, -0.5, 0.27, 2], [0, -0.05, 0.22, 3]]){ blob(c, x + dx * r, up + dy * r - r * 0.12, k * r, 7, sd, 0.3); c.fill(); c.stroke(); c.save(); c.fillStyle = alpha('shade.mid', 0.6); c.beginPath(); c.arc(x + dx * r - k * r * 0.3, up + dy * r - r * 0.12 - k * r * 0.3, k * r * 0.25, 0, TAU); c.fill(); c.restore(); }
  } else if (kind === 'scarf'){
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y + r * 0.08, r * 0.7, r * 0.16, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, up - r * 0.4); c.rotate(-0.15); c.fillStyle = color('thing.scarlet');
    rr(c, -r * 0.75, -r * 0.2, r * 1.5, r * 0.36, r * 0.18); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(r * 0.15, 0); c.lineTo(r * 0.45, r * 0.55); c.lineTo(r * 0.12, r * 0.6); c.lineTo(-r * 0.12, r * 0.05); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('shade.card'); for (let k = -2; k <= 2; k++) c.fillRect(k * r * 0.28 - r * 0.03, -r * 0.18, r * 0.06, r * 0.32);
    c.restore();
  } else if (kind === 'hat'){
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, y + r * 0.08, r * 0.7, r * 0.16, 0, 0, TAU); c.fill();
    c.fillStyle = color('fur.charcoal'); rr(c, x - r * 0.42, up - r * 1.05, r * 0.84, r * 0.9, r * 0.07); c.fill(); c.stroke();
    rr(c, x - r * 0.7, up - r * 0.2, r * 1.4, r * 0.2, r * 0.1); c.fill(); c.stroke();
    c.fillStyle = color('thing.teal'); c.fillRect(x - r * 0.4, up - r * 0.42, r * 0.8, r * 0.16);
    c.fillStyle = alpha('shade.mid', 0.6); c.fillRect(x - r * 0.3, up - r * 0.95, r * 0.1, r * 0.45);
  } else if (kind === 'cloud'){
    sun(c, x + r * 0.32, up - r * 0.72, r * 0.3, { face: 'sleepy' });
    cloudPuff(c, x - r * 0.05, up - r * 0.4, r * 0.55, { face: 'smile' });
  } else if (kind === 'puddle'){
    puddleBlob(c, x, y - r * 0.05, r * 0.72, r * 0.3, 7);
    c.fillStyle = color('sea.sunlit'); for (const [dx, dy, k] of [[-0.38, -0.42, 0.11], [0.05, -0.62, 0.14], [0.42, -0.4, 0.1]]){ c.beginPath(); c.arc(x + dx * r, up + dy * r, k * r, 0, TAU); c.fill(); c.stroke(); }
  } else if (kind === 'start'){
    flake(c, x, y - r * 0.05, r * 0.42, 'sky.high', r * 0.08);
  }
  c.restore();
}
/* one space: the ring (its colour says what kind: gold-cream for a part, sky for a puddle, lilac for a cloud), the piece standing on it.
   lit: the part the snowman needs next (a gold ring and glow; its piece bobs); dim: not a way this turn; land: 0..1, the sledge just landed here */
export function space(c, kind, x, y, r, { lit = 0, dim = false, target = false, t = 0 } = {}){
  c.save(); if (dim) c.globalAlpha *= 0.55;
  if (lit) glow(c, x, y - r * 0.3, r * 2.0, GOLD, 0.55 * lit);
  c.fillStyle = alpha(SHADOW, 0.8); c.beginPath(); c.ellipse(x, y + r * 0.42, r * 1.05, r * 0.6, 0, 0, TAU); c.fill();
  /* (stronger colours since the playtest, 2026-12-16: the spaces were cream and pale grey on snow) */
  const ring = kind === 'puddle' ? 'sea.deep' : kind === 'cloud' ? 'shade.mid' : kind === 'start' ? 'sky.high' : 'sky.sun';
  c.fillStyle = color(ring); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.08); c.beginPath(); c.ellipse(x, y, r * 1.05, r * 0.66, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('sky.low'); c.beginPath(); c.ellipse(x, y - r * 0.04, r * 0.82, r * 0.5, 0, 0, TAU); c.fill();
  if (lit || target){ c.strokeStyle = color(GOLD); c.lineWidth = Math.max(3, r * 0.13); c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.8, 0, 0, TAU); c.stroke(); }
  piece(c, kind, x, y, r, { bob: lit ? (0.5 + 0.5 * Math.sin(t * 4)) * r * 0.18 : 0 });
  c.restore();
}

/* ================= the sledge, the die, the way cards ================= */
/* the team's sledge: a pip in each child's colour rides in it, the one whose turn it is at the front (bigger). cols: the player colours (CSS) of the riders, front first */
export function sledge(c, x, y, s, cols, { hop = 0 } = {}){
  c.save(); c.translate(x, y - hop * 60 * s); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = alpha('shade.shadow', 0.25 * (1 - hop * 0.5)); c.beginPath(); c.ellipse(0, 18 + hop * 60, 80, 16, 0, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 14; c.beginPath(); c.moveTo(-70, 10); c.lineTo(60, 10); c.quadraticCurveTo(90, 10, 86, -20); c.stroke();
  c.strokeStyle = color('thing.teal'); c.lineWidth = 7; c.stroke();
  c.fillStyle = color('room.wood'); c.strokeStyle = INK(); c.lineWidth = 5; rr(c, -72, -34, 140, 34, 12); c.fill(); c.stroke();
  for (let j = cols.length - 1; j >= 0; j--){ const px = 42 - j * 36, r = j === 0 ? 28 : 22; c.fillStyle = cols[j]; c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(px, -40 - r, r, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(px + d * r * 0.32, -40 - r * 1.08, r * 0.12, 0, TAU); c.fill(); } c.lineWidth = 3.5; c.beginPath(); c.arc(px, -40 - r * 0.95, r * 0.36, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
  c.restore();
}
/* the snowflake die: a round-cornered ice hexagon; face 1-3 shows that many snowflakes, 'sun' the sun; null shows a spinning blur of both */
export function die(c, x, y, r, face, { spin = 0, glowK = 1 } = {}){
  glow(c, x, y, r * 2, face === 'sun' ? GOLD : 'sky.high', 0.55 * glowK);
  c.save(); c.translate(x, y); c.rotate(spin); c.lineJoin = 'round';
  c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.06); c.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); c.beginPath(); for (let k = 0; k < 6; k++){ const a = k / 6 * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); } c.closePath(); c.fill();
  c.fillStyle = alpha('shade.card', 0.8); c.beginPath(); c.ellipse(-r * 0.4, -r * 0.55, r * 0.22, r * 0.08, -0.5, 0, TAU); c.fill();
  c.restore();
  if (face === 'sun') sun(c, x, y, r * 0.38);
  else if (face){ const pos = { 1: [[0, 0]], 2: [[-0.3, -0.25], [0.3, 0.25]], 3: [[-0.33, -0.3], [0.33, -0.3], [0, 0.32]] }[face] || []; for (const [dx, dy] of pos) flake(c, x + dx * r, y + dy * r, r * (face === 1 ? 0.42 : 0.24), 'sky.high', r * 0.07); }
  else { c.save(); c.globalAlpha *= 0.6; flake(c, x, y, r * 0.4, 'sky.high', r * 0.07); c.restore(); }
}
/* the jump card on the die (the hint: who rolls, and how) */
export function jumpIcon(c, x, y, s){
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = INK(); c.fillStyle = INK(); c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.arc(0, -40, 11, 0, TAU); c.fill(); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 6); c.lineTo(-14, 24); c.moveTo(0, 6); c.lineTo(14, 24); c.moveTo(0, -20); c.lineTo(-20, -40); c.moveTo(0, -20); c.lineTo(20, -40); c.stroke();
  c.lineWidth = 6; c.beginPath(); c.moveTo(-30, 46); c.lineTo(30, 46); c.stroke(); c.restore();
}
function leanIcon(c, x, y, s, dir){
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = INK(); c.fillStyle = INK(); c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.arc(dir * 18, -36, 11, 0, TAU); c.fill(); c.beginPath(); c.moveTo(0, 22); c.lineTo(dir * 14, -20); c.moveTo(0, 22); c.lineTo(-10, 42); c.moveTo(0, 22); c.lineTo(10, 42); c.stroke();
  c.lineWidth = 7; c.beginPath(); c.moveTo(dir * 30, 10); c.lineTo(dir * 52, 10); c.lineTo(dir * 44, 2); c.moveTo(dir * 52, 10); c.lineTo(dir * 44, 18); c.stroke(); c.restore();
}
/* a way card at the side: the piece that way lands on, the lean icon, a gold ring filling while the child leans that way (fill 0..1); lead: it is the needed part */
export function wayCard(c, x, y, u, kind, dir, { fill = 0, lead = false, t = 0, bounce = 0 } = {}){
  const r = 96 * u, by = y - Math.abs(Math.sin(t * 6)) * 18 * u * bounce;
  if (lead || fill > 0) glow(c, x, by, r * 2.1, GOLD, 0.25 + 0.3 * Math.max(fill, lead ? 0.5 : 0));
  c.fillStyle = color('sky.low'); c.strokeStyle = INK(); c.lineWidth = 7 * u; c.beginPath(); c.arc(x, by, r, 0, TAU); c.fill(); c.stroke();
  piece(c, kind, x, by + r * 0.42, r * 0.85, {});
  c.strokeStyle = alpha('shade.light', 0.9); c.lineWidth = 14 * u; c.beginPath(); c.arc(x, by, r + 16 * u, 0, TAU); c.stroke();
  if (fill > 0){ c.strokeStyle = color(GOLD); c.lineWidth = 16 * u; c.lineCap = 'round'; c.beginPath(); c.arc(x, by, r + 16 * u, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, fill)); c.stroke(); }
  const mx = x + dir * r * 0.95, my = by - r * 0.8; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 5 * u; c.beginPath(); c.arc(mx, my, 44 * u, 0, TAU); c.fill(); c.stroke();
  leanIcon(c, mx, my + 2 * u, 0.72 * u, dir);
}
/* the dotted hop path along the loop from space `from`, n hops in direction dir */
export function hopPath(c, B, n, from, hops, dir, k = 1){
  const u = B.u; c.save(); c.globalAlpha *= k; c.strokeStyle = color(GOLD); c.lineWidth = 10 * u; c.lineCap = 'round'; c.setLineDash([2 * u, 22 * u]);
  for (let j = 0; j < hops; j++){ const a = spaceAt(B, ((from + dir * j) % n + n) % n, n), b = spaceAt(B, ((from + dir * (j + 1)) % n + n) % n, n); c.beginPath(); c.moveTo(a.x, a.y - 30 * u); c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 90 * u, b.x, b.y - 30 * u); c.stroke(); }
  c.restore();
}
/* the wave meter round the big cloud: an arc per child in their colour, each filling as they wave (shares 0..1) */
export function waveMeter(c, x, y, r, u, cols, shares){
  const n = cols.length; if (!n) return;
  for (let i = 0; i < n; i++){ const a0 = -Math.PI / 2 + i * TAU / n + 0.08, a1 = a0 + TAU / n - 0.16; c.lineCap = 'round'; c.lineWidth = 22 * u;
    c.strokeStyle = alpha('shade.card', 0.6); c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke();
    if (shares[i] > 0){ c.strokeStyle = cols[i]; c.beginPath(); c.arc(x, y, r, a0, a0 + (a1 - a0) * Math.min(1, shares[i])); c.stroke(); } }
}
/* the basket by the snowman where a part that is not needed yet waits for its turn */
export function basket(c, x, y, u, kinds){
  c.save(); c.lineJoin = 'round';
  kinds.forEach((k, i) => piece(c, k, x - 40 * u + (i % 3) * 40 * u, y - 18 * u - Math.floor(i / 3) * 26 * u, 40 * u));
  c.fillStyle = color('room.wood'); c.strokeStyle = INK(); c.lineWidth = 5 * u; c.beginPath(); c.moveTo(x - 80 * u, y - 30 * u); c.lineTo(x + 80 * u, y - 30 * u); c.lineTo(x + 62 * u, y + 30 * u); c.lineTo(x - 62 * u, y + 30 * u); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = color('room.woodDark'); c.lineWidth = 4 * u; for (const q of [-0.5, 0, 0.5]){ c.beginPath(); c.moveTo(x + q * 140 * u, y - 28 * u); c.lineTo(x + q * 110 * u, y + 28 * u); c.stroke(); } c.beginPath(); c.moveTo(x - 72 * u, y); c.lineTo(x + 72 * u, y); c.stroke();
  c.restore();
}

/* ================= the cover (ui/cover-art.js) ================= */
export function coverArt(c, W, H){
  const u = H / 1080;
  village(c, W, H, 0.6);
  sun(c, W * 0.86, H * 0.32, 80 * u); cloudPuff(c, W * 0.81, H * 0.38, 105 * u, { face: 'smile' });
  glow(c, W * 0.5, H * 0.6, 420 * u, GOLD, 0.35);
  snowman(c, W * 0.5, H * 0.94, 640 * u, 7, { alive: true, dance: 1, face: 'joy', ghost: false, t: 0.3 });
  const r = rnd(7); c.fillStyle = alpha(SNOW, 0.9); for (let i = 0; i < 60; i++){ c.beginPath(); c.arc(r() * W, r() * H, (4 + r() * 8) * u, 0, TAU); c.fill(); }
}
