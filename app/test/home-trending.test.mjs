/* The trending games in Home's box (0289; home-model.js trendingGames): the owner's picks, the new games, then the family's own. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { trendingGames } = await import('../src/ui/menu/home-model.js');
const { ROW_PICKS, rowPicks } = await import('../src/ui/menu/season-games.js');
const { GAMES } = await import('../src/games/index.js');

const pool = Array.from({ length: 20 }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i })), by = (...n) => n.map(i => pool[i]);
const ids = (items) => items.map(i => i.g.id);

test('trending: the picks in their order, the New games, the recent ones, the favourites, then the fallback; each once', () => {
  const row = ids(trendingGames({ pool, picks: by(5, 2), fresh: by(8, 9), played: { g1: 8, g0: 9, g5: 7 }, fav: by(3, 1), fallback: by(4) }));
  assert.deepEqual(row, ['g5', 'g2', 'g8', 'g9', 'g0', 'g1', 'g3', 'g4']);
});

test('the big game is not among them, even when it is a pick; twelve at most, three whole blocks', () => {
  const row = ids(trendingGames({ pool, picks: by(5, 2), skip: ['g5'], fallback: pool }));
  assert.equal(row.length, 12); assert.equal(row[0], 'g2'); assert.ok(!row.includes('g5'));
});

test('Home shows the owner\'s picks (0286) and the New games there', () => {
  assert.deepEqual(rowPicks(GAMES).map(g => g.id), ROW_PICKS, 'every pick is on Home');
  assert.match(readFileSync(new URL('../src/ui/menu/home.js', import.meta.url), 'utf8'), /trendingGames\(\{[^\n]*picks: rowPicks\(pool\), fresh: newGames/);
});
