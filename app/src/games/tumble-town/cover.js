import game from './game.js';

/* the candy town, with everybody winding the catapult */
export function cover(c, W, H){
  const g = game.create(4), s = H / 1080; g.turnOrder = g.order = [0, 1, 2, 3];
  while (g.phase() !== 'crank' || g.shot.pt < 0.3) g.step(1 / 30, 1920, 1080);
  c.save(); c.translate((W - 1920 * s) / 2, 0); c.scale(s, s); g.cut = true; g.draw(c, 1920, 1080); c.restore();
}
