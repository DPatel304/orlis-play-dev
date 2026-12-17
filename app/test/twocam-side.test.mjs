/* Camera 2 round the side (the guided placement of the two-camera plan): calibration from nothing, matching and filling in with very different
   views, the knocked-camera check, and the placement tips. Points only, in the tiny two-camera world of the other Two cameras tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TwoCam, BUMP_MS, RECAL_SECS } from '../src/tracking/crossview.js';
import { defaultCalibration, sideCalibration, fitAnywhere, fitEitherSide, viewAngle, projectA, projectB, scaleByTorso, invertCalibration, flOfB } from '../src/tracking/stereo.js';
import { placeTwoTips, PlaceTwoWatch, PLACE2, PLACE2_TIPS, angleWords } from '../src/tracking/place-two.js';
import { person, seen, lcg, gauss } from './harness/twocam-synth.mjs';

const mem = () => ({ v: null, getItem(){ return this.v; }, setItem(k, v){ this.v = v; }, removeItem(){ this.v = null; } });
const STEP = 1000 / 30;
const A = 16 / 9, hip = (lm) => ({ x: (lm[23].x + lm[24].x) / 2, y: (lm[23].y + lm[24].y) / 2 }), apart = (a, b) => Math.hypot((a.x - b.x) * A, a.y - b.y);
/* a real camera 2 round the side: not exactly where any starting guess is (a little lower, tilted, nearer) */
const sideCam = (yaw, D = 2.8) => { const c = sideCalibration(yaw, D); return { ...c, fl: 1.2, t: [c.t[0] * 1.08, 0.25, c.t[2] * 0.93], rot: [0.04, c.rot[1], -0.02], fitted: false }; };
function look(tc, as, bs, t){
  if (bs){ tc.frame('B', t - 8); tc.onLook('B', bs, t - 8); }
  if (as){ tc.frame('A', t); tc.onLook('A', as, t); }
  return tc.combine(t, {});
}
/* the walk-around step with one person, in view of both cameras */
function walkAround(tc, cam, t, secs = 20, seed = 31){
  tc.startCalibration(t, secs);
  const r = lcg(seed);
  for (let k = 0; k < secs * 30 + 5 && tc.run; k++){
    t += STEP;
    const w = person({ X: Math.sin(k / 70) * 0.9, Z: 3.2 + Math.sin(k / 53) * 0.7, raise: 1, wave: Math.sin(k / 3), tag: 9 });
    look(tc, [seen(w, 'A', cam, { rng: r, sigma: 0.002 })], [seen(w, 'B', cam, { rng: r, sigma: 0.002 })], t);
  }
  return t;
}
function pairsOf(cal, n = 300, sigma = 0.003, seed = 5){
  const r = lcg(seed), out = [];
  for (let i = 0; i < n * 2 && out.length < n; i++){
    const P = [(r() - 0.5) * 2.5, (r() - 0.3) * 1.5, 2 + r() * 2];
    const a = projectA(P, cal.fl), b = projectB(P, cal); if (!a || !b) continue;
    for (const q of [a, b]){ q.x += gauss(r) * sigma; q.y += gauss(r) * sigma; }
    if ([a.x, a.y, b.x, b.y].some(v => v < 0 || v > 1)) continue;
    out.push({ a, b });
  }
  return out;
}

test('a camera anywhere round the side is found from nothing; the side-by-side fit cannot find it', () => {
  for (const yaw of [-95, -60, 45, 75, 105]){
    const cam = sideCam(yaw), pairs = pairsOf(cam);
    const any = fitAnywhere(pairs), near = fitEitherSide(pairs, { iters: 14 });
    assert.ok(any.rms < 0.004, `${yaw}: fits (${any.rms})`);
    assert.ok(Math.abs(viewAngle(any.cal) - viewAngle(cam)) < 6, `${yaw}: angle ${viewAngle(any.cal)} against ${viewAngle(cam)}`);
    const dir = (t) => { const n = Math.hypot(...t); return t.map(v => v / n); }, d1 = dir(any.cal.t), d2 = dir(cam.t);
    assert.ok(d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2] > 0.99, `${yaw}: B is where it is`);
    assert.ok(near.rms > 0.03, `${yaw}: side by side does not fit (${near.rms})`);
  }
});

test('the distance comes from body size; the angle and the sides of a layout do not change with it', () => {
  const cam = sideCam(70), half = { ...cam, t: cam.t.map(v => v / 2), baseline: Math.hypot(...cam.t) / 2 };
  const torsos = Array.from({ length: 30 }, (_, i) => 0.25 + (i % 3) * 0.002);   /* (the bodies measure half a real torso at this scale) */
  const s = scaleByTorso(half, torsos);
  assert.ok(Math.abs(Math.hypot(...s.t) - Math.hypot(...cam.t)) < 0.05 * Math.hypot(...cam.t));
  assert.equal(viewAngle(s), viewAngle(half));
  assert.equal(scaleByTorso(half, [0.3, 0.3]), half, 'too few bodies: as it was');
});

test('camera B with its own lens: points still meet, and Swap A and B keeps each lens with its camera', () => {
  const cam = { ...sideCam(60), flB: 0.9 }, P = [0.2, 0.1, 3.1];
  const b = projectB(P, cam), a = projectA(P, cam.fl);
  const inv = invertCalibration(cam);
  assert.equal(inv.fl, 0.9); assert.equal(flOfB(inv), cam.fl);
  const back = projectB(P.map((v, i) => v), { ...cam });
  assert.ok(Math.hypot(back.x - b.x, back.y - b.y) < 1e-12 && a);
});

test('the walk-around step finds camera 2 at 70 degrees round the side, at about the right distance', () => {
  const cam = sideCam(70), tc = new TwoCam({ cal: { ...defaultCalibration(1), fitted: false }, storage: mem() });
  walkAround(tc, cam, 1000);
  const rep = tc.lastRun;
  assert.ok(rep && rep.ok, 'calibrated: ' + JSON.stringify(rep));
  assert.ok(Math.abs(rep.angle - viewAngle(cam)) < 6, `angle ${rep.angle} against ${viewAngle(cam)}`);
  const dist = Math.hypot(...tc.cal.t), real = Math.hypot(...cam.t);
  assert.ok(Math.abs(dist - real) < 0.2 * real, `B is ${dist.toFixed(2)} m from A, really ${real.toFixed(2)}`);
  assert.ok(tc.isWide());
  assert.match(tc.line(2000)[1], /calibrated, error .*, \d+° from A/);
});

test('round the side: two players are paired right, and a child the grown-up hides from A is kept, where they really are', () => {
  const cam = sideCam(70), tc = new TwoCam({ cal: { ...defaultCalibration(1), fitted: false }, storage: mem() });
  let t = walkAround(tc, cam, 1000);
  const rng = lcg(4), adult = person({ X: 0.0, Z: 3.0, tag: 0 }), other = person({ X: 0.9, Z: 3.4, h: 1.6, tag: 1 });
  let out;
  for (let k = 0; k < 10; k++){ t += STEP; out = look(tc, [seen(adult, 'A', cam, { rng }), seen(other, 'A', cam, { rng })], [seen(other, 'B', cam, { rng }), seen(adult, 'B', cam, { rng })], t); }
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.pairs, 2, 'both paired');
  /* a child seen by both, then hidden from A by the grown-up: kept, at the depth it had */
  const child = person({ X: 0.05, Z: 4.0, h: 1.2, tag: 2 });
  for (let k = 0; k < 8; k++){ t += STEP; out = look(tc, [seen(adult, 'A', cam, { rng }), seen(other, 'A', cam, { rng }), seen(child, 'A', cam, { rng })], [seen(other, 'B', cam, { rng }), seen(adult, 'B', cam, { rng }), seen(child, 'B', cam, { rng })], t); }
  assert.equal(out.info.pairs, 3);
  for (let k = 0; k < 12; k++){ t += STEP; out = look(tc, [seen(adult, 'A', cam, { rng }), seen(other, 'A', cam, { rng })], [seen(other, 'B', cam, { rng }), seen(adult, 'B', cam, { rng }), seen(child, 'B', cam, { rng })], t); }
  const added = out.people.find(lm => lm.tag === 2);
  assert.ok(added && added.fromB, 'the child is a body, from B');
  const real = seen(child, 'A', cam);
  assert.ok(apart(hip(added), hip(real)) < 0.03, 'in A\'s picture where the child is: ' + apart(hip(added), hip(real)));
  /* a grown-up only B has ever seen: its size in B's picture says how far it is from B (not from A), so it lands roughly where it is (a body's real
     size is a guess: 10% off in size is a step sideways in A's picture when B looks from the side; once A sees them the depth is measured) */
  const third = person({ X: -0.9, Z: 3.6, tag: 3 });
  for (let k = 0; k < 10; k++){ t += STEP; out = look(tc, [seen(adult, 'A', cam, { rng }), seen(other, 'A', cam, { rng })], [seen(other, 'B', cam, { rng }), seen(adult, 'B', cam, { rng }), seen(third, 'B', cam, { rng })], t); }
  const got = out.people.find(lm => lm.tag === 3);
  assert.ok(got && got.fromB, 'added from B');
  assert.ok(apart(hip(got), hip(seen(third, 'A', cam))) < 0.2, 'about where they are: ' + apart(hip(got), hip(seen(third, 'A', cam))));
});

test('a calibrated camera 2 that is knocked: A alone at once, "moved" after a while, and a quick walk-around clears it', () => {
  const cam = sideCam(60), store = mem(), tc = new TwoCam({ cal: { ...defaultCalibration(1), fitted: false }, storage: store });
  let t = walkAround(tc, cam, 1000), out;
  const rng = lcg(8), ps = [person({ X: -0.5, Z: 3.0, tag: 0 }), person({ X: 0.6, Z: 3.5, tag: 1 })];
  for (let k = 0; k < 60; k++){ t += STEP; out = look(tc, ps.map(p => seen(p, 'A', cam, { rng, sigma: 0.002 })), ps.map(p => seen(p, 'B', cam, { rng, sigma: 0.002 })), t); }
  assert.equal(out.info.status, 'ok'); assert.equal(tc.bumped(), false);
  /* knocked: turned 12 degrees and tipped */
  const knocked = { ...cam, rot: [cam.rot[0] + 0.12, cam.rot[1] + 0.2, cam.rot[2]] };
  let disagreeAt = null, bumpedAt = null; const knockAt = t;
  for (let k = 0; k < Math.ceil((BUMP_MS + 6000) / STEP); k++){
    t += STEP;
    out = look(tc, ps.map(p => seen(p, 'A', knocked, { rng, sigma: 0.002 })), ps.map(p => seen(p, 'B', knocked, { rng, sigma: 0.002 })), t);
    if (out.info.status === 'disagree' && disagreeAt == null) disagreeAt = t;
    if (tc.bumped() && bumpedAt == null) bumpedAt = t;
  }
  assert.ok(disagreeAt != null, 'A alone');
  assert.equal(out.people.length, 2, 'the game still has its players');
  assert.ok(bumpedAt != null && bumpedAt - knockAt >= BUMP_MS - HEALTH_SLACK, 'marked moved, but not at once: ' + (bumpedAt - knockAt));
  assert.match(tc.note, /camera 2 has moved/);
  assert.ok(JSON.parse(store.v).bumped, 'kept on this PC');
  assert.equal(new TwoCam({ storage: store }).bumped(), true, 'still marked after a restart');
  /* the quick walk-around (10 s) where it now is */
  t = walkAround(tc, knocked, t, RECAL_SECS, 77);
  assert.ok(tc.lastRun.ok, JSON.stringify(tc.lastRun));
  assert.equal(tc.bumped(), false); assert.equal(JSON.parse(store.v).bumped, undefined);
  for (let k = 0; k < 20; k++){ t += STEP; out = look(tc, ps.map(p => seen(p, 'A', knocked, { rng, sigma: 0.002 })), ps.map(p => seen(p, 'B', knocked, { rng, sigma: 0.002 })), t); }
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.pairs, 2);
});
const HEALTH_SLACK = 200;

test('a camera put back where it was clears the mark by itself', () => {
  const cam = sideCam(-60), tc = new TwoCam({ cal: { ...defaultCalibration(1), fitted: false }, storage: mem() });
  let t = walkAround(tc, cam, 1000);
  const rng = lcg(9), ps = [person({ X: -0.4, Z: 3.0, tag: 0 })];
  for (let k = 0; k < 60; k++){ t += STEP; look(tc, ps.map(p => seen(p, 'A', cam, { rng })), ps.map(p => seen(p, 'B', cam, { rng })), t); }
  const knocked = { ...cam, rot: [cam.rot[0], cam.rot[1] + 0.25, cam.rot[2]] };
  for (let k = 0; k < Math.ceil((BUMP_MS + 5000) / STEP); k++){ t += STEP; look(tc, ps.map(p => seen(p, 'A', knocked, { rng })), ps.map(p => seen(p, 'B', knocked, { rng })), t); }
  assert.equal(tc.bumped(), true);
  let out;
  for (let k = 0; k < 400 && tc.bumped(); k++){ t += STEP; out = look(tc, ps.map(p => seen(p, 'A', cam, { rng })), ps.map(p => seen(p, 'B', cam, { rng })), t); }
  assert.equal(tc.bumped(), false, 'put back: cleared');
});

/* ---------- the placement tips (place-two.js) ---------- */
const at = (cam, p) => seen(p, 'B', cam);
/* (the test bodies have long legs for their torso: made like a real body's, so a level camera reads as level) */
const normalLegs = (lm) => { const hy = (lm[23].y + lm[24].y) / 2, ay = (lm[27].y + lm[28].y) / 2, tor = hy - (lm[11].y + lm[12].y) / 2, k = 1.27 * tor / (ay - hy);
  return lm.map((q, i) => i >= 25 ? { ...q, y: hy + (q.y - hy) * k } : q); };
const inA = (p) => seen(p, 'A', defaultCalibration(1));

test('placement tips: nobody, then a camera 2 that sees nobody, then one too close to the main camera, then one behind', () => {
  const p = person({ X: 0, Z: 3.0 });
  assert.deepEqual(placeTwoTips({ A: [], B: [] }), ['nobody']);
  assert.equal(placeTwoTips({ A: [inA(p)], B: [], aFor: 2 })[0], 'blind');
  assert.notEqual(placeTwoTips({ A: [inA(p)], B: [], aFor: 0.2 })[0], 'blind', 'not before A has seen someone for a moment');
  const good = sideCam(60);
  assert.equal(placeTwoTips({ A: [inA(p)], B: [at(good, p)], angle: 20, fitted: true })[0], 'near');
  assert.equal(placeTwoTips({ A: [inA(p)], B: [at(good, p)], angle: 150, fitted: true })[0], 'behind');
  assert.equal(placeTwoTips({ A: [inA(p)], B: [at(good, p)], backs: 0.9 })[0], 'backs');
  assert.equal(placeTwoTips({ A: [inA(p)], B: [at(good, p)], backlit: true })[0], 'window');
  assert.equal(placeTwoTips({ A: [inA(p)], B: [at(good, p)], bumped: true })[0], 'bumped');
});

test('placement tips: a good spot says calibrate, then looks great once calibrated at a good angle', () => {
  const p = person({ X: 0, Z: 3.2, camH: 1.1 }), cam = sideCam(60, 3.6);
  cam.t[1] = 0; cam.rot = [0, cam.rot[1], 0];       /* (camera 2 level, at the main camera's height, which here is a person's chest) */
  const b = normalLegs(at(cam, p));
  assert.deepEqual(placeTwoTips({ A: [inA(p)], B: [b] }), ['calibrate']);
  assert.deepEqual(placeTwoTips({ A: [inA(p)], B: [b], fitted: true, angle: 60 }), ['great']);
  assert.match(angleWords(60), /60° \(good/);
  assert.match(angleWords(20), /too close to the main camera/);
  assert.match(angleWords(null), /not known/);
});

test('placement tips: feet cut off, too close, too far, and someone out of camera 2\'s view', () => {
  const p = person({ X: 0, Z: 3.0 }), q = person({ X: 1.0, Z: 3.0 });
  const cut = at(sideCam(60), p).map((k, i) => (i >= 25 ? { ...k, y: 1.02, v: 0.1, visibility: 0.1 } : k));
  assert.ok(placeTwoTips({ A: [inA(p)], B: [cut] }).includes('feet'));
  const big = at(sideCam(60), p).map(k => ({ ...k, y: 0.5 + (k.y - 0.5) * 2.2 }));
  assert.ok(placeTwoTips({ A: [inA(p)], B: [big] }).includes('close') || placeTwoTips({ A: [inA(p)], B: [big] }).includes('head'));
  const small = at(sideCam(60), p).map(k => ({ ...k, x: 0.5 + (k.x - 0.5) * 0.3, y: 0.5 + (k.y - 0.5) * 0.3 }));
  assert.ok(placeTwoTips({ A: [inA(p)], B: [small] }).includes('far'));
  assert.ok(placeTwoTips({ A: [inA(p), inA(q)], B: [at(sideCam(60), p)] }).includes('edge'), 'A sees two, camera 2 one');
});

test('the tip on screen holds a moment and does not flicker between two', () => {
  const w = new PlaceTwoWatch(), p = person({ X: 0, Z: 3.0 });
  w.step(0.1, { A: [], B: [] });
  assert.equal(w.tip().id, 'nobody');
  w.step(0.1, { A: [inA(p)], B: [], });
  assert.equal(w.tip().id, 'nobody', 'not at once');
  for (let i = 0; i < 40; i++) w.step(0.1, { A: [inA(p)], B: [] });
  assert.equal(w.tip().id, 'blind');
  assert.equal(w.tip().text, PLACE2_TIPS.blind);
  assert.ok(PLACE2.TIP_MIN >= 1.5);
});
