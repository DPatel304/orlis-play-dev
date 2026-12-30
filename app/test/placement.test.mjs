import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PlacementWatch, measureBody, TIPS, PLACE } from '../src/tracking/placement.js';
import { pose } from '../src/tracking/pose.js';
import { forceSwitches, camPlace } from '../src/tracking/switches.js';
import { framingCheck, SETTLE, PLACE_WAIT, PLACE_MAX, GREAT_MIN } from '../src/ui/loading/framing-check.js';
import { markFramingShown } from '../src/toolbox/framing.js';
import * as rig from '../tools/playtest/rig.mjs';

/* Camera placement tips: synthetic bodies (the rig's) seen from a camera at a known height, tilt and distance (rig.cameraProject) must give the right tip,
   "Looks great!" must give none to fix, and nothing flickers over 10 s of noisy frames. */
const DT = 1 / 30;
const raiseBrain = { act(ctx, p, now){ for (const H of [p.L, p.R]) H.goal(p.shoulderOf(H === p.L ? 'l' : 'r').x, p.J.topY - p.armLen * 1.2, now); p.state = 'on'; } };
/* a world of one lineup seen from `cam`; frames(secs) gives each look's landmarks */
function look(lineup, cam, { seed = 1, jitter, raise = false } = {}){
  const w = rig.makeWorld(lineup, seed, { camera: cam, ...(jitter != null ? { jitter } : {}) });
  return () => { w.step(DT, raise ? raiseBrain : null, {}); return w.detect().map(d => ({ present: true, lm: d.lm })); };
}
/* what the watch says after `secs`, and every change of tip on the way */
function watch(lineup, cam, { secs = 8, raise = false, answer = null, jitter } = {}){
  const next = look(lineup, cam, { raise, jitter }), pw = new PlacementWatch(); pw.reset(answer);
  const log = []; let last = null;
  for (let i = 0; i < secs / DT; i++){
    pw.step(DT, next(), { raise });
    const id = pw.tip ? pw.tip.id : null;
    if (id !== last){ log.push({ t: i * DT, id }); last = id; }
  }
  return { pw, log, id: last };
}

const CASES = [
  /* name, lineup, camera, wanted tip, raise */
  ['adult, camera level and a good way back', '1a', { h: 1.2, tilt: 0, d: 3.2 }, 'great'],
  ['child, level', '1c', { h: 1.2, tilt: 0, d: 3.2 }, 'great'],
  ['a family of four, level', '4m', { h: 1.2, tilt: 0, d: 3.4 }, 'great'],
  ['the plain rig picture (no camera pose)', '1a', null, 'great'],
  ['a little high (on top of a TV), not steep', '1a', { h: 1.8, tilt: 10, d: 3 }, 'great'],
  ['adult, feet cut', '1a', { h: 1.2, tilt: 0, d: 2.4 }, 'feet'],
  ['child, feet cut', '1c', { h: 0.8, tilt: 0, d: 1.6 }, 'feet'],
  ['adult, hands raised past the top', '1a', { h: 0.8, tilt: 0, d: 2.5 }, 'hands', true],
  ['adult, hands raised past the top, everything else framed', '1a', { h: 0.8, tilt: -2, d: 2.7 }, 'hands', true],
  ['adult, hands raised and they fit', '1a', { h: 1.0, tilt: 0, d: 3.4 }, 'great', true],
  ['adult, camera high and steep', '1a', { h: 2.0, tilt: 20, d: 2.5 }, 'high'],
  ['child, camera high and steep', '1c', { h: 2.0, tilt: 20, d: 2.5 }, 'high'],
  ['adult, camera very low looking up', '1a', { h: 0.2, tilt: -15, d: 2.6 }, 'low'],
  ['adult, camera low and the head cut', '1a', { h: 0.3, tilt: -6, d: 2.2 }, 'low'],
  ['adult, too close (fits, over 85% of the picture)', '1a', { h: 0.9, tilt: 0, d: 2.3 }, 'close'],
  ['child, too far (under 30%)', '1c', { h: 1.2, tilt: 0, d: 6 }, 'far'],
  ['a family of four, too far', '4m', { h: 1.2, tilt: 0, d: 6.8 }, 'far']
];
for (const [name, lineup, cam, want, raise] of CASES){
  test(`placement: ${name} -> ${want}`, () => {
    const { id, log } = watch(lineup, cam, { raise: !!raise });
    assert.equal(id, want, JSON.stringify(log));
    assert.equal(log.length, 1, 'one tip, settled at once: ' + JSON.stringify(log));
    assert.ok(log[0].t < 3, 'within about 3 s');
  });
}

test('placement: a body at the side edge is told to move toward the middle', () => {
  const w = new rig.World([{ kind: 'adult', x: 0.06, h: 0.74, realM: 1.75 }], 3, {}), pw = new PlacementWatch();
  for (let i = 0; i < 8 / DT; i++){ w.step(DT, null, {}); pw.step(DT, w.detect().map(d => ({ present: true, lm: d.lm }))); }
  assert.equal(pw.tip.id, 'middle');
});

test('placement: no tip for an empty room, and none until a body has been seen for a second', () => {
  const pw = new PlacementWatch();
  for (let i = 0; i < 60; i++) pw.step(DT, [{ present: false, lm: null }]);
  assert.equal(pw.tip, null); assert.equal(pw.read(), null); assert.equal(pw.line(), null);
  const next = look('1a', { h: 1.2, tilt: 0, d: 3.2 });
  for (let i = 0; i < 20; i++) pw.step(DT, next());
  assert.equal(pw.tip, null, 'not judged in the first second');
});

test('placement: the estimate follows the real camera - high reads high, low reads low, the readout line says it', () => {
  const hi = watch('1a', { h: 2.0, tilt: 20, d: 2.5 }).pw, lo = watch('1a', { h: 0.2, tilt: -15, d: 2.6 }).pw, lv = watch('1a', { h: 1.2, tilt: 0, d: 3.2 }).pw;
  assert.equal(hi.cls, 'high'); assert.equal(lo.cls, 'low'); assert.equal(lv.cls, 'level');
  assert.ok(hi.S > PLACE.STEEP && lo.S < PLACE.LOW && Math.abs(lv.S) < PLACE.HIGH, [hi.S, lo.S, lv.S].join(' '));
  assert.match(hi.line(), /^camera: high, tilt down ~\d+°\?, feet ok, hands ok$/);
  assert.match(lo.line(), /^camera: low, tilt up ~\d+°\?, feet ok, hands ok$/);
  assert.match(lv.line(), /^camera: level, tilt ~\d+°\?, feet ok, hands ok$/);
  assert.match(watch('1a', { h: 1.2, tilt: 0, d: 2.4 }).pw.line(), /feet cut/);
  assert.match(watch('1a', { h: 0.8, tilt: 0, d: 2.5 }, { raise: true }).pw.line() || '', /^camera: /);
  assert.ok(hi.confident() && lv.confident());
  /* the legs shorten and heads grow as the camera goes up: a rising order of S */
  const S = [{ h: 0.2, tilt: -15, d: 2.6 }, { h: 1.2, tilt: 0, d: 3.2 }, { h: 1.8, tilt: 10, d: 3 }, { h: 2.0, tilt: 20, d: 2.5 }].map(c => watch('1a', c).pw.S);
  assert.deepEqual([...S].sort((a, b) => a - b), S);
});

test('placement: where the owner says the camera is nudges a close call (and a close call is not confident)', () => {
  const cam = { h: 1.8, tilt: 10, d: 3 };
  const none = watch('1a', cam).pw, top = watch('1a', cam, { answer: 'top' }).pw, below = watch('1a', cam, { answer: 'below' }).pw;
  assert.ok(!none.confident(), 'a close call: ask where the camera is');
  assert.equal(none.cls, 'level'); assert.equal(top.cls, 'high'); assert.equal(below.cls, 'level');
  assert.ok(top.S > none.S && below.S < none.S);
  assert.match(top.line(), /\(you said: top\)/);
});

test('placement: no flicker over 10 s of noisy frames (jitter 2.5x, bodies walking about), in every case', () => {
  for (const [name, lineup, cam, want, raise] of CASES){
    const w = rig.makeWorld(lineup, 7, { camera: cam, jitter: 0.0045 }), pw = new PlacementWatch();
    const walk = { act(ctx, p, now){ const home = p.mem.home ??= p.sx; p.walkTo(home + 0.02 * Math.sin(now * 0.7)); if (raise) raiseBrain.act(ctx, p, now); } };
    const log = []; let last = null;
    for (let i = 0; i < 14 / DT; i++){
      w.step(DT, walk, {}); pw.step(DT, w.detect().map(d => ({ present: true, lm: d.lm })), { raise: !!raise });
      const id = pw.tip ? pw.tip.id : null;
      if (id !== last){ log.push({ t: +(i * DT).toFixed(1), id }); last = id; }
    }
    const settled = log.filter(e => e.t >= 3);
    assert.equal(settled.length, 0, `${name}: tip changed after 3 s: ${JSON.stringify(log)}`);
    assert.equal(last, want, `${name}: ${JSON.stringify(log)}`);
  }
});

test('placement: a tip stays up at least 2.5 s and a new one must hold for a moment, however fast the picture changes', () => {
  const a = look('1a', { h: 1.2, tilt: 0, d: 3.2 }), b = look('1a', { h: 1.2, tilt: 0, d: 2.4 }), pw = new PlacementWatch();
  const log = []; let last = null;
  for (let i = 0; i < 30 / DT; i++){
    const sec = i * DT, feed = Math.floor(sec / 1.0) % 2 ? b : a;      /* great, feet cut, great, ... every second */
    const people = feed();
    pw.step(DT, people);
    const id = pw.tip ? pw.tip.id : null;
    if (id !== last){ log.push({ t: sec, id }); last = id; }
  }
  for (let i = 1; i < log.length; i++) assert.ok(log[i].t - log[i - 1].t >= PLACE.TIP_MIN - 1e-6, `tip ${log[i - 1].id} shown ${(log[i].t - log[i - 1].t).toFixed(2)} s: ${JSON.stringify(log)}`);
  /* and a second of the other picture is not enough to bring its tip up */
  const p2 = new PlacementWatch(), a2 = look('1a', { h: 1.2, tilt: 0, d: 3.2 }), b2 = look('1a', { h: 1.2, tilt: 0, d: 2.4 });
  for (let i = 0; i < 5 / DT; i++) p2.step(DT, a2());
  assert.equal(p2.tip.id, 'great');
  for (let i = 0; i < 0.4 / DT; i++) p2.step(DT, b2());
  assert.equal(p2.tip.id, 'great', 'a blink of feet cut is ignored');
});

test('placement: the tips are the plain words that were asked for', () => {
  assert.equal(TIPS.feet, 'Feet cut off: step back a little, or tilt the camera down.');
  assert.equal(TIPS.hands, 'Raised hands are cut off: step back, or tilt the camera up a little.');
  assert.equal(TIPS.high, 'Camera is high: tilt it down a little and stand a bit further back.');
  assert.equal(TIPS.low, 'Camera is low: tilt it up a little, or move it higher.');
  assert.equal(TIPS.middle, 'Move toward the middle'); assert.equal(TIPS.close, 'Too close: take a step back');
  assert.equal(TIPS.far, 'A bit far: take a step forward'); assert.equal(TIPS.great, 'Looks great!');
});

test('placement: measuring a body costs well under a millisecond', () => {
  const next = look('4m', { h: 1.2, tilt: 0, d: 3.4 }), pw = new PlacementWatch(), frames = Array.from({ length: 300 }, next);
  for (let i = 0; i < 50; i++) pw.step(DT, frames[i]);
  const t0 = performance.now();
  for (let r = 0; r < 20; r++) for (const f of frames) pw.step(DT, f);
  const ms = (performance.now() - t0) / (20 * frames.length);
  assert.ok(ms < 0.3, `${ms.toFixed(4)} ms per look for four bodies`);
});

/* ---------- the rig ---------- */
test('rig: with no camera pose the picture is exactly as it was; a camera of the plain picture\'s own pose gives it back', () => {
  const h = createHash('sha256');
  for (const [lineup, seed] of [['4m+s', 5], ['2m', 9], ['1c', 2], ['4m+sp', 4], ['1a', 7]]){
    const world = rig.makeWorld(lineup, seed, {});
    const brain = { act(ctx, p, now){ const home = p.mem.home ??= p.sx; p.walkTo(Math.floor(now / 6) % 2 ? 1 - home : home); } };
    for (let i = 0; i < 600; i++){ world.step(1 / 30, brain, {}); h.update(JSON.stringify(world.detect().map(d => d.lm))); }
  }
  /* the hash of this run, taken before the camera pose was added to the rig */
  assert.equal(h.digest('hex'), '715b657a8d748113224330fde2b2bfac6075e0573f84644c5c1830aca2648621');
  const a = rig.makeWorld('2m', 4, { jitter: 0 }), b = rig.makeWorld('2m', 4, { jitter: 0, camera: {} });
  for (let i = 0; i < 90; i++){ a.step(DT, null, {}); b.step(DT, null, {}); }
  const A = a.detect(), B = b.detect();
  A.forEach((d, i) => d.lm.forEach((k, j) => { assert.ok(Math.abs(k.x - B[i].lm[j].x) < 1e-9 && Math.abs(k.y - B[i].lm[j].y) < 1e-9); }));
});

test('rig: a camera high and tilted down shortens the legs and makes the head bigger; low and tilted up does the opposite', () => {
  const ratio = (cam) => { const lm = rig.makeWorld('1a', 1, { jitter: 0, camera: cam }).detect()[0].lm, m = measureBody(lm); return { legs: m.legs, head: m.head }; };
  const lv = ratio({ h: 1.2, tilt: 0, d: 3.2 }), hi = ratio({ h: 2.0, tilt: 20, d: 2.5 }), lo = ratio({ h: 0.2, tilt: -15, d: 2.6 });
  assert.ok(hi.legs < lv.legs && lv.legs < lo.legs, [hi.legs, lv.legs, lo.legs].join(' '));
  assert.ok(hi.head > lv.head && lv.head > lo.head, [hi.head, lv.head, lo.head].join(' '));
});

/* ---------- the camera check ---------- */
function mount(){ if (!document.getElementById('ui')){ const u = document.createElement('div'); u.id = 'ui'; document.body.appendChild(u); } }
function check(lineup, cam, { on = true, owner = false, answer, first = false, raise = false } = {}){
  mount();
  if (!first) markFramingShown();
  rig.resetPose(pose); pose.cap = 4;
  forceSwitches({ placement: on, ...(answer !== undefined ? { camplace: answer } : {}) });
  const next = look(lineup, cam, { raise });
  let done = 0, t = 0; const log = [];
  const c = framingCheck({ onDone: () => { done++; }, players: 1, owner: () => owner });
  const seat = () => { const f = next(); f.forEach((p, i) => { pose.players[i].present = true; pose.players[i].lm = p.lm; }); };
  const say = () => { const e = document.querySelector('.frmsay'); return e ? e.textContent : null; };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++){ seat(); c.tick(DT); t += DT; const s = say(); if (!log.length || log[log.length - 1].s !== s) log.push({ t, s }); if (done) break; } };
  return { c, run, say, done: () => done, log, t: () => t, end(){ c.leave(); forceSwitches(null); for (const p of pose.players){ p.present = false; p.lm = null; } } };
}

test('camera check: framed and fine, the switch off, it finishes at once as before', () => {
  const k = check('1a', { h: 1.2, tilt: 0, d: 3.2 }, { on: false });
  k.run(SETTLE + 0.3);
  assert.equal(k.done(), 1);
  k.end();
});

test('camera check: framed on a good camera, "Looks great!" shows for a moment, then on', () => {
  const k = check('1a', { h: 1.2, tilt: 0, d: 3.2 });
  k.run(SETTLE + 0.3); assert.equal(k.done(), 0, 'still looking');
  k.run(PLACE_WAIT + 0.6); assert.equal(k.say(), TIPS.great); assert.equal(k.done(), 0);
  k.run(GREAT_MIN + 0.5); assert.equal(k.done(), 1);
  k.end();
});

test('camera check: a high steep camera shows its tip for at least 2.5 s, clear of the figure, then goes on', () => {
  const k = check('1a', { h: 2.0, tilt: 20, d: 2.5 });
  k.run(SETTLE + PLACE_WAIT + 1.0);
  assert.equal(k.say(), TIPS.high); assert.equal(k.done(), 0);
  const card = document.querySelector('.frmcard'); assert.ok(card.style.left !== '' && card.style.top !== '', 'placed by placeCard');
  const t0 = k.t();
  k.run(2.4); assert.equal(k.say(), TIPS.high); assert.equal(k.done(), 0);
  k.run(PLACE_MAX + 1); assert.equal(k.done(), 1, 'it advises, it never holds the game up for good');
  assert.ok(k.t() - t0 > 2.4);
  k.end();
});

test('camera check: when someone is cut off the better words replace the plain ones', () => {
  const k = check('1a', { h: 1.2, tilt: 0, d: 2.4 });
  k.run(SETTLE + 1.5); assert.equal(k.say(), TIPS.feet); assert.equal(k.done(), 0);
  k.end();
  const o = check('1a', { h: 1.2, tilt: 0, d: 2.4 }, { on: false });
  o.run(SETTLE + 1.5); assert.ok(o.say() && o.say() !== TIPS.feet, 'off: the old words (' + o.say() + ')');
  o.end();
});

test('camera check: raised hands cut at the top are told during "raise your hands"', () => {
  const k = check('1a', { h: 0.8, tilt: -2, d: 2.7 }, { raise: true });
  k.run(SETTLE + PLACE_WAIT + 3);
  assert.equal(k.say(), TIPS.hands, JSON.stringify(k.log));
  k.end();
});

test('camera check: a close call asks the owner where the camera is, once; the answer is kept; others are never asked', () => {
  const cam = { h: 1.8, tilt: 10, d: 3 };
  const guest = check('1a', cam, { owner: false });
  guest.run(SETTLE + PLACE_WAIT + 1); assert.ok(!document.querySelector('.frmask'), 'not the owner: no question');
  guest.end();
  const k = check('1a', cam, { owner: true, answer: null });
  k.run(SETTLE + PLACE_WAIT + 0.5);
  assert.equal(k.say(), "Where's your camera?");
  const btns = [...document.querySelector('.frmask').children]; assert.deepEqual(btns.map(b => /lbl">([^<]*)</.exec(b.innerHTML)[1]), ['On top of the TV', 'Below the TV', 'Somewhere else']);
  btns[0].dispatchEvent(new CustomEvent('pick'));
  assert.equal(camPlace(), 'top'); assert.equal(document.querySelector('.frmask').classList.contains('hide'), true);
  k.run(2); assert.notEqual(k.say(), "Where's your camera?");
  k.end();
  const again = check('1a', cam, { owner: true, answer: 'top' });
  again.run(SETTLE + PLACE_WAIT + 1); assert.notEqual(again.say(), "Where's your camera?", 'asked once');
  again.end();
  /* confident detection: no question */
  const sure = check('1a', { h: 2.0, tilt: 20, d: 2.5 }, { owner: true, answer: null });
  sure.run(SETTLE + PLACE_WAIT + 1); assert.notEqual(sure.say(), "Where's your camera?");
  sure.end();
  /* nobody answers: it goes on by itself */
  const idle = check('1a', cam, { owner: true, answer: null });
  idle.run(SETTLE + PLACE_WAIT + 0.5); assert.equal(idle.say(), "Where's your camera?");
  idle.run(10); assert.notEqual(idle.say(), "Where's your camera?");
  idle.end();
});
