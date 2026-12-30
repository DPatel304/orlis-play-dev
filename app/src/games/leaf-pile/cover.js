import { aiOn, drawTheme } from '../../../kit/index.js';
import { leaf, AUTUMN_TREES, drawTrees, PILE, drawPile } from './game.js';
import { LEAF_COLS } from './leaf-fx.js';

/* a seeded random sequence (for scatters that shouldn't line up) */
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const TAU = Math.PI * 2;

/* the cover */
export function cover(c, W, H){
  /* the game's own picture (aligned with the game, the owner 2026-12-12): the Autumn theme, the painted autumn tree on the left, the painted pile and a jump bursting out of it */
  drawTheme(c, W, H, 'autumn', { t: 0, trees: AUTUMN_TREES });
  if (aiOn('autumn-tree')) drawTrees(c, W, H);
  c.save(); c.translate(W * 0.18, 0); drawPile(c, W, H, 0.4); c.restore();
  const r = seeded(11), cols = LEAF_COLS, px = W * (PILE.x + 0.18);
  for (let i = 0; i < 26; i++){ const a = -Math.PI * (0.2 + r() * 0.6), d = 0.15 + Math.pow(r(), 0.7) * 0.4; leaf(c, px + Math.cos(a) * d * W * 0.4, H * 0.7 + Math.sin(a) * d * H * 0.9, H / (420 + r() * 300), r() * TAU, cols[i % cols.length]); }
}
