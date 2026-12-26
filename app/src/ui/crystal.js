/* The rainbow crystal cube in 2D (its 3D twin: kit3d/crystal.js; in the 2D kit): a solid cube on a corner seen from a little above, each of its three faces a
   3 x 3 grid of bright tiles running through the rainbow (the sides a little darker), in a thick white grid. crystalCube(c, x, y, s, t): centred on (x, y), s across
   (pixels); t steps the colours round slowly as it turns. */
import { color, alpha } from '../games/assets/palette.js';

const RAINBOW = ['touch.cherry', 'touch.tangerine', 'touch.sunflower', 'touch.mint', 'touch.lagoon', 'touch.grape'];
export function crystalCube(c, x, y, s, t = 0){
  const r = s / 2, k = Math.floor(t * 2) % 6, P = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r], [a0, a1, a2, a3, a4, a5] = [-3, -1, 1, 3, 5, 7].map(n => P(n * Math.PI / 6)), O = [x, y];
  const quad = ([ox, oy], [ux, uy], [vx, vy], i, j) => { c.beginPath(); for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 1]]) c.lineTo(ox + (ux * (i + di) + vx * (j + dj)) / 3, oy + (uy * (i + di) + vy * (j + dj)) / 3); c.closePath(); };
  c.save(); c.lineJoin = 'round'; c.strokeStyle = color('earth.snow'); c.lineWidth = r * 0.045;
  /* the faces: top, left, right, each as a corner and its two edges */
  for (const [f, [o, e, d]] of [[a0, a1, a5], [a5, O, a4], [O, a1, a3]].entries()){
    const u = [e[0] - o[0], e[1] - o[1]], v = [d[0] - o[0], d[1] - o[1]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){
      quad(o, u, v, i, j); c.fillStyle = color(RAINBOW[(k + i + j + f * 2) % 6]); c.fill();
      if (f){ c.fillStyle = alpha('shade.shadow', f * 0.1); c.fill(); }   /* (the shade on the sides) */
      c.stroke();
    }
  }
  c.lineWidth = r * 0.09; c.beginPath(); [a0, a1, a2, a3, a4, a5].forEach(q => c.lineTo(...q)); c.closePath(); c.stroke();   /* (the outline) */
  c.restore();
}
