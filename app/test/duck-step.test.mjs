import test from 'node:test';
import assert from 'node:assert/strict';
import { DuckWatch, DOWN, UP } from '../src/tracking/duck.js';
import { StepWatch, STEP } from '../src/tracking/side-step.js';
import { T } from '../src/games/save-the-harvest/tries.js';
import { L } from '../src/tracking/pose-shared.js';
import { trial, share, count, delay } from '../tools/playtest/td-check.mjs';

/* Ducking (held: the cart, the hanging signs) and stepping to the side (the milk), Tiny Dash's two other body detectors. */
const DT = 1 / 30;
function body({ y = 0.5, x = 0.5, scale = 0.6 } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x, y, v: 0.95 }));
  lm[L.L_SHOULDER] = { x: x - 0.06, y: y - 0.1, v: 0.95 }; lm[L.R_SHOULDER] = { x: x + 0.06, y: y - 0.1, v: 0.95 };
  lm[L.L_HIP] = { x: x - 0.04, y: y + 0.1, v: 0.95 }; lm[L.R_HIP] = { x: x + 0.04, y: y + 0.1, v: 0.95 };
  return { present: true, scale, centre: { x, y }, lm };
}
const hold = (w, p, secs) => { for (let i = 0; i < secs / DT; i++) w.step(DT, [p], 1); return w.out[0]; };

test('duck: it uses Save the Harvest\'s squat numbers (down at 0.13 body sizes, back up at 0.06)', () => {
  assert.equal(DOWN, T.squatDown); assert.equal(UP, T.squatUp);
});

test('duck: standing is not down; a drop of 0.2 body sizes is down at once and stays down while held; coming back up ends it', () => {
  const w = new DuckWatch();
  assert.equal(hold(w, body(), 1).down, false);
  const o = hold(w, body({ y: 0.5 + 0.2 * 0.6 }), 0.3);
  assert.equal(o.down, true); assert.ok(o.depth > 0.15);
  assert.equal(hold(w, body({ y: 0.5 + 0.2 * 0.6 }), 4).down, true, 'a long duck stays a duck: standing height does not follow it');
  assert.ok(w.out[0].since > 3.5);
  assert.equal(hold(w, body(), 0.3).down, false);
});

test('duck: a hop (up) and a small bounce (running in place, 0.03 body sizes) are not a duck; a slow drift down is not either', () => {
  const w = new DuckWatch(); hold(w, body(), 1);
  assert.equal(hold(w, body({ y: 0.5 - 0.1 * 0.6 }), 0.3).down, false);
  for (let i = 0; i < 90; i++){ w.step(DT, [body({ y: 0.5 + 0.03 * 0.6 * Math.sin(i * 1.2) })], 1); assert.equal(w.out[0].down, false); }
  const d = new DuckWatch(); hold(d, body(), 1);
  for (let i = 0; i < 12 / DT; i++){ d.step(DT, [body({ y: 0.5 + 0.2 * 0.6 * Math.min(1, i * DT / 12) })], 1); }
  assert.equal(d.out[0].down, false, 'sinking over 12 s is the camera or the person moving, not a duck (standing height follows a slow change)');
});

test('duck, the rig: a squat or a bend is down for most of the move, seen within 0.5 s; running, jumping, leaning and arms up are never down (3 seeds)', () => {
  for (const kind of ['adult', 'child']) for (const seed of [1, 2, 3]){
    for (const move of ['squat', 'bend']){
      const r = trial({ kind, move, secs: 8, seed });
      assert.ok(share(r, f => f.down, 1) > 0.35, `${kind} ${move}: down ${share(r, f => f.down, 1)}`);
      assert.ok(delay(r, f => f.down) < 0.8, `${kind} ${move}: seen after ${delay(r, f => f.down)}`);
    }
    for (const move of ['run', 'jog', 'runsway', 'jump', 'tuckjump', 'lean', 'armsup', 'march', 'sidestep', 'none']){
      const r = trial({ kind, move, secs: 6, seed });
      assert.equal(share(r, f => f.down, 0), 0, `${kind} ${move} seed ${seed}: ducked`);
    }
  }
});


test('duck: walking toward the camera (the body grows 30% over 1.5 s and slides down the picture) is not a duck; straightening up from a squat then a real duck still is', () => {
  const w = new DuckWatch(); hold(w, body(), 1);
  for (let i = 0; i < 1.5 / DT; i++){ const f = i / (1.5 / DT); w.step(DT, [body({ y: 0.5 + 0.12 * f, scale: 0.6 * (1 + 0.3 * f) })], 1); assert.equal(w.out[0].down, false, 'a walk toward the camera at ' + (i * DT).toFixed(2)); }
  hold(w, body({ y: 0.62, scale: 0.78 }), 2);
  assert.equal(w.out[0].down, false);
  assert.equal(hold(w, body({ y: 0.62 + 0.2 * 0.78, scale: 0.78 }), 0.4).down, true, 'a real duck afterwards is seen');
});

/* ---------- step ---------- */
test('step: the hips shifting by more than a third of a body width say a step, left or right; smaller does not; it ends when they come back', () => {
  const span = 0.12 * 16 / 9, w = new StepWatch(), x0 = 0.5, at = (bw) => body({ x: x0 + bw * span / (16 / 9) });
  hold(w, at(0), 1);
  assert.equal(hold(w, at(STEP * 0.7), 0.5).dir, 0);
  const w2 = new StepWatch(); hold(w2, at(0), 1);
  let stepped = 0; for (let i = 0; i < 15; i++){ w2.step(DT, [at(STEP * 1.6)], 1); if (w2.out[0].stepped) stepped++; }
  assert.equal(w2.out[0].dir, 1); assert.equal(stepped, 1);
  for (let i = 0; i < 15; i++) w2.step(DT, [at(0)], 1);
  assert.equal(w2.out[0].dir, 0);
  const w3 = new StepWatch(); hold(w3, at(0), 1);
  assert.equal(hold(w3, at(-STEP * 1.6), 0.5).dir, -1);
});

test('step: a slow drift (the person edging along) takes no step; and a body that stays in its new place is just standing there', () => {
  const span = 0.12, w = new StepWatch();
  for (let i = 0; i < 10 / DT; i++){ w.step(DT, [body({ x: 0.5 + 0.2 * span * i * DT / 10 * 3 })], 1); assert.equal(w.out[0].dir, 0); }
});

test('step, the rig: a side step is seen (both ways over the move), within 0.8 s; leaning, running, jumping, ducking do not make a step (3 seeds)', () => {
  for (const kind of ['adult', 'child']) for (const seed of [1, 2, 3]){
    const r = trial({ kind, move: 'sidestep', secs: 9, seed });
    assert.ok(count(r, 'stepped') >= 2, `${kind} ${seed}: steps ${count(r, 'stepped')}`);
    for (const move of ['run', 'jog', 'runsway', 'jump', 'tuckjump', 'squat', 'lean', 'armsup', 'flap', 'bend']){
      const q = trial({ kind, move, secs: 6, seed });
      assert.equal(count(q, 'stepped'), 0, `${kind} ${move} seed ${seed}: a step was seen`);
    }
  }
});
