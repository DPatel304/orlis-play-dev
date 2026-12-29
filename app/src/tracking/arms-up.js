/* Both arms up, for the games that ask for it (Tiny Dash: the car's turbo).

   Per player: out[i] = { up, fired, held, ok }.
     up     both wrists are above the head right now (the raw pose)
     held   both have been up for HOLD seconds without a break (what counts as "arms up"; a wave with one arm, or an arm flung up for a moment, is not)
     fired  true for the one look in which `held` turns on (the game starts the turbo on it)
     ok     both wrists and the nose are seen

   Above the head: a wrist higher in the picture than the nose by UP body sizes (p.scale, so it scales with the player: a child's
   raised hands are as far above their head as a grown-up's). A short break (GAP seconds) does not end a hold, because the tracker loses a wrist for a frame.
   Reads body points only (p.lm, p.scale, p.present): never the camera's picture. */
import { L } from './pose-shared.js';

export const UP = 0.2, HOLD = 0.2, GAP = 0.08, VIS = 0.4;
const seen = (lm, i) => lm && lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) >= VIS ? lm[i] : null;

export function armsUpOf(p){
  const lm = p && p.lm; if (!lm) return null;
  const n = seen(lm, L.NOSE), lw = seen(lm, L.L_WRIST), rw = seen(lm, L.R_WRIST);
  if (!n || !lw || !rw) return null;
  const s = p.scale || 0.3, need = UP * s;
  return n.y - lw.y > need && n.y - rw.y > need;
}

/* A hand up to join a game (0285): one arm raised, its elbow above the shoulder and its wrist above the nose. A grown-up's raised hands may be out of the top of the picture, where the tracker is
   unsure of them but still says where they went. */
export function handUp(lm){
  const n = seen(lm, L.NOSE); if (!n) return false;
  return [[L.L_SHOULDER, L.L_ELBOW, L.L_WRIST], [L.R_SHOULDER, L.R_ELBOW, L.R_WRIST]].some(([s, e, w]) =>
    seen(lm, e) && lm[e].y < lm[s].y && lm[w].y < n.y && (seen(lm, w) || lm[w].y < 0.05));
}

export class ArmsUpWatch {
  constructor(){ this.out = []; this.st = []; }
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++){
      const p = players[i], o = this.out[i] || (this.out[i] = { up: false, fired: false, held: false, ok: false });
      o.fired = false;
      const s = this.st[i] || (this.st[i] = { run: 0, gap: 0 });
      const seenUp = p && p.present ? armsUpOf(p) : null;
      /* a wrist lost for a moment counts as a break, like an arm dropped; a player who is not there at all starts over */
      if (!p || !p.present){ o.ok = false; o.up = false; o.held = false; s.run = 0; s.gap = 0; continue; }
      const up = seenUp === true; o.ok = seenUp != null; o.up = up;
      if (up){ s.run += dt; s.gap = 0; } else { s.gap += dt; if (s.gap > GAP){ s.run = 0; o.held = false; } }
      if (!o.held && s.run >= HOLD){ o.held = true; o.fired = true; }
    }
    return this.out;
  }
}
