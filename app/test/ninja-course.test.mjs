/* Ninja Course from its own folder (0140): the real game, played without a body (its `auto` mode), finishes a round
   for one runner and for four, with a time for each. (The Course type's rules are tested in course-type.test.mjs.) */
import test from 'node:test';
import assert from 'node:assert/strict';
import game from '../src/games/ninja-course/game.js';

const play = (n, mode) => { const g = game.create(n); g.auto = mode; let i = 0; while (!g.over && i++ < 200 * 30) g.step(1 / 30, 1920, 1080); return g; };

test('Ninja Course plays a whole round from its own folder, one runner and four', () => {
  assert.equal(game.id, 'ninja-course');
  for (const n of [1, 4]) for (const mode of [true, 'idle']){
    const g = play(n, mode);
    assert.ok(g.over, `${n} runner(s), auto ${mode}: the round ends`);
    const times = g.tally();
    assert.equal(times.length, n);
    for (const r of times) assert.ok(Number.isFinite(r.value) && r.value > 0, 'a finish time for every runner: ' + r.value);
  }
});
