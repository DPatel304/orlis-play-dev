/* The catalogue (0199): the app starts with what each game is (catalogue.gen.json) and loads a game's code when it starts (loadGame). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../src/games/catalogue.gen.json' with { type: 'json' };
import { entryOf, saysOf } from '../tools/build-catalogue.mjs';
import { SOURCES, GAMES, LABS, byId, loadGame } from '../src/games/index.js';

test('the catalogue is what the games say they are (after changing a game\'s name, moods, colours or players: node tools/build-catalogue.mjs)', async () => {
  assert.deepEqual(Object.keys(DATA).sort(), Object.keys(SOURCES).sort(), 'one entry for every game');
  for (const [id, load] of Object.entries(SOURCES)){
    assert.deepEqual(DATA[id], entryOf((await load()).default), `${id}: run node tools/build-catalogue.mjs`);
  }
});

test('a game\'s code is loaded only when it starts: the catalogue imports no game, and loading fills in an entry, or a copy of it, and the entry it came from', async () => {
  const src = readFileSync(new URL('../src/games/index.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /^import [^;]* from '\.\/(?!catalogue\.gen\.json)/m, 'no game imported up front');
  for (const id of Object.keys(SOURCES)) assert.match(src, new RegExp(`'${id}': \\(\\) => import\\('`));
  const pop = byId('pop-party'), copy = { ...DATA['pop-party'], back: 1 };
  assert.equal(await loadGame(copy), copy);
  assert.equal(typeof copy.create, 'function'); assert.equal(copy.back, 1, 'the copy keeps its own fields');
  assert.equal(typeof pop.create, 'function');
  const store = { id: 'a-store-game', create(){} };
  assert.equal(await loadGame(store), store); assert.equal(await loadGame(null), null);
  assert.ok(GAMES.every(g => DATA[g.id]), 'every listed game is in the catalogue');
});

test('every game on Home and in LABS says what it is in one line (its `blurb`)', () => {
  assert.deepEqual([...GAMES, ...LABS].filter(g => !(DATA[g.id].blurb?.length > 10 && DATA[g.id].blurb.length <= 140)).map(g => g.id), []);
});

test('a game\'s orlis.json (what Home shows, read without the game) and its code agree on its name and moods', () => {
  for (const g of [...GAMES, ...LABS]){
    const says = saysOf(g.id); if (!says.id) continue;      /* (another game in the same folder) */
    assert.equal(says.name, g.name, g.id); assert.deepEqual(says.moods, g.moods, g.id);
  }
});
