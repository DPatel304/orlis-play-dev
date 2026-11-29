/* The run-in-place detector (src/tracking/run-in-place.js) on the playtest rig's bodies, through the real tracker (pose._assign): the shared part of
   test/run-in-place.test.mjs and tools/run-check.mjs (which prints the numbers for docs/tiny-dash.md).

   A trial is one body (an adult or a child, a seed), standing still for LEAD seconds, then doing one move for MOVE seconds, then standing still for TAIL.
   It reports what the detector said on every look. Needs the browser stand-ins loaded first (the test harness does; the tool imports them). */
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../../src/tracking/pose.js';
import { JumpWatch, HOP } from '../../src/tracking/jump.js';
import { RunWatch } from '../../src/tracking/run-in-place.js';
import { makeWorld, Feeder, resetPose, doMove } from './rig.mjs';

export const DT = 1 / 30;
const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
/* "running" in the numbers below: run at or above this (0.1: the games start the runners at once) */
export const RUNNING = 0.1;

/* camera poses that cut the feet off (knees still in the picture, ankles not): a grown-up and a child standing too close */
export const FEET_CUT = { adult: { h: 1.2, tilt: 0, d: 2.4 }, child: { h: 1.0, tilt: 0, d: 1.8 } };

/* opts: kind 'adult' | 'child'; move (a rig move: run, jog, march, jump, tuckjump, squat, sway, lean, flap, bend, ... or null to stand);
   seed; secs (the move's length); lead, tail; jitter (picture widths; the rig's default is 0.0018); camera (rig.cameraProject's), blind (hide the
   ankles' confidence, like a frame that cuts the feet off); onlyAfter: score only the frames from this second of the move on (default 0).
   Returns { t0 (when the move begins), t1 (when it ends), frames: [{ t, run, steps, stopped, ok, feet, hop }] }. */
export function trial({ kind = 'adult', move = 'run', seed = 1, secs = 8, lead = 2, tail = 2, jitter, camera = null, blind = false, amp = null } = {}){
  resetPose(pose);
  const world = makeWorld(kind === 'child' ? '1c' : '1a', seed, { ...(jitter != null ? { jitter } : {}), noLapse: true, react: 0, camera });
  const person = world.persons[0]; person.closeNext = 1e9;
  if (amp) Object.assign(person.amp, amp);
  const feeder = new Feeder(pose, lib, { assist: true, cap: 4 });
  for (let i = 0; i < 45; i++){ world.step(DT, null, null); feeder.step(world, DT); }
  world.t = 0;
  const rw = new RunWatch(), jw = new JumpWatch(HOP);
  let doing = null;
  const mover = { act(c, q, now, dt){ if (doing) doMove(q, doing, now, dt); else { q.releaseHands(now); q.state = 'idle'; } } };
  const total = lead + secs + tail, frames = [];
  for (let i = 0; i < Math.round(total / DT); i++){
    const t = i * DT;
    doing = t >= lead && t < lead + secs ? move : null;
    world.step(DT, mover, {}); feeder.step(world, DT);
    if (blind) for (const q of pose.players) if (q.lm){ q.lm[27].v = 0; q.lm[28].v = 0; }
    const hop = jw.step(DT, pose.players, 4).includes(0);
    const o = rw.step(DT, pose.players, 4)[0] || {};
    frames.push({ t, d: rw.st[0] ? rw.st[0].dhp : 0, run: o.run || 0, steps: o.steps || 0, stopped: o.stopped !== false, ok: !!o.ok, feet: !!o.feet, hop });
  }
  return { t0: lead, t1: lead + secs, frames };
}

/* how long after the move began the detector first said running (run >= RUNNING), or null if it never did */
export function detectDelay(r){
  for (const f of r.frames) if (f.t >= r.t0 && f.run >= RUNNING) return f.t - r.t0;
  return null;
}
/* how long after the move ended `stopped` first came true (and stayed true for the rest of the trial), or null */
export function stopDelay(r){
  const after = r.frames.filter(f => f.t >= r.t1);
  let k = after.length;
  while (k > 0 && after[k - 1].stopped) k--;
  return k >= after.length ? null : (k === 0 ? 0 : after[k].t - r.t1);
}
/* the share of the move's looks (after the first `skip` seconds) the detector said running, and the share it said running in the standing
   time before and after (with the 1.5 s after the move left out, where it is winding down) */
export function runShare(r, skip = 0){
  const a = r.frames.filter(f => f.t >= r.t0 + skip && f.t < r.t1);
  return a.length ? a.filter(f => f.run >= RUNNING).length / a.length : 0;
}
export function restShare(r){
  const a = r.frames.filter(f => f.t < r.t0 || f.t >= r.t1 + 1.5);
  return a.length ? a.filter(f => f.run >= RUNNING).length / a.length : 0;
}
export const hops = (r) => r.frames.filter(f => f.hop && f.t >= r.t0 && f.t < r.t1).length;
export const meanRun = (r, skip = 1) => { const a = r.frames.filter(f => f.t >= r.t0 + skip && f.t < r.t1); return a.length ? a.reduce((s, f) => s + f.run, 0) / a.length : 0; };
export const meanSteps = (r, skip = 1) => { const a = r.frames.filter(f => f.t >= r.t0 + skip && f.t < r.t1 && !f.stopped); return a.length ? a.reduce((s, f) => s + f.steps, 0) / a.length : 0; };
