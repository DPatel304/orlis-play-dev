import test from 'node:test';
import assert from 'node:assert/strict';
import { Schedule, sceneSignals, isSlow, EASY_RATE, EASY_AFTER_MS, HARD_HOLD_MS, SLOW_LEAVE_MS } from '../src/tracking/schedule.js';

/* Two cameras at 30 a second, B half a frame behind A, the tracker called 120 times a second: which camera does the model look at, call by call? */
function run(sch, secs, { from = 0, signals = () => ({}), idle = () => false, callHz = 120 } = {}){
  const looks = []; let aWait = false, bWait = false, aN = 0, bN = 0;
  const step = 1000 / callHz;
  for (let t = from; t < from + secs * 1000; t += step){
    while (aN * (1000 / 30) <= t){ aWait = true; aN++; }
    while (bN * (1000 / 30) + 1000 / 60 <= t){ bWait = true; bN++; }
    const s = signals(t);
    sch.update(t, s);
    const cam = sch.plan(t, { A: aWait, B: bWait }, { idle: idle(t) });
    if (cam === 'A') aWait = false; else if (cam === 'B') bWait = false;
    if (cam) looks.push({ t, cam, mode: sch.mode });
  }
  return looks;
}
const perSec = (looks, cam, t0, t1) => looks.filter(l => l.cam === cam && l.t >= t0 && l.t < t1).length * 1000 / (t1 - t0);
const calm = { scene: { hard: false, easy: false } };
const easy = { scene: { hard: false, easy: true } }, hard = { scene: { hard: true, easy: false } };

test('default: A at the one-camera rate, B at half, never two looks in one call, B between A\'s', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  const looks = run(s, 6, { signals: () => calm });
  assert.equal(s.mode, 'default');
  const a = perSec(looks, 'A', 1000, 6000), b = perSec(looks, 'B', 1000, 6000);
  assert.ok(Math.abs(a - 30) < 1.5, `A ${a}`); assert.ok(Math.abs(b - 15) < 1.5, `B ${b}`);
  assert.equal(new Set(looks.map(l => l.t)).size, looks.length, 'one look a call');
  /* each B look falls between two A looks: the nearest A looks either side are both at least a call away, and within one A gap */
  const A = looks.filter(l => l.cam === 'A').map(l => l.t);
  for (const l of looks.filter(l => l.cam === 'B' && l.t > 1000 && l.t < 5900)){
    const before = Math.max(...A.filter(t => t < l.t)), after = Math.min(...A.filter(t => t > l.t));
    assert.ok(l.t - before > 0 && after - l.t > 0 && after - before < 90, 'between ' + [before, l.t, after]);
  }
  assert.ok(Math.abs(s.cost() - 1.5) < 1e-9);
});

test('easy: after 1.5 s of an easy scene B drops to about 5 a second; any trouble ends it', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  const looks = run(s, 8, { signals: () => easy });
  assert.equal(s.mode, 'easy');
  assert.ok(looks.find(l => l.mode === 'easy').t >= EASY_AFTER_MS - 50, 'not at once');
  assert.ok(Math.abs(perSec(looks, 'B', 3000, 8000) - EASY_RATE) < 1, `B ${perSec(looks, 'B', 3000, 8000)}`);
  assert.ok(Math.abs(perSec(looks, 'A', 3000, 8000) - 30) < 1.5);
  assert.ok(s.cost() < 1.2);
});

test('hard: B rises to A\'s rate at once, stays about a second after it eases, then falls back', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  const sig = (t) => (t >= 2000 && t < 4000 ? hard : easy);
  const looks = run(s, 9, { signals: sig });
  const modeAt = (t) => looks.filter(l => l.t <= t).pop().mode;
  assert.equal(modeAt(1900), 'easy');
  assert.equal(modeAt(2100), 'hard');
  assert.equal(modeAt(4000 + HARD_HOLD_MS - 100), 'hard');
  assert.notEqual(modeAt(4000 + HARD_HOLD_MS + 300), 'hard');
  assert.ok(Math.abs(perSec(looks, 'B', 2200, 3800) - 30) < 2, `B ${perSec(looks, 'B', 2200, 3800)}`);
  assert.ok(Math.abs(perSec(looks, 'A', 2200, 3800) - 30) < 2);
  assert.equal(new Set(looks.map(l => l.t)).size, looks.length, 'still one look a call');
  /* it takes the easy wait again after the hard spell */
  assert.equal(modeAt(5300), 'default');
  assert.equal(modeAt(8900), 'easy');
  assert.ok(Math.abs(s.cost('hard') - 2) < 1e-9);
});

test('slow: strict alternation A, B, A, B at the cost of one camera; and out of it after 2 s of not being slow', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  const slowAt = (t) => ({ slow: t >= 1000 && t < 4000, scene: hard.scene });
  const looks = run(s, 8, { signals: slowAt });
  const inSlow = looks.filter(l => l.mode === 'slow');
  assert.ok(inSlow.length > 60);
  for (let i = 1; i < inSlow.length; i++) assert.notEqual(inSlow[i].cam, inSlow[i - 1].cam, 'A, B, A, B');
  const t0 = inSlow[0].t + 200, t1 = 4000;
  assert.ok(Math.abs(perSec(looks, 'A', t0, t1) + perSec(looks, 'B', t0, t1) - 30) < 2, 'the same cost as one camera');
  assert.ok(Math.abs(perSec(looks, 'A', t0, t1) - 15) < 2 && Math.abs(perSec(looks, 'B', t0, t1) - 15) < 2);
  assert.equal(s.cost('slow'), 1);
  const out = looks.find(l => l.t > 4000 && l.mode !== 'slow');
  assert.ok(out.t >= 4000 + SLOW_LEAVE_MS - 50, 'slow is left only after a steady 2 s');
  assert.equal(s.mode, 'hard', 'the scene is hard again by then');
});

test('slow at half the one-camera rate (a slow machine already skipping): the total stays at the one-camera rate', () => {
  const s = new Schedule({ R: 15 }); s.reset(0);
  const looks = run(s, 6, { signals: () => ({ slow: true, scene: null }) });
  assert.ok(Math.abs(perSec(looks, 'A', 1000, 6000) + perSec(looks, 'B', 1000, 6000) - 15) < 1.5);
});

test('a stalled camera does not stall the other in slow mode', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  s.update(0, { slow: true });
  let got = [];
  for (let t = 0; t < 2000; t += 8.33){ const cam = s.plan(t, { A: true, B: false }); if (cam) got.push(cam); }
  assert.ok(got.length > 20 && got.every(c => c === 'A'), 'B has no picture: A is looked at');
});

test('nobody in view: A only, a few looks a second', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  const looks = run(s, 6, { idle: () => true });
  assert.equal(perSec(looks, 'B', 0, 6000), 0);
  assert.ok(Math.abs(perSec(looks, 'A', 0, 6000) - 4) < 0.7);
});

test('looks a second, measured per camera', () => {
  const s = new Schedule({ R: 30 }); s.reset(0);
  const looks = run(s, 5, { signals: () => calm });
  const m = s.measured(looks[looks.length - 1].t);
  assert.ok(Math.abs(m.A - 30) < 2 && Math.abs(m.B - 15) < 2, JSON.stringify(m));
});

test('the slow signal: the one-camera frame budget signals, with one and a half looks a frame in mind', () => {
  assert.equal(isSlow({ skip: 1, inferMs: 8, fps: 30 }), false);
  assert.equal(isSlow({ skip: 2, inferMs: 8, fps: 30 }), true);
  assert.equal(isSlow({ skip: 1, inferMs: 8, fps: 18 }), true);
  assert.equal(isSlow({ skip: 1, inferMs: 25, fps: 30 }), true);
  assert.equal(isSlow({ skip: 1, inferMs: 17, fps: 30, wasSlow: true }), true, 'a gap to leave it');
  assert.equal(isSlow({ skip: 1, inferMs: 14, fps: 30, wasSlow: true }), false);
});

/* ---- the scene ---- */
const body = (x, hipY = 0.55, v = 0.95, size = 0.2) => {
  const lm = Array.from({ length: 33 }, () => ({ x, y: hipY, v }));
  lm[11] = { x: x - 0.03, y: hipY - size, v }; lm[12] = { x: x + 0.03, y: hipY - size, v }; lm[23] = { x: x - 0.02, y: hipY, v }; lm[24] = { x: x + 0.02, y: hipY, v };
  lm[0] = { x, y: hipY - size - 0.08, v };
  lm[15] = { x: x - 0.12, y: hipY - 0.05, v }; lm[16] = { x: x + 0.12, y: hipY - 0.05, v };
  return lm;
};
test('scene: two people clearly apart and sure is easy; overlapping, hidden or missing is hard', () => {
  const apart = sceneSignals([body(0.2), body(0.7)], 2);
  assert.equal(apart.easy, true); assert.equal(apart.hard, false);
  assert.equal(sceneSignals([body(0.45), body(0.5)], 2).hard, true, 'overlap');
  assert.equal(sceneSignals([body(0.2), body(0.7, 0.55, 0.3)], 2).hard, true, 'someone mostly unseen');
  const partly = body(0.7); for (const i of [25, 26, 27, 28, 15, 16]) partly[i].v = 0.2;
  assert.equal(sceneSignals([body(0.2), partly], 2).hard, true, 'partly hidden');
  assert.equal(sceneSignals([body(0.2)], 2).hard, true, 'one of two missing');
  assert.equal(sceneSignals([body(0.2)], 1).easy, true);
  assert.equal(sceneSignals([], 0).easy, false, 'nobody: nothing to be easy about');
});
