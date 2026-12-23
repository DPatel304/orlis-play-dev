/* Mirror Me: the drawing. An evening garden party (the owner's pick, 2026-12-23): Spring's evening hills, a dark tree at each edge and a string of bulbs between
   them. Everyone stands on the grass: the pose to copy (the leader's cube kid as a white-edged card cut-out) at the left when a child plays alone, on the hill in the
   middle for a group; the children along the front. A spotlight falls on whoever's pose it is. Round each copier the cut-out's shape is a white outline (the ghost)
   that turns gold as they match. Figures are the kit's cube kid, unchanged. Palette by name only (0040). Nothing here reads the camera: it is given angles, places
   and sizes. */
import { color, alpha, PLAYER_COLORS, drawTheme, themeOn, aiOn, pic, sprite, CubeKid } from '../../../kit/index.js';
const { kidBody, REACH, drawKid } = CubeKid;
import { fullPose } from './round.js';

const TAU = Math.PI * 2;

const scratch = (w, h) => {
  try {
    const cw = Math.max(1, Math.ceil(w)), ch = Math.max(1, Math.ceil(h));
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch)
             : (typeof document !== 'undefined' && document.createElement) ? Object.assign(document.createElement('canvas'), { width: cw, height: ch }) : null;
    const g = cv && cv.getContext && cv.getContext('2d');
    return g ? { cv, g } : null;
  } catch (e){ return null; }
};

/* ------------------------------------------------------------------------------------------------------------------ where things go */
/* The pose to copy (pod) and a place on the grass for each of n children in view, left to right as they stand. One child: the pose left, the child right, the same size. */
export function layout(W, H, n){
  const u = H / 1080, solo = n <= 1, lanes = Math.max(1, n), foot = H * 0.9;
  const torso = (solo ? 190 : lanes === 2 ? 135 : 104) * u, cutTorso = solo ? torso : 104 * u;
  const places = Array.from({ length: lanes }, (_, i) => ({ x: solo ? W * 0.72 : W * (0.03 + 0.94 * (i + 0.5) / lanes), foot, torso, top: foot - 3.2 * torso }));
  return { u, solo, pod: { x: W * (solo ? 0.28 : 0.5), y: solo ? foot : H * 0.57 }, places, cutTorso };
}

/* ------------------------------------------------------------------------------------------------------------------ the garden */
const BULBS = 20, WIRE = (W, H, k) => [W * (0.08 + 0.84 * k), H * (0.19 - 0.02 * k + Math.sin(k * Math.PI) * 0.035)];
function paintGarden(c, W, H){
  if (!drawTheme(c, W, H, 'evening')){
    const g = c.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, color('night.dusk')); g.addColorStop(1, color('dusk.rose'));
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = color('night.hills'); c.fillRect(0, H * 0.55, W, H);
  }
  /* the tree at each edge, in the evening's light */
  const tree = aiOn('tree-green') && pic('tree-green'), dusk = tree && scratch(tree.width, tree.height);
  if (dusk){
    dusk.g.drawImage(tree, 0, 0); dusk.g.globalCompositeOperation = 'source-atop'; dusk.g.fillStyle = alpha('dusk.deep', 0.5); dusk.g.fillRect(0, 0, tree.width, tree.height);
    for (const [x, h] of [[-0.005, 0.8], [1.005, 0.86]]){ const w = h * H * tree.width / tree.height; c.drawImage(dusk.cv, x * W - w / 2, (0.86 - h) * H, w, h * H); }
  }
  c.strokeStyle = color('shade.ink'); c.lineWidth = H * 0.0037; c.beginPath(); for (let k = 0; k <= 40; k++) c.lineTo(...WIRE(W, H, k / 40)); c.stroke();
}
export function garden(c, W, H){
  const cv = sprite(`mirror-me-garden:${W}:${H}:${themeOn('evening')}:${aiOn('tree-green')}`, W, H, g => paintGarden(g, W, H));
  if (cv) c.drawImage(cv, 0, 0, W, H); else paintGarden(c, W, H);
}
/* the bulbs on the string; share: how many are lit (0..1: the time left to copy) */
export function bulbs(c, W, H, share = 1){
  const u = H / 1080, r = 62 * u, glow = sprite(`mirror-me-bulb:${H}`, r * 2, r * 2, g => {
    const s = g.createRadialGradient(r, r, 0, r, r, r); s.addColorStop(0, alpha('ui.gold', 0.6)); s.addColorStop(1, alpha('ui.gold', 0)); g.fillStyle = s; g.fillRect(0, 0, r * 2, r * 2);
  });
  for (let k = 1; k < BULBS; k++){
    const [x, y] = WIRE(W, H, k / BULBS), on = k <= share * (BULBS - 1) + 1e-6;
    if (on && glow) c.drawImage(glow, x - r, y + 14 * u - r);
    c.fillStyle = on ? color('ui.gold', 'light') : color('shade.inkSoft'); c.beginPath(); c.ellipse(x, y + 15 * u, 11 * u, 14 * u, 0, 0, TAU); c.fill();
  }
}
/* the spotlight on whoever's pose it is: a soft cone from above, r wide on the grass at (x, y) */
export function spotlight(c, x, y, r, u){
  const w = 720, h = 960, cv = sprite('mirror-me-spot', w, h, g => {
    const R = w * 0.46, by = h - R * 0.17 - 14, s = g.createLinearGradient(0, 0, 0, by); s.addColorStop(0, alpha('ui.gold', 0.42)); s.addColorStop(1, alpha('ui.gold', 0.15));
    g.filter = 'blur(10px)'; g.fillStyle = s; g.beginPath(); g.moveTo(w / 2 - R * 0.32, -20); g.lineTo(w / 2 + R * 0.32, -20); g.lineTo(w / 2 + R, by); g.ellipse(w / 2, by, R, R * 0.17, 0, 0, Math.PI); g.closePath(); g.fill();
    g.fillStyle = alpha('ui.gold', 0.34); g.beginPath(); g.ellipse(w / 2, by, R, R * 0.17, 0, 0, TAU); g.fill();
  });
  if (cv) c.drawImage(cv, x - r / 0.92, 0, r * 2 / 0.92, y + r * 0.2 + 14 * u);
}
const shade = (c, x, y, T) => { c.fillStyle = alpha('shade.ink', 0.22); c.beginPath(); c.ellipse(x, y + T * 0.12, T * 0.95, T * 0.14, 0, 0, TAU); c.fill(); };

/* a child on the grass at place m: angles to draw with, the player's colour; o: { squash (0..1: the funhouse squash after a miss), wobble (0..1: wavy all over), t } */
export function child(c, m, ang, col, o = {}){
  c.save();
  let sx = 1, sy = 1;
  if (o.squash > 0){ const q = Math.sin(o.squash * Math.PI); sx = 1 + 0.45 * q; sy = 1 - 0.34 * q; }
  if (o.wobble > 0){ const q = Math.sin((o.t || 0) * 5 + m.x) * o.wobble; sx *= 1 + q * 0.2; sy *= 1 - q * 0.16; }
  if (sx !== 1 || sy !== 1){ c.translate(m.x, m.foot); c.scale(sx, sy); if (o.wobble > 0) c.transform(1, 0, Math.sin((o.t || 0) * 3.3) * 0.12 * o.wobble, 1, 0, 0); c.translate(-m.x, -m.foot); }
  drawKid(c, kidBody(ang, m.torso, m.x, m.foot), col);
  c.restore();
}
export { shade };

/* ------------------------------------------------------------------------------------------------------------------ the cut-out and the ghost */
/* A pose baked once (per turn and size): the figure alone, then a card cut-out of it and the hollow ghost outline. null where there is no canvas (tests). */
function bakeFigure(pose, torso, col){
  const w = torso * (REACH.across + 1.8), h = torso * (REACH.up + 1.4), s = scratch(w, h);
  if (!s) return null;
  const foot = h - torso * 0.5;
  drawKid(s.g, kidBody(fullPose(pose), torso, w / 2, foot), col);
  return { cv: s.cv, w, h, foot };
}
function tinted(src, fill){
  const s = scratch(src.width, src.height); if (!s) return null;
  s.g.drawImage(src, 0, 0); s.g.globalCompositeOperation = 'source-in'; s.g.fillStyle = fill; s.g.fillRect(0, 0, src.width, src.height);
  return s.cv;
}
function grown(src, r, fill){
  const s = scratch(src.width, src.height), sil = tinted(src, fill); if (!s || !sil) return null;
  for (let k = 0; k < 20; k++){ const a = k / 20 * TAU; s.g.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r); }
  s.g.drawImage(sil, 0, 0);
  return s.cv;
}
/* edge: the card's colour (gold when a copy is worth two) */
export function bakeCutout(pose, torso, col, edge = 'earth.snow'){
  const f = bakeFigure(pose, torso, col); if (!f) return null;
  const s = scratch(f.w, f.h); if (!s) return null;
  const ink = grown(f.cv, torso * 0.16 + 3, color('shade.ink')), card = grown(f.cv, torso * 0.16, color(edge));
  if (ink) s.g.drawImage(ink, 0, 0); if (card) s.g.drawImage(card, 0, 0); s.g.drawImage(f.cv, 0, 0);
  return { cv: s.cv, w: f.w, h: f.h, foot: f.foot, pose, torso, col };
}
export function bakeGhost(pose, torso){
  const f = bakeFigure(pose, torso, color('earth.snow')); if (!f) return null;
  const hollow = (fill) => { const r = grown(f.cv, torso * 0.07, fill); if (!r) return null; const g = r.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.drawImage(f.cv, 0, 0); return r; };
  return { fill: tinted(f.cv, color('earth.snow')), gfill: tinted(f.cv, color('ui.gold', 'light')), ring: hollow(color('earth.snow')), gring: hollow(color('ui.gold')), w: f.w, h: f.h, foot: f.foot, pose, torso };
}
/* the cut-out with its feet at (x, footY); a soft shadow; pop: 0..1 grows in. Without a bake: the figure drawn plainly. */
export function drawCutout(c, b, pose, torso, col, x, footY, o = {}){
  c.save();
  const pop = o.pop == null ? 1 : o.pop, s = pop < 1 ? 0.6 + 0.4 * pop + Math.sin(pop * Math.PI) * 0.15 : 1;
  c.translate(x, footY); if (s !== 1) c.scale(s, s); if (o.alpha != null) c.globalAlpha *= o.alpha;
  if (b){ c.shadowColor = alpha('shade.ink', 0.3); c.shadowBlur = torso * 0.3; c.shadowOffsetY = torso * 0.12; c.drawImage(b.cv, -b.w / 2, -b.foot); }
  else drawKid(c, kidBody(fullPose(pose), torso, 0, 0), col);
  c.restore();
}
/* the ghost round a child at place m: glow 0..1 (gold past a half) */
export function drawGhost(c, b, m, glow){
  if (!b) return;
  const x = m.x - b.w / 2, y = m.foot - b.foot, gold = glow > 0.5;
  c.save();
  c.globalAlpha = 0.3 + glow * 0.25; const f = gold ? b.gfill : b.fill; if (f) c.drawImage(f, x, y);
  c.globalAlpha = 0.95; if (gold){ c.shadowColor = color('ui.gold'); c.shadowBlur = m.torso * 0.5 * glow; }
  const r = gold ? b.gring : b.ring; if (r){ c.drawImage(r, x, y); if (gold) c.drawImage(r, x, y); }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ bits */
export function sparkle(c, x, y, r, col = color('earth.snow')){
  c.fillStyle = col; c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k / 8 * TAU, R = k % 2 ? r * 0.22 : r; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
  c.closePath(); c.fill();
}
export function crown(c, x, y, s, u){
  c.save(); c.fillStyle = color('ui.gold'); c.strokeStyle = color('shade.ink'); c.lineWidth = 5 * u; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - s, y + s * 0.5); c.lineTo(x - s, y - s * 0.4); c.lineTo(x - s * 0.5, y + s * 0.05); c.lineTo(x, y - s * 0.6); c.lineTo(x + s * 0.5, y + s * 0.05); c.lineTo(x + s, y - s * 0.4); c.lineTo(x + s, y + s * 0.5); c.closePath(); c.fill(); c.stroke();
  for (const dx of [-s, 0, s]){ c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + dx, y - (dx ? s * 0.4 : s * 0.6) - 8 * u, 8 * u, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
/* the flash of a snap: a white burst with rays, k 1 -> 0 */
export function flash(c, x, y, R, k){
  if (k <= 0) return;
  c.save(); c.globalAlpha = Math.min(1, k * 1.4);
  const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, alpha('earth.snow', 0.95)); g.addColorStop(0.35, alpha('earth.snow', 0.5)); g.addColorStop(1, alpha('earth.snow', 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.strokeStyle = color('earth.snow'); c.lineWidth = R * 0.03; c.lineCap = 'round';
  const a0 = R * (0.5 + (1 - k) * 0.25), a1 = a0 + R * 0.16;
  for (let q = 0; q < 10; q++){ const a = q / 10 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * a0, y + Math.sin(a) * a0); c.lineTo(x + Math.cos(a) * a1, y + Math.sin(a) * a1); c.stroke(); }
  c.restore();
}
/* little musical notes over a squashed child (the honk) */
export function notes(c, x, y, s, k){
  if (k <= 0) return;
  c.save(); c.globalAlpha = Math.min(1, k * 2); c.fillStyle = color('shade.ink'); c.strokeStyle = color('shade.ink'); c.lineWidth = s * 0.12;
  for (const [dx, dy] of [[0, 0], [-s * 0.9, -s * 0.6]]){
    const nx = x + dx, ny = y + dy - (1 - k) * s;
    c.beginPath(); c.ellipse(nx, ny, s * 0.28, s * 0.2, -0.4, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(nx + s * 0.24, ny); c.lineTo(nx + s * 0.24, ny - s * 0.9); c.lineTo(nx + s * 0.55, ny - s * 0.7); c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------------------------------------------------------------ the cover */
/* Cubo's cut-out in the spotlight, a pink and a green kid copying him, their outlines glowing gold (any shape of tile: wide or square) */
export function coverArt(c, W, H){
  const P = { armL: [-50, -50], armR: [170, 176] }, near = { armL: [-56, -46], armR: [164, 172] }, wide = W / H > 1.3, u = H / 1080, foot = H * 0.93;
  garden(c, W, H); bulbs(c, W, H);
  const ct = (wide ? 170 : 150) * u, torso = (wide ? 140 : 105) * u;
  spotlight(c, W / 2, foot, ct * 1.7, u);
  for (const [x, col, pose] of [[wide ? 0.2 : 0.17, PLAYER_COLORS[3], near], [wide ? 0.8 : 0.83, PLAYER_COLORS[1], P]]){
    const m = { x: W * x, foot, torso };
    shade(c, m.x, foot, torso); drawGhost(c, bakeGhost(P, torso), m, 1); child(c, m, fullPose(pose), col);
  }
  shade(c, W / 2, foot, ct);
  drawCutout(c, bakeCutout(P, ct, PLAYER_COLORS[0]), P, ct, PLAYER_COLORS[0], W / 2, foot);      /* (Cubo is the blue one, 0042) */
}
