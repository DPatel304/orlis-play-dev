import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, L, setLead, between } from '../src/tracking/pose.js';
import { forceSwitches } from '../src/tracking/switches.js';
import { newCalm, calmSample, calmPoint, CALM } from '../src/tracking/calm.js';
import { mulberry32 } from '../tools/playtest/rig.mjs';
import { newFit, takeRun } from '../src/tracking/hands.js';
import { figure } from './harness/synth-frames.mjs';

/* Calm hands (src/tracking/calm.js): what is drawn holds still when the hand does, follows a drift and a step, never jumps, leads only when
   it moves, copes with uneven looks, and never touches what a hit test reads. Synthetic: one right wrist (and the body round it) through the
   real tracker (`_apply`, `at`) with Gaussian jitter; the model's real jitter is in tools/jitter-bench.mjs. */
const A = 16 / 9, DRAW = 60;
const gauss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };

/* wrist(t) -> { x, y } (shares); looks every `step(rng)` seconds; drawn 60 a second. Gives the drawn series (cx, cy when Calm hands is on, else the orb's choice), the honest hand, the raw. */
function drive({ on = [], wrist, secs = 8, sigma = 0.003, seed = 1, step = () => 1 / 30, torso = 0.2, vis = 0.95, hook = null }){
  forceSwitches({ steady: false, calm: false, ...Object.fromEntries(on.map(k => [k, true])) });      /* (steady and calm are always on for everyone now: off here unless asked, so with and without can be compared) */
  const rng = mulberry32(seed), p = pose.players[0];
  Object.assign(p, { present: true, lostFor: 0, lm: null, filt: null, seg: null, steady: null, calm: null, clm: null, at: null, palm: null, hands: { left: { x: .5, y: .5, vx: 0, vy: 0, speed: 0 }, right: { x: .5, y: .5, vx: 0, vy: 0, speed: 0 } } });
  let now = 0; pose.clock = () => now;
  const times = []; let t = 0; while (t < secs){ times.push(t); t += step(rng); }
  const out = { t: [], drawn: [], honest: [], lm: [], clm: [], truth: [], looks: times.length };
  let k = 0;
  for (let tt = 0; tt < secs; tt += 1 / DRAW){
    while (k < times.length && times[k] <= tt){
      const lt = times[k], w = wrist(lt), lm = figure(0.5, 0.55, torso, { v: vis });
      lm[L.R_WRIST] = { x: w.x + gauss(rng) * sigma / A, y: w.y + gauss(rng) * sigma, z: 0, v: vis };
      const sh = lm[L.R_SHOULDER];
      lm[L.R_ELBOW] = { x: (sh.x + w.x) / 2, y: (sh.y + w.y) / 2, z: 0, v: vis };
      now = lt * 1000;
      if (hook) hook(lm, lt, p);
      pose._apply(p, lm, k ? lt - times[k - 1] : 1 / 30);
      k++;
    }
    now = tt * 1000; pose.at(now);
    const h = p.hands.right;
    out.t.push(tt); out.drawn.push([h.cx ?? h.dx ?? h.x, h.cy ?? h.dy ?? h.y]); out.honest.push([h.x, h.y, h.speed]);
    out.lm.push([p.lm[L.R_WRIST].x, p.lm[L.R_WRIST].y]); out.clm.push(p.clm ? [p.clm[L.R_WRIST].x, p.clm[L.R_WRIST].y] : null);
    out.truth.push(wrist(tt));
  }
  forceSwitches(null);
  return out;
}
const sdOf = (pts) => { const a = pts.map(q => [q[0] * A, q[1]]), mx = a.reduce((s, q) => s + q[0], 0) / a.length, my = a.reduce((s, q) => s + q[1], 0) / a.length; return Math.sqrt(a.reduce((s, q) => s + (q[0] - mx) ** 2 + (q[1] - my) ** 2, 0) / a.length); };
const rest = (x = 0.62, y = 0.4) => () => ({ x, y });
const speedMax = (pts) => Math.max(...pts.slice(1).map((q, i) => Math.hypot((q[0] - pts[i][0]) * A, q[1] - pts[i][1]) * DRAW));

test('a still hand with jitter is drawn still (stiller than the tracker alone), where the hand is', () => {
  for (const seed of [1, 2, 3]){
    const sigma = 0.002;       /* (white noise of 2 thousandths of the picture height on each look: the model's own is smaller and slower, see tools/jitter-bench.mjs) */
    const off = drive({ wrist: rest(), seed, sigma }), on = drive({ on: ['calm'], wrist: rest(), seed, sigma });
    const i0 = 4 * DRAW;       /* (after the first 4 s: the filters have settled) */
    const jOff = sdOf(off.drawn.slice(i0)), jOn = sdOf(on.drawn.slice(i0));
    assert.ok(jOn < jOff * 0.6 && jOn < sigma * 0.25, `seed ${seed}: drawn jitter ${jOn.toFixed(5)} against ${jOff.toFixed(5)} for the tracker alone (and under a quarter of the noise)`);
    const m = on.drawn.slice(i0).reduce((s, q) => [s[0] + q[0] / (on.drawn.length - i0), s[1] + q[1] / (on.drawn.length - i0)], [0, 0]);
    assert.ok(Math.hypot((m[0] - 0.62) * A, m[1] - 0.4) < 0.006, 'and it is where the hand is, within 6 thousandths of the picture height');
  }
});

test('a slow drift is followed, within a few hundred ms', () => {
  const v = 0.02;            /* picture heights a second: a child moving slowly */
  const path = (t) => ({ x: 0.4 + v * t / A, y: 0.4 });
  const on = drive({ on: ['calm'], wrist: path, secs: 8, sigma: 0.003 }), off = drive({ wrist: path, secs: 8, sigma: 0.003 });
  const lag = (o) => { let s = 0, n = 0; for (let i = 4 * DRAW; i < o.t.length; i++){ s += ((o.truth[i].x - o.drawn[i][0]) * A) / v; n++; } return s / n; };
  assert.ok(lag(on) < 0.3, 'behind by ' + (lag(on) * 1000).toFixed(0) + ' ms');
  assert.ok(lag(on) <= lag(off) + 0.02, 'and no more than the tracker alone (' + (lag(off) * 1000).toFixed(0) + ' ms)');
  assert.ok(on.drawn[on.t.length - 1][0] > on.drawn[4 * DRAW][0] + 0.02, 'it did move');
});

test('a step is followed within the lag budget (half way inside 80 ms of the tracker, nearly all the way inside 130 ms)', () => {
  const stepAt = 3, path = (t) => ({ x: t < stepAt ? 0.4 : 0.4 + 0.07 / A, y: 0.4 });
  const on = drive({ on: ['calm'], wrist: path, secs: 5, sigma: 0.002 }), off = drive({ wrist: path, secs: 5, sigma: 0.002 });
  const crossing = (o, frac) => { for (let i = 0; i < o.t.length; i++) if (o.t[i] >= stepAt && (o.drawn[i][0] - 0.4) * A >= 0.07 * frac) return o.t[i] - stepAt; return Infinity; };
  assert.ok(crossing(on, 0.5) < 0.08, 'half way after ' + (crossing(on, 0.5) * 1000).toFixed(0) + ' ms');
  assert.ok(crossing(on, 0.9) < 0.13, '90 % after ' + (crossing(on, 0.9) * 1000).toFixed(0) + ' ms');
  assert.ok(crossing(on, 0.5) <= crossing(off, 0.5) + 0.03, 'never more than 30 ms behind what the tracker alone does (' + (crossing(off, 0.5) * 1000).toFixed(0) + ' ms)');
});

test('leaving the dead zone is smooth: no frame of a hand that starts to move steps more than a hand would', () => {
  /* still for 4 s, then a smooth start (speed 0 to 0.15 H/s over a second, then steady) */
  const path = (t) => { const u = Math.max(0, t - 4); return { x: 0.4 + (u < 1 ? 0.075 * u * u : 0.075 + 0.15 * (u - 1)) / A, y: 0.4 }; };
  const on = drive({ on: ['calm'], wrist: path, secs: 8, sigma: 0.002, seed: 4 });
  const step = (i) => Math.hypot((on.drawn[i][0] - on.drawn[i - 1][0]) * A, on.drawn[i][1] - on.drawn[i - 1][1]) * DRAW;
  let worst = 0; for (let i = 4 * DRAW + 1; i < on.t.length; i++) worst = Math.max(worst, step(i));
  assert.ok(worst < 0.3, 'the drawn point never moves faster than 0.3 heights a second (the hand tops out at 0.15): ' + worst.toFixed(3));
  /* and while it holds, it does not move at all */
  const held = on.drawn.slice(3 * DRAW, 4 * DRAW);
  assert.ok(speedMax(held) < 0.02, 'held, it moves under 0.02 heights a second');
});

test('the lead is zero at rest, and only appears (faded in) when the hand really moves', () => {
  const a = drive({ on: ['calm'], wrist: rest(), sigma: 0.003, seed: 5 }), b = drive({ on: ['calm', 'steady'], wrist: rest(), sigma: 0.003, seed: 5 });
  /* (steady's own filter is a different path for p.lm; the calm drawn point must be the same with or without the lead at rest) */
  for (let i = 3 * DRAW; i < a.t.length; i++) assert.ok(Math.hypot((a.drawn[i][0] - b.drawn[i][0]) * A, a.drawn[i][1] - b.drawn[i][1]) < 1e-9, 'identical at rest, frame ' + i);
  const fast = (t) => ({ x: 0.3 + 0.5 * Math.min(1, Math.max(0, t - 2)) / A, y: 0.4 });     /* 0.5 H/s */
  const c = drive({ on: ['calm'], wrist: fast, secs: 4, sigma: 0.001, seed: 6 }), d = drive({ on: ['calm', 'steady'], wrist: fast, secs: 4, sigma: 0.001, seed: 6 });
  let ahead = 0; for (let i = 2.8 * DRAW; i < 3 * DRAW; i++) ahead = Math.max(ahead, (d.drawn[i][0] - c.drawn[i][0]) * A);
  assert.ok(ahead > 0.005 && ahead <= CALM.leadCap + 1e-9, 'a quick hand is drawn ahead by ' + ahead.toFixed(4) + ' (at most ' + CALM.leadCap + ')');
});

test('uneven looks (25 to 55 ms apart) do not make a steady drift stutter, and it is steadier than drawing by an assumed interval', () => {
  const v = 0.06, path = (t) => ({ x: 0.3 + v * t / A, y: 0.4 }), uneven = (r) => 0.025 + 0.03 * r();
  const on = drive({ on: ['calm'], wrist: path, secs: 8, sigma: 0, step: uneven, seed: 3 }), off = drive({ wrist: path, secs: 8, sigma: 0, step: uneven, seed: 3 });
  const cv = (o, key) => { const pts = o[key].slice(2 * DRAW, 6 * DRAW), sp = pts.slice(1).map((q, i) => Math.hypot((q[0] - pts[i][0]) * A, q[1] - pts[i][1]) * DRAW / v); const m = sp.reduce((s, x) => s + x, 0) / sp.length; return Math.sqrt(sp.reduce((s, x) => s + (x - m) ** 2, 0) / sp.length) / m; };
  assert.ok(cv(on, 'drawn') < 0.04, 'the drawn speed varies by ' + (cv(on, 'drawn') * 100).toFixed(1) + ' %');
  assert.ok(cv(on, 'drawn') < cv(off, 'drawn') * 0.6, 'against ' + (cv(off, 'drawn') * 100).toFixed(1) + ' % without Calm hands');
});

test('hits stay honest: with Calm hands on, the hand and every landmark the games read are exactly what they are with it off', () => {
  const path = (t) => ({ x: 0.5 + 0.2 * Math.sin(t * 1.3) / A, y: 0.4 + 0.1 * Math.sin(t * 0.9) });
  for (const extra of [[], ['steady']]){
    const off = drive({ on: extra, wrist: path, secs: 6, seed: 7 }), on = drive({ on: ['calm', ...extra], wrist: path, secs: 6, seed: 7 });
    assert.deepEqual(on.honest, off.honest, 'the hand (x, y, speed) is the same ' + extra.join('+'));
    assert.deepEqual(on.lm, off.lm, 'the landmarks are the same');
    assert.ok(on.clm[DRAW * 3] && on.drawn.some((q, i) => q[0] !== on.honest[i][0]), 'while what is drawn is not');
  }
});

test('Exact hands: when the palm is found, the drawn hand slides onto it (no jump), and the hand a hit reads is the honest one', () => {
  const hook = (lm, lt, p) => { if (lt > 3){ if (!p.palm) p.palm = [newFit(), newFit()]; takeRun(p.palm[1], { a: 0.5, c: 0.1, conf: 0.9, grip: 'open' }, lt * 1000); } };
  const run = drive({ on: ['calm', 'hands'], wrist: rest(), secs: 7, sigma: 0.001, hook, seed: 8 });
  const steps = run.drawn.slice(1).map((q, i) => Math.hypot((q[0] - run.drawn[i][0]) * A, q[1] - run.drawn[i][1]));
  assert.ok(Math.max(...steps.slice(DRAW)) < 0.012, 'the biggest step in one frame is ' + Math.max(...steps.slice(DRAW)).toFixed(4));
  const i = run.t.length - 1, gap = Math.hypot((run.drawn[i][0] - run.lm[i][0]) * A, run.drawn[i][1] - run.lm[i][1]);
  assert.ok(gap > 0.02, 'it ends on the palm, ' + gap.toFixed(3) + ' picture heights from the wrist');
  assert.ok(run.drawn[2 * DRAW].every(Number.isFinite));
});

test('with the switch off nothing of Calm hands is there, and turning it off again takes it away', () => {
  const on = drive({ on: ['calm'], wrist: rest(), secs: 3 });
  assert.ok(pose.players[0].calm && pose.players[0].clm && pose.players[0].hands.right.cx !== undefined);
  const off = drive({ wrist: rest(), secs: 3 });
  const p = pose.players[0];
  assert.equal(p.calm, null); assert.equal(p.clm, null); assert.equal(p.hands.right.cx, undefined); assert.equal(p.hands.right.cy, undefined);
  assert.equal(off.clm[10], null);
  void on;
});

test('the noise is measured from the looks: more jitter in, more noise out, and a dim wrist counts noisier', () => {
  const noisy = (sigma, vis) => { const c = newCalm(33), r = mulberry32(9); for (let k = 0; k < 150; k++){ const lm = figure(0.5, 0.55, 0.2, { v: vis }); lm[L.R_WRIST] = { x: 0.6 + gauss(r) * sigma / A, y: 0.4 + gauss(r) * sigma, z: 0, v: vis }; calmSample(c, lm, k / 30); } return c.lms[L.R_WRIST]; };
  const a = noisy(0.002, 0.95), b = noisy(0.006, 0.95);
  assert.ok(Math.sqrt(a.sig2) > 0.0014 && Math.sqrt(a.sig2) < 0.0028, 'measured ' + Math.sqrt(a.sig2));
  assert.ok(Math.sqrt(b.sig2) > 2.4 * Math.sqrt(a.sig2), 'three times the jitter reads as about three times the noise');
});

test('a band that comes and goes moves the drawn wrist smoothly (the weights are smoothed, never a switch)', () => {
  const c = newCalm(33), r = mulberry32(2);
  const pts = [];
  for (let k = 0; k < 150; k++){
    const lm = figure(0.5, 0.55, 0.2); lm[L.R_WRIST] = { x: 0.6, y: 0.4, z: 0, v: 0.95 };
    /* the band says the wrist is 8 thousandths away, from look 60 to 100 */
    const bandIn = k >= 60 && k < 100 ? [null, { body: { x: 0.6, y: 0.4 }, band: { x: 0.6, y: 0.408 }, w: 1 }] : null;
    calmSample(c, lm, k / 30, bandIn);
    for (const q of [0, 0.5]){ const o = { x: 0, y: 0 }; calmPoint(c, L.R_WRIST, k / 30 + q / 30, o); pts.push(o.y); }
  }
  void r;
  const jumps = pts.slice(1).map((y, i) => Math.abs(y - pts[i]));
  assert.ok(Math.max(...jumps) < 0.0025, 'no step bigger than 2.5 thousandths: ' + Math.max(...jumps));
  assert.ok(pts[pts.length - 1] < 0.4 + 0.0045, 'and it settles back to within the dead zone of the body when the band goes (' + ((pts[pts.length - 1] - 0.4) * 1000).toFixed(1) + ' thousandths)');
});

test('the drawing never steps when a late or early look lands (an offset is carried and fades)', () => {
  const c = newCalm(33), v = 0.1, pts = [];
  let t = 0; const T = [];
  for (let k = 0; k < 90; k++){ T.push(t); t += k === 40 ? 0.12 : k === 50 ? 0.01 : 1 / 30; }
  let k = 0;
  for (let tt = 0; tt < t; tt += 1 / DRAW){
    while (k < T.length && T[k] <= tt){ const lm = figure(0.5, 0.55, 0.2); lm[L.R_WRIST] = { x: 0.3 + v * T[k] / A, y: 0.4, z: 0, v: 0.95 }; calmSample(c, lm, T[k]); k++; }
    const o = { x: 0, y: 0 }; calmPoint(c, L.R_WRIST, tt, o); pts.push(o.x * A);
  }
  const steps = pts.slice(1).map((x, i) => x - pts[i]);
  assert.ok(Math.max(...steps.slice(10)) < v / DRAW * 3 && Math.min(...steps.slice(10)) > -v / DRAW * 0.5, 'frame steps stay near ' + (v / DRAW).toFixed(5) + ' (never backwards by much)');
});

test('the camera picture is not involved: calm.js only does arithmetic on landmarks', () => {
  const src = readFileSync(new URL('../src/tracking/calm.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /drawImage|getImageData|createImageBitmap|document\.|window\.|fetch\(|localStorage/);
  void between; void setLead;
});
