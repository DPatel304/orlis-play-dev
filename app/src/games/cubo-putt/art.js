/* Cubo Putt's painted things: the valley all round us (the kit's own dinosaur hills), the felt, the stream, a golf ball's skin; and a flat picture for a machine with no WebGL. */
import { alpha, color, drawPic, lerp, newCanvas, pic } from '../../../kit/index.js';
import { EYE, floorAt } from './course.js';

const TAU = Math.PI * 2, HILLS = ['layer-far', 'layer-mid@dino', 'layer-near@dino'];
export const HORIZON = 0.42, ready = () => HILLS.every(n => pic(n));
export const mix = (a, b, k) => { const [p, q] = [a, b].map(n => parseInt(color(n).slice(1), 16)); return '#' + [16, 8, 0].map(s => Math.round(lerp(p >> s & 255, q >> s & 255, k)).toString(16).padStart(2, '0')).join(''); };
const fade = (g, y0, y1, list) => { const q = g.createLinearGradient(0, y0, 0, y1); list.forEach(([k, c]) => q.addColorStop(k, c)); return q; };
/* a run of numbers that looks like chance and is always the same */
const dice = (n) => () => (n = n * 16807 % 2147483647) / 2147483647;
const specks = (g, w, h, many, tall, seed, tints) => { const r = dice(seed); for (let k = 0; k < many; k++){ g.fillStyle = tints[k % tints.length]; g.fillRect(w * r(), h * r(), 2, tall); } };

/* a strip of the sky and hills that meets itself at its ends; `low` is how high the hills stand in it */
export function valley(g, w, h, low = 0.3){
  g.fillStyle = fade(g, 0, h, [[0, color('sky.clear')], [0.7, color('sky.bright')], [1, color('sky.sun')]]); g.fillRect(0, 0, w, h);
  drawPic(g, 'cloud-puffy', w * 0.3, h * 0.42, h * 0.13); drawPic(g, 'cloud-dino', w * 0.68, h * 0.56, h * 0.09); drawPic(g, 'cloud-dino', w * 0.06, h * 0.3, h * 0.07);
  HILLS.forEach((n, k) => { const im = pic(n), tall = h * low * [1, 0.85, 0.6][k]; if (im) for (const x of [-1, 0]) g.drawImage(im, (x + k * 0.3) * w, h - tall * 0.98, w + 1, tall); });
}
export function ground(g, w){
  const r = dice(7); g.fillStyle = mix('meadow.sunny', 'meadow.grass', 0.5); g.fillRect(0, 0, w, w);
  for (let k = 0; k < 26; k++){ const x = w * r(), y = w * r(), a = w * (0.05 + 0.09 * r()); g.fillStyle = k % 2 ? alpha('meadow.sunlit', 0.16) : alpha('meadow.deep', 0.13); for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]){ g.beginPath(); g.ellipse(x + dx, y + dy, a, a * 0.5, 0, 0, TAU); g.fill(); } }
  specks(g, w, w, 1500, 9, 3, [alpha('meadow.sunlit', 0.4), alpha('meadow.deep', 0.3)]);
}
/* the felt: pale and deep squares; and the stream, with its ripples */
export function felt(g, w, h){ const n = 6; for (let k = 0; k < n * 2; k++){ g.fillStyle = mix('meadow.sunny', 'meadow.sunlit', (k + (k / n | 0)) % 2 ? 0.1 : 0.42); g.fillRect(k % n * w / n, (k / n | 0) * h / 2, w / n + 1, h / 2); } specks(g, w, h, 2500, 4, 5, [alpha('earth.snow', 0.14), alpha('meadow.deep', 0.16)]); }
export function water(g, w, h){ g.fillStyle = color('touch.lagoon'); g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let k = 0; k < 14; k++){ const x = w * (k * 0.618 % 1), y = h * (0.1 + 0.8 * (k * 0.377 % 1)), l = w * (0.06 + 0.06 * (k % 3)); g.strokeStyle = alpha('earth.snow', k % 2 ? 0.75 : 0.4); g.lineWidth = h * 0.05; for (const dx of [0, -w]){ g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + l / 2, y - h * 0.08, x + dx + l, y); g.stroke(); } } }
export const dimples = (tint) => (g, w, h) => {
  g.fillStyle = tint; g.fillRect(0, 0, w, h);
  for (let j = 1; j < 14; j++){ const a = j / 14 * Math.PI, n = Math.round(26 * Math.sin(a)), r = h / 46, wide = r / Math.sin(a); for (let k = 0; k < n; k++){ const x = (k + j % 2 / 2) / n * w, y = j / 14 * h; for (const [dy, q, c] of [[0, 1, alpha('shade.ink', 0.2)], [r * 0.35, 0.72, alpha('earth.snow', 0.25)]]){ g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy, wide * q, r * q, 0, 0, TAU); g.fill(); } } }
};
/* with no WebGL: the green from above our eyes, and the balls on it */
let still = null, key = '';
export function flat(c, W, H, hole, { balls, cols }){
  const see = ({ x, y, z }) => { const k = H * 1.07 / Math.max(0.6, 1 - z); return { x: W / 2 + x * k, y: H * HORIZON + (EYE - y) * k, k }; };
  if (key !== [W, H, hole.name].join()){
    key = [W, H, hole.name].join(); still = newCanvas(W, H); const g = still?.getContext('2d'); if (!g) return;
    valley(g, W, H * 0.5); g.fillStyle = color('meadow.grass'); g.fillRect(0, H * 0.49, W, H); g.fillStyle = color('meadow.sunlit'); g.strokeStyle = color('thing.orange'); g.lineWidth = H * 0.01; g.beginPath();
for (const { edge } of hole.greens){ for (const [x, z] of edge){ const p = see({ x, y: floorAt(hole, x, z), z }); g.lineTo(p.x, p.y); } g.closePath(); } g.fill(); g.stroke();
  }
  if (still) c.drawImage(still, 0, 0, W, H);
  for (const b of balls){ const p = see(b); c.fillStyle = cols[b.i]; c.beginPath(); c.arc(p.x, p.y, p.k * b.r, 0, TAU); c.fill(); }
}

/* which hole it is, and the putts so far: a ball for each putt of its par, filled as it is used; more than that, more balls */
export function card(c, W, H, { n, par, putts, col }){
  const u = H * 0.011, many = Math.max(par, putts), w = (11 + many * 4.4) * u, x = W / 2 - w / 2, y = H * 0.045; c.save(); c.lineWidth = u * 0.5; c.strokeStyle = color('shade.ink'); c.fillStyle = color('earth.snow'); c.beginPath(); c.roundRect(x, y, w, 6 * u, 3 * u); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x + 3.2 * u, y + 5 * u); c.lineTo(x + 3.2 * u, y + 1 * u); c.stroke(); c.fillStyle = color('touch.cherry'); c.beginPath(); c.moveTo(x + 3.4 * u, y + 0.9 * u); c.lineTo(x + 6 * u, y + 2 * u); c.lineTo(x + 3.4 * u, y + 3.1 * u); c.fill();
  c.fillStyle = color('shade.ink'); c.font = `800 ${3.9 * u}px Outfit, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 7.8 * u, y + 3.2 * u);
  for (let k = 0; k < many; k++){ c.beginPath(); c.arc(x + (12.4 + k * 4.4) * u, y + 3 * u, 1.5 * u, 0, TAU); c.fillStyle = k < putts ? col : alpha('shade.ink', 0.12); c.fill(); if (k < putts) c.stroke(); } c.restore();
}
/* how hard they have drawn back: a bar that fills from soft to hard */
export function strength(c, W, H, k, a){
  const w = W * 0.3, h = H * 0.034, x = W / 2 - w / 2, y = H * 0.935; c.save(); c.globalAlpha *= a; c.lineWidth = H * 0.006; c.strokeStyle = color('shade.ink'); c.fillStyle = alpha('earth.snow', 0.9); c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); c.save(); c.clip();
  const q = c.createLinearGradient(x, 0, x + w, 0); for (const [at, n] of [[0, 'meadow.sunny'], [0.55, 'toy.yellow'], [0.8, 'thing.orange'], [1, 'toy.red']]) q.addColorStop(at, color(n)); c.fillStyle = q; c.fillRect(x, y, w * k, h); c.restore(); c.stroke(); c.restore();
}
