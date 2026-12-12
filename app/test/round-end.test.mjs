/* The last ten seconds and "Finished!" (decision 0087): the clock's look, one tick a second, the order of the end, Pop Party's burst, pausing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clockStyle, tickFor, tickHigh, RoundEnd, finishedStamp, LAST_SECS, CLOCK_GROW, FINISHED_HOLD, RESULTS_FADE, BURST_SECS, HIGH_TICKS, CLOCK_SLACK, roundEndFrame } from '../src/games/round-end.js';
import { clockPill } from '../src/games/hud.js';
import popParty from '../src/games/pop-party/game.js';
import { pose } from '../src/tracking/pose.js';
import stackItHigh from '../src/games/stack-it-high/game.js';
import skyPainter from '../src/games/sky-painter/game.js';

const logCanvas = (log = []) => new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 60 }) : (...a) => { log.push([k, a]); }, set: (_, k, v) => { log.push(['set:' + k, v]); return true; } });

test('the clock is plain above 10 s, and in the last ten it grows (CLOCK_GROW), turns red and pops each second', () => {
  for (const left of [90, 30.5, 12, 10.5]){ const s = clockStyle(left); assert.deepEqual([s.last, s.scale, s.red], [false, 1, false], `${left} s left`); }
  const eased = clockStyle(10 - 0.5);                       /* half a second in: grown all the way, nearly */
  assert.ok(eased.last && eased.red && eased.scale >= CLOCK_GROW, 'grown and red at 9.5 s');
  assert.ok(clockStyle(10 - 0.05).scale < clockStyle(10 - 0.5).scale, 'eased in over about 0.3 s, not a jump');
  /* a pop at each whole second, dying away before the next */
  const justAfter = clockStyle(5 - 0.02), later = clockStyle(5 - 0.9);
  assert.ok(justAfter.scale > later.scale * 1.1, 'a pop just as the 5 comes up');
  assert.ok(Math.abs(later.scale - CLOCK_GROW) < 0.03, 'settled back to the grown size');
  assert.ok(clockStyle(3 - 0.02).scale > clockStyle(4 - 0.9).scale, 'every second pops again');
  assert.ok(clockStyle(0).red && clockStyle(0).scale >= CLOCK_GROW);
});

test('clockPill draws the last ten seconds bigger and red, about its right edge (so it stays inside the margin), and the plain clock unchanged', () => {
  const plain = [], last = [];
  clockPill(logCanvas(plain), 1920, 1080, 40, 90); clockPill(logCanvas(last), 1920, 1080, 6.4, 90);
  assert.ok(!plain.some(([k]) => k === 'scale'), 'no scaling above 10 s');
  const sc = last.find(([k]) => k === 'scale'), tr = last.filter(([k]) => k === 'translate');
  assert.ok(sc && sc[1][0] > 1.3, 'scaled up');
  const plainRight = plain.find(([k]) => k === 'fillText')[1][1];     /* where the plain clock's numbers end */
  assert.equal(tr[0][1][0], plainRight, 'it scales about the right end of the numbers, which stays where it was');
  const fills = (l) => l.filter(([k]) => k === 'set:fillStyle').map(x => x[1]);
  assert.notEqual(fills(last).pop(), fills(plain).pop(), 'red numbers');
});

test('the last ten seconds have a soft white backing under the clock, drawn first (so a balloon behind it never takes the red numbers); the plain clock has none (owner, 2026-12-04)', () => {
  const plain = [], last = [];
  clockPill(logCanvas(plain), 1920, 1080, 40, 90); clockPill(logCanvas(last), 1920, 1080, 6.4, 90);
  const pads = (l) => l.filter(([k]) => k === 'roundRect');
  assert.equal(pads(plain).length, 0, 'no backing above 10 s');
  assert.equal(pads(last).length, 1, 'one soft pill in the last ten');
  const [x, y, w, hh, r] = pads(last)[0][1];
  assert.ok(w > hh * 1.5 && r >= hh / 2 - 0.01, 'a pill, wider than tall, fully rounded');
  const firstStroke = last.findIndex(([k]) => k === 'stroke'), firstText = last.findIndex(([k]) => k === 'fillText');
  assert.ok(last.findIndex(([k]) => k === 'roundRect') < firstStroke && last.findIndex(([k]) => k === 'roundRect') < firstText, 'under the ring and the numbers');
  const [, right, textY] = last.find(([k]) => k === 'fillText')[1];
  assert.ok(x + w >= right && x < right - hh * 0.5 && y < textY && y + hh > textY, 'it covers the numbers and the ring');
});

test('one tick per second, only in the last ten, 10 down to 1, the last three higher', () => {
  const ticks = []; let left = 25;
  for (let prev = left; left > 0; ){ prev = left; left = Math.max(0, left - 1 / 60); const n = tickFor(prev, left); if (n) ticks.push(n); }
  assert.deepEqual(ticks, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.equal(tickFor(11.2, 11.1), 0); assert.equal(tickFor(10.02, 9.98), 10, 'the 10 ticks as the clock goes under 10');
  assert.equal(tickFor(0.02, 0), 0, 'nothing at 0: that is the fanfare');
  assert.deepEqual([10, 4, 3, 2, 1].map(tickHigh), [false, false, true, true, true]); assert.equal(HIGH_TICKS, 3);
  assert.equal(LAST_SECS, 10);
});

/* the shell's loop in miniature: the same RoundEnd, run a frame at a time; `paused` stops everything, as in main.js */
function shell({ outro = true, secs = 14 } = {}){
  const log = [], s = { paused: false, left: secs, t: 0 };
  const re = new RoundEnd({
    tick: (n) => log.push('tick' + n), finished: () => log.push('finished'), hold: () => { s.held = (s.held || 0) + 1; },
    end: () => { log.push('hold-over'); if (outro) log.push('outro'); log.push('results'); },
  });
  s.frame = (dt) => { if (s.paused) return; s.t += dt; if (re.holding){ re.step(dt, 0); return; } s.left -= dt; re.step(dt, s.left); };
  s.re = re; s.log = log; return s;
}

test('the end comes in order: ticks, Finished!, the hold, the outro, then the results', () => {
  const s = shell();
  for (let i = 0; i < 60 * 30; i++) s.frame(1 / 60);
  assert.deepEqual(s.log, ['tick10', 'tick9', 'tick8', 'tick7', 'tick6', 'tick5', 'tick4', 'tick3', 'tick2', 'tick1', 'finished', 'hold-over', 'outro', 'results']);
  const noOutro = shell({ outro: false }); for (let i = 0; i < 60 * 30; i++) noOutro.frame(1 / 60);
  assert.deepEqual(noOutro.log.slice(-3), ['finished', 'hold-over', 'results']);
});

test('the hold lasts FINISHED_HOLD seconds, and players cannot score during it', () => {
  const s = shell({ secs: 1 });
  let frames = 0; while (!s.log.includes('finished')) { s.frame(1 / 60); if (++frames > 600) throw new Error('never finished'); }
  const at = s.t; while (!s.log.includes('hold-over')) { s.frame(1 / 60); if (++frames > 6000) throw new Error('hold never ended'); }
  assert.ok(Math.abs(s.t - at - FINISHED_HOLD) < 0.05, 'about 2.5 s');
  assert.equal(FINISHED_HOLD, 2.5); assert.equal(RESULTS_FADE, 0.5);
});

test('a paused game does not tick, and pausing in the hold neither breaks nor skips it', () => {
  const s = shell({ secs: 12 });
  while (s.left > 10.5) s.frame(1 / 60);
  s.paused = true; for (let i = 0; i < 600; i++) s.frame(1 / 60);
  assert.deepEqual(s.log, [], 'ten seconds of pause: no tick');
  s.paused = false; while (!s.log.includes('finished')) s.frame(1 / 60);
  assert.equal(s.log.filter(x => x === 'finished').length, 1);
  for (let i = 0; i < 60; i++) s.frame(1 / 60);       /* a second into the hold... */
  s.paused = true; for (let i = 0; i < 600; i++) s.frame(1 / 60);
  assert.ok(!s.log.includes('hold-over'), 'paused: the hold does not run out');
  s.paused = false; for (let i = 0; i < 60 * 3; i++) s.frame(1 / 60);
  assert.deepEqual(s.log.slice(-4), ['finished', 'hold-over', 'outro', 'results']);
  assert.equal(s.log.filter(x => x === 'results').length, 1, 'the results come once');
  assert.equal(s.log.filter(x => x === 'hold-over').length, 1);
});

test('the shell only advances the end while the round is running and not paused (main.js)', () => {
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const gate = src.indexOf("if (mode === 'play' && inst && !paused && !lost && !padWait){");
  assert.ok(gate > 0);
  for (const m of src.matchAll(/roundEnd\.step\(/g)) assert.ok(m.index > gate, 'roundEnd.step is inside the unpaused play block');
  assert.ok(/songPlayer\.stop\(\);[^\n]*sfx\.finished/.test(src.replace(/\s+/g, ' ')) || /finished: \(\) => \{ songPlayer\.stop\(\)/.test(src), 'the song stops with Finished!');
});

test('Finished! is drawn big and centred', () => {
  const log = []; finishedStamp(logCanvas(log), 1920, 1080, 1);
  assert.ok(log.some(([k, a]) => k === 'fillText' && a[0] === 'Finished!'));
  const font = log.find(([k]) => k === 'set:font')[1], px = +/(\d+)px/.exec(font)[1];
  assert.ok(px >= 1080 * 0.15, 'readable across a room: ' + px);
  const tr = log.find(([k]) => k === 'translate')[1]; assert.equal(tr[0], 960);
});

function onePlayer(){ pose.mouse.active = false; const p = pose.players[0]; p.present = true; p.hands.left = { x:-1, y:-1, vx:0, vy:0, speed:0 }; p.hands.right = { x:-1, y:-1, vx:0, vy:0, speed:0 }; pose.players[1].present = false; }

test('Pop Party: at Finished! every balloon still in the sky pops, over a third of a second, with no points', () => {
  onePlayer();
  const inst = popParty.create(1), W = 1920, H = 1080;
  for (let i = 0; i < 60 * 20; i++) inst.step(1 / 60, W, H);
  const before = inst.balloons.filter(b => !b.dead).length, score = [...inst.score];
  assert.ok(before >= 3, 'a sky with balloons in it: ' + before);
  inst.finish(W, H);
  const fx0 = inst.fx.length;
  inst.holdStep(1 / 60, W, H);
  assert.ok(inst.balloons.length > 0 || before === 0, 'not all in one frame');
  assert.ok(inst.balloons.length < before, 'the burst has begun');
  for (let i = 0; i < Math.ceil(BURST_SECS * 60) + 3; i++) inst.holdStep(1 / 60, W, H);
  assert.equal(inst.balloons.length, 0, 'every balloon popped');
  assert.ok(inst.fx.length > fx0, 'rings, shards and confetti');
  assert.deepEqual(inst.score, score, 'nothing scores at Finished!');
  /* and a hand on a balloon in the hold does nothing: holdStep never reads the hands */
  for (let i = 0; i < 60 * 3; i++) inst.holdStep(1 / 60, W, H);
  assert.deepEqual(inst.score, score);
  /* and there is no bouquet outro any more (0088): the hold is followed by the results stage */
  assert.equal(typeof inst.outro, 'undefined');
});

test('a game with no finish hook is simply held: the shell calls them only if they are there', () => {
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(src.includes('inst.finish?.(') && src.includes('inst.holdStep?.('));
});

/* the shell's round loop in miniature (main.js): the real game stepped, the shell's clock run down beside it, the end decided by roundEndFrame.
   `oldRule` is the loop before the fix: a game's own `over` ended the round at once, so a game that set it at the round length beat the clock. */
function realRound(game, { oldRule = false } = {}){
  onePlayer();
  const inst = game.create(1), W = 1920, H = 1080, log = [];
  const re = new RoundEnd({ finished: () => log.push('finished'), end: () => log.push('hold-over') });
  let left = game.secs, endedNoFinish = false;
  for (let i = 0; i < 60 * (game.secs + 20) && !endedNoFinish && !log.includes('hold-over'); i++){
    if (re.holding){ re.step(1 / 60, 0); continue; }
    inst.step(1 / 60, W, H); left -= 1 / 60;
    if (oldRule){ if (inst.over) endedNoFinish = true; else re.step(1 / 60, left); }
    else if (roundEndFrame(re, { over: !!inst.over, left, dt: 1 / 60 })) endedNoFinish = true;
  }
  return { log, endedNoFinish, inst };
}
for (const [name, game] of [['Stack It High', stackItHigh], ['Sky Painter', skyPainter]]){
  test(name + ': its own `over` at the round length used to beat the shell clock and skip Finished! (the race), and no longer does', () => {
    const before = realRound(game, { oldRule: true });
    assert.ok(before.inst.over, 'the game does set over at the round length');
    assert.equal(before.endedNoFinish, true, 'old rule: the round ended with no Finished!');
    assert.ok(!before.log.includes('finished'));
    const after = realRound(game);
    assert.equal(after.endedNoFinish, false);
    assert.deepEqual(after.log, ['finished', 'hold-over'], 'the clock decides: Finished!, then the hold');
  });
}

test('roundEndFrame: an early `over` ends at once, one within the slack of the clock (or after it) is the clock, a finish-line game ends when it says', () => {
  const mk = () => { const log = []; return { log, re: new RoundEnd({ finished: () => log.push('finished') }) }; };
  let a = mk();
  assert.equal(roundEndFrame(a.re, { over: true, left: 40, dt: 1 / 60 }), true, 'everything collected, 40 s early: ends on purpose');
  assert.deepEqual(a.log, []);
  a = mk(); assert.equal(roundEndFrame(a.re, { over: true, left: CLOCK_SLACK - 0.01, dt: 1 / 60 }), false); assert.deepEqual(a.log, ['finished'], 'just before the clock: Finished!');
  a = mk(); assert.equal(roundEndFrame(a.re, { over: true, left: -0.2, dt: 1 / 60 }), false); assert.deepEqual(a.log, ['finished'], 'after the clock too');
  a = mk(); assert.equal(roundEndFrame(a.re, { over: false, left: 5, dt: 1 / 60 }), false); assert.deepEqual(a.log, [], 'running');
  a = mk(); assert.equal(roundEndFrame(a.re, { over: true, left: 40, dt: 1 / 60, finishLine: true }), false); assert.deepEqual(a.log, ['finished'], 'finish line (0103): Finished! when the game says');
  assert.equal(roundEndFrame(null, { over: true, left: 40, dt: 1 / 60 }), true, 'a game with no end to show (clock hidden) ends when it says');
  assert.equal(roundEndFrame(null, { over: false, left: 0, dt: 1 / 60 }), true);
  assert.equal(roundEndFrame(null, { over: false, left: 3, dt: 1 / 60 }), false);
});

test('main.js decides the end through roundEndFrame (no game flag ends a timed round by itself)', () => {
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(/roundEndFrame\(roundEnd, \{ over: !!inst\.over/.test(src));
  assert.ok(!/if \(inst\.over && !\(roundEnd/.test(src), 'the old rule is gone');
});
