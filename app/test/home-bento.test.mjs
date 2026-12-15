/* The bento Home's box (0156, four columns since 2026-12-14; home-model.js bentoItems, bentoMove): a fixed template of spots, filled in order; the remote
   moves one cell at a time, on the column or row it came in on. */
import test from 'node:test';
import assert from 'node:assert/strict';
const { bentoItems, bentoMove, bentoCells, playItems, BENTO_SLOTS } = await import('../src/ui/home-model.js');

const games = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i }));
const slots = (items) => items.map(i => i.slot);

test('52 games: the next game big, Continue playing bottom left, Find new games, one featured (the season\'s first), Surprise me, two more, Make a game wide (four columns, 2026-12-14)', () => {
  const pool = games(52);
  const play = playItems({ pool, last: 'g7' });
  const box = bentoItems({ play, featured: [pool[30], pool[7], pool[31]], discover: true, make: true });
  assert.deepEqual(slots(box), ['big', 'top', 'f1', 'tall', 'm1', 'm2', 'wide']);
  assert.equal(box[0].g.id, 'g30', 'the big spot: the first Featured game');
  const cont = box.find(i => i.slot === 'm1'); assert.equal(cont.g.id, 'g7'); assert.ok(cont.cont, 'the game last played: Continue playing, bottom left (2026-12-15)');
  assert.equal(box[1].kind, 'discover', 'Find new games tops the third column');
  assert.equal(box[2].g.id, 'g31', 'the next Featured game (the last played is in Continue playing)');
  assert.equal(box[3].kind, 'surprise');
  assert.deepEqual(box.slice(4, 6).map(i => i.g.id), ['g7', 'g0']);
  assert.equal(box[6].kind, 'slot');
  assert.equal(new Set(box.filter(i => i.g).map(i => i.g.id)).size, 4, 'no game twice');
});

test('no Discover: two featured games in the third column; no Make a game: one more game is the wide spot', () => {
  const box = bentoItems({ play: playItems({ pool: games(9) }), discover: false, make: false });
  assert.deepEqual(slots(box), ['big', 'top', 'f1', 'tall', 'm1', 'm2', 'wide']);
  assert.ok(box.filter(i => i.slot !== 'tall').every(i => i.kind === 'game'), 'all games, and Surprise me');
  assert.equal(new Set(box.filter(i => i.g).map(i => i.g.id)).size, 6, 'no game twice');
  assert.deepEqual(bentoItems({ play: [] }), [], 'no games: no box');
  assert.equal(BENTO_SLOTS.length, 7);
});

test('the remote in the box: one cell over from the lit tile\'s edge, on the column it came in on; null at the edges', () => {
  const box = bentoItems({ play: playItems({ pool: games(20) }), discover: true, make: true });
  const at = (slot) => box.findIndex(i => i.slot === slot), go = (from, dir, anchor) => { const r = bentoMove(box, at(from), dir, anchor); return r ? box[r.idx].slot : null; };
  assert.equal(go('big', 'right'), 'top');
  assert.equal(go('big', 'right', { r: 2 }), 'f1', 'on the row it came in on');
  assert.equal(go('top', 'right'), 'tall');
  assert.equal(go('top', 'down'), 'f1');
  assert.equal(go('tall', 'down'), 'wide', 'down from the tall Surprise me is the wide spot under it');
  assert.equal(go('wide', 'down'), null, 'down from the bottom row: out of the box (to the rows)');
  assert.equal(go('big', 'up'), null, 'up from the top: out of the box (to Cubo\'s face)');
  assert.equal(go('big', 'down'), 'm1');
  assert.equal(go('big', 'down', { c: 2 }), 'm2', 'on the column it came in on');
  assert.equal(go('f1', 'down'), 'wide');
  assert.equal(go('wide', 'up', { c: 4 }), 'tall');
  assert.equal(go('m1', 'left'), null);
});

test('below the box, the grid: one row whole, the tile you are on 1.5 times the others, the next row\'s title peeking (2026-12-15, mock-up C)', async () => {
  const { gridY, gridShown, GRID_TOP, GRID_SCALE, GRID_LIT, LAYOUT } = await import('../src/ui/home-model.js');
  assert.equal(GRID_LIT, 1.5);
  assert.equal(gridY(1, 1), GRID_TOP, 'the first row below the box at the top');
  assert.deepEqual([1, 2, 3, 4].filter(k => gridShown(k, 1)), [1, 2], 'one whole row and the next peeking');
  assert.equal(gridY(2, 2), GRID_TOP, 'focus on the second row: it moves to the top');
  const tile = LAYOUT.rowH * GRID_SCALE, litBottom = gridY(1, 1) + tile / 2 + tile * GRID_LIT / 2;   /* (the lit tile grows from its middle, clean-home.css) */
  assert.ok(litBottom <= 100, 'the lit tile is whole');
  assert.ok(gridY(2, 1) - 17.5 > litBottom && gridY(2, 1) - 17.5 < 100, 'the next row: its title peeks below the lit tile');
  assert.ok(!gridShown(0, 1), 'the box itself is not part of the grid');
});

test('the wide spot can hold a given game (Cubo\'s Board Game, 2026-12-14) in place of Make a game; it is not in the box twice', () => {
  const pool = games(12), board = { id: 'cubo-board', name: "Cubo's Board Game" };
  const box = bentoItems({ play: playItems({ pool: [...pool, board] }), discover: false, make: true, wide: board });
  assert.deepEqual(slots(box), ['big', 'top', 'f1', 'tall', 'm1', 'm2', 'wide']);
  const w = box.find(i => i.slot === 'wide');
  assert.equal(w.kind, 'game'); assert.equal(w.g.id, 'cubo-board');
  assert.ok(!box.some(i => i.kind === 'slot'), 'no Make a game tile');
  assert.equal(box.filter(i => i.g && i.g.id === 'cubo-board').length, 1, 'once');
});

test('NEW tags: nothing is new the first time; a game that shows up later is new for a week, until it is played', async () => {
  const { newMarks, NEW_DAYS } = await import('../src/ui/home-model.js');
  const day = 864e5, t0 = 1e12;
  const a = newMarks({ ids: ['a', 'b'], seen: null, now: t0 });
  assert.deepEqual(a.seen, { a: 0, b: 0 }); assert.equal(a.tag.size, 0);
  const b = newMarks({ ids: ['a', 'b', 'c'], seen: a.seen, now: t0 + day });
  assert.deepEqual([...b.tag], ['c']); assert.equal(b.seen.c, t0 + day);
  assert.equal(newMarks({ ids: ['c'], seen: b.seen, played: { c: t0 }, now: t0 + 2 * day }).tag.size, 0, 'played: not new');
  assert.equal(newMarks({ ids: ['c'], seen: b.seen, now: t0 + (NEW_DAYS + 1) * day }).tag.size, 0, 'a week on: not new');
});

test('the bento Home ends with a Grown-ups row holding one Settings tile', async () => {
  const { homeRows } = await import('../src/ui/home-model.js');
  const rows = homeRows({ bento: [{ kind: 'surprise', slot: 'tall' }], settings: true });
  assert.deepEqual(rows.at(-1), { id: 'grownups', title: 'Grown-ups', items: [{ kind: 'settings' }] });
  assert.ok(!homeRows({ bento: [{ kind: 'surprise', slot: 'tall' }] }).some(r => r.id === 'grownups'));
});

test('the bento Home\'s mood rows: each game in one row only, every mood row kept; family-made games only in Made by us (2026-12-15)', async () => {
  const { moodItems } = await import('../src/ui/home-model.js');
  const { MOODS } = await import('../src/ui/moods.js');
  const { GAMES } = await import('../src/games/index.js');
  const pool = GAMES.concat([{ id: 'mine', name: 'Mine', made: { makerId: 'x' } }]);
  const all = moodItems({ pool }), twice = MOODS.flatMap(k => (all[k] || []).map(i => i.g.id));
  assert.ok(new Set(twice).size < twice.length, '(without unique, some game is in two rows)');
  const m = moodItems({ pool, unique: true }), ids = MOODS.flatMap(k => (m[k] || []).map(i => i.g.id));
  assert.equal(new Set(ids).size, ids.length, 'no game twice');
  assert.ok(!ids.includes('mine'));
  assert.equal(new Set(ids).size, new Set(twice.filter(id => id !== 'mine')).size, 'every game still has a row');
  assert.ok(MOODS.every(k => !(all[k] || []).length || (m[k] || []).length), 'no mood row is emptied');
});

test('the tall spot is All games when there is the page (2026-12-15), else Surprise me', () => {
  const pool = games(12), play = playItems({ pool });
  assert.equal(bentoItems({ play, all: true }).find(i => i.slot === 'tall').kind, 'all');
  assert.equal(bentoItems({ play }).find(i => i.slot === 'tall').kind, 'surprise');
});

test('the Featured three fill the big spot and the two beside it, in order (2026-12-15)', async () => {
  const { featuredGames, SEASON_FEATURED } = await import('../src/ui/season-games.js');
  assert.deepEqual(SEASON_FEATURED.winter, ['pop-party', 'sky-painter', 'white-water']);
  const pool = [...games(6), { id: 'pop-party', name: 'Pop Party' }, { id: 'sky-painter', name: 'Sky Painter' }, { id: 'white-water', name: 'Rapid Riders' }];
  const box = bentoItems({ play: playItems({ pool }), featured: featuredGames('winter', pool), all: true });
  assert.deepEqual(['big', 'top', 'f1'].map(sl => box.find(i => i.slot === sl).g.id), ['pop-party', 'sky-painter', 'white-water']);
});
