import { color, drawSun, drawTheme, flower, rainCloud, rainDrop } from '../../../kit/index.js';

/* a seeded random sequence (for scatters that shouldn't line up) */
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* Garden Grow: a cloud raining on a row of flowers opening, the sun peeking out */
export function cover(c, W, H){
  if (!drawTheme(c, W, H, 'blossom', { t: 0, clouds: false })){ c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H); }
  c.save(); c.translate(W * 0.84, H * 0.2); drawSun(c, H * 0.08); c.restore();
  const cols = ['touch.cherry', 'touch.sunflower', 'touch.grape', 'touch.bubblegum', 'touch.tangerine', 'touch.skyBlue'], r = seeded(5);
  for (let i = 0; i < 26; i++) rainDrop(c, W * (0.2 + r() * 0.32), H * (0.3 + r() * 0.42), H * 0.022, false);
  rainCloud(c, W * 0.36, H * 0.2, W * 0.36, 1);
  for (const [x, y, st, h, k] of [[0.08, 0.84, 2, 0.3, 0], [0.2, 0.96, 2, 0.42, 1], [0.34, 0.9, 1, 0.36, 2], [0.47, 0.98, 2, 0.46, 3], [0.62, 0.9, 2, 0.36, 4], [0.76, 0.97, 0, 0.36, 5], [0.9, 0.9, 2, 0.38, 0]])
    flower(c, W * x, H * y, st, H * h, cols[k], { sway: (k - 3) * 0.02 });
}
