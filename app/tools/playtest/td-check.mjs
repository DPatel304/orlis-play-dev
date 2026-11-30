/* Tiny Dash's detectors (lean, arms up, duck, step) on the playtest rig's bodies, through the real tracker (pose._assign), next to RunWatch and the two jump
   thresholds: the shared part of test/lean.test.mjs, test/arms-up.test.mjs, test/duck-step.test.mjs and tools/playtest.mjs's Tiny Dash numbers.

   A trial is one body (an adult or a child, a seed) standing still for LEAD seconds, doing one rig move for MOVE seconds, then standing for TAIL. It reports what each
   detector said on every look. `move` is any rig move (doMove in rig.mjs): run, jog, runsway (running with the shoulders rocking), jump, tuckjump, squat, lean, sway,
   armsup, flap, reach, march, bend, tiptoe. Needs the browser stand-ins loaded first (the test harness does; the tools import them). */
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../../src/tracking/pose.js';
import { JumpWatch, HOP } from '../../src/tracking/jump.js';
import { RunWatch } from '../../src/tracking/run-in-place.js';
import { LeanWatch } from '../../src/tracking/lean.js';
import { ArmsUpWatch } from '../../src/tracking/arms-up.js';
import { DuckWatch } from '../../src/tracking/duck.js';
import { StepWatch } from '../../src/tracking/side-step.js';
import { makeWorld, Feeder, resetPose, doMove } from './rig.mjs';

export const DT = 1 / 30;
const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
/* what Tiny Dash uses while running: the stricter jump (tiny-dash-route.js RUN_JUMP) */
import { RUN_JUMP } from '../../src/games/tiny-dash-route.js';
export const STRICT = RUN_JUMP;

export function trial({ kind = 'adult', move = 'run', seed = 1, secs = 8, lead = 2, tail = 2, jitter, amp = null } = {}){
  resetPose(pose);
  const world = makeWorld(kind === 'child' ? '1c' : '1a', seed, { ...(jitter != null ? { jitter } : {}), noLapse: true, react: 0 });
  const person = world.persons[0]; person.closeNext = 1e9;
  if (amp) Object.assign(person.amp, amp);
  const feeder = new Feeder(pose, lib, { assist: true, cap: 4 });
  for (let i = 0; i < 45; i++){ world.step(DT, null, null); feeder.step(world, DT); }
  world.t = 0;
  const rw = new RunWatch(), lw = new LeanWatch(), aw = new ArmsUpWatch(), dw = new DuckWatch(), sw = new StepWatch(), jh = new JumpWatch(HOP), js = new JumpWatch(STRICT);
  let doing = null;
  const mover = { act(c, q, now, dt){ if (doing) doMove(q, doing, now, dt); else { q.releaseHands(now); q.state = 'idle'; } } };
  const frames = [], total = lead + secs + tail;
  for (let i = 0; i < Math.round(total / DT); i++){
    const t = i * DT;
    doing = t >= lead && t < lead + secs ? move : null;
    world.step(DT, mover, {}); feeder.step(world, DT);
    const run = rw.step(DT, pose.players, 4)[0] || {}, ln = lw.step(DT, pose.players, 4)[0] || {}, au = aw.step(DT, pose.players, 4)[0] || {}, dk = dw.step(DT, pose.players, 4)[0] || {}, st = sw.step(DT, pose.players, 4)[0] || {};
    const hop = jh.step(DT, pose.players, 4).includes(0), strict = js.step(DT, pose.players, 4).includes(0);
    /* the game's own rule: the strict jump while running, the light one when standing */
    const jump = (run.run || 0) > 0.3 ? strict : hop;
    frames.push({ t, run: run.run || 0, lean: ln.lean || 0, dir: ln.dir || 0, raw: ln.raw || 0, armsUp: !!au.held, fired: !!au.fired, down: !!dk.down, depth: dk.depth || 0, step: st.dir || 0, stepped: !!st.stepped, hop, strict, jump });
  }
  return { t0: lead, t1: lead + secs, frames, hops: person.stats.hops };
}
const inMove = (r) => r.frames.filter(f => f.t >= r.t0 && f.t < r.t1);
const settled = (r, skip = 1) => r.frames.filter(f => f.t >= r.t0 + skip && f.t < r.t1);
/* the share of the move's looks (after the first `skip` seconds) in which pred holds */
export const share = (r, pred, skip = 0) => { const a = settled(r, skip); return a.length ? a.filter(pred).length / a.length : 0; };
/* how many times a boolean event (fired / jump / hop) happened in the move */
export const count = (r, key) => inMove(r).filter(f => f[key]).length;
/* how long after the move began pred first held, or null */
export const delay = (r, pred) => { for (const f of r.frames) if (f.t >= r.t0 && pred(f)) return f.t - r.t0; return null; };
/* the largest |lean| in the move after skip */
export const maxLean = (r, skip = 0) => Math.max(0, ...settled(r, skip).map(f => Math.abs(f.lean)));
