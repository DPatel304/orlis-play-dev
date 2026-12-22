/* Paint Plane's pieces (the desk set, 0133, moved up into the clouds, 0214): each child's own Cubo flies face down, arms spread like a little plane, up through a calm sky, and lets
   fat dots of its colour fly; the enemies are erasers in sketch-grey that burst into their colours and smile when painted; the boss is the Eraser King. Every colour by palette
   name (a sketch-grey thing is dull() of its painted colour); player colours only on the players' things. Sizes are pixels; the edge width follows the picture's height
   (unit(H), set by the sky each frame). */
import { color, alpha } from '../../../kit/index.js';
import { dull } from './art.js';
import { aiOn, pic, drawPic, body, litCloud } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
let UH = 1080;
export const unit = (H) => { UH = H; };
const INK = () => color('shade.ink');
const edge = (c, w = 1) => { c.strokeStyle = INK(); c.lineWidth = Math.max(1, UH * 0.0032 * w); c.lineJoin = 'round'; c.lineCap = 'round'; };
const fillEdge = (c, f, w) => { c.fillStyle = f; c.fill(); edge(c, w); c.stroke(); };
const rrect = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
/* a thing's colour: its own when painted, its own grey before */
const P = (name, painted, t) => painted ? color(name, t) : dull(name, t);

/* ---------- faces ---------- */
function face(c, x, y, s, mood){
  c.fillStyle = INK();
  if (mood === 'happy'){
    edge(c, 0.9);
    for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.32, y, s * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    c.beginPath(); c.arc(x, y + s * 0.18, s * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.fillStyle = alpha('touch.bubblegum', 0.5); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * s * 0.5, y + s * 0.15, s * 0.11, s * 0.07, 0, 0, TAU); c.fill(); }
    return;
  }
  for (const d of [-1, 1]){ c.beginPath(); c.ellipse(x + d * s * 0.3, y, s * 0.09, s * 0.12, 0, 0, TAU); c.fill(); }
  edge(c, 0.8);
  if (mood === 'grump'){
    for (const d of [-1, 1]){ c.beginPath(); c.moveTo(x + d * s * 0.45, y - s * 0.22); c.lineTo(x + d * s * 0.15, y - s * 0.15); c.stroke(); }
    c.beginPath(); c.arc(x, y + s * 0.35, s * 0.15, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
  } else { c.beginPath(); c.moveTo(x - s * 0.2, y + s * 0.22); c.quadraticCurveTo(x, y + s * 0.38, x + s * 0.25, y + s * 0.18); c.stroke(); }
}
const flashOver = (c, f) => { if (f > 0){ c.save(); c.globalAlpha *= Math.min(1, f) * 0.6; c.fillStyle = color('earth.snow'); c.fill(); c.restore(); } };

/* ---------- the players: their own Cubo from above, face down, arms out like a plane ---------- */
/* (x, y) his middle; s his size (he is 1.95 s tall); o: tilt (he banks as he glides), boing (a bump's squash), glow (the Rainbow Burst is ready), charge (0..1, a gold arc over his head), t the clock */
export function flyer(c, x, y, s, look, { tilt = 0, boing = 0, glow = 0, charge = 0, t = 0 } = {}){
  const h = s * 1.95;
  c.save();
  if (charge > 0 && charge < 1){ c.strokeStyle = alpha('ui.gold', 0.85); c.lineWidth = Math.max(2, s * 0.1); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, s * 1.2, Math.PI, Math.PI * (1 + charge)); c.stroke(); }
  if (glow > 0){ c.globalAlpha = glow * 0.35; c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(x, y, s * 1.15, 0, TAU); c.fill(); c.globalAlpha = 1; }
  c.translate(x, y); c.rotate(tilt); c.scale(1 + boing * 0.2, 1 - boing * 0.2);
  /* the wind off his hands */
  c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = s * 0.06; c.lineCap = 'round';
  for (const d of [-1, 1]) for (const [dx, y0, len] of [[0.82, 0.05, 0.6], [0.64, 0.15, 0.35]]){ const l = s * (len + 0.1 * Math.sin(t * 9 + dx * 9)); c.beginPath(); c.moveTo(d * s * dx, s * y0); c.lineTo(d * s * dx, s * y0 + l); c.stroke(); }
  body(c, 0, h / 2, h, look, t, 'soar', { back: true });
  c.restore();
}
/* his shot: a fat dot of his colour */
export function dot(c, x, y, r, hex){
  c.beginPath(); c.arc(x, y, r, 0, TAU); fillEdge(c, hex, 0.7);
  c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); c.fill();
}
/* ---------- the enemies (painted: their colours and a smile; before: sketch-grey and grumpy) ---------- */
/* ERASER: chunky two-tone block; takes three dots */
export function eraser(c, x, y, s, { painted = false, flash = 0, rot = 0.15, part = 0, gold = false } = {}){
  c.save(); c.translate(x, y); c.rotate(rot);
  const A = gold ? 'ui.gold' : 'toy.pink', B = gold ? 'toy.orange' : 'touch.skyBlue', lit = (k) => gold || painted || part > k;
  rrect(c, -s, -s * 0.55, s * 2, s * 1.1, s * 0.25); c.fillStyle = P(A, lit(0.66)); c.fill();
  c.save(); rrect(c, -s, -s * 0.55, s * 2, s * 1.1, s * 0.25); c.clip(); c.fillStyle = P(B, lit(0.3)); c.fillRect(s * 0.25, -s, s * 2, s * 2); c.restore();
  rrect(c, -s, -s * 0.55, s * 2, s * 1.1, s * 0.25); flashOver(c, flash); edge(c); c.stroke();
  c.beginPath(); c.moveTo(s * 0.25, -s * 0.55); c.lineTo(s * 0.25, s * 0.55); c.stroke();
  c.fillStyle = P('toy.pink', painted, 'light'); for (let k = 0; k < 4; k++){ c.beginPath(); c.arc(-s * 0.9 + k * s * 0.22, s * 0.8 + (k % 2) * s * 0.1, s * 0.06, 0, TAU); c.fill(); }
  face(c, -s * 0.38, -s * 0.05, s * 0.9, painted ? 'happy' : 'grump');
  c.restore();
}
/* PAPER PLANE: a folded dart (gold: the golden one, worth more) */
export function paperPlane(c, x, y, s, { painted = false, flash = 0, rot = 0.4, gold = false } = {}){
  c.save(); c.translate(x, y); c.rotate(rot);
  const a = gold ? 'ui.gold' : 'toy.yellow';
  c.beginPath(); c.moveTo(0, s); c.lineTo(-s * 0.9, -s * 0.8); c.lineTo(0, -s * 0.4); c.closePath(); c.fillStyle = gold && !painted ? color('ui.gold', 'light') : P(a, painted); c.fill(); flashOver(c, flash); edge(c); c.stroke();
  c.beginPath(); c.moveTo(0, s); c.lineTo(s * 0.9, -s * 0.8); c.lineTo(0, -s * 0.4); c.closePath(); c.fillStyle = gold && !painted ? color('ui.gold') : P(a, painted, 'shade'); c.fill(); flashOver(c, flash); edge(c); c.stroke();
  if (!painted && !gold){ c.strokeStyle = alpha('touch.skyBlue', 0.45); c.lineWidth = Math.max(1, UH * 0.0018); for (let k = 1; k < 4; k++){ c.beginPath(); c.moveTo(-s * 0.9 + k * s * 0.15, -s * 0.8 + k * s * 0.05); c.lineTo(-s * 0.2 + k * s * 0.03, -s * 0.5 + k * s * 0.35); c.stroke(); } }
  c.restore();
  face(c, x - s * 0.25, y - s * 0.15, s * 0.7, painted ? 'happy' : 'mischief');
}
/* SCRIBBLE BUG: a tangle of scribble with eyes and wiggly legs */
export function scribbleBug(c, x, y, s, { painted = false, flash = 0, seed = 3, t = 0 } = {}){
  c.save(); c.strokeStyle = P('thing.teal', painted); c.lineWidth = Math.max(1, UH * 0.004); c.lineCap = 'round';
  c.beginPath(); for (let k = 0; k < 40; k++){ const a = k * 0.9 + seed, r = s * (0.45 + 0.4 * hash(k + seed)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85); } c.stroke();
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++){ const wig = Math.sin(t * 14 + k * 2 + d) * s * 0.08; c.beginPath(); c.moveTo(x + d * s * 0.6, y - s * 0.3 + k * s * 0.3); c.quadraticCurveTo(x + d * s * 1.0, y - s * 0.4 + k * s * 0.32 + wig, x + d * s * 1.15, y - s * 0.15 + k * s * 0.32 + wig); c.stroke(); }
  c.restore();
  for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.25, y - s * 0.1, s * 0.22, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); flashOver(c, flash); edge(c, 0.7); c.stroke(); }
  if (painted){ face(c, x, y - s * 0.05, s * 0.9, 'happy'); return; }
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.arc(x + d * s * 0.25 + s * 0.05, y - s * 0.08, s * 0.09, 0, TAU); c.fill(); }
}
/* SHARPENER: a little box sharpener that edges toward the nearest pencil and drops shavings */
export function sharpener(c, x, y, s, { painted = false, flash = 0, part = 0 } = {}){
  rrect(c, x - s * 0.75, y - s * 0.6, s * 1.5, s * 1.2, s * 0.18); c.fillStyle = P('thing.orange', painted || part > 0); c.fill(); flashOver(c, flash); edge(c); c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.75, y + s * 0.3); c.lineTo(x + s * 0.75, y + s * 0.3); edge(c, 0.7); c.stroke();
  c.beginPath(); c.arc(x, y + s * 0.6, s * 0.32, Math.PI, 0); fillEdge(c, P('thing.orange', painted, 'shade'), 0.8);
  c.beginPath(); c.arc(x, y + s * 0.6, s * 0.16, Math.PI, 0); c.fillStyle = INK(); c.fill();
  c.beginPath(); c.rect(x - s * 0.55, y - s * 0.48, s * 0.4, s * 0.2); fillEdge(c, color('toy.steel'), 0.6);
  face(c, x + s * 0.1, y - s * 0.05, s * 0.85, painted ? 'happy' : 'grump');
}
/* the enemies' shots: an eraser crumb (a little grey-pink rubbed-off curl) and its puff when it lands */
export function crumb(c, x, y, r){
  c.beginPath(); c.moveTo(x - r, y - r * 0.2); c.quadraticCurveTo(x - r * 0.3, y - r * 1.2, x + r * 0.5, y - r * 0.7); c.quadraticCurveTo(x + r * 1.2, y - r * 0.1, x + r * 0.6, y + r * 0.6); c.quadraticCurveTo(x - r * 0.2, y + r * 1.1, x - r, y - r * 0.2); c.closePath();
  c.fillStyle = dull('toy.pink'); c.fill(); edge(c, 0.7); c.stroke();
  c.fillStyle = dull('toy.pink', 'light'); c.beginPath(); c.arc(x - r * 0.25, y - r * 0.3, r * 0.25, 0, TAU); c.fill();
}
export function crumbPuff(c, x, y, r, u){
  c.save(); c.globalAlpha *= 1 - u; c.fillStyle = dull('toy.pink');
  for (let k = 0; k < 5; k++){ const a = k / 5 * TAU + 0.4; c.beginPath(); c.arc(x + Math.cos(a) * r * (0.5 + u * 1.6), y + Math.sin(a) * r * (0.5 + u * 1.6), r * 0.3 * (1 - u * 0.5), 0, TAU); c.fill(); }
  c.restore();
}

/* a shot eraser: a puff of its rubbed-off bits flying out (in its colours) as it vanishes */
export function eraserPoof(c, x, y, r, u, gold = false){
  c.save(); c.globalAlpha *= Math.max(0, 1 - u);
  for (let k = 0; k < 10; k++){
    const a = k / 10 * TAU + 0.3, d = r * (0.3 + u * 1.8 * (0.7 + hash(k) * 0.6)), q = r * 0.16 * (1 - u * 0.6);
    c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); c.rotate(a + u * 4);
    rrect(c, -q, -q * 0.6, q * 2, q * 1.2, q * 0.4); c.fillStyle = color(gold ? (k % 2 ? 'ui.gold' : 'toy.orange') : (k % 2 ? 'toy.pink' : 'touch.skyBlue')); c.fill();
    c.restore();
  }
  c.restore();
}

/* ---------- the boss: the Eraser King (a giant eraser with a paper crown; painted, pink and blue with a gold crown) ---------- */
export function eraserKing(c, x, y, s, { painted = 0, mood = 0, giggle = 0, flash = 0, t = 0, crown = true } = {}){
  const p = painted >= 1, wob = Math.sin(t * 2) * 0.04 + giggle * Math.sin(t * 30) * 0.05;
  eraser(c, x, y, s * 0.75, { painted: p, flash, rot: wob, part: painted });
  if (!crown) return;
  c.save(); c.translate(x, y); c.rotate(wob);
  c.beginPath(); c.moveTo(-s * 0.5, -s * 0.38); c.lineTo(-s * 0.55, -s * 0.75); c.lineTo(-s * 0.3, -s * 0.55); c.lineTo(0, -s * 0.85); c.lineTo(s * 0.3, -s * 0.55); c.lineTo(s * 0.55, -s * 0.75); c.lineTo(s * 0.5, -s * 0.38); c.closePath();
  fillEdge(c, P('ui.gold', painted > 0.5));
  for (const k of [-0.55, 0, 0.55]){ c.beginPath(); c.arc(k * s, -s * (k ? 0.77 : 0.88), s * 0.05, 0, TAU); fillEdge(c, P('toy.red', painted > 0.8), 0.6); }
  if (mood > 0.5 && !p){ c.strokeStyle = INK(); c.lineWidth = Math.max(1, UH * 0.003); c.beginPath(); c.arc(-s * 0.28, s * 0.22, s * 0.1, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  c.restore();
}

/* ---------- the gifts: a crayon star (triple) and a rainbow paint drop (a buddy pencil) ---------- */
export function crayonStar(c, x, y, r, rot = 0){
  c.beginPath(); for (let k = 0; k < 10; k++){ const a = rot - Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); fillEdge(c, color('ui.gold'), 1);
  c.save(); c.clip(); c.strokeStyle = alpha('toy.orange', 0.5); c.lineWidth = Math.max(1, UH * 0.003); for (let k = -r; k < r; k += r * 0.18){ c.beginPath(); c.moveTo(x + k, y - r); c.lineTo(x + k + r * 0.4, y + r); c.stroke(); } c.restore();
  face(c, x, y + r * 0.05, r * 0.7, 'happy');
}

/* ---------- the power-up (owner: "simpler and more obvious"; decision 0134): a green
   circle with a white up-arrow in a soft gold glow, and three sparkles turning round it. No enemy is round, green or glowing. ---------- */
function sparkle(c, x, y, s){ c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? s * 0.3 : s; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); c.strokeStyle = color('ui.gold'); c.lineWidth = Math.max(1, s * 0.15); c.stroke(); }
function arrowUp(c, x, y, s){ c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.8, y - s * 0.1); c.lineTo(x + s * 0.32, y - s * 0.1); c.lineTo(x + s * 0.32, y + s * 0.85); c.lineTo(x - s * 0.32, y + s * 0.85); c.lineTo(x - s * 0.32, y - s * 0.1); c.lineTo(x - s * 0.8, y - s * 0.1); c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); edge(c, 1.1); c.stroke(); }
export function powerUp(c, x, y, r, kind, t = 0){
  const glow = 1 + Math.sin(t * 4) * 0.06;
  c.beginPath(); c.arc(x, y, r * 1.45 * glow, 0, TAU); c.fillStyle = alpha('ui.gold', 0.25); c.fill();
  c.beginPath(); c.arc(x, y, r * 1.2 * glow, 0, TAU); c.fillStyle = alpha('ui.gold', 0.35); c.fill();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color('touch.mint'); c.fill(); edge(c, 1.4); c.stroke();
  arrowUp(c, x, y + r * 0.05, r * 0.62);
  for (const [a, d, q] of [[0.4, 1.5, 0.2], [2.6, 1.55, 0.15], [4.3, 1.45, 0.17]]) sparkle(c, x + Math.cos(a + t) * r * d, y + Math.sin(a + t) * r * d, r * q);
}
/* the child's power step: 1, 2 or 3 little gold pips under it (none before the first power-up) */
export function pips(c, x, y, n, s){
  if (!n) return;
  for (let k = 0; k < 3; k++){ c.beginPath(); c.arc(x + (k - 1) * s * 0.5, y, s * 0.16, 0, TAU); c.fillStyle = k < n ? color('ui.gold') : alpha('shade.mid', 0.25); c.fill(); if (k < n){ edge(c, 0.6); c.stroke(); } }
}

/* ---------- the sky: calm and blue, two layers of painted clouds sliding down (0214). wy: how far up they have flown, in picture heights ----------
   The near clouds keep to the edges and the far ones, smaller and fainter, to the middle, so the two never cross. */
const CLOUDS = ['cloud-long', 'cloud-puffy', 'cloud-small'];
export function cloudSky(c, W, H, wy){
  unit(H);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, color('sky.clear')); g.addColorStop(1, color('sky.horizon')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, H); sun.addColorStop(0, alpha('earth.snow', 0.45)); sun.addColorStop(1, alpha('earth.snow', 0)); c.fillStyle = sun; c.fillRect(0, 0, W, H);
  /* layer: how fast it slides against the flight, a cloud every `gap` heights, where each one sits across (left and right in turn), how tall */
  for (const { speed, gap, xs, tall, fade } of [{ speed: 0.5, gap: 0.42, xs: [0.38, 0.62], tall: 0.09, fade: 0.55 }, { speed: 1, gap: 0.6, xs: [0, 1], tall: 0.19, fade: 1 }]){
    const w = wy * speed;
    for (let n = Math.floor((w - 1.2) / gap); n * gap < w + 0.2; n++){
      const id = CLOUDS[Math.floor(hash(n + gap) * 3)], im = pic(id); if (!im || !aiOn(id)) continue;
      const x = W * (xs[((n % 2) + 2) % 2] + (hash(n * 3 + gap) - 0.5) * 0.06), h = H * tall * (0.85 + hash(n * 7 + gap) * 0.3);
      drawPic(c, id, x, (w - n * gap) * H, h, { as: litCloud(im), alpha: fade });
    }
  }
}

/* ---------- lives (decision 0138): small red hearts in a row under Cubo; a lost one is a faint outline ---------- */
function heartShape(c, x, y, r){
  c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9); c.closePath();
}
export function hearts(c, x, y, n, of, s){
  for (let k = 0; k < of; k++){
    const r = s * 0.24;
    heartShape(c, x + (k - (of - 1) / 2) * s * 0.65, y, r);
    if (k < n){ c.fillStyle = color('toy.red'); c.fill(); edge(c, 0.6); c.stroke(); }
    else { c.strokeStyle = alpha('shade.mid', 0.4); c.lineWidth = Math.max(1, r * 0.2); c.stroke(); }
  }
}
