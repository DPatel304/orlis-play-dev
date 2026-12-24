/* Cubo's Create's one gesture (decisions 0060, 0242), a hand held on a target, and only the first player building. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { L } from '../src/tracking/pose-shared.js';
const G = await import('../src/create/gestures.js');

const body = ({ up = false, x = 0.5 } = {}) => {
  const lm = Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 0.95 }));
  lm[L.NOSE] = { x, y: 0.2, v: 0.95 };
  lm[L.L_WRIST] = { x: x - 0.1, y: up ? 0.08 : 0.55, v: 0.95 };
  lm[L.R_WRIST] = { x: x + 0.1, y: up ? 0.08 : 0.55, v: 0.95 };
  lm[L.L_HIP] = { x: x - 0.03, y: 0.55, v: 0.95 }; lm[L.R_HIP] = { x: x + 0.03, y: 0.55, v: 0.95 };
  return { present: true, lm, centre: { x, y: 0.45 }, hands: { left: { x: x - 0.1, y: up ? 0.08 : 0.55 }, right: { x: x + 0.1, y: up ? 0.08 : 0.55 } } };
};
const run = (fn, secs, dt = 1 / 30) => { let out = []; for (let t = 0; t < secs - 1e-9; t += dt) out.push(fn(dt)); return out; };

test('Dwell: 0.7 s in one target touches it once; leaving and coming back counts again; a wobble out does not start over', () => {
  const d = new G.Dwell();
  assert.equal(G.HOLD, 0.7);
  let r = run((dt) => d.step(dt, 'a'), 0.6);
  assert.ok(r.every(x => !x.fired) && r.at(-1).progress > 0.8);
  r = run((dt) => d.step(dt, 'a'), 0.2);
  assert.equal(r.filter(x => x.fired).length, 1);
  assert.equal(run((dt) => d.step(dt, 'a'), 2).filter(x => x.fired).length, 0, 'staying does not touch it again');
  run((dt) => d.step(dt, null), 0.5);
  assert.equal(run((dt) => d.step(dt, 'a'), 0.8).filter(x => x.fired).length, 1, 'left and came back');
  /* moving to another target starts that one fresh */
  const e = new G.Dwell(); run((dt) => e.step(dt, 'a'), 0.5);
  assert.equal(run((dt) => e.step(dt, 'b'), 0.5).filter(x => x.fired).length, 0, 'a different target does not inherit the time');
  assert.equal(run((dt) => e.step(dt, 'b'), 0.3).filter(x => x.fired).length, 1);
  /* a 0.1 s wobble off the target keeps the time */
  const f = new G.Dwell(); run((dt) => f.step(dt, 'a'), 0.5); f.step(0.1, null);
  assert.equal(run((dt) => f.step(dt, 'a'), 0.3).filter(x => x.fired).length, 1);
});

test('Dwell.block: a hand already resting in a target when a step opens does not touch it until it has left and come back', () => {
  const d = new G.Dwell(); d.block();
  assert.equal(run((dt) => d.step(dt, 'a'), 2).filter(x => x.fired).length, 0, 'resting there: nothing');
  run((dt) => d.step(dt, null), 0.1);
  assert.equal(run((dt) => d.step(dt, 'a'), 0.8).filter(x => x.fired).length, 1, 'left and came back: it counts');
});

test('handActive: a hand hanging at the side never touches anything; a forearm reaching out does', () => {
  const lm = body().lm;
  lm[L.R_ELBOW] = { x: 0.6, y: 0.4, v: 0.95 };
  lm[L.R_WRIST] = { x: 0.61, y: 0.55, v: 0.95 };
  assert.ok(!G.handActive(lm, 'right'), 'wrist right under the elbow: hanging');
  lm[L.R_WRIST] = { x: 0.7, y: 0.42, v: 0.95 };
  assert.ok(G.handActive(lm, 'right'), 'forearm out sideways: reaching');
  lm[L.R_WRIST] = { x: 0.7, y: 0.5, v: 0.95 };
  assert.ok(G.handActive(lm, 'right'), 'reaching down and out: reaching');
  lm[L.R_WRIST] = { x: 0.6, y: 0.3, v: 0.95 };
  assert.ok(G.handActive(lm, 'right'), 'hand up high: reaching');
  lm[L.R_WRIST].v = 0.1; assert.ok(!G.handActive(lm, 'right'), 'not seen: no');
  assert.ok(G.handActive(null, 'left'), 'the mouse has no body: always');
  const r = new G.BodyReader(), q = body(); q.lm[L.L_ELBOW] = { x: 0.4, y: 0.4, v: 0.95 }; q.lm[L.L_WRIST] = { x: 0.4, y: 0.56, v: 0.95 };
  q.lm[L.R_ELBOW] = { x: 0.6, y: 0.4, v: 0.95 }; q.lm[L.R_WRIST] = { x: 0.7, y: 0.4, v: 0.95 };
  q.hands = { left: { x: 0.4, y: 0.56 }, right: { x: 0.7, y: 0.4 } };
  assert.deepEqual(r.step(0.03, [q]).hands.map(h => h.active), [false, true]);
});

test('Builder: the first player builds; the others only watch, and the next takes over only after they have been gone a while', () => {
  const b = new G.Builder(), a = body(), c = { present: false };
  assert.equal(b.step(0.03, [c, c]), null);
  assert.equal(b.step(0.03, [c, a]), 1, 'the only one there');
  assert.equal(b.step(0.03, [a, a]), 1, 'a second body appears (earlier seat): the builder stays');
  assert.equal(b.step(1, [c, a]), 1);
  assert.equal(b.step(0.03, [a, c]), 1, 'the builder is gone a moment: still theirs');
  assert.equal(b.step(G.LOST_BUILDER, [a, c]), 0, 'gone for good: the next present body');
});

test('BodyReader: reads the builder only: both their hands; a second player does nothing', () => {
  const r = new G.BodyReader(), first = body({ x: 0.3 }), second = body({ up: true, x: 0.7 });
  const seen = run((dt) => r.step(dt, [first, second]), 1.5);
  assert.ok(seen.every(s => s.index === 0));
  assert.deepEqual(seen.at(-1).hands.map(h => h.x), [first.hands.left.x, first.hands.right.x]);
  assert.deepEqual(r.step(0.03, [{ present: false }, { present: false }]).hands, []);
});
