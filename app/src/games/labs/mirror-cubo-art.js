/* Mirror Cubo (LABS): the drawing. A jointed version of the 2D kit's cube character (toolbox/avatar-art.js): a head cube with its tall eyes and soft smile,
   a short boxy torso, and arms and legs of two blocks that share one ink outline, so an elbow or a knee bends without a seam. Unlike the kit's figure
   (which keeps its blocks a fixed length and turns them to point the right way) every joint here is exactly where the tracker says it is: the limbs
   are as long as the player's own limbs look in the picture. The colour of the player's band is on the head, the belt, the wrists and the ankles.
   Palette by name only (0040). Nothing here reads the camera; it is given points. */
import { color, alpha, tone } from '../assets/palette.js';
import { SEEN } from '../../tracking/body-angles.js';

const INK = () => color('shade.ink');
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
export const font = (px, w = 600) => `${w} ${Math.round(px)}px ${FONT}`;

/* a limb of two blocks in one outline: p is a list of points, thickness w */
function limb(c, pts, w, fill, edge, cap = 'round'){
  c.lineCap = cap; c.lineJoin = 'round';
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
  c.strokeStyle = INK(); c.lineWidth = w + edge * 2; c.stroke();
  c.strokeStyle = fill; c.lineWidth = w; c.stroke();
}
const faded = (...p) => p.some(q => q.v < SEEN);

/* Cubo, from the joints cuboJoints made. o: { col (the player's band colour), legs (draw them, default true), fade (the model's unsure of a point: draw that
   limb faint, default true), alpha (the whole figure) } */
export function drawCubo(c, j, o = {}){
  const col = o.col, light = tone(col, 'light'), u = j.u, edge = Math.max(2, u * 0.045);
  const arm = u * 0.34, leg = u * 0.4, fadeOn = o.fade !== false;
  c.save();
  if (o.alpha != null) c.globalAlpha = o.alpha;
  const g0 = c.globalAlpha;
  const part = (weak, fn) => { c.globalAlpha = g0 * (fadeOn && weak ? 0.3 : 1); fn(); c.globalAlpha = g0; };
  /* legs */
  if (o.legs !== false){
    for (const s of ['L', 'R']){
      const h = j['hip' + s], k = j['knee' + s], a = j['ankle' + s];
      part(faded(h, k, a), () => {
        limb(c, [h, k, a], leg, light, edge);
        /* the ankle's band, then a dark shoe pointing the way the toes do */
        const d = unit(k, a), cuffA = { x: a.x - d.x * u * 0.1, y: a.y - d.y * u * 0.1 }, cuffB = { x: a.x - d.x * u * 0.3, y: a.y - d.y * u * 0.3 };
        limb(c, [cuffA, cuffB], leg * 1.02, col, edge, 'butt');
        /* (a shoe points outward and a little down, seen from the front; if the model's toe point is clearly to one side, that way) */
        const toe = j['toe' + s], out = s === 'L' ? -1 : 1, side = toe && toe.v >= SEEN && Math.abs(toe.x - a.x) > u * 0.12 ? Math.sign(toe.x - a.x) : out;
        const f = unit({ x: 0, y: 0 }, { x: side, y: 0.2 });
        limb(c, [{ x: a.x, y: a.y }, { x: a.x + f.x * u * 0.42, y: a.y + f.y * u * 0.42 }], u * 0.26, color('shade.shadow'), edge * 0.8);
      });
    }
  }
  /* the torso: shoulders to hips, a rounded block with a belt across it */
  const lS = j.shoulderL, rS = j.shoulderR, lH = j.hipL, rH = j.hipR;
  part(false, () => {
    const q = [lS, rS, rH, lH];
    c.lineJoin = 'round';
    c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath();
    c.strokeStyle = INK(); c.lineWidth = u * 0.3 + edge * 2; c.stroke();
    c.strokeStyle = light; c.lineWidth = u * 0.3; c.stroke(); c.fillStyle = light; c.fill();
    /* the belt in the band's colour, two thirds of the way down */
    const m = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    limb(c, [m(lS, lH, 0.68), m(rS, rH, 0.68)], u * 0.2, col, edge * 0.8, 'butt');
  });
  /* the arms: shoulder, elbow, wrist, with the wrist's band and a square hand */
  for (const s of ['L', 'R']){
    const sh = j['shoulder' + s], e = j['elbow' + s], w = j['wrist' + s];
    part(faded(sh, e, w), () => {
      limb(c, [sh, e, w], arm, light, edge);
      const d = unit(e, w), cuffA = { x: w.x - d.x * u * 0.06, y: w.y - d.y * u * 0.06 }, cuffB = { x: w.x - d.x * u * 0.24, y: w.y - d.y * u * 0.24 };
      limb(c, [cuffA, cuffB], arm * 1.04, col, edge, 'butt');
      const hand = u * 0.3, hx = w.x + d.x * u * 0.1, hy = w.y + d.y * u * 0.1;
      c.beginPath(); c.roundRect(hx - hand / 2, hy - hand / 2, hand, hand, hand * 0.25);
      c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = INK(); c.lineWidth = edge; c.stroke();
    });
  }
  /* the head: a cube, with the band across the top and the face */
  const hd = j.head, hs = hd.size * 1.5;
  part(hd.v < SEEN, () => {
    c.save(); c.translate(hd.x, hd.y); c.rotate(clampTilt(hd.tilt));
    c.beginPath(); c.roundRect(-hs / 2, -hs / 2, hs, hs, hs * 0.2);
    c.fillStyle = light; c.fill();
    c.save(); c.clip(); c.fillStyle = col; c.fillRect(-hs, -hs * 0.5, hs * 2, hs * 0.2); c.fillStyle = alpha('shade.card', 0.55); c.fillRect(-hs, -hs * 0.5 + hs * 0.2, hs * 2, hs * 0.05); c.restore();
    c.beginPath(); c.roundRect(-hs / 2, -hs / 2, hs, hs, hs * 0.2); c.strokeStyle = INK(); c.lineWidth = edge * 1.2; c.stroke();
    /* the tall oval eyes with their shine, and the soft smile */
    for (const sx of [-1, 1]){
      c.beginPath(); c.ellipse(sx * hs * 0.2, hs * 0.04, hs * 0.07, hs * 0.12, 0, 0, Math.PI * 2); c.fillStyle = INK(); c.fill();
      c.beginPath(); c.arc(sx * hs * 0.2 - hs * 0.02, hs * 0.0, hs * 0.025, 0, Math.PI * 2); c.fillStyle = color('shade.card'); c.fill();
    }
    c.beginPath(); c.arc(0, hs * 0.14, hs * 0.14, Math.PI * 0.15, Math.PI * 0.85); c.strokeStyle = INK(); c.lineWidth = edge; c.lineCap = 'round'; c.stroke();
    c.restore();
  });
  c.restore();
}
const clampTilt = (t) => Math.max(-0.7, Math.min(0.7, t || 0));
function unit(a, b){ const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }

/* The target pose: a flat soft silhouette of the same shape (no face, no edge), to stand behind the player's Cubo. */
export function drawSilhouette(c, j, o = {}){
  const u = j.u, ink = alpha('shade.shadow', o.alpha ?? 0.3);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = ink; c.fillStyle = ink;
  const line = (pts, w) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.lineWidth = w; c.stroke(); };
  for (const s of ['L', 'R']){ line([j['hip' + s], j['knee' + s], j['ankle' + s]], u * 0.46); line([j['shoulder' + s], j['elbow' + s], j['wrist' + s]], u * 0.4); }
  const q = [j.shoulderL, j.shoulderR, j.hipR, j.hipL];
  c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.lineWidth = u * 0.34; c.stroke(); c.fill();
  const hs = j.head.size * 1.5; c.beginPath(); c.roundRect(j.head.x - hs / 2, j.head.y - hs / 2, hs, hs, hs * 0.2); c.fill();
  c.restore();
}

/* The raw skeleton, thin, over Cubo: where the tracker thinks every joint is. A point the model is unsure of is a hollow red ring. */
export const GHOST_BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
export const GHOST_POINTS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
export function drawGhost(c, lm, to, o = {}){
  const P = (i) => { const q = to(lm[i].x, lm[i].y); return { x: q.x, y: q.y, v: lm[i].v ?? lm[i].visibility ?? 1 }; };
  const r = o.r || 5;
  c.save(); c.lineCap = 'round';
  c.lineWidth = Math.max(1.5, r * 0.45);
  for (const [a, b] of GHOST_BONES){
    if (!lm[a] || !lm[b]) continue;
    const p = P(a), q = P(b), weak = Math.min(p.v, q.v) < SEEN;
    c.globalAlpha = weak ? 0.35 : 0.95; c.strokeStyle = weak ? color('touch.cherry') : color('shade.ink');
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke();
  }
  c.globalAlpha = 1;
  for (const i of GHOST_POINTS){
    if (!lm[i]) continue;
    const p = P(i);
    c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2);
    if (p.v >= SEEN){ c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1.5, r * 0.4); c.stroke(); }
    else { c.strokeStyle = color('touch.cherry'); c.lineWidth = Math.max(1.5, r * 0.4); c.stroke(); }
  }
  c.restore();
}

/* a card behind text */
export function card(c, x, y, w, h, o = {}){
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, o.r ?? 14);
  c.fillStyle = alpha('shade.ink', o.a ?? 0.82); c.fill(); c.restore();
}
export function text(c, s, x, y, px, o = {}){
  c.save(); c.font = font(px, o.w || 600); c.fillStyle = o.col || color('shade.card'); c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
  c.fillText(s, x, y); c.restore();
}
/* a confidence as a colour: sure, unsure, not there */
export const visColour = (v) => v >= 0.8 ? color('touch.mint') : v >= SEEN ? color('touch.sunflower') : color('touch.cherry');
