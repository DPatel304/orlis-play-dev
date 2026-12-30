/* The stomp's arms (Tiny Dash and Cubo's Run card): straight blocks that pump at the sides and never go across the body or behind it (owner, 2026-11-30: "the fists seem to go behind the back", then "more rectangular"). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { stompRig, STOMP_RATE } from '../src/toolbox/avatar-art.js';

const stills = Array.from({ length: 12 }, (_, i) => ({ i, rg: stompRig((i + 0.01) / STOMP_RATE) }));
const out = (a, d) => a * d;          /* an angle's sideways direction, positive: away from the body (left arm d = -1, right d = 1) */

test('every still: each arm is one straight block (owner, 2026-11-30: "more rectangular"), hanging a little out from the body, never across it', () => {
  for (const { i, rg } of stills) [-1, 1].forEach((d, k) => {
    const a = rg.arms[k];
    assert.equal(a.a1, a.a2, `still ${i}, arm ${d}: no elbow bend`);
    assert.ok(out(a.a1, d) >= 5 && out(a.a1, d) <= 18, `still ${i}, arm ${d}: ${a.a1} (a little out from the body: 5 to 18 degrees)`);
    assert.ok(a.fs >= 0.55 && a.fs <= 1, `still ${i}: the pump shows as a shorter block, never a stub`);
  });
});

test('every still: the arms swing only a little sideways (the pump is mostly the block shortening)', () => {
  const sway = [];
  for (const { rg } of stills) [-1, 1].forEach((d, k) => sway.push(Math.abs(rg.arms[k].a1)));
  assert.ok(Math.max(...sway) - Math.min(...sway) <= 10, 'the arm swings no more than 10 degrees');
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
