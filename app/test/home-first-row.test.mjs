/* Home's first row and the box (the owner, 2026-12-17): "in the first row, it should be 'continue playing' in the first position, then any new games, followed by commonly
   played family games", and "The big bento tiles should be reserved for featured games that I select" (home-model.js jumpBackIn, bentoItems). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { jumpBackIn, bentoItems, playItems } = await import('../src/ui/home-model.js');

const games = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i }));
const ids = (items) => items.filter(i => i.kind === 'game').map(i => i.g.id);

test('the first row: Continue playing, then the New games, then the family\'s own', () => {
  const pool = games(10), by = (id) => pool.find(g => g.id === id);
  const row = jumpBackIn({ cont: by('g0'), pool, played: { g0: 9, g1: 8, g2: 7 }, fresh: [by('g8'), by('g9')], fav: [by('g3')], fallback: [by('g4')] });
  assert.deepEqual(ids(row).slice(0, 6), ['g0', 'g8', 'g9', 'g1', 'g2', 'g3']);
  assert.equal(row[0].cont, true, 'Continue playing is tagged');
  assert.deepEqual(row.filter(i => i.fresh).map(i => i.g.id), ['g8', 'g9']);
  assert.deepEqual(ids(jumpBackIn({ pool, played: { g1: 5 }, fresh: [by('g9')] })).slice(0, 2), ['g9', 'g1'], 'with nothing to continue, New leads');
  assert.equal(new Set(ids(row)).size, ids(row).length, 'each game once');
});

test('the owner\'s picks lead the first row after Continue playing, in their order, also when the box shows them; then the row is as before (0286)', async () => {
  const { ROW_PICKS, rowPicks } = await import('../src/ui/season-games.js'), { GAMES } = await import('../src/games/index.js');
  assert.deepEqual(rowPicks(GAMES).map(g => g.id), ROW_PICKS, 'every pick is on Home');
  const pool = games(20), picks = [pool[5], pool[2], pool[7]], own = { pool, played: { g1: 8 }, fresh: [pool[8]], skip: ['g2', 'g3'], fallback: pool };
  assert.deepEqual(ids(jumpBackIn({ ...own, cont: pool[7], picks })).slice(0, 5), ['g7', 'g5', 'g2', 'g8', 'g1']);
  assert.equal(jumpBackIn({ ...own, picks }).length, jumpBackIn(own).length + picks.length, 'they take no room from the others');
  assert.match(readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8'), /jumpBackIn\(\{[^\n]*picks: rowPicks\(pool\)/);
});

test('the box holds the Featured picks; a New game is never put there in their place', () => {
  const pool = games(8);
  const play = playItems({ pool, played: { g5: 3 }, last: 'g5' });
  const board = { id: 'board', name: 'Board' };   /* (as on Home: the wide spot is Cubo's Board Game, or the week's Family challenge) */
  const box = bentoItems({ play, featured: [pool[1], pool[2]], wide: board, keepCont: false, surprise: true, fresh: ['g6', 'g7'] });
  assert.deepEqual(ids(box).filter(id => id !== 'board'), ['g1', 'g2'], 'the two Featured games');
  /* one Featured game here: the other spot takes a family game, not a New one */
  const short = bentoItems({ play: playItems({ pool, played: {} }), featured: [pool[3]], wide: board, keepCont: false, surprise: true, fresh: ['g0', 'g1'] });
  assert.equal(ids(short)[0], 'g3');
  assert.ok(!ids(short).some(id => id === 'g0' || id === 'g1'), 'no New game in the box');
  /* a New game the owner featured stays in the box */
  assert.deepEqual(ids(bentoItems({ play, featured: [pool[6], pool[2]], wide: board, keepCont: false, surprise: true, fresh: ['g6'] })).filter(id => id !== 'board'), ['g6', 'g2']);
});

test('Home passes the New games to the first row and the box', () => {
  const src = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(src, /bentoItems\(\{[^\n]*fresh: newGames\.map/);
  assert.match(src, /jumpBackIn\(\{[^\n]*fresh: newGames/);
});
