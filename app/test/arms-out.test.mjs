import test from 'node:test';
import assert from 'node:assert/strict';
import { ArmsOutWatch, armsOutOf, HOLD } from '../src/tracking/arms-out.js';
import { L } from '../src/tracking/pose-shared.js';

/* Arms out to the sides (Ninja Course's balance beam, decision 0127): both wrists out past their shoulders, near shoulder height, for about 0.15 s. Bodies by hand. */
const DT = 1 / 30, A = 16 / 9;
/* shoulders at y 0.35; each wrist `out` body sizes beyond its shoulder (negative: in front of the body) and `up` body sizes above the shoulder (negative: below) */
function body({ out = 0.33, up = 0, outR = out, upR = up, scale = 0.6, mirror = false } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.95 })), dx = (b) => b * scale / A, s = mirror ? -1 : 1;
  lm[L.NOSE] = { x: 0.5, y: 0.2, v: 0.95 };
  lm[L.L_SHOULDER] = { x: 0.5 + s * 0.05, y: 0.35, v: 0.95 }; lm[L.R_SHOULDER] = { x: 0.5 - s * 0.05, y: 0.35, v: 0.95 };
  lm[L.L_WRIST] = { x: 0.5 + s * (0.05 + dx(out)), y: 0.35 - up * scale, v: 0.95 }; lm[L.R_WRIST] = { x: 0.5 - s * (0.05 + dx(outR)), y: 0.35 - upR * scale, v: 0.95 };
  return { present: true, scale, centre: { x: 0.5, y: 0.5 }, lm };
}
const hold = (w, p, secs) => { for (let i = 0; i < secs / DT; i++) w.step(DT, [p], 1); return w.out[0].held; };

test('both arms straight out to the sides: held after HOLD seconds, either way round in the picture', () => {
  assert.equal(armsOutOf(body()), true); assert.equal(armsOutOf(body({ mirror: true })), true);
  const w = new ArmsOutWatch();
  assert.equal(hold(w, body(), HOLD - 0.06), false, 'not at once');
  assert.equal(hold(w, body(), 0.2), true);
  assert.equal(hold(w, body({ out: 0.3, up: 0.12 }), 0.3), true, 'a little above the shoulders still counts');
  assert.equal(hold(w, body({ out: 0.3, up: -0.15 }), 0.3), true, 'a little below too (tired arms droop)');
});

test('not arms out: arms down, arms up, one arm out, hands at the chest (running), hands in front', () => {
  for (const [what, p] of [['down', body({ out: 0.02, up: -0.45 })], ['up', body({ out: 0.05, up: 0.6 })], ['one arm', body({ out: 0.33, outR: 0.02, upR: -0.45 })], ['running pump', body({ out: -0.05, up: -0.2 })], ['in front', body({ out: -0.15, up: 0 })]]){
    assert.equal(armsOutOf(p), false, what);
    const w = new ArmsOutWatch(); assert.equal(hold(w, p, 1), false, what + ' (held)');
  }
});

test('size-free, a lost wrist for a frame does not end it, and someone who leaves starts over', () => {
  assert.equal(armsOutOf(body({ scale: 0.25 })), true, 'a small body far away');
  const w = new ArmsOutWatch(), p = body();
  hold(w, p, 0.4);
  const lost = body(); lost.lm[L.L_WRIST].v = 0.1; w.step(DT, [lost], 1); w.step(DT, [lost], 1);
  assert.equal(w.out[0].held, true, 'a short break is not a drop');
  w.step(DT, [{ present: false }], 1); assert.equal(w.out[0].held, false); assert.equal(w.out[0].ok, false);
  assert.equal(armsOutOf({ present: true, lm: null }), null);
});
