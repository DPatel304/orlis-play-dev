/* Calm hands (Settings > Testing > "Calm hands"; off unless the owner turns it on).

   What the owner saw at home with every Testing switch off: what is DRAWN from the tracker (the glow orbs, the menu cursor, Cubo's Create's
   cursor, the figures that copy the player) shivers while a player stands still or moves slowly, though where things are is right. The
   tracker's One Euro filter (pose.js) cannot fix that: the faster a landmark seems to move, the less it smooths, and the camera's own noise
   looks like motion. This file is a second, drawing-only path from the same samples; the honest positions (p.lm, p.hands x, y: what every
   hit test reads) are never touched. Everything here is DRAWN.

   Per landmark, per look (a new sample at time t; points in picture heights: x is multiplied by 16/9):
   1. NOISE, measured. The second difference of the raw samples (z - the line through the last two) is blind to steady motion and sees
      only noise: its variance is 6 sigma^2 for equal looks (the sums of the squared line weights for uneven ones). A running estimate,
      updated only while the point is near-still and with outliers clipped at 3 sigma, gives sigma for every landmark, from its own
      recent looks: a dim room or a cheap camera has a bigger sigma than a bright one. A point the model is less sure of (visibility)
      counts as noisier.
   2. FILTER (two candidates, see `CALM.filter`; the benchmark in tools/jitter-bench.mjs chose):
        'kf'   a constant-velocity Kalman filter whose measurement noise is sigma^2 and whose process noise is Lambda * sigma / dt^2 (so
               its behaviour at rest does not depend on how big sigma is: it is smooth in proportion), and which opens up, as a real
               move does, when a sample is far from what it predicted (normalised innovation over INNOV_T: the process noise is raised
               for that look). It has no lag on a steady slow motion: it learns the speed.
        'euro' a One Euro filter whose rest gain is set from sigma and whose speed term only counts speed beyond the noise
               (the distance to the new sample over NK sigma).
   3. DEAD ZONE with hysteresis: the drawn point only moves when the filtered point has left a small disc (DZ_K times its own measured
      wander) around it - a "play" operator: continuous, no jump, and the disc shrinks to nothing as the filtered speed rises, so a real
      move is not held back, and grows again when it stops.
   4. DRAWING, at any moment, by the sample TIMES (not an assumed interval): the drawn point is on the line between the two samples that
      bracket (now - D), D a little over the usual gap between looks (it adapts, and changes slowly), so uneven looks (25 to 55 ms)
      do not make it stutter; a late look is carried on at its speed for a moment; and whenever a new sample lands the difference to what
      was drawn is carried as an offset that fades away, so nothing ever steps.
   5. LEAD (only with Steadier hands on): the drawn hand is shown LEAD_S ahead along its speed, faded in between LEAD_LO and LEAD_HI heights a
      second, so it is exactly zero at rest and the noise is never amplified.
   Figures: every landmark is calmed this way, with heavier smoothing for the torso and head than for the hands (PARAMS).

   Pure functions on plain numbers: pose.js calls `calmSample` per look and `calmDraw` per drawn frame and puts the result where drawing
   reads it (p.clm, hands.left.cx / cy). This file does not read the camera, the switches or the clock. */

import { tune, onTune } from './tuning.js';
import { clamp } from '../math.js';
export const A = 16 / 9;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- constants (picture heights, seconds) ---------- */
export const CALM = {
  filter: 'kf',                  /* 'kf' or 'euro' */
  sig0: 0.0012, sigMin: 0.0003, sigMax: 0.03,   /* the noise to start from, and the range it may be believed in (heights) */
  sigK: 0.03, sigClip: 3,        /* the running estimate's rate per look, and where one look's squared residual is clipped (in sigma) */
  stillV: 0.2,                   /* the noise is learnt only while the filtered speed is under this (heights a second) */
  visLo: 0.9, visK: 3,           /* below this visibility a point counts noisier: sigma * (1 + visK * (visLo - v) / 0.6) */
  innovT: 6, innovG: 1.0, innovMax: 3000, jumpK: 0.7, liveTau: 0.12, liveM: 36, liveMin: 0.05, biasTau: 0.12, biasT: 30, biasG: 3,  /* Kalman: normalised innovation squared over this raises the process noise by (m / T)^G, at most innovMax times,
                                 and the position's variance by jumpK of what the innovation exceeds T by (a step is believed, not made into speed); a sample that is also over liveMin heights away (and m over liveM) is a step: the dead zone is open (no radius) for liveTau after */
  nk: 3,                         /* One Euro: a sample within this many sigma of the filter counts as noise, not speed */
  dzK: 3.5, dzFloor: 0.0003,     /* the dead zone: this many times the measured wander of the filtered point, at least this (heights) */
  dzV: [0.008, 0.03],            /* ...and it shrinks to nothing as the filtered speed goes from the first to the second (heights a second) */
  dtMin: 0.004, dtMax: 0.25,
  delayK: 1.0, delayMax: 0.12,   /* D = the usual gap + delayK times its spread, at most this */
  delaySlew: 0.04,               /* D may change by this share of elapsed time (it never makes the drawing speed up or slow down by more) */
  visTau: 0.25,                  /* a drawn landmark's visibility follows the camera's this slowly (seconds): it flickers for a joint half in view, and what is drawn from it must not */
  offTau: 0.08,                  /* a landmark's offset (from a new sample landing) fades with this time constant */
  carry: 0.03,                   /* a late sample: the last speed is carried on for at most this long */
  leadS: 0.04, leadLo: 0.15, leadHi: 0.45, leadCap: 0.02,   /* Steadier hands' lead: seconds ahead, faded in over these speeds (heights a second); never more than leadCap heights */
  palmK: 8,                      /* how fast the palm's weight follows (per second) */
  bandK: 8                       /* ...and the band's */
};

/* Settings > Tuning > Calm hands strength: higher is calmer (the Kalman's tracking index is divided by it; at 1, exactly as written). One copy, refreshed when the slider moves. */
const strength = { k: tune('hands.calm') };
onTune(() => { strength.k = tune('hands.calm'); });

/* What each landmark is, and how hard it is smoothed at rest. lam: the Kalman tracking index (smaller = calmer); gain: One Euro rest gain
   (the share of the noise that gets through at rest); beta: One Euro speed term. The torso and head are heavier than the hands. */
export const KINDS = ['hand', 'arm', 'torso', 'head', 'leg'];
export const PARAMS = {
  hand:  { lam: 0.0015, gain: 0.12, beta: 14 },
  arm:   { lam: 0.0012, gain: 0.10, beta: 12 },
  torso: { lam: 0.0004, gain: 0.05, beta: 8 },
  head:  { lam: 0.0005, gain: 0.06, beta: 8 },
  leg:   { lam: 0.0008, gain: 0.08, beta: 10 }
};
export function kindOf(i){
  if (i <= 10) return 'head';
  if (i === 11 || i === 12 || i === 23 || i === 24) return 'torso';
  if (i === 13 || i === 14) return 'arm';
  if (i >= 15 && i <= 22) return 'hand';
  return 'leg';
}

/* ---------- one landmark ---------- */
const QN = 6;
function newLm(i){
  return { i, n: 0, kind: kindOf(i), sig2: CALM.sig0 * CALM.sig0, wan2: 0.0005 * 0.0005, mx: 0, my: 0,
    r1x: 0, r1y: 0, r2x: 0, r2y: 0, dtp: 1 / 30,
    px: 0, py: 0, vx: 0, vy: 0, P: [[1, 0], [0, 1]],       /* the filter: position, speed, and the Kalman covariances per axis [P00, P01, P11] */
    ky: [0, 0, 0], kx: [0, 0, 0],
    ox: 0, oy: 0, hx: 0, hy: 0,                            /* the dead zone's held point */
    sp: 0, sigOut: CALM.sig0, held: true, live: 0, nux: 0, nuy: 0,
    /* the last few samples of what is drawn (time in seconds, place), newest last: it is drawn on the line between the two that bracket (now - D) */
    m: 0, qt: new Float64Array(QN), qx: new Float64Array(QN), qy: new Float64Array(QN), vx1: 0, vy1: 0, offx: 0, offy: 0, tOff: 0 };
}
const sigmaOf = (s) => clamp(Math.sqrt(s.sig2), CALM.sigMin, CALM.sigMax);

/* One axis of the constant-velocity Kalman filter. k: [P00, P01, P11]. jump: extra variance on the position (a step: the sample is far from
   the prediction, so the position is believed outright and the speed is not made up to explain it). Gives the new state and the innovation. */
function kfAxis(k, p, v, z, dt, R, qa, jump = 0){
  const p1 = p + v * dt, d2 = dt * dt, d3 = d2 * dt, d4 = d2 * d2, q2 = qa * qa;
  const a00 = k[0] + dt * (2 * k[1] + dt * k[2]) + q2 * d4 / 4 + jump, a01 = k[1] + dt * k[2] + q2 * d3 / 2, a11 = k[2] + q2 * d2;
  const S = a00 + R, innov = z - p1, K0 = a00 / S, K1 = a01 / S;
  return { p: p1 + K0 * innov, v: v + K1 * innov, k: [(1 - K0) * a00, (1 - K0) * a01, a11 - K1 * a01], m: innov * innov / S, innov, S: S - jump };
}

/* A new sample (zx, zy: picture heights, x already times A) at dt seconds after the last; vis its visibility. Updates the landmark's
   noise, filter and dead zone; gives nothing (read s.hx, s.hy, s.vx, s.vy). */
function sampleLm(s, zx, zy, dt, vis, hold = true){
  const C = CALM, P = PARAMS[s.kind];
  dt = clamp(dt, C.dtMin, C.dtMax);
  if (s.n === 0){
    s.px = s.hx = s.mx = zx; s.py = s.hy = s.my = zy; s.vx = s.vy = 0; s.r1x = s.r2x = zx; s.r1y = s.r2y = zy; s.n = 1; s.dtp = dt;
    s.kx = [s.sig2, 0, 0.05]; s.ky = [s.sig2, 0, 0.05];
    return;
  }
  /* 1. the noise */
  if (s.n >= 2 && s.sp < C.stillV){
    const rho = dt / s.dtp, kk = 1 + (1 + rho) * (1 + rho) + rho * rho;
    const ex = zx - (s.r1x + (s.r1x - s.r2x) * rho), ey = zy - (s.r1y + (s.r1y - s.r2y) * rho);
    const e2 = (ex * ex + ey * ey) / (2 * kk), cap = C.sigClip * C.sigClip * s.sig2;
    const rate = Math.max(C.sigK, 1 / (s.n + 1));
    s.sig2 += (Math.min(e2, cap) - s.sig2) * rate;
    s.sig2 = clamp(s.sig2, C.sigMin * C.sigMin, C.sigMax * C.sigMax);
  }
  s.r2x = s.r1x; s.r2y = s.r1y; s.r1x = zx; s.r1y = zy; s.dtp = dt; s.n++;
  const sig = sigmaOf(s), sigE = sig * (1 + C.visK * Math.max(0, C.visLo - vis) / 0.6);
  /* 2. the filter */
  const ppx = s.px, ppy = s.py;
  if (C.filter === 'euro'){
    const g = P.gain, a0 = 2 * g * g / (1 + g * g);
    const d = Math.hypot(zx - s.px, zy - s.py), e = Math.max(0, d - C.nk * sigE) / dt;
    const ac = 2 * Math.PI * P.beta * e * dt / (1 + 2 * Math.PI * P.beta * e * dt), a = 1 - (1 - a0) * (1 - ac);
    s.px += (zx - s.px) * a; s.py += (zy - s.py) * a;
    const kv = 1 - Math.exp(-dt / 0.1);
    s.vx += ((s.px - ppx) / dt - s.vx) * kv; s.vy += ((s.py - ppy) / dt - s.vy) * kv;
    s.sigOut = sigE * Math.sqrt(a0 / (2 - a0));
  } else {
    const R = sigE * sigE, qa = P.lam * sigE / (dt * dt) / strength.k;
    let fx = kfAxis(s.kx, s.px, s.vx, zx, dt, R, qa), fy = kfAxis(s.ky, s.py, s.vy, zy, dt, R, qa);
    const m = (fx.m + fy.m) / 2;
    /* a run of samples all on the same side of the prediction (white noise averages out; a start of motion does not): the filter opens up */
    const kb = 1 - Math.exp(-dt / C.biasTau);
    s.nux += (fx.innov / Math.sqrt(fx.S) - s.nux) * kb; s.nuy += (fy.innov / Math.sqrt(fy.S) - s.nuy) * kb;
    const nu2 = (s.nux * s.nux + s.nuy * s.nuy) / 2;
    const inn = Math.hypot(fx.innov, fy.innov);
    const stepNow = m > C.liveM && inn > C.liveMin;
    s.live = stepNow ? 1 : s.live * Math.exp(-dt / C.liveTau);
    const boost = Math.min(C.innovMax, Math.max(m > C.innovT ? Math.pow(m / C.innovT, C.innovG) : 1, nu2 > C.biasT ? Math.pow(nu2 / C.biasT, C.biasG) : 1));
    if (boost > 1){
      const jx = stepNow ? C.jumpK * Math.max(0, fx.innov * fx.innov - C.innovT * fx.S) : 0, jy = stepNow ? C.jumpK * Math.max(0, fy.innov * fy.innov - C.innovT * fy.S) : 0;
      fx = kfAxis(s.kx, s.px, s.vx, zx, dt, R, qa * boost, jx); fy = kfAxis(s.ky, s.py, s.vy, zy, dt, R, qa * boost, jy);
    }
    s.px = fx.p; s.vx = fx.v; s.kx = fx.k; s.py = fy.p; s.vy = fy.v; s.ky = fy.k;
    s.sigOut = Math.sqrt((fx.k[0] + fy.k[0]) / 2);
  }
  s.sp = Math.hypot(s.vx, s.vy);
  if (C.filter === 'euro') s.live = 0;
  /* the wander of the filtered point about its own slow mean (the mean moves along at the filter's speed, so a steady drift is not wander),
     while near-still: what the dead zone is sized by. It grows fast, and shrinks slowly. */
  if (s.live > 0.05){ s.mx = s.px; s.my = s.py; }
  else if (s.sp < C.dzV[0] * 0.5){
    const k = 1 - Math.exp(-dt / 1.2);
    s.mx += s.vx * dt; s.my += s.vy * dt;
    s.mx += (s.px - s.mx) * k; s.my += (s.py - s.my) * k;
    /* (it may not more than double at once: a real, slow move must not be taken for shake) */
    const cap = 2 * Math.sqrt(s.wan2) + 0.0005, w2 = Math.min(Math.max(((s.px - s.mx) ** 2 + (s.py - s.my) ** 2) / 2, s.sigOut * s.sigOut * 0.25), cap * cap);
    s.wan2 += (w2 - s.wan2) * (1 - Math.exp(-dt / (w2 > s.wan2 ? 0.7 : 3)));
  } else { s.mx = s.px; s.my = s.py; }
  /* 3. the dead zone: a play operator around the held point, its radius shrinking to nothing with speed */
  if (!hold){ s.hx = s.px; s.hy = s.py; s.held = false; return; }
  const wander = Math.sqrt(s.wan2);
  const R0 = Math.max(C.dzFloor, C.dzK * Math.max(wander, s.sigOut)), Rr = R0 * (1 - smooth(C.dzV[0], C.dzV[1], s.sp)) * (1 - s.live);
  const dx = s.px - s.hx, dy = s.py - s.hy, d = Math.hypot(dx, dy);
  if (d > Rr){ const k = (d - Rr) / d; s.hx += dx * k; s.hy += dy * k; s.held = false; } else s.held = true;
}

/* where the landmark is drawn at second `ts` (before the offset): on the line between the two samples that bracket it, carried on at the last
   speed for a moment past the newest */
function lineAt(s, ts, out){
  const m = s.m, last = m - 1;
  if (ts >= s.qt[last]){
    const e = Math.min(ts - s.qt[last], CALM.carry);
    out.x = s.qx[last] + s.vx1 * e; out.y = s.qy[last] + s.vy1 * e;
    return out;
  }
  let i = last - 1;
  while (i > 0 && s.qt[i] > ts) i--;
  if (i < 0 || ts <= s.qt[i]){ i = Math.max(0, i); out.x = s.qx[i]; out.y = s.qy[i]; return out; }
  const span = s.qt[i + 1] - s.qt[i], u = span > 1e-6 ? (ts - s.qt[i]) / span : 1;
  out.x = s.qx[i] + (s.qx[i + 1] - s.qx[i]) * u; out.y = s.qy[i] + (s.qy[i + 1] - s.qy[i]) * u;
  return out;
}

/* ---------- a body ---------- */
export function newCalm(n = 33){
  return { n, lms: Array.from({ length: n + 2 }, (_, i) => newLm(i < n ? i : 15)), t: null, ivMean: 1 / 30, ivDev: 0.003, D: 1 / 30, looks: 0, palmW: [0, 0], bandW: [0, 0], bandPt: [null, null], tmp: { x: 0, y: 0 } };
}

/* One tracked point gets a new sample at second `now`: its noise, filter and dead zone, then the new line of the drawn path from where it is drawn now */
function pushLm(c, s, x, y, vis, now, dt){
  const tmp = c.tmp;
  s.v = s.n ? s.v + (vis - s.v) * (1 - Math.exp(-dt / CALM.visTau)) : vis;
  let before = null;
  if (s.m > 0){ const f = Math.exp(-(now - s.tOff) / CALM.offTau); lineAt(s, now - c.D, tmp); before = { x: tmp.x + s.offx * f, y: tmp.y + s.offy * f }; }
  sampleLm(s, x * A, y, dt, vis);
  if (s.m === QN){ s.qt.copyWithin(0, 1); s.qx.copyWithin(0, 1); s.qy.copyWithin(0, 1); s.m--; }
  s.qt[s.m] = now; s.qx[s.m] = s.hx; s.qy[s.m] = s.hy; s.m++; s.vx1 = s.vx; s.vy1 = s.vy;
  if (!before){ s.offx = s.offy = 0; s.tOff = now; return; }
  lineAt(s, now - c.D, tmp); s.offx = before.x - tmp.x; s.offy = before.y - tmp.y; s.tOff = now;
}

/* A new look: `lm` the raw landmarks (tracker space, x as a share of the width), `now` the look's time in seconds. bandIn (optional): per side
   [left, right] { body: {x, y} the tracker's own wrist, band: {x, y} where the band's blob puts it (both shares of the picture), w: its
   confidence 0..1 }: the wrist put into the filter is the body wrist blended toward the band by a weight that follows the confidence
   smoothly (never a hard switch). */
export function calmSample(c, lm, now, bandIn = null){
  const n = Math.min(c.n, lm.length), C = CALM;
  const iv = c.t == null ? null : now - c.t;
  /* the pacing: the usual gap and its spread (a look after a long pause - the body was lost - is not a gap) */
  if (iv != null && iv > 0.003 && iv < 0.4){
    const dev = Math.abs(iv - c.ivMean);
    c.ivDev += (dev - c.ivDev) * 0.04; c.ivMean += (iv - c.ivMean) * 0.04;
  }
  const want = clamp(c.ivMean + C.delayK * 1.25 * c.ivDev * 2, c.ivMean, C.delayMax);
  const dtl = iv == null ? 0 : clamp(iv, 0, 0.1);
  c.D = c.looks === 0 ? want : c.D + clamp(want - c.D, -C.delaySlew * dtl, C.delaySlew * dtl);
  const dt = iv == null ? 1 / 30 : iv;
  for (let i = 0; i < n; i++){
    const s = c.lms[i], k = lm[i];
    let x = k.x, y = k.y;
    const side = i === 15 ? 0 : i === 16 ? 1 : -1;
    if (side >= 0){
      /* the band's blob and the body's wrist, blended by a weight that follows the blob's confidence (and fades when the blob goes): never a hard switch */
      const b = bandIn && bandIn[side], kw = 1 - Math.exp(-C.bandK * clamp(dt, 0, 0.1));
      if (b){ c.bandPt[side] = b.band; c.bandW[side] = b.rec ? 1 : c.bandW[side] + (clamp(b.w, 0, 1) - c.bandW[side]) * kw; }
      else c.bandW[side] += (0 - c.bandW[side]) * kw;
      if (c.bandW[side] > 0.002 && c.bandPt[side]){
        const body = b ? b.body : k, w = c.bandW[side];
        x = body.x + (c.bandPt[side].x - body.x) * w; y = body.y + (c.bandPt[side].y - body.y) * w;
      }
    }
    pushLm(c, s, x, y, k.v ?? k.visibility ?? 1, now, dt);
  }
  c.t = now; c.looks++; c.dt = dt; c.now = now;
}

/* Where the filtered point of a landmark is as of the last look (shares of the picture): what the palm is worked out from, so the palm's offset does
   not wobble with the arm's two ends lagging differently. */
export const calmHeld = (c, i) => ({ x: c.lms[i].px / A, y: c.lms[i].py });

/* The palm (Exact hands): its offset from the wrist, per side [left, right] { x, y } (shares of the picture) or null, is tracked like a point of its own
   (so the hand model's noisy runs are calmed too), at the time of the look calmSample just took. */
export function calmPalm(c, palmIn){
  for (const side of [0, 1]){
    const o = palmIn[side];
    if (o) pushLm(c, c.lms[c.n + side], o.x, o.y, 1, c.now, c.dt);
  }
}

/* The drawn landmark i at second `now`: gives { x, y } as shares of the picture (written into `out`). `lead` > 0 adds Steadier hands' lead. */
export function calmPoint(c, i, now, out, lead = 0){
  const s = c.lms[i], C = CALM;
  lineAt(s, now - c.D, c.tmp);
  const f = Math.exp(-Math.max(0, now - s.tOff) / C.offTau);
  let x = c.tmp.x + s.offx * f, y = c.tmp.y + s.offy * f;
  if (lead > 0){
    const w = lead * smooth(C.leadLo, C.leadHi, s.sp);
    let lx = s.vx * C.leadS * w, ly = s.vy * C.leadS * w;
    const d = Math.hypot(lx, ly);
    if (d > C.leadCap){ lx *= C.leadCap / d; ly *= C.leadCap / d; }
    x += lx; y += ly;
  }
  out.x = x / A; out.y = y;
  return out;
}

/* The drawn hands and landmarks at second `now`. into: the array of landmark objects to write ({ x, y, v, z }), the honest ones as `from`
   (visibility and depth are copied). Returns nothing. */
export function calmDraw(c, now, from, into, lead = 0){
  const n = Math.min(c.n, from.length), pt = { x: 0, y: 0 };
  for (let i = 0; i < n; i++){
    calmPoint(c, i, now, pt, 0);
    const k = into[i] || (into[i] = {});
    k.x = pt.x; k.y = pt.y; k.z = from[i].z; k.v = c.lms[i].v;
  }
}

/* The numbers the tracking readout shows: the noise of a landmark in thousandths of a picture height, and whether its drawn point is held */
export function calmInfo(c, i){
  const s = c && c.lms[i];
  if (!s || s.n < 2) return null;
  return { noise: sigmaOf(s) * 1000, held: s.held && s.sp < CALM.dzV[0], speed: s.sp };
}

/* A hand's drawn point from its drawn wrist (and elbow) plus the palm offset the hand model found (hands.js palmFrom), blended by a weight that
   follows `want` (0..1) smoothly. */
export function palmWeight(c, side, want, dt){
  c.palmW[side] += (clamp(want, 0, 1) - c.palmW[side]) * (1 - Math.exp(-CALM.palmK * clamp(dt, 0, 0.1)));
  return c.palmW[side];
}
