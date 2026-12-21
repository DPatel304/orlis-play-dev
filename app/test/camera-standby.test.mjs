import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/tracking/pose.js';
import { CAM, STANDBY } from '../src/tracking/budget.js';

/* Home keeps the camera on in standby (the owner, 2026-12-21): opened small and slow, the same camera back to full size for a game (no second
   getUserMedia), and off for good with sleep(). */
test('Home standby: small and slow; a game reuses the same camera at full size; sleep turns it off', async () => {
  const opened = [], applied = [];
  const tr = { readyState: 'live', getSettings: () => ({ deviceId: 'cam1' }), applyConstraints: async (c) => { applied.push(c); }, stop(){ this.readyState = 'ended'; } };
  const saved = globalThis.navigator;
  Object.defineProperty(globalThis, 'navigator', { value: { mediaDevices: { getUserMedia: async (c) => { opened.push(c.video); return { getTracks: () => [tr], getVideoTracks: () => [tr] }; } } }, configurable: true });
  const lm = pose.lm; pose.lm = {}; pose.reason = ''; pose.video = { play: async () => {}, srcObject: null };
  try {
    await pose.standby();
    assert.equal(opened.length, 1);
    assert.deepEqual(opened[0].width, { ideal: STANDBY.width }); assert.deepEqual(opened[0].frameRate, { ideal: STANDBY.frameRate });
    assert.equal(pose.on, false);                                     /* (no tracker on Home) */
    assert.equal(await pose.wake(), true);
    assert.equal(opened.length, 1);                                    /* the same camera, no new getUserMedia */
    assert.deepEqual(applied.at(-1).width, { ideal: CAM.width });
    await pose.standby();
    assert.equal(pose.on, false); assert.deepEqual(applied.at(-1).frameRate, { ideal: STANDBY.frameRate });
    pose.sleep();
    assert.equal(tr.readyState, 'ended'); assert.equal(pose.video.srcObject, null);
  } finally { pose.lm = lm; Object.defineProperty(globalThis, 'navigator', { value: saved, configurable: true }); }
});
