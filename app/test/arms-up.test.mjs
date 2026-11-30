import test from 'node:test';
import assert from 'node:assert/strict';
import { ArmsUpWatch, armsUpOf, UP, HOLD } from '../src/tracking/arms-up.js';
import { L } from '../src/tracking/pose-shared.js';
import { trial, share, count, delay } from '../tools/playtest/td-check.mjs';

/* Both arms up (Tiny Dash's turbo): both wrists above the head for about 0.2 s. Bodies by hand, then the playtest rig's through the real tracker. */
const DT = 1 / 30;
function body({ left = 0.6, right = 0.6, scale = 0.6 } = {}){
  /* nose at y 0.2; wrists at y: 0.2 - left * scale (above the head by that many body sizes, negative below the nose) */
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.95 }));
  lm[L.NOSE] = { x: 0.5, y: 0.2, v: 0.95 };
  lm[L.L_WRIST] = { x: 0.42, y: 0.2 - left * scale, v: 0.95 }; lm[L.R_WRIST] = { x: 0.58, y: 0.2 - right * scale, v: 0.95 };
  return { present: true, scale, centre: { x: 0.5, y: 0.5 }, lm };
}
const run = (w, p, secs) => { let fired = 0; for (let i = 0; i < secs / DT; i++){ w.step(DT, [p], 1); if (w.out[0].fired) fired++; } return fired; };

test('both wrists well above the head for 0.5 s: held, and it fires once', () => {
  const w = new ArmsUpWatch(), p = body({ left: 0.5, right: 0.5 });
  assert.equal(run(w, p, 0.5), 1);
  assert.equal(w.out[0].held, true); assert.equal(w.out[0].up, true);
  assert.equal(run(w, p, 1), 0, 'it fires once for one raising');
});

test('it takes HOLD seconds: a flung-up arm for 0.1 s is not arms up', () => {
  const w = new ArmsUpWatch(), p = body();
  assert.equal(run(w, p, HOLD - 0.07), 0); assert.equal(w.out[0].held, false);
  assert.equal(run(w, p, 0.15), 1, 'but held a little longer, it counts');
});

test('one arm only (a wave) is not arms up; nor are two arms at the head\'s height', () => {
  const w = new ArmsUpWatch();
  assert.equal(run(w, body({ left: 0.6, right: -0.5 }), 2), 0);
  assert.equal(run(w, body({ left: 0.05, right: 0.05 }), 2), 0, 'wrists only a little above the nose');
  assert.equal(armsUpOf(body({ left: UP * 1.2, right: UP * 1.2 })), true);
  assert.equal(armsUpOf(body({ left: UP * 0.8, right: UP * 0.8 })), false);
});

test('size-free: the same raising by a small body (a child, far) counts the same', () => {
  const w = new ArmsUpWatch(), p = body({ scale: 0.25, left: 0.5, right: 0.5 });
  assert.equal(run(w, p, 0.5), 1);
});

test('a short break (a wrist lost for a frame or two) does not end a hold, a long one does, and it can fire again', () => {
  const w = new ArmsUpWatch(), p = body();
  run(w, p, 0.5);
  const q = body(); q.lm[L.L_WRIST].v = 0.1;
  w.step(DT, [q], 1); w.step(DT, [q], 1);
  assert.equal(w.out[0].held, true, 'two frames lost');
  for (let i = 0; i < 4; i++) w.step(DT, [q], 1);
  assert.equal(w.out[0].held, false, 'a long break');
  assert.equal(run(w, p, 0.5), 1);
});

test('the arms come down: held goes off at once (after the gap)', () => {
  const w = new ArmsUpWatch(); run(w, body(), 0.5);
  run(w, body({ left: -0.8, right: -0.8 }), 0.3);
  assert.equal(w.out[0].held, false);
});

test('not seen: ok false, nothing held', () => {
  const w = new ArmsUpWatch(); run(w, body(), 0.5);
  const p = body(); p.present = false; w.step(DT, [p], 1);
  assert.equal(w.out[0].ok, false); assert.equal(w.out[0].held, false);
});

test('the rig puts both arms up (an adult and a child): seen within 1.2 s of the move (most of it the rig arm rising), held the whole move, fired once', () => {
  for (const kind of ['adult', 'child']) for (const seed of [1, 2, 3]){
    const r = trial({ kind, move: 'armsup', secs: 4, seed });
    assert.ok(delay(r, f => f.armsUp) < 1.2, `${kind} ${seed}: seen after ${delay(r, f => f.armsUp)}`);
    assert.ok(share(r, f => f.armsUp, 1) > 0.95, `${kind} ${seed}: held ${share(r, f => f.armsUp, 1)}`);
    assert.equal(count(r, 'fired'), 1);
  }
});

test('and not from running, jogging, running with the shoulders rocking, jumping, ducking, leaning or marching (the rig, 3 seeds)', () => {
  for (const kind of ['adult', 'child']) for (const move of ['run', 'jog', 'runsway', 'jump', 'tuckjump', 'squat', 'lean', 'march', 'sway', 'bend', 'none']) for (const seed of [1, 2, 3]){
    const r = trial({ kind, move, seed, secs: 6 });
    assert.equal(count(r, 'fired'), 0, `${kind} ${move} seed ${seed}`);
  }
});
