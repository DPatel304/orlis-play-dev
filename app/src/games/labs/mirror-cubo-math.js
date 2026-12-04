/* Mirror Cubo (LABS): the numbers. No drawing, no browser, nothing from the tracker but the names of the body's points, so every part is tested alone
   (test/mirror-cubo.test.mjs).

   Conventions. Landmarks are what the tracker hands the games: x, y shares of the picture (already mirrored: screen left is the player's own left,
   the convention every game uses) and v, how sure the model is the point is there (0..1). Distances that matter are in H units (picture heights;
   x is multiplied by 16/9), so a share of the width and a share of the height are the same length. Angles are in degrees, 0 pointing straight down,
   +90 toward the right of the screen, 180 straight up, -90 toward the left of the screen. */
import { L } from '../../tracking/pose-shared.js';

export const A = 16 / 9;
const DEG = 180 / Math.PI;

/* the joints this tool watches, left (screen-left) first */
export const JOINT = {
  shoulder: [L.L_SHOULDER, L.R_SHOULDER], elbow: [L.L_ELBOW, L.R_ELBOW], wrist: [L.L_WRIST, L.R_WRIST],
  hip: [L.L_HIP, L.R_HIP], knee: [L.L_KNEE, L.R_KNEE], ankle: [L.L_ANKLE, L.R_ANKLE]
};
/* the ones that wobble worth measuring: the ends of the limbs */
export const LIMB_JOINTS = ['wrist', 'elbow', 'knee', 'ankle'];
/* every joint the jitter meter keeps (name + side -> landmark) */
export const WATCHED = [];
for (const name of Object.keys(JOINT)) JOINT[name].forEach((idx, side) => WATCHED.push({ key: name + (side ? 'R' : 'L'), name, side, idx }));

export const visOf = (k) => (k ? (k.v ?? k.visibility ?? 1) : 0);
export const SEEN = 0.5;                                   /* a point the model is at least this sure of counts as seen */
const pt = (lm, i) => ({ x: lm[i].x * A, y: lm[i].y });    /* H units */
const wrap = (d) => { d = ((d + 180) % 360 + 360) % 360 - 180; return d; };
export const angleDiff = (a, b) => Math.abs(wrap(a - b));

/* the direction from a to b (landmarks or {x, y} in H units) */
export function segAngle(a, b){ return Math.atan2(b.x - a.x, b.y - a.y) * DEG; }
const segLm = (lm, i, j) => segAngle(pt(lm, i), pt(lm, j));

/* Cubo's joint angles from a landmark set: what the drawing does, as numbers. upper: the shoulder to the elbow; fore: the elbow to the wrist;
   bend: how far the elbow (knee) is bent, 0 straight. lean: the torso's tilt from upright (plus: the shoulders are to the screen-right of the hips).
   tilt: the line through the shoulders against level (plus: the screen-right shoulder is lower). */
export function limbAngles(lm){
  const arm = (s, e, w) => { const upper = segLm(lm, s, e), fore = segLm(lm, e, w); return { upper, fore, bend: angleDiff(upper, fore) }; };
  const leg = (h, k, a) => { const thigh = segLm(lm, h, k), shin = segLm(lm, k, a); return { thigh, shin, bend: angleDiff(thigh, shin) }; };
  const sh = mid(lm, L.L_SHOULDER, L.R_SHOULDER), hp = mid(lm, L.L_HIP, L.R_HIP);
  const lSh = pt(lm, L.L_SHOULDER), rSh = pt(lm, L.R_SHOULDER);
  return {
    armL: arm(L.L_SHOULDER, L.L_ELBOW, L.L_WRIST), armR: arm(L.R_SHOULDER, L.R_ELBOW, L.R_WRIST),
    legL: leg(L.L_HIP, L.L_KNEE, L.L_ANKLE), legR: leg(L.R_HIP, L.R_KNEE, L.R_ANKLE),
    lean: Math.atan2(sh.x - hp.x, hp.y - sh.y) * DEG,
    tilt: Math.atan2(rSh.y - lSh.y, rSh.x - lSh.x) * DEG
  };
}
function mid(lm, a, b){ const p = pt(lm, a), q = pt(lm, b); return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }
export const torsoOf = (lm) => { const s = mid(lm, L.L_SHOULDER, L.R_SHOULDER), h = mid(lm, L.L_HIP, L.R_HIP); return Math.hypot(s.x - h.x, s.y - h.y); };

/* ------------------------------------------------------------------------------------------------------------------ Cubo's joints on the screen */
/* Where each part of Cubo goes: the landmarks' own points through `to` (camera share -> screen pixel), nothing added and nothing invented except
   what a cube needs that the model has no point for (the head's middle, the feet). Returns pixel points plus the model's confidence in each.
   Cubo's size (u, the shoulder width in pixels) only sets how thick his limbs are, never where a joint is. */
export function cuboJoints(lm, to){
  const P = (i) => { const q = to(lm[i].x, lm[i].y); return { x: q.x, y: q.y, v: visOf(lm[i]) }; };
  const j = {};
  for (const name of Object.keys(JOINT)) JOINT[name].forEach((idx, side) => { j[name + (side ? 'R' : 'L')] = P(idx); });
  const lS = j.shoulderL, rS = j.shoulderR, u = Math.max(8, Math.hypot(lS.x - rS.x, lS.y - rS.y));
  /* the head: the middle of the ears, else the nose lifted a little (the nose is low in a head), else a head's height above the shoulders */
  const ears = visOf(lm[7]) > SEEN && visOf(lm[8]) > SEEN, nose = visOf(lm[L.NOSE]) > SEEN;
  const e7 = P(7), e8 = P(8), n = P(L.NOSE);
  let head;
  if (ears) head = { x: (e7.x + e8.x) / 2, y: (e7.y + e8.y) / 2 - u * 0.04, v: Math.min(e7.v, e8.v), tilt: Math.atan2(e8.y - e7.y, e8.x - e7.x) };
  else if (nose) head = { x: n.x, y: n.y - u * 0.16, v: n.v, tilt: 0 };
  else head = { x: (lS.x + rS.x) / 2, y: (lS.y + rS.y) / 2 - u * 0.75, v: 0, tilt: 0 };
  /* a head cube about 0.75 of the shoulders' width (a cartoon's, a little bigger than a real head) */
  head.size = u * 0.75;
  j.head = head; j.u = u;
  /* the feet: a toe point if the model has one (31, 32), pointing the way the ankle's foot does */
  j.toeL = lm[31] ? P(31) : null; j.toeR = lm[32] ? P(32) : null;
  return j;
}

/* ------------------------------------------------------------------------------------------------------------------ a body from angles */
/* A landmark set made from limb angles (the same convention as above), for the target silhouettes and for tests that need a known body.
   Torso length is 1 (units: o.torso H units), body proportions are an adult's. o: { x, y (hip centre, share of the picture), torso, lean (deg) }. */
export const PROPORTION = { shoulderHalf: 0.42, hipHalf: 0.27, upper: 0.5, fore: 0.46, thigh: 0.9, shin: 0.86, head: 0.62 };
export function bodyFromAngles(a, o = {}){
  const torso = o.torso ?? 0.2, hx = o.x ?? 0.5, hy = o.y ?? 0.6, lean = (o.lean || 0) / DEG, P = PROPORTION;
  const lm = Array.from({ length: 33 }, () => ({ x: hx, y: hy, z: 0, v: 0.95 }));
  const toL = (u) => ({ x: u.x / A, y: u.y });
  const at = (base, ang, len) => ({ x: base.x + Math.sin(ang / DEG) * len, y: base.y + Math.cos(ang / DEG) * len });
  const hip = { x: hx * A, y: hy };
  const top = { x: hip.x + Math.sin(lean) * torso, y: hip.y - Math.cos(lean) * torso };
  const across = { x: Math.cos(lean), y: Math.sin(lean) };
  const side = (base, half, s) => ({ x: base.x + across.x * half * torso * s, y: base.y + across.y * half * torso * s });
  const set = (i, p, v = 0.95) => { const q = toL(p); lm[i] = { x: q.x, y: q.y, z: 0, v }; };
  const lSh = side(top, P.shoulderHalf, -1), rSh = side(top, P.shoulderHalf, 1), lHp = side(hip, P.hipHalf, -1), rHp = side(hip, P.hipHalf, 1);
  set(L.L_SHOULDER, lSh); set(L.R_SHOULDER, rSh); set(L.L_HIP, lHp); set(L.R_HIP, rHp);
  const arm = (sh, ang, ei, wi) => { const e = at(sh, ang[0], P.upper * torso), w = at(e, ang[1], P.fore * torso); set(ei, e); set(wi, w); };
  const leg = (hp, ang, ki, ai) => { const k = at(hp, ang[0], P.thigh * torso), n = at(k, ang[1], P.shin * torso); set(ki, k); set(ai, n); };
  arm(lSh, a.armL, L.L_ELBOW, L.L_WRIST); arm(rSh, a.armR, L.R_ELBOW, L.R_WRIST);
  leg(lHp, a.legL, L.L_KNEE, L.L_ANKLE); leg(rHp, a.legR, L.R_KNEE, L.R_ANKLE);
  const head = { x: top.x + Math.sin(lean) * P.head * torso * 0.9, y: top.y - Math.cos(lean) * P.head * torso * 0.9 };
  set(L.NOSE, { x: head.x, y: head.y + 0.1 * torso }); set(7, side(head, 0.2, -1)); set(8, side(head, 0.2, 1)); set(L.L_EYE, side(head, 0.1, -1)); set(L.R_EYE, side(head, 0.1, 1));
  for (const [i, from] of [[31, L.L_ANKLE], [32, L.R_ANKLE]]) lm[i] = { x: lm[from].x, y: lm[from].y + 0.03 * torso, z: 0, v: 0.9 };
  return lm;
}

/* ------------------------------------------------------------------------------------------------------------------ copy the pose */
/* Targets, as angles: arm = [upper, fore], leg = [thigh, shin], the player's own left on the screen's left. Only directions that show in a flat picture
   (a knee lifted straight ahead points at the camera and does not change a leg's angle, so "one leg up" lifts the knee out to the side). */
export const POSE_TARGETS = [
  { id: 'arms-up', name: 'Arms up', armL: [-168, -172], armR: [168, 172], legL: [-6, -4], legR: [6, 4] },
  { id: 't-pose', name: 'T pose', armL: [-90, -90], armR: [90, 90], legL: [-6, -4], legR: [6, 4] },
  { id: 'one-leg', name: 'One leg up', armL: [-35, -35], armR: [35, 35], legL: [-3, -2], legR: [72, 6] },
  { id: 'squat', name: 'Squat', armL: [-40, -20], armR: [40, 20], legL: [-52, 10], legR: [52, -10] },
  { id: 'arms-left', name: 'Arms to the left', armL: [-100, -100], armR: [-100, -100], legL: [-6, -4], legR: [6, 4] }
];
export const TOL = 12, SPAN = 55;                          /* degrees: inside TOL is a full match; SPAN more degrees of error takes it to nothing */
const pct = (err) => Math.round(Math.max(0, Math.min(1, 1 - Math.max(0, err - TOL) / SPAN)) * 100);
/* how well a player's limbs match a target, per limb, 0..100; a limb the model cannot see (a point under SEEN) is null, not zero, so a legs-dropped-out
   frame shows as "no data" instead of looking like a bad match. overall is the mean of the limbs that could be judged. */
export function matchPose(lm, target){
  const ang = limbAngles(lm), vis = (...ix) => ix.every(i => visOf(lm[i]) >= SEEN);
  const limb = (ok, got, want) => ok ? { pct: pct((angleDiff(got[0], want[0]) + angleDiff(got[1], want[1])) / 2), err: (angleDiff(got[0], want[0]) + angleDiff(got[1], want[1])) / 2 } : null;
  const arm = (k) => ang[k], leg = (k) => ang[k];
  const out = {
    armL: limb(vis(L.L_SHOULDER, L.L_ELBOW, L.L_WRIST), [arm('armL').upper, arm('armL').fore], target.armL),
    armR: limb(vis(L.R_SHOULDER, L.R_ELBOW, L.R_WRIST), [arm('armR').upper, arm('armR').fore], target.armR),
    legL: limb(vis(L.L_HIP, L.L_KNEE, L.L_ANKLE), [leg('legL').thigh, leg('legL').shin], target.legL),
    legR: limb(vis(L.R_HIP, L.R_KNEE, L.R_ANKLE), [leg('legR').thigh, leg('legR').shin], target.legR)
  };
  const seen = Object.values(out).filter(Boolean);
  out.overall = seen.length ? Math.round(seen.reduce((s, q) => s + q.pct, 0) / seen.length) : null;
  out.judged = seen.length;
  return out;
}

/* ------------------------------------------------------------------------------------------------------------------ jitter */
/* How much a point wobbles: the root-mean-square distance of its recent positions from their own average, and the farthest one, in pixels of a
   picture of height `height` (1080 on the TV). It is the wobble of the tracker's point while the body is still; while the body moves it measures
   the movement as well, which is why the readout says so. points: [{ x, y }] in H units. */
export function jitterOf(points, height = 1080){
  const n = points.length;
  if (n < 2) return { rms: 0, max: 0, n };
  let mx = 0, my = 0;
  for (const p of points){ mx += p.x; my += p.y; }
  mx /= n; my /= n;
  let s = 0, m = 0;
  for (const p of points){ const d = Math.hypot(p.x - mx, p.y - my); s += d * d; if (d > m) m = d; }
  return { rms: Math.sqrt(s / n) * height, max: m * height, n, mx, my };
}

/* The last `windowS` seconds of every watched joint, for one player and one stream (the raw samples or the smoothed ones). Times are the game's clock. */
export class JitterMeter {
  constructor(windowS = 1){ this.windowS = windowS; this.q = {}; for (const w of WATCHED) this.q[w.key] = []; this.last = 0; }
  add(t, lm){
    this.last = t;
    for (const w of WATCHED){
      const k = lm[w.idx], q = this.q[w.key];
      if (!k) continue;
      q.push({ t, x: k.x * A, y: k.y, v: visOf(k) });
      while (q.length && q[0].t < t - this.windowS) q.shift();
    }
  }
  /* the wobble of one joint over the window, ignoring the samples the model was unsure of (a guess is not a measurement) */
  read(key, height = 1080){
    const pts = (this.q[key] || []).filter(p => p.v >= SEEN);
    return jitterOf(pts, height);
  }
  clear(){ for (const w of WATCHED) this.q[w.key].length = 0; }
}

/* ------------------------------------------------------------------------------------------------------------------ delay */
/* The delay from the camera to the drawn pose, in the parts that can be known.
     camera -> pose (measured when the camera reports its capture time, else counted from the frame's arrival): from the moment the camera took the frame
        the tracker looked at (a video frame callback, `captureTime`; else `receivedTime`) to the moment its pose landed in the tracker. The frame looked at
        is not told to us: it is the newest frame that had arrived when the look began, which is when the pose landed minus the inference time (and, with
        the tracking worker, one more frame, since its answer waits for the next one).
     smoothing lag (measured): the tracker draws between its last two samples, one sample interval behind the newest (seg.iv). The One Euro smoothing adds
        a further lag that depends on how fast you move; it is not counted here.
     screen (assumed): half a frame of the screen's own refresh, 8 ms at 60 Hz.
   NOT in it: the TV's own processing (game mode or not), which only a camera filming the TV and the player can measure. */
export class DelayMeter {
  constructor(){ this.frames = []; this.src = null; this.seen = 0; this.cam = []; this.sample = {}; }
  /* a video frame callback's metadata (only what the browser gives), at callback time `now` */
  frame(now, md){
    const cap = md && md.captureTime != null ? md.captureTime : null, rec = md && md.receivedTime != null ? md.receivedTime : null;
    const at = cap != null ? cap : rec != null ? rec : md && md.presentationTime != null ? md.presentationTime : now;
    this.src = cap != null ? 'capture' : rec != null ? 'received' : md && md.presentationTime != null ? 'presented' : 'callback';
    this.frames.push({ at, now }); this.seen++;
    while (this.frames.length > 90) this.frames.shift();
  }
  /* a player's pose landed in the tracker at `wall` (ms); inferMs: the tracker's smoothed inference time; worker: the tracking worker is in use;
     frameMs: the time between camera frames (1000 / fps) */
  landed(i, wall, inferMs, worker, frameMs){
    const lookAt = wall - (inferMs || 0) - (worker ? (frameMs || 33) : 0);
    let f = null;
    for (let k = this.frames.length - 1; k >= 0; k--) if (this.frames[k].now <= lookAt + 1){ f = this.frames[k]; break; }
    const ms = f ? Math.max(0, wall - f.at) : null;
    (this.cam[i] ||= []).push(ms); if (this.cam[i].length > 30) this.cam[i].shift();
    this.sample[i] = { wall, ms };
  }
  /* the numbers for the readout: camera -> pose, the smoothing lag, the assumed screen part, the total, and how much of it is measured */
  read(i, ivSeconds, refreshMs = 8){
    const xs = (this.cam[i] || []).filter(v => v != null).sort((a, b) => a - b);
    const camMs = xs.length ? xs[Math.floor(xs.length / 2)] : null;
    const smoothMs = ivSeconds != null ? ivSeconds * 1000 : null;
    const total = (camMs != null ? camMs : 0) + (smoothMs != null ? smoothMs : 0) + refreshMs;
    return { camMs, smoothMs, screenMs: refreshMs, totalMs: camMs != null && smoothMs != null ? total : null, camSource: this.src, haveFrames: this.seen > 0 };
  }
}

/* ------------------------------------------------------------------------------------------------------------------ hold still */
/* The 3-second test: the raw and the smoothed wobble of every limb joint for each player who held the test, over the whole three seconds, and whether
   they moved (the averages of the first and last half apart by more than `driftPx`: then the numbers are partly movement, and it says so). */
export class HoldStill {
  constructor(secs = 3){ this.secs = secs; this.t = 0; this.done = false; this.p = {}; }
  add(i, t, raw, smooth){
    if (this.done) return;
    const q = this.p[i] || (this.p[i] = { raw: [], smooth: [], t0: t });
    q.raw.push({ t, lm: raw }); q.smooth.push({ t, lm: smooth });
  }
  /* h: the picture's height in pixels (1080 on the TV) */
  report(h = 1080, driftPx = 24){
    const out = {};
    for (const [i, q] of Object.entries(this.p)){
      const one = (series) => {
        const res = {}; let drift = 0;
        for (const w of WATCHED){
          const pts = series.filter(s => s.lm[w.idx] && visOf(s.lm[w.idx]) >= SEEN).map(s => ({ t: s.t, x: s.lm[w.idx].x * A, y: s.lm[w.idx].y }));
          const r = jitterOf(pts, h);
          if (pts.length >= 6){
            const half = Math.floor(pts.length / 2), avg = (a) => ({ x: a.reduce((s, p) => s + p.x, 0) / a.length, y: a.reduce((s, p) => s + p.y, 0) / a.length });
            const a = avg(pts.slice(0, half)), b = avg(pts.slice(half));
            drift = Math.max(drift, Math.hypot(a.x - b.x, a.y - b.y) * h);
          }
          res[w.key] = { rms: r.rms, max: r.max, n: pts.length, seen: pts.length / Math.max(1, series.length) };
        }
        return { joints: res, drift, moved: drift > driftPx };
      };
      out[i] = { raw: one(q.raw), smooth: one(q.smooth), samples: q.raw.length };
    }
    return out;
  }
}
