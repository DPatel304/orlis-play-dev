/* Every quick game in app/kit/games/ (made from the creator kit's words only) passes the kit's own checks, as `orlis check` runs them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from '../src/toolbox/creator-kit.js';

const dir = fileURLToPath(new URL('../kit/games/', import.meta.url));
for (const id of readdirSync(dir).filter(f => statSync(join(dir, f)).isDirectory())){
  test(`quick game ${id} passes the kit's checks`, () => {
    const game = readFileSync(join(dir, id, 'game.js'), 'utf8'), manifest = JSON.parse(readFileSync(join(dir, id, 'orlis.json'), 'utf8'));
    assert.equal(manifest.id, id);
    assert.deepEqual(check({ game, manifest }), []);
  });
}
