/* Cubo Putt's painted things: the valley all round us (the kit's own dinosaur hills), the felt, the volcano's skin, a golf ball's skin, the rays; and a flat picture for a machine with no WebGL. */
import { alpha, color, drawPic, lerp, newCanvas, pic } from '../../../kit/index.js';
import { at, EYE, lengthOf } from './course.js';

const TAU = Math.PI * 2, HILLS = ['layer-far@dino', 'layer-mid@dino', 'layer-near@dino'];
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
/* the felt: a pale and a deep stripe, darker along its edges */
export function felt(g, w, h){
  g.fillStyle = mix('meadow.sunny', 'meadow.sunlit', 0.22); g.fillRect(0, 0, w, h); g.fillStyle = mix('meadow.sunny', 'meadow.sunlit', 0.45); g.fillRect(0, 0, w, h / 2); specks(g, w, h, 2500, 4, 5, [alpha('earth.snow', 0.14), alpha('meadow.deep', 0.16)]);
  const q = g.createLinearGradient(0, 0, w, 0); for (const [k, a] of [[0, 0.55], [0.1, 0], [0.9, 0], [1, 0.55]]) q.addColorStop(k, alpha('meadow.deep', a)); g.fillStyle = q; g.fillRect(0, 0, w, h);
}
/* the volcano's side, its rim at the top: folds of rock, and lava that has run down it */
export function rock(g, w, h){
  const r = dice(11); g.fillStyle = fade(g, 0, h, [[0, color('summer.door')], [0.6, color('spring.rockBrown')], [1, color('fur.brown')]]); g.fillRect(0, 0, w, h);
  for (let k = 0; k < 44; k++){ const x = w * (k + 0.5 * r()) / 44; g.fillStyle = k % 2 ? alpha('room.woodDeep', 0.28) : alpha('earth.peach', 0.14); g.beginPath(); g.moveTo(x, h * 0.05); g.lineTo(x + w * 0.012, h); g.lineTo(x - w * 0.008, h); g.fill(); }
  for (const [tint, more] of [['toy.orange', w * 0.004], ['zone.rugRoof', 0]]){
    const d = dice(3); g.fillStyle = tint === 'toy.orange' ? color(tint) : mix(tint, 'thing.orange', 0.4); g.fillRect(0, 0, w, h * 0.055 + more);
    for (let k = 0; k < 38; k++){ const x = w * k / 38, a = w * (0.011 + 0.008 * d()) + more, l = h * (0.12 + 0.6 * d() ** 1.4) + more; g.beginPath(); g.moveTo(x - a * 1.6, 0); g.quadraticCurveTo(x - a * 0.6, h * 0.08, x - a / 2, l - a / 2); g.arc(x, l - a / 2, a / 2, Math.PI, 0, true); g.quadraticCurveTo(x + a * 0.6, h * 0.08, x + a * 1.6, 0); g.fill(); }
  }
}
export const dimples = (tint) => (g, w, h) => {
  g.fillStyle = tint; g.fillRect(0, 0, w, h);
  for (let j = 1; j < 14; j++){ const a = j / 14 * Math.PI, n = Math.round(26 * Math.sin(a)), r = h / 46, wide = r / Math.sin(a); for (let k = 0; k < n; k++){ const x = (k + j % 2 / 2) / n * w, y = j / 14 * h; for (const [dy, q, c] of [[0, 1, alpha('shade.ink', 0.2)], [r * 0.35, 0.72, alpha('earth.snow', 0.25)]]){ g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy, wide * q, r * q, 0, 0, TAU); g.fill(); } } }
};
export function rays(g, w){
  const m = w / 2, glow = (from, list) => { const q = g.createRadialGradient(m, m, from, m, m, m); list.forEach(([k, a]) => q.addColorStop(k, alpha('sky.sun', a))); return q; };
  g.fillStyle = glow(0, [[0, 0.95], [0.35, 0.45], [1, 0]]); g.fillRect(0, 0, w, w); g.fillStyle = glow(m * 0.1, [[0, 0.9], [1, 0]]);
  for (let k = 0; k < 16; k++){ const a = k / 16 * TAU + 0.1, d = k % 2 ? 0.045 : 0.085; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a - d) * m, m + Math.sin(a - d) * m); g.lineTo(m + Math.cos(a + d) * m, m + Math.sin(a + d) * m); g.fill(); }
}

/* with no WebGL: the green from above our eyes, and the balls on it */
let still = null, key = '';
export function flat(c, W, H, hole, { balls, dots, cols }){
  const see = ({ x, y, z }) => { const k = H * 1.07 / Math.max(0.6, 1 - z); return { x: W / 2 + x * k, y: H * HORIZON + (EYE - y) * k, k }; }, end = lengthOf(hole);
  if (key !== [W, H, hole.name].join()){
    key = [W, H, hole.name].join(); still = newCanvas(W, H); const g = still?.getContext('2d'); if (!g) return;
    valley(g, W, H * 0.5); g.fillStyle = color('meadow.grass'); g.fillRect(0, H * 0.49, W, H); g.fillStyle = color('meadow.sunlit'); g.strokeStyle = color('thing.orange'); g.lineWidth = H * 0.01; g.beginPath();
    const side = (s) => Array.from({ length: 60 }, (_, k) => see(at(hole, 1 + (end - 1) * k / 59, 1e-9 + s * at(hole, 1 + (end - 1) * k / 59).w))); for (const p of [...side(-1), ...side(1).reverse()]) g.lineTo(p.x, p.y); g.fill(); g.stroke();
  }
  if (still) c.drawImage(still, 0, 0, W, H);
  c.fillStyle = color('earth.snow'); for (const d of dots){ const p = see(d); c.beginPath(); c.arc(p.x, p.y, p.k * 0.08, 0, TAU); c.fill(); }
  for (const b of balls){ const p = see(b); c.fillStyle = cols[b.i]; c.beginPath(); c.arc(p.x, p.y, p.k * b.r, 0, TAU); c.fill(); }
}
