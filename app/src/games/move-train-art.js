/* Move Train's art (2D kit, palette names only; the look of docs/move-train/mockups, drawn by tools/move-train-mock.js).
   Everything is drawn in "design units" of a 1920 x 1080 picture, scaled by u = H / 1080, with the train's rail at half the height.
   The big still pictures are baked once with sprite() (the meadow, the engine's body, a carriage's body, a move card at rest) and laid down; the moving parts
   (sleepers, clouds, wheels, stars, the flag, steam, the cards that are lit) are drawn live. The player colours are passed in by the game (PLAYER_COLORS, read live):
   nothing here names one; the carriages are object colours, the engine toy red and blue.
   Every function leaves the canvas state as it found it (save/restore balanced; no transform left changed). */
import { color, alpha } from './assets/palette.js';
import { drawCard } from './figure.js';
import { sprite } from '../ui/draw-cache.js';
import { cuboFigure } from '../ui/avatar-art.js';
import { lettering, FONT } from './results-stage.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
/* the pixel ratio the canvas is drawn at, so a baked picture is made at the pixels it is laid down at */
const scaleOf = (c) => { try { const a = Number(c.getTransform && c.getTransform().a); return a > 1.05 ? Math.min(3, Math.ceil(a - 0.05)) : 1; } catch (e){ return 1; } };

/* the train's measures (design units) */
export const CAR = { w: 210, h: 170, pitch: 236, K: 128 };
export const ENG = { w: 330, h: 210 };
export const RAIL = 0.5;                                  /* the rail's height, a share of the picture */
export const CAR_COLS = ['thing.orange', 'thing.teal', 'thing.cocoa'];
export const GOLD_COL = 'ui.gold';

/* where everything of the train stands in a W x H picture: the engine's right edge near the right edge, the carriages behind it, the front one (slot 0) next to the engine */
export function layout(W, H){
  const u = H / 1080, rail = H * RAIL, engineX = W - 28 * u - ENG.w * u;
  return { u, rail, engineX, slotX: (k) => engineX - (k + 1) * CAR.pitch * u, floor: H * 0.95, kidH: 290 * u };
}

/* ---------- baking ---------- */
function baked(c, key, w, h, paint){
  const k = scaleOf(c), s = sprite(key + '|' + k, Math.ceil(w * k), Math.ceil(h * k), (g) => { g.scale(k, k); paint(g, w, h); });
  return s;
}

/* ---------- the meadow ---------- */
function paintMeadow(g, W, H){
  const rail = H * RAIL, u = H / 1080;
  const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, color('sky.high')); sky.addColorStop(1, color('sky.horizon'));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = color('meadow.far'); g.beginPath(); g.moveTo(0, H * 0.42); g.bezierCurveTo(W * 0.2, H * 0.3, W * 0.45, H * 0.44, W * 0.7, H * 0.33); g.bezierCurveTo(W * 0.85, H * 0.28, W * 0.95, H * 0.36, W, H * 0.34); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = color('meadow.lawn'); g.beginPath(); g.moveTo(0, rail - 30 * u); g.bezierCurveTo(W * 0.3, rail - 60 * u, W * 0.6, rail - 10 * u, W, rail - 50 * u); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  /* the track bed under the rails */
  g.fillStyle = color('earth.sand'); g.globalAlpha = 0.55; g.fillRect(0, rail + 10 * u, W, 30 * u); g.globalAlpha = 1;
  g.fillStyle = color('meadow.grass'); g.beginPath(); g.moveTo(0, H * 0.64); g.bezierCurveTo(W * 0.35, H * 0.6, W * 0.7, H * 0.67, W, H * 0.62); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  let a = 5; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < 40; i++){ g.fillStyle = color(['earth.snow', 'earth.peach', 'toy.yellow'][i % 3]); g.beginPath(); g.arc(r() * W, H * 0.68 + r() * H * 0.28, (4 + r() * 3) * u, 0, TAU); g.fill(); }
}
/* the moving scenery: clouds drifting, the sleepers and a fence sliding by (d: how far the train has gone, in design units) */
export function scenery(c, W, H, { t = 0, d = 0, reduced = false } = {}){
  const u = H / 1080, rail = H * RAIL, bg = baked(c, 'mt|meadow|' + Math.round(W) + 'x' + Math.round(H), W, H, paintMeadow);
  if (bg) c.drawImage(bg, 0, 0, W, H); else paintMeadow(c, W, H);
  c.save();
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.9;
  for (const [x0, y, s, sp] of [[260, 150, 1, 6], [1250, 110, 1.3, 4], [1700, 220, 0.8, 8]]){
    const x = ((x0 + t * sp * (reduced ? 0.3 : 1)) % (W / u + 400)) - 200;
    for (const [dx, dy, rad] of [[0, 0, 50], [55, -20, 60], [115, 0, 48], [55, 15, 50]]){ c.beginPath(); c.arc((x + dx * s) * u, (y + dy * s) * u, rad * s * u, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
  /* sleepers and rails */
  c.fillStyle = color('earth.bark'); const per = 46 * u, off = (d * u) % per;
  for (let x = -per - off; x < W + per; x += per){ rr(c, x, rail + 18 * u, 30 * u, 16 * u, 4 * u); c.fill(); }
  c.fillStyle = color('toy.steel'); c.fillRect(0, rail + 14 * u, W, 7 * u); c.fillRect(0, rail + 28 * u, W, 7 * u);
  /* a low fence along the near grass, sliding faster than the sleepers (it is nearer) */
  const fp = 150 * u, fo = (d * 1.4 * u) % fp, fy = rail + 112 * u;
  c.fillStyle = color('earth.path'); c.fillRect(0, fy + 14 * u, W, 8 * u);
  for (let x = -fp - fo; x < W + fp; x += fp){ rr(c, x, fy - 22 * u, 14 * u, 52 * u, 5 * u); c.fill(); c.lineWidth = 3 * u; c.strokeStyle = alpha('shade.ink', 0.35); c.stroke(); }
  c.restore();
}

/* ---------- small things ---------- */
export function puff(c, x, y, s, a = 0.95){
  c.save(); c.fillStyle = color('earth.snow'); c.globalAlpha = a;
  for (const [dx, dy, r] of [[0, 0, 1], [0.8, -0.3, 0.8], [-0.7, -0.2, 0.75], [0.1, -0.8, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  c.restore();
}
export function star(c, x, y, r, col, gold = false){
  c.save(); c.translate(x, y); c.beginPath();
  for (let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = Math.max(1.5, r * 0.16); c.strokeStyle = gold ? color('ui.gold') : INK(); c.lineJoin = 'round'; c.stroke();
  if (gold){ c.lineWidth = Math.max(1, r * 0.07); c.strokeStyle = INK(); c.stroke(); }
  c.restore();
}
function wheel(c, x, y, r, rot = 0){
  c.fillStyle = INK(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = color('toy.steel'); c.beginPath(); c.arc(x, y, r * 0.62, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = r * 0.14; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x - r * 0.6 * Math.cos(rot), y - r * 0.6 * Math.sin(rot)); c.lineTo(x + r * 0.6 * Math.cos(rot), y + r * 0.6 * Math.sin(rot)); c.stroke();
}

/* ---------- the engine ---------- (local origin: the cab's back-bottom corner, y up is negative)
   o: { flag: a player's colour or null, toot, rot (wheel turn), cubo: { pose, t, face } shown on the roof, or null; the window shows his face }  */
function paintEngine(g){
  const w = ENG.w, h = ENG.h;
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK();
  g.fillStyle = color('toy.red'); rr(g, 0, -h, 150, h, 18); g.fill(); g.stroke();
  g.fillStyle = color('sky.horizon'); rr(g, 24, -h + 26, 104, 78, 12); g.fill(); g.stroke();
  g.fillStyle = color('toy.red', 'shade'); rr(g, -8, -h - 22, 166, 30, 10); g.fill(); g.stroke();
  g.fillStyle = color('toy.blue'); rr(g, 140, -140, w - 150, 132, 40); g.fill(); g.stroke();
  g.fillStyle = color('toy.yellow'); for (const bx of [200, 260]){ g.fillRect(bx, -140, 14, 132); g.strokeRect(bx, -140, 14, 132); }
  g.fillStyle = color('toy.cream'); g.beginPath(); g.arc(w - 8, -74, 34, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = color('toy.red'); rr(g, 262, -210, 46, 76, 10); g.fill(); g.stroke(); rr(g, 252, -222, 66, 24, 8); g.fill(); g.stroke();
}
export function engine(c, x, y, u, o = {}){
  const bg = baked(c, 'mt|engine|' + Math.round(u * 100), (ENG.w + 30) * u, (ENG.h + 60) * u, (g) => { g.scale(u, u); g.translate(14, ENG.h + 36); paintEngine(g); });
  c.save(); c.translate(x, y - 8 * u); c.scale(u, u);
  if (bg) c.drawImage(bg, -14, -(ENG.h + 36), ENG.w + 30, ENG.h + 60); else { c.save(); paintEngine(c); c.restore(); }
  /* Cubo at the controls: his face in the window; when he shows a move he hops up onto the roof */
  const h = ENG.h;
  c.save(); rr(c, 24, -h + 26, 104, 78, 12); c.clip();
  cuboFigure(c, 76, -h + 205, 190, 'stand', o.t || 0, o.toot ? 'joy' : 'grin');
  c.restore();
  c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK();
  if (o.cubo){
    const hop = Math.abs(Math.sin((o.cubo.t || 0) * 5)) * 10;
    cuboFigure(c, 70, -h - 24 - hop, 150, o.cubo.pose, o.cubo.t || 0, o.cubo.face || null, { arrows: false });
  }
  /* the driver's flag on the cab */
  if (o.flag){
    const fk = o.flagK == null ? 1 : clamp(o.flagK, 0, 1), top = -h - 90 - (o.cubo ? 150 : 0), base = top + 72 + (o.cubo ? 150 : 0), fy = base - (base - top) * fk, wave = Math.sin((o.t || 0) * 6) * 5 * fk;
    c.fillStyle = color('earth.bark'); c.fillRect(138, fy, 8, base - fy);
    c.fillStyle = o.flag; c.beginPath(); c.moveTo(146, fy); c.quadraticCurveTo(196, fy - 6 + wave, 222, fy + 18); c.quadraticCurveTo(190, fy + 34 - wave, 146, fy + 36); c.closePath(); c.fill(); c.stroke();
  }
  for (const wx of [50, 130, 250]) wheel(c, wx, 4, wx === 50 ? 40 : 34, o.rot || 0);
  if (o.toot){ puff(c, 285, -260, 34, 0.9 * o.toot); puff(c, 230, -322, 44, 0.8 * o.toot); puff(c, 150, -372, 52, 0.65 * o.toot); }
  c.restore();
}

/* ---------- a carriage ---------- (local origin: its back-bottom corner)
   o: { pose, col (an object colour name), golden, hidden (a "?" card), lit (0..1: how lit), ring (0..1 closing, or null), pulse (0..1 after the beat), wob (radians), hop, rot, stars: [{ col, k (pop 0..1) }], a (alpha) } */
function paintCar(g, col, golden){
  const w = CAR.w, h = CAR.h;
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK();
  g.fillStyle = color(golden ? GOLD_COL : col); rr(g, 0, -h, w, h, 22); g.fill(); g.stroke();
  g.fillStyle = color(golden ? GOLD_COL : col, 'shade'); rr(g, 0, -34, w, 34, 10); g.fill(); g.stroke();
  if (golden){ g.fillStyle = color('earth.snow'); g.globalAlpha = 0.55; rr(g, 14, -h + 12, w - 28, 16, 8); g.fill(); g.globalAlpha = 1; }
}
export function carriage(c, x, y, u, o = {}){
  const w = CAR.w, h = CAR.h, K = CAR.K, col = o.col || CAR_COLS[0], key = col + (o.golden ? '|g' : '');
  const bg = baked(c, 'mt|car|' + key + '|' + Math.round(u * 100), (w + 20) * u, (h + 20) * u, (g) => { g.scale(u, u); g.translate(10, h + 10); paintCar(g, col, o.golden); });
  c.save(); c.globalAlpha *= o.a == null ? 1 : o.a;
  c.translate(x + w * u / 2, y - (o.hop || 0) * u); c.rotate(o.wob || 0); c.translate(-w * u / 2, 0); c.scale(u, u);
  const cx = w / 2, cy = -h / 2 - 12;
  if ((o.lit || 0) > 0){
    const gr = c.createRadialGradient(cx, -h / 2, 30, cx, -h / 2, 260); gr.addColorStop(0, alpha('earth.snow', 0.85 * o.lit)); gr.addColorStop(1, alpha('earth.snow', 0));
    c.fillStyle = gr; c.beginPath(); c.arc(cx, -h / 2, 260, 0, TAU); c.fill();
  }
  if (bg) c.drawImage(bg, -10, -(h + 10), w + 20, h + 20); else { c.save(); paintCar(c, col, o.golden); c.restore(); }
  /* the card: a move (resting still, or moving while it is the one to do), or a "?" in the tunnel */
  if (o.hidden){
    c.fillStyle = color('shade.card'); rr(c, cx - K / 2, cy - K / 2, K, K, K * 0.17); c.fill(); c.lineWidth = K * 0.036; c.strokeStyle = INK(); c.stroke();
    c.font = `900 ${K * 0.7}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.mid'); c.fillText('?', cx, cy + 4);
  } else if (o.lit > 0.5){
    drawCard(c, o.pose, K, cx, cy, o.t || 0.45);
  } else {
    const k = scaleOf(c), cs = sprite('mt|card|' + o.pose + '|' + k, Math.ceil((K + 16) * k), Math.ceil((K + 16) * k), (g) => { g.scale(k, k); drawCard(g, o.pose, K, (K + 16) / 2, (K + 16) / 2, 0.45); });
    if (cs) c.drawImage(cs, cx - (K + 16) / 2, cy - (K + 16) / 2, K + 16, K + 16); else drawCard(c, o.pose, K, cx, cy, 0.45);
  }
  /* cargo on the roof: a star for each child's try that landed (in their colour); more than five go in a second row */
  (o.stars || []).forEach((s, i) => {
    const row = Math.floor(i / 5), colN = i % 5, pop = clamp(s.k == null ? 1 : s.k, 0, 1.2), sc = pop < 0.7 ? pop / 0.7 * 1.25 : 1.25 - (pop - 0.7) * 0.5;
    star(c, 36 + colN * 37, -h - 20 - row * 34, 17 * Math.max(0.2, sc), s.col, !!o.golden);
  });
  for (const wx of [45, w - 45]) wheel(c, wx, 4, 28, o.rot || 0);
  c.fillStyle = INK(); c.fillRect(w, -40, 26, 10);
  c.restore();
  /* the beat ring, closing on the card (drawn upright, outside the wobble) */
  if (o.ring != null){
    c.save(); c.translate(x + cx * u, y - (o.hop || 0) * u + cy * u);
    const R = (K * 0.62 + 70 * (1 - clamp(o.ring, 0, 1))) * u;
    c.globalAlpha = 0.35 + 0.65 * clamp(o.ring, 0, 1); c.lineWidth = 9 * u; c.strokeStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.lineWidth = 3 * u; c.strokeStyle = INK(); c.beginPath(); c.arc(0, 0, R + 6 * u, 0, TAU); c.stroke();
    c.restore();
  }
  if ((o.pulse || 0) > 0){
    c.save(); c.translate(x + cx * u, y - (o.hop || 0) * u + cy * u); c.globalAlpha = o.pulse * 0.8; c.lineWidth = 8 * u; c.strokeStyle = color('ui.gold');
    c.beginPath(); c.arc(0, 0, (K * 0.62 + 40 * (1 - o.pulse)) * u, 0, TAU); c.stroke(); c.restore();
  }
}

/* ---------- the driver's spotlight and floor ring (their colour) ---------- */
export function spot(c, W, H, x, col, a = 0.3){
  const floor = H * 0.95, w = H * 0.4;
  c.save();
  const g = c.createLinearGradient(0, H * 0.55, 0, floor); g.addColorStop(0, hexA(col, 0)); g.addColorStop(1, hexA(col, a));
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.3, H * 0.55); c.lineTo(x + w * 0.3, H * 0.55); c.lineTo(x + w * 0.55, floor); c.lineTo(x - w * 0.55, floor); c.closePath(); c.fill();
  c.lineWidth = H * 0.008; c.strokeStyle = col; c.beginPath(); c.ellipse(x, floor, w * 0.45, H * 0.028, 0, 0, TAU); c.stroke();
  c.restore();
}
const hexA = (hex, a) => String(hex).slice(0, 7) + Math.round(255 * clamp(a, 0, 1)).toString(16).padStart(2, '0');

/* ---------- the move cards on offer, floating by the driver ---------- */
export function offerCard(c, pose, K, x, y, t, { glow = 0, picked = 0, fade = 1 } = {}){
  c.save(); c.globalAlpha *= fade;
  if (glow > 0){ c.strokeStyle = color('ui.gold'); c.lineWidth = K * 0.07; c.globalAlpha *= 0.4 + 0.6 * glow; rr(c, x - K * 0.57, y - K * 0.57, K * 1.14, K * 1.14, K * 0.22); c.stroke(); c.globalAlpha = fade; }
  const s = 1 + picked * 0.22; c.translate(x, y); c.scale(s, s);
  drawCard(c, pose, K, 0, Math.sin(t * 3) * K * 0.03, t);
  c.restore();
}

/* ---------- the surprises ---------- */
/* a cow ambling by: x, y its feet, s its size; step: 0..1 a walking cycle */
export function cow(c, x, y, s, face = 1, step = 0){
  c.save(); c.translate(x, y); c.scale(face * s, s); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = INK();
  const leg = (lx, ph) => { c.fillStyle = color('earth.snow'); c.save(); c.translate(lx, -30); c.rotate(Math.sin((step + ph) * TAU) * 0.25); rr(c, -7, 0, 14, 32, 5); c.fill(); c.stroke(); c.restore(); };
  leg(-38, 0.5); leg(24, 0);
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(0, -62, 62, 36, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.ellipse(-20, -70, 18, 14, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(24, -52, 14, 11, -0.2, 0, TAU); c.fill();
  leg(-24, 0.25); leg(38, 0.75);
  c.strokeStyle = INK(); c.lineWidth = 5; c.beginPath(); c.moveTo(-62, -70); c.quadraticCurveTo(-82, -60, -78, -36); c.stroke();
  c.lineWidth = 4;
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(70, -78, 26, 22, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color('earth.peach'); c.beginPath(); c.ellipse(86, -72, 14, 12, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK(); c.beginPath(); c.arc(64, -86, 3.5, 0, TAU); c.fill();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.ellipse(52, -98, 6, 11, -0.6, 0, TAU); c.fill(); c.stroke();
  c.restore();
}
/* the hill with the tunnel's mouth, over the carriages: back (the dark inside, behind the train) and front (the hill, with the mouth cut out, over the train). k: 0..1 how far in. */
function mouth(W, H, x0, x1){ const u = H / 1080, rail = H * RAIL; return { x: x0, y: rail - 330 * u, w: x1 - x0, h: 370 * u, r: 150 * u, rail, u }; }
export function tunnelBack(c, W, H, x0, x1, k){
  if (k <= 0) return;
  const m = mouth(W, H, x0, x1);
  c.save(); c.globalAlpha = k; c.fillStyle = alpha('night.sky', 0.5); rr(c, m.x, m.y, m.w, m.h, m.r); c.fill(); c.restore();
}
export function tunnelFront(c, W, H, x0, x1, k){
  if (k <= 0) return;
  const m = mouth(W, H, x0, x1), u = m.u, up = (1 - k) * 700 * u;
  c.save(); c.translate(0, -up);
  c.fillStyle = color('meadow.leaf'); c.beginPath();
  c.moveTo(m.x - 150 * u, m.rail + 40 * u); c.bezierCurveTo(m.x - 100 * u, m.rail - 640 * u, m.x + m.w + 60 * u, m.rail - 640 * u, m.x + m.w + 40 * u, m.rail + 40 * u); c.closePath();
  if (c.roundRect){ c.roundRect(m.x, m.y, m.w, m.h, m.r); c.fill('evenodd'); } else c.fill();
  c.lineWidth = 14 * u; c.strokeStyle = color('earth.sand'); rr(c, m.x, m.y, m.w, m.h, m.r); c.stroke();
  c.restore();
}
/* a bridge: water under the track, with a trestle and a rail; k: 0..1 how far in; d: the scroll */
export function bridge(c, W, H, k, d = 0, t = 0){
  if (k <= 0) return;
  const u = H / 1080, rail = H * RAIL, y0 = rail + 40 * u, y1 = rail + 168 * u;
  c.save(); c.globalAlpha = clamp(k, 0, 1);
  c.fillStyle = color('sea.sunlit'); c.fillRect(0, y0, W, y1 - y0);
  c.strokeStyle = color('earth.snow'); c.lineWidth = 4 * u; c.lineCap = 'round'; c.globalAlpha *= 0.8;
  const per = 170 * u, off = (d * 1.2 * u) % per;
  for (let x = -per - off; x < W + per; x += per){ const w = Math.sin(t * 2 + x * 0.01) * 5 * u; c.beginPath(); c.moveTo(x, y0 + 40 * u + w); c.quadraticCurveTo(x + 40 * u, y0 + 28 * u + w, x + 80 * u, y0 + 40 * u + w); c.stroke(); c.beginPath(); c.moveTo(x + 50 * u, y0 + 90 * u - w); c.quadraticCurveTo(x + 90 * u, y0 + 78 * u - w, x + 130 * u, y0 + 90 * u - w); c.stroke(); }
  c.globalAlpha = clamp(k, 0, 1);
  c.fillStyle = color('earth.bark'); const tp = 240 * u, to = (d * u) % tp;
  for (let x = -tp - to; x < W + tp; x += tp){ c.fillRect(x, y0 - 6 * u, 20 * u, y1 - y0 + 6 * u); c.fillRect(x - 34 * u, y0 + 30 * u, 88 * u, 12 * u); }
  c.fillRect(0, y0 - 14 * u, W, 16 * u);
  c.restore();
}
/* speed lines behind the train (not in reduced motion) */
export function speedLines(c, W, H, t, k){
  if (k <= 0) return;
  const u = H / 1080, rail = H * RAIL; c.save(); c.strokeStyle = alpha('earth.snow', 0.8 * k); c.lineCap = 'round'; c.lineWidth = 8 * u;
  for (let i = 0; i < 12; i++){ const ph = (t * 2.2 + i * 0.37) % 1, y = rail - 250 * u + ((i * 97) % 260) * u, x = W * (1 - ph) - 100 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (120 + (i % 3) * 60) * u, y); c.stroke(); }
  c.restore();
}
/* a siding: a short spur of rail under the track's tail where the oldest carriage rolls off */
export function siding(c, W, H, k){
  if (k <= 0) return;
  const u = H / 1080, rail = H * RAIL; c.save(); c.globalAlpha = k;
  c.strokeStyle = color('toy.steel'); c.lineWidth = 7 * u; c.lineCap = 'round';
  for (const o of [0, 14]){ c.beginPath(); c.moveTo(W * 0.02, rail + (70 + o) * u); c.lineTo(W * 0.3, rail + (70 + o) * u); c.stroke(); }
  c.restore();
}

/* ---------- the cover ---------- */
export function cover(c, W, H, cols = []){
  const L = layout(W, H), u = L.u, rail = L.rail;
  scenery(c, W, H, { t: 0, d: 0 });
  engine(c, L.engineX, rail, u, { flag: cols[2] || null, toot: 1, t: 1 });
  const poses = ['reach', 'jump', 'clap', 'clap'];
  poses.forEach((p, k) => carriage(c, L.slotX(k), rail, u, { pose: p, col: CAR_COLS[k % 3], lit: k === 1 ? 1 : 0, ring: k === 1 ? 0.7 : null, stars: k < 3 ? cols.slice(0, 3 - k).map(col => ({ col })) : [] }));
  return L;
}
export { lettering, cuboFigure };
