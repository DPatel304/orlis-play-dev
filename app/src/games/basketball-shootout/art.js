/* Basketball Shootout's flat picture, for a machine with no WebGL and while the 3D one (view3d.js) loads: the same court seen from the same eyes, in painted pieces. */
import { alpha, assets, clamp, color, drawPic, PLAYER_COLORS, popBehind, sprite, startTheme } from '../../../kit/index.js';
import { BALL, FAR, project, RIM_Y } from './court.js';

const bg = startTheme('summer', 'side');
const HOOP = 2.05, RIM_AT = 0.353;                                  /* the painted hoop's height (m), and how far down it its rim is */

function ball(c, { x, y, k }, gold, spin, fade = 1){
  const r = k * BALL, R = 64, cv = sprite('basketball|' + gold, R * 2.4, R * 2.4, (g) => {
    assets.draw(g, 'basketball', R * 1.2, R * 1.2, R * 2.3);
    if (gold){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = alpha('ui.gold', 0.5); g.fillRect(0, 0, R * 3, R * 3); }
  });
  if (!cv || fade <= 0) return;
  if (gold) popBehind(c, x, y, r * 2.6, r * 2.6, { alpha: fade });
  c.save(); c.globalAlpha *= fade; c.translate(x, y); c.rotate(spin); c.drawImage(cv, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); c.restore();
}
/* a see-through hand in the child's colour beside the ball: a palm, four fingers and a thumb. side: -1 left, 1 right */
function hand(c, { x, y, k }, col, side){
  const r = k * BALL; c.save(); c.translate(x + side * r * 0.95, y); c.scale(side * r, r); c.globalAlpha *= 0.62; c.fillStyle = c.strokeStyle = col; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0.1, 0.25, 0.32, 0.55, 0.15, 0, Math.PI * 2); c.fill();
  c.lineWidth = 0.24; for (const [a, b, d, e] of [[0.25, 0, 0.12, -0.85], [0.08, -0.1, -0.12, -0.95], [-0.05, 0, -0.35, -0.8], [0, 0.4, -0.5, 0.25]]){ c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
  c.restore();
}

export function flat(c, W, H, { t, gold, gull, crab, kids, balls }){
  if (!bg.draw(c, W, H, { t })){ c.fillStyle = color('beach.sand'); c.fillRect(0, H * 0.6, W, H); }
  if (gull > 0 && gull < 6) drawPic(c, 'seagull', W * (gull / 6 * 1.3 - 0.15), H * 0.2, H * 0.08);
  if (crab > 0 && crab < 6) drawPic(c, 'crab', W * (1.1 - crab / 6 * 1.2), H * 0.8, H * 0.06);
  const at = (b) => project(W, H, b.yaw, b.x, b.y, b.z), fly = (b) => ball(c, at(b), b.gold, b.tilt - (t - b.t0) * 5, b.fade);
  const hoops = kids.map(k => { const p = project(W, H, k.yaw, k.hoopX, RIM_Y, FAR), h = HOOP * p.k; return { ...p, h, y: p.y + h * (0.5 - RIM_AT) }; });
  for (const p of hoops) drawPic(c, 'hoop-front', p.x, p.y, p.h);
  balls.filter(b => b.netted).forEach(fly);
  for (const p of hoops) drawPic(c, 'hoop-front-net', p.x, p.y, p.h);
  balls.filter(b => !b.netted).forEach(fly);
  for (const k of kids) if (k.hands){
    const p = at({ yaw: k.yaw, ...k.ball }); if (k.held) ball(c, p, gold, k.ball.tilt, clamp(k.held * 1.5, 0, 1));
    for (const side of [-1, 1]) hand(c, p, PLAYER_COLORS[k.i], side);
  }
}
