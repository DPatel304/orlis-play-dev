import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, L } from '../src/tracking/pose.js';
import { forceSwitches } from '../src/tracking/switches.js';
import { mulberry32 } from '../tools/playtest/rig.mjs';
import { figure } from './harness/synth-frames.mjs';
import { sureness } from '../src/tracking/unseen.js';

/* Up close to a laptop camera: head and shoulders in the picture, hips and knees below its bottom edge and only guessed (low
   visibility), and every look the model's guess jumps about. The unseen points should hold nearly still; the seen ones filter as before. */
function closeUp({ steady = false, seed = 3, secs = 4, hipsSeen = false, wristV = 0.95 } = {}){
  forceSwitches({ steady });
  const rng = mulberry32(seed), p = pose.players[0];
  Object.assign(p, { present: true, lostFor: 0, lm: null, filt: null, seg: null, steady: null, at: null, calm: null, clm: null,
    hands: { left: { x: .5, y: .5, vx: 0, vy: 0, speed: 0 }, right: { x: .5, y: .5, vx: 0, vy: 0, speed: 0 } } });
  let now = 0; pose.clock = () => now;
  const hip = [], wrist = [];
  for (let t = 0; t < secs; t += 1 / 30){
    now = t * 1000;
    const lm = figure(0.5, 0.75, 0.45);          /* a big torso: hips near or past the bottom */
    for (const k of [L.L_HIP, L.R_HIP, L.L_KNEE, L.R_KNEE, L.L_ANKLE, L.R_ANKLE]){
      lm[k] = { x: lm[k].x + (rng() - 0.5) * 0.12, y: (hipsSeen ? 0.9 : 1.15) + (rng() - 0.5) * 0.12, z: 0, v: hipsSeen ? 0.95 : 0.1 };
    }
    lm[L.R_WRIST] = { ...lm[L.R_WRIST], x: lm[L.R_WRIST].x + (rng() - 0.5) * 0.004, v: wristV };
    pose._apply(p, lm, 1 / 30);
    if (t > 1){ hip.push(p.lm[L.L_HIP].y); wrist.push(p.lm[L.R_WRIST].x); }
  }
  const spread = (a) => Math.max(...a) - Math.min(...a);
  return { hip: spread(hip), wrist: spread(wrist), p };
}

test('sureness: seen and inside is 1, a guess or a point past the edge is 0', () => {
  assert.equal(sureness({ x: 0.5, y: 0.5, v: 0.9 }), 1);
  assert.equal(sureness({ x: 0.5, y: 0.5, v: 0.1 }), 0);
  assert.equal(sureness({ x: 0.5, y: 1.2, v: 0.9 }), 0, 'well below the picture');
  assert.ok(sureness({ x: 0.5, y: 1.02, v: 0.9 }) > 0.5, 'just past the edge: still mostly believed');
  assert.equal(sureness({ x: 0.5, y: 0.5 }), 1, 'no visibility given: believed');
});

for (const steady of [false, true]){
  test(`up close, hidden hips hold nearly still instead of jumping (${steady ? 'Steadier hands' : 'usual filter'})`, () => {
    const close = closeUp({ steady }), far = closeUp({ steady, hipsSeen: true });
    /* raw guesses jump over 0.12 of the picture; seen hips jumping the same way get the usual (light) filtering */
    assert.ok(close.hip < 0.02, `hidden hip moved ${close.hip.toFixed(3)}`);
    assert.ok(close.hip < far.hip / 3, `hidden ${close.hip.toFixed(3)} vs seen ${far.hip.toFixed(3)}`);
  });
}

test('a clearly seen wrist is filtered exactly as before', () => {
  const a = closeUp({ seed: 5 }), b = closeUp({ seed: 5, hipsSeen: true });
  assert.equal(a.wrist, b.wrist, 'what the hips do changes nothing for the wrist');
});

test('a point that comes back into view catches up quickly', () => {
  forceSwitches({ steady: false });
  const p = pose.players[0];
  Object.assign(p, { present: true, lostFor: 0, lm: null, filt: null, seg: null, steady: null, calm: null, clm: null });
  let now = 0; pose.clock = () => now;
  const lm = (y, v) => { const m = figure(0.5, 0.6, 0.3); m[L.L_HIP] = { ...m[L.L_HIP], y, v }; return m; };
  for (let i = 0; i < 60; i++){ now += 33; pose._apply(p, lm(1.2, 0.1), 1 / 30); }
  for (let i = 0; i < 12; i++){ now += 33; pose._apply(p, lm(0.8, 0.95), 1 / 30); }
  assert.ok(Math.abs(p.lm[L.L_HIP].y - 0.8) < 0.02, `stepped back; hip at ${p.lm[L.L_HIP].y.toFixed(3)} after 0.4 s`);
});
