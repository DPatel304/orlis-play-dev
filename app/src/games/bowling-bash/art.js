/* Bowling Bash's place, a bowling lane in the autumn hills, and the flat picture for a machine with no 3D. */
import { alpha, color, drawPic, drawTheme } from '../../../kit/index.js';
import { END, HALF, LINE, PIN, project } from './lane.js';

/* the sky and the far hills: the theme's own, set where the land ends, and the sun */
export function hills(c, W, H){
  c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H);
  c.save(); c.translate(0, -H * 0.13); drawTheme(c, W, H, 'autumn', { t: 2 }); c.restore();
  const warm = c.createLinearGradient(0, H * 0.3, 0, H * 0.45); warm.addColorStop(0, alpha('beach.beak', 0)); warm.addColorStop(0.2, alpha('beach.beak', 0.7)); warm.addColorStop(1, alpha('beach.beak', 0.4));
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = warm; c.fillRect(0, H * 0.3, W, H * 0.7); c.restore();
  drawPic(c, 'sun', W * 0.755, H * 0.14, H * 0.19);
}
export function flat(c, W, H, { pins, balls, kids, cam }){
  hills(c, W, H); const at = (x, y, z) => project(W, H, x, y, z, cam), far = at(HALF, 0, END), near = at(HALF, 0, cam.z + 4);
  c.fillStyle = color('autumn.amber'); c.fillRect(0, H * 0.4, W, H * 0.6); c.fillStyle = color('zone.rugWood'); c.beginPath(); c.moveTo(far.x, far.y); c.lineTo(near.x, near.y); c.lineTo(W - near.x, near.y); c.lineTo(W - far.x, far.y); c.fill();
  c.lineCap = 'round'; const disc = (x, y, z, r, col) => { const p = at(x, y, z); c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, p.k * r, 0, 7); c.fill(); };
  for (const p of pins){ const a = at(p.x, p.y + 0.4, p.z), b = at(p.x + p.ax * Math.sin(p.tilt) * PIN.h * 0.8, p.y + 0.4 + Math.cos(p.tilt) * PIN.h * 0.7, p.z); c.strokeStyle = color('earth.snow'); c.lineWidth = a.k * 0.6; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  for (const b of balls) disc(b.x, b.y, b.z, b.r, b.col);
  for (const k of kids) disc(k.x, 0.6, LINE, 0.4, k.col);
}
