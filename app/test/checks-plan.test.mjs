/* What a pull request is checked on (tools/touches.mjs, only() and testFiles()): one game's change leaves the other games out, anything shared leaves out nothing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const { only, testFiles } = await import('../../tools/touches.mjs');
const G = 'app/src/games/', all = testFiles(null);

test('a change to a game\'s own folder, tests, docs and catalogue line keeps to that game; documents touch no game', () => {
  assert.deepEqual(only([G + 'pop-party/game.js', G + 'catalogue.gen.json', 'app/test/pop-party.test.mjs', 'docs/fun-guide.md']), ['pop-party']);
  assert.deepEqual(only(['docs/fun-guide.md', 'CLAUDE.md']), []);
});
test('anything shared, the screens, the tests\' harness, the checks or a file nobody knows: everything is checked', () => {
  for (const f of ['app/kit/index.js', 'app/src/main.js', 'app/src/ui/menu/home.js', 'app/src/toolbox/cursor.js', 'app/src/assets/pictures/sun.webp', 'app/public/x.webp', 'app/package.json', 'app/budget.json', G + 'index.js', G + 'types/run.js', G + 'gone/game.js',
    'app/test/harness/cubo-rig.mjs', 'app/test/home.test.mjs', 'app/tools/every-game.mjs', 'app/tools/playtest/rig.mjs', 'tools/touches.mjs', '.github/workflows/games.yml', 'server/src/main.js', 'new/file'])
    assert.equal(only([G + 'pop-party/game.js', f]), null, f);
});
test('a game\'s change runs its own tests and the shared ones, not the other games\'', () => {
  const run = new Set(testFiles(['pop-party']));
  for (const f of ['pop-party', 'pop-party-beat', 'games', 'game-imports', 'dpr-transform', 'home-page', 'catalogue', 'own-games', 'budget', 'checks-plan']) assert.ok(run.has(`test/${f}.test.mjs`), f);
  for (const f of ['tumble-town', 'cubo-create-e2e-1', 'session-e2e']) assert.ok(!run.has(`test/${f}.test.mjs`) && all.includes(`test/${f}.test.mjs`), f);
});
