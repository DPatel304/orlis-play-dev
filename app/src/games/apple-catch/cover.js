import { body, genericLook } from '../../../kit/index.js';
import { apple, basketBack, basketFront, orchardBack, canopy, frontGrass } from './art.js';

/* Apple Catch: the orchard, two children's characters holding the one wicker basket, an apple dropping in, a golden apple and another falling from the canopy (the game's own pieces) */
export function cover(c, W, H){
  orchardBack(c, W, H, 0, 0);
  apple(c, W * 0.7, H * 0.36, H * 0.05, 'ui.gold', { face: true, glow: 1, tilt: 0.2 });
  apple(c, W * 0.3, H * 0.44, H * 0.045, 'thing.orange', { face: true, tilt: -0.3 });
  canopy(c, W, H, 0, 0);
  const h = H * 0.42, cx = W * 0.5, feet = H * 0.99, step = h * 0.5, top = feet - h * 0.34, bw = h * 1.28, d = h * 0.27;
  [0, 1].forEach((i, k) => { const x = cx + (k - 0.5) * step; c.save(); c.translate(x, feet); c.rotate(k ? 0.08 : -0.05); c.translate(-x, -feet); body(c, x, feet, h, genericLook(i), 0.9, 'hug', { face: { blink: false, look: [0.2, -0.8] } }); c.restore(); });
  basketBack(c, cx, top, bw, d);
  apple(c, cx - bw * 0.16, top, H * 0.045, 'thing.scarlet', { tilt: -0.3 }); apple(c, cx + bw * 0.14, top - H * 0.005, H * 0.045, 'thing.orange', { tilt: 0.3 });
  basketFront(c, cx, top, bw, d);
  apple(c, cx, top - h * 0.78, H * 0.05, 'thing.scarlet', { face: true, joy: true, tilt: 0.15 });
  frontGrass(c, W, H);
}
