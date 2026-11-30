/* Stepping to the side, for the games that ask for it (Tiny Dash: step round the milk puddle).

   Per player: out[i] = { dir, off, stepped, ok }.
     dir      -1, 0 or 1: the hips are away from where they stood by more than STEP body widths, to the picture's left (-1) or right (1); it turns off
              again at BACK (a hysteresis)
     off      the sideways shift in body widths (signed)
     stepped  true for the one look in which dir turns on (the game counts a step on it)
     ok       the hips are seen

   A step moves the HIPS (a lean moves the shoulders and leaves them: tracking/lean.js). Where they stood follows the hips slowly (FOLLOW a second), and
   only while they are not stepping, so drifting and swaying about takes no step, and a person who stands in a new place for a while is simply standing
   there. Body widths: the shoulders' span, or FLOOR_K body sizes for a turned body (as lean.js). Reads body points only; never the camera's picture. */
import { L } from './pose-shared.js';

export const STEP = 0.33, BACK = 0.15, FOLLOW = 0.5, FLOOR_K = 0.2, VIS = 0.4;
const ASPECT = 16 / 9;
const seen = (lm, i) => lm && lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) >= VIS ? lm[i] : null;

export class StepWatch {
  constructor(){ this.out = []; this.st = []; }
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++){
      const p = players[i], o = this.out[i] || (this.out[i] = { dir: 0, off: 0, stepped: false, ok: false });
      o.stepped = false;
      const lm = p && p.present ? p.lm : null;
      const lh = lm && seen(lm, L.L_HIP), rh = lm && seen(lm, L.R_HIP), ls = lm && seen(lm, L.L_SHOULDER), rs = lm && seen(lm, L.R_SHOULDER);
      if (!lh || !rh){ o.dir = 0; o.off = 0; o.ok = false; this.st[i] = null; continue; }
      const x = (lh.x + rh.x) / 2 * ASPECT, sc = p.scale || 0.3;
      const span = ls && rs ? Math.abs(rs.x - ls.x) * ASPECT : 0, w = Math.max(span, FLOOR_K * sc);
      let st = this.st[i]; if (!st) st = this.st[i] = { base: x };
      o.ok = true;
      if (o.dir === 0) st.base += (x - st.base) * Math.min(1, dt * FOLLOW);
      const off = (x - st.base) / w; o.off = off;
      if (o.dir === 0 && Math.abs(off) > STEP){ o.dir = Math.sign(off); o.stepped = true; }
      else if (o.dir !== 0 && (Math.abs(off) < BACK || Math.sign(off) !== o.dir)) o.dir = Math.abs(off) > STEP ? Math.sign(off) : 0;
    }
    return this.out;
  }
}
