import { color, dizzyStars, drawPic, drawTheme, goldGlow, popBear } from '../../../kit/index.js';

/* Bop the Bears (id hedgehog-hollow): the autumn afternoon, a stump on the left with a bear cub leaning out, and the golden bear with its crown
   behind a stump beside a dizzy one (the game's own pieces; no leaf piles: the owner, 2026-12-23) */
export function cover(c, W, H){
  if (!drawTheme(c, W, H, 'autumn', { t: 0 })){ c.fillStyle = color('autumn.straw'); c.fillRect(0, 0, W, H); }
  const s = H * 0.42;
  popBear(c, W * 0.2 + s * 0.3, H * 0.12, s * 0.8, { mood: 'giggle' });
  drawPic(c, 'stump', W * 0.04, H * 0.55, H * 0.62);
  goldGlow(c, W * 0.62, H * 0.3, s, 0.3);
  popBear(c, W * 0.36, H * 0.42, s * 0.9, { mood: 'dizzy' });
  popBear(c, W * 0.62, H * 0.3, s, { mood: 'up', gold: true });
  for (const [x, y, h] of [[0.36, 0.95, 0.42], [0.64, 0.92, 0.5]]) drawPic(c, 'stump', x * W, y * H, h * H, { flip: x > 0.5 });
  dizzyStars(c, W * 0.36, H * 0.42 + s * 0.9 * 0.95, s * 0.9, 0.6);
}
