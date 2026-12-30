/* What the app hands a downloaded game in its sealed frame (services/sandbox.js): only the models and pictures its code names, and Orlis's fonts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { WORKER_PRELUDE } = await import('../src/services/sandbox.js');
const { modelFamilies } = await import('../src/toolbox/model-slots.js');
const { slotsNamed } = await import('../src/toolbox/art-slots.js');

test('the app hands a game only the model families and picture slots its code names', () => {
  /* (under Node there are no model files, so no family is named) */
  assert.deepEqual(modelFamilies(`const a = 'pterry-longneck'`), []);
  assert.deepEqual(modelFamilies('nothing here'), []);
  assert.deepEqual(slotsNamed(`pic('sun'); pic("ground-top@dino")`, { sun: 1, 'ground-top@dino': 1, moon: 1 }), ['sun', 'ground-top@dino']);
});

test('the fonts go in through the app\'s own worker start, never the game\'s file', () => {
  assert.match(WORKER_PRELUDE, /m\.t!=='fonts'/);
  assert.doesNotMatch(readFileSync(new URL('../kit/runtime/main.js', import.meta.url), 'utf8'), /FontFace/, 'the game runtime (in every packed game) reaches for no fonts itself');
});
