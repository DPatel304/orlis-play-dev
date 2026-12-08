/* Twinkle Sky's art (2D kit, 0074/0076; brief: docs/twinkle-sky/README.md): the day sky sliding down past the flyers, the star-pod with the child's own
   Cubo riding it (seen from behind), the stars it fires, Pop Party's balloons, the grump clouds, the soft raindrops, the gift stars and Grumbles.
   Every colour is a palette name; player colours only on the players' own things (the pod's wings and rim, their stars); the things in the sky
   are object colours, white and gold (0078, 0111). Sizes are in pixels; callers pass them from H so every pixel ratio looks the same. */
import { color, alpha } from './assets/palette.js';
import { body } from '../ui/avatar-art.js';
import '../ui/paper-cut.js';
import { paintLook } from './balloon-look.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const rr = (c, x, y, w, h, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- the sky ---------- */
/* t: the round's clock (the clouds slide down with it); storm 0..1 darkens the top (Grumbles); sunny 0..1 brings out rays */
export function sky(c, W, H, t, { storm = 0, sunny = 0, speed = 1 } = {}){
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.high')); g.addColorStop(0.6, color('sky.mid')); g.addColorStop(1, color('sky.low'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (storm > 0.01){ const sg = c.createLinearGradient(0, 0, 0, H * 0.75); sg.addColorStop(0, alpha('dusk.deep', 0.3 * storm)); sg.addColorStop(1, alpha('dusk.deep', 0)); c.fillStyle = sg; c.fillRect(0, 0, W, H * 0.75); }
  /* the sun, upper left (0038) */
  const sx = H * 0.16, sy = H * 0.14, R = H * (0.24 + sunny * 0.18), rg = c.createRadialGradient(sx, sy, H * 0.02, sx, sy, R);
  rg.addColorStop(0, alpha('sky.sunGlow', 0.9)); rg.addColorStop(1, alpha('sky.sunGlow', 0)); c.fillStyle = rg; c.fillRect(0, 0, R * 2 + sx, R * 2 + sy);
  if (sunny > 0.01){
    c.save(); c.translate(sx, sy); c.rotate(t * 0.05); c.fillStyle = color('earth.snow'); c.globalAlpha = 0.12 * sunny;
    for (let i = 0; i < 16; i++){ const a = i / 16 * TAU, w = Math.PI / 16 * 0.55; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, W, a - w, a + w); c.closePath(); c.fill(); }
    c.restore();
  }
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(sx, sy, H * 0.065, 0, TAU); c.fill();
  /* three layers of soft clouds sliding down, the near ones bigger and faster; a few speed streaks */
  for (let layer = 0; layer < 3; layer++){
    const s = H * (0.045 + layer * 0.032), a = 0.32 + layer * 0.18, v = (0.04 + layer * 0.05) * speed, n = 4;
    for (let i = 0; i < n; i++){
      const k = layer * 10 + i, span = 1.4, y = ((hash(k) + t * v) % span) * H - H * 0.2, x = hash(k + 50) * W;
      puff(c, x, y, s, color('earth.snow'), a);
    }
  }
  c.strokeStyle = alpha('earth.snow', 0.5); c.lineCap = 'round'; c.lineWidth = Math.max(2, H * 0.004);
  for (let i = 0; i < 12; i++){ const y = ((hash(i + 90) + t * 0.5 * speed) % 1.3) * H - H * 0.15, x = hash(i + 120) * W, l = H * (0.05 + hash(i + 140) * 0.08); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + l); c.stroke(); }
}
/* a soft cloud of five circles */
export function puff(c, x, y, s, fill, a = 1){
  c.globalAlpha = a; c.fillStyle = fill;
  for (const [dx, dy, r] of [[-0.9, 0.15, 0.55], [-0.35, -0.2, 0.75], [0.35, -0.1, 0.7], [0.95, 0.15, 0.5], [0, 0.25, 0.6]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
/* the rainbow (the finale), in object colours and gold, never a player's colour; a 0..1 how far it has grown */
export function rainbow(c, W, H, a = 1){
  if (a <= 0.01) return;
  const cols = ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far'], R = H * 0.72, bw = H * 0.042;
  c.save(); c.lineCap = 'butt';
  cols.forEach((n, k) => { c.lineWidth = bw; c.strokeStyle = alpha(n, 0.72); c.beginPath(); c.arc(W / 2, H * 0.98, R - k * bw, Math.PI, Math.PI + Math.PI * Math.min(1, a)); c.stroke(); });
  c.restore();
}

/* ---------- stars ---------- */
export function star(c, x, y, r, fill, { rot = 0, edge = true, glow = 0 } = {}){
  if (glow > 0.01){ const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4); g.addColorStop(0, alpha('sky.sun', 0.85 * glow)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.4, 0, TAU); c.fill(); }
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = fill; c.fill();
  if (edge){ c.lineWidth = Math.max(1.5, r * 0.14); c.strokeStyle = INK(); c.lineJoin = 'round'; c.stroke(); }
  c.restore();
}
export function sparkle(c, x, y, r, fill, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = fill; c.strokeStyle = INK(); c.lineWidth = Math.max(1.2, r * 0.12); c.lineJoin = 'round';
  c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.28 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); c.restore();
}
export function smile(c, x, y, r){
  c.fillStyle = INK(); c.beginPath(); c.arc(x - r * 0.8, y - r * 0.4, r * 0.28, 0, TAU); c.arc(x + r * 0.8, y - r * 0.4, r * 0.28, 0, TAU); c.fill();
  c.lineWidth = Math.max(1.5, r * 0.25); c.strokeStyle = INK(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke();
}
/* a shot: a little star in the child's colour with a white streak under it */
export function shot(c, x, y, r, fill, rot){
  c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = r * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + r * 0.9); c.lineTo(x, y + r * 3); c.stroke();
  star(c, x, y, r, fill, { rot });
}
/* the Super Star: a big smiling gold star with a glow */
export function superStar(c, x, y, r, rot = 0){ star(c, x, y, r, color('ui.gold'), { glow: 1, rot }); smile(c, x, y + r * 0.08, r * 0.26); }

/* ---------- the star-pod ---------- */
/* (x, y) the middle of the pod, k its size (about its height); o: tint (the child's colour, hex), look (their Cubo), up (arms up: 0..1),
   tilt (radians), boing (0..1 the squash of a bump), glow (0..1 the Super Star is ready), triple / buddy (the gift stars), t the clock */
export function pod(c, x, y, k, { tint, look, up = 0, tilt = 0, boing = 0, glow = 0, charge = 0, triple = false, t = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1 + boing * 0.18, 1 - boing * 0.16);
  c.lineJoin = 'round'; c.lineWidth = Math.max(2, k * 0.04); c.strokeStyle = INK();
  if (glow > 0.01){ const g = c.createRadialGradient(0, 0, k * 0.2, 0, 0, k * 1.3); g.addColorStop(0, alpha('sky.sun', 0.8 * glow)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, k * 1.3, 0, TAU); c.fill(); }
  /* the twinkle exhaust: sparkles trailing down */
  for (let i = 0; i < 4; i++){ const f = (t * 3 + i * 0.25) % 1; sparkle(c, (i % 2 ? 0.12 : -0.12) * k, k * (0.68 + f * 0.6), k * (0.14 - f * 0.08), i % 2 ? color('ui.gold') : color('earth.snow'), i + t); }
  /* wings in the child's colour, each with a gold star (teal sparkles at the tips while the triple star is on) */
  c.fillStyle = tint;
  for (const d of [-1, 1]){
    c.beginPath(); c.moveTo(d * k * 0.35, -k * 0.05); c.quadraticCurveTo(d * k * 1.05, k * 0.05, d * k * 1.0, k * 0.32); c.quadraticCurveTo(d * k * 0.7, k * 0.36, d * k * 0.35, k * 0.3); c.closePath(); c.fill(); c.stroke();
    star(c, d * k * 0.78, k * 0.2, k * 0.1, color('ui.gold'));
    if (triple) sparkle(c, d * k * 1.05, k * 0.2, k * 0.12, color('thing.teal'), t * 3);
    c.fillStyle = tint;
  }
  /* the body: a rounded egg, nose up, a gold star on the nose (where the stars come out) */
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, 0, k * 0.46, k * 0.62, 0, 0, TAU); c.fill(); c.stroke();
  /* the Super Star's charge: a gold ring round the nose star filling up as the child's stars land */
  c.lineCap = 'round'; c.lineWidth = k * 0.07; c.strokeStyle = alpha('earth.snow', 0.85); c.beginPath(); c.arc(0, -k * 0.62, k * 0.27, 0, TAU); c.stroke();
  if (charge > 0.01){ c.strokeStyle = color('ui.gold'); c.beginPath(); c.arc(0, -k * 0.62, k * 0.27, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, charge)); c.stroke(); }
  c.lineWidth = Math.max(2, k * 0.04); c.strokeStyle = INK();
  star(c, 0, -k * 0.62, k * (charge >= 1 ? 0.22 + Math.sin(t * 8) * 0.02 : 0.17), color('ui.gold'));
  /* the rider: their own Cubo from behind, sitting in the cockpit */
  c.save(); c.beginPath(); c.rect(-k * 1.2, -k * 2.6, k * 2.4, k * 2.6 + k * 0.08); c.clip();
  const bh = k * 1.25, bb = k * 0.6;
  if (up > 0.05) arms(c, 0, bb - bh * 0.52, bh, tint, up);
  if (look) body(c, 0, bb, bh, look, 0, 'stand', { back: true, still: true });
  c.restore();
  /* the cockpit rim (nearest the viewer) */
  c.fillStyle = tint; c.beginPath(); c.ellipse(0, k * 0.08, k * 0.44, k * 0.16, 0, 0, Math.PI); c.lineTo(-k * 0.44, k * 0.08); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color('toy.cream'); c.beginPath(); c.ellipse(0, k * 0.38, k * 0.3, k * 0.2, 0, 0, Math.PI); c.closePath(); c.fill();
  c.restore();
}
/* both arms up from the shoulders, seen from behind; u 0..1 how far up */
function arms(c, x, sy, h, fill, u){
  c.save(); c.lineJoin = 'round'; c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, h * 0.03);
  for (const d of [-1, 1]){
    const x0 = x + d * h * 0.2, x1 = x + d * h * 0.4, y1 = sy - h * 0.62 * u, a = Math.atan2(y1 - sy, x1 - x0), L = Math.max(h * 0.1, Math.hypot(x1 - x0, y1 - sy)), w = h * 0.11;
    c.save(); c.translate(x0, sy); c.rotate(a); c.fillStyle = fill; rr(c, 0, -w / 2, L, w, w * 0.35); c.fill(); c.stroke(); c.restore();
  }
  c.restore();
}
/* the star buddy: a little gold star friend with a smile */
export function buddy(c, x, y, r, t){ star(c, x, y, r, color('ui.gold'), { glow: 0.5, rot: Math.sin(t * 3) * 0.3 }); smile(c, x, y + r * 0.1, r * 0.3); }

/* ---------- the things in the sky ---------- */
/* one of Pop Party's balloons (0111), r its radius, with a short string */
export function balloon(c, x, y, r, look, { flash = 0, gold = false } = {}){
  c.strokeStyle = alpha('shade.ink', 0.5); c.lineWidth = Math.max(1, r * 0.06); c.beginPath(); c.moveTo(x, y + r * 1.18); c.quadraticCurveTo(x + r * 0.24, y + r * 1.6, x - r * 0.08, y + r * 2.1); c.stroke();
  if (gold){ star(c, x, y, r * 1.05, color('ui.gold'), { glow: 0.5 }); smile(c, x, y + r * 0.1, r * 0.3); }
  else { c.save(); c.translate(x, y); paintLook(c, r, look, r < 50); c.restore(); }
  if (flash > 0.01){ c.fillStyle = alpha('earth.snow', 0.7 * flash); c.beginPath(); c.arc(x, y, r * 1.05, 0, TAU); c.fill(); }
}
/* the pop: a white ring and sparkles; u 0..1 through it */
export function popRing(c, x, y, r, u){
  c.save(); c.globalAlpha = 1 - u; c.lineWidth = Math.max(2, r * 0.15); c.strokeStyle = color('earth.snow'); c.beginPath(); c.arc(x, y, r * (0.6 + u * 0.9), 0, TAU); c.stroke();
  for (let k = 0; k < 6; k++){ const a = k * 1.05 + 0.3, d = r * (0.8 + u * 0.9); sparkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.28 * (1 - u * 0.5), k % 2 ? color('ui.gold') : color('earth.snow'), a); }
  c.restore();
}
/* a little grump cloud: grey with a pout; cheered, it is white, smiling and blushing. flash: a hit */
export function grump(c, x, y, s, { happy = false, flash = 0 } = {}){
  puff(c, x, y + s * 0.08, s, alpha('shade.shadow', 0.18));
  puff(c, x, y, s, happy ? color('earth.snow') : flash > 0.01 ? color('shade.light', 'light') : color('shade.light'));
  const e = s * 0.3, ey = y - s * 0.05;
  if (happy){
    smile(c, x, y + s * 0.05, s * 0.32);
    c.fillStyle = alpha('toy.pink', 0.6); c.beginPath(); c.arc(x - s * 0.55, y + s * 0.12, s * 0.12, 0, TAU); c.arc(x + s * 0.55, y + s * 0.12, s * 0.12, 0, TAU); c.fill();
    return;
  }
  c.fillStyle = INK(); c.beginPath(); c.arc(x - e, ey, s * 0.1, 0, TAU); c.arc(x + e, ey, s * 0.1, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x - e + s * 0.03, ey - s * 0.03, s * 0.035, 0, TAU); c.arc(x + e + s * 0.03, ey - s * 0.03, s * 0.035, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, s * 0.06); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - e - s * 0.1, ey - s * 0.2); c.lineTo(x - e + s * 0.08, ey - s * 0.16); c.moveTo(x + e + s * 0.1, ey - s * 0.2); c.lineTo(x + e - s * 0.08, ey - s * 0.16); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.14, y + s * 0.28); c.quadraticCurveTo(x, y + s * 0.18, x + s * 0.14, y + s * 0.28); c.stroke();
}
/* a raindrop: big, slow and soft (it bounces you, it never hurts) */
export function raindrop(c, x, y, r){
  c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = Math.max(1.5, r * 0.13);
  c.beginPath(); c.moveTo(x, y - r * 1.6); c.bezierCurveTo(x + r * 0.2, y - r * 0.9, x + r, y - r * 0.4, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.2, y - r * 0.9, x, y - r * 1.6); c.fill(); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.8); c.beginPath(); c.ellipse(x - r * 0.35, y, r * 0.18, r * 0.3, -0.4, 0, TAU); c.fill();
}
/* a splash where a raindrop met a pod */
export function splash(c, x, y, r, u){
  c.save(); c.globalAlpha = 1 - u; c.fillStyle = color('sea.sunlit'); c.strokeStyle = INK(); c.lineWidth = Math.max(1, r * 0.1);
  for (let k = 0; k < 6; k++){ const a = -Math.PI + k * Math.PI / 5, d = r * (1 + u * 2.2); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, r * 0.3, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
/* a gift star floating down: kind 'triple' (three little stars) or 'buddy' (a smiling star) in a gold ring */
export function gift(c, x, y, r, kind, t){
  const g = c.createRadialGradient(x, y, r * 0.15, x, y, r * 1.7); g.addColorStop(0, alpha('earth.snow', 0.9)); g.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.7, 0, TAU); c.fill();
  c.lineWidth = r * 0.12; c.strokeStyle = color('ui.gold'); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.lineWidth = Math.max(1.5, r * 0.05); c.strokeStyle = INK(); c.beginPath(); c.arc(x, y, r * 1.08, 0, TAU); c.stroke();
  const w = Math.sin(t * 3) * 0.2;
  if (kind === 'triple'){ star(c, x - r * 0.42, y + r * 0.16, r * 0.32, color('thing.orange'), { rot: -0.3 + w }); star(c, x + r * 0.42, y + r * 0.16, r * 0.32, color('thing.teal'), { rot: 0.3 + w }); star(c, x, y - r * 0.28, r * 0.38, color('ui.gold'), { rot: w }); }
  else { star(c, x, y, r * 0.58, color('ui.gold'), { rot: w }); smile(c, x, y + r * 0.06, r * 0.18); }
}

/* ---------- Grumbles: the big storm cloud who gets cheered up ---------- */
/* mood 0 pouting (grey, a drizzle) .. 1 beaming (white, blushing); s his size; t the clock (a giggle wobbles him); flash: a hit */
export function grumbles(c, x, y, s, mood, t = 0, { giggle = 0, flash = 0 } = {}){
  const wob = giggle > 0 ? Math.sin(t * 30) * s * 0.03 * giggle : 0; x += wob;
  /* (a hit lightens him a shade for a moment) */
  const lvl = mood >= 1 ? 2 : (mood > 0.5 ? 1 : 0) + (flash > 0.6 ? 1 : 0), fill = [color('shade.mid'), color('shade.light'), color('earth.snow')][Math.min(2, lvl)];
  if (mood < 1){
    c.strokeStyle = alpha('sea.far', 0.7); c.lineWidth = Math.max(2, s * 0.025); c.lineCap = 'round';
    for (let k = 0; k < 9; k++){ const dx = (k - 4) * s * 0.28, f = (t * 1.6 + k * 0.37) % 1, yy = y + s * 0.7 + f * s * 0.5; c.globalAlpha = 1 - f; c.beginPath(); c.moveTo(x + dx, yy); c.lineTo(x + dx - s * 0.04, yy + s * 0.16); c.stroke(); }
    c.globalAlpha = 1;
  }
  const lift = mood >= 1 ? s * 0.5 : 0;
  for (const d of [-1, 1]) puff(c, x + d * s * 1.55, y + s * 0.15 - lift + Math.sin(t * 2 + d) * s * 0.04, s * 0.28, fill);
  puff(c, x, y + s * 0.06, s * 0.82, alpha('shade.shadow', 0.2));
  puff(c, x, y, s * 0.82, fill);
  const e = s * 0.34, ey = y - s * 0.08; c.fillStyle = INK(); c.strokeStyle = INK(); c.lineCap = 'round';
  if (mood >= 1){
    for (const d of [-1, 1]){ c.lineWidth = s * 0.06; c.beginPath(); c.arc(x + d * e, ey + s * 0.04, s * 0.11, Math.PI + 0.3, -0.3); c.stroke(); }
    c.beginPath(); c.moveTo(x - s * 0.32, y + s * 0.12); c.quadraticCurveTo(x, y + s * 0.62, x + s * 0.32, y + s * 0.12); c.closePath(); c.fill();
    c.fillStyle = color('toy.pink'); c.beginPath(); c.ellipse(x, y + s * 0.36, s * 0.13, s * 0.08, 0, 0, TAU); c.fill();
    c.fillStyle = alpha('toy.pink', 0.55); c.beginPath(); c.arc(x - s * 0.62, y + s * 0.12, s * 0.13, 0, TAU); c.arc(x + s * 0.62, y + s * 0.12, s * 0.13, 0, TAU); c.fill();
    return;
  }
  for (const d of [-1, 1]){
    c.fillStyle = INK(); c.beginPath(); c.arc(x + d * e, ey, s * 0.095, 0, TAU); c.fill();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + d * e + s * 0.03, ey - s * 0.035, s * 0.032, 0, TAU); c.fill();
    c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x + d * (e + s * 0.13), ey - s * 0.2 + (mood > 0.4 ? s * 0.04 : 0)); c.lineTo(x + d * (e - s * 0.08), ey - s * 0.16); c.stroke();
  }
  c.fillStyle = alpha('toy.pink', 0.2 + 0.4 * mood); c.beginPath(); c.arc(x - s * 0.6, y + s * 0.12, s * 0.12, 0, TAU); c.arc(x + s * 0.6, y + s * 0.12, s * 0.12, 0, TAU); c.fill();
  c.lineWidth = s * 0.05; c.beginPath();
  /* a big pout that wobbles toward a smile as he cheers up (a giggle is a quick grin) */
  if (giggle > 0.3){ c.moveTo(x - s * 0.2, y + s * 0.24); c.quadraticCurveTo(x, y + s * 0.44, x + s * 0.2, y + s * 0.24); }
  else if (mood > 0.4){ c.moveTo(x - s * 0.18, y + s * 0.3); c.bezierCurveTo(x - s * 0.06, y + s * 0.24, x + s * 0.06, y + s * 0.38, x + s * 0.18, y + s * 0.28); }
  else { c.moveTo(x - s * 0.17, y + s * 0.34); c.quadraticCurveTo(x, y + s * 0.2, x + s * 0.17, y + s * 0.34); }
  c.stroke();
}
