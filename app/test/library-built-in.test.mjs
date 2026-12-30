/* One of Orlis Play's own games is never replaced by an old download of it from the Store (Pop Party was a Store game once; an old download
   kept playing the old 3:00 Pop Party after the app updated). A newer version of one comes another way: services/own-games.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../src/games/index.js';
import { BUILT_IN, isBuiltIn } from '../src/services/library.js';

test('every one of our own games is known as ours, Pop Party and Keep It Up among them', () => {
  for (const g of GAMES) assert.ok(isBuiltIn(g.id), g.id);
  assert.ok(BUILT_IN.has('pop-party') && BUILT_IN.has('keep-it-up'));
  assert.equal(isBuiltIn('some-store-game'), false);
});

test('the library never places a download over one of ours, deletes old downloads of one, and never downloads one', () => {
  const src = readFileSync(new URL('../src/services/library.js', import.meta.url), 'utf8');
  const load = src.slice(src.indexOf('async load()'), src.indexOf('async install('));
  assert.match(load, /if \(isBuiltIn\(rec\.id\) \|\| rec\.auto\)\{.*st\.delete\(rec\.id\).*continue;/, 'load: an old download of one is deleted and skipped');
  const install = src.slice(src.indexOf('async install('), src.indexOf('async preview('));
  assert.match(install, /if \(isBuiltIn\(entry\.id\)\)/, 'install: one of ours is not downloaded');
  const place = src.slice(src.indexOf('function place('), src.indexOf('function place(') + 200);
  assert.match(place, /if \(isBuiltIn\(g\.id\)\) return;/, 'place: the last guard');
});
