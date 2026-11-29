/* Camera placement coaching (Settings > Testing > Camera placement tips; off unless turned on; the screens are ui/framing-check.js).

   Where is the webcam, and is everyone fully in view? Worked out from the pose landmarks alone (never the camera picture), for everyone in view,
   and smoothed over a couple of seconds. Landmarks arrive mirrored, in 0..1 of the picture, y down.

   Height and tilt, from foreshortening. A camera high up and tilted down sees legs short and heads big; one low down and tilted up sees legs long
   and heads small. So each body gives a score S (positive: the camera is high; negative: low) from
     legs      hip to ankle over shoulder to hip, against a normal body (LEG_NOM; knees stand in when the feet are cut off, at half weight)   weight 1
     head      nose to shoulders over shoulder to hip, against a normal body (HEAD_NOM)                                                         weight 0.5
     placement where the hips sit in the picture (low in the picture goes with a high camera)                                                 weight 0.25, capped at +-0.02
   S = (1 - legs/LEG_NOM) + 0.5 (head/HEAD_NOM - 1) + 0.25 (hips - 0.55), averaged over the bodies (with the legs seen) and over about 2 seconds.
   high: S above HIGH (steep above STEEP); low: S below LOW (very upward below UP); each with a gap to leave it (hysteresis). Confidence is how far
   S is from the nearest limit, and how long it has been seen. The owner's answer to "Where's your camera?" shifts S a little (BIAS).
   The numbers come from the playtest rig's bodies seen through a camera of known height and tilt (tools/playtest/rig.mjs cameraProject); real
   cameras and real bodies have not been tried (docs/tracking-trial.md).

   Cut-offs: feet (no ankle seen, or one on the bottom edge), head (nose on the top edge), raised hands (a wrist above the head on the top edge, or,
   in the "raise your hands" phase, a reach that would pass it), sides (nose, shoulders or hips on a side edge).
   Distance: body height as a share of the picture (nose to ankle, or from the torso when the feet are cut): too close above CLOSE_AT (or a head cut
   off), too far below FAR_AT for the smallest.

   One tip at a time, most important first; a tip stays up at least TIP_MIN seconds and a new one must hold for TIP_SETTLE seconds before it replaces it.

     placement                   the one shared watch (the camera check steps it; the readout reads it)
     measureBody(lm)             one body: the numbers above, or null when the torso is not seen
     new PlacementWatch()        .step(dt, players, { raise }), .tip ({ id, text } or null), .read(), .line(), .reset(answer), .setAnswer(a)       */
import { L } from './pose-shared.js';

const A = 16 / 9;
export const PLACE = {
  LEG_NOM: 1.27, HEAD_NOM: 0.375, KNEE_NOM: 0.655,       /* a standing body's leg and head against its torso (rig adults 1.30 / children 1.23) */
  HIGH: 0.10, STEEP: 0.15, LOW: -0.09, UP: -0.17, EXIT: 0.7,
  BIAS: 0.06,                                              /* what "on top of the TV" / "below the TV" adds to S (and takes off) */
  TOP: 0.04, FEET: 0.965, SIDE: 0.06, SEEN: 0.25,         /* edges: the head or raised hands within TOP of the top, the feet beyond FEET, the body within SIDE of a side */
  CLOSE_AT: 0.85, FAR_AT: 0.30,
  TAU: 2, MIN_SEEN: 1, TIP_MIN: 2.5, TIP_SETTLE: 0.6, CONFIDENT: 0.5
};
export const TIPS = {
  feet: 'Feet cut off: step back a little, or tilt the camera down.',
  hands: 'Raised hands are cut off: step back, or tilt the camera up a little.',
  high: 'Camera is high: tilt it down a little and stand a bit further back.',
  low: 'Camera is low: tilt it up a little, or move it higher.',
  middle: 'Move toward the middle',
  close: 'Too close: take a step back',
  far: 'A bit far: take a step forward',
  great: 'Looks great!'
};
const ORDER = ['feet', 'hands', 'high', 'low', 'middle', 'close', 'far', 'great'];
const FEET = [L.L_ANKLE, L.R_ANKLE, 29, 30, 31, 32];
const vis = (k) => (k && (k.v ?? k.visibility ?? 1)) || 0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* One body's numbers (picture heights; x is scaled by the picture's width over its height), or null when the torso is not seen. */
export function measureBody(lm){
  if (!lm) return null;
  const nose = lm[L.NOSE], sL = lm[L.L_SHOULDER], sR = lm[L.R_SHOULDER], hL = lm[L.L_HIP], hR = lm[L.R_HIP];
  if (!nose || !sL || !sR || !hL || !hR || Math.min(vis(sL), vis(sR), vis(hL), vis(hR)) < 0.3) return null;
  const sh = { x: (sL.x + sR.x) / 2, y: (sL.y + sR.y) / 2 }, hp = { x: (hL.x + hR.x) / 2, y: (hL.y + hR.y) / 2 };
  const torso = Math.hypot((sh.x - hp.x) * A, sh.y - hp.y);
  if (torso < 0.02 || sh.y >= hp.y) return null;
  const noseSeen = vis(nose) > 0.3;
  /* feet */
  const seen = FEET.map(i => lm[i]).filter(k => k && vis(k) > PLACE.SEEN);
  const feetY = seen.length ? Math.max(...seen.map(k => k.y)) : null;
  const feetCut = feetY == null || feetY > PLACE.FEET;
  const ank = [L.L_ANKLE, L.R_ANKLE].map(i => lm[i]).filter(k => k && vis(k) > PLACE.SEEN && k.y <= PLACE.FEET);
  const kn = [L.L_KNEE, L.R_KNEE].map(i => lm[i]).filter(k => k && vis(k) > 0.3 && k.y <= PLACE.FEET);
  let legs = null, legsW = 0;
  if (ank.length){
    const a = { x: ank.reduce((s, k) => s + k.x, 0) / ank.length, y: ank.reduce((s, k) => s + k.y, 0) / ank.length };
    legs = Math.hypot((a.x - hp.x) * A, a.y - hp.y) / torso; legsW = feetCut ? 0.5 : 1;
  } else if (kn.length){
    const a = { x: kn.reduce((s, k) => s + k.x, 0) / kn.length, y: kn.reduce((s, k) => s + k.y, 0) / kn.length };
    legs = Math.hypot((a.x - hp.x) * A, a.y - hp.y) / torso * PLACE.LEG_NOM / PLACE.KNEE_NOM; legsW = 0.5;
  }
  const head = noseSeen ? (sh.y - nose.y) / torso : null;
  /* a score for the camera's height: see the top of the file */
  let S = null, w = 0;
  if (legs != null){
    S = (1 - legs / PLACE.LEG_NOM) + (head != null ? 0.5 * (head / PLACE.HEAD_NOM - 1) : 0) + clamp(0.25 * (hp.y - 0.55), -0.02, 0.02);
    w = legsW;
  }
  /* the head and raised hands, against the top edge */
  const headCut = !noseSeen || nose.y < PLACE.TOP;
  let handsCut = false, handsUp = false;
  for (const [wi, ei] of [[L.L_WRIST, L.L_ELBOW], [L.R_WRIST, L.R_ELBOW]]){
    const wr = lm[wi], el = lm[ei];
    if (!wr || !noseSeen) continue;
    const up = wr.y < nose.y - 0.01 || (el && el.y < sh.y - 0.02 && wr.y < sh.y);
    if (up) handsUp = true;
    if (up && wr.y < PLACE.TOP) handsCut = true;
  }
  const reach = sh.y - torso * 1.0;                         /* where a hand held straight up would be (about a torso above the shoulders) */
  const xs = [nose, sL, sR, hL, hR].map(k => k.x);
  const left = Math.min(...xs) < PLACE.SIDE, right = Math.max(...xs) > 1 - PLACE.SIDE;
  const height = !feetCut && noseSeen ? (feetY - nose.y) / 0.885 : torso * 2.98;
  return { torso, legs, S, w, head, headCut, handsCut, handsUp, reach, feetCut, left, right, height, hipY: hp.y, noseY: nose.y };
}

const FLAGS = ['feet', 'head', 'hands', 'side', 'wide'];     /* wide: both side edges at once (too close) */
/* a flag follows its reading quickly up and slowly down (hands: a raised hand is remembered for a few seconds), and is on above 0.6, off below 0.35 */
const RATE = { feet: [3, 1.5], head: [3, 1.5], hands: [6, 0.25], side: [3, 1.5], wide: [3, 1.5] };

export class PlacementWatch {
  constructor(){ this.answer = null; this.reset(); }
  /* a new look: forget everyone (the answer to "Where's your camera?" stays) */
  reset(answer){
    if (answer !== undefined) this.answer = answer;
    this.each = []; this.t = 0; this.cls = 'level'; this.steep = false; this.up = false; this.S = 0; this.support = 0;
    this._gate = { cur: null, age: 0, cand: null, candT: 0 };
    this.tip = null; this.tipAge = 0; this.stamp = 0;
  }
  setAnswer(a){ this.answer = a === 'top' || a === 'below' || a === 'other' ? a : null; }
  step(dt, players, { raise = false } = {}){
    this.t += dt; this.stamp = typeof performance !== 'undefined' ? performance.now() : 0;
    const k = 1 - Math.exp(-dt / PLACE.TAU);
    players.forEach((p, i) => {
      if (!p || !p.present || !p.lm){ this.each[i] = null; return; }
      const m = measureBody(p.lm);
      if (!m) return;
      let e = this.each[i];
      if (!e){
        e = this.each[i] = { seen: 0, S: m.S, w: m.w, height: m.height, hipY: m.hipY, f: {}, on: {} };
        for (const f of FLAGS){ e.f[f] = 0; e.on[f] = false; }
        e.first = true;
      }
      e.seen += dt;
      if (m.S != null){ e.S = e.S == null ? m.S : e.S + (m.S - e.S) * k; e.w = m.w; }
      e.height += (m.height - e.height) * k; e.hipY += (m.hipY - e.hipY) * k;
      e.torso = m.torso; e.noseY = m.noseY; e.m = m;
      const now = {
        feet: m.feetCut, head: m.headCut, side: (m.left || m.right) && !(m.left && m.right), wide: m.left && m.right,
        hands: m.handsCut || (raise && !m.handsUp && m.reach < PLACE.TOP)
      };
      for (const f of FLAGS){
        const x = now[f] ? 1 : 0, up = RATE[f][0], dn = RATE[f][1];
        e.f[f] = e.first ? x : e.f[f] + (x - e.f[f]) * Math.min(1, dt * (x > e.f[f] ? up : dn));
        if (e.f[f] > 0.6) e.on[f] = true; else if (e.f[f] < 0.35) e.on[f] = false;
      }
      e.first = false;
    });
    this._camera();
    this._tip(dt);
  }
  /* S over everyone with their legs seen, then the latched high / low (with a gap to leave them) */
  _camera(){
    let sum = 0, wt = 0, secs = 0;
    for (const e of this.each){ if (!e || e.S == null || e.seen < 0.3) continue; sum += e.S * e.w; wt += e.w; secs = Math.max(secs, e.seen); }
    this.support = wt ? Math.min(1, secs / 2) * Math.min(1, wt / 0.5) : 0;
    if (!wt){ this.S = 0; this.cls = this.cls || 'level'; return; }
    const bias = this.answer === 'top' ? PLACE.BIAS : this.answer === 'below' ? -PLACE.BIAS : 0;
    const S = this.S = sum / wt + bias, X = PLACE.EXIT;
    if (this.cls === 'high' && S < PLACE.HIGH * X) this.cls = 'level';
    else if (this.cls === 'low' && S > PLACE.LOW * X) this.cls = 'level';
    if (this.cls === 'level'){ if (S > PLACE.HIGH) this.cls = 'high'; else if (S < PLACE.LOW) this.cls = 'low'; }
    this.steep = this.cls === 'high' && (this.steep ? S > PLACE.STEEP * X : S > PLACE.STEEP);
    this.up = this.cls === 'low' && (this.up ? S < PLACE.UP * X : S < PLACE.UP);
  }
  /* what the people in view need, most important first (before the hold: see _tip) */
  _wanted(){
    const judged = this.each.filter(e => e && e.seen >= PLACE.MIN_SEEN);
    if (!judged.length) return null;
    const any = (f) => judged.some(e => e.on[f]);
    const tall = Math.max(...judged.map(e => e.torso)), small = Math.min(...judged.map(e => e.height));
    const tallest = Math.max(...judged.map(e => e.height));
    const headAdult = judged.some(e => e.on.head && e.torso >= 0.75 * tall);
    const headCut = any('head');
    if (any('feet')) return 'feet';
    if (any('hands')) return 'hands';
    if (this.cls === 'high' && this.steep && !headCut) return 'high';
    if (this.cls === 'low' && (headAdult || this.up)) return 'low';
    if (any('side') && !any('wide')) return 'middle';
    if (headCut || any('wide') || tallest > PLACE.CLOSE_AT) return 'close';
    if (small < PLACE.FAR_AT) return 'far';
    return 'great';
  }
  /* one tip at a time: a new one must hold for TIP_SETTLE, and the one up stays at least TIP_MIN */
  _tip(dt){
    const g = this._gate, want = this._wanted();
    g.age += dt;
    if (want == null){ g.cand = null; g.candT = 0; if (g.cur && g.age >= PLACE.TIP_MIN){ g.cur = null; } }
    else if (want === g.cur){ g.cand = null; g.candT = 0; }
    else {
      if (want === g.cand) g.candT += dt; else { g.cand = want; g.candT = 0; }
      if (g.candT >= PLACE.TIP_SETTLE && (!g.cur || g.age >= PLACE.TIP_MIN)){ g.cur = want; g.age = 0; g.cand = null; g.candT = 0; }
    }
    this.tip = g.cur ? { id: g.cur, text: TIPS[g.cur] } : null;
    this.tipAge = g.cur ? g.age : 0;
  }
  /* is the estimate sure enough to skip asking where the camera is? */
  confidence(){
    if (!this.support) return 0;
    const S = this.S, d = Math.min(Math.abs(S - PLACE.HIGH), Math.abs(S - PLACE.LOW));
    return this.support * clamp(d / 0.08, 0, 1);
  }
  confident(){ return this.confidence() >= PLACE.CONFIDENT; }
  /* the readout: what the tracking details box shows (null when nobody has been judged yet) */
  read(){
    const judged = this.each.filter(e => e && e.seen >= PLACE.MIN_SEEN);
    if (!judged.length) return null;
    const any = (f) => judged.some(e => e.on[f]);
    const tilt = this.support ? Math.round(clamp(this.S, -0.4, 0.4) * 100) : null;      /* about a degree to a hundredth of S, from the rig: a rough guide */
    return { camera: this.support ? this.cls : null, tilt, confidence: this.confidence(), feet: !any('feet'), hands: !any('hands'), head: !any('head'),
      side: !(any('side') || any('wide')), height: Math.max(...judged.map(e => e.height)), smallest: Math.min(...judged.map(e => e.height)), tip: this.tip && this.tip.id, answer: this.answer, S: this.S };
  }
  line(){
    const r = this.read();
    if (!r) return null;
    if (!r.camera) return 'camera: measuring...';
    const tilt = r.camera === 'level' ? `tilt ~${Math.abs(r.tilt)}°?` : `tilt ${r.camera === 'high' ? 'down' : 'up'} ~${Math.abs(r.tilt)}°?`;
    return `camera: ${r.camera}, ${tilt}, feet ${r.feet ? 'ok' : 'cut'}, hands ${r.hands ? 'ok' : 'cut'}` + (r.head ? '' : ', head cut') + (r.side ? '' : ', edge')
      + (r.answer ? ` (you said: ${r.answer})` : '');
  }
  /* for the readout in play, when the camera check is not running: step by the clock, unless the check stepped it a moment ago */
  stepClock(players, now){
    if (now - this.stamp < 150) return;
    const dt = this.stamp ? Math.min(0.25, (now - this.stamp) / 1000) : 0.033;
    this.stamp = now;
    this.step(dt, players, {});
  }
}

export const placement = new PlacementWatch();

/* ---------- Two cameras (Settings > Testing > Two cameras) ----------
   Where the second webcam is, from what the two views say (never the picture). Warnings, one line each, each shown after it has held for TWO_HOLD
   seconds and cleared after it has been gone that long:
     blind   camera B does not see the play area (A sees people, B none, for a while)
     height  camera B is much higher or lower than A (the fitted layout puts it more than TWO_HEIGHT metres above or below)
     close   the cameras are too close together (the baseline guessed from body size is under TWO_CLOSE metres): "spread them apart"
     backs   camera B sees mostly backs (people with no face to be seen, or turned the other way, in most of what B finds)
   info: { blind, heightM (B below A, metres; null before the layout is fitted), baselineM (null when unknown), backs (0..1 of B's bodies, null when none) }. */
export const TWO_HOLD = 2, TWO_HEIGHT = 0.25, TWO_CLOSE = 0.4, TWO_BACKS = 0.6;
export const TWO_TIPS = {
  blind: 'Camera B does not see the play area: turn it toward the room.',
  higher: 'Camera B is much higher than camera A: put both at the same height.',
  lower: 'Camera B is much lower than camera A: put both at the same height.',
  close: 'The cameras are too close together: spread them apart.',
  backs: 'Camera B sees mostly backs: turn it to face the room.'
};
export function twoCameraTips(info){
  const out = [];
  if (info.blind) out.push('blind');
  if (info.heightM != null && Math.abs(info.heightM) > TWO_HEIGHT) out.push(info.heightM > 0 ? 'lower' : 'higher');
  if (info.baselineM != null && info.baselineM < TWO_CLOSE) out.push('close');
  if (info.backs != null && info.backs >= TWO_BACKS) out.push('backs');
  return out;
}
export class TwoPlacement {
  constructor(){ this.reset(); }
  reset(){ this.age = {}; this.on = new Set(); }
  step(dt, info){
    const now = new Set(info ? twoCameraTips(info) : []);
    for (const id of Object.keys(TWO_TIPS)){
      const want = now.has(id), a = this.age[id] || 0;
      this.age[id] = want === this.on.has(id) ? 0 : a + dt;
      if (this.age[id] >= TWO_HOLD){ if (want) this.on.add(id); else this.on.delete(id); this.age[id] = 0; }
    }
  }
  read(){ return Object.keys(TWO_TIPS).filter(id => this.on.has(id)).map(id => ({ id, text: TWO_TIPS[id] })); }
}
export const twoPlacement = new TwoPlacement();
