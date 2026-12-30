import test from 'node:test';
import assert from 'node:assert/strict';
import { pose, L } from '../src/tracking/pose.js';
import { forceSwitches, SWITCH_KEYS, switchOn, twoCamIds, setTwoCamIds, swapTwoCams, pickTwoCams } from '../src/tracking/switches.js';
import { TwoCam } from '../src/tracking/crossview.js';
import { Recorder, unpack } from '../src/tracking/recorder.js';
import { twoCameraTips, TwoPlacement, TWO_TIPS, TWO_HOLD } from '../src/tracking/placement.js';
import { buildSpeedReport } from '../src/ui/profiles/speedcheck.js';
import { replay } from '../tools/replay.mjs';
import * as rig from '../tools/playtest/rig.mjs';
import { person, seen, lcg, TRUE } from './harness/twocam-synth.mjs';

const mem = () => ({ v: null, getItem(){ return this.v; }, setItem(k, v){ this.v = v; }, removeItem(){ this.v = null; } });
const off = () => forceSwitches(Object.fromEntries(Object.keys(SWITCH_KEYS).map(k => [k, false])));
const STEP = 1000 / 30;
const A = 16 / 9;

/* ---------------- the switch and the remembered cameras ---------------- */
test('Two cameras is a Testing switch, off by default, and the cameras are told apart by id (identical webcams share a label)', () => {
  forceSwitches(null);
  assert.equal(SWITCH_KEYS.twocam, 'orlis_twocameras');
  assert.equal(switchOn('twocam'), false);
  forceSwitches({ twocamids: {} });
  assert.deepEqual(twoCamIds(), { a: '', b: '' });
  const two = [{ id: 'id-1', label: 'Logitech C922' }, { id: 'id-2', label: 'Logitech C922' }];
  assert.deepEqual(pickTwoCams(two, 'id-1'), { a: 'id-1', b: 'id-2' }, 'the second one found');
  assert.deepEqual(pickTwoCams([two[0]], 'id-1'), { a: 'id-1', b: '' }, 'one camera: no B');
  setTwoCamIds({ a: 'id-2', b: 'id-1' });
  assert.deepEqual(pickTwoCams(two, 'id-1'), { a: 'id-2', b: 'id-1' }, 'what was chosen is remembered');
  assert.deepEqual(swapTwoCams(), { a: 'id-1', b: 'id-2' });
  assert.deepEqual(twoCamIds(), { a: 'id-1', b: 'id-2' }, 'swapped and kept');
  assert.deepEqual(pickTwoCams([{ id: 'id-1' }, { id: 'id-3' }], ''), { a: 'id-1', b: 'id-3' }, 'a camera that went away is replaced by the other one there is');
  forceSwitches(null);
});

test('preferred() is the one-camera answer until the switch is on, then camera A\'s id', () => {
  forceSwitches({ twocam: false, twocamids: { a: 'cam-A', b: 'cam-B' } });
  localStorage.setItem('orlis_camera', 'cam-x');
  assert.equal(pose.preferred(), 'cam-x');
  forceSwitches({ twocam: true, twocamids: { a: 'cam-A', b: 'cam-B' } });
  assert.equal(pose.preferred(), 'cam-A');
  forceSwitches(null); localStorage.clear();
});

/* ---------------- placement ---------------- */
test('placement warns about camera B: out of sight, higher or lower, too close, or looking at backs; each after it has held a couple of seconds', () => {
  assert.deepEqual(twoCameraTips({ blind: false, heightM: 0.05, baselineM: 1.0, backs: 0 }), []);
  assert.deepEqual(twoCameraTips({ blind: true }), ['blind']);
  assert.deepEqual(twoCameraTips({ heightM: 0.4 }), ['lower']);
  assert.deepEqual(twoCameraTips({ heightM: -0.4 }), ['higher']);
  assert.deepEqual(twoCameraTips({ baselineM: 0.3 }), ['close']);
  assert.deepEqual(twoCameraTips({ backs: 0.8 }), ['backs']);
  assert.match(TWO_TIPS.close, /spread them apart/);
  const w = new TwoPlacement();
  for (let t = 0; t < TWO_HOLD - 0.3; t += 0.1) w.step(0.1, { baselineM: 0.3 });
  assert.deepEqual(w.read(), [], 'not at once');
  for (let t = 0; t < 1; t += 0.1) w.step(0.1, { baselineM: 0.3 });
  assert.deepEqual(w.read().map(x => x.id), ['close']);
  for (let t = 0; t < TWO_HOLD + 0.5; t += 0.1) w.step(0.1, { baselineM: 0.9 });
  assert.deepEqual(w.read(), [], 'and gone when it has been put right');
});

test('the tracker says B sees backs, a layout with B high, and cameras too close, from what it has seen', () => {
  const tc = new TwoCam({ cal: { ...TRUE, t: TRUE.t.slice(), fitted: true }, storage: mem() }), rng = lcg(2);
  const p = person({ X: 0, Z: 3 });
  const b = seen(p, 'B', TRUE, { rng });
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) b[i].v = 0.1;         /* no face to be seen from behind */
  tc.onLook('B', [b], 1000);
  assert.equal(tc.backsFraction(), 1);
  const front = seen(p, 'B', TRUE, { rng });
  tc.onLook('B', [front], 1100);
  assert.equal(tc.backsFraction(), 0);
  /* a baseline guess from bodies the pair sees: at the layout's 1 m the torso measures about right; with the cameras 0.3 m apart it measures too big */
  for (let k = 0; k < 40; k++){ const q = person({ X: 0, Z: 3 }); tc.frame('A', 2000 + k * STEP); tc.frame('B', 2000 + k * STEP); tc.onLook('B', [seen(q, 'B', TRUE, { rng })], 2000 + k * STEP); tc.onLook('A', [seen(q, 'A', TRUE, { rng })], 2000 + k * STEP); tc.combine(2000 + k * STEP, {}); }
  const est = tc.baselineEstimate();
  assert.ok(est > 0.8 && est < 1.25, 'about a metre: ' + est);
  const close = { ...TRUE, t: [0.3, 0.03, -0.01], rot: [-0.006, 0.0, 0.004] }, tc2 = new TwoCam({ cal: { ...close, fitted: true }, storage: mem() });
  for (let k = 0; k < 40; k++){ const q = person({ X: 0, Z: 3 }); tc2.frame('A', 2000 + k * STEP); tc2.frame('B', 2000 + k * STEP); tc2.onLook('B', [seen(q, 'B', close, { rng })], 2000 + k * STEP); tc2.onLook('A', [seen(q, 'A', close, { rng })], 2000 + k * STEP); tc2.combine(2000 + k * STEP, {}); }
  /* (the layout is told it is 1 m but the cameras are 0.3 m apart: the same body measures much bigger than a torso) */
  const tc3 = new TwoCam({ cal: { ...TRUE, t: TRUE.t.slice(), fitted: true }, storage: mem() });
  tc3.startCalibration(1999, 20);       /* (the walk-around step: one body in each picture is the same body, whatever the layout says) */
  for (let k = 0; k < 40; k++){ const q = person({ X: 0, Z: 3 }); tc3.frame('A', 2000 + k * STEP); tc3.frame('B', 2000 + k * STEP); tc3.onLook('B', [seen(q, 'B', close, { rng })], 2000 + k * STEP); tc3.onLook('A', [seen(q, 'A', close, { rng })], 2000 + k * STEP); tc3.combine(2000 + k * STEP, {}); }
  const est3 = tc3.baselineEstimate();
  assert.ok(est3 != null && est3 < 0.4, 'cameras 0.3 m apart: ' + est3);
});

/* ---------------- recording ---------------- */
function recordBoth(secs = 6, { withB = true, cal = { ...TRUE, t: TRUE.t.slice(), fitted: true } } = {}){
  const rec = new Recorder(), rng = lcg(9), tc = new TwoCam({ cal, storage: mem() });
  rec.begin({ game: 'two', lineup: 2, twocam: withB ? cal : null });
  const ps = (k) => [person({ X: -0.6 + Math.sin(k / 60) * 0.3, Z: 3.0, tag: 0 }), person({ X: 0.7, Z: 3.6, h: 1.3, tag: 1 })];
  let t = 1000;
  for (let k = 0; k < secs * 30; k++){
    t += STEP;
    const as = ps(k).map(p => seen(p, 'A', TRUE, { rng, sigma: 0.002 })), bs = ps(k).map(p => seen(p, 'B', TRUE, { rng, sigma: 0.002 }));
    if (k % 2 === 0 && withB) rec.addB(t - 8, bs);
    rec.add(t, STEP / 1000, as, null, { w: 640, h: 360 });
  }
  return rec;
}

test('a recording holds both cameras\' points, their times and the calibration, and nothing else', () => {
  const rec = recordBoth(4);
  const text = rec.parts().join(''), file = JSON.parse(text);
  assert.equal(file.frames.length, rec.count); assert.equal(file.framesB.length, rec.framesB.length); assert.ok(file.framesB.length > 50);
  assert.deepEqual(Object.keys(file.framesB[0]).sort(), ['p', 't']);
  assert.equal(file.rounds[0].twocam.fitted, true);
  assert.deepEqual(file.rounds[0].twocam.t.map(v => Math.round(v * 1000)), TRUE.t.map(v => Math.round(v * 1000)));
  assert.ok(!/data:|base64|pixels/i.test(text.slice(0, 3000)));
  /* round trip: the points come back to the rounding of the file; the times as they were */
  const p0 = unpack(file.framesB[0].p[0]), orig = rec.framesB[0];
  assert.equal(p0.length, 33); assert.equal(file.framesB[0].t, orig.t);
  const o0 = unpack(Array.from(orig.p[0]));
  p0.forEach((k, i) => { assert.ok(Math.abs(k.x - o0[i].x) < 1e-9 && Math.abs(k.y - o0[i].y) < 1e-9); });
  /* the file without B (one camera) is as it always was: no framesB, no twocam */
  const one = recordBoth(2, { withB: false }), f1 = JSON.parse(one.parts().join(''));
  assert.equal('framesB' in f1, false); assert.equal('twocam' in f1.rounds[0], false);
  /* B's looks are kept as long as A's */
  const small = new Recorder({ ms: 1000 });
  small.begin({ game: 'g', lineup: 1 });
  const body = file.frames[0].p[0];
  for (let i = 0; i < 2000; i++){ small.add(i * 33, 0.033, [unpack(body)]); small.addB(i * 33 + 5, [unpack(body)]); }
  assert.ok(small.framesB.length < 400 && small.framesB.length > 25, 'kept about the newest second: ' + small.framesB.length);
});

test('replaying a two-camera recording gives single and dual numbers; the dual one combines the views as the live tracker does', () => {
  const rec = recordBoth(10), file = JSON.parse(rec.parts().join(''));
  rig.resetPose(pose);
  const single = replay(file, []), dual = replay(file, ['twocam']);
  assert.equal(single.looks, dual.looks);
  assert.equal(single.twocam, null);
  assert.ok(dual.twocam && dual.twocam.matched > 100, 'the people were paired: ' + JSON.stringify(dual.twocam));
  assert.equal(dual.twocam.status, 'ok');
  assert.equal(dual.twoMissing, false);
  /* asked for two cameras with a one-camera recording: A alone, and it says so */
  const one = JSON.parse(recordBoth(3, { withB: false }).parts().join(''));
  const r = replay(one, ['twocam']);
  assert.equal(r.twoMissing, true); assert.equal(r.twocam, null);
  forceSwitches(null);
});

/* ---------------- the tracker (pose.js) with two cameras ---------------- */
const raw = (lm) => lm.map(k => ({ x: 1 - k.x, y: k.y, z: k.z, visibility: k.v }));      /* what a pose model answers (not mirrored) */
function resetPose(){
  rig.resetPose(pose);
  Object.assign(pose, { skip: 1, _two: null, twocam: null, _emptyFor: 0, _acc: 0, _lastT: undefined, _seenT: undefined, mouse: { ...pose.mouse, active: false }, paused: false, cap: 4, worker: null });
}
function fakeRig(){
  const state = { A: [], B: [], throwB: false, calls: { A: 0, B: 0 } };
  pose.lm = { detectForVideo(){ state.calls.A++; return { landmarks: state.A }; } };
  pose.video = { readyState: 4, currentTime: 1, videoWidth: 640, videoHeight: 360, srcObject: null };
  pose.ready = true; pose.on = true; pose._want = true;
  pose._two = { video: { readyState: 4, currentTime: 1, videoWidth: 640, videoHeight: 360, srcObject: null }, lm: { detectForVideo(){ state.calls.B++; if (state.throwB) throw new Error('lost'); return { landmarks: state.B }; }, close(){} },
    ready: true, seenT: 1, lastT: 0, frameAt: performance.now(), fails: 0, healedAt: 0, bandEv: null };
  pose.twocam = new TwoCam({ cal: { ...TRUE, t: TRUE.t.slice(), fitted: true }, storage: mem() });
  return state;
}

test('with the switch off nothing of this runs: no second camera, no readout, the same tracker', () => {
  off(); resetPose();
  assert.equal(pose.twoCamInfo(), null);
  assert.equal(pose.trackInfo().twocam, undefined);
  assert.equal(pose._two, null);
  const info = pose.trackInfo();
  assert.ok(!("twocam" in info));
  forceSwitches(null);
});

test('the tracker joins a player from both cameras: a hidden arm is filled in, the body\'s depth is kept, B\'s looks do not themselves update players', () => {
  forceSwitches({ ...Object.fromEntries(Object.keys(SWITCH_KEYS).map(k => [k, false])), twocam: true });
  resetPose();
  const st = fakeRig();
  let T = 1000; pose.clock = () => T;
  const p = person({ X: 0.1, Z: 3.1, tag: 0 }), rng = lcg(3);
  const hidden = new Set([14, 16, 18, 20, 22]);
  for (let k = 0; k < 40; k++){
    T += STEP;
    st.A = [raw(seen(p, 'A', TRUE, { rng, sigma: 0.002, hidden }))]; st.B = [raw(seen(p, 'B', TRUE, { rng, sigma: 0.002 }))];
    pose._acc = 1 / 30;
    pose.twocam.frame('B', T - 8); pose._lookTwo('B', 0, T - 8, 'A'); pose.twocam.frame('A', T); pose._lookTwo('A', T, T, 'A');
    pose.at(T);
  }
  const pl = pose.players[0];
  assert.equal(pose.personCount, 1);
  assert.ok(pl.present && pl.lm, 'joined');
  const truth = seen(p, 'A');
  assert.ok(Math.hypot((pl.lm[L.R_WRIST].x - truth[16].x) * A, pl.lm[L.R_WRIST].y - truth[16].y) < 0.02, 'the wrist A could not see is where it is');
  assert.ok(pl.depth && Math.abs(pl.depth.z - 3.1) < 0.3, 'depth field: ' + (pl.depth && pl.depth.z));
  const info = pose.twoCamInfo();
  assert.equal(info.status, 'ok'); assert.ok(info.lines.length >= 2);
  assert.ok(info.depth.length === 1 && info.depth[0].slot === 1);
  assert.equal(pose.trackInfo().twocam.status, 'ok');
  assert.ok(st.calls.A === 40 && st.calls.B === 40);
  forceSwitches(null);
});

test('B\'s model failing three times closes the second camera and the tracker carries on with A alone', () => {
  forceSwitches({ ...Object.fromEntries(Object.keys(SWITCH_KEYS).map(k => [k, false])), twocam: true });
  resetPose();
  const st = fakeRig();
  let T = 1000; pose.clock = () => T;
  const p = person({ X: 0, Z: 3, tag: 0 }), rng = lcg(3);
  const go = (n) => { for (let k = 0; k < n && pose._two; k++){ T += STEP; st.A = [raw(seen(p, 'A', TRUE, { rng, sigma: 0.002 }))]; st.B = [raw(seen(p, 'B', TRUE, { rng, sigma: 0.002 }))]; pose._acc = 1 / 30; pose.twocam.frame('B', T - 8); pose.twocam.frame('A', T); pose._lookTwo('B', 0, T - 8, 'A'); if (pose._two) pose._lookTwo('A', T, T, 'A'); pose.at(T); } };
  go(25);
  assert.equal(pose.personCount, 1);
  st.throwB = true;
  go(4);
  assert.equal(pose._two, null, 'the second camera is closed');
  assert.equal(pose.twocam, null);
  assert.equal(pose.personCount, 1, 'the player is still there');
  /* A's looks now go the one-camera way */
  assert.equal(pose.twoCamInfo().status, 'waiting');
  forceSwitches(null);
});

test('A failing: B\'s own picture is the game\'s', () => {
  forceSwitches({ ...Object.fromEntries(Object.keys(SWITCH_KEYS).map(k => [k, false])), twocam: true });
  resetPose();
  const st = fakeRig();
  let T = 1000; pose.clock = () => T;
  const p = person({ X: -0.3, Z: 3, tag: 0 }), rng = lcg(3);
  const tc = pose.twocam;
  for (let k = 0; k < 30; k++){ T += STEP; st.A = [raw(seen(p, 'A', TRUE, { rng, sigma: 0.002 }))]; st.B = [raw(seen(p, 'B', TRUE, { rng, sigma: 0.002 }))]; pose._acc = 1 / 30; pose._lookTwo('B', 0, T - 8, 'A'); pose._lookTwo('A', T, T, 'A'); pose.at(T); }
  const aAt = pose.players[0].lm[L.NOSE].x;
  /* A's pictures stop for good; the tracker's wall clock moves on, B's go on */
  const wall0 = performance.now();
  tc.frameAt.A = wall0 - 5000; tc.frameAt.B = wall0;
  assert.equal(tc.main(wall0), 'B');
  for (let k = 0; k < 30; k++){ T += STEP; st.B = [raw(seen(p, 'B', TRUE, { rng, sigma: 0.002 }))]; pose._acc = 1 / 30; tc.frameAt.B = performance.now(); tc.frameAt.A = wall0 - 5000; pose._lookTwo('B', 0, performance.now(), tc.main(performance.now())); pose.at(T); }
  assert.equal(pose.personCount, 1);
  assert.ok(Math.abs(pose.players[0].lm[L.NOSE].x - seen(p, 'B')[0].x) < 0.03, 'now where camera B sees them (not where A did: ' + aAt.toFixed(2) + ')');
  assert.equal(pose.twoCamInfo().status, 'a-lost');
  forceSwitches(null);
});

test('the depth the two views measure decides between two bodies the picture cannot (only when both have one)', () => {
  const mk = (X, Z, tag, h = 1.75) => seen(person({ X, Z, h, tag }), 'A');
  const scene = (withDepth) => {
    off(); resetPose();
    let T = 1000; pose.clock = () => T;
    /* a player stands at X 0, 3 m away; join them */
    for (let k = 0; k < 40; k++){ T += STEP; pose._assign([mk(0, 3, 0)], 1 / 30); }
    assert.equal(pose.players[0].present, true);
    /* next look: a body a little to the left but 1.4 m further back, and one further right at the depth the player was at (the back one is taller: the same size in the picture) */
    pose.players[0].depth = withDepth ? { z: 3.0, hands: [null, null] } : null;
    const back = mk(-0.03, 4.4, 1, 2.45), near = mk(0.45, 3.0, 2);
    if (withDepth){ back.depthInfo = { z: 4.4 }; near.depthInfo = { z: 3.0 }; }
    T += STEP; pose._assign([back, near], 1 / 30);
    return pose.lastAssign.get(0).lm.tag;
  };
  assert.equal(scene(false), 1, 'without depth the nearer-looking body is taken');
  assert.equal(scene(true), 2, 'with it, the one at the depth the player was at');
  forceSwitches(null);
});

test('the Speed check report says the mode and the model looks a second at each camera, only when two cameras are in use', () => {
  const run = (two) => ({ id: 'pop-party', name: 'Pop Party', pass: 'on', frames: Array(300).fill(16.7), step: Array(300).fill(1), draw: Array(300).fill(3), track: Array(300).fill(2),
    pose: { fps: 30, inferMs: 9, people: 2, worker: false, two } });
  const text = buildSpeedReport({ runs: [run({ mode: 'default', looksA: 30, looksB: 14.8, cost: 1.5, status: 'ok' })] });
  assert.match(text, /two cameras: mode default, model looks a second: camera A 30\.0, camera B 14\.8 \(1\.50x the cost of one camera\)/);
  const bad = buildSpeedReport({ runs: [run({ mode: 'slow', looksA: 15, looksB: 0, cost: 1, status: 'b-lost', note: 'camera B stopped: using camera A alone' })] });
  assert.match(bad, /b-lost: camera B stopped/);
  assert.ok(!/two cameras:/.test(buildSpeedReport({ runs: [run(null)] })));
});
