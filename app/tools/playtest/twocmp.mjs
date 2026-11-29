/* Single camera against two, on the synthetic two-view rig (twoview.mjs), through the REAL tracker (pose._assign and the filters) and the real two-camera
   code (schedule.js, stereo.js, crossview.js). Run by tools/twocam-sim.mjs. Everything is deterministic for a seed; the clock is the simulation's (120
   steps a second, A captured at 30 a second and B half a frame later, the tracker "called" every step).

   Scenarios:
     hidden-child   a grown-up stands in the middle, a child walks behind them (a metre further back) for 8 s, waving, and comes out again
     crossing       two players of one size, one a step behind the other, trade places every 7.5 s
     four           the family of four wanders about the room, crossing now and then
     b-unplugged    the family again; camera B is unplugged half way
     wave           two players wave both hands at about 1.3 a second (for the lag against the truth)
   Measured, single against dual: hidden-child loss (the share of looks, while the child is behind, that nobody is tracked at their place), identity
   swaps (metrics.mjs, exact from the rig's truth), wrist jitter (drawn wrist speed while the raw one is near still), lag (against the truth, by the
   delay that best matches the drawn wrist to the real one), the wrist's error against the truth, the dropouts, and the model looks a second per camera.   */
import { TwoView } from './twoview.mjs';
import { TrackMetrics } from './metrics.mjs';
import { TwoCam } from '../../src/tracking/crossview.js';
import { Schedule } from '../../src/tracking/schedule.js';
import { forceSwitches, SWITCH_KEYS } from '../../src/tracking/switches.js';
import { defaultCalibration } from '../../src/tracking/stereo.js';
import { L } from '../../src/tracking/pose-shared.js';
import { A } from './rig.mjs';

export const STEP = 1 / 120, CAP_MS = 1000 / 30;

export function scenarios(rig){
  rig.LINEUPS['hc'] = [{ kind: 'adult', x: 0.5 }, { kind: 'child', x: 0.3 }];
  rig.LINEUPS['2x'] = [{ kind: 'child', x: 0.3, layer: 0 }, { kind: 'child', x: 0.7, layer: 1 }];
  const wander = { act(ctx, p, now){ if (!(p.mem.next > now)){ p.mem.next = now + 4 + p.rng() * 4; p.walkTo(0.12 + p.rng() * 0.76); } } };
  const cross = { act(ctx, p, now){ const home = p.mem.home ??= p.sx; p.walkTo(Math.floor(now / 7.5) % 2 ? 1 - home : home); } };
  const crossFast = { act(ctx, p, now){ const home = p.mem.home ??= p.sx; p.walkTo(Math.floor(now / 4) % 2 ? 1 - home : home); } };
  const wave = (p, now, amp = 0.05) => {
    const f = Math.sin(now * 2 * Math.PI * 1.3);
    p.L.goal(p.shoulderOf('l').x - 0.02 + amp * f, p.J.topY - p.armLen * 0.35, now);
    p.R.goal(p.shoulderOf('r').x + 0.02 + amp * Math.sin(now * 2 * Math.PI * 1.3 + 1), p.J.topY - p.armLen * 0.35, now);
  };
  /* the child's hiding: the world x that puts them just behind the grown-up in A's picture (a little to the side B is on, so B sees round the grown-up), whatever their depth */
  const hide = { act(ctx, p, now){
    if (!p.isChild){ if (now > 4 && now < 20) wave(p, now, 0.03); return; }
    const w = ctx.tv, behind = now >= 5 && now < 14;
    p.dzGoal = behind ? 1.0 : 0;
    const adult = w.persons.find(q => !q.isChild), z0 = w.cal.fl / p.ppm, xA = behind ? w.truthA(adult).hip.x + 0.035 : 0.3;                      /* where they should appear in A */
    p.walkTo(0.5 + (xA - 0.5) * (z0 + p.dz) / z0);
    if (behind) wave(p, now, 0.04);
  } };
  const waveBrain = { act(ctx, p, now){ if (now > 2) wave(p, now, 0.07); } };
  return [
    { id: 'hidden-child', lineup: 'hc', brain: hide, secs: 22, window: [7, 14], hide: 1 },
    { id: 'crossing', lineup: '2x', brain: cross, secs: 45, extra: { 1: { dz: 0.5 } } },
    { id: 'crossing-hard', lineup: '2x', brain: crossFast, secs: 45, extra: { 1: { dz: 0.25 } }, jitter: 0.004 },
    { id: 'four', lineup: '4m', brain: wander, secs: 60, extra: { 1: { dz: -0.4 }, 2: { dz: -0.4 } } },
    { id: 'b-unplugged', lineup: '4m', brain: wander, secs: 40, extra: { 1: { dz: -0.4 }, 2: { dz: -0.4 } }, unplug: 20 },
    { id: 'wave', lineup: '2m', brain: waveBrain, secs: 20, lag: true }
  ];
}

const apart = (a, b) => Math.hypot((a.x - b.x) * A, a.y - b.y);
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;

/* the delay (ms) that best matches the drawn wrist series to the true one: [{ t (s), v }] each; positive: the drawn hand is behind */
function lagAgainst(truth, drawn){
  if (truth.length < 30 || drawn.length < 30) return null;
  const at = (s, t) => { let lo = 0, hi = s.length - 1; if (t <= s[0].t) return s[0].v; if (t >= s[hi].t) return s[hi].v; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (s[m].t <= t) lo = m; else hi = m; } const k = (t - s[lo].t) / (s[hi].t - s[lo].t || 1); return s[lo].v + (s[hi].v - s[lo].v) * k; };
  let best = null;
  for (let d = -40; d <= 260; d += 4){
    let e = 0, n = 0;
    for (const q of drawn){ const tt = q.t - d / 1000; if (tt < truth[0].t || tt > truth[truth.length - 1].t) continue; const x = at(truth, tt) - q.v; e += x * x; n++; }
    if (n > 20 && (best == null || e / n < best.e)) best = { d, e: e / n };
  }
  return best ? best.d : null;
}

/* one run. dual: use camera B. slowMode: force the machine-is-slow signal (to see the alternation). Gives the numbers. */
/* The owner's walk-around-and-wave step (20 s, one person walking about and waving in view of both cameras), on the same rig: gives a TwoCam whose layout it fitted
   (and the step's own report). The layout it starts from is the one the owner is asked for: 1 m, level, parallel; the truth is a little different. */
export function walkCalibrate({ pose, rig, seed, jitter = 0.0018, secs = 20 }){
  rig.LINEUPS['1w'] = [{ kind: 'adult', x: 0.5 }];
  const memStore = { v: null, getItem(){ return this.v; }, setItem(k, v){ this.v = v; }, removeItem(){ this.v = null; } };
  const tv = new TwoView('1w', seed, { jitter }), tc = new TwoCam({ cal: defaultCalibration(1), storage: memStore });
  const brain = { act(ctx, p, now){
    if (!(p.mem.next > now)){ p.mem.next = now + 2.5 + p.rng() * 2; p.walkTo(0.2 + p.rng() * 0.6); p.dzGoal = p.rng() * 1.4 - 0.2; }
    const f = Math.sin(now * 2 * Math.PI * 1.1);
    p.L.goal(p.shoulderOf('l').x - 0.02 + 0.05 * f, p.J.topY - p.armLen * 0.3, now);
    p.R.goal(p.shoulderOf('r').x + 0.02, p.J.topY + p.armLen * 0.2 * (1 + f), now);
  } };
  let tms = 0, nextA = 0, nextB = CAP_MS / 2, capA = null, capB = null, availA = false, availB = false;
  tc.startCalibration(0, secs);
  for (let n = 0; n < Math.round((secs + 1) / STEP) && tc.run; n++){
    tms += STEP * 1000; tv.step(STEP, brain, {});
    if (tms >= nextA){ capA = tv.capture('A'); availA = true; nextA += CAP_MS; }
    if (tms >= nextB){ capB = tv.capture('B'); availB = true; nextB += CAP_MS; }
    tc.sched.update(tms, { scene: null });
    const cam = tc.plan(tms, { A: availA, B: availB });
    if (cam === 'A'){ availA = false; tc.onLook('A', capA.map(d => d.lm), tms); tc.combine(tms, {}); }
    else if (cam === 'B'){ availB = false; tc.onLook('B', capB.map(d => d.lm), tms); }
  }
  const report = tc.lastRun || tc.finishCalibration(tms);
  tc.calReport = report;
  return tc;
}

export function run({ pose, rig, sc, seed, dual, jitter: jit = 0.0018, slow = false, cap = 4, calibrated = false, unplug = sc.unplug, on = [] }){
  const jitter = sc.jitter ?? jit;
  forceSwitches(Object.fromEntries(Object.keys(SWITCH_KEYS).map(k => [k, (k === 'twocam' && dual) || on.includes(k)])));
  rig.resetPose(pose);
  const tv = new TwoView(sc.lineup, seed, { jitter, extra: sc.extra || {} });
  const memStore = { v: null, getItem(){ return this.v; }, setItem(k, v){ this.v = v; }, removeItem(){ this.v = null; } };
  /* calibrated: 'walk' (the owner's 20 s step first), 'truth' (the true layout: the best the step could do), or false (only the layout the owner is asked for) */
  let walked = null;
  if (dual && calibrated === 'walk') walked = walkCalibrate({ pose, rig, seed: seed + 100, jitter });
  const tc = dual ? new TwoCam({ cal: calibrated === 'truth' || calibrated === true ? { ...tv.cal, t: tv.cal.t.slice(), fitted: true } : walked ? walked.cal : defaultCalibration(1), storage: memStore }) : null;
  const metrics = new TrackMetrics();
  pose.cap = cap;
  const per = { A: 0, B: 0 }, byMode = {}, gaps = [];
  let tms = 0, nextA = 0, nextB = CAP_MS / 2, capA = null, capB = null, availA = false, availB = false, lastAssign = 0, lastB = null;
  let looksIn = 0, lostLooks = 0, wristN = 0, wristSum = 0, lastLookAt = null;
  const wT = [], wD = [];
  const t0 = sc.window ? sc.window[0] : 0, t1 = sc.window ? sc.window[1] : 0;
  const child = tv.persons.find(p => p.isChild), ctx = { tv };
  const asSeconds = () => tms / 1000;
  pose.clock = () => tms;
  const total = Math.round(sc.secs / STEP);
  let unplugged = false;
  for (let n = 0; n < total; n++){
    tms += STEP * 1000;
    if (unplug != null && !unplugged && tms >= unplug * 1000){ tv.bOn = false; unplugged = true; }
    tv.step(STEP, sc.brain, ctx);
    if (tms >= nextA){ capA = tv.capture('A'); availA = true; nextA += CAP_MS; }
    if (tms >= nextB){ if (tv.bOn){ capB = tv.capture('B'); availB = true; } nextB += CAP_MS; }
    let look = null;
    if (dual){
      tc.sched.update(tms, { slow, scene: tc.scene || null });
      look = tc.plan(tms, { A: availA, B: availB });
    } else if (availA) look = 'A';
    if (look === 'A'){
      availA = false; per.A++;
      (byMode[dual ? tc.sched.mode : 'single'] ||= { A: 0, B: 0, ms: 0 }).A++;
      const dt = Math.min(0.1, (tms - lastAssign) / 1000 || 1 / 30); lastAssign = tms;
      let people = capA.map(d => d.lm);
      if (dual){
        tc.onLook('A', people, tms);
        const r = tc.combine(tms, { expected: pose.players.filter(p => p.present).length, calm: false });
        people = r.people;
      }
      pose._assign(people, dt);
      pose.at(tms);
      if (lastLookAt != null) gaps.push(tms - lastLookAt); lastLookAt = tms;
      metrics.step(asSeconds(), dt, pose, people, new Map(people.map(lm => [lm, lm.tag])));
      looksIn++;
      /* the truth against what was tracked: each real person gets the nearest tracked player, once each (nearest pairs first) */
      const truths = tv.persons.map(p => ({ p, tr: tv.truthA(p) })), pairs = [];
      for (const T of truths) pose.players.forEach((q, i) => { if (q.present && q.at && q.lm) pairs.push({ T, q, d: apart(q.at, T.tr.hip) }); });
      pairs.sort((x, y) => x.d - y.d);
      const gotT = new Map(), usedQ = new Set();
      for (const { T, q, d } of pairs){ if (d > 0.15 || gotT.has(T) || usedQ.has(q)) continue; gotT.set(T, q); usedQ.add(q); }
      if (child && sc.window && asSeconds() >= t0 && asSeconds() < t1){ if (!gotT.has(truths.find(T => T.p === child))) lostLooks++; }
      for (const [T, q] of gotT){
        for (const [k, w] of [[L.L_WRIST, T.tr.lw], [L.R_WRIST, T.tr.rw]]){ if (w.x < 0 || w.x > 1 || w.y < 0 || w.y > 1) continue; wristSum += apart(q.lm[k], w); wristN++; }
        if (sc.lag && T.p.idx === 0){ wT.push({ t: asSeconds(), v: T.tr.rw.y }); }
      }
    } else if (look === 'B'){
      availB = false; per.B++;
      (byMode[tc.sched.mode] ||= { A: 0, B: 0, ms: 0 }).B++;
      tc.onLook('B', capB.map(d => d.lm), tms);
    }
    if (look !== 'A'){ pose.at(tms); }
    metrics.drawnAt(asSeconds(), pose);
    if (sc.lag){ const q = pose.players.find(q => q.present && q.at && apart(q.at, tv.truthA(tv.persons[0]).hip) < 0.15); if (q && q.lm) wD.push({ t: asSeconds(), v: q.lm[L.R_WRIST].y }); }
  }
  const m = metrics.result(), secs = sc.secs;
  const after = unplug != null ? gaps.filter((g, i) => i > 0) : gaps;
  void after;
  const out = {
    dual, looksA: per.A / secs, looksB: per.B / secs, swaps: m.swaps, wrongLooks: m.wrongLooks, mergedFlips: m.mergedFlips, dropouts: m.dropouts, missFrames: m.missFrames,
    jumps: m.jumps.during + m.jumps.after + m.jumps.other, jitterDrawn: m.jitterDrawn, jitterRaw: m.jitterRaw, wristErr: wristN ? wristSum / wristN : null,
    hiddenLoss: sc.window ? lostLooks / Math.max(1, looksIn * (t1 - t0) / secs) : null,
    lagMs: sc.lag ? lagAgainst(wT, wD) : null, maxGapMs: gaps.length ? Math.max(...gaps) : null,
    modes: dual ? Object.fromEntries(Object.entries(byMode).map(([k, v]) => [k, v])) : null, final: dual ? tc.readout(tms) : null, calReport: walked ? walked.calReport : null, tc
  };
  forceSwitches(null);
  return out;
}

/* the schedule alone: each mode for 10 s of a 30 fps pair of cameras, the tracker called 120 times a second. Gives looks a second per camera and the cost against one camera. */
export function scheduleTable(){
  const rows = [];
  for (const [mode, sig] of [['default', { scene: { hard: false, easy: false } }], ['easy', { scene: { hard: false, easy: true } }], ['hard', { scene: { hard: true, easy: false } }], ['slow', { slow: true, scene: null }]]){
    const s = new Schedule({ R: 30 }); s.reset(0);
    let aWait = false, bWait = false, aN = 0, bN = 0; const cnt = { A: 0, B: 0 };
    for (let t = 0; t < 14000; t += 1000 / 120){
      while (aN * CAP_MS <= t){ aWait = true; aN++; }
      while (bN * CAP_MS + CAP_MS / 2 <= t){ bWait = true; bN++; }
      s.update(t, sig);
      const cam = s.plan(t, { A: aWait, B: bWait });
      if (cam === 'A') aWait = false; else if (cam === 'B') bWait = false;
      if (cam && t >= 4000) cnt[cam]++;
    }
    rows.push({ mode, A: cnt.A / 10, B: cnt.B / 10, cost: (cnt.A + cnt.B) / 10 / 30, reached: s.mode });
  }
  return rows;
}
