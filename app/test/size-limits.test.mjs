/* Every game and every screen keeps to its own size limit (app/budget.json, units; tools/sizes.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { overLimit, unitSizes } from '../tools/sizes.mjs';

test('no game or screen is over its own limit', () => assert.deepEqual(overLimit().map(u => u.words), []));
test('every bigger limit in budget.json is still needed: it is for a game or screen that is there', async () => {
  const { units } = JSON.parse((await import('node:fs')).readFileSync(new URL('../budget.json', import.meta.url), 'utf8')), ids = unitSizes().map(u => u.id);
  for (const id of Object.keys(units.own)) assert.ok(ids.includes(id), id);
});
