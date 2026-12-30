/* The juice toolkit (src/toolbox/juice.js): easing endpoints, the jump's squash cycle, the particle pools, hit-stop limits, the shake, idle life by seed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as J from '../src/toolbox/juice.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test('every easing curve starts at 0 and ends at 1, and is never linear', () => {
  for (const f of [J.easeOutQuad, J.easeOutCubic, J.easeInOutCubic, J.easeOutBack, J.easeOutElastic]){
    near(f(0), 0); near(f(1), 1);
    assert.ok(Math.abs(f(0.25) - 0.25) > 0.01, f.name + ' is linear at 0.25');
  }
  assert.ok(J.easeOutBack(0.7) > 1, 'back overshoots');
  const over = Math.max(...Array.from({ length: 100 }, (_, i) => J.easeOutElastic(i / 99)));
  assert.ok(over > 1.05 && over < 1.15, 'the elastic is gentle: ' + over);
  near(J.boing(0), 0); near(J.boing(0.38), 1); assert.ok(J.boing(0.2) > 1, 'boing overshoots');
});

test('a spring settles on its target, and a tween manager runs and frees tweens', () => {
  const s = J.spring(170, 14).to(1); for (let i = 0; i < 240; i++) s.step(1 / 60);
  near(s.x, 1, 1e-2); assert.ok(s.settled);
  const big = J.spring(300, 2).to(1); for (let i = 0; i < 600; i++) big.step(0.1); assert.ok(Number.isFinite(big.x), 'stable at a big dt');
  const tw = J.createTweens(); let v = -1, done = 0;
  tw.add({ from: 0, to: 10, dur: 0.5, onUpdate: (x) => { v = x; }, onDone: () => done++ });
  for (let i = 0; i < 40; i++) tw.step(1 / 60);
  near(v, 10); assert.equal(done, 1); assert.equal(tw.count, 0);
});

test('the jump cycle is continuous, starts and ends neutral, keeps its volume about the same', () => {
  for (const air of [0.3, 0.5, 0.7, 1.1]){
    const o = { sx: 1, sy: 1, dy: 0 }; let prev = null, worst = 0, lo = 9, hi = 0;
    J.jumpPose(0, air, o); near(o.sx, 1); near(o.sy, 1); near(o.dy, 0);
    for (let t = 0; t <= air + 0.6; t += 1 / 240){
      J.jumpPose(t, air, o);
      if (prev) worst = Math.max(worst, Math.abs(o.sx - prev[0]), Math.abs(o.sy - prev[1]), Math.abs(o.dy - prev[2]) * 4);
      prev = [o.sx, o.sy, o.dy]; lo = Math.min(lo, o.sy); hi = Math.max(hi, o.sy);
      assert.ok(o.sx * o.sy > 0.8 && o.sx * o.sy < 1.2, 'volume ' + o.sx * o.sy);
    }
    assert.ok(worst < 0.09, `no jump in the curve (air ${air}): step ${worst}`);
    assert.ok(lo < 0.78 && hi > 1.15, 'a real squash and a real stretch');
    J.jumpPose(air + 0.5, air, o); near(o.sx, 1); near(o.sy, 1);
  }
  const q = J.landSquash(0, 1, { sx: 1, sy: 1 }); near(q.sy, 0.72);
  const r = J.landSquash(0.5, 1, { sx: 1, sy: 1 }); near(r.sy, 1); near(r.sx, 1);
  let w = 0, p = J.landSquash(0, 1, {}).sy; for (let u = 0; u < 0.55; u += 1 / 240){ const y = J.landSquash(u, 1, {}).sy; w = Math.max(w, Math.abs(y - p)); p = y; }
  assert.ok(w < 0.03, 'landing squash is smooth: ' + w);
});

test('particle pools: caps hold, and a burst storm does not grow anything', () => {
  const fx = J.createFx({ scale: 1, seed: 7 });
  assert.equal(fx.pool, J.CAPS.sparkle + J.CAPS.dust + J.CAPS.confetti + J.CAPS.lines + J.CAPS.trail);
  for (let i = 0; i < 40; i++){ fx.sparkle(100, 100, 'touch.mint'); fx.dust(50, 50); fx.confetti(300, 300, 60); fx.lines(0.05, 1920, 1080, 1); fx.trail(0.05, 10, 10); }
  for (const k of Object.keys(J.CAPS)) assert.ok(fx.count(k) <= J.CAPS[k], `${k} ${fx.count(k)} over ${J.CAPS[k]}`);
  assert.ok(fx.count() <= fx.pool);
  assert.ok(fx.count() > 0);
  for (let i = 0; i < 400; i++) fx.step(1 / 60);
  assert.equal(fx.count(), 0, 'every particle dies and its slot is freed');
  for (let r = 0; r < 20; r++){ for (let i = 0; i < 30; i++){ fx.sparkle(1, 1); fx.confetti(1, 1); fx.dust(1, 1); } for (let i = 0; i < 400; i++) fx.step(1 / 60); assert.equal(fx.count(), 0); }
  fx.sparkle(1, 1); fx.clear(); assert.equal(fx.count(), 0);
});

test('particles draw with a fake canvas and restore the alpha; reduced mode is smaller; the same seed makes the same puff', () => {
  const rec = (l) => ({ globalAlpha: 1, drawImage(...x){ l.push(x.slice(1).join()); }, fillRect(...x){ l.push(x.join()); }, beginPath(){}, arc(){}, fill(){}, setTransform(...x){ l.push(x.join()); }, save(){}, restore(){}, translate(){}, rotate(){}, set fillStyle(v){} });
  const fx = J.createFx({ seed: 3 }), low = J.createFx({ seed: 3, reduced: true });
  fx.sparkle(1, 1); fx.confetti(1, 1); low.sparkle(1, 1); low.confetti(1, 1);
  assert.ok(low.count() < fx.count() / 2);
  const l0 = []; const c = rec(l0); fx.step(0.1); fx.draw(c); assert.equal(c.globalAlpha, 1); assert.ok(l0.length > 0);
  const a = J.createFx({ seed: 5 }), b = J.createFx({ seed: 5 }); a.sparkle(1, 1); b.sparkle(1, 1); a.step(0.2); b.step(0.2);
  const pa = [], pb = []; a.draw(rec(pa)); b.draw(rec(pb)); assert.deepEqual(pa, pb);
});

/* Rocket Race "picture in picture" (owner, 2026-12-04): fx.draw put the transform back to the IDENTITY after each turned particle (confetti, stars). The shell's canvas
   runs under a pixel-ratio scale, and the results / How to play backdrops draw the game into a half-size canvas under a scale: the identity threw that scale away, so the
   rest of the frame (and every later frame) was drawn small in the corner: a second, smaller copy of the scene. A drawer must leave the caller's transform as it found it. */
test('particles are drawn under the caller\'s transform and leave it as they found it (no reset to the identity)', () => {
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const mk = (base) => {
    let m = base.slice(); const stack = [], seen = [];
    const at = (x, y, w, h) => seen.push({ x: m[0] * (x + w / 2) + m[2] * (y + h / 2) + m[4], y: m[1] * (x + w / 2) + m[3] * (y + h / 2) + m[5], k: Math.hypot(m[0], m[1]) });
    return { globalAlpha: 1, fillStyle: '', seen, get m(){ return m; },
      save(){ stack.push(m.slice()); }, restore(){ m = stack.pop() || m; },
      translate(x, y){ m = mul(m, [1, 0, 0, 1, x, y]); }, rotate(a){ m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); }, scale(x, y){ m = mul(m, [x, 0, 0, y, 0, 0]); },
      setTransform(a, b, cc, d, e, f){ m = [a, b, cc, d, e, f]; },
      drawImage(img, x, y, w, h){ at(x, y, w, h); }, fillRect(x, y, w, h){ at(x, y, w, h); }, beginPath(){}, arc(){}, fill(){} };
  };
  for (const base of [[2, 0, 0, 2, 0, 0], [0.5, 0, 0, 0.5, 0, 0], [1.5, 0, 0, 1.5, 10, 20]]){
    const fx = J.createFx({ seed: 11 });
    for (let i = 0; i < 6; i++){ fx.confetti(300, 200, 28, 1); fx.sparkle(300, 200, 'ui.gold', 8); }
    fx.step(0.1);
    const c = mk(base); fx.draw(c);
    assert.ok(c.seen.length > 0);
    assert.deepEqual(c.m.map((v) => +v.toFixed(9)), base.map((v) => +v.toFixed(9)), 'the transform after the draw is the one before it: ' + base);
    for (const s of c.seen) assert.ok(Math.abs(s.k - base[0]) < 1e-9, 'every particle is drawn under the caller\'s scale ' + base[0]);
    for (const s of c.seen){ const px = (s.x - base[4]) / base[0], py = (s.y - base[5]) / base[0]; assert.ok(px > 0 && px < 900 && py > 0 && py < 700, 'a particle lands near where it was made, not at a doubled or halved spot'); }
  }
});

test('fly-ups arrive at the target, once each, within their time; the pill bump rises then rests', () => {
  const fl = J.createFlyUps({ scale: 1 }); const got = [];
  for (let i = 0; i < 30; i++) fl.spawn(500, 500, 1700, 80, { who: i % 4 });
  assert.ok(fl.count() <= 16);
  for (let i = 0; i < 90; i++) fl.step(1 / 60, (who) => got.push(who));
  assert.equal(fl.count(), 0); assert.ok(got.length > 0 && got.length <= 30);
  const f2 = J.createFlyUps(); f2.spawn(0, 0, 100, 100, { dur: 0.5 }); f2.step(0.25); assert.ok(f2.items[0].x > 0 && f2.items[0].x < 100);
  near(J.pillBump(-1), 1); near(J.pillBump(0), 1); near(J.pillBump(0.05), 1.2); near(J.pillBump(0.45), 1);
  assert.ok(J.pillBump(0.2) > 0.98 && J.pillBump(0.2) < 1.2);
});

test('hit-stop never stalls the clock for more than 0.1 s, however it is triggered', () => {
  for (const ms of [10, 50, 65, 80, 500, 100000]){
    const hs = J.createHitStop(); let real = 0, game = 0, worst = 0, minScale = 1, run = 0, longest = 0;
    for (let f = 0; f < 60 * 8; f++){
      hs.trigger(ms);                                    /* (spammed: every frame) */
      const dt = 1 / 60, g = hs.step(dt); if (g === dt){ real = 0; game = 0; } else { real += dt; game += g; }   /* (the lag of one stop: the clock is caught up again when full speed returns) */
      worst = Math.max(worst, real - game); minScale = Math.min(minScale, g / dt);
      if (g / dt < 0.5){ run += dt; longest = Math.max(longest, run); } else run = 0;
    }
    assert.ok(worst <= 0.1 + 1e-9, `ms ${ms}: ${worst.toFixed(4)} s behind`);
    assert.ok(minScale > 0, 'the game clock never stops dead');
    assert.ok(longest <= 0.1 + 1 / 60, `ms ${ms}: a near-freeze ran ${longest.toFixed(3)} s`);
  }
  const hs = J.createHitStop(); assert.equal(hs.step(1 / 60), 1 / 60, 'untriggered it is the plain dt');
  assert.equal(hs.trigger(65), true); assert.ok(hs.step(1 / 60) < 0.2 / 60);
  const off = J.createHitStop({ enabled: false }); assert.equal(off.trigger(), false);
  const d = J.createHitStop(); d.trigger(); let g = 0; for (let i = 0; i < 30; i++) g += d.step(1 / 60); assert.ok(g > 0.4, 'it eases back to full speed');
});

test('the camera shake decays to exactly zero and never passes its cap; bob and push-in stay small', () => {
  const H = 1080, cl = J.createCameraLife({ W: 1920, H });
  cl.shake(5, 5);
  let peak = 0;
  for (let t = 0; t < 0.7; t += 1 / 60){ cl.step(1 / 60); peak = Math.max(peak, Math.abs(cl.x), Math.abs(cl.y)); }
  assert.ok(peak <= J.CAMERA.shakeMax * H + 1e-6, 'amplitude cap ' + peak);
  assert.ok(peak > 0.5, 'it does move');
  assert.equal(cl.x, 0); assert.equal(cl.y, 0);
  const cl2 = J.createCameraLife({ W: 1920, H }); cl2.shake(1, 0.4); const seen = []; for (let i = 0; i < 24; i++){ cl2.step(1 / 60); seen.push(Math.hypot(cl2.x, cl2.y)); }
  assert.ok(Math.max(...seen.slice(0, 8)) > Math.max(...seen.slice(-6)), 'it decays');
  const b = J.createCameraLife({ H }); b.bob(1); let by = 0; for (let i = 0; i < 120; i++){ b.step(1 / 60); by = Math.max(by, Math.abs(b.y)); }
  assert.ok(by > 1 && by <= J.CAMERA.bobAmp * H + 1e-6);
  const p = J.createCameraLife({ H }); p.pushIn(5, 0.6); let z = 1; for (let i = 0; i < 40; i++){ p.step(1 / 60); z = Math.max(z, p.zoom); } for (let i = 0; i < 120; i++) p.step(1 / 60);
  assert.ok(z <= 1 + J.CAMERA.pushMax + 1e-9 && z > 1.01); near(p.zoom, 1);
  const pan = J.createCameraLife({ H }); pan.panTo(100, -50, 0.5); for (let i = 0; i < 40; i++) pan.step(1 / 60); near(pan.x, 100); near(pan.y, -50);
});

test('idle life is deterministic by seed, differs between ids, and stays small', () => {
  const a = J.idleOf('teddy', 3.2, {}), b = J.idleOf('teddy', 3.2, {}), c = J.idleOf('rings', 3.2, {});
  assert.deepEqual(a, b); assert.notDeepEqual(a, c);
  assert.deepEqual(J.idleOf(7, 1.5, {}), J.idleOf('7', 1.5, {}));
  let blinks = 0, last = 0;
  for (let t = 0; t < 60; t += 1 / 30){ const o = J.idleOf('piggy', t, {}); assert.ok(Math.abs(o.sway) <= 0.035 && Math.abs(o.breathe - 1) <= 0.025 && o.blink >= 0 && o.blink <= 1); if (o.blink > 0 && !last) blinks++; last = o.blink; }
  assert.ok(blinks >= 10 && blinks <= 30, 'a blink every 2.5 to 5 s: ' + blinks);
  const sw = new Set(); for (let i = 0; i < 20; i++) sw.add(J.idleOf('toy' + i, 2, {}).sway.toFixed(4)); assert.ok(sw.size > 15, 'not in lockstep');
});

test('UI juice: the card lands and rests, the clock pulses only in the last 10 s, the stars land in turn', () => {
  const o = {}; J.cardBounce(0, o); near(o.slide, 1); J.cardBounce(1, o); near(o.slide, 0); near(o.rot, 0); near(o.sc, 1);
  let over = 0; for (let t = 0; t < 0.9; t += 1 / 60){ J.cardBounce(t, o); over = Math.min(over, o.slide); } assert.ok(over < -0.02, 'it overshoots home');
  for (const l of [30, 12, 10.01]){ J.clockPulse(l, o); assert.equal(o.sc, 1); assert.equal(o.tint, 0); }
  let hi = 1; for (let l = 10; l > 0; l -= 1 / 60){ J.clockPulse(l, o); hi = Math.max(hi, o.sc); assert.ok(o.sc <= 1.21 && o.sc >= 1); } assert.ok(hi > 1.1);
  J.clockPulse(0.5, o); assert.ok(o.urgency > 0.9);
  assert.equal(J.starLand(0, 0, {}).a, 0); assert.equal(J.starLand(2, 0.4, {}).a, 0);
  for (let i = 0; i < 3; i++){ const e = J.starLand(i, 3, {}); near(e.y, 0); near(e.sc, 1); near(e.rot, 0); near(e.a, 1); }
  let lo = 1; for (let t = 0.3; t < 1.2; t += 1 / 60) lo = Math.min(lo, J.starLand(0, t, {}).y);
  assert.ok(lo <= 0.01 && lo > -0.2);
});

test('juice.js keeps the house rules: palette names only, no Math.random, no network, no camera picture', () => {
  const src = readFileSync(new URL('../src/toolbox/juice.js', import.meta.url), 'utf8');
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(src), 'a raw colour code'); assert.ok(!/\b(?:rgb|hsl)a?\(/.test(src));
  for (const no of [/Math\.random/, /fetch\(/, /eval\(/, /XMLHttpRequest/, /WebSocket/, /document\.createElement/]) assert.ok(!no.test(src), String(no));
});
