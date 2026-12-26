/* The rainbow crystal cube in 2D (its 3D twin: kit3d/crystal.js; in the 2D kit): a cube on a corner seen from a little above, three faces in the rainbow, a white light
   inside and a soft glow. crystalCube(c, x, y, s, t): centred on (x, y), s across (pixels); t turns the rainbow slowly so it shimmers. */
import { color, alpha } from '../games/assets/palette.js';

const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
export function crystalCube(c, x, y, s, t = 0){
  const r = s / 2, k = Math.floor(t * 2) % 6;
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r * 1.5); g.addColorStop(0, alpha('sky.sun', 0.75)); g.addColorStop(1, alpha('sky.sun', 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.5, 0, 7); c.fill();
  /* the three faces: top, left, right, round the middle point; each a rainbow strip in a different order */
  const P = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r], top = [P(-Math.PI / 2), P(-Math.PI / 6), [x, y], P(-5 * Math.PI / 6)], left = [P(-5 * Math.PI / 6), [x, y], P(Math.PI / 2), P(5 * Math.PI / 6)], right = [[x, y], P(-Math.PI / 6), P(Math.PI / 6), P(Math.PI / 2)];
  for (const [i, f] of [top, left, right].entries()){
    const gr = c.createLinearGradient(f[0][0], f[0][1], f[2][0], f[2][1]);
    for (let q = 0; q < 3; q++) gr.addColorStop(q / 2, color(RAINBOW[(k + i * 2 + q) % 6]));
    c.fillStyle = gr; c.globalAlpha = i ? 0.92 : 1; c.beginPath(); f.forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fill();
  }
  c.globalAlpha = 1; c.fillStyle = alpha('earth.snow', 0.85); c.beginPath(); c.arc(x, y - r * 0.08, r * 0.2, 0, 7); c.fill();   /* (the light inside) */
  c.strokeStyle = alpha('earth.snow', 0.7); c.lineWidth = r * 0.06; c.lineJoin = 'round'; c.beginPath(); for (const a of [-Math.PI / 2, -Math.PI / 6, Math.PI / 6, Math.PI / 2, 5 * Math.PI / 6, -5 * Math.PI / 6]) c.lineTo(...P(a)); c.closePath(); c.stroke();
  c.restore();
}
