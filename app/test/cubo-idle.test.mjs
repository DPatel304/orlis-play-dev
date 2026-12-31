import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXPRESSIONS, IDLE_AFTER, GAP, pick, planNext, tick, startIdleFace } from '../src/ui/menu/cubo-idle.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

test('idle faces: nothing plays until 8 s without input', () => {
  const r = seeded(1);
  let st = { plan: null };
  for (const now of [0, 1, 4, 7.9]){ const o = tick(st, now, 0, r); st = o.state; assert.equal(o.playing, null); }
  const o = tick(st, 8.05, 0, r); assert.ok(o.playing, 'the first one plays as the idle time reaches 8 s'); assert.ok(EXPRESSIONS[o.playing]);
});

/* (the owner approved the set and the pace with the home mock-up, 2026-12-02: rarely, every 12 to 25 s, one of seven; the tests of the older 4 to 9 s pace are rewritten) */
test('idle faces: the seven the owner approved, one at a time, a moment each, then 12 to 25 s of rest', () => {
  assert.deepEqual(Object.keys(EXPRESSIONS).sort(), ['blink', 'lookleft', 'lookright', 'sleepyblink', 'tongue', 'wink', 'yawn']);
  assert.deepEqual(GAP, [12, 25]);
  const r = seeded(7); let st = { plan: null }; const plays = [];
  let cur = null;
  for (let now = 0; now < 900; now += 0.05){
    const o = tick(st, now, 0, r); st = o.state;
    if (o.playing !== (cur && cur.name)){ if (cur){ cur.end = now; plays.push(cur); } cur = o.playing ? { name: o.playing, start: now } : null; }
  }
  assert.ok(plays.length >= 35 && plays.length <= 60, 'rarely: ' + plays.length + ' in fifteen minutes');
  assert.ok(plays[0].start >= IDLE_AFTER - 0.06 && plays[0].start < IDLE_AFTER + 0.1);
  for (const p of plays){ const d = p.end - p.start, e = EXPRESSIONS[p.name].dur; assert.ok(d >= e[0] - 0.1 && d <= e[1] + 0.1, `${p.name} lasts ${d}`); assert.ok(d < 2, 'briefly'); }
  for (let i = 1; i < plays.length; i++){ const gap = plays[i].start - plays[i - 1].end; assert.ok(gap >= GAP[0] - 0.1 && gap <= GAP[1] + 0.1, 'gap ' + gap); }
  assert.equal(new Set(plays.map(p => p.name)).size, 7, 'all seven come round');
  assert.ok(plays.filter(p => p.name === 'blink').length > plays.length / 4, 'blinks most often');
});

test('idle faces: look left and look right move the eyes clearly (the first try hardly did), the same distance each way, and the tongue is a big one', () => {
  const [l, rt] = [EXPRESSIONS.lookleft.face.look, EXPRESSIONS.lookright.face.look];
  assert.ok(l[0] <= -3.5 && rt[0] >= 3.5 && l[0] === -rt[0] && l[1] === 0 && rt[1] === 0, 'eyes move 3.6 steps of the glance (it was 2.4)');
  assert.equal(EXPRESSIONS.tongue.face.mouth, 'tongue');
  assert.deepEqual(EXPRESSIONS.sleepyblink.face, { eyes: 'sleepy', mouth: 'smile' });
  assert.deepEqual(EXPRESSIONS.yawn.face, { eyes: 'sleepy', mouth: 'o' });
  assert.deepEqual(EXPRESSIONS.wink.face, { eyes: 'wink', mouth: 'smile' });
  /* the drawing: a tongue is at least three times the area of the old one (0.032 by 0.04 of the head's size) and stays inside the head; the glance can go no further than the head's edge */
  const art = readFileSync(new URL('../src/toolbox/avatar-art.js', import.meta.url), 'utf8');
  const tongue = art.match(/if \(mouth === 'tongue'\)\{[\s\S]*?\n    \}/)[0];
  const w = +/mx \+ S \* (0\.\d+) \+ S \* 0\.008, my \+ S \* 0\.05/.exec(tongue)[1], hgt = +/my \+ S \* (0\.\d+), mx \+ S/.exec(tongue)[1] - 0.012;
  assert.ok((w * 2) * hgt > 3 * (0.032 * 2) * 0.04 * 0.785, `a big tongue: ${w * 2} by ${hgt}`);
  assert.ok(0.3 + hgt + 0.012 <= 0.42 + 1e-9, 'it hangs inside the head (the head is 0.42 of its size tall, the mouth line is at 0.30)');
  const hw = 0.46, ex = hw * 0.2, er = 0.05, rx = er * 0.64, edge = ex + hw * 0.04 + 3.6 * er * 0.4 + rx;
  assert.ok(edge < hw / 2, 'the eye that looks furthest stays inside the head: ' + edge + ' < ' + hw / 2);
});

test('idle faces: input stops it at once and the 8 s start over', () => {
  const r = seeded(3); let st = { plan: null };
  let o = tick(st, 8.1, 0, r); st = o.state; assert.ok(o.playing);
  o = tick(st, 9, 8.9, r); st = o.state; assert.equal(o.playing, null, 'input a moment ago: normal face');
  o = tick(st, 16, 8.9, r); assert.equal(o.playing, null, 'not yet 8 s since the input');
  o = tick(o.state, 17, 8.9, r); assert.ok(o.playing, 'then it begins again');
});

test('idle faces: reduced motion shows none at all; the pick is weighted; a face that cannot change runs nothing', () => {
  const r = seeded(9);
  for (let now = 0; now < 200; now += 0.1) assert.equal(tick({ plan: null }, now, 0, r, true).playing, null);
  const seen = new Set(); for (let i = 0; i < 400; i++) seen.add(pick(r));
  assert.deepEqual([...seen].sort(), Object.keys(EXPRESSIONS).sort());
  let timers = 0, drawn = 0;
  const timer = { every: () => { timers++; return 1; }, cancel(){} };
  for (const opts of [{ reduced: true }, { enabled: false }]){
    const live = startIdleFace({ redraw: () => drawn++, timer, listen: () => () => {}, ...opts });
    live.play('wink'); live.stop();
  }
  assert.equal(timers, 0, 'no timer, no listeners'); assert.equal(drawn, 0, 'nothing drawn');
});

test('idle faces: the live part redraws only on a change, input resets it, and stop() ends it (leaving home)', () => {
  let t = 0, drawn = [], handlers = {}, ticker = null, cancelled = false;
  const live = startIdleFace({
    redraw: f => drawn.push(f), rand: seeded(5), now: () => t,
    timer: { every: f => { ticker = f; return 1; }, cancel: () => { cancelled = true; } },
    listen: (ev, f) => { handlers[ev] = f; return () => { delete handlers[ev]; }; }
  });
  for (t = 0; t < 7.9; t += 0.1) ticker();
  assert.equal(drawn.length, 0, 'at rest: no redraw at all');
  t = 8.05; ticker(); assert.equal(drawn.length, 1); assert.ok(drawn[0], 'an expression is drawn');
  ticker(); ticker(); assert.equal(drawn.length, 1, 'the same expression is not redrawn');
  handlers.keydown(); assert.equal(drawn.length, 2); assert.equal(drawn[1], null, 'input: back to the normal face at once');
  t = 12; ticker(); assert.equal(drawn.length, 2, 'the idle timer restarted');
  for (t = 12; t < 60; t += 0.1) ticker();
  assert.ok(drawn.length >= 3, 'idle again: another expression');
  const n = drawn.length;
  live.stop();
  assert.ok(cancelled && live.stopped); assert.deepEqual(Object.keys(handlers), [], 'listeners removed');
  assert.equal(drawn[drawn.length - 1], null, 'normal face on leaving');
  const m = drawn.length; t = 60; ticker(); live.play('wink'); assert.equal(drawn.length, m, 'nothing after stop');
});
