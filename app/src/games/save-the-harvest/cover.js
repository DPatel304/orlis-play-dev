import { aiOn, alpha, assets, color, drawPic, drawRecoloured, drawSun, drawTheme } from '../../../kit/index.js';
import { VW, VH, BASKET, plantedTree } from './game.js';

const TAU = Math.PI * 2;

/* Save the Harvest: the game's own orchard (aligned with the game, the owner 2026-12-12): Spring, the painted green tree hung with fruit, the wicker basket with apples in it,
   the raven hopping in on his stones */
export function cover(c, W, H){
  if (!drawTheme(c, W, H, 'farm', { t: 0 })){ c.fillStyle = color('sky.high'); c.fillRect(0, 0, W, H); }
  const s = Math.max(W / VW, H / VH), ox = (W - VW * s) / 2, oy = (H - VH * s) / 2;
  c.save(); c.translate(ox, oy); c.scale(s, s);
  c.save(); c.translate(150, 110); drawSun(c, 44, { spin: 0 }); c.restore();
  if (aiOn('tree-green'))plantedTree(c);
  const fruit = (x, y, sz, rot = 0) => { if (!(aiOn('apple-grey') && drawRecoloured(c, 'apple-grey', color('thing.scarlet'), x, y, sz, { rot }))) assets.draw(c, 'apple', x, y, sz, { rotate: rot }); };
  for (const [x, y, r] of [[400, 285, -0.2], [510, 200, 0.2], [650, 235, 0.1], [745, 330, -0.1], [480, 370, 0.3], [620, 390, -0.2]]) fruit(x, y, 88, r);
  if (aiOn('basket-back') && aiOn('basket-front')){
    c.save(); c.translate(BASKET[0], BASKET[1]);
    c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(0, 66, 105, 12, 0, 0, TAU); c.fill();
    drawPic(c, 'basket-back', 0, -28, 60, { w: 232 });
    fruit(-54, -44, 72, -0.3); fruit(8, -54, 72, 0.2); fruit(62, -40, 72, 0.4);
    drawPic(c, 'basket-front', 0, 22, 92, { w: 232 });
    c.restore();
  }
  if (aiOn('raven')) drawPic(c, 'raven', 1030, 170, 190);
  c.restore();
}
