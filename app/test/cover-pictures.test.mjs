/* The games' cover pictures (the owner, 2026-12-18: "as light and quick as possible"): every game on Home and in LABS has its pictures in its own folder,
   made from its `cover` by tools/cover-pictures.mjs, so Home shows pictures and loads none of the games' code to start. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { GAMES, LABS, SOURCES } from '../src/games/index.js';
import { BIG_GAMES } from '../src/ui/menu/season-games.js';

const dir = new URL('../src/games/', import.meta.url);
const RUN = 'run node tools/cover-pictures.mjs and commit what it makes';

test('every game has its pictures in its folder: the square close-up, the wide scene, and the big spot\'s close-up for the games that can have it', () => {
  for (const { id } of [...GAMES, ...LABS]) for (const f of ['cover', 'cover-wide', ...(BIG_GAMES.includes(id) ? ['cover-big'] : [])]) assert.ok(existsSync(new URL(`${id}/${f}.webp`, dir)), `${id}/${f}.webp (${RUN})`);
  for (const f of globSync('*/cover*.webp', { cwd: dir })){
    assert.ok(SOURCES[f.split(/[\\/]/)[0]], f + ': a game that is there');
    assert.ok(readFileSync(new URL(f, dir)).length < 160_000, f + ': small');
  }
});
