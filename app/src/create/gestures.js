/* The one body gesture of Cubo's Create (decisions 0060, 0242), as pure logic with no DOM, so it can be tested with scripted bodies: a hand held on a target.

     Dwell                    a hand held HOLD seconds inside one big target: .step(dt, key|null) -> { progress 0..1, fired }
     Builder                  who builds: the first player the camera admits; others only watch
     handActive(lm, side)     the forearm is not hanging straight down (a hand at rest at the hip never touches anything; one reaching out does) */
import { L } from '../tracking/pose-shared.js';

export const HOLD = 0.7;            /* seconds a hand is held on a target to pick it */
export const DWELL_GRACE = 0.18;    /* a hand that wobbles out of the target for less than this does not start over */
export const HANG = 0.6;            /* a forearm whose wrist is more than this share of its length below the elbow is hanging, not reaching */
export const LOST_BUILDER = 2.5;    /* seconds the builder may be out of the picture before the next person takes over */

const seen = (k) => k && (k.v ?? k.visibility ?? 1) > 0.4;

/* Standing arms hang with the wrist right under the elbow, and big targets sit where hands hang, so a resting hand must not touch them. A hand counts
   for touching, grabbing and pushing once its forearm is out of the hang: the wrist well off the straight line down from the elbow. side: 'left' | 'right'. */
export function handActive(lm, side){
  if (!lm) return true;                                           /* (no body to judge: the mouse) */
  const w = lm[side === 'left' ? L.L_WRIST : L.R_WRIST], e = lm[side === 'left' ? L.L_ELBOW : L.R_ELBOW];
  if (!seen(w)) return false;
  if (!seen(e)) return true;
  const dx = (w.x - e.x) * 16 / 9, dy = w.y - e.y, len = Math.hypot(dx, dy);
  if (len < 1e-6) return true;
  return dy < HANG * len;
}

export class Dwell {
  constructor(secs = HOLD){ this.secs = secs; this.key = null; this.t = 0; this.away = 0; this.spent = null; this.blocked = false; }
  get progress(){ return this.key == null || this.spent === this.key ? 0 : Math.min(1, this.t / this.secs); }
  reset(){ this.key = null; this.t = 0; this.away = 0; this.spent = null; this.blocked = false; }
  /* a hand that is already resting in something when a step opens (still where the last pick was) does not touch it until it has left */
  block(){ this.blocked = true; }
  step(dt, key){
    if (this.blocked){
      if (key != null) return { key: null, progress: 0, fired: false };
      this.blocked = false;
    }
    if (key == null){
      this.away += dt;
      if (this.away > DWELL_GRACE){ this.key = null; this.t = 0; this.spent = null; }
      return { key: null, progress: this.progress, fired: false };
    }
    if (key !== this.key){
      /* a new target: start over (a target touched once must be left before it counts again) */
      if (this.spent !== key || this.away > DWELL_GRACE) this.spent = null;
      this.key = key; this.t = 0;
    }
    this.away = 0;
    if (this.spent === key) return { key, progress: 0, fired: false };
    this.t += dt;
    if (this.t >= this.secs){ this.spent = key; return { key, progress: 1, fired: true }; }
    return { key, progress: this.progress, fired: false };
  }
}

/* The first player builds. `step(dt, players)` keeps who it is: the first present body; if they leave the picture for LOST_BUILDER seconds the next
   present one takes over. `index` is null while nobody is there. */
export class Builder {
  constructor(){ this.index = null; this.gone = 0; }
  step(dt, players){
    const here = (i) => !!(players[i] && players[i].present);
    if (this.index != null && here(this.index)){ this.gone = 0; return this.index; }
    if (this.index != null){
      this.gone += dt;
      if (this.gone < LOST_BUILDER) return this.index;
    }
    const next = players.findIndex((p) => p && p.present);
    this.index = next < 0 ? null : next; this.gone = 0;
    return this.index;
  }
}

/* Everything Cubo's Create reads from the bodies, for the builder only. step(dt, players) gives
   { index, hands: [{x,y,active}, {x,y,active}] } (screen shares, both wrists; active: not hanging at the side) */
export class BodyReader {
  constructor(){ this.builder = new Builder(); }
  step(dt, players){
    const index = this.builder.step(dt, players), p = index == null ? null : players[index];
    if (!p || !p.present) return { index, hands: [] };
    return { index, hands: [['left', p.hands.left], ['right', p.hands.right]].map(([side, h]) => ({ x: h.x, y: h.y, active: handActive(p.lm || null, side), ...(h.cx !== undefined ? { cx: h.cx, cy: h.cy } : null) })) };
  }
}
