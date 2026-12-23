/* Paint Plane's pieces: each child's own Cubo flies face down, arms spread like a little plane, up through space at night (Glow Beats' theme, Outer World at
   night, 0223), and lets glowing dots of its colour fly at jellyfish and fuzzy aliens; the boss is the Robot King. Every creature and sky piece is a painted
   picture the library already had. Sizes are pixels; the edge width follows the picture's height (unit(H), set by the sky each frame). */
import { color, alpha, aiOn, pic, drawPic, body, moonlit, sprite, bearCrown } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
let UH = 1080;
export const unit = (H) => { UH = H; };
const INK = () => color('shade.ink');
const edge = (c, w = 1) => { c.strokeStyle = INK(); c.lineWidth = Math.max(1, UH * 0.0032 * w); c.lineJoin = 'round'; c.lineCap = 'round'; };
const fillEdge = (c, f, w) => { c.fillStyle = f; c.fill(); edge(c, w); c.stroke(); };
const rrect = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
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
/* a soft round glow of a colour, baked once and laid down at any size */
function glow(c, x, y, r, col, a = 1){
  const im = sprite('paint-plane|glow|' + col, 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, alpha('earth.snow', 1)); gr.addColorStop(0.4, alpha('earth.snow', 0.45)); gr.addColorStop(1, alpha('earth.snow', 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 64, 64);
  });
  if (!im) return;
  c.save(); c.globalAlpha *= a; c.drawImage(im, x - r, y - r, r * 2, r * 2); c.restore();
}
/* a glowing dot with a white middle: a child's shot in its colour */
export function dot(c, x, y, r, col){
  glow(c, x, y, r * 3, col);
  for (const [k, fill] of [[1, col], [0.45, color('earth.snow')]]){ c.fillStyle = fill; c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.fill(); }
}
/* the aliens' shot, orange (no child's colour), and its puff when it lands */
export const spark = (c, x, y, r) => dot(c, x, y, r, color('toy.orange'));
export const sparkPuff = (c, x, y, r, u) => glow(c, x, y, r * (2 + u * 3), color('toy.orange'), 1 - u);

/* ---------- the enemies: painted pictures in their own glow ---------- */
/* each kind's picture, its height in its own sizes, and the colour of its glow */
const LOOKS = {
  mini: ['sky-jelly', 2.6, 'toy.pink'], alien: ['alien-critter-3', 2.6, 'toy.orange'], chunky: ['alien-critter-1', 2.7, 'touch.bubblegum'], gold: ['star', 2.1, 'ui.gold'],
  big: ['alien-critter-2', 3.6, 'touch.skyBlue'], king: ['friendly-robot', 2, 'touch.skyBlue']
};
/* flash (0..1, just hit): a squash and a brighter glow */
export function enemy(c, kind, x, y, r, { rot = 0, flash = 0 } = {}){
  const [id, tall, col] = LOOKS[kind], h = r * tall, hit = Math.max(0, Math.min(1, flash));
  glow(c, x, y, h * (0.85 + hit * 0.2), color(col), 0.6 + hit * 0.4);
  drawPic(c, id, x, y, h, { rot, sx: 1 + hit * 0.12, sy: 1 - hit * 0.08 });
}
/* the boss: a giant robot in a gold crown, rocking (giggle shakes it) */
export function robotKing(c, x, y, s, { giggle = 0, flash = 0, t = 0 } = {}){
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.05 + giggle * Math.sin(t * 30) * 0.05);
  enemy(c, 'king', 0, 0, s, { flash }); bearCrown(c, 0, -s * 0.78, s * 1.5);
  c.restore();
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

/* ---------- the sky: night, with the ringed planet and the moon hanging still, stars and moonlit clouds sliding down. wy: how far up they have flown, in picture heights ---------- */
const CLOUDS = ['cloud-long', 'cloud-puffy', 'cloud-small'];
export function nightSky(c, W, H, wy){
  unit(H);
  const g = c.createLinearGradient(0, 0, 0, H); [['night.sky', 0], ['night.dusk', 0.65], ['dusk.deep', 1]].forEach(([n, at]) => g.addColorStop(at, color(n))); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const stars = sprite(`paint-plane|stars|${W}x${H}`, W, H, (s) => {
    s.fillStyle = color('night.star');
    for (let i = 0; i < 110; i++){ s.globalAlpha = 0.35 + hash(i) * 0.5; s.beginPath(); s.arc(hash(i * 3) * W, hash(i * 7) * H, H * (0.0014 + hash(i * 11) * 0.0022), 0, TAU); s.fill(); }
  });
  if (stars) for (const k of [0, 1]) c.drawImage(stars, 0, ((wy * 0.3) % 1 - k) * H);
  glow(c, W * 0.14, H * 0.34, H * 0.3, color('space.nebula'), 0.6); drawPic(c, 'planet-day', W * 0.14, H * 0.34, H * 0.2, { alpha: 0.85, rot: -0.2 });
  glow(c, W * 0.88, H * 0.2, H * 0.26, color('night.moon'), 0.5); drawPic(c, 'moon', W * 0.88, H * 0.2, H * 0.14);
  /* a cloud every 0.6 heights, at the left and right edges in turn */
  for (let n = Math.floor((wy - 1.2) / 0.6); n * 0.6 < wy + 0.2; n++){
    const id = CLOUDS[Math.floor(hash(n + 0.6) * 3)]; if (!aiOn(id)) continue;
    drawPic(c, id, W * ((n & 1) + (hash(n * 3 + 0.6) - 0.5) * 0.06), (wy - n * 0.6) * H, H * 0.19 * (0.85 + hash(n * 7 + 0.6) * 0.3), { as: moonlit(pic(id)), alpha: 0.75 });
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
