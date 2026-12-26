/* The rainbow crystal cube in 2D (its 3D twin: kit3d/crystal.js; in the 2D kit): a solid cube on a corner seen from a little above, each of its three faces one
   bright rainbow colour (the sides a little darker), with a thick white trim. crystalCube(c, x, y, s, t): centred on (x, y), s across (pixels); t steps the colours
   round slowly as it turns. */
import { color, alpha } from '../games/assets/palette.js';

const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
export function crystalCube(c, x, y, s, t = 0){
  const r = s / 2, k = Math.floor(t * 2) % 6, P = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r], A = [-3, -1, 1, 3, 5, 7].map(n => n * Math.PI / 6);
  const top = [P(A[0]), P(A[1]), [x, y], P(A[5])], left = [P(A[5]), [x, y], P(A[3]), P(A[4])], right = [[x, y], P(A[1]), P(A[2]), P(A[3])];
  c.save(); c.lineJoin = 'round';
  for (const [i, f] of [top, left, right].entries()){
    c.beginPath(); f.forEach(([a, b]) => c.lineTo(a, b)); c.closePath();
    c.fillStyle = color(RAINBOW[(k + i * 2) % 6]); c.fill(); if (i){ c.fillStyle = alpha('shade.shadow', i * 0.1); c.fill(); }   /* (the shade on the sides) */
  }
  c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.13; c.beginPath(); A.forEach(a => c.lineTo(...P(a))); c.closePath();
  for (const a of [A[1], A[3], A[5]]){ c.moveTo(x, y); c.lineTo(...P(a)); } c.stroke();   /* (the trim: the outline and the three inner edges) */
  c.restore();
}
