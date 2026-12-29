/* The tools' "is this game in 3D?" (test/harness/cubo-rig.mjs) goes by a game's own code, not by its id or folder. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { in3d } from './harness/cubo-rig.mjs';

test('a game in 3D is known by its code, also one that only builds on another', () => {
  for (const id of ['turbo-cubo', 'turbo-cubo-painted', 'two-headed-cubo-3d', 'two-headed-cubo-painted', 'cubo-board']) assert.ok(in3d(id), id);
  for (const id of ['two-headed-cubo', 'pop-party', 'mirror-cubo', 'no-such-game']) assert.ok(!in3d(id), id);
});
