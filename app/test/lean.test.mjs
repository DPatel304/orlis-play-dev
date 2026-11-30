import test from 'node:test';
import assert from 'node:assert/strict';
import { LeanWatch, leanOf, leanValue, DEAD, FULL, ENGAGE } from '../src/tracking/lean.js';
import { L } from '../src/tracking/pose-shared.js';
import { trial, share, maxLean, delay } from '../tools/playtest/td-check.mjs';

/* The lean detector (Tiny Dash's ice and toy car): the shoulders' middle away from the hips' middle, in body widths, with a dead zone and smoothing.
   Two kinds of test: bodies made by hand, and the playtest rig's bodies through the real tracker next to RunWatch's own rig motions. */
const DT = 1 / 30;
/* a body: hips at x 0.5, shoulders 0.12 apart (picture widths), size 0.6 */
function body(leanBW = 0, { scale = 0.6, shoulderSpan = 0.12 } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.95 }));
  const sx = 0.5 + leanBW * shoulderSpan;
  lm[L.L_SHOULDER] = { x: sx - shoulderSpan / 2, y: 0.35, v: 0.95 }; lm[L.R_SHOULDER] = { x: sx + shoulderSpan / 2, y: 0.35, v: 0.95 };
  lm[L.L_HIP] = { x: 0.46, y: 0.6, v: 0.95 }; lm[L.R_HIP] = { x: 0.54, y: 0.6, v: 0.95 };
  return { present: true, scale, centre: { x: 0.5, y: 0.5 }, lm };
}
const hold = (w, p, secs) => { for (let i = 0; i < secs / DT; i++) w.step(DT, [p], 1); return w.out[0]; };

test('standing straight: lean 0, no direction', () => {
  const w = new LeanWatch(); const o = hold(w, body(0), 1);
  assert.equal(o.lean, 0); assert.equal(o.dir, 0); assert.equal(o.ok, true);
});

test('body widths: one body width of lean is 1.0 whichever size the body is in the picture (a child close, a grown-up far)', () => {
  assert.ok(Math.abs(leanOf(body(1, { scale: 0.6, shoulderSpan: 0.12 })) - 1) < 1e-9);
  assert.ok(Math.abs(leanOf(body(1, { scale: 0.3, shoulderSpan: 0.06 })) - 1) < 1e-9);
  assert.ok(Math.abs(leanOf(body(-0.5, { scale: 0.3, shoulderSpan: 0.06 })) + 0.5) < 1e-9);
});

test('the dead zone: up to DEAD body widths is nothing, then it rises to 1 at FULL, left negative and right positive', () => {
  assert.equal(leanValue(DEAD * 0.99), 0); assert.equal(leanValue(-DEAD), 0);
  assert.ok(leanValue(DEAD + 0.05) > 0 && leanValue(DEAD + 0.05) < 0.2);
  assert.equal(leanValue(FULL), 1); assert.equal(leanValue(2), 1); assert.equal(leanValue(-FULL), -1);
  const l = new LeanWatch(), r = new LeanWatch();
  assert.ok(hold(l, body(-0.8), 1).lean < -0.8 && l.out[0].dir === -1);
  assert.ok(hold(r, body(0.8), 1).lean > 0.8 && r.out[0].dir === 1);
});

test('a lean that is not far enough (0.25 body widths) gives nothing', () => {
  const w = new LeanWatch(); const o = hold(w, body(0.25), 2);
  assert.equal(o.lean, 0); assert.equal(o.dir, 0);
});

test('the direction turns on at ENGAGE and off again lower (a hysteresis), and flips when the lean flips', () => {
  const w = new LeanWatch();
  const lean = (bw) => hold(w, body(bw), 0.6);
  assert.equal(lean(DEAD + (FULL - DEAD) * (ENGAGE - 0.1)).dir, 0);
  assert.equal(lean(DEAD + (FULL - DEAD) * (ENGAGE + 0.1)).dir, 1);
  assert.equal(lean(DEAD + (FULL - DEAD) * (ENGAGE - 0.1)).dir, 1, 'just under the engage level it stays on');
  assert.equal(lean(0.1).dir, 0);
  assert.equal(lean(-0.8).dir, -1);
});

test('smoothing: a single wild frame (a leg guessed at, a wrong point) does not make a lean', () => {
  const w = new LeanWatch(); hold(w, body(0), 1);
  w.step(DT, [body(1.5)], 1); const o = w.step(DT, [body(0)], 1)[0];
  assert.ok(Math.abs(o.lean) < 0.6, 'lean ' + o.lean);
  const o2 = hold(w, body(0), 0.5);
  assert.equal(o2.dir, 0);
});

test('no shoulders or no hips in sight: ok false, lean 0; a player who is not there too', () => {
  const w = new LeanWatch(), p = body(0.8); hold(w, p, 1);
  p.lm[L.L_HIP].v = 0.1; const o = w.step(DT, [p], 1)[0];
  assert.equal(o.ok, false); assert.equal(o.lean, 0); assert.equal(o.dir, 0);
  const q = body(0.8); q.present = false; assert.equal(w.step(DT, [q], 1)[0].ok, false);
});

test('a turned body (its shoulders look narrow) is judged by a floor, not by a sliver of a span', () => {
  const p = body(0, { shoulderSpan: 0.02 }); p.lm[L.L_SHOULDER].x += 0.01; p.lm[L.R_SHOULDER].x += 0.01;       /* the shoulders shift 0.01 */
  assert.ok(Math.abs(leanOf(p)) < 0.4, 'a 1% shift of a turned body: ' + leanOf(p));
});

/* ---------- the playtest rig's bodies, through the real tracker ---------- */
test('the rig leans (an adult and a child): seen within 0.8 s, about as far as they lean, both ways', () => {
  for (const kind of ['adult', 'child']){
    const r = trial({ kind, move: 'lean', secs: 8, seed: 1 });
    assert.ok(maxLean(r, 1) > 0.9, kind + ' max lean ' + maxLean(r, 1));
    assert.ok(delay(r, f => f.dir !== 0) < 0.8, kind + ' seen after ' + delay(r, f => f.dir !== 0));
    assert.ok(share(r, f => f.dir > 0, 1) > 0.25 && share(r, f => f.dir < 0, 1) > 0.25, kind + ': both directions');
  }
});

test('it does NOT trigger from RunWatch\'s own rig motions: running, jogging, running with the shoulders rocking, marching, jumping, hopping with tucked knees, ducking, flapping, standing (3 seeds)', () => {
  for (const kind of ['adult', 'child']) for (const move of ['run', 'jog', 'runsway', 'march', 'jump', 'tuckjump', 'squat', 'flap', 'reach', 'bend', 'tiptoe', 'none']) for (const seed of [1, 2, 3]){
    const r = trial({ kind, move, seed, secs: 6 });
    assert.equal(share(r, f => f.dir !== 0, 0), 0, `${kind} ${move} seed ${seed}: a lean direction came on`);
    assert.ok(maxLean(r, 0) < 0.4, `${kind} ${move} seed ${seed}: lean up to ${maxLean(r, 0).toFixed(2)}`);
  }
});

test('even a hard run (the shoulders rocking 1.6 times the rig\'s usual rock over each planted foot) stays under the engage level', () => {
  for (const kind of ['adult', 'child']){
    const r = trial({ kind, move: 'runsway', secs: 8, seed: 2, amp: { lean: 1.6 } });
    assert.equal(share(r, f => f.dir !== 0, 0), 0, kind + ': a lean came on while running');
  }
});
