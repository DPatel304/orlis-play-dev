/* Jitter benchmark: how much what is DRAWN from the tracker shivers, and how far behind it is, measured on landmark streams the REAL
   MediaPipe pose model gave (test/fixtures/jitter-streams.json, numbers only: made by tools/jitter-capture.mjs from one still photo plus
   synthetic camera noise and slow motion).

     cd app && node tools/jitter-bench.mjs [--chains none,calm,steady,calm+steady,...] [--streams lite-normal,...] [--json] [--filter kf|euro]
                                           [--fixture file] [--pacing] [--cost]

   Each chain is a set of Testing switches (calm, steady, bands, hands). The stream's looks (30 a second) go through the REAL tracker's
   `_apply` (the One Euro filters, Steadier hands, Calm hands), and what is drawn is read 60 times a second (`pose.at`) the way the screen does:
     orb     the glow orb every game draws (toolbox/handfeel.js HandFeel: its own light One Euro, the pull; x, y as the engine reads them: cx ?? dx ?? x)
     cursor  the menu cursor's dot (toolbox/cursor.js easeCursor, then an Orb)
     figure  the wrist of the figure / silhouette (p.clm ?? p.lm), and torso = the mean over shoulders, hips and nose
     honest  the hand the games hit with (hands.x, y) - for reference, never changed by Calm hands
     raw     the model's own wrist
   Units: thousandths of the picture's height (mH; x counts 16/9), milliseconds.
     rest    RMS (2D, about the mean) and peak-to-peak (the box diagonal) of the drawn point over the STILL part (5 s)
     slow    the picture drifts 6 px a second out and back (about 17 mH/s): RMS of what is left after a straight line is fitted to each leg
             (so it is jitter, not motion), and the lag: how far behind the true wrist the drawn one is (true motion known from the transform),
             minus the model's own lag
     step    the picture jumps 24 px (67 mH): ms from the raw wrist crossing half way to the drawn one doing so (50 %), and 90 %
   Bands and Exact hands cannot be run on a photo of one noisy person with no band or hand model, so with those switches the band blob (the
   wrist's true place + 1.5 mH noise, confidence 0.8) and the palm (0.3 forearm beyond the wrist, 0.5 mH noise) are SYNTHETIC: they show the
   code path is calm and does not lag, not that a real band or palm is as good. */
import '../test/harness/browser.mjs';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
register('../test/harness/hooks.mjs', import.meta.url);

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };

const { pose, L } = await import('../src/tracking/pose.js');
const { forceSwitches, SWITCH_KEYS } = await import('../src/tracking/switches.js');
const { resetPose, mulberry32 } = await import('./playtest/rig.mjs');
const { HandFeel } = await import('../src/toolbox/handfeel.js');
const { easeCursor } = await import('../src/toolbox/cursor.js');
const { Orb } = await import('../src/toolbox/handfeel.js');
const { CALM } = await import('../src/tracking/calm.js');
const { newFit, takeRun } = await import('../src/tracking/hands.js');

const A = 16 / 9;
export const FPS = 30, DRAW = 60;
const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);

export function loadFixture(path = resolve(HERE, '../test/fixtures/jitter-streams.json')){
  const d = JSON.parse(readFileSync(path, 'utf8'));
  /* the stream as tracker landmarks (x mirrored), 33 per look: the kept ones from the model, the rest a copy of the nose, not visible */
  const frames = (name) => d.streams[name].map(f => {
    const lm = Array.from({ length: 33 }, () => ({ x: 1 - f[0] / 1e5, y: f[1] / 1e5, z: 0, v: 0 }));
    d.keep.forEach((li, q) => { lm[li] = { x: 1 - f[q * 3] / 1e5, y: f[q * 3 + 1] / 1e5, z: 0, v: f[q * 3 + 2] / 1e3 }; });
    return lm;
  });
  return { d, frames };
}

/* the true place of a point (raw model space, as shares of the picture) after look k's transform */
function truthOf(d, base, k){
  const [dx, dy, s] = d.plan[k], [W, H] = d.size;
  const px = base.x * W, py = base.y * H;
  return { x: (s * px + W / 2 * (1 - s) + dx) / W, y: (s * py + H / 2 * (1 - s) + dy) / H };
}

/* One run of a chain over a stream. Gives per-draw-frame series: { t, orb:{L,R}, cursor, figure, honest, raw } for the two wrists, plus the
   joints, and the cost. times: optional look times (seconds), else k / 30. */
export function runChain(d, lms, on, { times = null, draws = DRAW, filter = null, bandNoise = 0.0015, palmNoise = 0.0005, seed = 1 } = {}){
  const map = Object.fromEntries(Object.keys(SWITCH_KEYS).map(k => [k, on.includes(k)]));
  forceSwitches(map);
  if (filter) CALM.filter = filter;
  const rng = mulberry32(seed), gauss = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
  resetPose(pose);
  const p = pose.players[0]; p.present = true; p.lostFor = 0;
  let now = 0; pose.clock = () => now;
  const feel = new HandFeel(), cursors = [{}, {}], corbs = [new Orb(), new Orb()];
  const WR = [L.L_WRIST, L.R_WRIST], JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24];
  const out = { t: [], orbL: [], orbR: [], curL: [], curR: [], figL: [], figR: [], honL: [], honR: [], torso: [], rawL: [], rawR: [], idx: [] };
  const n = lms.length, T = times || lms.map((_, k) => k / FPS);
  const tEnd = T[n - 1] + 0.1;
  let k = 0, cost = 0, looks = 0, prevT = null;
  if (on.includes('hands')){ p.palm = [newFit(), newFit()]; }
  for (let tt = 0; tt <= tEnd; tt += 1 / draws){
    while (k < n && T[k] <= tt + 1e-9){
      const raw = lms[k].map(q => ({ ...q })), dt = prevT == null ? 1 / FPS : T[k] - prevT; prevT = T[k];
      now = T[k] * 1000;
      let lm = raw;
      if (on.includes('bands')){
        /* a synthetic band on each wrist: the true place (the raw wrist's neighbour in the model's frame) + noise */
        const ev = new Map(), blobs = [0, 1].map(side => { const w = raw[WR[side]]; return { k: 0, side, x: w.x + gauss() * bandNoise / A, y: w.y + gauss() * bandNoise, conf: 0.8, hue: 120 }; });
        ev.set(raw, { blobs, clear: 1 }); p.band = { state: 'ok', range: { h: 120, h0: 120 }, weight: 1 };
        lm = pose._bandWrists(0, { lm: raw }, ev);
      }
      const t0 = performance.now();
      pose._apply(p, lm, dt);
      cost += performance.now() - t0; looks++;
      if (on.includes('hands')){
        /* a synthetic palm: 0.3 forearm beyond the wrist along the forearm, with noise, a run every 8th look */
        for (const side of [0, 1]) if (k % 8 === side) takeRun(p.palm[side], { a: 0.3 + gauss() * palmNoise * 10, c: 0, conf: 0.8, grip: 'open' }, now);
      }
      out.idx.push(k);
      k++;
    }
    now = tt * 1000;
    if (!p.lm) continue;
    pose.at(now);
    const h = [p.hands.left, p.hands.right];
    const dts = 1 / draws;
    const orbHands = h.map((q, s) => ({ key: 'p' + s, who: 0, x: q.cx ?? q.dx ?? q.x, y: q.cy ?? q.dy ?? q.y, col: '#ffffff' }));
    feel.step(dts, orbHands);
    const orbs = feel.list();
    const cur = h.map((q, s) => { const e = easeCursor(cursors[s], q.cx ?? q.x, q.cy ?? q.y, dts); corbs[s].update(e.x, e.y, dts, A, null, false); return corbs[s]; });
    const lmv = p.clm || p.lm;
    out.t.push(tt);
    out.orbL.push([orbs[0].orb.x, orbs[0].orb.y]); out.orbR.push([orbs[1].orb.x, orbs[1].orb.y]);
    out.curL.push([cur[0].x, cur[0].y]); out.curR.push([cur[1].x, cur[1].y]);
    out.figL.push([lmv[L.L_WRIST].x, lmv[L.L_WRIST].y]); out.figR.push([lmv[L.R_WRIST].x, lmv[L.R_WRIST].y]);
    out.honL.push([h[0].x, h[0].y]); out.honR.push([h[1].x, h[1].y]);
    out.torso.push(JOINTS.filter(j => j < 13 || j >= 23).map(j => [lmv[j].x, lmv[j].y]));
    const rk = Math.min(n - 1, Math.max(0, k - 1));
    out.rawL.push([lms[rk][L.L_WRIST].x, lms[rk][L.L_WRIST].y]); out.rawR.push([lms[rk][L.R_WRIST].x, lms[rk][L.R_WRIST].y]);
  }
  forceSwitches(null);
  out.msPerLook = looks ? cost / looks : 0;
  return out;
}

/* ---------- the numbers ---------- */
const H = (v) => [v[0] * A, v[1]];                 /* a point in picture heights */
function rmsP2p(pts){
  const a = pts.map(H), mx = mean(a.map(q => q[0])), my = mean(a.map(q => q[1]));
  const rms = Math.sqrt(mean(a.map(q => (q[0] - mx) ** 2 + (q[1] - my) ** 2)));
  const rx = Math.max(...a.map(q => q[0])) - Math.min(...a.map(q => q[0])), ry = Math.max(...a.map(q => q[1])) - Math.min(...a.map(q => q[1]));
  return { rms: rms * 1000, p2p: Math.hypot(rx, ry) * 1000 };
}
/* The roughness of a path that is moving: RMS (2D) of what is left after a straight line is fitted to every 0.7 s window (centred), so a
   steady or slowly bending motion is not counted but a shiver over a second is. */
function lineResidual(ts, pts, win = 42){
  const a = pts.map(H), n = a.length; let s = 0, cnt = 0;
  for (let c0 = win >> 1; c0 < n - (win >> 1); c0 += 3){
    const lo = c0 - (win >> 1), hi = c0 + (win >> 1);
    const mt = mean(ts.slice(lo, hi));
    for (const c of [0, 1]){
      let my = 0; for (let i = lo; i < hi; i++) my += a[i][c]; my /= hi - lo;
      let num = 0, den = 0; for (let i = lo; i < hi; i++){ num += (ts[i] - mt) * (a[i][c] - my); den += (ts[i] - mt) ** 2; }
      const b = num / den, r = a[c0][c] - my - b * (ts[c0] - mt);
      s += r * r;
    }
    cnt++;
  }
  return Math.sqrt(s / cnt) * 1000;
}

/* Everything for one stream and one chain: per series (orb, cursor, figure wrist, honest, raw) rest / slow / step. */
export function measure(d, lms, out, opts = {}){
  const SEG = d.segs, w0 = SEG.warm, rest0 = w0 + 30, rest1 = w0 + SEG.still, s0 = w0 + SEG.still, s1 = s0 + SEG.slow, st0 = s1, stepAt = st0 + 20;
  const base = { L: {}, R: {} };
  for (const [side, li] of [['L', L.L_WRIST], ['R', L.R_WRIST]]){
    const seg = lms.slice(rest0, rest1);
    base[side] = { x: 1 - mean(seg.map(f => f[li].x)), y: mean(seg.map(f => f[li].y)) };     /* (raw model space: x unmirrored) */
  }
  const tr = (side, k) => { const q = truthOf(d, base[side], Math.min(k, d.plan.length - 1)); return [1 - q.x, q.y]; };   /* (tracker space) */
  const trueAt = (side, t) => { const f = t * FPS, k0 = Math.floor(f), u = f - k0, a = tr(side, k0), b = tr(side, k0 + 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  const res = {};
  const series = { orb: ['orbL', 'orbR'], cursor: ['curL', 'curR'], figure: ['figL', 'figR'], honest: ['honL', 'honR'], raw: ['rawL', 'rawR'] };
  const T = out.t;
  const inRange = (a, b) => T.map((t, i) => i).filter(i => T[i] >= a / FPS && T[i] < b / FPS);
  for (const [name, keys] of Object.entries(series)){
    const r = { rest: [], slowJ: [], lag: [], step50: [], step90: [] };
    keys.forEach((key, si) => {
      const side = si ? 'R' : 'L', pts = out[key];
      const ir = inRange(rest0, rest1); r.rest.push(rmsP2p(ir.map(i => pts[i])));
      for (const [a, b] of [[s0 + 15, s0 + 105], [s0 + 135, s0 + 225]]){
        const ii = inRange(a, b); r.slowJ.push(lineResidual(ii.map(i => T[i]), ii.map(i => pts[i])));
        /* lag: the mean, along the true motion, of (true - drawn) over the leg, over the speed */
        const v0 = trueAt(side, T[ii[ii.length - 1]]), v1 = trueAt(side, T[ii[0]]);
        const vel = [(v0[0] - v1[0]) * A / (T[ii[ii.length - 1]] - T[ii[0]]), (v0[1] - v1[1]) / (T[ii[ii.length - 1]] - T[ii[0]])], sp = Math.hypot(...vel), u = [vel[0] / sp, vel[1] / sp];
        /* (what the series sits away from the true wrist at rest - a palm is a hand's length from the wrist - is taken off: it is not lag) */
        const off0 = mean(ir.map(i => { const t = trueAt(side, T[i]), q = pts[i]; return (t[0] - q[0]) * A * u[0] + (t[1] - q[1]) * u[1]; }));
        r.lag.push(mean(ii.map(i => { const t = trueAt(side, T[i]), q = pts[i]; return ((t[0] - q[0]) * A * u[0] + (t[1] - q[1]) * u[1] - off0) / sp; })) * 1000);
      }
      /* the step: when each series crosses 50 % / 90 % of the way across the jump */
      const tb = tr(side, stepAt - 5), ta = tr(side, stepAt + 20), dx = (ta[0] - tb[0]) * A, dy = ta[1] - tb[1], len = Math.hypot(dx, dy);
      /* (the series' own place before the step: a palm sits a hand's length from the wrist) */
      const pre = inRange(stepAt - 12, stepAt - 2).map(i => pts[i]), before = [mean(pre.map(q => q[0])), mean(pre.map(q => q[1]))];
      const proj = (q) => (((q[0] - before[0]) * A) * dx + (q[1] - before[1]) * dy) / (len * len);
      const cross = (frac) => { const ii = inRange(stepAt - 5, stepAt + 40); for (let q = 1; q < ii.length; q++){ const a = proj(pts[ii[q - 1]]), b = proj(pts[ii[q]]); if (a < frac && b >= frac) return (T[ii[q - 1]] + (T[ii[q]] - T[ii[q - 1]]) * (frac - a) / (b - a)) * 1000; } return null; };
      r.step50.push(cross(0.5)); r.step90.push(cross(0.9));
    });
    res[name] = { restRms: mean(r.rest.map(x => x.rms)), restP2p: mean(r.rest.map(x => x.p2p)), slowRms: mean(r.slowJ), lag: mean(r.lag), s50: mean(r.step50.filter(x => x != null)), s90: mean(r.step90.filter(x => x != null)) };
  }
  /* the figure's torso and head, rest only */
  const ir = inRange(rest0, rest1), nj = out.torso[0].length;
  res.torso = { restRms: mean(Array.from({ length: nj }, (_, j) => rmsP2p(ir.map(i => out.torso[i][j])).rms)) };
  return res;
}

/* ---------- uneven looks: a steady drift sampled at looks 25 to 55 ms apart; how smooth is the drawn speed ---------- */
export function pacing(on, { lo = 0.025, hi = 0.055, secs = 6, speed = 0.06, noise = 0, seed = 3, filter = null } = {}){
  const rng = mulberry32(seed), gauss = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
  const T = []; let t = 0; while (t < secs){ T.push(t); t += lo + (hi - lo) * rng(); }
  const lms = T.map(tt => Array.from({ length: 33 }, (_, i) => ({ x: (0.4 + i * 0.005) + (speed * tt + gauss() * noise) / A, y: 0.5 + gauss() * noise, z: 0, v: 1 })));
  const out = runChain({ plan: [], segs: {}, size: [640, 360] }, lms, on, { times: T, filter });
  /* the drawn wrist's speed from frame to frame over the middle 4 s, as a share of the true speed: its spread */
  const ii = out.t.map((x, i) => i).filter(i => out.t[i] > 1 && out.t[i] < secs - 1);
  const v = ii.slice(1).map((i, q) => Math.hypot((out.figR[i][0] - out.figR[ii[q]][0]) * A, out.figR[i][1] - out.figR[ii[q]][1]) * DRAW / speed);
  const m = mean(v), sd = Math.sqrt(mean(v.map(x => (x - m) ** 2)));
  return { meanSpeed: m, cv: sd / m, maxJump: Math.max(...v.map(x => Math.abs(x - m))) };
}

/* ---------- the report ---------- */
const f1 = (x) => x == null || !Number.isFinite(x) ? '-' : Math.abs(x) < 10 ? x.toFixed(2) : x.toFixed(0);
export function report(results, { chains, streams }){
  const rows = [['rest RMS, orb (mH)', r => r.orb.restRms], ['rest p-p, orb (mH)', r => r.orb.restP2p], ['rest RMS, cursor (mH)', r => r.cursor.restRms], ['rest RMS, figure wrist (mH)', r => r.figure.restRms],
    ['rest RMS, figure torso+head (mH)', r => r.torso.restRms], ['slow jitter RMS, orb (mH)', r => r.orb.slowRms], ['slow jitter RMS, figure wrist (mH)', r => r.figure.slowRms],
    ['slow lag, orb (ms)', r => r.orb.lag - r.raw.lag], ['slow lag, figure wrist (ms)', r => r.figure.lag - r.raw.lag], ['step 50 %, orb (ms after raw)', r => r.orb.s50 - r.raw.s50], ['step 90 %, orb (ms after raw)', r => r.orb.s90 - r.raw.s90],
    ['step 50 %, figure wrist (ms after raw)', r => r.figure.s50 - r.raw.s50],
    ['honest hand rest RMS (mH, hits read this)', r => r.honest.restRms], ['raw model rest RMS (mH)', r => r.raw.restRms]];
  for (const s of streams){
    console.log(`\n== ${s} ==`);
    const w = Math.max(...rows.map(r => r[0].length));
    console.log(''.padEnd(w) + chains.map(c => '  ' + c.padEnd(24)).join(''));
    for (const [name, f] of rows) console.log(name.padEnd(w) + chains.map(c => '  ' + f1(f(results[s][c])).padEnd(24)).join(''));
    console.log('cost per look (ms)'.padEnd(w) + chains.map(c => '  ' + results[s][c].ms.toFixed(3).padEnd(24)).join(''));
  }
}

if (process.argv[1] && process.argv[1].endsWith('jitter-bench.mjs')){
  const chains = (opt('chains', 'none,calm,steady,calm+steady') + '').split(',');
  const fx = loadFixture(opt('fixture') || undefined);
  const streams = (opt('streams', Object.keys(fx.d.streams).join(',')) + '').split(',');
  const filter = opt('filter') || null;
  const results = {};
  for (const s of streams){
    results[s] = {};
    const lms = fx.frames(s);
    for (const c of chains){
      const on = c === 'none' ? [] : c.split('+');
      const out = runChain(fx.d, lms, on, { filter });
      results[s][c] = { ...measure(fx.d, lms, out), ms: out.msPerLook };
    }
  }
  if (opt('json')) console.log(JSON.stringify(results, null, 1)); else report(results, { chains, streams });
  if (opt('pacing')){
    console.log('\nuneven looks (25 to 55 ms apart), a steady drift of 60 mH/s: the drawn speed as a share of the true speed (CV: spread; max: worst frame)');
    for (const c of chains){ const r = pacing(c === 'none' ? [] : c.split('+'), { filter }); console.log(`  ${c.padEnd(16)} mean ${r.meanSpeed.toFixed(2)}  cv ${r.cv.toFixed(3)}  worst frame off by ${r.maxJump.toFixed(2)}`); }
  }
}
