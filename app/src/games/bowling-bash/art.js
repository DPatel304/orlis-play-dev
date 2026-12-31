/* Bowling Bash's flat picture, for a machine with no WebGL and while the 3D one (view3d.js) loads, and where the lanes are laid: a painted place, and the colours of the wood. */
import { color, drawTheme, lerp } from '../../../kit/index.js';
import { GUTTER, HALF, LONG, PIN, project } from './lane.js';

/* (a beach and a snowy place were drawn too: docs/bowling-bash/README.md) */
export const PLACE = { theme: 'bedtime', boards: ['night.dusk', 'night.hills'], gutter: 'night.sky', mark: 'earth.snow', end: 'night.sky' };

export function flat(c, W, H, { gold, kids }){
  if (!drawTheme(c, W, H, PLACE.theme, { t: 0 })){ c.fillStyle = color('night.sky'); c.fillRect(0, 0, W, H); }
  kids.forEach(({ col, off, pins, ball, hand }, slot) => {
    const at = (x, y, z) => project(W, H, kids.length, slot, x, y, z), fill = (tone, pts) => { c.fillStyle = tone; c.beginPath(); for (const p of pts){ const q = at(...p); c.lineTo(q.x, q.y); } c.fill(); }, strip = (tone, w) => fill(tone, [[-w, 0, -1.2], [w, 0, -1.2], [w, 0, LONG + 1.7], [-w, 0, LONG + 1.7]]);
    strip(col, HALF + GUTTER + 0.08); strip(color(PLACE.gutter), HALF + GUTTER); strip(color(PLACE.boards[0]), HALF);
    const oval = (p, rx, ry, tone) => { c.fillStyle = tone; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
    for (const p of [...pins].sort((a, b) => b.z - a.z)){ const q = at(p.x + off, 0, p.z), up = Math.cos(p.tilt), h = PIN.h * q.k, x = q.x + p.ax * Math.sin(p.tilt) * h / 2; oval({ x, y: q.y - up * h / 2 }, lerp(h / 2, PIN.r * q.k, up), lerp(PIN.r * q.k, h / 2, up), color(gold ? 'ui.gold' : 'earth.snow')); }
    const b = ball || hand && hand.full && hand; if (b && b.y > 0){ const q = at(b.x, b.y, b.z); oval(q, b.r * q.k, b.r * q.k, col); }
  });
}
