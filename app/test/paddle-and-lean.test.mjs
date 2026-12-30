/* Reading a paddle stroke (tracking/paddle.js) and a steering lean (tracking/rider-lean.js), each in the child's own shoulder widths. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { newPaddler, paddleStep, swingOf, STROKE, shoulders } from '../src/tracking/paddle.js';
import { torsoLean, leanUnit } from '../src/tracking/rider-lean.js';

const DT = 1 / 30;
/* a body with shoulders `sw` wide, the hands' middle `off` shoulder widths to the side of the body's middle */
function lmFor(cx, sw, off){
  const lm = Array.from({ length: 33 }, () => ({ x: cx, y: 0.5, v: 1 }));
  lm[11] = { x: cx - sw / 2, y: 0.4, v: 1 }; lm[12] = { x: cx + sw / 2, y: 0.4, v: 1 };
  lm[23] = { x: cx - sw / 3, y: 0.7, v: 1 }; lm[24] = { x: cx + sw / 3, y: 0.7, v: 1 };
  lm[15] = { x: cx + off * sw - 0.02, y: 0.55, v: 1 }; lm[16] = { x: cx + off * sw + 0.02, y: 0.55, v: 1 };
  return lm;
}

test('the swing is the hands\' middle against the body\'s middle in the player\'s own shoulder widths', () => {
  const big = { lm: lmFor(0.5, 0.2, 0.8), centre: { x: 0.5, y: 0.5 }, scale: 0.3 }, small = { lm: lmFor(0.5, 0.08, 0.8), centre: { x: 0.5, y: 0.5 }, scale: 0.3 };
  assert.ok(Math.abs(swingOf(big, 0.1) - 0.8) < 1e-6 && Math.abs(swingOf(small, 0.04) - 0.8) < 1e-6, 'a child 0.08 wide sweeping 0.8 shoulders equals a grown-up 0.2 wide');
  assert.ok(Math.abs(swingOf({ lm: lmFor(0.5, 0.14, -0.6), centre: { x: 0.5, y: 0.5 } }, 0.07) + 0.6) < 1e-6, 'left of the body is negative');
  assert.ok(shoulders(big.lm) > 0.19);
});

test('a stroke is a sweep from one side across to the other; small wiggles and standing still are not', () => {
  const st = newPaddler(); let n = 0, big = 0;
  for (let t = 0; t < 6; t += DT){ const k = paddleStep(st, 0.8 * Math.sin(2 * Math.PI * 0.7 * t), DT); if (k > 0){ n++; big = Math.max(big, k); } }
  assert.ok(n >= 6 && n <= 10, `about two strokes per sweep: ${n}`); assert.ok(big <= 1);
  const small = newPaddler(); let m = 0;
  for (let t = 0; t < 6; t += DT) if (paddleStep(small, 0.2 * Math.sin(2 * Math.PI * 1.5 * t), DT) > 0) m++;
  assert.equal(m, 0, 'a tiny wiggle is no stroke');
  const still = newPaddler(); let z = 0; for (let t = 0; t < 6; t += DT) if (paddleStep(still, 0, DT) > 0) z++;
  assert.equal(z, 0);
});

test('strokes are capped: paddling absurdly fast is no faster than the cap', () => {
  const st = newPaddler(); let n = 0;
  for (let t = 0; t < 4; t += DT / 3) if (paddleStep(st, 1.2 * Math.sin(2 * Math.PI * 6 * t), DT / 3) > 0) n++;
  assert.ok(n <= 4 / STROKE.gap + 1, `at most one per ${STROKE.gap} s: ${n}`);
});

test('a lean is the shoulders against the hips in the child\'s own size: nothing for a straight body, a dead zone, and a cap', () => {
  const lean = (v, sw) => { const lm = lmFor(0.5, sw, 0); lm[11].x += v * sw; lm[12].x += v * sw; return lm; };
  assert.ok(Math.abs(torsoLean(lean(0.4, 0.15)) - 0.4) < 1e-9 && Math.abs(torsoLean(lean(-0.3, 0.08)) + 0.3) < 1e-9, 'the same for a small child and a grown-up');
  assert.ok(Math.abs(torsoLean(lean(0, 0.15))) < 1e-9);
  const noHips = lean(0.3, 0.15); noHips[23].v = noHips[24].v = 0.1; assert.equal(torsoLean(noHips), null);
  assert.equal(leanUnit(0.03), 0); assert.equal(leanUnit(0.5), 1); assert.equal(leanUnit(1.5), 1); assert.equal(leanUnit(-0.5), -1); assert.ok(leanUnit(0.25) > 0.3 && leanUnit(0.25) < 0.7);
});
