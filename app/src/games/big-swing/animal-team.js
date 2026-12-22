/* Big Swing's team: painted bear cubs, the same cub as in Bop the Bears (the owner, 2026-12-21; the drawn bear and bunnies had an older look). The big one pitches; the
   small ones field with a mitt.
     pitcher(c, x, y, s, { wind, toss, ball, cheer, t })   feet at (x, y), s tall; wind 0..1 the wind-up (leaning back, the ball raised, a wobble), toss 0..1 the
                                                            lean forward just after the throw, ball: holding one, cheer: a happy bounce
     fielder(c, x, y, s, { mitt, run, cheer, t })          feet at (x, y), s tall; mitt 0..1 raised to catch, run: hopping along, cheer: a happy bounce */
import { color, alpha, popBear, BEAR_TALL } from '../../../kit/index.js';
import { ball as drawBall } from './ballpark.js';

const TAU = Math.PI * 2;
const cub = (c, s, mood, squash = 0) => popBear(c, 0, -s, s / BEAR_TALL, { mood, squash });
const shadow = (c, x, y, w) => { c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y, w, w * 0.22, 0, 0, TAU); c.fill(); };

export function pitcher(c, x, y, s, { wind = 0, toss = 0, ball = true, cheer = 0, t = 0 } = {}){
  const bob = cheer ? Math.abs(Math.sin(t * 7)) * s * 0.07 : 0;
  shadow(c, x, y, s * 0.32);
  c.save(); c.translate(x, y - bob); c.rotate(-0.16 * wind + 0.18 * toss + Math.sin(t * 38) * wind * wind * 0.05);
  cub(c, s, cheer ? 'giggle' : 'up', wind * 0.6);
  if (ball && !cheer) drawBall(c, s * (0.12 + 0.3 * wind), -s * (0.34 + 0.5 * wind), s * 0.085, 0, 0);
  c.restore();
}

export function fielder(c, x, y, s, { mitt = 0, run = false, cheer = 0, t = 0 } = {}){
  const hop = run ? Math.abs(Math.sin(t * 12)) * s * 0.08 : cheer ? Math.abs(Math.sin(t * 8)) * s * 0.1 : 0;
  shadow(c, x, y, s * 0.3);
  c.save(); c.translate(x, y - hop); if (run) c.rotate(Math.sin(t * 12) * 0.06);
  cub(c, s, cheer ? 'giggle' : 'up');
  /* the mitt, in the park's orange */
  c.translate(s * (0.3 - 0.08 * mitt), -s * (0.36 + 0.5 * mitt)); c.fillStyle = color('thing.orange', 'shade'); c.beginPath(); c.ellipse(0, 0, s * 0.13, s * 0.15, 0.3, 0, TAU); c.fill();
  c.fillStyle = color('thing.orange', 'light'); c.beginPath(); c.ellipse(-s * 0.02, -s * 0.02, s * 0.07, s * 0.085, 0.3, 0, TAU); c.fill();
  c.restore();
}
