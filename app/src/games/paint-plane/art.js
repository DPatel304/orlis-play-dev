/* Paint Plane's shared bits (2D kit, 0074/0076): a splat of paint and the Rainbow Burst. Its flyers, aliens and sky are in space.js (0226).
   Everything is drawn from palette names. Sizes are pixels from H. */
import { color, alpha } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');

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

