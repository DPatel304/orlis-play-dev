import game from './game.js';

/* Tiny Dash: three tiny runners dashing over the rug of a giant playroom, balls rolling at them, sweets falling (the game's own scene, 9.4 seconds into a round played perfectly) */
export function cover(c, W, H){
  const g = game.create(3); g.auto = true; g.warp(9.4);
  const s = H / 1080; c.save(); c.translate((W - 1920 * s) / 2, 0); c.scale(s, s); g.draw(c, 1920, 1080); c.restore();
}
