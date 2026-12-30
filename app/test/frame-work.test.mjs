/* The slowdown check (tools/frame-work.mjs): what counts as heavier than main, and as too heavy for anyone. */
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { heavier, tooHeavy } from '../tools/frame-work.mjs';

const { work: limits } = JSON.parse(readFileSync(new URL('../budget.json', import.meta.url), 'utf8')), was = { draws: 200, soft: 3, gl: 0, tris: 0 };
test('a small change in the drawing work passes; twice as many calls, or many new blurs, does not', () => {
  assert.deepEqual(heavier({ ...was, draws: 250, soft: 9 }, was, limits), []);
  assert.equal(heavier({ ...was, draws: 450, soft: 30 }, was, limits).length, 2);
  assert.deepEqual(heavier(was, undefined, limits), [], 'a new game has nothing to compare with');
});
test('a new game has the limits every game has', () => {
  assert.deepEqual(tooHeavy(was, limits), []); assert.equal(tooHeavy({ ...was, tris: 5000 }, limits).length, 1);
  assert.deepEqual(tooHeavy({ ...was, draws: 5000 }, { ...limits, own: { a: { draws: 6000 } } }, 'a'), [], 'one with its own limit');
});
