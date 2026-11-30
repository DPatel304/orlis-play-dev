/* The stomp's arms (Tiny Dash and Cubo's Run card): they pump at the sides and never go across the body or behind it. Owner, 2026-11-30: "the fists seem to go behind the back". */
import test from 'node:test';
import assert from 'node:assert/strict';
import { stompRig, STOMP_RATE } from '../src/ui/avatar-art.js';

const stills = Array.from({ length: 12 }, (_, i) => ({ i, rg: stompRig((i + 0.01) / STOMP_RATE) }));
const out = (a, d) => a * d;          /* an angle's sideways direction, positive: away from the body (left arm d = -1, right d = 1) */

test('every still: both arms point away from the body (upper arm and forearm), so a fist is never over the torso', () => {
  for (const { i, rg } of stills) [-1, 1].forEach((d, k) => {
    const a = rg.arms[k];
    assert.ok(out(a.a1, d) > 0 && out(a.a1, d) < 40, `still ${i}, arm ${d}: upper arm ${a.a1}`);
    assert.ok(out(a.a2, d) > 60 && out(a.a2, d) < 160, `still ${i}, arm ${d}: forearm ${a.a2} (it must not fold in over the chest)`);
  });
});

test('every still: the elbows stay bent at 90 degrees, with a small sway', () => {
  const sway = [];
  for (const { rg } of stills) [-1, 1].forEach((d, k) => { assert.equal(Math.round(Math.abs(rg.arms[k].a2 - rg.arms[k].a1)), 90); sway.push(Math.abs(rg.arms[k].a1)); });
  assert.ok(Math.max(...sway) - Math.min(...sway) <= 20, 'the upper arm swings no more than 20 degrees');
});

test('arms move opposite to the legs: when a knee is up, the fist on the other side is the higher one', () => {
  for (const { i, rg } of stills){
    const lift = rg.legs.map(l => 1 - l.s);                    /* how far each leg is lifted (a shorter leg) */
    const high = (a, d) => Math.cos(out(a.a2, d) * Math.PI / 180);   /* more negative: the forearm points more upward */
    const up = lift[0] > lift[1] + 0.2 ? 0 : lift[1] > lift[0] + 0.2 ? 1 : -1;
    if (up < 0) continue;
    const mine = high(rg.arms[up], up ? 1 : -1), other = high(rg.arms[1 - up], up ? -1 : 1);
    assert.ok(other <= mine + 1e-9, `still ${i}: knee ${up} up, the fist on the same side is higher than the opposite one`);
  }
});
