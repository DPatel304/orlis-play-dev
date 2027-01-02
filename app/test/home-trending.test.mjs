/* The games in Home's box (0289, 0320; home-model.js trendingGames): the family's favorites, the new games, the owner's picks, then the fallback. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { trendingGames } = await import('../src/ui/menu/home-model.js');
const { ROW_PICKS, rowPicks } = await import('../src/ui/menu/season-games.js');
const { GAMES } = await import('../src/games/index.js');

const pool = Array.from({ length: 20 }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i })), by = (...n) => n.map(i => pool[i]);
const ids = (items) => items.map(i => i.g.id);

test('the family\'s favorites lead (eight at most, so new games are always seen), then the New games, the picks and the fallback; each once', () => {
  assert.deepEqual(ids(trendingGames({ picks: by(5, 2), fresh: by(8, 9), fav: by(3, 5), fallback: by(4) })), ['g3', 'g5', 'g8', 'g9', 'g2', 'g4']);
  assert.deepEqual(ids(trendingGames({ fav: pool.slice(0, 10), fresh: by(15) })).slice(7), ['g7', 'g15']);
});

test('the big game is not among them, even when it is a pick; twelve at most, three whole blocks', () => {
  const row = ids(trendingGames({ picks: by(5, 2), skip: ['g5'], fallback: pool }));
  assert.equal(row.length, 12); assert.equal(row[0], 'g2'); assert.ok(!row.includes('g5'));
});

test('Home shows the owner\'s picks (0286) and the New games there too', () => {
  assert.deepEqual(rowPicks(GAMES).map(g => g.id), ROW_PICKS, 'every pick is on Home');
  assert.match(readFileSync(new URL('../src/ui/menu/home.js', import.meta.url), 'utf8'), /trendingGames\(\{[^\n]*picks: rowPicks\(pool\), fresh: newGames/);
});
