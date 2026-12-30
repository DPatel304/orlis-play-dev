import { body, genericLook } from '../../../kit/index.js';
import * as A from './art.js';

/* Pip's Way Home: the icy shore, Pip the baby penguin waving from a little iceberg, Mum flapping on the ice, two children cheering (the game's own pieces) */
export function cover(c, W, H){
  const s = H / 1080, LW = W / s;
  c.save(); c.scale(s, s); A.begin(c, LW);
  A.polarSky(0); A.farIce(1080 * 0.48); A.iceSheet(-40, LW * 0.5, 1080 * 0.64, 500);
  A.iceSheet(LW * 0.6, LW * 0.84, 1080 * 0.62, 70); A.glow(LW * 0.72, 1080 * 0.48, 260, 'ui.gold', 0.4);
  A.pip(LW * 0.72, 1080 * 0.63, 260, { pose: 'wave', face: 'happy' });
  A.penguin(LW * 0.33, 1080 * 0.86, 380, { pose: 'flap', face: 'happy' });
  [0, 1].forEach((i, k) => { const x = LW * (k ? 0.9 : 0.12), feet = 1080 * 0.99; body(c, x, feet, 360, genericLook(i), 0, 'cheer', { still: true }); });
  c.restore();
}
