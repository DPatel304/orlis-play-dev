import test from 'node:test';
import assert from 'node:assert/strict';
import { ClimbWatch, wristsOf, HIGH, MIN_GAP } from '../src/tracking/climb.js';
import { L } from '../src/tracking/pose-shared.js';

/* Climbing (Ninja Course's wall, 0103): hands reaching up in turn. Bodies by hand: nose at y 0.3; a wrist `left` / `right` body sizes ABOVE the nose (negative: below it). */
const DT = 1 / 30;
function body({ left = -0.8, right = -0.8, scale = 0.5, present = true } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.6, v: 0.95 }));
  lm[L.NOSE] = { x: 0.5, y: 0.3, v: 0.95 };
  lm[L.L_WRIST] = { x: 0.42, y: 0.3 - left * scale, v: 0.95 }; lm[L.R_WRIST] = { x: 0.58, y: 0.3 - right * scale, v: 0.95 };
  return { present, scale, centre: { x: 0.5, y: 0.5 }, lm };
}
const hold = (w, p, secs) => { let pulls = 0; for (let i = 0; i < Math.round(secs / DT); i++){ w.step(DT, [p], 1); if (w.out[0].pull) pulls++; } return pulls; };
const UP = HIGH + 0.4;

test('hands reaching up in turn: every reach is a pull', () => {
  const w = new ClimbWatch(); let n = 0;
  for (let k = 0; k < 6; k++){
    n += hold(w, k % 2 ? body({ left: UP, right: -0.8 }) : body({ left: -0.8, right: UP }), 0.4);
  }
  assert.equal(n, 6); assert.equal(w.out[0].pulls, 6); assert.ok(w.out[0].rate >= 2, 'rate ' + w.out[0].rate);
});

test('the same hand again and again is not climbing', () => {
  const w = new ClimbWatch(); let n = 0;
  for (let k = 0; k < 6; k++){ n += hold(w, body({ left: UP, right: -0.8 }), 0.35); n += hold(w, body({ left: -0.8, right: -0.8 }), 0.35); }
  assert.equal(n, 1, 'only the first reach (the other hand never took its turn)');
});

test('both arms flung up together (a cheer, the arms-up pause) is not a pull; the hands then take turns again', () => {
  const w = new ClimbWatch();
  assert.equal(hold(w, body({ left: UP, right: UP }), 1), 0);
  assert.equal(hold(w, body({ left: -0.8, right: -0.8 }), 0.4), 0);
  assert.equal(hold(w, body({ left: UP, right: -0.8 }), 0.4), 1);
});

test('a hand going up while the other is still on its way down is the pull of a quick climber', () => {
  const w = new ClimbWatch(); let n = 0;
  n += hold(w, body({ left: UP, right: -0.8 }), 0.3);
  n += hold(w, body({ left: HIGH + 0.05, right: UP + 0.2 }), 0.3);     /* left still above the nose, but well under the right */
  assert.equal(n, 2);
});

test('size-free: a child far from the camera climbs like a grown-up', () => {
  const w = new ClimbWatch(); let n = 0;
  n += hold(w, body({ left: UP, right: -0.8, scale: 0.2 }), 0.4);
  n += hold(w, body({ left: -0.8, right: UP, scale: 0.2 }), 0.4);
  assert.equal(n, 2);
  const a = wristsOf(body({ left: 0.3, scale: 0.2 })), b = wristsOf(body({ left: 0.3, scale: 0.6 }));
  assert.ok(Math.abs(a.l - b.l) < 1e-9, 'heights are in body sizes');
});

test('a hand that wobbles about the threshold does not count twice (hysteresis), and pulls are at least MIN_GAP apart', () => {
  const w = new ClimbWatch(); let n = 0;
  for (let k = 0; k < 8; k++) n += hold(w, body({ left: HIGH + (k % 2 ? 0.02 : -0.02), right: -0.8 }), 0.1);
  assert.equal(n, 1);
  assert.ok(MIN_GAP >= 0.1);
});

test('a wrist lost for a moment changes nothing; a player who is gone starts over; walking, running and a jump make no pulls', () => {
  const w = new ClimbWatch();
  hold(w, body({ left: UP, right: -0.8 }), 0.4);
  const lost = body({ left: UP, right: -0.8 }); lost.lm[L.R_WRIST].v = 0.1;
  hold(w, lost, 0.2); assert.equal(w.out[0].ok, false); assert.equal(w.out[0].pulls, 1);
  hold(w, body({ present: false }), 0.1); assert.equal(w.out[0].pulls, 0);
  const still = new ClimbWatch(); assert.equal(hold(still, body(), 3), 0, 'standing with the arms down');
  assert.equal(hold(still, body({ left: -0.3, right: -0.3 }), 3), 0, 'hands about the chest, as when running');
});
