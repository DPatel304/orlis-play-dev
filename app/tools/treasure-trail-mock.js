/* Treasure Trail look stills (mock-up only, nothing here is in the app): see tools/treasure-trail-mock.mjs and docs/treasure-trail/README.md.
   Every colour is a palette name; the players are the real Cubo body (avatar-art.js), big words are the real lettering (results-stage.js).
   Pebble (the otter guide), the island, the forks and the endings are new art, drawn here for the first time. */
import { color, alpha } from '../src/games/assets/palette.js';
import { lettering } from '../src/games/results-stage.js';
import { portrait } from '../src/ui/avatar-art.js';
import { cubo, lookOf, confetti, sparkle, rays, rr, INK, FONT, rnd } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const frame = new URLSearchParams(location.search).get('frame') || 'cover';
const SEATS = ['sky', 'green', 'yellow', 'pink'];
const fav = (s) => color('fav.' + s);
const FLOOR = H * 0.96;
const xs4 = [W * 0.17, W * 0.39, W * 0.61, W * 0.83];
const GOLD = 'ui.gold';

/* ======================= small pieces ======================= */
function blobPath(x, y, r, n = 9, seed = 1, wob = 0.18){
  const s = rnd(seed); c.beginPath();
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = r * (1 - wob / 2 + s() * wob); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9]; });
  for (let i = 0; i < n; i++){ const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); }
  const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.closePath();
}
function glow(x, y, r, col = GOLD, a = 0.6){ const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function kid(seat, x, h, pose, t, face = 'smile', base = FLOOR, flip = false){
  if (!flip){ cubo(c, x, base, h, { colour: SEATS[seat], face, pose, t }); return; }
  c.save(); c.translate(x, 0); c.scale(-1, 1); cubo(c, 0, base, h, { colour: SEATS[seat], face, pose, t }); c.restore();
}
function spot(x, w, col, a = 0.3, base = FLOOR){
  c.lineWidth = 8; c.strokeStyle = alpha(col, 0.9); c.beginPath(); c.ellipse(x, base, w * 0.42, 24, 0, 0, 7); c.stroke();
  const g = c.createRadialGradient(x, base, 10, x, base, w * 0.42); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(x, base, w * 0.42, 24, 0, 0, 7); c.fill();
}
/* the player pills top-left (no clock: this game has none) */
function hud(n, { solo = false } = {}){
  const s = 78, y = 108; for (let i = 0; i < n; i++){ const x = 70 + i * (s + 18); c.fillStyle = color('shade.card'); rr(c, x - s / 2 - 8, y - s / 2 - 8, s + 16, s + 16, 26); c.fill(); portrait(c, x, y, s, lookOf(SEATS[solo ? 1 : i], 'smile')); }
}
/* the trail pips top-right: how far along the hunt is (start, three forks, the end); no words, no numbers */
function trail(at, n = 4){
  const x0 = W - 90 - (n - 1) * 70, y = 108;
  c.fillStyle = alpha('shade.card', 0.92); rr(c, x0 - 60, y - 46, (n - 1) * 70 + 150, 92, 46); c.fill();
  c.strokeStyle = color('shade.light'); c.lineWidth = 8; c.setLineDash([4, 16]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (n - 1) * 70, y); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < n; i++){ const x = x0 + i * 70, last = i === n - 1;
    if (last){ c.strokeStyle = color('thing.scarlet'); c.lineWidth = 9; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x - 16, y - 16 * d); c.lineTo(x + 16, y + 16 * d); c.stroke(); } continue; }
    c.fillStyle = i <= at ? color(GOLD) : color('shade.light'); c.beginPath(); c.arc(x, y, i === at ? 17 : 12, 0, 7); c.fill(); c.strokeStyle = INK(); c.lineWidth = 4; c.stroke(); }
  pebbleHead(x0 + Math.min(at, n - 1) * 70, y - 52, 30);
}

/* ---------- Pebble, the otter with the map ---------- */
function pebbleHead(x, y, s){
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineJoin = 'round';
  c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 62, -52, 22, 0, 7); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, 82, 72, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, 26, 56, 40, 0, 0, 7); c.fill();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 30, -12, 10, 0, 7); c.fill(); }
  c.fillStyle = color('shade.card'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 30 + 3, -16, 3.5, 0, 7); c.fill(); }
  c.fillStyle = INK(); c.beginPath(); c.ellipse(0, 12, 14, 10, 0, 0, 7); c.fill();
  c.restore();
}
/* (x, base) feet; s = height. pose: 'map' (holds the map open), 'point' (points with the map), 'cheer', 'splat' (pudding on), 'crown' */
function pebble(x, base, s, { pose = 'map', look = 0, face = 'smile', flip = false, extra = null } = {}){
  c.save(); c.translate(x, base); if (flip) c.scale(-1, 1); c.scale(s / 300, s / 300); c.lineJoin = 'round'; c.lineCap = 'round';
  /* tail */
  c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 7;
  c.beginPath(); c.moveTo(40, -40); c.quadraticCurveTo(150, -20, 160, -110); c.quadraticCurveTo(130, -40, 30, -70); c.closePath(); c.fill(); c.stroke();
  /* feet */
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 38, -10, 34, 16, 0, 0, 7); c.fill(); c.stroke(); }
  /* body */
  c.beginPath(); c.ellipse(0, -100, 78, 100, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, -88, 50, 72, 0, 0, 7); c.fill();
  /* explorer scarf */
  c.fillStyle = color('thing.teal'); c.beginPath(); c.ellipse(0, -186, 62, 20, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(30, -180); c.lineTo(66, -140); c.lineTo(44, -132); c.lineTo(18, -174); c.closePath(); c.fill(); c.stroke();
  /* head */
  c.save(); c.translate(look * 10, -246); c.lineWidth = 7;
  c.fillStyle = color('fur.brown');
  for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 52, -42, 18, 0, 7); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(0, 0, 70, 60, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, 22, 46, 32, 0, 0, 7); c.fill();
  c.fillStyle = INK();
  if (face === 'happy' || face === 'laugh'){ c.lineWidth = 7; for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + look * 6, -6, 11, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
  else if (face === 'dizzy'){ c.lineWidth = 6; for (const d of [-1, 1]){ c.beginPath(); for (let k = 0; k < 14; k++){ const a = k * 0.9, r = k * 0.9; c.lineTo(d * 26 + Math.cos(a) * r, -10 + Math.sin(a) * r); } c.stroke(); } }
  else { for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + look * 6, -10, 9, 0, 7); c.fill(); } c.fillStyle = color('shade.card'); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 26 + look * 6 + 3, -14, 3, 0, 7); c.fill(); } }
  c.fillStyle = INK(); c.beginPath(); c.ellipse(0, 8, 12, 9, 0, 0, 7); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 5;
  if (face === 'laugh' || face === 'oh'){ c.beginPath(); c.ellipse(0, 32, 12, face === 'oh' ? 12 : 9, 0, 0, Math.PI * (face === 'oh' ? 2 : 1)); c.fillStyle = color('ui.go'); c.fill(); c.stroke(); }
  else { c.beginPath(); c.moveTo(0, 16); c.lineTo(0, 24); c.arc(-9, 24, 9, 0, Math.PI * 0.8); c.moveTo(0, 24); c.arc(9, 24, 9, Math.PI, Math.PI * 0.2, true); c.stroke(); }
  c.strokeStyle = alpha('shade.ink', 0.7); c.lineWidth = 3; for (const d of [-1, 1]) for (const k of [-1, 1]){ c.beginPath(); c.moveTo(d * 30, 18 + k * 5); c.lineTo(d * 66, 14 + k * 12); c.stroke(); }
  c.fillStyle = alpha('ui.go', 0.35); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * 44, 14, 10, 6, 0, 0, 7); c.fill(); }
  if (extra === 'crown') crown(0, -56, 1);
  if (extra === 'duck') duck(0, -60, 0.8, { face: 'smile' });
  if (extra === 'cherry'){ c.fillStyle = color('earth.snow'); blobPath(0, -54, 60, 9, 4, 0.3); c.fill(); c.strokeStyle = INK(); c.lineWidth = 5; c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(6, -110, 22, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(6, -130); c.quadraticCurveTo(10, -160, 30, -166); c.stroke(); }
  c.restore();
  /* arms and the map */
  const arm = (d, ex, ey) => { c.strokeStyle = INK(); c.lineWidth = 30; c.beginPath(); c.moveTo(d * 58, -150); c.quadraticCurveTo(d * 82, -120, ex, ey); c.stroke(); c.strokeStyle = color('fur.brown'); c.lineWidth = 18; c.stroke(); };
  if (pose === 'map'){ arm(-1, -70, -120); arm(1, 70, -120); mapScroll(0, -118, 1, 0); }
  else if (pose === 'point'){ arm(-1, -70, -110); arm(1, 150, -210); mapScroll(-40, -110, 0.55, -0.3); c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(150, -210, 15, 0, 7); c.fill(); c.stroke(); }
  else if (pose === 'cheer' || pose === 'crown'){ arm(-1, -120, -290); arm(1, 120, -290); for (const d of [-1, 1]){ c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(d * 120, -290, 15, 0, 7); c.fill(); c.stroke(); } }
  else if (pose === 'shrug'){ arm(-1, -130, -170); arm(1, 130, -170); for (const d of [-1, 1]){ c.fillStyle = color('fur.brown'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(d * 130, -170, 15, 0, 7); c.fill(); c.stroke(); } }
  c.restore();
}
/* the map: a parchment scroll with a dotted trail and a red X */
function mapScroll(x, y, s, tilt){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 6; rr(c, -95, -62, 190, 124, 10); c.fill(); c.stroke();
  c.fillStyle = color('earth.sand'); for (const d of [-1, 1]){ rr(c, d * 95 - 14, -70, 28, 140, 14); c.fill(); c.stroke(); }
  c.strokeStyle = color('earth.bark'); c.lineWidth = 6; c.setLineDash([3, 12]); c.beginPath(); c.moveTo(-60, 40); c.bezierCurveTo(-30, -30, 20, 40, 44, -24); c.stroke(); c.setLineDash([]);
  c.strokeStyle = color('thing.scarlet'); c.lineWidth = 9; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(34, -34 * 1 + d * 0); c.moveTo(32, -36); c.lineTo(58, -10); c.moveTo(58, -36); c.lineTo(32, -10); c.stroke(); }
  c.restore();
}
function crown(x, y, s){
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-46, 10); c.lineTo(-52, -40); c.lineTo(-24, -14); c.lineTo(0, -52); c.lineTo(24, -14); c.lineTo(52, -40); c.lineTo(46, 10); c.closePath(); c.fill(); c.stroke();
  for (const [dx, col] of [[-28, 'thing.scarlet'], [0, 'thing.teal'], [28, 'thing.scarlet']]){ c.fillStyle = color(col); c.beginPath(); c.arc(dx, -2, 7, 0, 7); c.fill(); c.lineWidth = 3; c.stroke(); }
  c.restore();
}
function duck(x, y, s, { face = 'smile', flip = false } = {}){
  c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); c.lineJoin = 'round'; c.fillStyle = color('toy.yellow'); c.strokeStyle = INK(); c.lineWidth = 5;
  c.beginPath(); c.ellipse(0, 0, 46, 30, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-40, -6); c.lineTo(-62, -24); c.lineTo(-46, 6); c.fill(); c.stroke();
  c.beginPath(); c.arc(30, -32, 24, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('earth.clay'); c.beginPath(); c.ellipse(58, -28, 16, 8, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(36, -38, 4.5, 0, 7); c.fill();
  c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = 4; c.beginPath(); c.arc(-4, -2, 22, 0.2, 2.2); c.stroke();
  c.restore();
}

/* ---------- the island ---------- */
function sky({ evening = false } = {}){
  const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color(evening ? 'dusk.high' : 'sky.high')); g.addColorStop(1, color(evening ? 'sky.sunGlow' : 'sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = alpha('shade.card', 0.85); for (const [x, y, s] of [[W * 0.2, H * 0.12, 1], [W * 0.62, H * 0.08, 0.8], [W * 0.86, H * 0.2, 0.7]]){ for (const [dx, dy, r] of [[0, 0, 50], [50, -18, 60], [104, 0, 46], [52, 14, 52]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } }
}
function sea(y0, y1){
  c.fillStyle = color('beach.sea'); c.fillRect(0, y0, W, y1 - y0);
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 5; c.lineCap = 'round'; const r = rnd(5);
  for (let i = 0; i < 18; i++){ const x = r() * W, y = y0 + 12 + r() * (y1 - y0 - 20); c.beginPath(); c.arc(x, y, 20, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
}
function sand(y0){
  c.fillStyle = color('beach.sand'); c.beginPath(); c.moveTo(0, y0); c.bezierCurveTo(W * 0.3, y0 - 30, W * 0.7, y0 + 30, W, y0 - 10); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = color('beach.sandDeep'); const r = rnd(9); for (let i = 0; i < 40; i++){ c.globalAlpha = 0.5; c.beginPath(); c.ellipse(r() * W, y0 + 40 + r() * (H - y0), 10 + r() * 14, 4, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
}
function palm(x, base, s, lean = 0.1, { dark = false } = {}){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  const tx = lean * 260, ty = -420;
  c.strokeStyle = INK(); c.lineWidth = 50; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 40, -220, tx, ty); c.stroke();
  c.strokeStyle = color('earth.bark'); c.lineWidth = 38; c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 4; for (let k = 1; k < 9; k++){ const u = k / 9, px = 2 * (1 - u) * u * lean * 40 + u * u * tx, py = 2 * (1 - u) * u * -220 + u * u * ty; c.beginPath(); c.moveTo(px - 18, py); c.lineTo(px + 18, py - 6); c.stroke(); }
  const leaf = dark ? 'meadow.deep' : 'meadow.fresh';
  for (const a of [-2.9, -2.3, -1.6, -0.9, -0.25, 0.35]){
    c.save(); c.translate(tx, ty); c.rotate(a); c.fillStyle = color(leaf); c.strokeStyle = INK(); c.lineWidth = 6;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(110, -60, 230, 30); c.quadraticCurveTo(110, 10, 0, 0); c.fill(); c.stroke(); c.restore();
  }
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 5; for (const [dx, dy] of [[-16, 14], [14, 18], [0, 30]]){ c.beginPath(); c.arc(tx + dx, ty + dy, 17, 0, 7); c.fill(); c.stroke(); }
  c.restore();
}
function bush(x, y, r, col = 'meadow.leaf', seed = 2){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 6; blobPath(x, y, r, 10, seed, 0.3); c.fill(); c.stroke(); }
function rock(x, y, w, h, col = 'space.rock'){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w / 2, y - h, x - w * 0.1, y - h); c.quadraticCurveTo(x + w / 2, y - h * 1.05, x + w / 2, y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = alpha('shade.card', 0.35); c.beginPath(); c.ellipse(x - w * 0.15, y - h * 0.7, w * 0.15, h * 0.12, -0.3, 0, 7); c.fill(); }
/* a path from the bottom middle off to a vanishing point, as a soft band */
function path(x0, w0, x1, y1, w1, col = 'earth.path'){
  c.fillStyle = color(col); c.beginPath(); c.moveTo(x0 - w0 / 2, H); c.bezierCurveTo(x0 - w0 / 2, H - 200, x1 - w1 / 2 + (x0 - x1) * 0.2, y1 + 140, x1 - w1 / 2, y1);
  c.lineTo(x1 + w1 / 2, y1); c.bezierCurveTo(x1 + w1 / 2 + (x0 - x1) * 0.2, y1 + 140, x0 + w0 / 2, H - 200, x0 + w0 / 2, H); c.closePath(); c.fill();
}
function footprints(pts, s = 1, col = GOLD){ pts.forEach(([x, y], i) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = alpha(col, 0.95); c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = 2; const d = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(d * 12, 0, 11, 16, 0, 0, 7); c.fill(); c.stroke(); for (let k = 0; k < 3; k++){ c.beginPath(); c.arc(d * 12 - 8 + k * 8, -20, 4, 0, 7); c.fill(); } c.restore(); }); }

/* ---------- the vote: one choice card per way, the player pips of who is choosing it, and the gold ring that fills while the team holds ---------- */
function moveIcon(kind, x, y, s = 1){
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = INK(); c.fillStyle = INK(); c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
  const head = (hx, hy) => { c.beginPath(); c.arc(hx, hy, 11, 0, 7); c.fill(); };
  if (kind === 'lean-left' || kind === 'lean-right'){ const d = kind === 'lean-left' ? -1 : 1; head(d * 18, -36); c.beginPath(); c.moveTo(0, 22); c.lineTo(d * 14, -20); c.moveTo(0, 22); c.lineTo(-10, 42); c.moveTo(0, 22); c.lineTo(10, 42); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(d * 30, 10); c.lineTo(d * 52, 10); c.lineTo(d * 44, 2); c.moveTo(d * 52, 10); c.lineTo(d * 44, 18); c.stroke(); }
  if (kind === 'tall'){ head(0, -30); c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 18); c.lineTo(-12, 44); c.moveTo(0, 18); c.lineTo(12, 44); c.moveTo(0, -12); c.lineTo(-20, -46); c.moveTo(0, -12); c.lineTo(20, -46); c.stroke(); }
  if (kind === 'wide'){ head(0, -30); c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 18); c.lineTo(-12, 44); c.moveTo(0, 18); c.lineTo(12, 44); c.moveTo(-40, -10); c.lineTo(40, -10); c.stroke(); }
  if (kind === 'pose'){ head(0, -30); c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 18); c.lineTo(-22, 44); c.moveTo(0, 18); c.lineTo(22, 44); c.moveTo(0, -12); c.lineTo(-30, -36); c.moveTo(0, -12); c.lineTo(34, -6); c.stroke(); }
  if (kind === 'jump'){ head(0, -40); c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 6); c.lineTo(-14, 24); c.moveTo(0, 6); c.lineTo(14, 24); c.moveTo(0, -20); c.lineTo(-20, -40); c.moveTo(0, -20); c.lineTo(20, -40); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(-30, 46); c.lineTo(30, 46); c.stroke(); }
  c.restore();
}
/* (x, y) the card's middle. pic(x, y, r) draws the picture; votes: seats choosing this way; fill: 0..1 of the gold hold ring; clue: a small sparkle (the hint) */
function choice(x, y, pic, { votes = [], fill = 0, move = null, dim = false, clue = 0, r = 96 } = {}){
  c.save(); if (dim) c.globalAlpha = 0.7;
  if (fill > 0) glow(x, y, r * 2.1, GOLD, 0.35 + fill * 0.25);
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, r - 10, 0, 7); c.clip(); pic(x, y, r - 10); c.restore();
  c.strokeStyle = alpha('shade.light', 0.9); c.lineWidth = 14; c.beginPath(); c.arc(x, y, r + 16, 0, 7); c.stroke();
  if (fill > 0){ c.strokeStyle = color(GOLD); c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill); c.stroke(); }
  /* who is choosing this way: a pip per child, in their colour */
  votes.forEach((s, i) => { const px = x + (i - (votes.length - 1) / 2) * 62, py = y + r + 62; c.fillStyle = color('shade.card'); c.beginPath(); c.arc(px, py, 30, 0, 7); c.fill(); portrait(c, px, py, 50, lookOf(SEATS[s], 'joy')); });
  if (move){ const mx = x + r * 0.95, my = y - r * 0.8; c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(mx, my, 44, 0, 7); c.fill(); c.stroke(); moveIcon(move, mx, my + 2, 0.72); }
  c.restore();
  if (clue) for (let k = 0; k < 3; k++) sparkle(c, x - r * 0.9 + k * r * 0.5 * clue, y - r - 20 - (k % 2) * 30, 14 + clue * 10, k % 2 ? 'earth.snow' : GOLD, k);
}
/* the pictures on the choice cards */
const PIC = {
  jungle: (x, y, r) => { c.fillStyle = color('sky.low'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('earth.path'); c.beginPath(); c.moveTo(x - 20, y + r); c.lineTo(x - 6, y); c.lineTo(x + 6, y); c.lineTo(x + 20, y + r); c.fill(); palm(x - 40, y + r, 0.28, 0.2); palm(x + 40, y + r, 0.28, -0.25, { dark: true }); },
  rocks: (x, y, r) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('beach.sand'); c.fillRect(x - r, y + 20, r * 2, r); rock(x - 30, y + 40, 90, 70); rock(x + 36, y + 46, 70, 50); c.fillStyle = color('earth.clay'); c.beginPath(); c.arc(x + 10, y - 30, 16, 0, 7); c.fill(); },
  vine: (x, y, r) => { c.fillStyle = color('meadow.far'); c.fillRect(x - r, y - r, r * 2, r * 2); c.strokeStyle = color('meadow.deep'); c.lineWidth = 10; c.beginPath(); c.moveTo(x - 10, y - r); c.quadraticCurveTo(x - 30, y, x + 10, y + 30); c.stroke(); c.fillStyle = color('meadow.leaf'); for (let k = 0; k < 4; k++){ c.beginPath(); c.ellipse(x - 20 + k * 6, y - 50 + k * 22, 14, 7, 0.6, 0, 7); c.fill(); } },
  log: (x, y, r) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 4; rr(c, x - r, y - 10, r * 2, 30, 14); c.fill(); c.stroke(); footprints([[x - 40, y], [x - 10, y + 2], [x + 20, y], [x + 50, y + 2]], 0.5); },
  lighthouse: (x, y, r) => { c.fillStyle = color('sky.high'); c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(x - 24, y + r); c.lineTo(x - 14, y - 40); c.lineTo(x + 14, y - 40); c.lineTo(x + 24, y + r); c.fill(); c.stroke(); c.fillStyle = color('thing.scarlet'); c.fillRect(x - 20, y, 40, 16); c.fillStyle = color(GOLD); c.beginPath(); c.arc(x, y - 52, 14, 0, 7); c.fill(); c.stroke(); },
  boat: (x, y, r) => { c.fillStyle = color('beach.sea'); c.fillRect(x - r, y - r, r * 2, r * 2); boat(x, y + 20, 0.32, { sail: true }); },
  doorRound: (x, y, r) => { c.fillStyle = color('space.rock'); c.fillRect(x - r, y - r, r * 2, r * 2); door(x, y + r, 90, 130, 'round', 0.5); },
  doorStar: (x, y, r) => { c.fillStyle = color('space.rock'); c.fillRect(x - r, y - r, r * 2, r * 2); door(x, y + r, 90, 130, 'star', 0.5); }
};

/* doors in the hill: 'round' (a plain round wooden door), 'star' (a door with a gold star knocker: the clue) */
function door(x, base, w, h, kind, s = 1, { open = 0 } = {}){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.moveTo(-w / 2 - 20, 0); c.lineTo(-w / 2 - 20, -h + w / 2); c.arc(0, -h + w / 2, w / 2 + 20, Math.PI, 0); c.lineTo(w / 2 + 20, 0); c.closePath(); c.fill();
  c.fillStyle = color(kind === 'star' ? 'thing.teal' : 'earth.clay'); c.strokeStyle = INK(); c.lineWidth = 7;
  c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h + w / 2); c.arc(0, -h + w / 2, w / 2, Math.PI, 0); c.lineTo(w / 2, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = alpha('shade.ink', 0.35); c.lineWidth = 5; for (const k of [-1, 0, 1]){ c.beginPath(); c.moveTo(k * w * 0.28, -6); c.lineTo(k * w * 0.28, -h + w * 0.42 - (k ? 0 : w * 0.06)); c.stroke(); }
  if (kind === 'star'){ c.save(); c.translate(0, -h * 0.55); c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? w * 0.09 : w * 0.2; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
  else { c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.arc(w * 0.28, -h * 0.42, w * 0.07, 0, 7); c.fill(); c.stroke(); }
  c.restore();
}
function boat(x, y, s, { sail = true, tilt = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.lineJoin = 'round';
  if (sail){ c.strokeStyle = INK(); c.lineWidth = 10; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -300); c.stroke(); c.fillStyle = color('shade.card'); c.lineWidth = 7; c.beginPath(); c.moveTo(10, -290); c.quadraticCurveTo(150, -170, 10, -60); c.closePath(); c.fill(); c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(0, -300); c.lineTo(50, -285); c.lineTo(0, -270); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color('thing.orange'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.moveTo(-230, -40); c.lineTo(230, -40); c.quadraticCurveTo(200, 60, 120, 70); c.lineTo(-120, 70); c.quadraticCurveTo(-200, 60, -230, -40); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('shade.card'); rr(c, -230, -44, 460, 22, 11); c.fill(); c.stroke();
  c.restore();
}

/* ======================= the frames ======================= */

/* the cover: the beach, Pebble with the map, a chest half-buried with a glint, four children ready to go */
function cover(){
  sky(); sea(H * 0.42, H * 0.58); sand(H * 0.58);
  palm(W * 0.08, H * 0.92, 1.25, 0.25); palm(W * 0.93, H * 0.9, 1.1, -0.3, { dark: true });
  /* the chest, half in the sand, glinting */
  glow(W * 0.66, H * 0.64, 220, GOLD, 0.55); rays(c, W * 0.66, H * 0.64, 380, 14, 0.1, 0.14);
  chest(W * 0.66, H * 0.7, 0.8, { open: 0.15, buried: true });
  for (let k = 0; k < 4; k++) sparkle(c, W * 0.6 + k * 70, H * 0.54 - (k % 2) * 40, 20 + (k % 2) * 8, k % 2 ? 'earth.snow' : GOLD, k);
  pebble(W * 0.42, H * 0.76, 320, { pose: 'map', face: 'happy' });
  footprints([[W * 0.44, H * 0.83], [W * 0.5, H * 0.8], [W * 0.56, H * 0.78], [W * 0.61, H * 0.75]], 0.9, 'beach.sandDeep');
  xs4.forEach((x, i) => kid(i, x + (i < 2 ? -110 : 80), 250, ['cheer', 'wave', 'jump', 'flap'][i], [0, 0.3, 0.4, 0.2][i], 'joy'));
  lettering(c, W, H, 1, 'Treasure Trail', H * 0.15, 0.62);
}
function chest(x, y, s, { open = 0, buried = false, spill = false } = {}){
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
  if (open > 0.3){ glow(0, -150, 300, GOLD, 0.8); }
  /* body */
  c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 9; rr(c, -180, -150, 360, 170, 20); c.fill(); c.stroke();
  c.fillStyle = color(GOLD); for (const d of [-1, 1]){ rr(c, d * 120 - 16, -150, 32, 170, 6); c.fill(); c.stroke(); } rr(c, -28, -120, 56, 60, 10); c.fill(); c.stroke();
  /* lid: wide open = standing up behind the box, its gold lining showing; a little open = tipped up */
  if (open > 0.5){ c.save(); c.translate(0, -150);
    c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 9; c.beginPath(); c.moveTo(-185, 0); c.lineTo(-195, -130); c.quadraticCurveTo(0, -200, 195, -130); c.lineTo(185, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color(GOLD); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 120 - 16, 0); c.lineTo(d * 124 - 16, -150); c.lineTo(d * 124 + 16, -152); c.lineTo(d * 120 + 16, 0); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = alpha(GOLD, 0.9); c.beginPath(); c.ellipse(0, 0, 175, 34, 0, Math.PI, 0); c.fill(); c.restore(); }
  else {
  c.save(); c.translate(0, -150); c.rotate(-open * 1.2);
  if (open > 0.3){ c.fillStyle = color(GOLD); c.beginPath(); c.ellipse(0, 0, 170, 40, 0, Math.PI, 0); c.fill(); }
  c.fillStyle = color('thing.cocoa'); c.strokeStyle = INK(); c.lineWidth = 9; c.beginPath(); c.moveTo(-185, 0); c.lineTo(-185, -50); c.quadraticCurveTo(0, -150, 185, -50); c.lineTo(185, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(GOLD); for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 120 - 16, 0); c.lineTo(d * 120 - 16, -80); c.lineTo(d * 120 + 16, -84); c.lineTo(d * 120 + 16, 0); c.closePath(); c.fill(); c.stroke(); }
  c.restore(); }
  if (open > 0.3){ /* the treasure piled in it */
    const r = rnd(3); for (let i = 0; i < 26; i++){ const cx = -150 + r() * 300, cy = -150 - r() * 70; c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.ellipse(cx, cy, 22, 14, 0, 0, 7); c.fill(); c.stroke(); }
    for (const [cx, cy, col] of [[-80, -220, 'thing.scarlet'], [40, -230, 'thing.teal'], [110, -200, 'touch.grape']]){ c.fillStyle = color(col); c.beginPath(); c.moveTo(cx, cy - 26); c.lineTo(cx + 22, cy); c.lineTo(cx, cy + 22); c.lineTo(cx - 22, cy); c.closePath(); c.fill(); c.stroke(); }
  }
  if (buried){ c.fillStyle = color('beach.sand'); c.beginPath(); c.moveTo(-260, 20); c.quadraticCurveTo(-200, -60, -120, -30); c.quadraticCurveTo(0, -10, 120, -40); c.quadraticCurveTo(220, -60, 260, 20); c.closePath(); c.fill(); }
  c.restore();
}

/* THE STORY MAP: the whole tree as a treasure map, start at the bottom, three forks, eight endings along the top; the gold trail is the one way to the chest */
const TREE = {
  start: 'Beach: Pebble finds the map',
  forks: [
    { move: 'lean', label: 'Fork 1: lean', a: 'Palm path', b: 'Rock pools', right: 'a' },
    { move: 'pose', label: 'Fork 2: pose', a: ['Vine swing (arms up)', 'Log bridge (arms out)'], b: ['Lighthouse (arms up)', 'Little boat (arms out)'], right: 'a1' },
    { move: 'jump', label: 'Fork 3: jump at a door' }
  ],
  endings: [
    { id: 'pudding', name: 'Giant jelly pudding', note: 'everyone splatted pink' },
    { id: 'acorns', name: 'Acorn tumble', note: 'acorn hats for all' },
    { id: 'sneeze', name: 'Sleepy giant sneezes', note: 'whooshed out in a cloud' },
    { id: 'treasure', name: 'THE TREASURE', note: 'the one winning ending' },
    { id: 'feathers', name: 'Seagull pillow fight', note: 'covered in feathers' },
    { id: 'seaweed', name: 'Spiral slide', note: 'seaweed spaghetti wigs' },
    { id: 'ducks', name: 'Duck pond', note: 'a duck sits on Pebble' },
    { id: 'bubbles', name: 'Whale fountain', note: 'bubble bath for everyone' }
  ]
};
function endIcon(id, x, y, r){
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  const bg = { treasure: 'sky.sunGlow', pudding: 'earth.peach', acorns: 'meadow.far', sneeze: 'sky.low', feathers: 'sky.high', seaweed: 'beach.sea', ducks: 'meadow.soft', bubbles: 'beach.sea' }[id];
  c.fillStyle = color(bg); c.fillRect(x - r, y - r, r * 2, r * 2);
  if (id === 'treasure'){ rays(c, x, y, r * 1.4, 12, 0, 0.35); chest(x, y + r * 0.5, r / 330, { open: 0.8 }); }
  if (id === 'pudding'){ pudding(x, y + r * 0.6, r / 200); }
  if (id === 'acorns'){ for (const [dx, dy] of [[-30, 20], [20, 30], [0, -16], [36, -10], [-36, -24]]) acorn(x + dx * r / 80, y + dy * r / 80, r / 160); }
  if (id === 'sneeze'){ c.fillStyle = color('shade.card'); for (const [dx, dy, rr2] of [[-30, 0, 34], [10, -10, 40], [40, 14, 30], [0, 26, 30]]){ c.beginPath(); c.arc(x + dx * r / 80, y + dy * r / 80, rr2 * r / 80, 0, 7); c.fill(); } c.strokeStyle = INK(); c.lineWidth = 5; for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x - r * 0.6, y - r * 0.3 + k * r * 0.3); c.lineTo(x - r * 0.95, y - r * 0.35 + k * r * 0.32); c.stroke(); } }
  if (id === 'feathers'){ for (const [dx, dy, a] of [[-30, -10, 0.4], [20, 20, -0.6], [10, -34, 1.2], [-20, 30, 2]]) feather(x + dx * r / 80, y + dy * r / 80, r / 110, a); }
  if (id === 'seaweed'){ c.strokeStyle = color('meadow.deep'); c.lineWidth = r * 0.12; c.lineCap = 'round'; for (let k = 0; k < 5; k++){ c.beginPath(); c.moveTo(x - r * 0.6 + k * r * 0.3, y - r * 0.5); c.bezierCurveTo(x - r * 0.8 + k * r * 0.3, y, x - r * 0.4 + k * r * 0.3, y + r * 0.3, x - r * 0.6 + k * r * 0.3, y + r); c.stroke(); } }
  if (id === 'ducks'){ c.fillStyle = color('beach.sea'); c.fillRect(x - r, y + r * 0.2, r * 2, r); duck(x - r * 0.3, y + r * 0.2, r / 120); duck(x + r * 0.4, y + r * 0.35, r / 160, { flip: true }); }
  if (id === 'bubbles'){ for (const [dx, dy, br] of [[-30, 10, 26], [10, -20, 32], [36, 24, 20], [-6, 40, 16], [30, -46, 14]]){ c.strokeStyle = color('shade.card'); c.lineWidth = 5; c.fillStyle = alpha('shade.card', 0.35); c.beginPath(); c.arc(x + dx * r / 80, y + dy * r / 80, br * r / 80, 0, 7); c.fill(); c.stroke(); } }
  c.restore();
  c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
function pudding(x, base, s){
  c.save(); c.translate(x, base); c.scale(s, s); c.lineJoin = 'round';
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 210, 36, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('touch.bubblegum'); c.beginPath(); c.moveTo(-160, -6); c.quadraticCurveTo(-170, -220, -40, -230); c.lineTo(40, -230); c.quadraticCurveTo(170, -220, 160, -6); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = alpha('shade.card', 0.6); c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-110, -60); c.quadraticCurveTo(-120, -160, -70, -190); c.stroke();
  c.fillStyle = color('earth.snow'); c.strokeStyle = INK(); c.lineWidth = 7; blobPath(0, -236, 80, 9, 7, 0.35); c.fill(); c.stroke();
  c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(0, -300, 30, 0, 7); c.fill(); c.stroke();
  c.restore();
}
function acorn(x, y, s){ c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color('earth.clay'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.ellipse(0, 10, 34, 40, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('earth.bark'); c.beginPath(); c.ellipse(0, -18, 42, 22, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -38); c.lineTo(8, -56); c.stroke(); c.restore(); }
function feather(x, y, s, a){ c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(34, -10, 0, 60); c.quadraticCurveTo(-34, -10, 0, -60); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -50); c.lineTo(0, 74); c.stroke(); c.restore(); }

function storyMap(){
  /* the parchment */
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 8; rr(c, 30, 24, W - 60, H - 48, 30); c.fill(); c.stroke();
  c.strokeStyle = alpha('earth.bark', 0.25); c.lineWidth = 3; for (let k = 0; k < 9; k++){ c.beginPath(); c.moveTo(60 + k * 220, 40); c.lineTo(40 + k * 220 + 40, H - 40); c.stroke(); }
  c.font = `900 44px ${FONT}`; c.fillStyle = INK(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Treasure Trail: the story map', 80, 76);
  c.font = `600 24px ${FONT}`; c.fillStyle = color('shade.inkSoft'); c.fillText('3 forks, 8 endings. Gold = the one way to the treasure. Any silly ending goes straight back to the beach.', 80, 118);
  const yStart = H - 90, yF = [H - 230, H - 395, H - 560], yEnd = 300;
  const xEnd = (i) => 175 + i * ((W - 350) / 7);
  const nodeX = (lvl, k) => { const n = 2 ** (lvl + 1); const span = (W - 350) / 8 * (8 / n); return 175 - (W - 350) / 14 + span / 2 + k * span + ((W - 350) / 7 - (W - 350) / 8) * 0 ; };
  /* positions: level 0 one fork at the middle, level 1 two, level 2 four; endings 8 */
  const fx = [[W / 2], [W * 0.27, W * 0.73], [W * 0.15, W * 0.38, W * 0.62, W * 0.85]];
  const ex = Array.from({ length: 8 }, (_, i) => xEnd(i));
  const win = [0, 0, 1, 1]; /* the gold path: fork1 -> left (0), fork2 -> its second way (1), fork3 -> second door (1): ending index 3 */
  const seg = (x0, y0, x1, y1, gold) => { c.strokeStyle = gold ? color(GOLD) : color('earth.bark'); c.lineWidth = gold ? 16 : 8; c.lineCap = 'round'; c.setLineDash(gold ? [2, 26] : [2, 18]); c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, x1, y1); c.stroke(); c.setLineDash([]); if (gold){ c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = 3; } };
  seg(W / 2, yStart, fx[0][0], yF[0], true);
  for (let k = 0; k < 2; k++) seg(fx[0][0], yF[0], fx[1][k], yF[1], k === 0);
  for (let k = 0; k < 4; k++) seg(fx[1][k >> 1], yF[1], fx[2][k], yF[2], k === 1);
  for (let i = 0; i < 8; i++) seg(fx[2][i >> 1], yF[2], ex[i], yEnd + 70, i === 3);
  /* the start */
  pebble(W / 2 - 150, yStart + 70, 150, { pose: 'map', face: 'happy' });
  c.font = `800 30px ${FONT}`; c.fillStyle = INK(); c.textAlign = 'left'; c.fillText(TREE.start, W / 2 - 40, yStart + 20);
  /* the forks */
  const forkCard = (x, y, move, gold) => { c.fillStyle = gold ? color(GOLD) : color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(x, y, 50, 0, 7); c.fill(); c.stroke(); moveIcon(move, x, y + 4, 0.7); };
  forkCard(fx[0][0], yF[0], 'lean-left', true);
  fx[1].forEach((x, k) => forkCard(x, yF[1], 'pose', k === 0));
  fx[2].forEach((x, k) => forkCard(x, yF[2], 'jump', k === 1));
  c.font = `800 28px ${FONT}`; c.fillStyle = INK(); c.textAlign = 'center';
  const tag = (t, x, y, col = 'shade.ink') => { c.font = `700 24px ${FONT}`; const w = c.measureText(t).width + 26; c.fillStyle = alpha('shade.card', 0.92); rr(c, x - w / 2, y - 19, w, 38, 19); c.fill(); c.fillStyle = color(col); c.fillText(t, x, y + 1); };
  tag('Fork 1: lean to a path', fx[0][0] + 230, yF[0]);
  tag('Palm path (lean left)', W * 0.36, yF[0] - 62); tag('Rock pools (lean right)', W * 0.64, yF[0] - 62);
  tag('Fork 2: strike a pose', fx[1][0] - 190, yF[1]); tag('Fork 2: strike a pose', fx[1][1] + 190, yF[1]);
  tag('Vine swing (arms up)', fx[2][0], yF[2] + 82); tag('Log bridge (arms out)', fx[2][1], yF[2] + 82);
  tag('Lighthouse (arms up)', fx[2][2], yF[2] + 82); tag('Little boat (arms out)', fx[2][3], yF[2] + 82);
  tag('Fork 3: jump at a door', W / 2, yF[2]);
  tag('star door', (fx[2][1] + ex[3]) / 2 + 40, (yF[2] + yEnd + 90) / 2, 'thing.cocoa'); tag('round door', (fx[2][1] + ex[2]) / 2 - 40, (yF[2] + yEnd + 90) / 2);
  /* the endings */
  TREE.endings.forEach((e, i) => { const x = ex[i], y = yEnd, gold = e.id === 'treasure';
    if (gold){ glow(x, y, 190, GOLD, 0.7); rays(c, x, y, 230, 14, 0, 0.25); }
    endIcon(e.id, x, y, gold ? 92 : 74);
    c.font = `800 ${gold ? 27 : 23}px ${FONT}`; c.fillStyle = gold ? color('thing.cocoa') : INK(); c.textAlign = 'center'; c.fillText(e.name, x, y - (gold ? 120 : 100));
    c.font = `600 19px ${FONT}`; c.fillStyle = color('shade.inkSoft'); c.fillText(e.note, x, y + (gold ? 116 : 98)); });
  /* a little compass */
  c.save(); c.translate(W - 140, H - 130); c.strokeStyle = INK(); c.lineWidth = 5; c.fillStyle = color('shade.card'); c.beginPath(); c.arc(0, 0, 60, 0, 7); c.fill(); c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.moveTo(0, -50); c.lineTo(14, 0); c.lineTo(-14, 0); c.fill(); c.fillStyle = INK(); c.beginPath(); c.moveTo(0, 50); c.lineTo(14, 0); c.lineTo(-14, 0); c.fill(); c.restore();
}

/* FORK 1 (two children): the beach splits. Left, the palm path into the trees (a gold glint and footprints: the clue); right, the rock pools.
   Both children lean left: the palm card's ring is filling. */
function forkLean(){
  sky(); sea(H * 0.38, H * 0.52); sand(H * 0.52);
  /* the trees on the left, rocks on the right */
  for (const [x, s, l, d] of [[W * 0.06, 0.95, 0.2, true], [W * 0.2, 0.75, 0.05, false], [W * 0.32, 0.6, -0.15, true]]) palm(x, H * 0.66, s, l, { dark: d });
  bush(W * 0.12, H * 0.66, 90, 'meadow.deep', 3); bush(W * 0.28, H * 0.67, 70, 'meadow.leaf', 5);
  rock(W * 0.7, H * 0.66, 220, 120); rock(W * 0.82, H * 0.68, 300, 170); rock(W * 0.95, H * 0.66, 200, 110);
  c.fillStyle = alpha('beach.sea', 0.9); c.beginPath(); c.ellipse(W * 0.76, H * 0.72, 120, 26, 0, 0, 7); c.fill();
  c.fillStyle = color('beach.crab'); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.ellipse(W * 0.88, H * 0.58, 30, 20, 0, 0, 7); c.fill(); c.stroke();
  /* the two ways */
  path(W / 2, 520, W * 0.3, H * 0.62, 120); path(W / 2, 520, W * 0.72, H * 0.62, 120, 'beach.sandDeep');
  footprints([[W * 0.42, H * 0.82], [W * 0.39, H * 0.77], [W * 0.36, H * 0.72], [W * 0.335, H * 0.68]], 0.9);
  sparkle(c, W * 0.3, H * 0.6, 26, GOLD, 0.3); sparkle(c, W * 0.33, H * 0.56, 16, 'earth.snow', 0);
  pebble(W * 0.5, H * 0.78, 240, { pose: 'point', look: -1, flip: true });
  choice(W * 0.27, H * 0.3, PIC.jungle, { votes: [0, 1], fill: 0.62, move: 'lean-left', clue: 1 });
  choice(W * 0.73, H * 0.3, PIC.rocks, { votes: [], move: 'lean-right', dim: true });
  kid(0, W * 0.3, 380, 'lean', 0.4, 'joy'); kid(1, W * 0.7, 380, 'lean', 0.4, 'joy');
  hud(2); trail(1);
}

/* FORK 2 (four children), on the palm path: a river. Left a vine hanging from a big tree (arms up, tall), right a log bridge (arms out, wide) with
   gold footprints (the clue). Three are wide, one is tall: majority wins, the log's ring is filling. */
function forkPose(){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('meadow.far')); g.addColorStop(0.6, color('meadow.soft')); g.addColorStop(1, color('meadow.lawn')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) bush(i * 240, H * 0.32 + (i % 2) * 30, 150, i % 2 ? 'meadow.leaf' : 'meadow.grass', i + 1);
  /* the river across the middle */
  c.fillStyle = color('beach.sea'); c.beginPath(); c.moveTo(0, H * 0.5); c.bezierCurveTo(W * 0.3, H * 0.46, W * 0.6, H * 0.6, W, H * 0.52); c.lineTo(W, H * 0.66); c.bezierCurveTo(W * 0.6, H * 0.72, W * 0.3, H * 0.6, 0, H * 0.64); c.closePath(); c.fill();
  c.strokeStyle = alpha('shade.card', 0.8); c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 10; i++){ const x = 80 + i * 190, y = H * 0.56 + Math.sin(i) * 20; c.beginPath(); c.arc(x, y, 22, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  /* the big tree and its vine on the left */
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 8; rr(c, W * 0.07, H * 0.1, 90, H * 0.55, 30); c.fill(); c.stroke();
  bush(W * 0.12, H * 0.08, 200, 'meadow.deep', 11);
  c.strokeStyle = color('meadow.deep'); c.lineWidth = 14; c.beginPath(); c.moveTo(W * 0.14, H * 0.12); c.quadraticCurveTo(W * 0.24, H * 0.42, W * 0.29, H * 0.46); c.stroke();
  c.fillStyle = color('meadow.leaf'); for (let k = 0; k < 6; k++){ const u = k / 6; c.beginPath(); c.ellipse(W * (0.15 + u * 0.13), H * (0.15 + u * 0.3), 20, 9, 0.7, 0, 7); c.fill(); }
  /* the log bridge on the right, with gold footprints */
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 8; c.save(); c.translate(W * 0.73, H * 0.56); c.rotate(-0.05); rr(c, -260, -26, 520, 56, 28); c.fill(); c.stroke(); c.fillStyle = color('earth.sand'); c.beginPath(); c.ellipse(260, 2, 22, 28, 0, 0, 7); c.fill(); c.stroke(); c.restore();
  footprints([[W * 0.63, H * 0.555], [W * 0.68, H * 0.552], [W * 0.73, H * 0.548], [W * 0.78, H * 0.544], [W * 0.83, H * 0.54]], 0.7);
  pebble(W * 0.5, H * 0.7, 220, { pose: 'map', look: 1 });
  choice(W * 0.27, H * 0.22, PIC.vine, { votes: [2], move: 'tall', dim: true, r: 86 });
  choice(W * 0.73, H * 0.22, PIC.log, { votes: [0, 1, 3], fill: 0.48, move: 'wide', clue: 1, r: 86 });
  [0, 1, 2, 3].forEach(i => spot(xs4[i], 300, fav(SEATS[i]), 0.28));
  kid(0, xs4[0], 320, 'flap', 0.2, 'joy'); kid(1, xs4[1], 320, 'flap', 0.2, 'grin'); kid(2, xs4[2], 320, 'reach', 0, 'wow'); kid(3, xs4[3], 320, 'flap', 0.2, 'joy');
  hud(4); trail(2);
}

/* FORK 3 (one child), past the log: a mossy hill with two doors. Left a plain round door, right a teal door with a gold star (the clue, and it twinkles).
   One child stands on the right and jumps: each jump knocks, the star door's ring fills. */
function forkJump(){
  sky();
  c.fillStyle = color('meadow.grass'); c.beginPath(); c.moveTo(0, H * 0.75); c.bezierCurveTo(W * 0.1, H * 0.15, W * 0.9, H * 0.12, W, H * 0.75); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.strokeStyle = INK(); c.lineWidth = 8; c.stroke();
  for (const [x, y] of [[W * 0.2, H * 0.4], [W * 0.5, H * 0.24], [W * 0.78, H * 0.38]]) bush(x, y, 60, 'meadow.leaf', x | 0);
  c.fillStyle = color('meadow.lawn'); c.fillRect(0, H * 0.82, W, H * 0.18);
  door(W * 0.3, H * 0.82, 230, 340, 'round');
  glow(W * 0.7, H * 0.66, 260, GOLD, 0.35);
  door(W * 0.7, H * 0.82, 230, 340, 'star');
  for (let k = 0; k < 3; k++) sparkle(c, W * 0.7 + (k - 1) * 120, H * 0.36 - (k % 2) * 40, 16, k % 2 ? 'earth.snow' : GOLD, k);
  pebble(W * 0.5, H * 0.88, 210, { pose: 'shrug', face: 'smile' });
  choice(W * 0.3, H * 0.2, PIC.doorRound, { votes: [], move: 'jump', dim: true, r: 82 });
  choice(W * 0.7, H * 0.2, PIC.doorStar, { votes: [1], fill: 0.7, move: 'jump', r: 82 });
  spot(W * 0.72, 440, fav('green'), 0.35);
  kid(1, W * 0.72, 380, 'jump', 0.4, 'wow', FLOOR - 40);
  c.strokeStyle = alpha('shade.card', 0.95); c.lineWidth = 7; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.moveTo(W * 0.72 + d * 90, FLOOR - 10); c.lineTo(W * 0.72 + d * 130, FLOOR - 30); c.stroke(); }
  hud(1, { solo: true }); trail(3);
}

/* ENDING (losing, silly): the honey door opens onto the squirrels' party. A giant wobbly jelly pudding goes SPLAT: everyone wears pudding, Pebble gets the cherry. */
function endPudding(){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('room.wallLight')); g.addColorStop(1, color('room.wall')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = color('room.wood'); c.fillRect(0, H * 0.72, W, H * 0.28);
  c.fillStyle = color('earth.bark'); c.strokeStyle = INK(); c.lineWidth = 8; rr(c, W * 0.3, H * 0.62, W * 0.4, 50, 16); c.fill(); c.stroke();
  /* bunting */
  c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 90); c.quadraticCurveTo(W / 2, 220, W, 90); c.stroke();
  for (let i = 0; i < 16; i++){ const u = (i + 0.5) / 16, x = u * W, y = 90 + 4 * u * (1 - u) * 130; c.fillStyle = color(['thing.orange', 'thing.teal', 'thing.scarlet'][i % 3]); c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x, y + 56); c.closePath(); c.fill(); c.stroke(); }
  /* the pudding mid-splat */
  pudding(W * 0.5, H * 0.62, 1.2);
  c.fillStyle = color('touch.bubblegum'); c.strokeStyle = INK(); c.lineWidth = 6; const r = rnd(4);
  for (let i = 0; i < 22; i++){ const a = -Math.PI * (0.05 + r() * 0.9), d = 250 + r() * 600; blobPath(W * 0.5 + Math.cos(a) * d, H * 0.4 + Math.sin(a) * d * 0.5, 16 + r() * 22, 7, i, 0.4); c.fill(); c.stroke(); }
  for (let k = 0; k < 3; k++){ c.save(); c.translate(W * 0.5 + (k - 1) * 260, H * 0.26); c.rotate((k - 1) * 0.3); c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -90); c.stroke(); c.restore(); }
  /* the squirrels clapping */
  squirrel(W * 0.08, H * 0.74, 0.9); squirrel(W * 0.93, H * 0.74, 0.9, true);
  xs4.forEach((x, i) => { kid(i, x + (i < 2 ? -40 : 40), 320, ['side', 'jump', 'cheer', 'lift'][i], [0.4, 0.4, 0, 0.4][i], i % 2 ? 'joy' : 'tongue'); splat(x + (i < 2 ? -40 : 40), FLOOR - 320, i); });
  pebble(W * 0.5, H * 0.98, 230, { pose: 'shrug', face: 'laugh', extra: 'cherry' });
  hud(4); trail(4);
}
function splat(x, topY, seed){ c.fillStyle = color('touch.bubblegum'); c.strokeStyle = INK(); c.lineWidth = 6; blobPath(x, topY + 8, 70, 9, seed + 20, 0.35); c.fill(); c.stroke(); const r = rnd(seed + 5); for (let k = 0; k < 3; k++){ const dx = -50 + r() * 100; c.beginPath(); c.ellipse(x + dx, topY + 60 + r() * 50, 12, 22, 0, 0, 7); c.fill(); c.stroke(); } c.fillStyle = alpha('shade.card', 0.6); c.beginPath(); c.ellipse(x - 24, topY - 14, 18, 10, -0.3, 0, 7); c.fill(); }
function squirrel(x, base, s, flip = false){
  c.save(); c.translate(x, base); c.scale(flip ? -s : s, s); c.lineJoin = 'round'; c.fillStyle = color('earth.clay'); c.strokeStyle = INK(); c.lineWidth = 6;
  c.beginPath(); c.moveTo(30, -20); c.bezierCurveTo(160, -40, 150, -240, 60, -230); c.bezierCurveTo(120, -180, 90, -80, 30, -70); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, -70, 48, 70, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -160, 44, 0, 7); c.fill(); c.stroke();
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * 20, -196); c.lineTo(d * 34, -230); c.lineTo(d * 40, -186); c.fill(); c.stroke(); }
  c.fillStyle = color('earth.path'); c.beginPath(); c.ellipse(0, -60, 28, 44, 0, 0, 7); c.fill();
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(d * 16, -166, 6, 0, 7); c.fill(); } c.beginPath(); c.arc(0, -150, 6, 0, 7); c.fill();
  c.lineWidth = 4; c.beginPath(); c.arc(0, -146, 12, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  c.restore();
}

/* ENDING (losing, silly): the little boat's left arch drifts into a duck pond. Ducks everywhere, one sits on Pebble's head. */
function endDucks(){
  sky({ evening: true });
  c.fillStyle = color('meadow.soft'); c.fillRect(0, H * 0.42, W, H);
  for (let i = 0; i < 8; i++) bush(i * 280 + 60, H * 0.44, 110, i % 2 ? 'meadow.leaf' : 'meadow.grass', i + 30);
  c.fillStyle = color('beach.sea'); c.strokeStyle = INK(); c.lineWidth = 8; c.beginPath(); c.ellipse(W / 2, H * 0.78, W * 0.56, H * 0.3, 0, 0, 7); c.fill(); c.stroke();
  /* reeds */
  c.strokeStyle = color('meadow.deep'); c.lineWidth = 10; c.lineCap = 'round'; for (const x of [W * 0.06, W * 0.09, W * 0.92, W * 0.95]){ c.beginPath(); c.moveTo(x, H * 0.72); c.quadraticCurveTo(x + 10, H * 0.6, x - 6, H * 0.5); c.stroke(); c.fillStyle = color('earth.bark'); rr(c, x - 12, H * 0.5, 22, 60, 11); c.fill(); }
  boat(W * 0.5, H * 0.8, 1.15, { sail: true, tilt: 0.05 });
  xs4.forEach((x, i) => kid(i, W * 0.32 + i * W * 0.12, 200, ['wave', 'flap', 'cheer', 'wave'][i], [0.3, 0.2, 0, 0.3][i], 'joy', H * 0.78));
  pebble(W * 0.5, H * 0.79, 210, { pose: 'shrug', face: 'laugh', extra: 'duck' });
  for (const [x, y, s, f] of [[W * 0.14, H * 0.72, 1.1, false], [W * 0.22, H * 0.86, 0.9, false], [W * 0.82, H * 0.7, 1, true], [W * 0.88, H * 0.88, 1.2, true], [W * 0.28, H * 0.62, 0.7, false], [W * 0.72, H * 0.6, 0.7, true]]) duck(x, y, s, { flip: f });
  /* quack lines */
  c.strokeStyle = alpha('shade.ink', 0.6); c.lineWidth = 6; c.lineCap = 'round'; for (const [x, y] of [[W * 0.86, H * 0.58], [W * 0.18, H * 0.6]]) for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(x + k * 18, y); c.lineTo(x + k * 26, y - 30); c.stroke(); }
  hud(4); trail(4);
}

/* ENDING (losing, silly): the round door was a sleepy, fluffy giant's nose-tickling cave. AH... CHOO! Everyone whooshes out in a cloud, tumbling and laughing. */
function endSneeze(){
  sky();
  c.fillStyle = color('meadow.grass'); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.5); c.bezierCurveTo(W * 0.1, H * 0.1, W * 0.5, H * 0.1, W * 0.62, H * 0.6); c.lineTo(W * 0.62, H); c.fill(); c.strokeStyle = INK(); c.lineWidth = 8; c.stroke();
  /* the giant: only a big friendly fluffy face in the hill, eyes shut, nose pink */
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(W * 0.27, H * 0.55, 330, 300, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = color('shade.light'); for (let i = 0; i < 14; i++){ const a = Math.PI * (1.05 + i / 13 * 0.9); c.beginPath(); c.arc(W * 0.27 + Math.cos(a) * 320, H * 0.55 + Math.sin(a) * 290, 60, 0, 7); c.fill(); }
  c.strokeStyle = INK(); c.lineWidth = 10; c.lineCap = 'round'; for (const d of [-1, 1]){ c.beginPath(); c.arc(W * 0.27 + d * 120, H * 0.46, 50, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  c.fillStyle = color('ui.go'); c.beginPath(); c.ellipse(W * 0.3, H * 0.6, 90, 70, 0, 0, 7); c.fill(); c.lineWidth = 8; c.stroke();
  c.fillStyle = alpha('ui.go', 0.4); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(W * 0.27 + d * 200, H * 0.62, 60, 34, 0, 0, 7); c.fill(); }
  /* the sneeze cloud */
  c.fillStyle = color('shade.card'); c.strokeStyle = INK(); c.lineWidth = 7;
  for (const [x, y, r] of [[W * 0.45, H * 0.6, 110], [W * 0.56, H * 0.52, 140], [W * 0.68, H * 0.45, 160], [W * 0.82, H * 0.4, 170], [W * 0.95, H * 0.36, 160]]){ blobPath(x, y, r, 10, x | 0, 0.25); c.fill(); c.stroke(); }
  c.strokeStyle = alpha('shade.ink', 0.55); c.lineWidth = 8; for (let k = 0; k < 5; k++){ c.beginPath(); c.moveTo(W * 0.42, H * (0.36 + k * 0.08)); c.lineTo(W * 0.52, H * (0.3 + k * 0.08)); c.stroke(); }
  /* tumbling children and Pebble flying out happily */
  const fly = [[W * 0.62, H * 0.42, -0.4], [W * 0.73, H * 0.3, 0.5], [W * 0.84, H * 0.44, -0.2], [W * 0.92, H * 0.24, 0.7]];
  fly.forEach(([x, y, a], i) => { c.save(); c.translate(x, y); c.rotate(a); kid(i, 0, 220, ['flap', 'cheer', 'side', 'flap'][i], [0.2, 0, 0.4, 0.2][i], 'joy', 110); c.restore(); });
  c.save(); c.translate(W * 0.55, H * 0.32); c.rotate(-0.5); pebble(0, 100, 180, { pose: 'cheer', face: 'laugh' }); c.restore();
  confetti(c, 18, { x: W * 0.5, y: 0, w: W * 0.5, h: H * 0.6 }, 9, { scale: 0.8 });
  hud(4); trail(4);
}

/* THE WINNING ENDING: the star door opens onto a glowing cave: the chest bursts open, treasure fountains, Pebble wears the crown. */
function treasure(){
  c.fillStyle = color('night.shade'); c.fillRect(0, 0, W, H);
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(W / 2, H * 0.62, W * 0.62, H * 0.72, 0, 0, 7); c.fill();
  glow(W / 2, H * 0.55, 900, GOLD, 0.7); rays(c, W / 2, H * 0.52, 1200, 18, 0.05, 0.16);
  c.fillStyle = color('space.shade'); for (const [x, y, r] of [[W * 0.1, H * 0.2, 120], [W * 0.92, H * 0.24, 140], [W * 0.06, H * 0.7, 160], [W * 0.95, H * 0.74, 150]]){ blobPath(x, y, r, 8, x | 0, 0.3); c.fill(); }
  /* crystals glowing in the cave wall, in object colours */
  for (const [x, y, col] of [[W * 0.15, H * 0.38, 'thing.teal'], [W * 0.86, H * 0.4, 'touch.grape'], [W * 0.1, H * 0.52, 'thing.scarlet'], [W * 0.9, H * 0.56, 'thing.teal']]){ c.fillStyle = color(col); c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x + 26, y); c.lineTo(x, y + 30); c.lineTo(x - 26, y); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = color('earth.clay'); c.fillRect(0, H * 0.82, W, H * 0.18);
  chest(W / 2, H * 0.72, 1.1, { open: 1 });
  /* coins flying up out of it */
  const r = rnd(8); for (let i = 0; i < 30; i++){ const x = W / 2 + (r() - 0.5) * 900, y = H * 0.1 + r() * H * 0.36; c.save(); c.translate(x, y); c.rotate(r() * 3); c.fillStyle = color(GOLD); c.strokeStyle = INK(); c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 24, 15 + r() * 8, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
  confetti(c, 40, { x: 0, y: 0, w: W, h: H * 0.5 }, 12);
  pebble(W * 0.5, H * 0.99, 250, { pose: 'crown', face: 'happy', extra: 'crown' });
  [W * 0.11, W * 0.29, W * 0.71, W * 0.89].forEach((x, i) => kid(i, x, 320, i % 2 ? 'jump' : 'cheer', i % 2 ? 0.4 : 0, 'joy', i % 2 ? FLOOR - 50 : FLOOR));
  lettering(c, W, H, 1, 'Treasure!', H * 0.16, 0.6);
  hud(4); trail(4);
}

/* THE QUICK RETRY: after a silly ending, the map rolls up and the dotted trail zips back to the beach; Pebble wipes off the pudding and points the way again.
   No words beyond the picture; about 3 seconds, then Fork 1 straight away (the walk-in is skipped the second time round). */
function retry(){
  sky(); sea(H * 0.42, H * 0.56); sand(H * 0.56);
  palm(W * 0.07, H * 0.9, 1.1, 0.25); palm(W * 0.94, H * 0.88, 1, -0.3, { dark: true });
  /* the big map, with the trail running back from the pudding to the beach */
  c.save(); c.translate(W * 0.5, H * 0.38);
  c.fillStyle = color('earth.path'); c.strokeStyle = INK(); c.lineWidth = 9; rr(c, -460, -230, 920, 420, 26); c.fill(); c.stroke();
  c.fillStyle = color('earth.sand'); for (const d of [-1, 1]){ rr(c, d * 460 - 30, -250, 60, 460, 30); c.fill(); c.stroke(); }
  c.strokeStyle = color(GOLD); c.lineWidth = 14; c.lineCap = 'round'; c.setLineDash([2, 26]); c.beginPath(); c.moveTo(-300, -110); c.bezierCurveTo(-200, 80, 100, -120, 280, 110); c.stroke(); c.setLineDash([]);
  endIcon('pudding', -300, -110, 60);
  c.fillStyle = color('beach.sand'); c.strokeStyle = INK(); c.lineWidth = 6; c.beginPath(); c.arc(280, 110, 56, 0, 7); c.fill(); c.stroke(); palm(270, 150, 0.16, 0.2);
  c.fillStyle = color(GOLD); c.beginPath(); c.moveTo(240, 40); c.lineTo(296, 64); c.lineTo(240, 96); c.closePath(); c.fill(); c.stroke();
  c.restore();
  /* the whoosh of the zip */
  c.strokeStyle = alpha('shade.card', 0.9); c.lineWidth = 10; c.lineCap = 'round'; for (let k = 0; k < 3; k++){ c.beginPath(); c.moveTo(W * 0.3 + k * 40, H * 0.66 + k * 26); c.lineTo(W * 0.42 + k * 40, H * 0.66 + k * 26); c.stroke(); }
  pebble(W * 0.5, H * 0.96, 250, { pose: 'cheer', face: 'happy' });
  c.fillStyle = color('touch.bubblegum'); c.strokeStyle = INK(); c.lineWidth = 5; for (const [x, y] of [[W * 0.43, H * 0.64], [W * 0.56, H * 0.62], [W * 0.6, H * 0.7]]){ blobPath(x, y, 16, 7, x | 0, 0.4); c.fill(); c.stroke(); }
  xs4.forEach((x, i) => kid(i, x + (i < 2 ? -40 : 40), 290, ['jump', 'wave', 'cheer', 'jump'][i], [0.4, 0.3, 0, 0.4][i], 'joy'));
  hud(4); trail(0);
}

const FRAMES = { cover, 'story-map': storyMap, 'fork-lean': forkLean, 'fork-pose': forkPose, 'fork-jump': forkJump, 'end-pudding': endPudding, 'end-ducks': endDucks, 'end-sneeze': endSneeze, treasure, retry };
function sheet(){
  c.fillStyle = color('shade.ink'); c.fillRect(0, 0, W, H);
  const list = ['cover', 'fork-lean', 'fork-pose', 'fork-jump', 'end-pudding', 'end-ducks', 'end-sneeze', 'retry', 'treasure'], gh = (H - 30 - 3 * 46) / 3, gw = gh * 16 / 9, x0 = (W - 3 * gw - 30) / 2;
  const names = { cover: 'Cover', 'fork-lean': 'Fork 1: lean to a path (two)', 'fork-pose': 'Fork 2: strike a pose (four, majority)', 'fork-jump': 'Fork 3: jump at a door (one)', 'end-pudding': 'Silly ending: jelly pudding', 'end-ducks': 'Silly ending: duck pond', 'end-sneeze': 'Silly ending: giant sneeze', retry: 'Quick retry: back to the beach', treasure: 'The treasure (the one win)' };
  list.forEach((f, i) => { const x = x0 + (i % 3) * (gw + 15), y = 14 + Math.floor(i / 3) * (gh + 46);
    c.save(); c.translate(x, y); c.scale(gw / W, gh / H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); FRAMES[f](); c.restore();
    c.font = `700 26px ${FONT}`; c.fillStyle = color('earth.snow'); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(names[f], x + 6, y + gh + 32); });
}
await document.fonts.load(`900 40px ${FONT}`); await document.fonts.load(`700 40px ${FONT}`);
(frame === 'sheet' ? sheet : FRAMES[frame])();
window.__ready = true;
