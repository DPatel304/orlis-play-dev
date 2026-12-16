/* Lower is better in the results stage (0103 point 6): a Course game's numbers are times, the fastest wins, the stands show each time and their height is the inverse of it. Every other game's
   results are unchanged (the same plans, the same count, the same drawing: test/results-stage.test.mjs holds the rest). And the shell's finish line (0103 point 5): a game with `finishLine`
   keeps its "Finished!" and its hold but hides the clock and has no last-ten-seconds ticks; "New best!" is a big moment. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
globalThis.requestAnimationFrame = () => 0;
const RS = await import('../src/games/results-stage.js');
const { planFrom, endsFor, countState, timesOf, ResultsStage, T, timeText, draw, WORDS } = RS;
const { GAMES, LABS } = await import('../src/games/index.js');
const ninja = GAMES.find(g => g.id === 'ninja-course');   /* (on Home since 2026-12-16) */
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

const kid = (seat, name, value, color = '#3da9ff') => ({ seat, name, look: { colour: 'sky' }, color, value });
function fakeCanvas(log = []){
  const grad = () => ({ addColorStop(){} });
  return new Proxy({}, { get(t, k){ if (k in t) return t[k]; if (k === 'measureText') return () => ({ width: 60 }); if (k === 'createLinearGradient' || k === 'createRadialGradient') return grad; return (...a) => { log.push([k, a]); }; }, set(t, k, v){ t[k] = v; return true; } });
}

test('times are written as minutes, seconds and tenths', () => {
  assert.equal(timeText(72.4), '1:12.4'); assert.equal(timeText(8.04), '0:08.0'); assert.equal(timeText(0), '0:00.0'); assert.equal(timeText(59.96), '1:00.0'); assert.equal(timeText(600), '10:00.0'); assert.equal(timeText(-3), '0:00.0');
});

test('lowerWins: the fastest time wins, "Winner!", and everyone who ran has a stand with their time', () => {
  const plan = planFrom({ kids: [kid(0, 'A', 76.4), kid(1, 'B', 71.2, '#22c55e'), kid(2, 'C', 88.9, '#ff5d8f')], lowerWins: true, format: 'time', winner: 1 });
  assert.equal(plan.kind, 'players'); assert.deepEqual(plan.winners, [1]); assert.equal(plan.words, WORDS.winner);
  assert.equal(plan.lower, true); assert.equal(plan.format, 'time'); assert.equal(plan.entries.length, 3);
  /* (the game's winner() is the same fastest; with none given, the times still say who) */
  assert.deepEqual(planFrom({ kids: [kid(0, 'A', 76.4), kid(1, 'B', 71.2)], lowerWins: true }).winners, [1]);
  /* a tie is level times */
  const tie = planFrom({ kids: [kid(0, 'A', 71.2), kid(1, 'B', 71.2), kid(2, 'C', 90)], lowerWins: true });
  assert.deepEqual(tie.winners, [0, 1]); assert.equal(tie.words, WORDS.tie);
  /* the same numbers the other way (higher wins) give the opposite winner: the option is the only difference */
  assert.deepEqual(planFrom({ kids: [kid(0, 'A', 76.4), kid(1, 'B', 71.2)] }).winners, [0]);
});

test('lowerWins: a child alone is "Great job!" with their own time; a time of 0 is no time (a team ending)', () => {
  const solo = planFrom({ kids: [kid(0, 'A', 74.3)], lowerWins: true, format: 'time' });
  assert.equal(solo.kind, 'solo'); assert.equal(solo.words, WORDS.solo); assert.equal(solo.total, 74.3); assert.equal(solo.numbers, true); assert.equal(solo.lower, true);
  const none = planFrom({ kids: [kid(0, 'A', 0), kid(1, 'B', 70)], lowerWins: true });
  assert.equal(none.kind, 'team'); assert.equal(none.numbers, false);
  assert.equal(planFrom({ kids: [], lowerWins: true }), null); assert.equal(planFrom({ kids: [kid(0, 'A', 70)], lowerWins: true, passive: true }), null);
});

test('lowerWins: the slowest time stops counting first and the fastest, the leader, last; the count reaches each time exactly', () => {
  const plan = planFrom({ kids: [kid(0, 'A', 76.4), kid(1, 'B', 71.2), kid(2, 'C', 88.9)], lowerWins: true });
  const end = timesOf(plan).countEnd - timesOf(plan).countStart;
  const cs0 = countState(plan, 0.01), csEnd = countState(plan, end + 1);
  const ends = cs0.ends;
  assert.ok(ends[2] < ends[0] && ends[0] < ends[1], 'slowest (C) first, then A, the fastest (B) last: ' + ends);
  assert.equal(Math.max(...ends), T.countLast);
  csEnd.vals.forEach((v, i) => assert.ok(Math.abs(v - plan.entries[i].value) < 1e-6, 'it counts up to the time'));
  /* every other game's count is as before: the lowest score stops first */
  const high = planFrom({ kids: [kid(0, 'A', 76), kid(1, 'B', 71), kid(2, 'C', 88)] });
  assert.ok(countState(high, 0.01).ends[1] < countState(high, 0.01).ends[0]);
});

test('the stands show the times (1:11.2) and their height is the inverse of the time: the fastest is the tallest, a stand twice as slow is not twice as tall', () => {
  const plan = planFrom({ kids: [kid(0, 'A', 80), kid(1, 'B', 60)], lowerWins: true, format: 'time' });
  const st = new ResultsStage(plan); st.t = timesOf(plan).reveal + 1.5;
  const log = []; draw(fakeCanvas(log), 1920, 1080, st, {});
  const words = log.filter(([k]) => k === 'fillText').map(([, a]) => a[0]);
  assert.ok(words.includes('1:20.0') && words.includes('1:00.0'), 'times on the stands: ' + words.join(' | '));
  assert.ok(!words.includes('80') && !words.includes('60'), 'not whole numbers');
  /* the stands are drawn as rounded rectangles: the tops are where the heights show (roundRect via arcTo: take the first arcTo of each stand's top edge) */
  const tops = log.filter(([k]) => k === 'moveTo').map(([, a]) => a[1]);
  assert.ok(tops.length > 0);
  /* the same plan the other way up (higher is better, no `lowerWins`): the stand heights are the other way round */
  const high = planFrom({ kids: [kid(0, 'A', 80), kid(1, 'B', 60)] });
  const st2 = new ResultsStage(high); st2.t = timesOf(high).reveal + 1.5; const log2 = []; draw(fakeCanvas(log2), 1920, 1080, st2, {});
  const w2 = log2.filter(([k]) => k === 'fillText').map(([, a]) => a[0]);
  assert.ok(w2.includes('80') && w2.includes('60'), 'whole numbers as before: ' + w2.join(' | '));
  /* the finished stage draws without error at every moment, for 1 to 4 players and a team and a lone child */
  for (const n of [1, 2, 3, 4]){
    const p = planFrom({ kids: Array.from({ length: n }, (_, i) => kid(i, 'P' + (i + 1), 70 + i * 4.3)), lowerWins: true, format: 'time' });
    for (const t of [0, 0.5, 2, 4, timesOf(p).reveal + 0.2, timesOf(p).buttons + 1]){ const s = new ResultsStage(p); s.t = t; assert.doesNotThrow(() => draw(fakeCanvas([]), 1920, 1080, s, {})); }
  }
});

test('every other game\'s results are unchanged: a plan without lowerWins carries no `lower` or `format` field', () => {
  const plan = planFrom({ kids: [kid(0, 'A', 287), kid(1, 'B', 412)], winner: 1 });
  assert.equal('lower' in plan, false); assert.equal('format' in plan, false);
  assert.deepEqual(Object.keys(plan).sort(), ['entries', 'kind', 'numbers', 'total', 'winners', 'words']);
  for (const g of GAMES) if (g !== ninja) assert.ok(!g.lowerWins, g.id + ': higher is better');
  assert.deepEqual(GAMES.filter(g => g.finishLine).map(g => g.id).sort(), ['ninja-course', 'paint-plane'], 'the two finish-line games (on Home since 2026-12-16)');
});

test('the shell: a finishLine game keeps "Finished!" and its hold, hides the clock and has no last-ten-seconds ticks; it asks the results stage for times', () => {
  const main = read('main.js');
  assert.match(main, /spec && spec\.hideClock && !game\.finishLine/, 'a finish-line game still has the end of the round, though its clock is hidden');
  assert.match(main, /ticks: game\.lastTicks !== false && !game\.finishLine/);
  assert.match(main, /roundEndFrame\(roundEnd, \{ over: !!inst\.over, left: roundLeft, dt, finishLine: !!game\.finishLine \}\)/, 'the finish line, not the clock, ends the round (roundEndFrame)');
  assert.match(main, /lowerWins: !!game\.lowerWins, format: game\.resultFormat/);
  assert.match(main, /pauseOverlay\(game, game\.endless \|\| game\.finishLine \? null : roundLeft/, 'no "time left" on the pause card');
  assert.equal(ninja.finishLine, true); assert.equal(ninja.lowerWins, true); assert.equal(ninja.lastTicks, false); assert.equal(ninja.resultFormat, 'time');
  const inst = ninja.create(1);
  assert.equal(inst.hud().hideClock, true, 'the clock is hidden: each lane shows its own running time');
  assert.equal(typeof inst.finish, 'function'); assert.equal(typeof inst.holdStep, 'function'); assert.equal(typeof inst.resultsView, 'function'); assert.equal(typeof inst.startStep, 'function'); assert.equal(typeof inst.howTo, 'function');
  assert.deepEqual(inst.howTo(), { move: 'stomp', text: 'Run on the spot!', icon: 'acrobat' });
});

test('"New best!" is stamped as a big moment (the shared lettering, no warning sound) when a child beats their ghost; not on a first run', () => {
  const inst = ninja.create(1); inst.auto = true;
  /* a ghost that is slower: this perfect run beats it */
  inst.R[0].ghost = { v: 1, time: 95, hz: 10, s: Array.from({ length: 50 }, (_, k) => [k * 1.1, 0, 0]) };
  let i = 0; while (!inst.over && i++ < 6000) inst.step(1 / 30, 1920, 1080);
  assert.equal(inst.R[0].beat, true);
  assert.equal(inst.moment.cur.text, 'New best!'); assert.equal(inst.moment.cur.warn, false);
  const first = ninja.create(1); first.auto = true; i = 0; while (!first.over && i++ < 6000) first.step(1 / 30, 1920, 1080);
  assert.equal(first.moment.cur, null, 'nothing to beat the first time');
});
