/* A game built into the app always wins over an old download of it from the Store (Pop Party was a Store game once; an old download
   kept playing the old 3:00 Pop Party after the app updated). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../src/games/index.js';
import { BUILT_IN, isBuiltIn } from '../src/services/library.js';

test('every built-in game is known as built in, Pop Party and Keep It Up among them', () => {
  for (const g of GAMES) assert.ok(isBuiltIn(g.id), g.id);
  assert.ok(BUILT_IN.has('pop-party') && BUILT_IN.has('keep-it-up'));
  assert.equal(isBuiltIn('some-store-game'), false);
});

test('the library never places a download over a built-in game, deletes old downloads of one, and never downloads one', () => {
  const src = readFileSync(new URL('../src/services/library.js', import.meta.url), 'utf8');
  const load = src.slice(src.indexOf('async load()'), src.indexOf('async install('));
  assert.match(load, /if \(isBuiltIn\(rec\.id\) && !over\)\{.*st\.delete\(rec\.id\).*continue;/, 'load: an old download of a built-in game is deleted and skipped');
  assert.match(load, /const over = isBuiltIn\(rec\.id\) && rec\.over && feedCopyWins\(rec\.manifest\);/, 'load: only the feed\'s newer copy of it is kept');
  const install = src.slice(src.indexOf('async install('), src.indexOf('async preview('));
  assert.match(install, /if \(isBuiltIn\(entry\.id\) && !over\)/, 'install: a built-in game is not downloaded');
  assert.match(install, /const over = isBuiltIn\(entry\.id\) && !!entry\.auto && feedCopyWins\(entry\);/, 'install: only the feed\'s newer copy of it is');
  const place = src.slice(src.indexOf('function place('), src.indexOf('function place(') + 200);
  assert.match(place, /if \(isBuiltIn\(g\.id\) && !over\) return;/, 'place: the last guard');
});
