/* Real children must not bump into each other. Two whose hips are under NEAR body sizes apart in the picture (about shoulder to shoulder) for HOLD seconds freeze the ice, until they are FAR apart
   again. Hips, because a lean does not move them. It cannot see who is in front of whom, and it is a help, not a promise. Measured with pretend families: four grown-ups in a row are 0.55 apart or more. */
import { L } from '../../../kit/index.js';
export const NEAR = 0.5, FAR = 0.57, HOLD = 0.3;
const ASPECT = 16 / 9, hips = (p) => p.lm?.[L.L_HIP] && p.lm[L.R_HIP] ? (p.lm[L.L_HIP].x + p.lm[L.R_HIP].x) / 2 : p.centre.x;

export class Apart {
  constructor(){ this.pair = null; this.t = 0; }
  /* the two seats that are too close, left one first, or null; only whoever's turn it is (up) and a neighbour count: the others may cuddle on the sofa */
  step(dt, players, n, up){
    const on = players.slice(0, n).flatMap((p, i) => p?.present ? [{ i, x: hips(p), size: p.scale || 0.3 }] : []).sort((a, b) => a.x - b.x);
    let tight = null, gap = this.pair ? FAR : NEAR;
    for (let k = 1; k < on.length; k++){
      const a = on[k - 1], b = on[k], d = (b.x - a.x) * ASPECT * 2 / (a.size + b.size);
      if (d < gap && (a.i === up || b.i === up)){ gap = d; tight = [a.i, b.i]; }
    }
    this.t = tight ? this.t + dt : 0;
    return this.pair = tight && (this.pair || this.t > HOLD) ? tight : null;
  }
}
