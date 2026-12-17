import test from 'node:test';
import assert from 'node:assert/strict';
import { spareStep, posesNow, posesWanted, SPARE_SETTLE_MS, SPARE_GUARD_MS } from '../src/tracking/budget.js';
import { pose } from '../src/tracking/pose.js';

/* The spare look (budget.js spareStep): in a round, once every player is followed and nobody else is about, the tracker stops looking for one
   more person than there are players, so it follows instead of finding everyone afresh on every look. */
const run = (st, from, to, sig, every = 33) => { for (let t = from; t <= to; t += every) st = spareStep(st, { now: t, ...sig }); return st; };

test('outside a round the spare look is always kept: it is how newcomers are found', () => {
  let st = run(null, 0, 5000, { round: false, need: 2, seen: 2, missing: 0 });
  assert.equal(st.spare, true);
  assert.equal(posesNow(posesWanted(2), 0, st), 3);
});

test('in a round with everyone followed and nobody else in view, it is dropped after the settle', () => {
  let st = run(null, 0, SPARE_SETTLE_MS - 100, { round: true, need: 2, seen: 2, missing: 0 });
  assert.equal(st.spare, true, 'not straight away');
  st = run(st, SPARE_SETTLE_MS, SPARE_SETTLE_MS + 200, { round: true, need: 2, seen: 2, missing: 0 });
  assert.equal(st.spare, false);
  assert.equal(posesNow(posesWanted(2), 2, st), 2);
  assert.equal(posesNow(posesWanted(1), 1, st), 1);
});

test('somebody else in view keeps the spare look on', () => {
  const st = run(null, 0, 10000, { round: true, need: 2, seen: 3, missing: 0 });
  assert.equal(st.spare, true);
});

test('a player going missing brings it back at once', () => {
  let st = run(null, 0, 3000, { round: true, need: 1, seen: 1, missing: 0 });
  assert.equal(st.spare, false);
  st = spareStep(st, { now: 3000 + SPARE_GUARD_MS + 500, round: true, need: 1, seen: 0, missing: 1 });
  assert.equal(st.spare, true);
  assert.equal(st.stuck, false, 'long after it was dropped: it may be dropped again later');
  st = run(st, 6000, 6000 + SPARE_SETTLE_MS + 100, { round: true, need: 1, seen: 1, missing: 0 });
  assert.equal(st.spare, false);
});

test('a player lost soon after dropping it keeps it on for the rest of the round', () => {
  let st = run(null, 0, 3000, { round: true, need: 2, seen: 2, missing: 0 });
  assert.equal(st.spare, false);
  st = spareStep(st, { now: st.offAt + 300, round: true, need: 2, seen: 1, missing: 1 });
  assert.equal(st.spare, true); assert.equal(st.stuck, true);
  st = run(st, 4000, 20000, { round: true, need: 2, seen: 2, missing: 0 });
  assert.equal(st.spare, true, 'stays on');
  st = spareStep(st, { now: 20100, round: false });
  assert.equal(st.spare, true); assert.equal(st.stuck, false, 'a new round starts fresh');
});

test('pose asks the tracker for fewer people only while the spare look is dropped, and the usual number again after the round', () => {
  const asked = [];
  const saved = { lm: pose.lm, wanted: pose.wanted, n: pose._numPoses, admit: pose.admit, clock: pose.clock, two: pose._two };
  pose.lm = { setOptions: (o) => asked.push(o.numPoses) }; pose._two = null;
  let t = 0; pose.clock = () => t;
  try {
    pose.look(2);
    assert.equal(pose._numPoses, 3);
    pose.admit = new Set([0, 1]);
    pose.players[0].present = true; pose.players[0].lostFor = 0;
    pose.players[1].present = true; pose.players[1].lostFor = 0;
    pose.seenCount = 2;
    for (; t < 2000; t += 33) pose._spareCheck();
    assert.equal(pose._numPoses, 2, 'dropped');
    pose.players[1].lostFor = 0.3;
    pose._spareCheck();
    assert.equal(pose._numPoses, 3, 'back when a player is missing');
    pose.admit = null; pose.look();
    assert.equal(pose._numPoses, 4);
    assert.deepEqual(asked, [3, 2, 3, 4]);
  } finally {
    Object.assign(pose, { lm: saved.lm, wanted: saved.wanted, _numPoses: saved.n, admit: saved.admit, clock: saved.clock, _two: saved.two, _spare: null });
    for (const p of pose.players.slice(0, 2)){ p.present = false; p.lostFor = 99; }
  }
});
