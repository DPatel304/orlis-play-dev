/* Small things the all-games playtest (2026-12-16) found in many games: GO! hung faded over the first second of play, a "0" clock sat beside "Finished!",
   and the sun was drawn behind the players' badges in the top left corner (Big Swing, Ninja Course). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { START } = await import('../src/games/round-start.js');
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

test('GO! is gone within three quarters of a second of play', () => {
  assert.ok(START.goShown + START.goLift <= 0.75, `GO! lasts ${START.goShown + START.goLift} s`);
  assert.ok(START.goShown >= 0.4, 'still long enough to read');
});

test('while "Finished!" holds, the shell hides the clock', () => {
  assert.match(read('main.js'), /roundEnd && roundEnd\.holding\) spec = \{ \.\.\.spec, hideClock: true \}/);
});

test('the sun keeps clear of the badges in the top left corner', () => {
  const ninja = read('games/ninja-course/stages.js');
  const x = Number(/const SUN_X = ([\d.]+);/.exec(ninja)[1]);
  assert.ok(x > 0.4 && x < 0.8, 'Ninja Course\'s sun is right of the middle, left of the clock: ' + x);
  assert.ok(!/A\.sun\(g, 330/.test(ninja) && !/translate\(330/.test(ninja), 'no sun at the old corner spot');
  const swing = read('games/big-swing/ballfield.js');
  assert.equal((swing.match(/drawPic\(c, 'sun'/g) || []).length, (swing.match(/cornerSafe\(c, W, [^)]*\), \(\) => drawPic\(c, 'sun'/g) || []).length, 'every painted sun in Big Swing fades out near the corner');
});
