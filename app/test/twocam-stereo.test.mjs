import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultCalibration, invertCalibration, triangulate, mapBtoA, mapAtoB, projectA, projectB, rotMat, fitCalibration, fitEitherSide, baselineFrom,
  loadCalibration, saveCalibration, resetCalibration, CAL_KEY } from '../src/tracking/stereo.js';
import { lcg, gauss, TRUE } from './harness/twocam-synth.mjs';

const store = () => ({ v: null, getItem(k){ return this.v; }, setItem(k, v){ this.v = v; }, removeItem(){ this.v = null; } });

function pairsOf(cal, n = 300, sigma = 0.002, seed = 3){
  const r = lcg(seed), out = [];
  for (let i = 0; i < n; i++){
    const P = [(r() - 0.5) * 3, (r() - 0.5) * 1.6, 2 + r() * 3];
    const a = projectA(P, cal.fl), b = projectB(P, cal);
    a.x += gauss(r) * sigma; a.y += gauss(r) * sigma; b.x += gauss(r) * sigma; b.y += gauss(r) * sigma;
    if ([a.x, a.y, b.x, b.y].some(v => v < 0 || v > 1)) continue;
    out.push({ a, b });
  }
  return out;
}

test('a point seen by both cameras triangulates to where it is, and projects back to what each saw', () => {
  const P = [0.4, 0.1, 3.2];
  const a = projectA(P, TRUE.fl), b = projectB(P, TRUE);
  const tr = triangulate(a, b, TRUE);
  assert.ok(tr && Math.hypot(tr.P[0] - P[0], tr.P[1] - P[1], tr.P[2] - P[2]) < 1e-9);
  assert.ok(tr.err < 1e-9 && Math.abs(tr.z - 3.2) < 1e-9);
  /* a point only B saw, with its depth known, lands where A would have seen it - and the other way round */
  const m = mapBtoA(b, 3.2, TRUE), back = mapAtoB(a, 3.2, TRUE);
  assert.ok(Math.hypot(m.x - a.x, m.y - a.y) < 1e-9, 'B into A');
  assert.ok(Math.hypot(back.x - b.x, back.y - b.y) < 1e-9, 'A into B');
  /* rays that do not meet in front of the cameras give nothing (B on the wrong side of the layout) */
  assert.equal(triangulate({ x: 0.7, y: 0.5 }, { x: 0.6, y: 0.5 }, defaultCalibration(-1)), null);
});

test('swapping A and B is the same layout seen from the other camera: twice is the layout again, and the points still agree', () => {
  const inv = invertCalibration(TRUE), back = invertCalibration(inv);
  back.t.forEach((v, i) => assert.ok(Math.abs(v - TRUE.t[i]) < 1e-9));
  back.rot.forEach((v, i) => assert.ok(Math.abs(v - TRUE.rot[i]) < 1e-9));
  const P = [-0.3, 0.2, 2.7];
  /* the picture B took is now "A"; the picture A took is "B" */
  const a = projectA(P, TRUE.fl), b = projectB(P, TRUE);
  const tr = triangulate(b, a, inv);
  assert.ok(tr && tr.err < 1e-9, 'the swapped layout fits the swapped pictures');
  assert.ok(Math.abs(inv.t[0]) > 0.9 && inv.t[0] < 0, 'B was to the right of A: A is to the left of B');
});

test('the layout is fitted from pairs of the same body point, from the layout the owner is asked for', () => {
  const pairs = pairsOf(TRUE);
  const r = fitCalibration(pairs, defaultCalibration(1));
  assert.ok(r.rms0 > 0.004, 'the layout alone misses by ' + r.rms0);
  assert.ok(r.rms < 0.0022, 'fitted: ' + r.rms);
  assert.ok(r.rms < r.rms0 / 2);
  /* the baseline stays the layout's length, the direction and the turn are found */
  assert.ok(Math.abs(Math.hypot(...r.cal.t) - 1) < 1e-6);
  assert.ok(Math.abs(r.cal.t[1] - TRUE.t[1] / Math.hypot(...TRUE.t)) < 0.03, 'a lower B is found: ' + r.cal.t[1]);
});

test('with too little data the layout stays put; with none it never moves', () => {
  const init = defaultCalibration(1);
  assert.equal(fitCalibration([], init).cal, init);
  assert.equal(fitCalibration(pairsOf(TRUE, 3), init).cal, init);
  /* a few noisy pairs cannot drag it far (it is held close to the layout) */
  const r = fitCalibration(pairsOf(TRUE, 12, 0.01, 9), init);
  assert.ok(Math.hypot(...r.cal.rot) < 0.15);
});

test('B on the left of A: the first fit tries both sides and keeps the better', () => {
  const left = { ...TRUE, t: [-1.02, 0.02, -0.03], rot: [0.004, -0.015, 0.002] };
  const r = fitEitherSide(pairsOf(left));
  assert.ok(r.cal.t[0] < 0, 'B on the left');
  assert.ok(r.rms < 0.0025);
  const right = fitEitherSide(pairsOf(TRUE));
  assert.ok(right.cal.t[0] > 0);
});

test('the layout is kept on this PC, can be forgotten, and a damaged copy is ignored', () => {
  const s = store();
  assert.equal(loadCalibration(s), null);
  const cal = { ...defaultCalibration(1), fitted: true, rms: 0.002 };
  saveCalibration(cal, s);
  assert.deepEqual(loadCalibration(s).t, cal.t);
  s.v = '{"v":1,"t":[1,"x",0],"rot":[0,0,0],"fl":1.2}';
  assert.equal(loadCalibration(s), null, 'not numbers');
  s.v = 'not json';
  assert.equal(loadCalibration(s), null);
  saveCalibration(cal, s); resetCalibration(s);
  assert.equal(s.v, null);
  assert.equal(CAL_KEY, 'orlis_twocam_cal');
});

test('how far apart the cameras are, guessed from the size of a body they both see', () => {
  /* at the layout's 1 m a 0.5 m torso measures 0.5 m; if it measures 1.5 m the cameras are really a third of the way apart */
  assert.ok(Math.abs(baselineFrom(0.5) - 1) < 1e-9);
  assert.ok(Math.abs(baselineFrom(1.25) - 0.4) < 1e-9);
  assert.equal(baselineFrom(0), null);
});

test('rotation matrices are rotations', () => {
  const R = rotMat([0.1, -0.2, 0.3]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ const d = R[i][0] * R[j][0] + R[i][1] * R[j][1] + R[i][2] * R[j][2]; assert.ok(Math.abs(d - (i === j ? 1 : 0)) < 1e-12); }
});
