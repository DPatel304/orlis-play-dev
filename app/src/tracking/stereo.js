/* Two cameras (Settings > Testing > "Two cameras"; off unless the owner turns it on): the geometry. Pure numbers, no camera, no picture.

   THE SETUP. Two identical webcams under the TV, about 1 m apart, the same height, parallel, facing the room. Camera A is the game's: every
   output stays in A's picture (x across, y down, both 0..1 of the picture; landmarks arrive mirrored, as pose.js has them). B's pose is
   given RELATIVE to A: where B's centre is in A's frame (t, metres: x right, y down, z forward) and how B is turned (rot: a rotation vector,
   radians, B's axes into A's). Both cameras are a pinhole with the same focal length fl (picture heights: 0.5 / tan(half the vertical view);
   a C922's 78 degree diagonal is about 43 degrees up and down, fl 1.26), the picture's middle as the centre of view.

   WHAT IS WORKED OUT. A point seen in both pictures is a ray from each camera: triangulate() takes the point halfway between them (and says how
   far each picture is from it: the reprojection error, in picture heights). A point seen only by B can be put into A's picture if its depth is
   known or guessed (mapBtoA). fitCalibration() refines the layout (the rotation, the direction of the baseline, fl) from pairs of the same
   body point in the two pictures, by a few damped least-squares steps held close to the layout it started from: with no data it stays put.
   The baseline's length is the layout's (1 m): the pictures alone cannot say it. baselineFrom() guesses it from body size, for the
   "cameras too close together" warning only.                                                                                            */
export const A = 16 / 9;
export const FL = 1.26;                         /* a C922's vertical view of about 43 degrees */
export const BASELINE = 1.0;                    /* metres: the layout */
export const CAL_KEY = 'orlis_twocam_cal';

const vec = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(a[0], a[1], a[2]) };

/* The layout the owner is asked for: B to the side of A, level, parallel. side +1: B is to the right in the (mirrored) picture, -1 to the left. */
export function defaultCalibration(side = 1){
  return { v: 1, fl: FL, t: [side >= 0 ? BASELINE : -BASELINE, 0, 0], rot: [0, 0, 0], baseline: BASELINE, n: 0, rms: null, fitted: false, at: 0 };
}

/* a rotation vector into a 3x3 matrix (rows) */
export function rotMat(r){
  const th = Math.hypot(r[0], r[1], r[2]);
  if (th < 1e-12) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const x = r[0] / th, y = r[1] / th, z = r[2] / th, c = Math.cos(th), s = Math.sin(th), k = 1 - c;
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
}
const mulV = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
const mulTV = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
/* the rotation matrix back into a rotation vector */
function rotVec(M){
  const tr = M[0][0] + M[1][1] + M[2][2], c = Math.max(-1, Math.min(1, (tr - 1) / 2)), th = Math.acos(c);
  if (th < 1e-9) return [0, 0, 0];
  const s = 2 * Math.sin(th);
  return [(M[2][1] - M[1][2]) / s * th, (M[0][2] - M[2][0]) / s * th, (M[1][0] - M[0][1]) / s * th];
}

/* The same layout seen from the other camera (Swap A and B): B's pose in A's frame becomes A's in B's (and each camera keeps its own lens). */
export function invertCalibration(cal){
  const R = rotMat(cal.rot), t = mulTV(R, cal.t).map(v => -v);
  const Rt = [[R[0][0], R[1][0], R[2][0]], [R[0][1], R[1][1], R[2][1]], [R[0][2], R[1][2], R[2][2]]];
  const out = { ...cal, t, rot: rotVec(Rt) };
  if (cal.flB){ out.fl = cal.flB; out.flB = cal.fl; }
  return out;
}

/* Camera B's own lens (a battery camera with a wider lens than A's): cal.flB when the layout has one, else the same as A's. */
export const flOfB = (cal) => cal.flB || cal.fl;

/* ---------- a camera anywhere round the side (guided placement) ----------
   How far B's view is turned from A's, in degrees: 0 side by side and parallel (the layout above), about 45 to 90 round the side of the
   play area (the best place for a second camera: it sees round a grown-up), over 120 behind the players (it sees backs). */
export function viewAngle(cal){
  const R = rotMat(cal.rot);
  return Math.acos(Math.max(-1, Math.min(1, R[2][2]))) * 180 / Math.PI;
}
/* A starting guess for B placed round the side: turned by yaw degrees (about the up axis) and looking at the middle of the play area, `D` metres
   in front of A; B stands D metres from that middle. Positive yaw: B on the side of the picture's left (x negative), and the other way. */
export function sideCalibration(yawDeg, D = 3){
  const y = yawDeg * Math.PI / 180, t = [-D * Math.sin(y), 0, D - D * Math.cos(y)];
  return { ...defaultCalibration(t[0] >= 0 ? 1 : -1), t, rot: [0, y, 0], baseline: Math.hypot(...t) };
}
export const SIDE_YAWS = [20, 35, 50, 65, 80, 95, 110];
export const SIDE_DEPTHS = [2.5, 3.5];

/* A picture point's ray in its camera's frame (not unit length: z is fl). */
export const rayOf = (k, fl) => [(k.x - 0.5) * A, k.y - 0.5, fl];
export function projectA(P, fl){ return P[2] > 1e-6 ? { x: 0.5 + fl * P[0] / (P[2] * A), y: 0.5 + fl * P[1] / P[2] } : null; }
export function projectB(P, cal, R = rotMat(cal.rot)){ const q = mulTV(R, vec.sub(P, cal.t)); return projectA(q, flOfB(cal)); }

/* The point seen at a (in A's picture) and b (in B's): its place in A's frame (metres), the depth z, and how far each picture is from where the
   point would be seen (picture heights; the reprojection error). null when the rays do not meet in front of both cameras. */
export function triangulate(a, b, cal, R = rotMat(cal.rot)){
  const d1 = rayOf(a, cal.fl), d2 = mulV(R, rayOf(b, flOfB(cal))), t = cal.t;
  const a11 = vec.dot(d1, d1), a12 = -vec.dot(d1, d2), a22 = vec.dot(d2, d2), b1 = vec.dot(d1, t), b2 = -vec.dot(d2, t);
  const det = a11 * a22 - a12 * a12;
  if (Math.abs(det) < 1e-9) return null;                      /* (parallel rays: at infinity) */
  const lam = (b1 * a22 - a12 * b2) / det, mu = (a11 * b2 - a12 * b1) / det;
  if (lam <= 0 || mu <= 0) return null;
  const P1 = d1.map(v => v * lam), P2 = [t[0] + d2[0] * mu, t[1] + d2[1] * mu, t[2] + d2[2] * mu];
  const P = [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2, (P1[2] + P2[2]) / 2];
  const pa = projectA(P, cal.fl), pb = projectB(P, cal, R);
  if (!pa || !pb) return null;
  const errA = Math.hypot((pa.x - a.x) * A, pa.y - a.y), errB = Math.hypot((pb.x - b.x) * A, pb.y - b.y);
  const zB = mulTV(R, vec.sub(P, t))[2];                       /* (the depth along B's own view: for the size of a body in B's picture) */
  return { P, z: P[2], zB, errA, errB, err: Math.hypot(errA, errB) / Math.SQRT2 };
}

/* A point seen only by B, at depth z from A (metres along A's view): where it is in A's picture. null if the ray cannot reach that depth. */
export function mapBtoA(b, z, cal, R = rotMat(cal.rot)){
  const d = mulV(R, rayOf(b, flOfB(cal)));
  if (d[2] < 1e-6) return null;
  const mu = (z - cal.t[2]) / d[2];
  if (!(mu > 0)) return null;
  return projectA([cal.t[0] + d[0] * mu, cal.t[1] + d[1] * mu, z], cal.fl);
}
/* A point seen only by B, at depth zB along B's own view: where it is in A's picture (for a camera round the side, where a body's size in B's
   picture says how far it is from B, not from A). */
export function mapBtoAFromB(b, zB, cal, R = rotMat(cal.rot)){
  const fb = flOfB(cal), d = rayOf(b, fb).map(v => v * zB / fb), q = mulV(R, d);
  return projectA([q[0] + cal.t[0], q[1] + cal.t[1], q[2] + cal.t[2]], cal.fl);
}
/* A point of A's at depth z: where B sees it (the other way) */
export function mapAtoB(a, z, cal, R = rotMat(cal.rot)){
  const d = rayOf(a, cal.fl), P = d.map(v => v * z / d[2]);
  return projectB(P, cal, R);
}

/* ---------- fitting the layout from pairs ---------- */
export const PRIOR = { rot: 0.09, e: 0.35, fl: 0.12 };      /* how far the data may pull: radians, the baseline direction's sideways share, picture heights of fl */
const huber = (r, d) => { const a = Math.abs(r); return a <= d ? 1 : d / a; };

function paramsOf(cal){
  const s = cal.t[0] >= 0 ? 1 : -1;
  return [cal.rot[0], cal.rot[1], cal.rot[2], cal.t[1] / (Math.abs(cal.t[0]) || 1), cal.t[2] / (Math.abs(cal.t[0]) || 1), cal.fl, s];
}
function calOf(p, base){
  const s = p[6], t = [s, p[3], p[4]], n = Math.hypot(...t), L = base.baseline || BASELINE;
  const out = { ...base, rot: [p[0], p[1], p[2]], t: t.map(v => v / n * L), fl: p[5], baseline: L, v: 1 };
  if (base.flB) out.flB = base.flB * p[5] / base.fl;            /* (B's own lens keeps its share of A's) */
  return out;
}
/* the residuals (picture heights) of every pair, then the prior's */
function residuals(pairs, cal, R, out){
  let n = 0;
  for (const { a, b, w } of pairs){
    const tr = triangulate(a, b, cal, R);
    if (!tr){ out[n++] = 0.2 * w; out[n++] = 0.2 * w; continue; }
    out[n++] = tr.errA * w; out[n++] = tr.errB * w;
  }
  return n;
}
function solve(M, v){
  const n = v.length, a = M.map((r, i) => [...r, v[i]]);
  for (let i = 0; i < n; i++){
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    if (Math.abs(a[p][i]) < 1e-14) return null;
    [a[i], a[p]] = [a[p], a[i]];
    for (let r = i + 1; r < n; r++){ const f = a[r][i] / a[i][i]; for (let c = i; c <= n; c++) a[r][c] -= f * a[i][c]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--){ let s = a[i][n]; for (let c = i + 1; c < n; c++) s -= a[i][c] * x[c]; x[i] = s / a[i][i]; }
  return x;
}

/* pairs: [{ a: {x,y}, b: {x,y}, w? }] the same body point in A's and B's pictures. init: the layout to start from (and stay near). Gives
   { cal, rms, rms0, n }: rms the reprojection error (picture heights) over the pairs that fit, before (rms0) and after. `prior` scales how
   tightly the layout is held (1: as the owner's setup; 0.3 for slow refinement during play: a layout that is already good moves little). */
export function fitCalibration(pairs, init = defaultCalibration(1), { iters = 12, prior = 1, delta = 0.02, maxPairs = 500 } = {}){
  let use = pairs.length > maxPairs ? pairs.filter((_, i) => i % Math.ceil(pairs.length / maxPairs) === 0) : pairs;
  use = use.map(q => ({ a: q.a, b: q.b, w: q.w ?? 1 }));
  const nP = 7, P0 = paramsOf(init);
  const pri = [PRIOR.rot, PRIOR.rot, PRIOR.rot, PRIOR.e, PRIOR.e, PRIOR.fl].map(s => s / Math.max(0.05, prior));
  const rmsOf = (cal) => {
    const R = rotMat(cal.rot), r = new Float64Array(use.length * 2), n = residuals(use, cal, R, r);
    const e = []; for (let i = 0; i < n; i += 2) e.push(Math.hypot(r[i], r[i + 1]) / Math.SQRT2 / (use[i / 2].w || 1));
    e.sort((x, y) => x - y);
    const keep = e.slice(0, Math.max(1, Math.floor(e.length * 0.9)));
    return keep.length ? Math.sqrt(keep.reduce((s, x) => s + x * x, 0) / keep.length) : null;
  };
  if (use.length < 6) return { cal: init, rms: rmsOf(init), rms0: rmsOf(init), n: use.length, moved: false };
  let P = P0.slice(), lambda = 1e-3;
  const cost = (p) => {
    const cal = calOf(p, init), R = rotMat(cal.rot), r = new Float64Array(use.length * 2), n = residuals(use, cal, R, r);
    let c = 0; for (let i = 0; i < n; i += 2){ const e = Math.hypot(r[i], r[i + 1]), h = huber(e, delta); c += h * e * e; }
    for (let i = 0; i < 6; i++){ const d = (p[i] - P0[i]) / pri[i]; c += d * d * 1e-3 * use.length / 50; }
    return c;
  };
  const rms0 = rmsOf(init);
  let cur = cost(P);
  for (let it = 0; it < iters; it++){
    /* numeric Jacobian of the weighted residual vector, and the normal equations with a damping term */
    const cal = calOf(P, init), R = rotMat(cal.rot), r0 = new Float64Array(use.length * 2), n = residuals(use, cal, R, r0);
    const wts = []; for (let i = 0; i < n; i += 2) wts.push(huber(Math.hypot(r0[i], r0[i + 1]), delta));
    const J = [];
    for (let k = 0; k < 6; k++){
      const h = k < 3 ? 1e-4 : k < 5 ? 1e-3 : 1e-3, Q = P.slice(); Q[k] += h;
      const c2 = calOf(Q, init), r1 = new Float64Array(use.length * 2); residuals(use, c2, rotMat(c2.rot), r1);
      const col = new Float64Array(n); for (let i = 0; i < n; i++) col[i] = (r1[i] - r0[i]) / h;
      J.push(col);
    }
    const Hm = Array.from({ length: 6 }, () => new Array(6).fill(0)), g = new Array(6).fill(0);
    for (let a = 0; a < 6; a++){
      for (let b = a; b < 6; b++){ let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * J[b][i] * wts[i >> 1]; Hm[a][b] = Hm[b][a] = s; }
      let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * r0[i] * wts[i >> 1]; g[a] = s;
    }
    const wp = 1e-3 * use.length / 50;
    for (let a = 0; a < 6; a++){ Hm[a][a] += 2 * wp / (pri[a] * pri[a]); g[a] += 2 * wp * (P[a] - P0[a]) / (pri[a] * pri[a]); }
    let improved = false;
    for (let tries = 0; tries < 6 && !improved; tries++){
      const Hd = Hm.map((row, i) => row.map((v, j) => i === j ? v * (1 + lambda) + 1e-12 : v));
      const step = solve(Hd, g.map(v => -v));
      if (!step){ lambda *= 10; continue; }
      const Q = P.slice(); for (let k = 0; k < 6; k++) Q[k] += step[k];
      Q[5] = Math.max(0.8, Math.min(2.0, Q[5]));
      const c = cost(Q);
      if (c < cur){ P = Q; cur = c; lambda = Math.max(1e-6, lambda / 3); improved = true; }
      else lambda *= 8;
    }
    if (!improved) break;
  }
  const cal = calOf(P, init), rms = rmsOf(cal);
  return { cal, rms, rms0, n: use.length, moved: true };
}

/* Tries B on the right of A, then on the left, and keeps the better: for the first fit, when the owner has not said which side B is on. */
export function fitEitherSide(pairs, opts){
  const r1 = fitCalibration(pairs, defaultCalibration(1), opts), r2 = fitCalibration(pairs, defaultCalibration(-1), opts);
  return (r1.rms ?? Infinity) <= (r2.rms ?? Infinity) ? r1 : r2;
}

/* B anywhere round the side, from nothing (the first walk-around after B was placed, or after it was moved): every starting guess of
   sideCalibration (both sides, SIDE_YAWS, SIDE_DEPTHS) gets a few loose steps on a share of the pairs, the best three a full fit on all of
   them, and the best of those is kept. The fit is held only loosely (prior 0.05): there is no layout to stay near. The scale (how far B is) is
   the guess's; scaleByTorso puts it right from body size. Gives what fitCalibration gives, plus anywhere: true. */
export function fitAnywhere(pairs, { iters = 14, quick = 5, sample = 150 } = {}){
  const sub = pairs.length > sample ? pairs.filter((_, i) => i % Math.ceil(pairs.length / sample) === 0) : pairs;
  const tries = [];
  for (const D of SIDE_DEPTHS) for (const y of SIDE_YAWS) for (const s of [1, -1]){
    const r = fitCalibration(sub, sideCalibration(s * y, D), { iters: quick, prior: 0.05 });
    if (r.rms != null) tries.push(r);
  }
  tries.sort((a, b) => a.rms - b.rms);
  let best = null;
  for (const t of tries.slice(0, 3)){
    const r = fitCalibration(pairs, t.cal, { iters, prior: 0.05 });
    if (r.rms != null && (!best || r.rms < best.rms)) best = r;
  }
  return best ? { ...best, rms0: null, anywhere: true } : { cal: defaultCalibration(1), rms: null, rms0: null, n: pairs.length, moved: false, anywhere: true };
}
/* The scale of a layout from body size: torsos (shoulder to hip, metres at the layout's scale, triangulated) against a real one (TORSO_M).
   Gives the layout with B moved to where it really is (the direction is the pictures', the distance is the bodies'), or the layout as it was. */
export function scaleByTorso(cal, torsos){
  const ok = torsos.filter(v => v > 0.05).sort((a, b) => a - b);
  if (ok.length < 10) return cal;
  const med = ok[ok.length >> 1], k = TORSO_M / med;
  if (!(k > 0.2 && k < 5)) return cal;
  return { ...cal, t: cal.t.map(v => v * k), baseline: (cal.baseline || Math.hypot(...cal.t)) * k };
}

/* ---------- how far apart the cameras are (the warning only) ---------- */
/* From one adult-sized body seen by both: the torso's length measured on the layout's baseline against a real torso (TORSO_M): the baseline
   scales the same way. torso3D: the triangulated shoulders-to-hips length (metres, at the layout's baseline). Gives metres. */
export const TORSO_M = 0.5;
export const baselineFrom = (torso3D, base = BASELINE) => torso3D > 0.05 ? base * TORSO_M / torso3D : null;

/* ---------- keeping the layout on this PC ---------- */
let mem = null;
export function loadCalibration(storage){
  try {
    const raw = storage === undefined ? (typeof localStorage !== 'undefined' ? localStorage.getItem(CAL_KEY) : null) : storage.getItem(CAL_KEY);
    const c = raw ? JSON.parse(raw) : mem;
    if (c && c.v === 1 && Array.isArray(c.t) && Array.isArray(c.rot) && c.t.length === 3 && Number.isFinite(c.fl) && c.t.every(Number.isFinite) && c.rot.every(Number.isFinite)) return c;
  } catch (e){ /* (the layout, below) */ }
  return null;
}
export function saveCalibration(cal, storage){
  mem = cal;
  try { (storage === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : storage)?.setItem(CAL_KEY, JSON.stringify(cal)); } catch (e){ /* (kept for this visit only) */ }
}
export function resetCalibration(storage){
  mem = null;
  try { (storage === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : storage)?.removeItem(CAL_KEY); } catch (e){ /* (nothing stored) */ }
}
