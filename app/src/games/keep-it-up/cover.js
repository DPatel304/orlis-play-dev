import { color, drawOrb, PLAYER_COLORS } from '../../../kit/index.js';
import { beachScene, sunPose, bakedBall, ballShadow, seagull } from './beach.js';
import { hat } from './game.js';

/* the cover */
export function cover(c, W, H){
  /* the sunny beach (sun in its hat, sandcastle, sea), a seagull gliding over it, and three beach balls in the air at lively angles, the big one in front;
     two hands (player colours) have just batted them up */
  beachScene(c, W, H, { warm: 0.4 });
  const sp = sunPose(W, H, null), R = sp.r;
  hat(c, sp.x, sp.y - R * 0.9, R, 0.06);
  seagull(c, W * 0.3, H * 0.2, H * 0.26, 0.55, 1);
  const ball = (x, y, r, spin, rot, gone) => { ballShadow(c, x, H * 0.8, r, 0.8); if (!gone) bakedBall(c, x, y, r, spin, rot); };
  ball(W * 0.15, H * 0.4, H * 0.1, 1.1, -0.5);
  ball(W * 0.88, H * 0.36, H * 0.115, 2.4, 0.6);
  ball(W * 0.52, H * 0.4, H * 0.24, 0.6, 0.3);
  /* the orbs, a hand each, under the balls they just hit */
  for (const [i, x, y, vx, vy] of [[0, 0.3, 0.64, 0.5, -1.2], [3, 0.76, 0.6, -0.4, -1.1]])
    drawOrb(c, W, H, { x, y, vx, vy, speed: Math.hypot(vx, vy), t: 0.3 * i }, PLAYER_COLORS[i], { phase: i });
  /* a few sparkles */
  c.fillStyle = color('sky.sunGlow');
  for (const [px, py, pr] of [[0.1, 0.1, 0.03], [0.7, 0.16, 0.022], [0.38, 0.68, 0.02]]){
    c.beginPath(); for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4, q = k % 2 ? pr * 0.35 : pr; c.lineTo(W * px + Math.cos(a) * q * H, H * py + Math.sin(a) * q * H); } c.closePath(); c.fill();
  }
}
