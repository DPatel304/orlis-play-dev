/* Two cameras (Settings > Testing > "Two cameras"): matching people across the two views, combining them, and keeping the calibration. Pure numbers, no
   camera, no picture: lists of body points in, a list of body points out, ALWAYS in camera A's picture so the games, the tracker and the filters
   downstream need no change. See stereo.js for the geometry and schedule.js for which camera the model looks at when.

   MATCHING (matchPeople). A's people against B's: the cost of a pair is
     geometry  how far the body's joints are from agreeing with the layout (stereo.js reprojection error, a weighted median over the joints both
               cameras see: 0.02 picture heights is one unit), plus
     size      the body's torso should look the same size to both cameras (they are side by side), and the depth the two pictures give should
               fit the body's size (a body of that size is about so far away), so two people of one build side by side cannot swap partners;
     bands     both cameras found the same player's wristband (a bonus), or different ones (a penalty);
     clothes / shape  the colours (appearance.js) and proportions (shape.js) agree.
   then the best whole pairing (shape.js bestAssignment, the same one that pairs players with bodies), under a gate, so a body is never forced onto a
   partner it does not fit.

   COMBINING (TwoCam.combine). For a matched pair, each joint:
     A sure, B sure, they agree     the two estimates are averaged (B's mapped into A at the body's smoothed depth): a wrist seen twice is steadier
     A unsure or missing, B sure    B's, mapped into A (a depth from the triangulation, or the body's smoothed depth)
     otherwise                      A's, as it is
   A body only B sees (a child behind a grown-up) is mapped into A with the depth it last had (or a size prior) and added, once it has been seen
   steadily and is nowhere near anyone A sees. B's look can be up to a frame older than A's: it is brought forward to A's moment by the velocity of
   the joint (the tracker's own filter, when it can say, else B's own).
   Each body also gets an optional depth field: how far from the cameras (metres) and how far forward each hand is of the body (not used by games).

   FALLBACK. B unplugged, frozen or failing: A alone, a note in the readout, with no break. A failing: B is the main camera (its own picture is the
   game's). The views disagreeing (B moved, or it cannot see the play area): A alone, and the note says so. With the switch off none of this runs.  */
import { A as ASPECT, rotMat, triangulate, mapBtoA, mapBtoAFromB, defaultCalibration, fitCalibration, fitEitherSide, fitAnywhere, scaleByTorso, viewAngle, flOfB, invertCalibration, baselineFrom, loadCalibration, saveCalibration, resetCalibration, TORSO_M } from './stereo.js';
import { bestAssignment, shapeOf, shapeDistance, shapeCost, SHAPE_COST } from './shape.js';
import { Schedule, sceneSignals, KEY_POINTS } from './schedule.js';

const vis = (k) => (k && (k.v ?? k.visibility ?? 1)) || 0;
const TORSO_JOINTS = [11, 12, 23, 24];
export const M = {
  ERR_UNIT: 0.02, GATE: 3.2, MIN_JOINTS: 3, V_MIN: 0.2, BONUS: 6,
  SIZE_UNIT: 0.25, DEPTH_UNIT: 0.4, DEPTH_W: 0.6,
  BAND_YES: 1.2, BAND_NO: 2.5, APPEAR_W: 1.5, SHAPE_W: 1.5
};
export const F = {
  A_SURE: 0.5, B_SURE: 0.6, AGREE: 0.05, B_WEIGHT: 0.8, FILL_V: 0.9,
  ADD_AFTER: 3, V_DEAD: 0.12, B_SURER: 0.12, GUESS_AWAY: 0.06, OFF_EMA: 0.04, OFF_MAX: 0.03, STALE_UNIT: 0.0005, JOINT_EMA: 0.35, NEAR_TORSOS: 0.9, PRED_MAX_S: 0.1, DEPTH_EMA: 0.3, Z_MIN: 0.8, Z_MAX: 9, GUESS_TORSO_M: 0.45
};
export const HEALTH = { LOST_MS: 1500, DISAGREE_MS: 3000, BLIND_MS: 4000, ERR_BAD: 0.045, RATE_BAD: 0.25, ERR_EMA: 0.1 };
export const REFINE = { EVERY_MS: 5000, MIN_PAIRS: 90, KEEP: 600, SAVE_MS: 30000, GAIN: 0.97, MAX_ROT: 0.04, MAX_T: 0.12, MAX_RMS: 0.03 };
export const CALIBRATE_SECS = 20;
/* Camera 2 round the side (guided placement, place-two.js): a layout turned more than WIDE_DEG from A's view is "wide": a body looks a different size to each
   camera, so the size cues compare what the depths say instead. A layout that agreed well and then stops agreeing for BUMP_MS has most likely been knocked:
   it is marked bumped (kept with the layout on this PC) until a walk-around step or the views agreeing again clears it. RECAL_SECS: the quick walk-around. */
export const WIDE_DEG = 20, BUMP_MS = 10000, RECAL_SECS = 10;
/* the match error that says "moved": over BUMP_X times what it settled at after the calibration, and at least BUMP_ERR (picture heights). A small knock
   can leave the views agreeing well enough for the "views disagree" check (HEALTH.ERR_BAD) but not as well as they did. */
export const BUMP_ERR = 0.008, BUMP_X = 3;
const WIDE_COS = Math.cos(WIDE_DEG * Math.PI / 180);

const torso = (lm) => { const sx = (lm[11].x + lm[12].x) / 2, sy = (lm[11].y + lm[12].y) / 2, hx = (lm[23].x + lm[24].x) / 2, hy = (lm[23].y + lm[24].y) / 2; return Math.hypot((hx - sx) * ASPECT, hy - sy); };
const hipOf = (lm) => ({ x: (lm[23].x + lm[24].x) / 2, y: (lm[23].y + lm[24].y) / 2 });
const median = (a) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const wmedian = (items) => {      /* [[value, weight]] */
  const s = items.slice().sort((x, y) => x[0] - y[0]), tot = s.reduce((a, q) => a + q[1], 0);
  if (!(tot > 0)) return null;
  let c = 0; for (const [v, w] of s){ c += w; if (c >= tot / 2) return v; }
  return s[s.length - 1][0];
};
const usable = (lm) => !!lm && lm.length >= 29 && vis(lm[11]) > 0.2 && vis(lm[12]) > 0.2 && vis(lm[23]) > 0.2 && vis(lm[24]) > 0.2;

/* How well body a (A's picture) and body b (B's) agree: { cost, err, z, joints } or null (too little in common to say). ctx: { cal, R, bandsA, bandsB, sigDist } */
export function pairCost(a, b, { cal, R = rotMat(cal.rot), bandsA = null, bandsB = null, sigDist = null, force = false } = {}){
  const es = [], zs = [], zbs = [], wide = R[2][2] < WIDE_COS;
  for (const i of KEY_POINTS){
    const va = vis(a[i]), vb = vis(b[i]), w = Math.min(va, vb);
    if (w < M.V_MIN) continue;
    const tr = triangulate(a[i], b[i], cal, R);
    let e = tr ? tr.err : 0.15;
    if (tr){ zs.push([tr.z, w]); zbs.push([tr.zB, w]); if (tr.z < F.Z_MIN || tr.z > F.Z_MAX) e += 0.08; }
    es.push([e, w * w]);
  }
  if (force && es.length < M.MIN_JOINTS) return { cost: 0, err: 0, z: wmedian(zs), joints: es.length, forced: true };
  if (es.length < M.MIN_JOINTS || !usable(a) || !usable(b)) return null;
  const err = wmedian(es), z = wmedian(zs);
  let cost = err / M.ERR_UNIT;
  const ta = torso(a), tb = torso(b);
  if (!wide){
    if (ta > 0.01 && tb > 0.01) cost += Math.abs(Math.log(ta / tb)) / M.SIZE_UNIT;
    if (z != null && ta > 0.01 && tb > 0.01){
      const zs2 = cal.fl * F.GUESS_TORSO_M / Math.sqrt(ta * tb);       /* the depth a body of this size would be at */
      cost += M.DEPTH_W * Math.abs(Math.log(z / zs2)) / M.DEPTH_UNIT;
    }
  } else {
    /* camera 2 round the side: each camera sees the body at its own depth, so the sizes should differ as the depths (and the lenses) say */
    const zb = wmedian(zbs);
    if (z != null && zb != null && z > 0 && zb > 0 && ta > 0.01 && tb > 0.01){
      cost += Math.abs(Math.log(ta / tb) - Math.log(cal.fl * zb / (flOfB(cal) * z))) / M.SIZE_UNIT;
      const zs2 = cal.fl * F.GUESS_TORSO_M / ta;                        /* the depth from A's view of its size alone */
      cost += M.DEPTH_W * Math.abs(Math.log(z / zs2)) / M.DEPTH_UNIT;
    }
  }
  if (bandsA && bandsB && bandsA.size && bandsB.size){
    let shared = false; for (const k of bandsA) if (bandsB.has(k)) shared = true;
    cost += shared ? -M.BAND_YES : M.BAND_NO;
  }
  if (sigDist != null) cost += M.APPEAR_W * sigDist;
  try {
    const sa = shapeOf(a), sb = shapeOf(b);
    if (sa && sb){ const sig = { v: sa, n: new Float64Array(sa.length).fill(2), looks: 99 }, d = shapeDistance(sig, sb); if (d != null) cost += M.SHAPE_W * shapeCost(d) / SHAPE_COST; }
  } catch (e){ /* (no shape cue) */ }
  return { cost, err, z, joints: es.length };
}

/* A's people against B's. Gives { pairs: [{ i, j, cost, err, z }], unA: [i], unB: [j] }. ctx as pairCost, plus bandsOf(side, index) and sigDist(i, j) hooks.
   one: both sides have exactly one body and the owner is walking about alone (the calibration step): they are the same person, whatever the layout says. */
export function matchPeople(listA, listB, ctx, { one = false } = {}){
  const forceOne = one && listA.length === 1 && listB.length === 1;
  if (forceOne && usable(listA[0]) && usable(listB[0])){
    const c = pairCost(listA[0], listB[0], { ...ctx, force: true });
    return { pairs: [{ i: 0, j: 0, cost: c ? c.cost : 0, err: c ? c.err : 0, z: c ? c.z : null, forced: true }], unA: [], unB: [] };
  }
  const cell = [];
  const options = listA.map((a, i) => {
    cell[i] = [];
    const opts = [];
    listB.forEach((b, j) => {
      const c = pairCost(a, b, { ...ctx, bandsA: ctx.bandsOf ? ctx.bandsOf('A', i) : null, bandsB: ctx.bandsOf ? ctx.bandsOf('B', j) : null, sigDist: ctx.sigDist ? ctx.sigDist(i, j) : null, force: forceOne });
      if (!c || c.cost > M.GATE) return;
      cell[i][j] = c; opts.push({ j, cost: c.cost, c });
    });
    return opts;
  });
  const pick = options.length ? bestAssignment(options, M.BONUS) : new Map();
  const pairs = [], usedB = new Set();
  for (const [i, j] of pick){ const c = cell[i][j]; if (!c) continue; pairs.push({ i, j, cost: c.cost, err: c.err, z: c.z }); usedB.add(j); }
  const usedA = new Set(pairs.map(p => p.i));
  return { pairs, unA: listA.map((_, i) => i).filter(i => !usedA.has(i)), unB: listB.map((_, j) => j).filter(j => !usedB.has(j)) };
}

/* ---------- the coordinator ---------- */
export class TwoCam {
  constructor({ cal = null, storage, sched = null } = {}){
    this.storage = storage;
    this.cal = cal || loadCalibration(storage) || defaultCalibration(1);
    this.R = rotMat(this.cal.rot);
    this.sched = sched || new Schedule({ R: 30 });
    this.reset(0);
  }
  reset(now = 0){
    this.latest = { A: null, B: null };             /* { people, t } */
    this.frameAt = { A: now, B: now };               /* when a new picture last came, per camera (health) */
    this.failed = { A: null, B: null };
    this.tracks = []; this.nextId = 1;
    this.status = 'ok'; this.note = ''; this.since = now;
    this.errEma = null; this.rateEma = null; this.badFor = 0; this.blindFor = 0; this.lastCombine = null;
    this.buf = []; this.refineAt = now; this.saveAt = now; this.dirty = false; this.torsoSamples = [];
    this.run = null; this.lastRun = null; this.oneToOne = []; this.agreedAt = null; this.bumpedAt = null; this.goodErr = null; this.driftFor = 0;
    this.stats = { combined: 0, filled: 0, fused: 0, added: 0, matched: 0, aOnly: 0, bOnly: 0 };
    this.info = null;
  }

  /* ---- the schedule ---- */
  /* the tracker's call: a new picture is waiting from A and/or B (avail); gives 'A', 'B' or null */
  plan(now, avail, opts = {}){
    if (avail.A) this.frame('A', now);
    if (avail.B) this.frame('B', now);
    if (this.run && now - this.run.at >= this.run.secs * 1000) this.finishCalibration(now);
    return this.sched.plan(now, avail, opts);
  }
  /* a new picture came from a camera (not necessarily looked at): it is alive */
  frame(cam, now){ this.frameAt[cam] = now; if (this.failed[cam] && now - this.failed[cam].at > 2000) this.failed[cam] = null; }
  /* is the second camera in use (not lost, not disagreeing)? and is A */
  lost(cam, now){ return !!this.failed[cam] || now - this.frameAt[cam] > HEALTH.LOST_MS; }
  fail(cam, now, why = 'failed'){ this.failed[cam] = { at: now, why }; }
  recovered(cam){ this.failed[cam] = null; }

  /* a look finished: camera `cam`'s people (landmark lists in that camera's own picture, mirrored) at time t (ms) */
  onLook(cam, people, t){
    this.latest[cam] = { people, t };
    if (cam === 'B') this._trackB(people, t);
  }
  _trackB(people, t){
    const tr = this.tracks, used = new Set();
    for (const lm of people){
      if (!usable(lm)) continue;
      const h = hipOf(lm); let best = null, bd = 0.2;
      for (const k of tr){ if (used.has(k)) continue; const d = Math.hypot((k.hip.x - h.x) * ASPECT, k.hip.y - h.y); if (d < bd){ bd = d; best = k; } }
      if (!best){ best = { id: this.nextId++, hip: h, lm: null, vel: null, t, age: 0, depth: null, everMatched: false, seen: t }; tr.push(best); }
      used.add(best);
      if (best.lm && t > best.t){
        const dt = (t - best.t) / 1000;
        if (!best.vel) best.vel = best.lm.map(() => ({ x: 0, y: 0 }));
        for (let i = 0; i < lm.length && i < best.lm.length; i++){ if (vis(lm[i]) < 0.5 || vis(best.lm[i]) < 0.5) continue; const v = best.vel[i]; v.x += ((lm[i].x - best.lm[i].x) / dt - v.x) * 0.3; v.y += ((lm[i].y - best.lm[i].y) / dt - v.y) * 0.3; }
      }
      best.lm = lm; best.hip = h; best.t = t; best.seen = t; best.age++;
      lm.track = best;
    }
    this.tracks = tr.filter(k => t - k.seen < 1500);
  }

  /* ---- the health of the pair ---- */
  /* who is the main camera: A, unless A is lost and B is not */
  main(now){ return this.lost('A', now) && !this.lost('B', now) ? 'B' : 'A'; }
  usable(now){ return this.status === 'ok' && !this.lost('A', now) && !this.lost('B', now) && !!this.latest.A && !!this.latest.B; }

  /* ---- combining ---- */
  /* The people the tracker is to be given at time tA (ms): A's, with B's help. opts: { velocity(lmA, k) -> {x, y} | null (the tracker's filters' speed for the body
     nearest this one, picture heights a second), calm (the switch), expected (players in the game), sigDist, bandsOf }. Gives { people, info }; with
     nothing to combine, A's own list. */
  combine(tA, opts = {}){
    const now = tA, main = this.main(now);
    const La = this.latest.A, Lb = this.latest.B;
    const info = { mode: this.sched.mode, status: this.status, main, pairs: 0, aOnly: 0, bOnly: 0, filled: 0, fused: 0, err: null, note: this.note };
    this.stats.combined++;
    this.info = info;
    if (main === 'B'){ info.status = 'a-lost'; info.note = 'camera A failed: camera B is the main camera'; this.note = info.note; this._setStatusNote(now, 'a-lost'); return { people: Lb ? Lb.people : [], info }; }
    if (this.status === 'a-lost') this._setStatusNote(now, 'ok');
    const A = La ? La.people : [];
    this.scene = sceneSignals(A, opts.expected || 0);
    if (!Lb || this.lost('B', now)){
      if (this.status === 'ok' || this.status === 'b-lost'){ this._setStatusNote(now, 'b-lost'); }
      info.status = this.status; info.note = this.note;
      return { people: A, info };
    }
    if (this.status === 'b-lost') this._setStatusNote(now, 'ok');
    const B = this._predictB(Lb, tA);
    const calibrating = !!this.run;
    const m = matchPeople(A, B, { cal: this.cal, R: this.R, bandsOf: opts.bandsOf, sigDist: opts.sigDist }, { one: calibrating });
    this.stats.matched += m.pairs.length;
    this._health(now, A, B, m, opts);
    this._collect(now, A, B, m);
    if (this.status !== 'ok'){ info.status = this.status; info.note = this.note; return { people: A, info }; }
    const out = A.slice(), depthOf = [];
    for (const p of m.pairs){
      const r = this._fuse(A[p.i], B[p.j], B[p.j].track, tA, Lb.t, opts);
      out[p.i] = r.lm; info.filled += r.filled; info.fused += r.fused;
    }
    info.pairs = m.pairs.length; info.aOnly = m.unA.length; this.stats.aOnly += m.unA.length;
    info.err = m.pairs.length ? median(m.pairs.map(p => p.err)) : null;
    /* people only B sees: mapped into A's picture, once seen steadily and nowhere near anyone A sees */
    for (const j of m.unB){
      const b = B[j], k = b.track;
      if (!k || k.age < F.ADD_AFTER || !usable(b)) continue;
      const lm = this._fromB(b, k, tA, Lb.t, opts);
      if (!lm) continue;
      const h = hipOf(lm), t = torso(lm) || 0.1;
      /* a duplicate of someone A sees but could not pair (not of a body that has its own partner: that is a person standing behind them) */
      if (out.some((o, idx) => { if (idx < A.length && !m.unA.includes(idx)) return false; const ho = hipOf(o); return Math.hypot((ho.x - h.x) * ASPECT, ho.y - h.y) < Math.max(torso(o), t) * F.NEAR_TORSOS; })) continue;
      out.push(lm); info.bOnly++; this.stats.added++;
    }
    this.stats.filled += info.filled; this.stats.fused += info.fused; this.stats.bOnly += info.bOnly;
    return { people: out, info };
  }

  /* B's people brought forward to A's moment (a copy) */
  _predictB(Lb, tA){
    const dt = Math.max(0, Math.min(F.PRED_MAX_S, (tA - Lb.t) / 1000));
    return Lb.people.map(lm => { const o = lm.map(k => ({ ...k })); if (lm.track) o.track = lm.track; if (lm.tag !== undefined) o.tag = lm.tag; o.dt = dt; return o; });
  }

  /* one matched pair: A's body with B's help */
  _fuse(a, b, trk, tA, tB, opts){
    const cal = this.cal, R = this.R, ageB = Math.max(0, (tA - tB) / 1000), dtB = Math.min(F.PRED_MAX_S, ageB);
    /* the body's depth: from the joints of its torso both cameras see (triangulated), smoothed over looks and kept with B's track */
    const zs = [];
    for (const i of TORSO_JOINTS){ if (Math.min(vis(a[i]), vis(b[i])) < 0.6) continue; const tr = triangulate(a[i], b[i], cal, R); if (tr && tr.z > F.Z_MIN && tr.z < F.Z_MAX) zs.push(tr.z); }
    let z = trk && trk.depth != null ? trk.depth : null;
    const zNow = median(zs);
    if (zNow != null){ z = z == null ? zNow : z + (zNow - z) * F.DEPTH_EMA; if (trk){ trk.depth = z; trk.everMatched = true; } }
    if (z == null) z = this._sizeDepth(a);
    const out = a.map(k => ({ ...k })); let filled = 0, fused = 0, swapped = 0;
    const vel = (k) => { const v = opts.velocity ? opts.velocity(a, k) : null; if (v) return v; const t = trk && trk.vel && trk.vel[k]; return t || null; };
    const hands = [null, null];
    for (let i = 0; i < a.length; i++){
      const ka = a[i], kb = b[i], va = vis(ka), vb = vis(kb);
      if (!kb || vb < F.B_SURE) continue;
      /* this joint's own depth, smoothed over looks (a hand held forward of the body stays forward): from this look when both cameras are sure of the joint;
         else the last it had, else the body's */
      const jz = trk ? (trk.jz || (trk.jz = new Array(a.length).fill(null))) : null;
      let zi = jz && jz[i] != null ? jz[i] : z;
      /* A is "sure" of a joint that B, clearly surer, puts well away from where the joint was in depth (the real model often guesses a hidden limb with high
         confidence: a grey patch over a forearm, a person in front): the joint is B's, at the depth it had */
      if (va >= F.A_SURE && vb >= va + F.B_SURER && zi != null){
        const mp = mapBtoA(kb, zi, cal, R);
        if (mp && Math.hypot((mp.x - ka.x) * ASPECT, mp.y - ka.y) > F.GUESS_AWAY){
          out[i].x = mp.x; out[i].y = mp.y; out[i].z = kb.z ?? out[i].z; out[i].v = Math.min(F.FILL_V, vb * F.FILL_V); if (out[i].visibility !== undefined) out[i].visibility = out[i].v;
          filled++; swapped++; continue;
        }
      }
      if (va >= F.A_SURE){
        const tr = triangulate(ka, kb, cal, R);
        if (tr && tr.z > F.Z_MIN && tr.z < F.Z_MAX){
          const near = z != null ? Math.max(z - 0.7, Math.min(z + 0.7, tr.z)) : tr.z;
          if (jz) jz[i] = jz[i] == null ? near : jz[i] + (near - jz[i]) * F.JOINT_EMA;
          zi = near;           /* (this look's own: the two pictures then agree about where the joint is, and B adds what A's noise lacks) */
          if (i === 15 || i === 16) hands[i - 15] = zi;
        }
      }
      if (zi == null) continue;
      const mb = mapBtoA(kb, zi, cal, R);
      if (!mb) continue;
      const v = vel(i); if (v && dtB > 0 && Math.hypot(v.x, v.y) > F.V_DEAD){ mb.x += v.x * dtB; mb.y += v.y * dtB; }
      /* what is steady in how B's estimate differs from A's (the layout is a little off for this joint, or this depth) is taken out slowly, so B adds only what A's
         shake lacks, never a lean of its own */
      const off = trk ? (trk.off || (trk.off = new Array(a.length).fill(null))) : null;
      const apartNow = Math.hypot((mb.x - ka.x) * ASPECT, mb.y - ka.y);          /* (before the steady offset: a real disagreement is not "steady") */
      if (off && va >= F.A_SURE && apartNow <= F.AGREE){
        const o = off[i] || (off[i] = { x: ka.x - mb.x, y: ka.y - mb.y });
        o.x += ((ka.x - mb.x) - o.x) * F.OFF_EMA; o.y += ((ka.y - mb.y) - o.y) * F.OFF_EMA;
      }
      if (off && off[i] && apartNow <= F.AGREE){ const o = off[i]; mb.x += Math.max(-F.OFF_MAX, Math.min(F.OFF_MAX, o.x)); mb.y += Math.max(-F.OFF_MAX, Math.min(F.OFF_MAX, o.y)); }
      else if (off && off[i] && va < F.A_SURE){ const o = off[i]; mb.x += Math.max(-F.OFF_MAX, Math.min(F.OFF_MAX, o.x)); mb.y += Math.max(-F.OFF_MAX, Math.min(F.OFF_MAX, o.y)); }
      if (va >= F.A_SURE){
        if (apartNow > F.AGREE) continue;
        /* B's picture is up to a frame older than A's: while the joint moves, its estimate is only as good as the prediction, so it counts for less (still: all of it) */
        const unc = v ? 0.5 * Math.hypot(v.x, v.y) * ageB : 0, wa = va, wb = vb * F.B_WEIGHT / (1 + (unc / F.STALE_UNIT) ** 2), s = wa + wb;
        out[i].x = (ka.x * wa + mb.x * wb) / s; out[i].y = (ka.y * wa + mb.y * wb) / s;
        out[i].v = Math.max(va, vb); if (out[i].visibility !== undefined) out[i].visibility = out[i].v;
        /* Calm hands: the body's wrist and the other camera's, blended by a weight that follows smoothly (calm.js calmIn) */
        if (opts.calm && (i === 15 || i === 16)){ (out.calmIn || (out.calmIn = [null, null]))[i - 15] = { body: { x: ka.x, y: ka.y }, band: { x: mb.x, y: mb.y }, w: wb / s, rec: false }; }
        fused++;
      } else {
        out[i].x = mb.x; out[i].y = mb.y; out[i].z = kb.z ?? out[i].z;
        const inside = mb.x >= 0 && mb.x <= 1 && mb.y >= 0 && mb.y <= 1;
        out[i].v = inside ? Math.min(F.FILL_V, vb * F.FILL_V) : Math.min(0.2, vb); if (out[i].visibility !== undefined) out[i].visibility = out[i].v;
        filled++;
      }
    }
    if (a.tag !== undefined) out.tag = a.tag;
    if (z != null){
      const hz = (w) => hands[w] != null && z != null ? Math.max(-1, Math.min(1, z - hands[w])) : null;
      out.depthInfo = { z, hands: [hz(0), hz(1)], both: true };
    }
    return { lm: out, filled, fused, swapped };
  }
  /* the depth a body of this size would be at (metres): a size prior, for a body no camera has measured */
  _sizeDepth(lm){ const t = torso(lm); return t > 0.01 ? Math.max(F.Z_MIN, Math.min(F.Z_MAX, this.cal.fl * F.GUESS_TORSO_M / t)) : null; }
  /* the same from B's picture with B's lens: the depth along B's own view */
  _sizeDepthB(lm){ const t = torso(lm); return t > 0.01 ? Math.max(F.Z_MIN, Math.min(F.Z_MAX, flOfB(this.cal) * F.GUESS_TORSO_M / t)) : null; }
  /* a body of B's at depth zB along B's view: its hips' depth in A's frame */
  _depthAFromB(lm, zB){
    if (zB == null) return null;
    const h = hipOf(lm), fb = flOfB(this.cal), R = this.R, d = [(h.x - 0.5) * ASPECT * zB / fb, (h.y - 0.5) * zB / fb, zB];
    const z = R[2][0] * d[0] + R[2][1] * d[1] + R[2][2] * d[2] + this.cal.t[2];
    return z > F.Z_MIN * 0.5 ? Math.min(F.Z_MAX, z) : null;
  }
  /* camera 2 is round the side (more than WIDE_DEG from A's view) */
  isWide(){ return this.R[2][2] < WIDE_COS; }

  /* B's body mapped whole into A's picture (nobody in A matches it): the depth it last had, or the size prior */
  _fromB(b, trk, tA, tB, opts){
    const cal = this.cal, R = this.R, dtB = Math.max(0, Math.min(F.PRED_MAX_S, (tA - tB) / 1000));
    /* the depth it last had (A's), or, for camera 2 round the side, its size in B's picture says how far it is from B (not from A) */
    const wide = this.isWide(), zB = trk && trk.depth != null || !wide ? null : this._sizeDepthB(b);
    const z = trk && trk.depth != null ? trk.depth : wide ? this._depthAFromB(b, zB) : this._sizeDepth(b);
    if (z == null) return null;
    const out = [];
    for (let i = 0; i < b.length; i++){
      const kb = b[i], mb = vis(kb) > 0.05 ? (zB != null ? mapBtoAFromB(kb, zB, cal, R) : mapBtoA(kb, z, cal, R)) : null;
      if (!mb){ out.push({ x: 0.5, y: 0.5, z: kb.z ?? 0, v: 0 }); continue; }
      const v = trk && trk.vel && trk.vel[i]; if (v && dtB > 0 && Math.hypot(v.x, v.y) > F.V_DEAD){ mb.x += v.x * dtB; mb.y += v.y * dtB; }
      out.push({ x: mb.x, y: mb.y, z: kb.z ?? 0, v: Math.min(F.FILL_V, vis(kb) * 0.85) });
    }
    if (b.tag !== undefined) out.tag = b.tag;
    out.fromB = true; out.depthInfo = { z, hands: [null, null], both: false };
    return out;
  }

  /* ---- is the pair of views trustworthy? ---- */
  _health(now, A, B, m, opts){
    const dt = this.lastCombine == null ? 0 : Math.min(500, now - this.lastCombine); this.lastCombine = now;
    const sureA = A.filter(lm => usable(lm) && KEY_POINTS.filter(i => vis(lm[i]) >= 0.5).length >= 8);
    const sureB = B.filter(lm => usable(lm));
    if (m.pairs.length){ const e = median(m.pairs.map(p => p.err)); this.errEma = this.errEma == null ? e : this.errEma + (e - this.errEma) * HEALTH.ERR_EMA; }
    /* of A's sure bodies, the share B has a partner for (when B sees anyone at all) */
    if (sureA.length && sureB.length){
      const got = m.pairs.filter(p => sureA.includes(A[p.i])).length, r = got / sureA.length;
      this.rateEma = this.rateEma == null ? r : this.rateEma + (r - this.rateEma) * HEALTH.ERR_EMA;
    }
    const bad = (this.errEma != null && this.errEma > HEALTH.ERR_BAD) || (sureA.length && sureB.length && this.rateEma != null && this.rateEma < HEALTH.RATE_BAD);
    this.badFor = bad ? this.badFor + dt : 0;
    const blind = sureA.length > 0 && sureB.length === 0 && !this.run;
    this.blindFor = blind ? this.blindFor + dt : 0;
    /* a calibrated layout that has been agreeing well: the error it settles at (goodErr). If the error stays well above that (or the views disagree outright)
       for BUMP_MS, camera 2 was most likely knocked or moved: A alone, and marked until it is calibrated again or put back */
    const driftAt = this.goodErr == null ? null : Math.max(BUMP_ERR, this.goodErr * BUMP_X);
    if (this.cal.fitted && this.status === 'ok' && !bad && this.errEma != null && this.errEma < HEALTH.ERR_BAD * 0.6 && (driftAt == null || this.errEma < driftAt * 0.66)){
      this.agreedAt = now;
      this.goodErr = this.goodErr == null ? this.errEma : this.goodErr + (this.errEma - this.goodErr) * 0.02;
    }
    const drift = this.cal.fitted && !this.run && driftAt != null && this.errEma != null && this.errEma > driftAt && m.pairs.length > 0;
    this.driftFor = drift ? (this.driftFor || 0) + dt : 0;
    if (this.cal.fitted && !this.cal.bumped && this.agreedAt != null && sureA.length && sureB.length && (this.driftFor > BUMP_MS || (this.status === 'disagree' && this.badFor > BUMP_MS))){
      this._markBumped(now);
      if (this.status === 'ok'){ this._setStatusNote(now, 'disagree'); this.sched.parked = true; }
    }
    if (this.status === 'ok'){
      if (this.badFor > HEALTH.DISAGREE_MS){ this._setStatusNote(now, 'disagree'); this.sched.parked = true; }
      else if (this.blindFor > HEALTH.BLIND_MS){ this._setStatusNote(now, 'blind'); this.sched.parked = true; }
    } else if (this.status === 'disagree' || this.status === 'blind'){
      /* looked at again every so often: the matching is tried on (A alone still goes on) and the status clears when the views agree again */
      if (!this.run) this._tryAgain(now, A, B, m);
    }
    /* walking about alone in both views (one body each): collect to try the other side / refit */
    if (A.length === 1 && B.length === 1 && usable(A[0]) && usable(B[0])){ this.oneToOne.push({ a: A[0], b: B[0], t: now }); if (this.oneToOne.length > 40) this.oneToOne.shift(); }
  }
  _tryAgain(now, A, B, m){
    const sureA = A.filter(lm => usable(lm)), sureB = B.filter(lm => usable(lm));
    /* (a camera marked as moved must agree as well as it did before: put back where it was) */
    const agreeAt = this.cal.bumped ? Math.max(BUMP_ERR, (this.goodErr || 0) * 2) : HEALTH.ERR_BAD * 0.6;
    if (m.pairs.length && sureA.length && m.pairs.length >= Math.min(sureA.length, sureB.length) && median(m.pairs.map(p => p.err)) < agreeAt){
      this.badFor = 0; this.blindFor = 0; this.errEma = median(m.pairs.map(p => p.err)); this.rateEma = 1; this._setStatusNote(now, 'ok'); this.sched.parked = false;
      if (this.cal.bumped) this._clearBumped(now);       /* (put back where it was) */
      return;
    }
    /* one body each, and the layout does not fit: perhaps B is on the other side (side by side only: a camera round the side is found again by the walk-around step) */
    if (!this.isWide() && this.oneToOne.length >= 20 && now - (this._sideAt || 0) > 4000){
      this._sideAt = now;
      const pairs = this.oneToOne.flatMap(({ a, b }) => KEY_POINTS.filter(i => Math.min(vis(a[i]), vis(b[i])) >= 0.6).map(i => ({ a: a[i], b: b[i] })));
      if (pairs.length >= 60){
        const cur = fitCalibration(pairs, this.cal, { iters: 0 }), other = fitEitherSide(pairs);
        if (other.rms != null && other.rms < 0.012 && (cur.rms == null || other.rms < cur.rms * 0.5)){ this.setCalibration(other.cal, other.rms, other.n, now); this.badFor = 0; this.blindFor = 0; this.errEma = other.rms; this.rateEma = 1; this._setStatusNote(now, 'ok'); this.sched.parked = false; }
      }
    }
  }
  _setStatusNote(now, status){
    if (status === this.status && status !== 'ok') return;
    this.status = status === 'b-lost' ? 'b-lost' : status; this.since = now;
    this.note = { ok: '', 'b-lost': 'camera B stopped: using camera A alone', 'a-lost': 'camera A failed: camera B is the main camera',
      disagree: 'the two views disagree (camera moved?): using camera A alone. Run the walk-around step', blind: 'camera B cannot see the play area: using camera A alone' }[status] || '';
    if (status === 'disagree' && this.cal.bumped) this.note = 'camera 2 has moved: using camera A alone. Calibrate again (10 s)';
    if (status === 'ok') this.sched.parked = false;
  }

  /* ---- the calibration ---- */
  setCalibration(cal, rms = null, n = 0, now = 0){
    this.cal = { ...cal, rms, n, fitted: true, at: Date.now() }; delete this.cal.bumped; this.R = rotMat(this.cal.rot);
    this.agreedAt = now; this.goodErr = null; this.driftFor = 0;
    this.dirty = true; this._save(now, true);
  }
  /* camera 2 was knocked: kept with the layout (so the prompt survives a restart) until it is calibrated again or put back */
  _markBumped(now){
    this.cal = { ...this.cal, bumped: Date.now() }; this.bumpedAt = now; this.agreedAt = null; this.driftFor = 0;
    this.note = 'camera 2 has moved: using camera A alone. Calibrate again (10 s)';
    this.dirty = true; this._save(now, true);
  }
  _clearBumped(now){ const c = { ...this.cal }; delete c.bumped; this.cal = c; this.bumpedAt = null; this.dirty = true; this._save(now, true); }
  /* has camera 2 been knocked since it was calibrated (and not put back or calibrated again)? */
  bumped(){ return !!this.cal.bumped; }
  _save(now, force = false){
    if (!this.dirty || (!force && now - this.saveAt < REFINE.SAVE_MS)) return;
    this.saveAt = now; this.dirty = false; saveCalibration(this.cal, this.storage);
  }
  resetCal(now = 0){
    resetCalibration(this.storage);
    this.cal = defaultCalibration(this.cal.t[0] >= 0 ? 1 : -1); this.R = rotMat(this.cal.rot);
    this.buf = []; this.errEma = null; this.rateEma = null; this.badFor = 0; this.blindFor = 0;
    if (this.status !== 'a-lost') this._setStatusNote(now, 'ok');
    this.sched.parked = false;
  }
  /* Swap A and B: the same layout seen from the other camera, the views and tracks swapped */
  swap(now = 0){
    this.cal = invertCalibration(this.cal); this.R = rotMat(this.cal.rot);
    [this.latest.A, this.latest.B] = [this.latest.B, this.latest.A]; [this.frameAt.A, this.frameAt.B] = [this.frameAt.B, this.frameAt.A]; [this.failed.A, this.failed.B] = [this.failed.B, this.failed.A];
    this.tracks = []; this.buf = []; this.errEma = null; this.rateEma = null; this.badFor = 0; this.blindFor = 0;
    this.sched.reset(now); this.sched.parked = false; this._setStatusNote(now, 'ok'); this.dirty = true; this._save(now, true);
  }
  /* the joints both cameras are sure of, from the pairs that matched well: kept for refining the layout (and for the walk-around step) */
  _collect(now, A, B, m){
    if (!m.pairs.length) return;
    const calibrating = !!this.run;
    for (const p of m.pairs){
      if (!calibrating && (p.cost > 1.8)) continue;
      const a = A[p.i], b = B[p.j];
      for (const i of KEY_POINTS){
        if (Math.min(vis(a[i]), vis(b[i])) < 0.7) continue;
        const q = { a: { x: a[i].x, y: a[i].y }, b: { x: b[i].x, y: b[i].y } };
        (calibrating ? this.run.pairs : this.buf).push(q);
      }
      if (calibrating && this.run.bodies.length < 400) this.run.bodies.push({ a, b });
      const trs = [];
      for (const [s, h] of [[11, 23], [12, 24]]) if (Math.min(vis(a[s]), vis(b[s]), vis(a[h]), vis(b[h])) >= 0.7){ const t1 = triangulate(a[s], b[s], this.cal, this.R), t2 = triangulate(a[h], b[h], this.cal, this.R); if (t1 && t2) trs.push(Math.hypot(t1.P[0] - t2.P[0], t1.P[1] - t2.P[1], t1.P[2] - t2.P[2])); }
      if (trs.length && torso(a) > 0.14){ this.torsoSamples.push(median(trs)); if (this.torsoSamples.length > 200) this.torsoSamples.shift(); }
    }
    if (this.buf.length > REFINE.KEEP) this.buf.splice(0, this.buf.length - REFINE.KEEP);
    if (calibrating){ this._runStep(now); return; }
    if (this.status === 'ok' && now - this.refineAt > REFINE.EVERY_MS && this.buf.length >= REFINE.MIN_PAIRS) this._refine(now);
    this._save(now);
  }
  /* slow refinement during play: a few damped steps from where the layout is, kept only if it fits better and has not moved far */
  _refine(now){
    this.refineAt = now;
    const r = fitCalibration(this.buf, this.cal, { iters: 4, prior: 0.35 });
    if (!r.moved || r.rms == null || r.rms0 == null) return;
    const dRot = Math.hypot(r.cal.rot[0] - this.cal.rot[0], r.cal.rot[1] - this.cal.rot[1], r.cal.rot[2] - this.cal.rot[2]);
    const dT = Math.hypot(r.cal.t[0] - this.cal.t[0], r.cal.t[1] - this.cal.t[1], r.cal.t[2] - this.cal.t[2]);
    if (r.rms < r.rms0 * REFINE.GAIN && r.rms < REFINE.MAX_RMS){
      const k = Math.min(1, REFINE.MAX_ROT / Math.max(dRot, 1e-9), REFINE.MAX_T / Math.max(dT, 1e-9));
      const cal = { ...r.cal };
      if (k < 1){ cal.rot = this.cal.rot.map((v, i) => v + (r.cal.rot[i] - v) * k); cal.t = this.cal.t.map((v, i) => v + (r.cal.t[i] - v) * k); }
      this.cal = { ...cal, rms: r.rms, n: (this.cal.n || 0) + 1, fitted: true, at: this.cal.at }; this.R = rotMat(this.cal.rot); this.dirty = true;
      this.refines = (this.refines || 0) + 1;
    }
  }

  /* the walk-around-and-wave step: about 20 s of walking about in view of both cameras and waving; every joint both cameras are sure of is a pair */
  startCalibration(now, secs = CALIBRATE_SECS){
    this.run = { at: now, secs, pairs: [], bodies: [], looks: 0 };
    this.lastRun = null;
    if (this.status === 'disagree' || this.status === 'blind'){ this.status = 'ok'; this.note = ''; this.sched.parked = false; this.badFor = 0; this.blindFor = 0; }
  }
  _runStep(now){
    const r = this.run; if (!r) return;
    r.looks++;
    if (now - r.at >= r.secs * 1000) this.finishCalibration(now);
  }
  /* the state of the step for the screen: { left (s), pairs, looks, ... } or null */
  calibrationState(now){
    const r = this.run; if (!r) return null;
    return { left: Math.max(0, r.secs - (now - r.at) / 1000), pairs: r.pairs.length, looks: r.looks, secs: r.secs };
  }
  /* done (or stopped early): fit, keep it only if it is good, say how it went */
  finishCalibration(now){
    const r = this.run; if (!r) return this.lastRun;
    this.run = null;
    const out = { at: now, pairs: r.pairs.length, looks: r.looks, ok: false, reason: '', rms0: null, rms: null };
    if (r.pairs.length < 60){ out.reason = r.looks < 5 ? 'Camera B and camera A did not see the same person. Check that B sees the play area.' : 'Not enough of you was in both pictures. Walk around in the middle, in view of both cameras, and wave.'; }
    else {
      const first = !this.cal.fitted || this.cal.bumped;
      /* side by side (the layout, or where it was), and camera 2 anywhere round the side, worked out from nothing: the better one, preferring the first when they are close */
      const near = first ? fitEitherSide(r.pairs, { iters: 14 }) : fitCalibration(r.pairs, this.cal, { iters: 14 });
      let res = near;
      if (first || near.rms == null || near.rms > 0.012){
        const any = fitAnywhere(r.pairs);
        if (any.rms != null && (near.rms == null || any.rms < near.rms * 0.8)) res = { ...any, rms0: near.rms0 };
      }
      /* round the side, the pictures say which way B is but not how far: body size does (a torso is about TORSO_M) */
      if (res.anywhere || (res.cal && viewAngle(res.cal) > WIDE_DEG)){
        const Rc = rotMat(res.cal.rot), torsos = [];
        for (const { a, b } of r.bodies) for (const [sI, hI] of [[11, 23], [12, 24]]){
          if (Math.min(vis(a[sI]), vis(b[sI]), vis(a[hI]), vis(b[hI])) < 0.7) continue;
          const t1 = triangulate(a[sI], b[sI], res.cal, Rc), t2 = triangulate(a[hI], b[hI], res.cal, Rc);
          if (t1 && t2) torsos.push(Math.hypot(t1.P[0] - t2.P[0], t1.P[1] - t2.P[1], t1.P[2] - t2.P[2]));
        }
        res = { ...res, cal: scaleByTorso(res.cal, torsos) };
      }
      out.rms0 = res.rms0; out.rms = res.rms; out.angle = res.cal ? viewAngle(res.cal) : null;
      if (res.rms == null || res.rms > 0.02){ out.reason = 'The two pictures do not agree well enough (error ' + (res.rms == null ? '?' : (res.rms * 100).toFixed(1) + '% of the picture') + '). Check that both cameras are steady, and that you were in view of both the whole time.'; }
      else { this.setCalibration(res.cal, res.rms, res.n, now); out.ok = true; out.reason = 'Calibrated.'; this.errEma = res.rms; this.rateEma = 1; this.badFor = 0; this.blindFor = 0; this._setStatusNote(now, 'ok'); this.sched.parked = false; this.buf = r.pairs.slice(-REFINE.KEEP); }
    }
    this.lastRun = out;
    return out;
  }

  /* ---- what the readout says ---- */
  baselineEstimate(){
    if (this.torsoSamples.length < 20) return null;
    return baselineFrom(median(this.torsoSamples), this.cal.baseline || 1);
  }
  /* the share of the bodies B finds that show their back: no face points to be seen though the shoulders and hips are, or the shoulders the other way round (null: no bodies) */
  backsFraction(){
    const L2 = this.latest.B; if (!L2) return null;
    const bodies = L2.people.filter(lm => usable(lm) && Math.min(vis(lm[11]), vis(lm[12]), vis(lm[23]), vis(lm[24])) >= 0.6);
    if (!bodies.length) return null;
    const back = (lm) => (vis(lm[0]) < 0.3 && vis(lm[2]) < 0.3 && vis(lm[5]) < 0.3) || lm[11].x > lm[12].x + 0.02;
    return bodies.filter(back).length / bodies.length;
  }
  readout(now){
    const m = this.sched.measured(now), mode = this.sched.mode;
    return {
      mode, status: this.status, note: this.note, main: this.main(now),
      looksA: m.A, looksB: m.B, cost: this.sched.cost(mode), parked: !!this.sched.parked,
      calibration: { fitted: !!this.cal.fitted, rms: this.cal.rms, n: this.cal.n, baseline: this.baselineEstimate(), height: this.cal.t[1], rot: this.cal.rot, angle: this.cal.fitted ? viewAngle(this.cal) : null, bumped: !!this.cal.bumped },
      calibrating: this.calibrationState(now), lastRun: this.lastRun, err: this.errEma,
      stats: { ...this.stats }
    };
  }
  line(now){
    const r = this.readout(now);
    const base = `two cameras: ${r.mode}${r.parked ? ' (B parked)' : ''}, A ${r.looksA.toFixed(0)}/s, B ${r.looksB.toFixed(0)}/s (${r.cost.toFixed(1)}x one camera)`;
    const cal = r.calibrating ? `calibrating: ${Math.ceil(r.calibrating.left)} s left, ${r.calibrating.pairs} pairs` : r.calibration.fitted ? `calibrated, error ${r.calibration.rms == null ? '?' : (r.calibration.rms * 100).toFixed(1) + '%'}, ${Math.round(r.calibration.angle)}° from A${r.calibration.bumped ? ', MOVED' : ''}` : 'layout as asked for (not calibrated)';
    return [base, cal + (r.err != null && r.status === 'ok' ? `, match error ${(r.err * 100).toFixed(1)}%` : ''), ...(r.note ? ['! ' + r.note] : [])];
  }
}
