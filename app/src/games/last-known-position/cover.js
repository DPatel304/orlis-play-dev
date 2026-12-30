import { GENERIC } from '../../../kit/index.js';
import { P, RUN, drawCorridor, drawBeam, drawCrystal, setPalette } from './art.js';
import { drawCrew } from './cast.js';
import { LEVELS } from './levels.js';
import { finish } from './world.js';

/* the cover: level 1's painted world, two Cubos running, crystals ahead */
export function cover(c, W, H){
  const t = 2, { palette } = LEVELS[0];
  setPalette(palette);
  drawCorridor(c, W, H, t * 0.3, t, 0);
  drawBeam(c, W, H, 0.34, t);
  for (const k of [-1, 0, 1]){ const p = P(k * 0.45, 0.2, W, H); drawCrystal(c, p.x, p.y - H * 0.11 * p.k, H * 0.022 * p.k, t + k); }
  const hop = Math.max(0, Math.sin(t * 2.2)) * H * 0.08;
  for (const [i, lane] of [[0, -0.45], [1, 0.45]]){
    const p = P(lane, RUN, W, H);
    drawCrew(c, p.x, p.y, H * 0.3, t + i * 0.4, GENERIC[i], { air: i ? hop : 0, flying: i === 1 && hop > 0, run: 1, runPh: t * 9 + i * 1.7 });
  }
  finish(c, W, H, palette.world);
}
