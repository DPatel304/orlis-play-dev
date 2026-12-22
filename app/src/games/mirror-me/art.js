/* Mirror Me (LABS): the drawing. A sunny fairground mirror show (the 2D kit, 0074/0076): sky and soft hills through the tent's open front, a scarlet and white
   awning along the top with fairy bulbs under it, teal and white side drapes, a wooden stage floor. Along the bottom, one tall arched mirror for each child
   (frames in the object colours, 0078/0111; gold bulbs round them; gold all over on a golden turn). Top centre (left of the one big mirror when a child plays
   alone), a little podium where the pose to copy stands as a cardboard cut-out: the leader's cube kid with a thick white card edge. In each copier's mirror the
   cut-out's shape is a white outline (the ghost) that turns gold as they match. Figures are Strike a Pose's own kidBody and drawKid, unchanged.
   Palette by name only (0040). Nothing here reads the camera: it is given angles, places and sizes. */
import { color, alpha, OBJECT, PLAYER_COLORS, drawTheme, themeOn, aiOn, pic } from '../../../kit/index.js';
import { CubeKid } from '../../../kit/index.js';
const { kidBody, REACH, drawKid, star } = CubeKid;
import { fullPose } from './round.js';

const TAU = Math.PI * 2;
export const FLOOR_Y = 0.83;                       /* the back of the stage (a share of the height) */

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
/* The podium and the mirrors for n lanes (n children in view, left to right as they stand). One child: the podium left, one big mirror right. */
export function layout(W, H, n){
  const u = H / 1080, solo = n <= 1;
  const pod = solo ? { x: W * 0.3, y: H * 0.8, r: 160 * u } : { x: W / 2, y: H * (n === 3 ? 0.39 : 0.45), r: 150 * u };   /* (three: clear of the middle mirror's top) */
  const mirrors = [];
  const lanes = Math.max(1, n);
  for (let i = 0; i < lanes; i++){
    let x, w, top;
    if (solo){ x = W * 0.68; w = Math.min(W * 0.36, 640 * u); top = H * 0.2; }
    else { const laneW = (W * 0.9) / lanes; x = W * 0.05 + laneW * (i + 0.5); w = Math.min(laneW * 0.84, 520 * u); top = H * 0.5; }
    const bottom = H * (solo ? 0.9 : 0.93), h = bottom - top;
    const torso = Math.min((w - 70 * u) / (REACH.across + 0.3), (h - 90 * u) / (REACH.up + 0.45));
    mirrors.push({ x, w, top, bottom, h, torso, foot: bottom - 26 * u - torso * 0.22, frame: OBJECT[[1, 0, 2, 3][i % 4]] });
  }
  /* the cut-out's size: it must fit between the awning and the podium */
  const cutTorso = solo ? 120 * u : Math.min(76 * u, (pod.y - H * 0.13) / (REACH.up + 0.25));
  return { u, solo, pod, mirrors, cutTorso };
}

/* ------------------------------------------------------------------------------------------------------------------ the show */
function cloud(c, x, y, s){
  c.fillStyle = color('earth.snow');
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.75], [-0.85, 0.2, 0.7], [0.35, -0.45, 0.7]]){ c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); }
  c.beginPath(); c.roundRect(x - 1.3 * s, y + 0.05 * s, 2.9 * s, 0.85 * s, 0.42 * s); c.fill();
}
function paintStage(c, W, H){
  const fy = H * FLOOR_Y;
  /* behind the stage, Spring in the evening when its pictures are here (ui/themes.js PLACES): its sky,
     clouds, hills and trees, scaled so its middle hills meet the stage floor; else the code sky and hills */
  c.save(); c.beginPath(); c.rect(0, 0, W, fy); c.clip();
  const spring = drawTheme(c, W, fy / 0.86, 'evening');
  c.restore();
  if (!spring){
  const g = c.createLinearGradient(0, 0, 0, fy);
  g.addColorStop(0, color('sky.high')); g.addColorStop(0.75, color('sky.low')); g.addColorStop(1, color('sky.horizon'));
  c.fillStyle = g; c.fillRect(0, 0, W, fy);
  const sun = c.createRadialGradient(W * 0.1, H * 0.16, 0, W * 0.1, H * 0.16, H * 0.3);
  sun.addColorStop(0, alpha('sky.sunGlow', 0.9)); sun.addColorStop(0.3, alpha('sky.sun', 0.5)); sun.addColorStop(1, alpha('sky.sun', 0));
  c.fillStyle = sun; c.fillRect(0, 0, W * 0.5, H * 0.6);
  c.fillStyle = color('sky.sun'); c.beginPath(); c.arc(W * 0.1, H * 0.16, H * 0.055, 0, TAU); c.fill();
  cloud(c, W * 0.3, H * 0.2, H * 0.03); cloud(c, W * 0.7, H * 0.16, H * 0.034); cloud(c, W * 0.9, H * 0.3, H * 0.026);
  c.fillStyle = color('meadow.far'); c.beginPath(); c.moveTo(0, fy - H * 0.09);
  c.bezierCurveTo(W * 0.3, fy - H * 0.18, W * 0.55, fy - H * 0.06, W * 0.75, fy - H * 0.13); c.bezierCurveTo(W * 0.88, fy - H * 0.17, W * 0.95, fy - H * 0.1, W, fy - H * 0.11);
  c.lineTo(W, fy); c.lineTo(0, fy); c.fill();
  c.fillStyle = color('meadow.soft'); c.beginPath(); c.moveTo(0, fy - H * 0.03);
  c.bezierCurveTo(W * 0.25, fy - H * 0.08, W * 0.6, fy, W, fy - H * 0.05); c.lineTo(W, fy); c.lineTo(0, fy); c.fill();
  }
  /* the painted stage set (the owner, 2026-12-12: "Paint the arches too"): one floor strip, one awning piece and one side curtain, repeated or mirrored */
  if (stageOn()){
    const fl = pic('stage-floor'), fh = H - fy + H * 0.01, fw = fh * fl.width / fl.height; for (let x = 0; x < W; x += fw) c.drawImage(fl, x, fy - H * 0.01, fw + 1, fh);
    const cu = pic('curtain-side'), cw = W * 0.12;
    c.drawImage(cu, 0, 0, cw, fy); c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(cu, 0, 0, cw, fy); c.restore();
    const aw = pic('awning-piece'), ah = H * 0.06, aww = ah * aw.width / aw.height * 1.8;   /* (stretched across: wider stripes, like the code awning's) */ for (let x = 0; x < W; x += aww) c.drawImage(aw, x, 0, aww + 1, ah);
    const by = (x) => ah + H * 0.012 + Math.sin(x / W * Math.PI * 8) * H * 0.009;
    c.strokeStyle = color('shade.inkSoft'); c.lineWidth = Math.max(1, H * 0.002); c.beginPath();
    for (let x = 0; x <= W; x += W / 120) c.lineTo(x, by(x)); c.stroke();
    for (let x = W * 0.016; x < W; x += W / 32){ const y = by(x) + H * 0.005; c.fillStyle = alpha('ui.gold', 0.35); c.beginPath(); c.arc(x, y, H * 0.011, 0, TAU); c.fill(); c.fillStyle = color('ui.gold', 'light'); c.beginPath(); c.arc(x, y, H * 0.0055, 0, TAU); c.fill(); }
    return;
  }
  /* the stage boards */
  c.fillStyle = color('room.woodLight'); c.fillRect(0, fy, W, H - fy);
  c.strokeStyle = alpha('room.wood', 0.7); c.lineWidth = Math.max(1, H * 0.003);
  for (let k = -12; k <= 12; k++){ c.beginPath(); c.moveTo(W / 2 + k * W * 0.031, fy); c.lineTo(W / 2 + k * W * 0.135, H); c.stroke(); }
  c.fillStyle = color('room.wood'); c.fillRect(0, fy - H * 0.006, W, H * 0.011);
  /* the side drapes */
  for (const side of [0, 1]){
    c.save(); c.beginPath();
    if (!side){ c.moveTo(0, 0); c.lineTo(W * 0.075, 0); c.quadraticCurveTo(W * 0.05, H * 0.45, W * 0.02, fy); c.lineTo(0, fy); }
    else { c.moveTo(W, 0); c.lineTo(W * 0.925, 0); c.quadraticCurveTo(W * 0.95, H * 0.45, W * 0.98, fy); c.lineTo(W, fy); }
    c.closePath(); c.clip();
    const sw = W * 0.0115;
    for (let k = 0; k < 8; k++){ c.fillStyle = color(k % 2 ? 'earth.snow' : 'thing.teal'); c.fillRect((side ? W * 0.92 : 0) + k * sw, 0, sw + 1, H); }
    c.restore();
  }
  /* the awning: scalloped stripes */
  const vh = H * 0.075, n = 16, sw = W / n;
  for (let k = 0; k < n; k++){
    c.fillStyle = color(k % 2 ? 'earth.snow' : 'thing.scarlet');
    c.beginPath(); c.moveTo(k * sw, 0); c.lineTo(k * sw + sw, 0); c.lineTo(k * sw + sw, vh); c.arc(k * sw + sw / 2, vh, sw / 2, 0, Math.PI); c.closePath(); c.fill();
  }
  /* fairy bulbs under it */
  const by = (x) => vh + sw / 2 + H * 0.017 + Math.sin(x / W * Math.PI * 8) * H * 0.009;
  c.strokeStyle = color('shade.inkSoft'); c.lineWidth = Math.max(1, H * 0.002); c.beginPath();
  for (let x = 0; x <= W; x += W / 120) c.lineTo(x, by(x)); c.stroke();
  for (let x = W * 0.016; x < W; x += W / 32){ const y = by(x) + H * 0.005; c.fillStyle = alpha('ui.gold', 0.35); c.beginPath(); c.arc(x, y, H * 0.011, 0, TAU); c.fill(); c.fillStyle = color('ui.gold', 'light'); c.beginPath(); c.arc(x, y, H * 0.0055, 0, TAU); c.fill(); }
}
export const stageOn = () => aiOn('stage-floor') && aiOn('curtain-side') && aiOn('awning-piece');
let stageCache = null;
export function stage(c, W, H){
  const sp = themeOn('spring') + ':' + stageOn();
  if (!stageCache || stageCache.W !== W || stageCache.H !== H || stageCache.sp !== sp){
    const s = scratch(W, H);
    if (s) paintStage(s.g, W, H);
    stageCache = { W, H, sp, cv: s ? s.cv : null };
  }
  if (stageCache.cv) c.drawImage(stageCache.cv, 0, 0, W, H);
  else paintStage(c, W, H);
}

/* ------------------------------------------------------------------------------------------------------------------ the podium */
/* o: { lit (bulbs lit on its front, 0..5: the time left to copy), gold, spot (a soft spotlight), floor (the stage's height, y: its stand reaches down to it) } */
export function podium(c, pod, u, o = {}){
  const { x, y, r } = pod, ink = color('shade.ink'), d = 34 * u, ry = 26 * u;
  if (o.spot){
    const g = c.createLinearGradient(0, y - 400 * u, 0, y); g.addColorStop(0, alpha('ui.gold', 0)); g.addColorStop(1, alpha('ui.gold', 0.28));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 60 * u, y - 400 * u); c.lineTo(x + 60 * u, y - 400 * u); c.lineTo(x + r * 1.15, y); c.lineTo(x - r * 1.15, y); c.closePath(); c.fill();
  }
  const col = o.gold ? 'ui.gold' : 'thing.orange';
  /* its stand, down to the stage (behind the mirrors) */
  const foot = Math.max(o.floor || 0, y + d);
  c.fillStyle = color('room.wood'); c.strokeStyle = ink; c.lineWidth = 4 * u; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - r * 0.3, y); c.lineTo(x - r * 0.45, foot); c.lineTo(x + r * 0.45, foot); c.lineTo(x + r * 0.3, y); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = color(col, 'shade'); c.beginPath(); c.roundRect(x - r * 0.7, foot - 12 * u, r * 1.4, 34 * u, 12 * u); c.fill(); c.stroke();
  c.fillStyle = color(col, 'shade'); c.beginPath(); c.roundRect(x - r, y, r * 2, d, 14 * u); c.fill();
  c.fillStyle = color(col); c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = ink; c.lineWidth = 4 * u; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r, y + d - 12 * u); c.quadraticCurveTo(x - r, y + d, x - r + 14 * u, y + d); c.lineTo(x + r - 14 * u, y + d); c.quadraticCurveTo(x + r, y + d, x + r, y + d - 12 * u); c.lineTo(x + r, y); c.stroke();
  const lit = o.lit == null ? 5 : o.lit;
  for (let k = 0; k < 5; k++){
    const bx = x - r * 0.72 + k * r * 0.36, bb = y + 17 * u, on = k < lit;
    if (on){ c.fillStyle = alpha('ui.gold', 0.45); c.beginPath(); c.arc(bx, bb, 17 * u, 0, TAU); c.fill(); }
    c.fillStyle = on ? color('ui.gold', 'light') : color('shade.paper'); c.strokeStyle = ink; c.lineWidth = 2.5 * u;
    c.beginPath(); c.arc(bx, bb, 9 * u, 0, TAU); c.fill(); c.stroke();
  }
}

/* ------------------------------------------------------------------------------------------------------------------ the mirrors */
function archPath(c, m, inset = 0){
  const l = m.x - m.w / 2 + inset, r = m.x + m.w / 2 - inset, t = m.top + inset, b = m.bottom - inset, rad = (r - l) / 2;
  c.beginPath(); c.moveTo(l, b); c.lineTo(l, t + rad); c.arc(m.x, t + rad, rad, Math.PI, 0); c.lineTo(r, b); c.closePath();
}
/* A mirror and what is in it. o: { gold, lit (the leader's: a gold glow and a star on top), dim (waiting while someone else leads), wobble (wavy funhouse
   glass, 0..1), shine (0..1, a flash) }. inside(): draws the reflection (clipped to the glass). */
/* the painted arch frame (its see-through middle sits over the glass): drawn in three bands so the round top keeps its shape and only the straight sides
   stretch; ARCH: the picture's opening (left inset, top inset, bottom inset) and where its round top ends, in picture pixels */
export const ARCH = { side: 57, top: 79, bottom: 57, cap: 290 };
function paintedArch(c, m, fw, lit, u){
  const im = pic('mirror-arch'), s = (m.w - 2 * fw) / (im.width - 2 * ARCH.side), w = im.width * s, x = m.x - w / 2, y = m.top + fw - ARCH.top * s;
  const h = (m.h - 2 * fw) + (ARCH.top + ARCH.bottom) * s, cap = ARCH.cap * s, bot = ARCH.bottom * s, mid = Math.max(0, h - cap - bot), ih = im.height;
  c.save(); if (lit){ c.shadowColor = color('ui.gold'); c.shadowBlur = 60 * u; }
  c.drawImage(im, 0, 0, im.width, ARCH.cap, x, y, w, cap);
  c.drawImage(im, 0, ARCH.cap, im.width, ih - ARCH.bottom - ARCH.cap, x, y + cap, w, mid + 0.5);
  c.drawImage(im, 0, ih - ARCH.bottom, im.width, ARCH.bottom, x, y + cap + mid, w, bot);
  c.restore();
}
export function mirror(c, m, u, o, inside){
  c.fillStyle = alpha('shade.shadow', 0.3); c.beginPath(); c.ellipse(m.x, m.bottom + 24 * u, m.w * 0.56, 16 * u, 0, 0, TAU); c.fill();   /* its shadow on the stage */
  const fr = o.gold ? 'ui.gold' : m.frame, fw = 26 * u, ink = color('shade.ink'), painted = !o.gold && aiOn('mirror-arch');
  if (!painted){
  c.save();
  if (o.lit){ c.shadowColor = color('ui.gold'); c.shadowBlur = 60 * u; }
  c.fillStyle = color(fr); archPath(c, m, 0); c.fill();
  c.restore();
  c.strokeStyle = ink; c.lineWidth = 5 * u; archPath(c, m, 0); c.stroke();
  c.fillStyle = color(fr, 'light'); archPath(c, m, 6 * u); c.fill(); c.fillStyle = color(fr); archPath(c, m, 12 * u); c.fill();
  }
  c.save(); archPath(c, m, fw); c.clip();
  const g = c.createLinearGradient(m.x - m.w / 2, m.top, m.x + m.w / 2, m.bottom);
  g.addColorStop(0, color('sky.mist')); g.addColorStop(0.55, color('shade.light')); g.addColorStop(1, color('sky.low', 'light'));
  c.fillStyle = g; c.fillRect(m.x - m.w, m.top, m.w * 2, m.h);
  if (o.wobble > 0){
    c.strokeStyle = alpha('sky.high', 0.25 * o.wobble); c.lineWidth = 10 * u;
    for (let y = m.top; y < m.bottom; y += 40 * u){ c.beginPath(); for (let x = m.x - m.w / 2; x <= m.x + m.w / 2; x += 10 * u) c.lineTo(x, y + Math.sin(x / (30 * u) + y + (o.t || 0) * 4) * 8 * u); c.stroke(); }
  }
  c.fillStyle = alpha('room.wood', 0.25); c.fillRect(m.x - m.w, m.bottom - fw - 40 * u, m.w * 2, 60 * u);
  inside && inside();
  c.fillStyle = alpha('earth.snow', 0.35);
  for (const [a, b, d] of [[0.35, 0.22, 0.08], [0.5, 0.3, 0.03]]){
    c.beginPath(); c.moveTo(m.x - m.w * 0.42, m.top + m.h * a); c.lineTo(m.x - m.w * (0.3 + (a > 0.4 ? -0.08 : 0)), m.top + m.h * b);
    c.lineTo(m.x - m.w * (0.3 + (a > 0.4 ? -0.08 : 0)), m.top + m.h * (b + d)); c.lineTo(m.x - m.w * 0.42, m.top + m.h * (a + d)); c.fill();
  }
  if (o.shine > 0){ c.fillStyle = alpha('earth.snow', 0.85 * o.shine); c.fillRect(m.x - m.w, m.top, m.w * 2, m.h); }
  if (o.dim){ c.fillStyle = alpha('shade.ink', 0.18); c.fillRect(m.x - m.w, m.top, m.w * 2, m.h); }
  c.restore();
  if (painted) paintedArch(c, m, fw, o.lit, u);
  else {
  c.strokeStyle = ink; c.lineWidth = 4 * u; archPath(c, m, fw); c.stroke();
  /* gold bulbs round the frame */
  const rad = m.w / 2 - 13 * u, cy = m.top + m.w / 2;
  c.fillStyle = o.dim ? color('shade.paper') : color('ui.gold', 'light');
  const bulb = (x, y) => { c.beginPath(); c.arc(x, y, 6.5 * u, 0, TAU); c.fill(); };
  for (let y = m.bottom - 40 * u; y > cy; y -= 52 * u){ bulb(m.x - rad, y); bulb(m.x + rad, y); }
  for (let k = 1; k < 10; k++){ const a = Math.PI + k / 10 * Math.PI; bulb(m.x + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  }
  if (o.lit){ c.fillStyle = color('ui.gold'); star(c, m.x, m.top - 8 * u, 44 * u); c.strokeStyle = ink; c.lineWidth = 4 * u; c.lineJoin = 'round'; c.stroke(); }
}

/* a child in a mirror: angles to draw with, the player's colour; o: { squash (0..1: the funhouse squash after a miss), wobble (0..1: wavy funhouse), t } */
export function reflection(c, m, ang, col, o = {}){
  const j = kidBody(ang, m.torso, m.x, m.foot);
  c.save();
  c.fillStyle = alpha('shade.shadow', 0.15); c.beginPath(); c.ellipse(m.x, m.foot + m.torso * 0.12, m.torso * 0.9, m.torso * 0.12, 0, 0, TAU); c.fill();
  let sx = 1, sy = 1;
  if (o.squash > 0){ const q = Math.sin(o.squash * Math.PI) ; sx = 1 + 0.45 * q; sy = 1 - 0.34 * q; }
  if (o.wobble > 0){ sx *= 1 + Math.sin((o.t || 0) * 5 + m.x) * 0.2 * o.wobble; sy *= 1 - Math.sin((o.t || 0) * 5 + m.x) * 0.16 * o.wobble; }
  if (sx !== 1 || sy !== 1){ c.translate(m.x, m.foot); c.scale(sx, sy); if (o.wobble > 0) c.transform(1, 0, Math.sin((o.t || 0) * 3.3) * 0.12 * o.wobble, 1, 0, 0); c.translate(-m.x, -m.foot); }
  drawKid(c, j, col);
  c.restore();
}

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
export function bakeCutout(pose, torso, col){
  const f = bakeFigure(pose, torso, col); if (!f) return null;
  const s = scratch(f.w, f.h); if (!s) return null;
  const ink = grown(f.cv, torso * 0.16 + 3, color('shade.ink')), card = grown(f.cv, torso * 0.16, color('earth.snow'));
  if (ink) s.g.drawImage(ink, 0, 0); if (card) s.g.drawImage(card, 0, 0); s.g.drawImage(f.cv, 0, 0);
  return { cv: s.cv, w: f.w, h: f.h, foot: f.foot, pose, torso, col };
}
export function bakeGhost(pose, torso){
  const f = bakeFigure(pose, torso, color('earth.snow')); if (!f) return null;
  const hollow = (fill) => { const r = grown(f.cv, torso * 0.07, fill); if (!r) return null; const g = r.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.drawImage(f.cv, 0, 0); return r; };
  return { fill: tinted(f.cv, color('earth.snow')), gfill: tinted(f.cv, color('ui.gold', 'light')), ring: hollow(color('earth.snow')), gring: hollow(color('ui.gold')), w: f.w, h: f.h, foot: f.foot, pose, torso };
}
/* the cut-out with its feet at (x, footY); a soft shadow; rot: a tilt; pop: 0..1 grows in. Without a bake: the figure drawn plainly. */
export function drawCutout(c, b, pose, torso, col, x, footY, o = {}){
  c.save();
  const pop = o.pop == null ? 1 : o.pop, s = pop < 1 ? 0.6 + 0.4 * pop + Math.sin(pop * Math.PI) * 0.15 : 1;
  c.translate(x, footY); if (o.rot) c.rotate(o.rot); if (s !== 1) c.scale(s, s); if (o.alpha != null) c.globalAlpha *= o.alpha;
  if (b){ c.shadowColor = alpha('shade.ink', 0.3); c.shadowBlur = torso * 0.3; c.shadowOffsetY = torso * 0.12; c.drawImage(b.cv, -b.w / 2, -b.foot); }
  else drawKid(c, kidBody(fullPose(pose), torso, 0, 0), col);
  c.restore();
}
/* the ghost in a mirror: glow 0..1 (gold past a half) */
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
/* little musical notes over a squashed mirror (the honk) */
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

/* the picture ideas (in a thought bubble over the leader's mirror) */
const ICON = {
  teapot(c, s){ c.fillStyle = color('thing.teal');
    c.beginPath(); c.ellipse(0, 0.1 * s, 0.5 * s, 0.4 * s, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(0.43 * s, 0); c.quadraticCurveTo(0.73 * s, -0.07 * s, 0.77 * s, -0.37 * s); c.lineTo(0.67 * s, -0.37 * s); c.quadraticCurveTo(0.6 * s, -0.13 * s, 0.4 * s, 0.17 * s); c.fill(); c.stroke();
    c.save(); c.lineWidth *= 1.8; c.beginPath(); c.arc(-0.53 * s, 0.1 * s, 0.22 * s, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.restore();
    c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.roundRect(-0.23 * s, -0.43 * s, 0.46 * s, 0.17 * s, 0.08 * s); c.fill(); c.stroke(); },
  rocket(c, s){ c.fillStyle = color('earth.snow');
    c.beginPath(); c.moveTo(0, -0.7 * s); c.quadraticCurveTo(0.32 * s, -0.35 * s, 0.25 * s, 0.35 * s); c.lineTo(-0.25 * s, 0.35 * s); c.quadraticCurveTo(-0.32 * s, -0.35 * s, 0, -0.7 * s); c.fill(); c.stroke();
    c.fillStyle = color('thing.scarlet'); for (const sx of [-1, 1]){ c.beginPath(); c.moveTo(sx * 0.24 * s, 0.05 * s); c.lineTo(sx * 0.48 * s, 0.45 * s); c.lineTo(sx * 0.22 * s, 0.35 * s); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = color('thing.teal'); c.beginPath(); c.arc(0, -0.2 * s, 0.12 * s, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(-0.15 * s, 0.4 * s); c.lineTo(0, 0.72 * s); c.lineTo(0.15 * s, 0.4 * s); c.closePath(); c.fill(); },
  star(c, s){ c.fillStyle = color('ui.gold'); star(c, 0, 0.03 * s, 0.62 * s); c.stroke(); },
  robot(c, s){ c.fillStyle = color('toy.steel');
    c.beginPath(); c.roundRect(-0.4 * s, -0.42 * s, 0.8 * s, 0.68 * s, 0.12 * s); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(0, -0.42 * s); c.lineTo(0, -0.62 * s); c.stroke(); c.fillStyle = color('thing.scarlet'); c.beginPath(); c.arc(0, -0.66 * s, 0.07 * s, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = color('shade.ink'); for (const sx of [-1, 1]){ c.beginPath(); c.arc(sx * 0.17 * s, -0.16 * s, 0.07 * s, 0, TAU); c.fill(); }
    c.beginPath(); c.moveTo(-0.18 * s, 0.06 * s); c.lineTo(0.18 * s, 0.06 * s); c.stroke(); },
  flamingo(c, s){ c.fillStyle = color('toy.pink', 'light');
    c.beginPath(); c.ellipse(0.07 * s, -0.03 * s, 0.4 * s, 0.25 * s, -0.2, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-0.23 * s, -0.13 * s); c.quadraticCurveTo(-0.5 * s, -0.5 * s, -0.27 * s, -0.67 * s); c.stroke();
    c.beginPath(); c.arc(-0.23 * s, -0.67 * s, 0.13 * s, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(0.07 * s, 0.2 * s); c.lineTo(0.07 * s, 0.73 * s); c.moveTo(0.17 * s, 0.2 * s); c.lineTo(0.33 * s, 0.4 * s); c.lineTo(0.17 * s, 0.5 * s); c.stroke(); },
  tree(c, s){ c.fillStyle = color('earth.bark'); c.beginPath(); c.roundRect(-0.1 * s, 0.05 * s, 0.2 * s, 0.6 * s, 0.05 * s); c.fill(); c.stroke();
    c.fillStyle = color('meadow.fresh'); for (const [dx, dy, r] of [[0, -0.3, 0.38], [-0.3, -0.05, 0.28], [0.3, -0.05, 0.28]]){ c.beginPath(); c.arc(dx * s, dy * s, r * s, 0, TAU); c.fill(); c.stroke(); } }
};
export function idea(c, id, x, y, r, u, k = 1){
  if (!ICON[id] || k <= 0) return;
  c.save(); c.globalAlpha *= Math.min(1, k); c.translate(x, y); const s = 0.6 + 0.4 * Math.min(1, k); c.scale(s, s);
  c.fillStyle = color('earth.snow'); c.strokeStyle = color('shade.ink'); c.lineWidth = 4 * u; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(-r * 0.94, r * 0.94, r * 0.21, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(-r * 1.3, r * 1.32, r * 0.11, 0, TAU); c.fill(); c.stroke();
  ICON[id](c, r * 0.72);
  c.restore();
}
export const IDEA_ICONS = Object.keys(ICON);

/* ------------------------------------------------------------------------------------------------------------------ the cover */
/* Cubo's cut-out on the podium between two mirrors, a pink and a green kid copying him, their outlines glowing gold (any shape of tile: wide or square) */
export function coverArt(c, W, H){
  const P = { armL: [-50, -50], armR: [170, 176] }, near = { armL: [-56, -46], armR: [164, 172] };
  stage(c, W, H);
  const u = H / 1080, wide = W / H > 1.3;
  const pod = { x: W / 2, y: H * 0.9, r: (wide ? 160 : 130) * u };
  podium(c, pod, u, { spot: true });
  const mw = wide ? 520 * u : W * 0.36;
  for (const [x, col, f, pose] of [[wide ? W * 0.2 : W * 0.19, PLAYER_COLORS[3], 'thing.teal', near], [wide ? W * 0.8 : W * 0.81, PLAYER_COLORS[1], 'thing.orange', P]]){
    const top = H * 0.36, bottom = H * 0.98, h = bottom - top;
    const torso = Math.min((mw - 70 * u) / (REACH.across + 0.3), (h - 90 * u) / (REACH.up + 0.45));
    const m = { x, w: mw, top, bottom, h, torso, foot: bottom - 26 * u - torso * 0.22, frame: f };
    mirror(c, m, u, {}, () => { drawGhost(c, bakeGhost(P, torso), m, 1); reflection(c, m, fullPose(pose), col); });
  }
  const ct = (wide ? 120 : 92) * u;
  drawCutout(c, bakeCutout(P, ct, PLAYER_COLORS[0]), P, ct, PLAYER_COLORS[0], pod.x, pod.y + 6 * u);      /* (Cubo is the blue one, 0042) */
  for (const [x, y] of [[0.36, 0.5], [0.64, 0.46], [0.42, 0.66], [0.58, 0.7]]) sparkle(c, W * x, H * y, 30 * u, color('ui.gold', 'light'));
}
