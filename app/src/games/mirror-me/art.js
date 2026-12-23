/* Mirror Me: the drawing. An evening garden party (the owner's pick, 2026-12-23): Spring's evening hills, a dark tree at each edge, a string of bulbs, and a little
   wooden stage with an awning and curtains where Cubo dances: at the left when a child plays alone, on the hill in the middle for a group. The children stand on
   the grass along the front. When Cubo freezes he gets a white edge, like a card cut-out, and his shape is a white outline (the ghost) round each child that turns
   gold as they match. Figures are the kit's cube kid, unchanged. Palette by name only (0040). Nothing here reads the camera: it is given angles, places and sizes. */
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
/* Cubo's place on his stage (pod; w: how wide the stage is, base: where its front meets the grass) and a place on the grass for each of n children in view, left to right as they stand. One child: the
   stage left, the child right, the same size. */
export function layout(W, H, n){
  const u = H / 1080, solo = n <= 1, lanes = Math.max(1, n), foot = H * 0.9;
  const torso = (solo ? 170 : lanes === 2 ? 135 : 104) * u, cutTorso = (solo ? 170 : 96) * u;
  const places = Array.from({ length: lanes }, (_, i) => ({ x: solo ? W * 0.75 : W * (0.03 + 0.94 * (i + 0.5) / lanes), foot, torso, top: foot - 3.2 * torso }));
  return { u, solo, pod: { x: W * (solo ? 0.29 : 0.5), y: H * (solo ? 0.86 : 0.56), w: (solo ? 900 : 640) * u, base: H * (solo ? 0.945 : 0.68) }, places, cutTorso };
}

/* ------------------------------------------------------------------------------------------------------------------ the garden */
const BULBS = 20, WIRE = (W, H, k) => [W * (0.08 + 0.84 * k), H * (0.125 - 0.015 * k + Math.sin(k * Math.PI) * 0.03)];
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
/* the stage: a plank deck with a row of footlights, a curtain at each side and an awning over it (the painted stage pieces) */
const STAGE = ['stage-floor', 'curtain-side', 'awning-piece'];
function paintStage(c, { x, y, w, base }, H){
  const u = H / 1080, l = x - w / 2, back = y - w * 0.035, front = y + w * 0.05, face = base - front, top = H * 0.185, ah = H * 0.05, cw = w * 0.13, ink = color('shade.ink');
  c.lineWidth = 4 * u; c.strokeStyle = ink; c.lineJoin = 'round';
  c.fillStyle = alpha('shade.ink', 0.25); c.beginPath(); c.ellipse(x, front + face, w * 0.56, w * 0.03, 0, 0, TAU); c.fill();
  if (STAGE.every(aiOn)){
    const cu = pic('curtain-side'), aw = pic('awning-piece'), n = Math.round(w / (ah * 5)), fl = pic('stage-floor');
    for (const side of [-1, 1]){ c.save(); c.translate(x, 0); c.scale(-side, 1); c.drawImage(cu, -w / 2 + w * 0.02, top + ah * 0.5, cw, back - top); c.restore(); }
    c.save(); c.beginPath(); c.moveTo(l + w * 0.03, back); c.lineTo(l + w * 0.97, back); c.lineTo(l + w, front); c.lineTo(l, front); c.closePath(); c.save(); c.clip();
    c.drawImage(fl, 0, fl.height * 0.1, fl.width * 0.5, fl.height * 0.6, l, back, w, front - back); c.restore(); c.stroke(); c.restore();
    for (let k = 0; k < n; k++) c.drawImage(aw, l - w * 0.01 + k * w * 1.02 / n, top, w * 1.02 / n + 1, ah);
  } else { c.fillStyle = color('room.woodLight'); c.fillRect(l, back, w, front - back); }
  c.fillStyle = color('room.wood'); c.beginPath(); c.roundRect(l, front, w, face, [0, 0, 8 * u, 8 * u]); c.fill(); c.stroke();
}
export function garden(c, W, H, pod){
  const paint = (g) => { paintGarden(g, W, H); paintStage(g, pod, H); };
  const cv = sprite(`mirror-me-garden:${W}:${H}:${pod.x}:${pod.w}:${['tree-green', ...STAGE].every(aiOn)}:${themeOn('evening')}`, W, H, paint);
  if (cv) c.drawImage(cv, 0, 0, W, H); else paint(c);
}
/* the footlights along the stage's front: glow 0..1 (the beat), gold for a pose worth two */
export function footlights(c, pod, u, glow, gold){
  const n = 9, y = pod.y + pod.w * 0.0775;
  for (let k = 0; k < n; k++){
    const x = pod.x + (k - (n - 1) / 2) * pod.w * 0.105, r = pod.w * 0.0135, col = gold ? 'ui.gold' : ['thing.scarlet', 'ui.gold', 'thing.teal'][k % 3];
    c.fillStyle = alpha(col, 0.15 + 0.4 * glow); c.beginPath(); c.arc(x, y, r * (1.3 + glow), 0, TAU); c.fill();
    c.fillStyle = color(col, 'light'); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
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
/* the spotlight on Cubo: a soft cone from under the awning, r wide on the stage at (x, y). sway: how far its top leans (px) */
export function spotlight(c, x, y, r, u, sway = 0){
  const w = 720, h = 960, cv = sprite('mirror-me-spot', w, h, g => {
    const R = w * 0.46, by = h - R * 0.17 - 14, s = g.createLinearGradient(0, 0, 0, by); s.addColorStop(0, alpha('ui.gold', 0.42)); s.addColorStop(1, alpha('ui.gold', 0.15));
    g.filter = 'blur(10px)'; g.fillStyle = s; g.beginPath(); g.moveTo(w / 2 - R * 0.32, -20); g.lineTo(w / 2 + R * 0.32, -20); g.lineTo(w / 2 + R, by); g.ellipse(w / 2, by, R, R * 0.17, 0, 0, Math.PI); g.closePath(); g.fill();
    g.fillStyle = alpha('ui.gold', 0.34); g.beginPath(); g.ellipse(w / 2, by, R, R * 0.17, 0, 0, TAU); g.fill();
  });
  if (!cv) return;
  const top = 250 * u; c.save(); c.transform(1, 0, -sway / (y - top), 1, sway * y / (y - top), 0); c.drawImage(cv, x - r / 0.92, top, r * 2 / 0.92, y - top + r * 0.18); c.restore();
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
/* little musical notes floating off a child: the honk of a miss, and dancing along */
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
/* Cubo frozen on his stage, a pink and a green kid copying him, their outlines glowing gold (any shape of tile: wide or square) */
export function coverArt(c, W, H){
  const P = { armL: [-50, -50], armR: [170, 176] }, near = { armL: [-56, -46], armR: [164, 172] }, wide = W / H > 1.3, u = H / 1080, foot = H * 0.95;
  const ct = 150 * u, torso = (wide ? 130 : 100) * u, pod = { x: W / 2, y: H * 0.8, w: 760 * u, base: H * 0.9 };
  garden(c, W, H, pod); bulbs(c, W, H); footlights(c, pod, u, 0.6); spotlight(c, pod.x, pod.y, ct * 1.6, u);
  shade(c, pod.x, pod.y, ct);
  drawCutout(c, bakeCutout(P, ct, PLAYER_COLORS[0]), P, ct, PLAYER_COLORS[0], pod.x, pod.y);      /* (Cubo is the blue one, 0042) */
  for (const [x, col, pose] of [[wide ? 0.17 : 0.15, PLAYER_COLORS[3], near], [wide ? 0.83 : 0.85, PLAYER_COLORS[1], P]]){
    const m = { x: W * x, foot, torso };
    shade(c, m.x, foot, torso); drawGhost(c, bakeGhost(P, torso), m, 1); child(c, m, fullPose(pose), col);
  }
}
