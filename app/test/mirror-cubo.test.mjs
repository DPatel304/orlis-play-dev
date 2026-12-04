import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pose, L, sizeOf, seated, CLOSE, WATCH_AFTER, headOf, PLAYER_COLORS } from '../src/tracking/pose.js';
import { GAMES, LABS, byId } from '../src/games/index.js';
import mirrorCubo, { MODES, HOLD_SECS, delayLine } from '../src/games/labs/mirror-cubo.js';
import {
  A, limbAngles, cuboJoints, bodyFromAngles, matchPose, POSE_TARGETS, jitterOf, JitterMeter, DelayMeter, HoldStill, segAngle, angleDiff, TOL, SEEN
} from '../src/games/labs/mirror-cubo-math.js';
import * as rig from '../tools/playtest/rig.mjs';

/* Mirror Cubo (LABS): the owner's tracking test. Cubo copies the players' limbs one to one; readouts: delay, jitter, visibility; the hold-still test;
   copy the pose. The pieces are tested alone (limb mapping, jitter, pose match, delay, hold still) and then together through the real tracker with the
   playtest rig's scripted bodies. */
const W = 1920, H = 1080, lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const fakeCanvas = () => {
  const calls = [], texts = [];
  const c = new Proxy({}, {
    get: (_, k) => k === 'calls' ? calls : k === 'texts' ? texts : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} })
      : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : (...a) => { calls.push(k); if (k === 'fillText') texts.push(a[0]); },
    set: () => true
  });
  return c;
};

/* ---------------------------------------------------------------- where it is */
test('Mirror Cubo is in LABS only: the owner\'s test games, never a game on Home', () => {
  assert.ok(LABS.includes(mirrorCubo), 'in LABS');
  assert.ok(!GAMES.includes(mirrorCubo), 'not a built-in game');
  assert.equal(byId('mirror-cubo'), mirrorCubo);
  assert.equal(mirrorCubo.lab, true);
  assert.equal(mirrorCubo.endless, true, 'a tool has no clock');
  assert.ok(Array.isArray(mirrorCubo.moods) && mirrorCubo.moods.length);
  assert.doesNotMatch(mirrorCubo.name, /!\s*$/);
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(home, /account\.isOwner && testGamesOn\(\)\)[^\n]*LABS/, 'Home shows LABS only to the owner playing, with Test games on (0105)');
});

/* ---------------------------------------------------------------- the limb mapping */
test('limb mapping: a body made from known joint angles gives back the same angles, 1:1', () => {
  const want = { armL: [-120, -30], armR: [75, 140], legL: [-20, 5], legR: [40, -10] };
  const lm = bodyFromAngles(want, { x: 0.45, y: 0.6, torso: 0.2, lean: 0 });
  const got = limbAngles(lm);
  assert.ok(near(got.armL.upper, -120, 1e-6) && near(got.armL.fore, -30, 1e-6), `left arm ${got.armL.upper}, ${got.armL.fore}`);
  assert.ok(near(got.armR.upper, 75, 1e-6) && near(got.armR.fore, 140, 1e-6));
  assert.ok(near(got.legL.thigh, -20, 1e-6) && near(got.legL.shin, 5, 1e-6));
  assert.ok(near(got.legR.thigh, 40, 1e-6) && near(got.legR.shin, -10, 1e-6));
  /* a bend: the elbow bent a right angle reads as 90 degrees; a straight leg as 0 */
  const bent = limbAngles(bodyFromAngles({ armL: [-90, 0], armR: [90, 90], legL: [0, 0], legR: [0, 0] }));
  assert.ok(near(bent.armL.bend, 90, 1e-6), 'elbow bent a right angle');
  assert.ok(near(bent.armR.bend, 0, 1e-6) && near(bent.legL.bend, 0, 1e-6), 'straight is zero');
  /* the lean of the torso */
  assert.ok(near(limbAngles(bodyFromAngles(want, { lean: 15 })).lean, 15, 1e-6));
  assert.ok(near(limbAngles(bodyFromAngles(want, { lean: 0 })).lean, 0, 1e-6));
});

test('the angle convention: 0 down, plus toward the right of the screen, 180 up, minus toward the left', () => {
  assert.ok(near(segAngle({ x: 0, y: 0 }, { x: 0, y: 1 }), 0));
  assert.ok(near(segAngle({ x: 0, y: 0 }, { x: 1, y: 0 }), 90));
  assert.ok(near(Math.abs(segAngle({ x: 0, y: 0 }, { x: 0, y: -1 })), 180));
  assert.ok(near(segAngle({ x: 0, y: 0 }, { x: -1, y: 0 }), -90));
  assert.ok(near(angleDiff(179, -179), 2), 'across the seam');
});

test('Cubo\'s joints ARE the landmarks: each joint is exactly the tracker\'s point, through the screen map and nothing else', () => {
  const lm = bodyFromAngles({ armL: [-100, -60], armR: [100, 70], legL: [-10, 0], legR: [25, -5] }, { x: 0.4, y: 0.62, torso: 0.18 });
  const to = (x, y) => ({ x: x * 1000 + 17, y: y * 500 - 9 });
  const j = cuboJoints(lm, to);
  const pairs = { shoulderL: L.L_SHOULDER, shoulderR: L.R_SHOULDER, elbowL: L.L_ELBOW, elbowR: L.R_ELBOW, wristL: L.L_WRIST, wristR: L.R_WRIST,
    hipL: L.L_HIP, hipR: L.R_HIP, kneeL: L.L_KNEE, kneeR: L.R_KNEE, ankleL: L.L_ANKLE, ankleR: L.R_ANKLE };
  for (const [name, i] of Object.entries(pairs)){
    const e = to(lm[i].x, lm[i].y);
    assert.ok(near(j[name].x, e.x) && near(j[name].y, e.y), `${name} is landmark ${i}`);
    assert.ok(near(j[name].v, lm[i].v), `${name} carries the model's confidence`);
  }
  /* the angles of Cubo's drawn limbs (read back from the drawn points) are the landmarks' own */
  const drawn = (a, b) => Math.atan2(b.x - a.x, (b.y - a.y) * 1) * 180 / Math.PI;
  const sy = 1000 / A / 500;            /* the screen map above stretches x and y differently: undo it to compare angles */
  const ang = (a, b) => Math.atan2((b.x - a.x) / 1000 * A, (b.y - a.y) / 500) * 180 / Math.PI;
  void drawn; void sy;
  const got = limbAngles(lm);
  assert.ok(near(ang(j.shoulderL, j.elbowL), got.armL.upper, 1e-6) && near(ang(j.elbowL, j.wristL), got.armL.fore, 1e-6));
  assert.ok(near(ang(j.hipR, j.kneeR), got.legR.thigh, 1e-6) && near(ang(j.kneeR, j.ankleR), got.legR.shin, 1e-6));
});

test('mirror convention: the player\'s left stays on the left of the screen, as in every other game (raise the right hand, the right of the screen goes up)', () => {
  const lm = bodyFromAngles({ armL: [-5, -5], armR: [170, 170], legL: [-6, -4], legR: [6, 4] });
  const j = cuboJoints(lm, (x, y) => ({ x: x * W, y: y * H }));
  assert.ok(j.shoulderL.x < j.shoulderR.x && j.wristL.x < j.wristR.x && j.hipL.x < j.hipR.x, 'left things are left on the screen');
  assert.ok(j.wristR.y < j.shoulderR.y && j.wristL.y > j.shoulderL.y, 'the raised hand is the one on the right');
});

test('a head and feet, from what the model has: ears, else nose, else above the shoulders', () => {
  const lm = bodyFromAngles({ armL: [0, 0], armR: [0, 0], legL: [0, 0], legR: [0, 0] });
  const to = (x, y) => ({ x: x * W, y: y * H });
  const j = cuboJoints(lm, to);
  assert.ok(j.head.y < j.shoulderL.y && Math.abs(j.head.x - (j.shoulderL.x + j.shoulderR.x) / 2) < j.u * 0.2, 'above the shoulders, between them');
  lm[7].v = 0.1; lm[8].v = 0.1;
  assert.ok(cuboJoints(lm, to).head.y < j.shoulderL.y, 'from the nose');
  lm[L.NOSE].v = 0.1;
  const h3 = cuboJoints(lm, to).head;
  assert.ok(h3.y < j.shoulderL.y && h3.v === 0, 'above the shoulders, flagged as a guess');
});

/* ---------------------------------------------------------------- jitter */
test('jitter: the wobble in pixels of a point over its last second', () => {
  /* a point alternating 2 px either side of a middle, in a 1080-high picture: rms 2, farthest 2 */
  const pts = Array.from({ length: 20 }, (_, i) => ({ x: 0.5 * A + (i % 2 ? 2 : -2) / H, y: 0.5 }));
  const j = jitterOf(pts, H);
  assert.ok(near(j.rms, 2, 1e-6) && near(j.max, 2, 1e-6), `rms ${j.rms}`);
  assert.equal(jitterOf([{ x: 0.3, y: 0.3 }, { x: 0.3, y: 0.3 }, { x: 0.3, y: 0.3 }], H).rms, 0, 'still is zero');
  assert.equal(jitterOf([], H).rms, 0);
  /* a circle of radius 5 px: rms 5 */
  const ring = Array.from({ length: 36 }, (_, i) => ({ x: 0.5 * A + 5 * Math.cos(i / 36 * 6.2832) / H, y: 0.5 + 5 * Math.sin(i / 36 * 6.2832) / H }));
  assert.ok(near(jitterOf(ring, H).rms, 5, 1e-3));
});

test('the jitter meter: a one-second window per joint; a point the model was unsure of is not counted', () => {
  const m = new JitterMeter(1), body = () => bodyFromAngles({ armL: [-30, -20], armR: [30, 20], legL: [-6, -4], legR: [6, 4] }, { x: 0.5, y: 0.6, torso: 0.2 });
  /* two seconds at 30 a second: the right wrist wobbles 3 px for the first second, then holds exactly still */
  for (let n = 0; n < 60; n++){
    const t = n / 30, lm = body();
    if (t < 0.9) lm[L.R_WRIST].x += (n % 2 ? 3 : -3) / H / A;
    m.add(t, lm);
  }
  assert.ok(m.read('wristR', H).rms < 0.5, 'the early wobble has left the window: ' + m.read('wristR', H).rms);
  assert.ok(near(m.read('wristL', H).rms, 0, 1e-9), 'a steady joint is zero');
  /* now it wobbles again, but with the model unsure of it: ignored */
  for (let n = 60; n < 90; n++){ const lm = body(); lm[L.R_WRIST].x += (n % 2 ? 9 : -9) / H / A; lm[L.R_WRIST].v = 0.2; m.add(n / 30, lm); }
  assert.ok(m.read('wristR', H).rms < 0.5, 'unsure points are not measurements');
  for (let n = 90; n < 120; n++){ const lm = body(); lm[L.R_WRIST].x += (n % 2 ? 3 : -3) / H / A; m.add(n / 30, lm); }
  assert.ok(near(m.read('wristR', H).rms, 3, 0.05), 'sure points are: ' + m.read('wristR', H).rms);
});

/* ---------------------------------------------------------------- copy the pose */
test('pose match: the target itself is 100 per cent in every limb; a limb far from it is low; one the model cannot see is "no data", not zero', () => {
  for (const t of POSE_TARGETS){
    const m = matchPose(bodyFromAngles(t), t);
    assert.equal(m.overall, 100, `${t.id}: the pose itself`);
    for (const k of ['armL', 'armR', 'legL', 'legR']) assert.equal(m[k].pct, 100, `${t.id} ${k}`);
  }
  assert.equal(POSE_TARGETS.length, 5);
  assert.deepEqual(POSE_TARGETS.map(t => t.id), ['arms-up', 't-pose', 'one-leg', 'squat', 'arms-left']);
  /* arms down against a T pose: both arms far off, the legs fine */
  const down = bodyFromAngles({ armL: [-5, -5], armR: [5, 5], legL: [-6, -4], legR: [6, 4] });
  const t = POSE_TARGETS.find(q => q.id === 't-pose'), m = matchPose(down, t);
  assert.ok(m.armL.pct < 10 && m.armR.pct < 10, 'arms down vs T: ' + m.armL.pct);
  assert.equal(m.legL.pct, 100);
  assert.equal(m.overall, 50, 'the mean of the four limbs');
  /* a small error is inside the tolerance (still 100); the error is per limb: one arm 30 degrees off is partial */
  const near_ = bodyFromAngles({ armL: [-90 + TOL - 1, -90 + TOL - 1], armR: [90 - 30, 90 - 30], legL: [-6, -4], legR: [6, 4] });
  const m2 = matchPose(near_, t);
  assert.equal(m2.armL.pct, 100);
  assert.ok(m2.armR.pct > 40 && m2.armR.pct < 80, 'thirty degrees off: ' + m2.armR.pct);
  /* legs dropped out: no data, and the overall is the mean of what could be judged */
  const gone = bodyFromAngles({ armL: [-90, -90], armR: [90, 90], legL: [-6, -4], legR: [6, 4] });
  for (const i of [L.L_KNEE, L.R_KNEE, L.L_ANKLE, L.R_ANKLE]) gone[i].v = 0.1;
  const m3 = matchPose(gone, t);
  assert.equal(m3.legL, null); assert.equal(m3.legR, null);
  assert.equal(m3.overall, 100); assert.equal(m3.judged, 2);
  /* the match does not care where the player stands or how big they are */
  assert.equal(matchPose(bodyFromAngles(t, { x: 0.2, y: 0.4, torso: 0.1 }), t).overall, 100);
  assert.equal(matchPose(bodyFromAngles(t, { x: 0.8, y: 0.7, torso: 0.3 }), t).overall, 100);
});

/* ---------------------------------------------------------------- delay */
test('the delay: measured from the camera\'s own frame times, with what is not measured said so', () => {
  const d = new DelayMeter();
  /* no camera frames at all: nothing is invented */
  d.landed(0, 1000, 12, false, 33);
  let r = d.read(0, 0.03);
  assert.equal(r.camMs, null); assert.equal(r.totalMs, null); assert.equal(r.haveFrames, false);
  assert.match(delayLine(r), /no camera frames/);
  /* the camera reports when it took each picture (30 a second, callbacks 6 ms later); the pose lands 45 ms after the look began */
  for (let k = 0; k < 20; k++) d.frame(k * 33.3 + 6, { captureTime: k * 33.3, receivedTime: k * 33.3 + 4 });
  const d2 = new DelayMeter();
  for (let k = 0; k < 20; k++) d2.frame(k * 33.3 + 6, { captureTime: k * 33.3 });
  d2.landed(1, 19 * 33.3 + 6 + 12 + 5, 12, false, 33);          /* the look began just after frame 19's callback */
  r = d2.read(1, 0.03);
  assert.equal(r.camSource, 'capture');
  assert.ok(near(r.camMs, 12 + 5 + 6, 1), 'capture to landing: ' + r.camMs);
  assert.ok(near(r.smoothMs, 30, 1e-9), 'the drawing lag is the tracker\'s own interval');
  assert.ok(near(r.totalMs, r.camMs + 30 + r.screenMs, 1e-9));
  assert.doesNotMatch(delayLine(r), /\*/);
  /* a camera that does not say when it captured: counted from arrival, and starred */
  const d3 = new DelayMeter();
  for (let k = 0; k < 20; k++) d3.frame(k * 33.3 + 6, { receivedTime: k * 33.3 + 3 });
  d3.landed(0, 19 * 33.3 + 6 + 20, 10, false, 33);
  const r3 = d3.read(0, 0.03);
  assert.equal(r3.camSource, 'received');
  assert.match(delayLine(r3), /ms est/); assert.match(delayLine(r3), /\*$/);
  /* the tracking worker answers a frame late: one more frame is counted */
  const a = new DelayMeter(), b = new DelayMeter();
  for (const m of [a, b]) for (let k = 0; k < 30; k++) m.frame(k * 33, { captureTime: k * 33 });
  a.landed(0, 29 * 33 + 40, 10, false, 33); b.landed(0, 29 * 33 + 40, 10, true, 33);
  assert.ok(b.read(0, 0.03).camMs > a.read(0, 0.03).camMs + 20, 'the worker path is a frame older');
});

/* ---------------------------------------------------------------- hold still */
test('hold still: the wobble of every limb joint over the whole test, raw and smoothed, and whether they moved', () => {
  const h = new HoldStill(3), still = () => bodyFromAngles({ armL: [-30, -20], armR: [30, 20], legL: [-6, -4], legR: [6, 4] }, { x: 0.5, y: 0.6, torso: 0.2 });
  for (let n = 0; n < 90; n++){
    const t = n / 30, raw = still(), sm = still();
    raw[L.L_WRIST].x += (n % 2 ? 4 : -4) / H / A;                      /* the raw left wrist wobbles 4 px; the smoothed one 1 px */
    sm[L.L_WRIST].x += (n % 2 ? 1 : -1) / H / A;
    raw[L.R_KNEE].v = 0.1;                                          /* the right knee is never sure */
    h.add(0, t, raw, sm);
  }
  const r = h.report(H)[0];
  assert.ok(near(r.raw.joints.wristL.rms, 4, 0.01) && near(r.smooth.joints.wristL.rms, 1, 0.01));
  assert.ok(r.raw.joints.elbowL.rms < 1e-6, 'a still joint reads zero');
  assert.ok(r.raw.joints.kneeR.n < 6, 'an unsure joint has no numbers: "not seen"');
  assert.equal(r.raw.moved, false); assert.equal(r.samples, 90);
  /* someone who walks a little during the test: flagged */
  const m = new HoldStill(3);
  for (let n = 0; n < 90; n++){ const lm = still(); for (const k of lm) k.x += n * 0.001; m.add(0, n / 30, lm, lm); }
  assert.equal(m.report(H)[0].raw.moved, true);
});

/* ---------------------------------------------------------------- the game, through the real tracker, with scripted bodies */
function bodies(lineup, seed = 1){
  rig.resetPose(pose); pose.cap = 4;
  const world = rig.makeWorld(lineup, seed, { jitter: 0.0018 }), feeder = new rig.Feeder(pose, lib, { assist: true, cap: 4 });
  return { world, feeder, step(dt, brain, ctx){ world.step(dt, brain, ctx); feeder.step(world, dt); } };
}
const armsUp = { act(ctx, p, now){ const R = p.armLen * p.k; p.L.goal(p.J.lSh.x - 0.01, p.J.topY - R * 0.55, now); p.R.goal(p.J.rSh.x + 0.01, p.J.topY - R * 0.55, now); } };

test('scripted bodies: one player\'s arms up make Cubo\'s arms go up, 1:1, in the right colour; it draws and never touches a camera picture', () => {
  const b = bodies('1a'), ctx = {};
  const wrapped = pose._apply, first = mirrorCubo.create(4);
  assert.notEqual(pose._apply, wrapped, 'the tracker\'s sample is watched while it runs');
  const again = mirrorCubo.create(4);                  /* (a second one that was never torn down does not pile wrappers on) */
  again.destroy(); first.destroy();
  assert.equal(pose._apply, wrapped);
  const inst = mirrorCubo.create(4);

  for (let n = 0; n < 150; n++){ b.step(1 / 30, armsUp, ctx); inst.step(1 / 30, W, H); }
  const p = pose.players[0], lm = p.clm || p.lm, j = cuboJoints(lm, (x, y) => ({ x: x * W, y: y * H }));
  assert.ok(j.wristL.y < j.shoulderL.y - 20 && j.wristR.y < j.shoulderR.y - 20, 'both hands above the shoulders');
  /* Cubo's drawn joints (the same function the drawing uses) equal the tracker's landmarks */
  assert.ok(near(j.wristR.x, lm[L.R_WRIST].x * W) && near(j.wristR.y, lm[L.R_WRIST].y * H));
  const ang = limbAngles(lm);
  assert.ok(Math.abs(ang.armL.upper) > 150 && Math.abs(ang.armR.upper) > 150, 'both upper arms point up: ' + ang.armL.upper + ', ' + ang.armR.upper);
  /* the raw look and its jitter and the smoothed jitter were kept; raw wobbles at least as much as smoothed */
  const s = inst.s[0];
  assert.ok(s.raw && s.raw.length === 33, 'the raw look is kept');
  const raw = s.rawJ.read('wristL', H).rms, sm = s.smJ.read('wristL', H).rms;
  assert.ok(raw > 0 && sm > 0 && sm <= raw * 1.05, `raw ${raw.toFixed(2)} px, smoothed ${sm.toFixed(2)} px`);
  assert.ok(s.rate >= 20, 'pose updates a second: ' + s.rate);
  /* draw: every mode; no drawImage anywhere (so no picture of the camera), and the player's colour is used */
  for (const m of ['1', '2', '3', '4']){
    inst.key(m);
    const c = fakeCanvas(); inst.draw(c, W, H);
    assert.ok(!c.calls.includes('drawImage'), 'no picture drawn in mode ' + m);
    assert.ok(c.calls.includes('roundRect') && c.calls.includes('stroke'));
  }
  assert.ok(MODES.length === 4);
  inst.destroy();
  assert.equal(pose._apply, wrapped, 'the tracker is left as it was found');
  bodies('1a');
});

test('scripted bodies: four players side by side, each readout drawn; the panel toggles with I', () => {
  const b = bodies('4m', 3), inst = mirrorCubo.create(4);
  for (let n = 0; n < 120; n++){ b.step(1 / 30, null, {}); inst.step(1 / 30, W, H); }
  const here = pose.players.filter(p => p.present).length;
  assert.equal(here, 4);
  const c = fakeCanvas(); inst.draw(c, W, H);
  const names = c.texts.filter(t => /^Player \d$/.test(t));
  assert.equal(names.length, 4, 'one panel a player: ' + names);
  assert.ok(c.texts.some(t => /wobble/.test(t)) && c.texts.some(t => /seen L/.test(t)) && c.texts.some(t => /^delay/.test(t)) && c.texts.some(t => /pose updates/.test(t)));
  /* the columns are in the order they stand */
  const order = inst._present(); assert.deepEqual(order, order.slice().sort((x, y) => inst.s[x].hx - inst.s[y].hx));
  inst.key('i');
  const c2 = fakeCanvas(); inst.draw(c2, W, H);
  assert.equal(c2.texts.filter(t => /^Player \d$/.test(t)).length, 0, 'panel hidden');
  inst.key('i');
  assert.ok(fakeCanvas().calls.length >= 0);
  inst.destroy();
  bodies('1a');
});

test('keys: 1 to 4 pick the mode, P cycles the poses and then off, H starts the hold-still test and reports after three seconds; other keys are left alone', () => {
  const b = bodies('1a', 5), inst = mirrorCubo.create(4);
  for (let n = 0; n < 60; n++){ b.step(1 / 30, null, {}); inst.step(1 / 30, W, H); }
  assert.equal(inst.mode, 0);
  for (const [k, i] of [['2', 1], ['3', 2], ['4', 3], ['1', 0]]){ assert.equal(inst.key(k), true); assert.equal(inst.mode, i); }
  assert.equal(inst.key('x'), false); assert.equal(inst.key('f'), false); assert.equal(inst.key('r'), false);
  const seen = [];
  for (let n = 0; n < POSE_TARGETS.length + 1; n++){ inst.key('P'); seen.push(inst.poseIx); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, -1]);
  /* copy the pose, with a scripted body doing the T: the live match shows */
  inst.key('p'); inst.key('p');
  const tpose = { act(ctx, p, now){ const R = p.armLen * p.k * 0.97 / A; p.L.goal(p.J.lSh.x - R, p.J.shY, now); p.R.goal(p.J.rSh.x + R, p.J.shY, now); } };
  for (let n = 0; n < 150; n++){ b.step(1 / 30, tpose, {}); inst.step(1 / 30, W, H); }
  const m = inst.s[0].match;
  assert.ok(m && m.armL > 60 && m.armR > 60 && m.legL > 60, `a T pose against the T target: ${JSON.stringify(m)}`);
  const c = fakeCanvas(); inst.draw(c, W, H);
  assert.ok(c.texts.some(t => /^Copy:/.test(t)) && c.texts.some(t => /%$/.test(t)), 'the target and the match numbers are shown');
  /* hold still */
  inst.key('h');
  assert.ok(inst.hold && !inst.hold.done);
  for (let n = 0; n < Math.round((HOLD_SECS + 0.3) * 30); n++){ b.step(1 / 30, null, {}); inst.step(1 / 30, W, H); }
  assert.ok(inst.hold.done && inst.report, 'the test reports');
  assert.ok(inst.report[0].raw.joints.wristL.n > 50, 'three seconds of looks were measured');
  const c3 = fakeCanvas(); inst.draw(c3, W, H);
  assert.ok(c3.texts.some(t => /Hold still/.test(t)) && c3.texts.some(t => /^wrist L$/.test(t)) && c3.texts.some(t => /smoothed/.test(t)));
  inst.key('1'); assert.equal(inst.report, null, 'a key closes the report');
  inst.destroy();
  bodies('1a');
});

test('the shell\'s own letters do not also fire: Mirror Cubo takes the key (capture phase) and says so; and it asks nothing of the camera or the network', () => {
  const src = readFileSync(new URL('../src/games/labs/mirror-cubo.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/games/labs/mirror-cubo-art.js', import.meta.url), 'utf8')
    + readFileSync(new URL('../src/games/labs/mirror-cubo-math.js', import.meta.url), 'utf8');
  assert.match(src, /stopImmediatePropagation/);
  assert.doesNotMatch(src, /drawImage\(/, 'nothing draws an image: the camera\'s picture is never shown');
  assert.doesNotMatch(src, /getUserMedia|fetch\(|XMLHttpRequest|WebSocket|import\(['"]https?:/, 'no new camera, no network');
  assert.doesNotMatch(src, /#[0-9a-f]{6}\b|rgba?\(|hsla?\(/i, 'palette names only');
  /* the only use of the video element is to be told when frames arrive (their times) */
  assert.match(src, /requestVideoFrameCallback/);
  assert.doesNotMatch(src, /createImageBitmap|getImageData|toDataURL|toBlob/);
});

test('the colours are the players\' own, four of them', () => {
  assert.equal(new Set(PLAYER_COLORS).size, 4);
  assert.ok(SEEN > 0 && SEEN < 1);
});
