import game from './game.js';

/* Ninja Course: the treetop trail close up, a runner in the air over a log (the game's own scene, played perfectly to a jump, no hearts, close in) */
export function cover(c, W, H){
  let seed = 7; const g = game.create(1, { rng: () => (seed = seed * 16807 % 2147483647) / 2147483647 }); g.auto = true; g.noHud = true; g.sxShare = 0.4; g.gyShare = 0.6; g.kShare = 1; while (g.look(0).pose !== 'leap' || g.look(0).p < 0.5) g.warp(g.t + 1 / 30);
  /* a wide tile shows the whole scene; a square one is the runner over the hole close up */
  const wide = W / H > 1.4, s = H / 1080, tx = wide ? (W - 1920 * s) / 2 : W * 0.3 - 768 * s, ty = 0;
  c.save(); c.translate(tx, ty); c.scale(s, s); g.draw(c, 1920, 1080); c.restore();
}
