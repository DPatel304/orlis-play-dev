/* Big Swing's team: painted bear cubs, the same cub as in Bop the Bears (the owner, 2026-12-21; the drawn bear and bunnies had an older look). The big one pitches; the
   small ones field with a mitt. A cub raises its arm as two pieces of the same painting (tools/bear-arm.py).
     pitcher(c, x, y, s, { wind, toss, ball, cheer, t })   feet at (x, y), s tall; wind 0..1 the arm going up as it leans back, upright again at 1 when the ball leaves
                                                            the paw; toss 1..0 the arm coming down after it; ball: the kind held (null: none), cheer: a happy bounce
     fielder(c, x, y, s, { mitt, run, cheer, t })          feet at (x, y), s tall; mitt 0..1 raised to catch, run: hopping along, cheer: a happy bounce
     pawAt(up)                                              where the paw holds a thing, from the feet, in shares of s: arm down (0) to raised (1) */
import { color, alpha, popBear, BEAR_TALL, aiOn, drawPic } from '../../../kit/index.js';
import { ball as drawBall } from './ballpark.js';

const TAU = Math.PI * 2;
const SHOULDER = [0.177, -0.475], PAW = [0.115, 0.245], RAISE = -1.9;      /* (PAW: from the shoulder, arm down) */
export function pawAt(up){ const a = RAISE * up, n = Math.sin(a), k = Math.cos(a); return [SHOULDER[0] + PAW[0] * k - PAW[1] * n, SHOULDER[1] + PAW[0] * n + PAW[1] * k]; }
function cub(c, s, up){
  if (up < 0.02 || !aiOn('bear-arm') || !aiOn('bear-one-arm')) return popBear(c, 0, -s, s / BEAR_TALL);
  drawPic(c, 'bear-one-arm', 0, -s / 2, s);
  c.save(); c.translate(SHOULDER[0] * s, SHOULDER[1] * s); c.rotate(RAISE * up); c.translate(-SHOULDER[0] * s, -SHOULDER[1] * s); drawPic(c, 'bear-arm', 0, -s / 2, s); c.restore();
}
const shadow = (c, x, y, w) => { c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y, w, w * 0.22, 0, 0, TAU); c.fill(); };

export function pitcher(c, x, y, s, { wind = 0, toss = 0, ball = null, cheer = 0, t = 0 } = {}){
  const bob = cheer ? Math.abs(Math.sin(t * 7)) * s * 0.07 : 0, up = Math.max(wind, toss, cheer), back = Math.sin(wind * Math.PI), paw = pawAt(up);
  shadow(c, x, y, s * 0.32);
  c.save(); c.translate(x, y - bob); c.rotate((-0.16 + Math.sin(t * 38) * 0.03) * back + 0.14 * Math.sin(toss * Math.PI));
  cub(c, s, up);
  if (ball != null) drawBall(c, paw[0] * s, paw[1] * s, s * 0.1, ball, 0);
  c.restore();
}

export function fielder(c, x, y, s, { mitt = 0, run = false, cheer = 0, t = 0 } = {}){
  const hop = run ? Math.abs(Math.sin(t * 12)) * s * 0.08 : cheer ? Math.abs(Math.sin(t * 8)) * s * 0.1 : 0, paw = pawAt(mitt);
  shadow(c, x, y, s * 0.3);
  c.save(); c.translate(x, y - hop); if (run) c.rotate(Math.sin(t * 12) * 0.06);
  cub(c, s, mitt);
  /* the mitt, in the park's orange */
  c.translate(paw[0] * s, paw[1] * s); c.fillStyle = color('thing.orange', 'shade'); c.beginPath(); c.ellipse(0, 0, s * 0.13, s * 0.15, 0.3, 0, TAU); c.fill();
  c.fillStyle = color('thing.orange', 'light'); c.beginPath(); c.ellipse(-s * 0.02, -s * 0.02, s * 0.07, s * 0.085, 0.3, 0, TAU); c.fill();
  c.restore();
}
