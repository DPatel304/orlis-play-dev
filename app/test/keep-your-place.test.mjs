/* A player in a round keeps their place close to a laptop's camera (the owner, 2026-12-29: "Cubo appeared briefly and then disappeared"): knees guessed below the picture are not sitting, and whoever
   the camera lost for a moment is back as soon as it sees them near where they were, their legs in sight or not. A stranger, or someone sitting, still takes nobody's place. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, seated, WATCH_AFTER } from '../src/tracking/pose.js';

const DT = 1 / 30;
/* one person near the camera at x: head and arms in the picture, hips near its bottom, knees where the tracker guesses them */
function near(x = 0.5, { knee = 1.35, sure = 0.2 } = {}){
  const at = { 0: [0, 0.2], 2: [0.02, 0.18], 5: [-0.02, 0.18], 7: [0.04, 0.2], 8: [-0.04, 0.2], 11: [0.1, 0.42], 12: [-0.1, 0.42], 13: [0.14, 0.65], 14: [-0.14, 0.65], 15: [0.15, 0.85], 16: [-0.15, 0.85],
    23: [0.06, 0.92], 24: [-0.06, 0.92], 25: [0.06, knee], 26: [-0.06, knee], 27: [0.06, knee + 0.4], 28: [-0.06, knee + 0.4] };
  return Array.from({ length: 33 }, (_, i) => { const [dx, y] = at[i] || at[0]; return { x: x + dx, y, z: 0, v: i >= 25 ? sure : 0.95 }; });
}
const HIDDEN = { knee: 0.96, sure: 0.3 };      /* a desk in front of the legs */
let clock = 0;
const run = (secs, ...people) => { for (let k = 0; k < Math.round(secs / DT); k++){ clock += DT; pose._assign(people, DT); } return pose.players.map(p => p.present); };
function round(t, ...people){
  const was = { clock: pose.clock, cap: pose.cap }; t.after(() => { Object.assign(pose, was, { admit: null }); pose.players.forEach(p => { p.present = false; p.lm = null; p.goneAt = null; p.head = null; p.at = null; }); });
  pose.clock = () => clock * 1000; pose.cap = 4; pose.admit = null; pose._cands = []; pose._hold = [];
  pose.players.forEach(p => Object.assign(p, { present: false, lm: null, at: null, head: null, lostFor: 99, watching: 0, goneAt: null, shape: null, app: null }));
  const here = run(1, ...people); pose.admit = new Set(people.map((_, i) => i)); return here;
}

test('knees guessed below the picture are not sitting, however sure the guess', (t) => {
  const lm = near(0.5, { knee: 1.02, sure: 0.8 }); assert.equal(seated(lm), false); assert.equal(seated(near(0.5, { knee: 0.97, sure: 0.8 })), true);
  round(t, near()); assert.equal(run(WATCH_AFTER + 2, lm)[0], true);
});

test('lost for a moment in a round: back at the first sight of them, with their legs behind a desk too', (t) => {
  assert.equal(round(t, near())[0], true); assert.equal(run(1)[0], false);
  assert.equal(run(DT, near(0.55, HIDDEN))[0], true);
});

test('two lost together come back each to their own place', (t) => {
  round(t, near(0.3), near(0.6)); run(1); assert.deepEqual(run(DT, near(0.62)).slice(0, 2), [false, true]);
  assert.deepEqual(run(DT, near(0.62), near(0.28)).slice(0, 2), [true, true]); assert.ok(pose.players[0].at.x < 0.4 && pose.players[1].at.x > 0.5);
});

test('someone sitting, much smaller, far from the place, or long after takes nobody\'s place that way', (t) => {
  const small = near().map(p => ({ ...p, y: 0.2 + (p.y - 0.2) * 0.4 })), others = [near(0.5, { knee: 0.97, sure: 0.8 }), small, near(0.85, HIDDEN)];
  for (const other of others){ round(t, near()); run(1); assert.equal(run(0.3, other)[0], false); }
  round(t, near()); run(12); assert.equal(run(0.3, near(0.5, HIDDEN))[0], false);
});
