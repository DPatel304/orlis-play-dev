import { aiOn, alpha, drawPic, Scene } from '../../../kit/index.js';
import { caveHill } from './game.js';

const TAU = Math.PI * 2;

/* the cover */
export function cover(c, W, H){
  const s = new Scene({ place: 'bedtime' }); s.step(1 / 60, { t: 3, p: 0.3, storm: false, wind: 0, joy: 0.5, look: 0.5, rainbow: false });
  s.drawBack(c, W, H);
  /* (the owner, 2026-12-12: "The thumbnail for sleepy bear looks out of date": the game's painted cave on its hill, the bear peeking out with one eye, and its notes) */
  const cx = W * 0.6, floor = H * 0.8, h = H * 0.31, hill = aiOn('bear-cave') && caveHill(W, H, cx, floor, h);
  if (hill) c.drawImage(hill, 0, 0, W, H);
  drawPic(c, 'bear-sleep-peek', cx, floor - h * 0.46, h * 0.92);
  s.drawFront(c, W, H);
  c.fillStyle = alpha('earth.snow', 0.85);
  for (const [x, y, k] of [[0.08, 0.28, 1], [0.165, 0.17, 0.8], [0.88, 0.28, 0.8]]){
    const r = H * 0.026 * k; c.beginPath(); c.ellipse(W * x, H * y, r * 1.2, r, -0.4, 0, TAU); c.fill();
    c.fillRect(W * x + r * 0.9, H * y - r * 4.2, r * 0.38, r * 4.2);
  }
}
