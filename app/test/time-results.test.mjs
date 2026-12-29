/* Times in the results stage (Ninja Course, 0265: how long each child lasted, the longest wins): the stands write them as 1:12.4. And the shell's finish line (0103 point 5): a game with
   `finishLine` ends when it says so and keeps its "Finished!" and its hold, but hides the clock and has no last-ten-seconds ticks. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
globalThis.requestAnimationFrame = () => 0;
const RS = await import('../src/games/results-stage.js');
const { planFrom, timesOf, ResultsStage, T, timeText, draw, WORDS } = RS;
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

test('format time: the longest time wins, and every stand shows its own', () => {
  const plan = planFrom({ kids: [kid(0, 'A', 80), kid(1, 'B', 60)], format: 'time', winner: 0 });
  assert.equal(plan.kind, 'players'); assert.deepEqual(plan.winners, [0]); assert.equal(plan.words, WORDS.winner);
  const st = new ResultsStage(plan), log = []; st.t = timesOf(plan).reveal + 1.5; draw(fakeCanvas(log), 1920, 1080, st, {});
  const words = log.filter(([k]) => k === 'fillText').map(([, a]) => a[0]);
  assert.ok(words.includes('1:20.0') && words.includes('1:00.0'), 'times on the stands: ' + words.join(' | '));
  assert.equal(planFrom({ kids: [kid(0, 'A', 74.3)], format: 'time' }).total, 74.3);
  assert.equal('format' in planFrom({ kids: [kid(0, 'A', 287)] }), false, 'other games count in whole numbers');
});

test('the shell: a finishLine game keeps "Finished!" and its hold, hides the clock and has no last-ten-seconds ticks', () => {
  const main = read('main.js');
  assert.match(main, /spec && spec\.hideClock && !game\.finishLine/, 'a finish-line game still has the end of the round, though its clock is hidden');
  assert.match(main, /ticks: game\.lastTicks !== false && !game\.finishLine/);
  assert.match(main, /roundEndFrame\(roundEnd, \{ over: !!inst\.over, left: roundLeft, dt, finishLine: !!game\.finishLine \}\)/, 'the finish line, not the clock, ends the round (roundEndFrame)');
  assert.match(main, /format: game\.resultFormat/);
  assert.deepEqual(GAMES.filter(g => g.finishLine).map(g => g.id).sort(), ['crowd-cubo', 'museum-heist', 'ninja-course', 'paint-plane', 'turbo-cubo'], 'the finish-line games');
  assert.match(main, /pauseOverlay\(game, game\.endless \|\| game\.finishLine \? null : roundLeft/, 'no "time left" on the pause card');
  assert.equal(ninja.finishLine, true); assert.equal(ninja.lastTicks, false); assert.equal(ninja.resultFormat, 'time');
  const inst = ninja.create(1);
  assert.equal(inst.hud().hideClock, true, 'the clock is hidden: the run has its own time');
  assert.equal(typeof inst.holdStep, 'function'); assert.equal(typeof inst.startStep, 'function'); assert.equal(typeof inst.howTo, 'function');
  assert.deepEqual(inst.howTo(), { move: 'jump', text: 'Jump, duck and reach up!', icon: 'acrobat' });
});
