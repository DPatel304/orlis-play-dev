import test from 'node:test';
import assert from 'node:assert/strict';
import { RunWatch, STEP } from '../src/tracking/run-in-place.js';
import { L } from '../src/tracking/pose-shared.js';
import { trial, detectDelay, stopDelay, runShare, restShare, meanRun, meanSteps, FEET_CUT, RUNNING } from '../tools/playtest/run-check.mjs';

/* The run-in-place detector (Tiny Dash): body points in, { run, steps, stopped } out. Two kinds of test: bodies made by hand (what the numbers mean), and
   the playtest rig's bodies (an adult and a child) through the real tracker, with noise (tools/playtest/run-check.mjs; tools/run-check.mjs prints the
   numbers for docs/tiny-dash.md). The detector reads points only: no camera picture anywhere. */
const DT = 1 / 30;

/* ---------- bodies made by hand ---------- */
/* A player whose hips are at y 0.5, knees 0.7, ankles 0.9, body size 0.4 (so a leg hangs 0.5 and 1.0 body sizes below the hip). */
function player({ feet = true, knees = true } = {}){
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.95 }));
  const set = (i, x, y, v = 0.95) => { lm[i] = { x, y, v }; };
  set(L.L_HIP, 0.45, 0.5); set(L.R_HIP, 0.55, 0.5);
  const p = { present: true, scale: 0.4, centre: { x: 0.5, y: 0.4 }, lm };
  /* lifts: how far each leg is raised (body sizes) */
  p.legs = (ll, rl, dy = 0) => {
    set(L.L_HIP, 0.45, 0.5 + dy); set(L.R_HIP, 0.55, 0.5 + dy);
    set(L.L_KNEE, 0.44, 0.7 + dy - ll * 0.4 * 0.5, knees ? 0.95 : 0.1); set(L.R_KNEE, 0.56, 0.7 + dy - rl * 0.4 * 0.5, knees ? 0.95 : 0.1);
    set(L.L_ANKLE, 0.44, 0.9 + dy - ll * 0.4, feet ? 0.95 : 0.1); set(L.R_ANKLE, 0.56, 0.9 + dy - rl * 0.4, feet ? 0.95 : 0.1);
  };
  p.legs(0, 0);
  return p;
}
/* Run on the spot for secs at hz steps a second, each leg lifting by `lift` body sizes; returns the watch's output at the end, and when it first said running. */
function runFor(w, p, secs, hz, lift){
  let first = null;
  for (let i = 0; i < secs / DT; i++){
    const t = i * DT, s = Math.sin(Math.PI * hz * t);
    p.legs(lift * Math.max(0, s), lift * Math.max(0, -s));
    const o = w.step(DT, [p], 1)[0];
    if (first == null && o.run >= RUNNING) first = t;
  }
  return first;
}
const still = (w, p, secs) => { let o; for (let i = 0; i < secs / DT; i++) o = w.step(DT, [p], 1)[0]; return o; };

test('running on the spot: run, steps a second and not stopped, within 0.4 s', () => {
  const w = new RunWatch(), p = player();
  still(w, p, 1);
  const first = runFor(w, p, 3, 3.2, 0.3);
  assert.ok(first != null && first <= 0.4, 'seen at ' + first);
  const o = w.out[0];
  assert.ok(o.run > 0.6, 'run ' + o.run);
  assert.ok(Math.abs(o.steps - 3.2) < 0.3, 'steps ' + o.steps);
  assert.equal(o.stopped, false);
  assert.equal(o.ok, true);
});

test('stopping: stopped within 0.5 s, run back to 0', () => {
  const w = new RunWatch(), p = player();
  runFor(w, p, 3, 3.2, 0.3);
  p.legs(0, 0);
  let at = null;
  for (let i = 0; i < 1.5 / DT; i++){ const o = w.step(DT, [p], 1)[0]; if (at == null && o.stopped) at = i * DT; }
  assert.ok(at != null && at <= 0.5, 'stopped at ' + at);
  assert.equal(w.out[0].run, 0);
  assert.equal(w.out[0].steps, 0);
});

test('a faster, higher run scores more than a jog', () => {
  const a = new RunWatch(), b = new RunWatch(), pa = player(), pb = player();
  runFor(a, pa, 3, 3.4, 0.3); runFor(b, pb, 3, 2.4, 0.12);
  assert.ok(a.out[0].run > b.out[0].run + 0.25, a.out[0].run + ' vs ' + b.out[0].run);
  assert.ok(b.out[0].run > 0.05, 'a jog is still running: ' + b.out[0].run);
});

test('both feet together is no run: jumping (legs up together, the whole body up)', () => {
  const w = new RunWatch(), p = player();
  still(w, p, 1);
  let max = 0;
  for (let k = 0; k < 6; k++){
    for (let i = 0; i < 12; i++){ const u = i / 12, h = Math.sin(Math.PI * u); p.legs(0.5 * h, 0.5 * h, -0.25 * h * 0.4); max = Math.max(max, w.step(DT, [p], 1)[0].run); }
    max = Math.max(max, still(w, p, 0.5).run);
  }
  assert.ok(max < RUNNING, 'run ' + max);
});

test('a jump whose legs leave and land a moment apart is no run', () => {
  const w = new RunWatch(), p = player();
  still(w, p, 1);
  let max = 0;
  for (let k = 0; k < 8; k++){
    for (let i = 0; i < 15; i++){
      /* (the left leg leaves and lands 50 ms before the right) */
      const u = i / 15, a = Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.1))), b = Math.max(0, Math.sin(Math.PI * Math.max(0, u * 1.1 - 0.1)));
      p.legs(0.3 * a, 0.3 * b, -0.1 * Math.sin(Math.PI * u));
      max = Math.max(max, w.step(DT, [p], 1)[0].run);
    }
    max = Math.max(max, still(w, p, 0.6).run);
  }
  assert.ok(max < RUNNING, 'run ' + max);
});

test('squatting and ducking is no run: knees and hips go down together', () => {
  const w = new RunWatch(), p = player();
  still(w, p, 1);
  let max = 0;
  for (let k = 0; k < 6; k++){
    for (let i = 0; i < 45; i++){ const h = Math.sin(Math.PI * i / 45); p.legs(-0.3 * h, -0.3 * h, 0.12 * h); max = Math.max(max, w.step(DT, [p], 1)[0].run); }
  }
  assert.ok(max < RUNNING, 'run ' + max);
});

test('swaying from foot to foot is no run: a slow weight shift lifting a heel a little', () => {
  const w = new RunWatch(), p = player();
  still(w, p, 1);
  let max = 0;
  for (let i = 0; i < 12 / DT; i++){ const s = Math.sin(2 * Math.PI * 0.6 * i * DT); p.legs(0.1 * Math.max(0, s), 0.1 * Math.max(0, -s)); max = Math.max(max, w.step(DT, [p], 1)[0].run); }
  assert.ok(max < RUNNING, 'run ' + max);
  /* the same swing at running pace, and lifted, is a run */
  runFor(w, p, 2, 3, 0.3);
  assert.ok(w.out[0].run > 0.4);
});

test('one foot a little forward all the time changes nothing (the level it sits at is taken away)', () => {
  const w = new RunWatch(), p = player();
  p.legs(0.05, 0);
  still(w, p, 2);
  const first = runFor(w, p, 3, 3.2, 0.3);
  assert.ok(first != null && first <= 0.5, 'seen at ' + first);
  assert.ok(w.out[0].run > 0.5);
});

test('a body whose torso is changing size is not running in place (walking at the camera, bending)', () => {
  const w = new RunWatch(), p = player();
  still(w, p, 1);
  for (let i = 0; i < 30; i++){ p.scale = 0.4 * (1 + i * 0.012); const t = i * DT, s = Math.sin(Math.PI * 3.2 * t); p.legs(0.3 * Math.max(0, s), 0.3 * Math.max(0, -s)); w.step(DT, [p], 1); }
  assert.equal(w.out[0].run, 0);
  assert.equal(w.out[0].stopped, true);
});

test('feet cut off by the frame: knees and hips are enough', () => {
  const w = new RunWatch(), p = player({ feet: false });
  still(w, p, 1);
  const first = runFor(w, p, 3, 3.2, 0.3);
  assert.ok(first != null && first <= 0.4, 'seen at ' + first);
  assert.equal(w.out[0].feet, false);
  assert.equal(w.out[0].ok, true);
  assert.ok(w.out[0].run > 0.5);
});

test('knees cannot be seen either: nothing to go on (ok false, run 0, stopped)', () => {
  const w = new RunWatch(), p = player({ feet: false, knees: false });
  runFor(w, p, 2, 3.2, 0.3);
  const o = w.out[0];
  assert.equal(o.ok, false); assert.equal(o.run, 0); assert.equal(o.stopped, true);
});

test('a player who leaves is forgotten; one who is not there gives nothing', () => {
  const w = new RunWatch(), p = player();
  runFor(w, p, 2, 3.2, 0.3);
  p.present = false;
  const o = w.step(DT, [p, null], 2);
  assert.equal(o[0].run, 0); assert.equal(o[0].stopped, true); assert.equal(o[1].run, 0);
  p.present = true;
  assert.ok(w.step(DT, [p], 1)[0].run < RUNNING);
});

test('four players are watched at once and do not mix', () => {
  const w = new RunWatch(), ps = [player(), player(), player(), player()];
  let first = null;
  for (let i = 0; i < 3 / DT; i++){
    const t = i * DT, s = Math.sin(Math.PI * 3.2 * t);
    ps[1].legs(0.3 * Math.max(0, s), 0.3 * Math.max(0, -s)); ps[3].legs(0.3 * Math.max(0, -s), 0.3 * Math.max(0, s));
    w.step(DT, ps, 4);
  }
  assert.ok(w.out[1].run > 0.5 && w.out[3].run > 0.5);
  assert.equal(w.out[0].run, 0); assert.equal(w.out[2].run, 0);
});

/* ---------- the rig's bodies, through the real tracker ---------- */
const KINDS = ['adult', 'child'];
/* the commanded cadences in rig.mjs doMove (steps a second): the detector must find them */
const TRUE_RATE = { adult: { run: 3.2, jog: 2.4 }, child: { run: 3.6, jog: 2.7 } };

for (const kind of KINDS) for (const move of ['run', 'jog']){
  test(`rig ${kind} ${move}: seen within ${move === 'run' ? '0.4' : '0.7'} s, right cadence, stops within 0.5 s`, () => {
    for (const seed of [1, 2]){
      const r = trial({ kind, move, seed, secs: 8 });
      const d = detectDelay(r), s = stopDelay(r);
      assert.ok(d != null && d <= (move === 'run' ? 0.4 : 0.7), `seen at ${d}`);
      assert.ok(s != null && s <= 0.5, `stopped at ${s}`);
      assert.ok(runShare(r, 0.6) > 0.95, 'share ' + runShare(r, 0.6));
      assert.ok(restShare(r) === 0, 'running while standing: ' + restShare(r));
      assert.ok(Math.abs(meanSteps(r) - TRUE_RATE[kind][move]) < 0.35, `steps ${meanSteps(r)} against ${TRUE_RATE[kind][move]}`);
    }
  });
}

test('rig: a hard run scores more than a jog, for the adult and for the child', () => {
  for (const kind of KINDS){
    const a = meanRun(trial({ kind, move: 'run', secs: 6 })), b = meanRun(trial({ kind, move: 'jog', secs: 6 }));
    assert.ok(a > b + 0.2 && a > 0.55 && b > 0.1, `${kind}: run ${a}, jog ${b}`);
  }
});

/* under 5% of the looks may say running during these moves (the share of looks with run >= RUNNING), for the adult and the child, 3 seeds */
for (const kind of KINDS) for (const move of ['jump', 'squat', 'sway', 'tuckjump', 'lean', 'bend', 'flap', 'tiptoe', 'reach']){
  test(`rig ${kind} ${move}: under 5% of looks say running`, () => {
    let n = 0, bad = 0;
    for (const seed of [1, 2, 3]){
      const r = trial({ kind, move, seed, secs: 30 });
      const a = r.frames.filter(f => f.t >= r.t0 && f.t < r.t1);
      n += a.length; bad += a.filter(f => f.run >= RUNNING).length;
    }
    assert.ok(bad / n < 0.05, `${(100 * bad / n).toFixed(1)}% of ${n}`);
  });
}

test('rig: standing still is never running, even with much more camera noise than the rig\'s usual', () => {
  for (const kind of KINDS) for (const jitter of [0.0018, 0.006, 0.012]){
    const r = trial({ kind, move: null, secs: 20, jitter });
    assert.equal(runShare({ ...r, t0: 0, t1: 24 }), 0, `${kind} at ${jitter}`);
  }
});

test('rig noise check: running is still seen, and jumps, squats and sways still are not, with 3 times and 6 times the usual noise', () => {
  for (const kind of KINDS) for (const jitter of [0.006, 0.012]){
    const r = trial({ kind, move: 'run', secs: 8, jitter });
    assert.ok(detectDelay(r) <= 0.5 && runShare(r, 0.6) > 0.95, `${kind} run at ${jitter}: ${detectDelay(r)} ${runShare(r, 0.6)}`);
    for (const move of ['jump', 'squat', 'sway']){
      const q = trial({ kind, move, secs: 30, jitter });
      assert.ok(runShare(q) < 0.05, `${kind} ${move} at ${jitter}: ${runShare(q)}`);
    }
  }
});

test('rig, feet cut off by the frame (knees and hips only): a run is seen within 0.4 s and the other moves are not mistaken for it', () => {
  for (const kind of KINDS){
    const camera = FEET_CUT[kind];
    const r = trial({ kind, move: 'run', secs: 8, camera });
    assert.ok(r.frames.some(f => f.ok && !f.feet), 'the feet were meant to be cut off');
    assert.ok(detectDelay(r) <= 0.4 && runShare(r, 0.6) > 0.95 && stopDelay(r) <= 0.5, `${kind}: ${detectDelay(r)} ${runShare(r, 0.6)} ${stopDelay(r)}`);
    for (const move of ['jump', 'squat', 'sway']) assert.ok(runShare(trial({ kind, move, secs: 30, camera })) < 0.05, `${kind} ${move}`);
  }
});

test('rig, ankles not trusted at all (blind): a run is seen on the knees', () => {
  for (const kind of KINDS){
    const r = trial({ kind, move: 'run', secs: 8, blind: true });
    assert.ok(r.frames.every(f => !f.feet || f.t < 1), 'no feet');
    assert.ok(detectDelay(r) <= 0.4 && runShare(r, 0.6) > 0.95, `${kind}`);
  }
});

test('the detector never reads a picture: it takes points only', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/tracking/run-in-place.js', import.meta.url), 'utf8');
  assert.ok(!/getImageData|drawImage|createImageBitmap|videoWidth|\.video\b|canvas/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.ok(STEP > 0);
});
