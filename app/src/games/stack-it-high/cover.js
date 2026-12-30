import { Scene } from '../../../kit/index.js';
import { drawBlock } from './game.js';

/* the cover */
export function cover(c, W, H){
  /* the game's own meadow at the start of a round (the shared Spring theme when its pictures are there), as the game shows it */
  const s = new Scene({ place: 'hilltop' }); s.step(1 / 60, { t: 2, p: 0, storm: false, wind: 0, joy: 1, look: 0.5, rainbow: false });
  s.drawBack(c, W, H); s.drawFront(c, W, H);
  /* a little building of big painted blocks: two cubes, a plank across them, an arch beside, a roof on top, and a dome */
  const u = H * 0.17, ground = H * 0.97, x0 = W * 0.72;
  const at = (kind, dx, bottom, w, h, col, mark, rot = 0) => drawBlock(c, x0 + dx * u, ground - (bottom + h / 2) * u, kind, w * u, h * u, rot, col, mark);
  at('cube', -0.5, 0, 1, 1, 'thing.teal', 'stars'); at('cube', 0.55, 0, 1, 1, 'thing.scarlet', 'dots');
  at('plank', 0.02, 1, 2.8, 0.45, 'thing.orange', 'band');
  at('roof', 0.02, 1.45, 1.8, 0.9, 'thing.scarlet', 'stripes');
  at('arch', -2.3, 0, 1.8, 1.0, 'thing.orange', 'dots'); at('dome', 2.4, 0, 1.55, 0.78, 'thing.teal', 'band');
  /* and the next one coming down, big and slow */
  drawBlock(c, W * 0.38, H * 0.4, 'pillar', u * 0.5, u * 1.3, -0.12, 'thing.orange', 'stars');
}
