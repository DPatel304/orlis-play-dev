/* A built-in game, updated with no app update (the owner, 2026-12-17: "If a game is updated or added, that should be handled within the home
   screen and not require any restart"): the games feed's copy plays in its place only when it is a different game from the one built in, packed
   for this app's kit library, and never in development (built-in-sources.js feedCopyWins); taken out, or matched by an updated app, the built-in
   copy is back in its spot. The Store, the sandbox and storage are stubs (library.io). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../src/games/index.js';
import { library } from '../src/services/library.js';
import { feedCopyWins, otherKit, setBuiltInSources } from '../src/services/built-in-sources.js';
import { plan } from '../src/services/live-games.js';
import { homeGameIds, mergedAt } from '../kit/build-feed.mjs';

const H = (c) => c.repeat(64);
const BUILT = { lib: H('a'), codes: { 'pop-party': H('1'), 'sky-painter': H('2') } };
const copy = (id, source, more = {}) => ({ id, name: id, version: '261218.0900', sha256: 'x', auto: true, source, lib: H('a'), ...more });

test('the feed copy wins only when it differs, is for this kit library, and this is a real build', () => {
  assert.equal(feedCopyWins(copy('pop-party', H('9')), BUILT), true);
  assert.equal(feedCopyWins(copy('pop-party', H('1')), BUILT), false, 'the same game as built in');
  assert.equal(feedCopyWins(copy('pop-party', H('9'), { lib: H('b') }), BUILT), false, 'packed for another kit library');
  assert.equal(feedCopyWins(copy('pop-party', H('9'), { lib: undefined }), BUILT), false);
  assert.equal(feedCopyWins(copy('pop-party', undefined), BUILT), false);
  assert.equal(feedCopyWins(copy('tumble-town', H('9')), BUILT), false, 'a built-in game that does not pack (3D) is never stood in for');
  assert.equal(feedCopyWins(copy('pop-party', H('9')), { dev: true }), false, 'development: your own folder always plays');
  assert.equal(feedCopyWins(copy('pop-party', H('9'))), false, 'under Node, as in development, nothing is noted');
});

test('the plan: a changed built-in game is fetched; the same one is left alone; one playing from the feed goes back when the app catches up', () => {
  const wins = (e) => feedCopyWins(e, BUILT);
  assert.deepEqual(plan([copy('pop-party', H('9')), copy('sky-painter', H('2'))], new Map(), new Set(), { wins }).fetch.map(e => e.id), ['pop-party']);
  const installed = new Map([['pop-party', '261218.0900']]);
  assert.deepEqual(plan([copy('pop-party', H('1'))], installed, new Set(['pop-party']), { overHere: new Set(['pop-party']), wins }).remove, ['pop-party']);
  assert.deepEqual(plan([], installed, new Set(), { overHere: new Set(['pop-party']), wins }).remove, ['pop-party'], 'taken out of the Store');
  assert.deepEqual(plan([copy('pop-party', H('9'), { version: '261219.0900' })], installed, new Set(['pop-party']), { overHere: new Set(['pop-party']), wins }).update.map(e => e.id), ['pop-party']);
});

test('installed, the copy takes the built-in game\'s spot on Home; removed, the built-in one is back in it', async () => {
  const real = { ...library.io };
  const at = GAMES.findIndex(g => g.id === 'pop-party'), original = GAMES[at];
  const len = GAMES.length;
  setBuiltInSources(BUILT);
  try {
    library.io.fetchRec = async (e) => ({ id: e.id, version: e.version, auto: true, manifest: { id: e.id, version: e.version, source: e.source, lib: e.lib } });
    library.io.start = async (rec) => ({ id: rec.id, name: 'Pop Party', fromFeed: true });
    library.io.save = async () => {};
    library.io.drop = async () => {};
    const g = await library.install(copy('pop-party', H('9')));
    assert.equal(g.fromFeed, true);
    assert.equal(GAMES.findIndex(x => x.id === 'pop-party'), at, 'the same spot');
    assert.equal(GAMES[at].fromFeed, true);
    assert.equal(GAMES.length, len, 'not twice');
    assert.ok(library.overHere().has('pop-party'));
    /* the same game as built in: not downloaded */
    const same = await library.install(copy('sky-painter', H('2')));
    assert.equal(same, GAMES.find(x => x.id === 'sky-painter'));
    await library.remove('pop-party');
    assert.equal(GAMES[at], original, 'the built-in copy is back');
    assert.equal(GAMES.length, len);
    assert.ok(!library.overHere().has('pop-party') && !library.installed.has('pop-party'));
  } finally {
    Object.assign(library.io, real); setBuiltInSources(null);
    if (GAMES[at] !== original) GAMES[at] = original;
  }
});

test('the feed sends out only the games on Home: never one in LABS or in a folder no list names', () => {
  const ids = homeGameIds(`export const SOURCES = {\n  'alpha': () => import('./alpha/game.js'),\n  'beta': () => import('./beta/game.js'),\n  'gamma': () => import('./gamma/game.js')\n};\nexport const GAMES = [\n  'alpha', 'beta'\n].map(entry)\n  .filter(x => x);\nexport const LABS = ['gamma'];`);
  assert.deepEqual([...ids], ['alpha', 'beta']);
  const real = homeGameIds();
  assert.ok(real.has('pop-party') && real.has('keep-it-up'));
  assert.ok(!real.has('spring-sandbox'), 'a folder no list names');
});

test('the app build notes what each built-in game is; development and tests note nothing', () => {
  const cfg = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
  assert.match(cfg, /command === 'build' \? await builtInSources\(\) : \{ dev: true \}/);
});

test('a game never goes back to an older copy: not when the feed is behind the app, and not when the newest copy needs the next app update', () => {
  const built = { ...BUILT, at: '261218.1000' };
  assert.equal(feedCopyWins(copy('pop-party', H('9'), { version: '261218.0900' }), built), false, 'packed before this app was merged');
  assert.equal(feedCopyWins(copy('pop-party', H('9'), { version: '261218.1100' }), built), true);
  const over = { overHere: new Set(['pop-party']), wins: (e) => feedCopyWins(e, BUILT), later: (e) => otherKit(e, BUILT) };
  const p = plan([copy('pop-party', H('8'), { version: '261219.0900', lib: H('b') })], new Map([['pop-party', '261218.0900']]), new Set(['pop-party']), over);
  assert.deepEqual([p.fetch, p.update, p.remove], [[], [], []], 'the copy playing stays until the app catches up');
});

test('every game on Home is built into the app, and the app and the feed date their games the same way', async () => {
  assert.deepEqual([...homeGameIds()].filter(id => !readFileSync(new URL('../src/games/index.js', import.meta.url), 'utf8').includes(`./${id}/game.js`)), []);
  assert.match(mergedAt(), /^\d{6}\.\d{4}$/);
});
