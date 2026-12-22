/* Paint Plane's shared bits (2D kit, 0074/0076): the erasers' grey, a splat of paint, the Rainbow Burst. Its flyers, erasers and sky are
   in desk.js (0214). Everything is drawn from palette names; dull() turns one into its own grey. Sizes are pixels from H. */
import { color, alpha } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');

/* ---------- grey: a palette colour's own grey ---------- */
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const srgb = (v) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const greys = new Map();
/* the grey of a palette colour: its lightness, squeezed toward the middle (a sleepy, flat town) and tinted a little toward shade.light */
export function dull(name, t){
  const key = name + (t || '');
  if (greys.has(key)) return greys.get(key);
  const [r, g, b] = rgbOf(color(name, t)).map(lin), Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const v = 0.12 + Y * 0.78, tint = rgbOf(color('shade.light')).map(lin);
  const out = '#' + tint.map(q => srgb(v * 0.86 + q * v * 0.14 / 0.55).toString(16).padStart(2, '0')).join('');
  greys.set(key, out); return out;
}

/* a splat as paint lands: blobs of the painter's colour flying out, white and gold sparkles; a popped grey drop is a little grey puff */
export function splat(c, x, y, r, u, fill){
  c.save(); c.globalAlpha = Math.max(0, 1 - u);
  if (fill){ c.fillStyle = fill; for (let k = 0; k < 7; k++){ const a = k * 0.9 + 0.4, d = r * (0.6 + u * 1.2); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.22 - u * 0.12), 0, TAU); c.fill(); } }
  for (let k = 0; k < 5; k++){ const a = k * 1.25, d = r * (0.9 + u * 0.9); sparkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.25 * (1 - u * 0.5), k % 2 ? color('ui.gold') : color('earth.snow'), a); }
  if (!fill){ c.fillStyle = color('space.dust'); c.beginPath(); c.arc(x, y, r * (0.6 + u), 0, TAU); c.fill(); }
  c.restore();
}
export function sparkle(c, x, y, r, fill, rot = 0){
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = fill; c.beginPath();
  for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? r * 0.3 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore();
}
function smile(c, x, y, r){ c.fillStyle = INK(); c.beginPath(); c.arc(x - r * 0.8, y - r * 0.4, r * 0.28, 0, TAU); c.arc(x + r * 0.8, y - r * 0.4, r * 0.28, 0, TAU); c.fill(); c.lineWidth = Math.max(1.5, r * 0.25); c.strokeStyle = INK(); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke(); }

/* ---------- the Rainbow Burst: a ball of every colour rises, then bursts in rings that paint the whole screen ---------- */
const RAINBOW = ['thing.scarlet', 'thing.orange', 'ui.gold', 'thing.teal', 'sea.far'];
export function rainbowBall(c, x, y, r, rot = 0){
  const g = c.createRadialGradient(x, y, r * 0.3, x, y, r * 2.2); g.addColorStop(0, alpha('sky.sun', 0.85)); g.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
  RAINBOW.forEach((n, k) => { c.fillStyle = color(n); c.beginPath(); c.arc(x, y, r * (1 - k * 0.17), 0, TAU); c.fill(); });
  c.strokeStyle = INK(); c.lineWidth = Math.max(2, r * 0.08); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  smile(c, x, y + r * 0.08, r * 0.24);
  for (let k = 0; k < 4; k++){ const a = rot + k * TAU / 4; sparkle(c, x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4, r * 0.25, color('earth.snow'), a); }
}
export function rainbowRings(c, x, y, R, u){
  c.save(); c.globalAlpha = Math.max(0, 1 - u);
  RAINBOW.forEach((n, k) => { c.strokeStyle = color(n); c.lineWidth = R * 0.09; c.beginPath(); c.arc(x, y, Math.max(1, R * (1 - k * 0.1)), 0, TAU); c.stroke(); });
  c.restore();
}

