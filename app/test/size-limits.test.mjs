/* Every game and every screen keeps to its own size limit (app/budget.json, units; tools/sizes.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadSizes, overLimit, unitSizes } from '../tools/sizes.mjs';

test('no game or screen is over its own limit', () => assert.deepEqual(overLimit().map(u => u.words), []));
test('no game on Home or in LABS is over its download limit', async () => {
  const all = await downloadSizes(); assert.ok(all.length > 45);
  assert.deepEqual(all.filter(d => d.download > d.limit.download || d.song > d.limit.song).map(d => `${d.id} downloads ${d.download} KB of ${d.limit.download}, and a song of ${d.song} KB of ${d.limit.song}. Make it smaller, or give it a bigger limit in app/budget.json (units, own) and say why.`), []);
});
test('every bigger limit in budget.json is still needed: it is for a game or screen that is there', async () => {
  const { units } = JSON.parse((await import('node:fs')).readFileSync(new URL('../budget.json', import.meta.url), 'utf8')), ids = unitSizes().map(u => u.id);
  for (const id of Object.keys(units.own)) assert.ok(ids.includes(id), id);
});
