/* One pull request changes one game, or none (0311): what tools/touches.mjs --one-thing lets through. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const { mixed, onPurpose } = await import('../../tools/touches.mjs');
const G = 'app/src/games/';

test('one game with its tests, its line in the catalogue and its song is one thing; so is a change to the UI or the kit alone', () => {
  assert.equal(mixed([G + 'pop-party/game.js', G + 'pop-party/orlis.json', 'app/test/pop-party.test.mjs', G + 'index.js', G + 'catalogue.gen.json', 'app/src/audio/songs.js']), null);
  assert.equal(mixed(['app/src/ui/menu/home.js', 'app/src/main.js', 'app/kit/index.js', 'app/test/home.test.mjs']), null);
});
test('a game with the UI, the kit or another game is not', () => {
  for (const f of ['app/src/ui/menu/home.js', 'app/kit/index.js', 'app/src/kit2d/index.js', 'app/src/tracking/pose.js', 'app/src/main.js', G + 'types/run.js'])
    assert.deepEqual(mixed([G + 'pop-party/game.js', f]), { games: ['pop-party'], shared: [f] });
  assert.deepEqual(mixed([G + 'pop-party/game.js', G + 'leaf-pile/game.js']).games, ['pop-party', 'leaf-pile']);
});
test('a shared picture, model or sound is not changed in place: a different look is a new file (0314)', () => {
  assert.deepEqual(mixed(['app/src/assets/pictures/sun.webp']), { games: [], shared: ['app/src/assets/pictures/sun.webp'] });
  assert.equal(mixed([G + 'ninja-course/art/cube-planet.webp']), null, 'a game\'s own may change');
});
test('the description may say it is on purpose, with a reason', () => {
  assert.ok(onPurpose('What\n\nShared on purpose: the helper moves out of the game'));
  assert.ok(onPurpose('**Shared on purpose:** why')); assert.ok(!onPurpose('Shared on purpose:') && !onPurpose('') && !onPurpose(null));
});
