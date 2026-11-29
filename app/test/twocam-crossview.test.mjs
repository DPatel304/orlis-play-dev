import test from 'node:test';
import assert from 'node:assert/strict';
import { TwoCam, matchPeople, pairCost, M, HEALTH } from '../src/tracking/crossview.js';
import { defaultCalibration, projectA, rotMat } from '../src/tracking/stereo.js';
import { person, seen, lcg, TRUE, ALL } from './harness/twocam-synth.mjs';

const mem = () => ({ v: null, getItem(){ return this.v; }, setItem(k, v){ this.v = v; }, removeItem(){ this.v = null; } });
const trueCal = () => ({ ...TRUE, t: TRUE.t.slice(), fitted: true });
const mk = (cal = trueCal()) => new TwoCam({ cal, storage: mem() });
const hip = (lm) => ({ x: (lm[23].x + lm[24].x) / 2, y: (lm[23].y + lm[24].y) / 2 });
const A = 16 / 9, apart = (a, b) => Math.hypot((a.x - b.x) * A, a.y - b.y);

/* one pair of looks at time t (ms): B's a few ms before A's, as the schedule makes them */
function look(tc, as, bs, t, opts = {}){
  if (bs){ tc.frame('B', t - 8); tc.onLook('B', bs, t - 8); }
  if (as){ tc.frame('A', t); tc.onLook('A', as, t); }
  return tc.combine(t, opts);
}
const STEP = 1000 / 30;

test('people are matched across the two views by where their joints say they are, whatever order they come in', () => {
  const ps = [person({ X: -0.9, Z: 3.0, tag: 0 }), person({ X: 0.2, Z: 3.4, h: 1.2, tag: 1 }), person({ X: 1.0, Z: 2.8, tag: 2 })];
  const rng = lcg(5);
  const as = ps.map(p => seen(p, 'A', TRUE, { sigma: 0.002, rng })), bs = ps.map(p => seen(p, 'B', TRUE, { sigma: 0.002, rng }));
  const ctx = { cal: trueCal(), R: rotMat(TRUE.rot) };
  for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]){
    const m = matchPeople(as, order.map(i => bs[i]), ctx);
    assert.equal(m.pairs.length, 3);
    for (const p of m.pairs) assert.equal(as[p.i].tag, order.map(i => bs[i])[p.j].tag, 'the same person');
  }
});

test('two people of one build side by side cannot swap partners: the depth the pair gives has to fit the body\'s size', () => {
  const ps = [person({ X: -0.45, Z: 3.0, tag: 0 }), person({ X: 0.45, Z: 3.0, tag: 1 })];
  const as = ps.map(p => seen(p, 'A')), bs = ps.map(p => seen(p, 'B'));
  const ctx = { cal: trueCal(), R: rotMat(TRUE.rot) };
  const right = pairCost(as[0], bs[0], ctx), wrong = pairCost(as[0], bs[1], ctx);
  assert.ok(right.cost < 1 && (wrong == null || wrong.cost > M.GATE), `right ${right.cost}, wrong ${wrong && wrong.cost}`);
  const m = matchPeople(as, bs, ctx);
  assert.deepEqual(m.pairs.map(p => [p.i, p.j]).sort(), [[0, 0], [1, 1]]);
});

test('a band colour seen by both cameras on the same body is a reason to pair them; different colours are a reason not to', () => {
  const p = person({ X: 0, Z: 3 }), as = seen(p, 'A'), bs = seen(p, 'B'), ctx = { cal: trueCal(), R: rotMat(TRUE.rot) };
  const none = pairCost(as, bs, ctx).cost;
  const yes = pairCost(as, bs, { ...ctx, bandsA: new Set([1]), bandsB: new Set([1]) }).cost;
  const no = pairCost(as, bs, { ...ctx, bandsA: new Set([1]), bandsB: new Set([2]) }).cost;
  assert.ok(yes < none && none < no, `${yes} < ${none} < ${no}`);
  assert.ok(Math.abs((none - yes) - M.BAND_YES) < 1e-9 && Math.abs((no - none) - M.BAND_NO) < 1e-9);
  /* a body wearing the same band in both views is paired over geometry that is a little off */
  const ps = [person({ X: -0.4, Z: 3.0, tag: 0 }), person({ X: 0.4, Z: 3.0, tag: 1 })], a2 = ps.map(q => seen(q, 'A')), b2 = ps.map(q => seen(q, 'B'));
  const m = matchPeople(a2, b2, { ...ctx, bandsOf: (side, i) => new Set([i]) });
  assert.deepEqual(m.pairs.map(q => [q.i, q.j]).sort(), [[0, 0], [1, 1]]);
});

test('a joint A cannot see is filled in from B, mapped into A\'s picture; what A sees clearly stays', () => {
  const tc = mk(), p = person({ X: 0.1, Z: 3.1 }), rng = lcg(11);
  const right = new Set([14, 16, 18, 20, 22, 26, 28]);           /* the right arm and leg are behind something, for A */
  let out;
  for (let k = 0; k < 6; k++) out = look(tc, [seen(p, 'A', TRUE, { sigma: 0.002, rng, hidden: right })], [seen(p, 'B', TRUE, { sigma: 0.002, rng })], 1000 + k * STEP);
  assert.equal(out.people.length, 1);
  const truth = seen(p, 'A'), got = out.people[0];
  for (const i of right){
    assert.ok(got[i].v >= 0.5, `joint ${i} is believed again`);
    assert.ok(Math.hypot((got[i].x - truth[i].x) * A, got[i].y - truth[i].y) < 0.012, `joint ${i} is where it is: ${Math.hypot((got[i].x - truth[i].x) * A, got[i].y - truth[i].y)}`);
  }
  for (const i of [0, 11, 12, 15, 23, 24]) assert.ok(Math.hypot((got[i].x - truth[i].x) * A, got[i].y - truth[i].y) < 0.01, 'what A sees clearly is where it was');
  assert.ok(out.info.filled >= right.size);
  /* the same look with A seeing everything gives nothing to fill */
  const full = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 1500);
  assert.equal(full.info.filled, 0);
});

test('a joint A is sure of but B clearly surer puts elsewhere (a guessed hidden limb) is B\'s; two equally sure views leave A\'s', () => {
  const tc = mk(), p = person({ X: 0.1, Z: 3.1 }), rng = lcg(14), truth = seen(p, 'A');
  const wrongArm = (a, v) => { for (const i of [14, 16]){ a[i] = { ...a[i], x: a[i].x - 0.06, y: a[i].y + 0.05, v, visibility: v }; } return a; };
  let out;
  for (let k = 0; k < 6; k++) out = look(tc, [wrongArm(seen(p, "A", TRUE, { rng }), 0.75)], [seen(p, "B", TRUE, { rng })], 1000 + k * STEP);
  assert.ok(Math.hypot((out.people[0][16].x - truth[16].x) * A, out.people[0][16].y - truth[16].y) < 0.012, 'B was believed over the guess');
  const tc2 = mk();
  for (let k = 0; k < 6; k++){ const b = seen(p, 'B', TRUE, { rng }); for (const i of [14, 16]) b[i].v = b[i].visibility = 0.8; out = look(tc2, [wrongArm(seen(p, 'A', TRUE, { rng }), 0.8)], [b], 1000 + k * STEP); }
  assert.ok(Math.hypot((out.people[0][16].x - truth[16].x) * A, out.people[0][16].y - truth[16].y) > 0.05, 'no better reason to believe B: A stands');
});

test('a wrist both cameras see is steadier than A alone (what A shakes by, B does not)', () => {
  const p = person({ X: 0.0, Z: 3.0, raise: 0 }), truth = seen(p, 'A'), tc = mk(), rng = lcg(21);
  let eA = 0, eF = 0, n = 0;
  for (let k = 0; k < 300; k++){
    const a = seen(p, 'A', TRUE, { sigma: 0.003, rng }), b = seen(p, 'B', TRUE, { sigma: 0.003, rng });
    const out = look(tc, [a], [b], 1000 + k * STEP).people[0];
    if (k < 30) continue;
    for (const i of [15, 16]){ eA += (a[i].x - truth[i].x) ** 2 + (a[i].y - truth[i].y) ** 2; eF += (out[i].x - truth[i].x) ** 2 + (out[i].y - truth[i].y) ** 2; n++; }
  }
  assert.ok(Math.sqrt(eF / n) < Math.sqrt(eA / n) * 0.95, `fused ${Math.sqrt(eF / n)} against A alone ${Math.sqrt(eA / n)}`);
});

test('a joint that is moving is not pulled back by B\'s older picture', () => {
  const tc = mk(), rng = lcg(2);
  let prev = null, worst = 0;
  for (let k = 0; k < 60; k++){
    const p = person({ X: 0, Z: 3, raise: 1, wave: Math.sin(k * 0.5) }), a = seen(p, 'A', TRUE, { rng }), t = 1000 + k * STEP;
    /* B's picture is from one look earlier */
    const pb = person({ X: 0, Z: 3, raise: 1, wave: Math.sin((k - 1) * 0.5) });
    const out = look(tc, [a], [seen(pb, 'B', TRUE, { rng })], t).people[0];
    if (k > 20) worst = Math.max(worst, Math.hypot((out[16].x - a[16].x) * A, out[16].y - a[16].y));
    prev = a;
  }
  assert.ok(worst < 0.004, 'the fused wrist stays with A while it moves: ' + worst);
});

test('a body only B sees (a child behind a grown-up) is added once it has been seen steadily, at the depth it last had', () => {
  const tc = mk(), rng = lcg(4);
  const adult = person({ X: 0.0, Z: 3.0, tag: 0 }), child = person({ X: 0.04, Z: 4.0, h: 1.2, tag: 1 });
  const aAdult = () => seen(adult, 'A', TRUE, { rng });
  /* first both are in both pictures, so the child's depth is known */
  let out;
  for (let k = 0; k < 8; k++) out = look(tc, [aAdult(), seen(child, 'A', TRUE, { rng })], [seen(adult, 'B', TRUE, { rng }), seen(child, 'B', TRUE, { rng })], 1000 + k * STEP);
  assert.equal(out.people.length, 2);
  /* then the grown-up hides the child from A: A reports only the grown-up */
  const sizes = [];
  for (let k = 0; k < 12; k++){
    out = look(tc, [aAdult()], [seen(adult, 'B', TRUE, { rng }), seen(child, 'B', TRUE, { rng })], 2000 + k * STEP);
    sizes.push(out.people.length);
  }
  assert.equal(out.people.length, 2, 'the child is still a body: ' + sizes);
  const real = seen(child, 'A'), added = out.people.find(lm => lm.tag === 1);
  assert.ok(added.fromB, 'it came from B');
  assert.ok(apart(hip(added), hip(real)) < 0.03, 'in A\'s picture, where the child really is: ' + apart(hip(added), hip(real)));
  assert.ok(added.depthInfo && Math.abs(added.depthInfo.z - 4.0) < 0.3, 'at about its depth');
  assert.ok(added[0].v > 0.5 && added[0].v < 0.95, 'believed, but less than a body A sees');
});

test('a body only B reports is not added on its first looks, and not when it is just A\'s own body that did not pair', () => {
  const tc = mk(), rng = lcg(8), p0 = person({ X: -0.5, Z: 3, tag: 0 }), p1 = person({ X: 0.6, Z: 3.2, tag: 1 });
  const a = [seen(p0, 'A', TRUE, { rng })], b = () => [seen(p0, 'B', TRUE, { rng }), seen(p1, 'B', TRUE, { rng })];
  const counts = [];
  for (let k = 0; k < 6; k++) counts.push(look(tc, a, b(), 1000 + k * STEP).people.length);
  assert.deepEqual(counts.slice(0, 2), [1, 1], 'not at once: ' + counts);
  assert.equal(counts[5], 2);
  /* a B body right on top of an A body that found no partner (a layout that does not fit that body) is the same body, not a second one */
  const tc2 = mk(), q = person({ X: 0.2, Z: 3, tag: 5 });
  const shifted = seen(q, 'B', TRUE, { rng }).map(k => ({ ...k, y: k.y + 0.12 }));        /* B's idea of the body is far off: no pair */
  let out;
  for (let k = 0; k < 8; k++) out = look(tc2, [seen(q, 'A', TRUE, { rng })], [shifted.map(k => ({ ...k }))], 1000 + k * STEP);
  assert.equal(out.people.length, 1);
});

test('each body carries how far away it is, and how far forward its hands are (for later; no game reads it)', () => {
  const tc = mk(), rng = lcg(6), p = person({ X: 0.2, Z: 3.3, raise: 1 });
  let out;
  for (let k = 0; k < 10; k++) out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 1000 + k * STEP);
  const d = out.people[0].depthInfo;
  assert.ok(d && Math.abs(d.z - 3.3) < 0.2, 'depth ' + (d && d.z));
  assert.ok(d.hands[1] > 0.08 && d.hands[1] < 0.3, 'the raised right hand is about 15 cm forward: ' + d.hands[1]);
  assert.ok(Math.abs(d.hands[0]) < 0.1, 'the other hand is not');
});

/* ---------------- the fallback ---------------- */
test('B stops (unplugged, frozen): A alone with a note, with nothing broken; B back: the pair again', () => {
  const tc = mk(), p = person({ X: 0, Z: 3 }), rng = lcg(3);
  let out;
  for (let k = 0; k < 10; k++) out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 1000 + k * STEP);
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.pairs, 1);
  /* B's pictures stop; A's go on for two seconds */
  const as = [];
  for (let k = 0; k < 70; k++){ const a = [seen(p, 'A', TRUE, { rng })]; as.push(a); out = look(tc, a, null, 1500 + k * STEP); }
  assert.equal(out.info.status, 'b-lost');
  assert.match(out.info.note, /camera B stopped.*camera A alone/);
  assert.equal(out.people, as[as.length - 1], 'exactly what A gave');
  assert.ok(tc.readout(3800).note.includes('camera A alone'));
  /* B comes back */
  for (let k = 0; k < 4; k++) out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 4000 + k * STEP);
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.pairs, 1); assert.equal(tc.note, '');
});

test('B fails (its model throws, its stream ends): the same', () => {
  const tc = mk(), p = person({ X: 0, Z: 3 });
  look(tc, [seen(p, 'A')], [seen(p, 'B')], 1000);
  tc.fail('B', 1100, 'model');
  const out = look(tc, [seen(p, 'A')], null, 1200);
  assert.equal(out.info.status, 'b-lost'); assert.equal(out.people.length, 1);
});

test('A fails: B is the main camera, and A comes back as the main camera when it does', () => {
  const tc = mk(), p = person({ X: 0, Z: 3 }), rng = lcg(3);
  let out;
  for (let k = 0; k < 10; k++) out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 1000 + k * STEP);
  const bs = [];
  for (let k = 0; k < 70; k++){ const b = [seen(p, 'B', TRUE, { rng })]; bs.push(b); out = look(tc, null, b, 1500 + k * STEP); }
  assert.equal(out.info.status, 'a-lost'); assert.equal(out.info.main, 'B');
  assert.equal(out.people, bs[bs.length - 1], 'B\'s own picture is the game\'s');
  assert.match(tc.note, /camera B is the main camera/);
  for (let k = 0; k < 4; k++) out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 4000 + k * STEP);
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.main, 'A');
});

test('the views disagree (B was knocked): A alone, saying so; and the walk-around step puts it right', () => {
  /* the layout says parallel; B has been knocked: tipped down a few degrees and turned about its view */
  const knocked = { ...TRUE, rot: [0.1, 0.12, 0.05], t: [1.0, 0.0, -0.1] };
  const tc = mk({ ...defaultCalibration(1), fitted: false });
  const rng = lcg(13);
  const ps = [person({ X: -0.7, Z: 3.0, tag: 0 }), person({ X: 0.6, Z: 3.6, tag: 1 })];
  let out, t = 1000, said = null;
  for (let k = 0; k < 160; k++){ t += STEP; out = look(tc, ps.map(p => seen(p, 'A', knocked, { rng, sigma: 0.002 })), ps.map(p => seen(p, 'B', knocked, { rng, sigma: 0.002 })), t); if (out.info.status === 'disagree' && !said) said = k; }
  assert.equal(out.info.status, 'disagree', 'said so');
  assert.ok(said * STEP / 1000 >= HEALTH.DISAGREE_MS / 1000 - 0.2, 'not at once: ' + said);
  assert.match(out.info.note, /views disagree/);
  assert.equal(out.people.length, 2, 'A\'s own people');
  /* the owner walks around and waves for 20 s */
  tc.startCalibration(t, 20);
  const r = lcg(31);
  for (let k = 0; k < 20 * 30 + 5 && tc.run; k++){
    t += STEP;
    const w = person({ X: Math.sin(k / 70) * 1.0, Z: 3.3 + Math.sin(k / 53) * 0.8, raise: 1, wave: Math.sin(k / 3), tag: 9 });
    tc.plan(t, { A: true, B: true });
    look(tc, [seen(w, 'A', knocked, { rng: r, sigma: 0.002 })], [seen(w, 'B', knocked, { rng: r, sigma: 0.002 })], t);
  }
  const rep = tc.lastRun;
  assert.ok(rep && rep.ok, 'calibrated: ' + JSON.stringify(rep));
  assert.ok(rep.rms < 0.004 && rep.rms0 > 0.01, `error ${rep.rms0} -> ${rep.rms}`);
  assert.ok(tc.cal.fitted && tc.status === 'ok');
  for (let k = 0; k < 20; k++){ t += STEP; out = look(tc, ps.map(p => seen(p, 'A', knocked, { rng, sigma: 0.002 })), ps.map(p => seen(p, 'B', knocked, { rng, sigma: 0.002 })), t); }
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.pairs, 2);
});

test('the walk-around step says what went wrong when B sees something else, or too little', () => {
  const tc = mk({ ...defaultCalibration(1), fitted: false }), rng = lcg(2);
  tc.startCalibration(1000, 2);
  let t = 1000;
  for (let k = 0; k < 90; k++){ t += STEP; tc.plan(t, { A: true, B: true }); look(tc, [seen(person({ X: 0, Z: 3 }), 'A', TRUE, { rng })], [], t); }
  assert.ok(tc.lastRun && !tc.lastRun.ok);
  assert.match(tc.lastRun.reason, /did not see the same person/);
  assert.equal(tc.status === 'ok' || tc.status === 'blind' || tc.status === 'disagree', true);
});

test('B cannot see the play area: A alone, with a note', () => {
  const tc = mk(), p = person({ X: 0, Z: 3 }), rng = lcg(3);
  let out, t = 1000;
  for (let k = 0; k < 10; k++){ t += STEP; out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], t); }
  for (let k = 0; k < 160; k++){ t += STEP; out = look(tc, [seen(p, 'A', TRUE, { rng })], [], t); }
  assert.equal(out.info.status, 'blind');
  assert.match(out.info.note, /cannot see the play area/);
  assert.equal(out.people.length, 1);
  assert.equal(tc.sched.parked, true, 'B is looked at only now and then while it sees nothing');
  assert.ok(tc.sched.rates().B <= 2);
  /* B sees them again: back */
  for (let k = 0; k < 6; k++){ t += STEP; out = look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], t); }
  assert.equal(out.info.status, 'ok'); assert.equal(tc.sched.parked, false);
});

test('slow refinement during play pulls a layout that has drifted back toward the pictures, and keeps it', () => {
  const store = mem(), drift = { ...TRUE, t: TRUE.t.slice(), rot: [TRUE.rot[0] + 0.012, TRUE.rot[1] - 0.02, TRUE.rot[2]], fitted: true, rms: 0.003 };
  const tc = new TwoCam({ cal: drift, storage: store }), rng = lcg(17);
  let t = 1000, early = [], late = [];
  for (let k = 0; k < 900; k++){
    t += STEP;
    const ps = [person({ X: Math.sin(k / 80) * 1.0, Z: 3.0 + Math.cos(k / 90) * 0.7, tag: 0 }), person({ X: -Math.sin(k / 110) * 0.9, Z: 3.6, h: 1.3, tag: 1 })];
    const out = look(tc, ps.map(p => seen(p, 'A', TRUE, { rng, sigma: 0.002 })), ps.map(p => seen(p, 'B', TRUE, { rng, sigma: 0.002 })), t);
    if (out.info.err != null){ (k < 120 ? early : k > 760 ? late : []).push(out.info.err); }
  }
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  assert.ok(med(late) < med(early) * 0.8, `error ${med(early)} -> ${med(late)}`);
  assert.ok(tc.refines >= 1);
  tc._save(t + 60000, true);
  assert.ok(store.v && JSON.parse(store.v).fitted, 'kept on this PC');
  tc.resetCal(t); assert.equal(store.v, null); assert.equal(tc.cal.fitted, false);
});

test('Swap A and B turns the layout round and the pictures with it', () => {
  const tc = mk(), p = person({ X: 0, Z: 3 }), rng = lcg(3);
  for (let k = 0; k < 6; k++) look(tc, [seen(p, 'A', TRUE, { rng })], [seen(p, 'B', TRUE, { rng })], 1000 + k * STEP);
  tc.swap(2000);
  assert.ok(tc.cal.t[0] < -0.9, 'A is on the left of B now');
  /* the cameras' pictures are swapped too: what was B's is A's */
  let out;
  for (let k = 0; k < 6; k++) out = look(tc, [seen(p, 'B', TRUE, { rng })], [seen(p, 'A', TRUE, { rng })], 3000 + k * STEP);
  assert.equal(out.info.status, 'ok'); assert.equal(out.info.pairs, 1);
  assert.ok(out.info.err < 0.005);
});

test('the readout says the mode, the looks a second and the calibration', () => {
  const tc = mk();
  tc.sched.update(0, { scene: { hard: false, easy: false } });
  const r = tc.readout(0), l = tc.line(0);
  assert.equal(r.mode, 'default'); assert.equal(r.calibration.fitted, true);
  assert.match(l[0], /two cameras: default, A \d+\/s, B \d+\/s \(1\.5x one camera\)/);
  assert.match(l[1], /calibrated/);
  assert.ok(mk(defaultCalibration(1)).line(0)[1].includes('not calibrated'));
});
