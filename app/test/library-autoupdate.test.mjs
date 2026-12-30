/* Downloaded games update themselves when the app starts (0081): newer versions swapped in one at a time, the old copy kept on any
   failure, a game being played swapped only after its round. The Store, the sandbox and storage are stubs (library.io). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games/index.js';
import { library } from '../src/services/library.js';

const real = { ...library.io };
const saved = [];
let live = 0, maxLive = 0, fails = new Set(), kitTooNew = new Set(), order = [];
library.io.fetchRec = async (e) => {
  live++; maxLive = Math.max(maxLive, live); order.push(e.id);
  await new Promise(r => setTimeout(r, 5));
  live--;
  if (fails.has(e.id)) throw new Error('The download didn\'t work. Try again.');
  if (kitTooNew.has(e.id)) throw new Error('This game needs a newer Orlis Play. Check for updates first.');
  return { id: e.id, version: e.version, manifest: { id: e.id, version: e.version } };
};
library.io.start = async (rec) => ({ id: rec.id, name: rec.id, store: { version: rec.version } });
library.io.save = async (rec) => { saved.push(rec.id + '@' + rec.version); };

const entry = (id, version, extra = {}) => ({ id, version, name: id, ...extra });
function setup(have){
  for (const id of [...library.installed.keys()]) library.installed.delete(id);
  library.updateFailed.clear(); saved.length = 0; order.length = 0; fails = new Set(); kitTooNew = new Set(); live = maxLive = 0;
  for (const [id, v] of Object.entries(have)){ library.installed.set(id, v); GAMES.unshift({ id, name: id, old: true, store: { version: v } }); }
}
function cleanup(){
  for (const id of [...library.installed.keys()]){ const i = GAMES.findIndex(g => g.id === id); if (i >= 0) GAMES.splice(i, 1); library.installed.delete(id); }
}
const inGames = (id) => GAMES.find(g => g.id === id);

test('a newer version is downloaded, saved and swapped in; the same or an older one is left alone', async () => {
  setup({ a: '1.0', b: '2.0', c: '2.0' });
  const told = [];
  const done = await library.autoUpdate([entry('a', '1.1'), entry('b', '2.0'), entry('c', '1.9')], { updated: (g) => told.push(g.id) });
  assert.deepEqual(done, ['a']);
  assert.equal(library.installed.get('a'), '1.1');
  assert.ok(!inGames('a').old, 'the new copy is in GAMES');
  assert.equal(inGames('a').store.version, '1.1');
  assert.deepEqual(saved, ['a@1.1']);
  assert.deepEqual(told, ['a']);
  assert.ok(inGames('b').old && inGames('c').old);
  assert.equal(library.updateFailed.size, 0);
  cleanup();
});

test('a built-in game, a draft, a submission and a game that is not installed are never touched', async () => {
  const built = GAMES.find(g => g.id === 'pop-party');
  setup({ x: '1.0', y: '1.0', z: '1.0' });
  const done = await library.autoUpdate([entry('pop-party', '9.0'), entry('x', '2.0', { draft: true }), entry('y', '2.0', { submission: 's1' }), entry('z', '2.0', { trial: true }), entry('new-one', '1.0')]);
  assert.deepEqual(done, []);
  assert.deepEqual(order, []);
  assert.equal(GAMES.find(g => g.id === 'pop-party'), built);
  assert.ok(!library.installed.has('pop-party') && !library.installed.has('new-one'));
  cleanup();
});

test('a failed download keeps the old copy, and the game shows in the updates row; the others still update', async () => {
  setup({ a: '1.0', b: '1.0' });
  fails.add('a');
  const done = await library.autoUpdate([entry('a', '1.1'), entry('b', '1.1')]);
  assert.deepEqual(done, ['b']);
  assert.equal(library.installed.get('a'), '1.0');
  assert.ok(inGames('a').old, 'old copy still plays');
  assert.deepEqual([...library.updateFailed], ['a']);
  assert.deepEqual(saved, ['b@1.1']);
  cleanup();
});

test('a version that needs a newer kit keeps the old copy and is left for the Update tile', async () => {
  setup({ a: '1.0' });
  kitTooNew.add('a');
  assert.deepEqual(await library.autoUpdate([entry('a', '2.0')]), []);
  assert.equal(library.installed.get('a'), '1.0');
  assert.ok(inGames('a').old);
  assert.ok(library.updateFailed.has('a'));
  assert.deepEqual(saved, []);
  cleanup();
});

test('a failure while starting or saving keeps the old copy too', async () => {
  setup({ a: '1.0' });
  const start = library.io.start; library.io.start = async () => { throw new Error('would not start'); };
  await library.autoUpdate([entry('a', '1.1')]);
  library.io.start = start;
  assert.ok(inGames('a').old && library.updateFailed.has('a') && library.installed.get('a') === '1.0');
  const save = library.io.save; library.io.save = async () => { throw new Error('disk full'); };
  library.updateFailed.clear();
  await library.autoUpdate([entry('a', '1.1')]);
  library.io.save = save;
  assert.ok(inGames('a').old && library.updateFailed.has('a') && library.installed.get('a') === '1.0');
  cleanup();
});

test('a game being played is swapped only after the round ends (and waits in the updates row meanwhile)', async () => {
  setup({ a: '1.0', b: '1.0' });
  let playing = true;
  const p = library.autoUpdate([entry('a', '1.1'), entry('b', '1.1')], { busy: (id) => playing && id === 'a' });
  await new Promise(r => setTimeout(r, 40));
  assert.ok(inGames('a').old, 'still the old copy mid-round');
  assert.equal(library.installed.get('a'), '1.0');
  assert.ok(library.updateFailed.has('a'), 'waiting shows as an update to get');
  assert.deepEqual(saved, [], 'nothing saved yet (a is first in line)');
  library.roundEnded();
  await new Promise(r => setTimeout(r, 10));
  assert.ok(inGames('a').old, 'a roundEnded while still playing changes nothing');
  playing = false;
  library.roundEnded();
  const done = await p;
  assert.deepEqual(done, ['a', 'b']);
  assert.ok(!inGames('a').old && library.installed.get('a') === '1.1');
  assert.ok(!library.updateFailed.has('a'));
  cleanup();
});

test('one download at a time, in the Store\'s order', async () => {
  setup({ a: '1.0', b: '1.0', c: '1.0' });
  await library.autoUpdate([entry('a', '1.1'), entry('b', '1.1'), entry('c', '1.1')]);
  assert.equal(maxLive, 1);
  assert.deepEqual(order, ['a', 'b', 'c']);
  const p1 = library.autoUpdate([entry('a', '1.2')]), p2 = library.autoUpdate([entry('a', '1.2')]);
  assert.equal(p1, p2, 'a second call while one is running joins it');
  await p1;
  cleanup();
});

test('offline, signed out or no list: nothing happens, nothing throws', async () => {
  setup({ a: '1.0' });
  for (const none of [null, undefined, [], {}, 'x']) assert.deepEqual(await library.autoUpdate(none), []);
  assert.deepEqual(order, []);
  assert.ok(inGames('a').old && library.updateFailed.size === 0);
  cleanup();
});

test('restore the real io', () => { Object.assign(library.io, real); assert.equal(library.io.fetchRec, real.fetchRec); });
