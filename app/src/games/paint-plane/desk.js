/* Paint Plane's desk set (owner, 2026-12-09; decision 0133; mock-ups: app/tools/paint-plane-stationery-mock.js): the ground is an adventure map in
   colouring-book line art that never changes colour (quiet, so the enemies stand out); each child flies a coloured pencil, tip first, that lets fat
   dots of its colour fly; the enemies are stationery in sketch-grey (paper planes, scribble bugs, sharpeners, erasers, a golden paper plane) that
   burst into their colours and smile when painted; the boss is the Eraser King; the gifts are a crayon star (triple) and a rainbow paint drop (a
   buddy pencil). Every colour by palette name (a sketch-grey thing is dull() of its painted colour); player colours only on the players' things.
   Sizes are pixels; the edge width follows the picture's height (unit(H), set by the ground each frame). */
import { color, alpha, tone } from '../../../kit/index.js';
import { dull } from './art.js';
import { aiOn, pic, drawPic } from '../../../kit/index.js';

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

/* ---------- the players: a coloured pencil, tip first, little white wings, a short crayon trail ---------- */
export function pencil(c, x, y, s, hex, { tilt = 0, boing = 0, glow = 0, charge = 0, t = 0 } = {}){
  c.save();
  if (charge > 0 && charge < 1){ c.strokeStyle = alpha('ui.gold', 0.85); c.lineWidth = Math.max(2, s * 0.1); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, s * 1.1, -Math.PI / 2, -Math.PI / 2 + charge * TAU); c.stroke(); }
  c.strokeStyle = hex + '88'; c.lineWidth = s * 0.16; c.lineCap = 'round';
  c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(x + Math.sin(k * 0.9 + t * 6) * s * 0.1, y + s * 0.95 + k * s * 0.16); c.stroke();
  if (glow > 0){ c.globalAlpha = glow * 0.35; c.fillStyle = color('ui.gold'); c.beginPath(); c.arc(x, y, s * 1.05, 0, TAU); c.fill(); c.globalAlpha = 1; }
  c.translate(x, y); c.rotate(tilt); c.scale(1 + boing * 0.2, 1 - boing * 0.2);
  const w = s * 0.32, L = s * 1.3, Pd = tone(hex, 'shade'), Pl = tone(hex, 'light');
  for (const d of [-1, 1]){ c.beginPath(); c.moveTo(d * w / 2, L * 0.05); c.quadraticCurveTo(d * w * 1.6, L * 0.0, d * w * 1.7, L * 0.22); c.lineTo(d * w / 2, L * 0.24); c.closePath(); fillEdge(c, color('earth.snow'), 0.9); }
  rrect(c, -w / 2, L * 0.45, w, s * 0.22, s * 0.06); fillEdge(c, color('toy.pink'));
  c.beginPath(); c.rect(-w / 2, L * 0.36, w, s * 0.12); fillEdge(c, color('toy.steel'));
  c.beginPath(); c.rect(-w / 2, -L * 0.3, w, L * 0.66); c.fillStyle = hex; c.fill();
  c.fillStyle = Pl; c.fillRect(-w / 2 + w * 0.08, -L * 0.3 + 1, w * 0.22, L * 0.66 - 2); c.fillStyle = Pd; c.fillRect(w / 2 - w * 0.3, -L * 0.3 + 1, w * 0.22, L * 0.66 - 2);
  c.beginPath(); c.rect(-w / 2, -L * 0.3, w, L * 0.66); edge(c); c.stroke();
  c.beginPath(); c.moveTo(-w / 2, -L * 0.3); c.quadraticCurveTo(-w * 0.25, -L * 0.36, -w * 0.18, -L * 0.52); c.lineTo(w * 0.18, -L * 0.52); c.quadraticCurveTo(w * 0.25, -L * 0.36, w / 2, -L * 0.3); c.closePath(); fillEdge(c, color('earth.peach'));
  c.beginPath(); c.moveTo(-w * 0.18, -L * 0.52); c.lineTo(0, -L * 0.66); c.lineTo(w * 0.18, -L * 0.52); c.closePath(); fillEdge(c, Pd);
  c.fillStyle = INK(); for (const d of [-1, 1]){ c.beginPath(); c.ellipse(d * w * 0.17, -L * 0.1, w * 0.07, w * 0.1, 0, 0, TAU); c.fill(); }
  edge(c, 0.8); c.beginPath(); c.arc(0, -L * 0.04, w * 0.15, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.restore();
}
/* the pencil's shot: a fat dot of its colour */
export function dot(c, x, y, r, hex){
  c.beginPath(); c.arc(x, y, r, 0, TAU); fillEdge(c, hex, 0.7);
  c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); c.fill();
}
/* the buddy: a little pencil beside yours */
export const buddyPencil = (c, x, y, r, t = 0) => pencil(c, x, y + Math.sin(t * 4) * r * 0.2, r * 1.4, color('ui.gold'), { t });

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
export function rainbowDrop(c, x, y, r){
  c.beginPath(); c.moveTo(x, y - r * 1.5); c.bezierCurveTo(x + r * 0.4, y - r * 0.9, x + r, y - r * 0.2, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.4, y - r * 0.9, x, y - r * 1.5); c.closePath();
  const g = c.createLinearGradient ? c.createLinearGradient(x - r, y, x + r, y) : null;
  if (g && g.addColorStop){ ['toy.red', 'toy.yellow', 'toy.green', 'toy.blue', 'toy.purple'].forEach((n, i) => g.addColorStop(i / 4, color(n))); c.fillStyle = g; } else c.fillStyle = color('toy.blue');
  c.fill(); edge(c); c.stroke();
  c.fillStyle = alpha('earth.snow', 0.6); c.beginPath(); c.ellipse(x - r * 0.35, y, r * 0.15, r * 0.28, 0.3, 0, TAU); c.fill();
}

/* ---------- the power-up (owner: "simpler and more obvious"; icon A of app/tools/paint-plane-powerups-mock.js, decision 0134): a green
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
/* the pencil's power step: 1, 2 or 3 little gold pips under it (none before the first power-up) */
export function pips(c, x, y, n, s){
  if (!n) return;
  for (let k = 0; k < 3; k++){ c.beginPath(); c.arc(x + (k - 1) * s * 0.5, y, s * 0.16, 0, TAU); c.fillStyle = k < n ? color('ui.gold') : alpha('shade.mid', 0.25); c.fill(); if (k < n){ edge(c, 0.6); c.stroke(); } }
}

/* ---------- the ground: an adventure map in line art, sliding down (picture heights), that never changes colour ----------
   World height w (picture heights slid) is at screen y = (wy - w) H. The map is made of one-screen tiles; each tile is drawn once into its own
   canvas (when the page has one) and reused while it is on screen. The river and the dotted trail run on through every tile; each tile has a few
   places by the stretch it belongs to (place(w)): a village of rooftops, a lake, a windmill and fields, a castle with tents; pine woods and hills
   everywhere, a compass rose now and then. */
const tiles = new Map();
const makeCanvas = (w, h) => { try { if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h); if (typeof document !== 'undefined' && document.createElement){ const e = document.createElement('canvas'); e.width = w; e.height = h; return e; } } catch (e){ /* none */ } return null; };
export const riverX = (w) => 0.68 + Math.sin(w * 2.6) * 0.08 + Math.sin(w * 0.9) * 0.05;
export const trailX = (w) => 0.33 + Math.sin(w * 3.4 + 1) * 0.11;
/* the Sketchbook theme (the owner: "Sketchbook 1"): when its pictures are in, each tile is laid on sketchbook paper and its trees and
   houses are ink drawings (side-on, the way a picture map draws them). Ink only: the map still never changes colour (0133). */
export const SKETCH_PICS = ['paper-sketch', 'tree-sketch', 'house-sketch'];
export const sketchOn = () => SKETCH_PICS.every(id => aiOn(id));
export function mapGround(c, W, H, wy, place = () => 'village'){
  unit(H);
  c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
  const sk = sketchOn();
  const k0 = Math.floor(wy - 1), k1 = Math.floor(wy);
  for (let k = k0; k <= k1; k++){
    const top = (wy - (k + 1)) * H, key = k + ':' + W + 'x' + H + (sk ? ':sk' : '');
    let t = tiles.get(key);
    if (t === undefined){
      t = makeCanvas(W, H);
      if (t){ const g = typeof t.getContext === 'function' ? t.getContext('2d') : null; if (g && typeof g.beginPath === 'function'){ tile(g, W, H, k, place(k + 0.5), sk); } else t = null; }
      tiles.set(key, t); if (tiles.size > 6) tiles.delete(tiles.keys().next().value);
    }
    if (t) c.drawImage(t, 0, top);
    else { c.save(); c.translate(0, top); tile(c, W, H, k, place(k + 0.5), sk); c.restore(); }
  }
}
function tile(c, W, H, k, place, sk = false){
  if (sk){ const im = pic('paper-sketch'), s0 = H / im.height; for (let x = 0; x < W; x += im.width * s0) c.drawImage(im, x, 0, im.width * s0 + 1, H); }
  const LW = Math.max(1, H * 0.0026), R = (n) => hash(k * 31.7 + n * 1.37 + 0.11);
  const ink = (a = 0.4, w = 1) => { c.strokeStyle = alpha('shade.mid', a); c.fillStyle = alpha('shade.mid', a); c.lineWidth = LW * w; c.lineCap = 'round'; c.lineJoin = 'round'; };
  const wAt = (y) => k + 1 - y / H;                          /* the world height at tile y */
  const line = (fx, off = 0) => { c.beginPath(); for (let y = -30; y <= H + 30; y += 24){ const x = fx(wAt(y)) * W + off; y === -30 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
  const near = (x, y, d) => Math.abs(x - riverX(wAt(y)) * W) < d + H * 0.06 || Math.abs(x - trailX(wAt(y)) * W) < d + H * 0.03;
  const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  /* the river (two banks, little current marks) and a bridge where it is calm */
  ink(0.42); line(riverX, -H * 0.03); line(riverX, H * 0.03);
  ink(0.25); for (let y = H * 0.05; y < H; y += H * 0.06){ const x = riverX(wAt(y)) * W; c.beginPath(); c.moveTo(x - H * 0.012, y); c.quadraticCurveTo(x, y - H * 0.006, x + H * 0.012, y); c.stroke(); }
  ink(0.42); { const y = H * (0.2 + R(1) * 0.6), x = riverX(wAt(y)) * W; c.strokeRect(x - H * 0.05, y - H * 0.02, H * 0.1, H * 0.04); for (let q = -0.04; q <= 0.04; q += 0.016){ c.beginPath(); c.moveTo(x + q * H, y - H * 0.02); c.lineTo(x + q * H, y + H * 0.02); c.stroke(); } }
  /* the dotted trail */
  ink(0.5, 1.4); if (c.setLineDash) c.setLineDash([H * 0.004, H * 0.014]); line(trailX); if (c.setLineDash) c.setLineDash([]);
  ink(0.4);
  const hill = (x, y, s) => { c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s * 0.2, y - s * 1.1, x, y - s * 0.9); c.quadraticCurveTo(x + s * 0.3, y - s * 1.1, x + s, y); c.stroke(); for (let q = 0.2; q < 0.9; q += 0.18){ c.beginPath(); c.moveTo(x + s * q, y - s * (0.8 - q * 0.8)); c.lineTo(x + s * q + s * 0.08, y - s * 0.05); c.stroke(); } };
  const pine = (x, y, s) => { if (sk){ drawPic(c, 'tree-sketch', x, y - s * 0.3, s * 2.6, { flip: R(x) < 0.5, alpha: 0.7 }); return; } c.beginPath(); c.moveTo(x, y - s); c.lineTo(x - s * 0.45, y - s * 0.35); c.lineTo(x - s * 0.2, y - s * 0.35); c.lineTo(x - s * 0.55, y + s * 0.2); c.lineTo(x + s * 0.55, y + s * 0.2); c.lineTo(x + s * 0.2, y - s * 0.35); c.lineTo(x + s * 0.45, y - s * 0.35); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(x, y + s * 0.2); c.lineTo(x, y + s * 0.4); c.stroke(); };
  const tree = (x, y, r) => { if (sk){ drawPic(c, 'tree-sketch', x, y - r * 0.6, r * 3.6, { flip: R(y) < 0.5, alpha: 0.7 }); return; } c.beginPath(); for (let i = 0; i <= 8; i++){ const a0 = i / 8 * TAU, a1 = (i + 1) / 8 * TAU, am = (a0 + a1) / 2; if (!i) c.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); if (i < 8) c.quadraticCurveTo(x + Math.cos(am) * r * 1.22, y + Math.sin(am) * r * 1.22, x + Math.cos(a1) * r, y + Math.sin(a1) * r); } c.stroke(); };
  /* the woods along the right edge, hills along the left */
  for (let n = 0; n < 9; n++){ const x = W * (0.86 + R(n + 10) * 0.14), y = R(n + 30) * H; if (!near(x, y, H * 0.03)) pine(x, y, H * (0.024 + R(n + 50) * 0.014)); }
  for (let n = 0; n < 3; n++){ const x = W * (0.03 + R(n + 70) * 0.14), y = H * (0.15 + R(n + 80) * 0.8); hill(x, y, H * (0.05 + R(n + 90) * 0.03)); }
  /* the place of this stretch, in the middle band (away from the river and the trail) */
  const spot = (n) => { for (let q = 0; q < 8; q++){ const x = W * (0.08 + R(n * 10 + q) * 0.84), y = H * (0.1 + R(n * 10 + q + 5) * 0.8); if (!near(x, y, H * 0.08)) return [x, y]; } return null; };
  const s = H * 0.06;
  if (place === 'village'){
    for (let n = 0; n < 5; n++){ const p = spot(n + 1); if (!p) continue; const [x, y] = p, w = H * (0.09 + R(n + 100) * 0.04), h = H * 0.065;
      if (sk) drawPic(c, 'house-sketch', x, y, h * 1.5, { flip: R(n + 110) < 0.5, alpha: 0.75 }); else { c.save(); c.translate(x, y); c.rotate((R(n + 110) - 0.5) * 0.3); c.strokeRect(-w / 2, -h / 2, w, h); c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(-w / 2 + h / 2, 0); c.lineTo(-w / 2, h / 2); c.moveTo(w / 2, -h / 2); c.lineTo(w / 2 - h / 2, 0); c.lineTo(w / 2, h / 2); c.moveTo(-w / 2 + h / 2, 0); c.lineTo(w / 2 - h / 2, 0); c.stroke(); c.strokeRect(w * 0.18, -h * 0.42, h * 0.16, h * 0.16); c.restore(); }
      tree(x + w * 0.75, y + h * 0.3, H * 0.018); }
  } else if (place === 'lake'){
    const p = spot(1); if (p){ const [x, y] = p; c.beginPath(); c.ellipse(x, y, H * 0.13, H * 0.075, 0.2, 0, TAU); c.stroke(); for (const q of [0.5, 0.8]){ c.beginPath(); c.ellipse(x - H * 0.03, y, H * 0.05 * q, H * 0.018 * q, 0.2, 0, Math.PI); c.stroke(); }
      c.beginPath(); c.moveTo(x + H * 0.03, y + H * 0.05); c.lineTo(x + H * 0.03, y - H * 0.03); c.lineTo(x + H * 0.06, y - H * 0.015); c.lineTo(x + H * 0.03, y); c.stroke(); c.beginPath(); c.moveTo(x, y + H * 0.05); c.quadraticCurveTo(x + H * 0.03, y + H * 0.07, x + H * 0.06, y + H * 0.05); c.stroke(); }
    for (let n = 0; n < 6; n++){ const p2 = spot(n + 3); if (p2) tree(p2[0], p2[1], H * (0.016 + R(n + 120) * 0.01)); }
  } else if (place === 'windmill'){
    const p = spot(1); if (p){ const [x, y] = p; c.beginPath(); c.moveTo(x - s * 0.4, y + s * 0.6); c.lineTo(x - s * 0.25, y - s * 0.4); c.lineTo(x + s * 0.25, y - s * 0.4); c.lineTo(x + s * 0.4, y + s * 0.6); c.closePath(); c.stroke(); for (let q = 0; q < 4; q++){ c.save(); c.translate(x, y - s * 0.4); c.rotate(q * Math.PI / 2 + 0.4); c.strokeRect(s * 0.08, -s * 0.12, s * 0.8, s * 0.24); c.restore(); } }
    for (let n = 0; n < 3; n++){ const p2 = spot(n + 3); if (!p2) continue; const [x, y] = p2, fw = H * 0.12, fh = H * 0.08; c.strokeRect(x - fw / 2, y - fh / 2, fw, fh); ink(0.25); for (let q = -fh / 2 + H * 0.012; q < fh / 2; q += H * 0.014){ c.beginPath(); c.moveTo(x - fw / 2 + 3, y + q); c.lineTo(x + fw / 2 - 3, y + q); c.stroke(); } ink(0.4); }
  } else {
    const p = spot(1); if (p){ const [x, y] = p; c.strokeRect(x - s, y - s * 0.6, s * 2, s * 1.2); for (const d of [-1, 1]){ c.strokeRect(x + d * s - s * 0.3, y - s, s * 0.6, s * 1.6); for (let q = 0; q < 3; q++) c.strokeRect(x + d * s - s * 0.3 + q * s * 0.22, y - s * 1.12, s * 0.14, s * 0.12); } c.beginPath(); c.arc(x, y + s * 0.6, s * 0.3, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(x + s, y - s); c.lineTo(x + s, y - s * 1.6); c.lineTo(x + s * 1.4, y - s * 1.45); c.lineTo(x + s, y - s * 1.3); c.stroke(); }
    for (let n = 0; n < 3; n++){ const p2 = spot(n + 3); if (!p2) continue; const [x, y] = p2, ts = H * 0.035; c.beginPath(); c.moveTo(x - ts, y + ts * 0.6); c.lineTo(x, y - ts); c.lineTo(x + ts, y + ts * 0.6); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(x, y - ts); c.lineTo(x, y + ts * 0.6); c.stroke(); }
  }
  /* now and then a compass rose */
  if (R(200) < 0.3){ const x = W * 0.93, y = H * 0.12, r = H * 0.045; circ(x, y, r * 0.55); c.beginPath(); for (let q = 0; q < 8; q++){ const a = q * Math.PI / 4 - Math.PI / 2, l = q % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.lineTo(x + Math.cos(a + Math.PI / 8) * r * 0.18, y + Math.sin(a + Math.PI / 8) * r * 0.18); } c.closePath(); c.stroke(); }
}

/* ---------- lives (decision 0138): small red hearts in a column beside the pencil; a lost one is a faint outline ---------- */
function heartShape(c, x, y, r){
  c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9); c.closePath();
}
export function hearts(c, x, y, n, of, s){
  for (let k = 0; k < of; k++){
    const hy = y + (k - (of - 1) / 2) * s * 0.55, r = s * 0.24;
    heartShape(c, x, hy, r);
    if (k < n){ c.fillStyle = color('toy.red'); c.fill(); edge(c, 0.6); c.stroke(); }
    else { c.strokeStyle = alpha('shade.mid', 0.4); c.lineWidth = Math.max(1, r * 0.2); c.stroke(); }
  }
}
