/* Arms out to the sides, like a tightrope walker's (Ninja Course: the balance beam, decision 0127).

   Per player: out[i] = { out, held, ok }.
     out    both arms are out to the sides right now (the raw pose)
     held   both have been out for HOLD seconds, with breaks no longer than GAP (the tracker loses a wrist for a frame): what counts
     ok     both wrists and both shoulders are seen

   Out to the side: each wrist is beyond its own shoulder, away from the body, by at least WIDE body sizes (p.scale, so a child's arms count as a
   grown-up's do), and no further above or below the shoulder than HIGH or LOW body sizes (arms straight up are a reach, not this; arms
   hanging down or pumping at the chest while running are not either). Which side is "away" comes from the shoulders themselves, so the mirror does
   not matter. Reads body points only (p.lm, p.scale, p.present): never the camera's picture. */
import { L } from './pose-shared.js';

export const WIDE = 0.2, HIGH = 0.3, LOW = 0.22, HOLD = 0.15, GAP = 0.12, VIS = 0.4;
const ASPECT = 16 / 9;
const seen = (lm, i) => lm && lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) >= VIS ? lm[i] : null;

/* true when both arms are out to the sides now, false when they are not, null when the points are not seen */
export function armsOutOf(p){
  const lm = p && p.lm; if (!lm) return null;
  const ls = seen(lm, L.L_SHOULDER), rs = seen(lm, L.R_SHOULDER), lw = seen(lm, L.L_WRIST), rw = seen(lm, L.R_WRIST);
  if (!ls || !rs || !lw || !rw) return null;
  const s = p.scale || 0.3, dir = Math.sign(ls.x - rs.x) || 1;
  const side = (w, sh, d) => (w.x - sh.x) * d * ASPECT >= WIDE * s && sh.y - w.y <= HIGH * s && w.y - sh.y <= LOW * s;
  return side(lw, ls, dir) && side(rw, rs, -dir);
}

export class ArmsOutWatch {
  constructor(){ this.out = []; this.st = []; }
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++){
      const p = players[i], o = this.out[i] || (this.out[i] = { out: false, held: false, ok: false });
      const s = this.st[i] || (this.st[i] = { run: 0, gap: 0 });
      if (!p || !p.present){ o.ok = false; o.out = false; o.held = false; s.run = 0; s.gap = 0; continue; }
      const seenOut = armsOutOf(p), on = seenOut === true;
      o.ok = seenOut != null; o.out = on;
      if (on){ s.run += dt; s.gap = 0; } else { s.gap += dt; if (s.gap > GAP){ s.run = 0; o.held = false; } }
      if (s.run >= HOLD) o.held = true;
    }
    return this.out;
  }
}
