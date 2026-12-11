/* docs/kit-words.md (the creator kit's words and pieces on one page, for threads making a quick game) matches the kit. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUT, page } from '../tools/kit-words.mjs';

test('docs/kit-words.md is current (run node tools/kit-words.mjs in app/)', () => {
  assert.equal(readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'), page());
});
