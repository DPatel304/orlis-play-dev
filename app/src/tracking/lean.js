/* Leaning, for the games that steer with the body (Tiny Dash: the freezer's ice, the toy car).

   Per player it gives out[i] = { lean, dir, raw, ok }:
     lean  -1..1, smoothed: how far the shoulders lean to the side of the hips. Negative is the picture's left, positive its right (the picture is a mirror, as for every game).
           Inside the dead zone it is exactly 0; it reaches 1 at a lean of FULL body widths.
     dir   -1, 0 or 1: a lean that is clearly on (a hysteresis: it turns on at ENGAGE and off at RELEASE, so a wobble at the edge does not flicker).
     raw   the unsmoothed lean in body widths (for tests and tuning).
     ok    false when the shoulders or hips cannot be seen (lean 0).

   HOW. A lean is the shoulders' middle moving sideways away from the hips' middle, in BODY WIDTHS (the shoulders' span; a body that is turned
   so its shoulders look narrow uses a floor of FLOOR_K body sizes). Body widths, not picture size, so a child close to the camera and a grown-up far
   away who lean the same amount for their size give the same number. The hips do not move in a lean, which is what tells it from stepping
   sideways (the hips go too: tracking/side-step.js) and from walking or drifting about (everything moves).

   WHAT IT MUST NOT DO: trigger from the sway of running in place. A runner's shoulders rock a little over the planted foot (about 0.1 body widths
   either side, 0.2 at the most for a hard runner); the dead zone is wider than that (DEAD 0.3) and the smoothing (TAU) takes the quick rocking out.
   test/lean.test.mjs and tools/playtest.mjs (Tiny Dash's false triggers) measure it against the rig's running, jogging, jumping and ducking.

   It reads the body points the games already get (p.lm, p.scale, p.present). It never sees the camera's picture. */
import { L } from './pose-shared.js';

export const DEAD = 0.3, FULL = 0.85;           /* body widths: nothing below DEAD; 1 at FULL */
export const ENGAGE = 0.4, RELEASE = 0.18;      /* lean (0..1) at which dir turns on, and off */
export const TAU = 0.09;                        /* seconds: smoothing of the raw lean */
export const FLOOR_K = 0.2;                     /* a shoulder span under this share of the body size (p.scale; a standing span is about 0.29 of it) is a turned body: use this instead */
const VIS = 0.4;
const ASPECT = 16 / 9;

const seen = (lm, i) => lm && lm[i] && (lm[i].v ?? lm[i].visibility ?? 1) >= VIS ? lm[i] : null;

/* the shoulders' lean from the hips, in body widths; null if the points are not seen */
export function leanOf(p){
  const lm = p && p.lm; if (!lm) return null;
  const ls = seen(lm, L.L_SHOULDER), rs = seen(lm, L.R_SHOULDER), lh = seen(lm, L.L_HIP), rh = seen(lm, L.R_HIP);
  if (!ls || !rs || !lh || !rh) return null;
  const sc = p.scale || 0.3;
  const span = Math.abs(rs.x - ls.x) * ASPECT, w = Math.max(span, FLOOR_K * sc);
  return ((ls.x + rs.x) / 2 - (lh.x + rh.x) / 2) * ASPECT / w;
}
/* the lean (-1..1) a raw lean in body widths means: the dead zone cut out, then scaled */
export const leanValue = (raw) => { const a = Math.abs(raw); return a <= DEAD ? 0 : Math.sign(raw) * Math.min(1, (a - DEAD) / (FULL - DEAD)); };

export class LeanWatch {
  constructor(){ this.out = []; this.st = []; }
  step(dt, players, n = players.length){
    for (let i = 0; i < n; i++) this._one(i, dt, players[i]);
    return this.out;
  }
  _one(i, dt, p){
    const o = this.out[i] || (this.out[i] = { lean: 0, dir: 0, raw: 0, ok: false });
    const raw = p && p.present ? leanOf(p) : null;
    if (raw == null){ o.lean = 0; o.dir = 0; o.raw = 0; o.ok = false; this.st[i] = null; return; }
    let s = this.st[i]; if (!s) s = this.st[i] = { v: raw };
    s.v += (raw - s.v) * Math.min(1, dt / TAU);
    o.ok = true; o.raw = s.v;
    o.lean = leanValue(s.v);
    const a = Math.abs(o.lean), sg = Math.sign(o.lean);
    if (o.dir === 0){ if (a >= ENGAGE) o.dir = sg; }
    else if (a < RELEASE || sg !== o.dir) o.dir = a >= ENGAGE ? sg : 0;
  }
}
