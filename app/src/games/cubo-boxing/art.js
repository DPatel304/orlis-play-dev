/* Cubo Boxing's night (the kit's painted hills under the moon), and its flat picture for a machine with no WebGL and while the 3D one (view3d.js) loads. */
import { color, CUBO_PLAYS, cuboFigure, drawTheme } from '../../../kit/index.js';

const TAU = Math.PI * 2;
export const PLACE = 'bedtime', HORIZON = 0.5, BACK = 0.74;      /* the kit's night place; the eyes' line, and the mat's far edge (shares of H) */

export function night(c, W, H, t = 0){ if (!drawTheme(c, W, H, PLACE, { t })){ c.fillStyle = color('night.sky'); c.fillRect(0, 0, W, H); } }

const ball = (c, x, y, r, col, a = 1) => { c.save(); c.globalAlpha *= a; c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(x, y, r * 1.08, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); };
/* the whole flat picture, from what the game shows (as view3d.js) */
export function flat(c, W, H, { t, size, kids }){
  night(c, W, H, t); c.fillStyle = color('sky.low'); c.fillRect(0, H * BACK, W, H);
  c.lineWidth = H * 0.012; ['touch.cherry', 'earth.snow', 'touch.skyBlue'].forEach((n, k) => { c.strokeStyle = color(n); c.beginPath(); c.moveTo(0, H * (0.52 + k * 0.07)); c.lineTo(W, H * (0.52 + k * 0.07)); c.stroke(); });
  for (const { x, col, hands, pads, big, swing, joy } of kids){
    cuboFigure(c, x, H * 0.84, size * 0.44, joy ? 'dance' : 'stand', t, null, { colour: CUBO_PLAYS.colour });
    if (big) ball(c, big.x, big.y, size * (0.13 + 0.08 * big.full), color('touch.cherry'));
    else for (const p of pads) ball(c, p.x, p.y, size * 0.075, color(p.gold ? 'ui.gold' : p.lit ? 'touch.cherry' : 'shade.light'));
    if (swing){ const u = Math.max(0, swing.u); c.strokeStyle = color('touch.mint'); c.lineCap = 'round'; c.lineWidth = size * 0.06; c.beginPath(); c.moveTo(x, H * 0.5); c.lineTo(x + swing.side * size * 0.3 * (1 - 2 * u), H * (swing.u < 0 ? 0.25 : 0.45)); c.stroke(); }
    for (const h of hands) ball(c, h.x, h.y, size * 0.07, col, 0.7);
  }
}
