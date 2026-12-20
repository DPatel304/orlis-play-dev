/* tools/family-bodies.mjs: real bodies measured from recordings, for the playtest rig (docs/playtest/family-sessions.md).
   The rig's own bodies stand in for a recording here: the measure must give back what they were made with. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../tools/family-bodies.mjs';
import { makeWorld, useFamily, KINDS } from '../tools/playtest/rig.mjs';

const looksOf = (world, n = 30) => { const out = []; for (let i = 0; i < n; i++){ world.step(1 / 30, null, {}); out.push(...world.detect().map(d => d.lm)); } return out; };

test('measures grown-ups and children apart, close to the bodies they are', () => {
  const world = makeWorld('2m', 1, { noLapse: true });
  const m = measure(looksOf(world));
  const [adult, child] = world.persons;
  assert.ok(m.adult && m.child, 'both kinds seen');
  assert.ok(Math.abs(m.adult.pic - adult.h) / adult.h < 0.05, `adult height ${m.adult.pic} vs ${adult.h}`);
  assert.ok(Math.abs(m.child.pic - child.h) / child.h < 0.05, `child height ${m.child.pic} vs ${child.h}`);
  assert.ok(Math.abs(m.adult.feetY - adult.feetY) < 0.02 && Math.abs(m.child.feetY - child.feetY) < 0.02, 'where the feet stand');
  assert.ok(m.child.arm > 0.2 && m.child.arm < 0.35, 'arm length a share of the height');
});

test('nothing to measure without feet in the picture', () => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.1 }));
  assert.deepEqual(measure([lm]), { adult: null, child: null });
});

test('the rig plays with the family bodies, and back', () => {
  const arm = KINDS.child.arm;
  try {
    useFamily({ child: { pic: 0.5, feetY: 0.95, arm: 0.33 }, adult: null });
    const kid = makeWorld('1c', 1).persons[0];
    assert.ok(Math.abs(kid.h - 0.5) < 0.02 && kid.feetY === 0.95 && KINDS.child.arm === 0.33);
  } finally { useFamily(null); KINDS.child.arm = arm; }
  assert.ok(Math.abs(makeWorld('1c', 1).persons[0].h - KINDS.adult.pic * 0.6) < 0.05, 'the made-up child again');
});
