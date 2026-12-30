/* The box of the bento Home (0156, 0296; home-model.js bentoItems, bentoPan): one row, the big pick and then the trending games; the lit one is opened up, with the one before it always in view. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { bentoItems, bentoPan, BOX_SHOWN, trendingGames } = await import('../src/ui/home-model.js');

const games = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i }));
const boxOf = (n) => { const [big, ...rest] = games(n); return bentoItems({ big, trending: rest.map(g => ({ kind: 'game', g })) }); };

test('the box (the owner, 2026-12-30): one row, the big pick and then the trending games', () => {
  const box = boxOf(10);
  assert.deepEqual(box.map(i => i.g.id), games(10).map(g => g.id));
  assert.deepEqual(box.slice(0, 3).map(i => i.slot), ['big', 't1', 't2']);
  assert.deepEqual(bentoItems(), [], 'no games: no box');
});

test('the row slides so the lit game and the one before it are on screen, and it never runs past its last game', () => {
  const at = (n) => Array.from({ length: n }, (_, i) => bentoPan(i, n));
  assert.deepEqual(at(10), [0, 0, 1, 2, 3, 4, 5, 6, 6, 6]);
  assert.deepEqual(at(3), [0, 0, 0], 'fewer than fill the screen: it stays');
  for (let i = 0; i < 10; i++){ const p = bentoPan(i, 10); assert.ok(p <= i && i < p + BOX_SHOWN && (i === 0 || p <= i - 1), `game ${i}`); }
});

test('doors: one per group of games, the season first, then the moods and Made by us, worlds while there is room; a Make a game door for a maker with none made', async () => {
  const { doorItems } = await import('../src/ui/all-games-model.js');
  const g = (id) => ({ kind: 'game', g: { id, name: id } });
  const secs = [{ id: 'season', title: 'Winter games', items: [g('a'), g('b')] }, { id: 'world', world: 'outer', title: 'Outer World', items: [g('c'), g('d')] },
    { id: 'move', title: 'Get moving', items: [g('a'), g('c'), g('e'), g('f'), g('h')] }, { id: 'calm', title: 'Wind down', items: [g('b')] }];
  const d = doorItems(secs);
  assert.deepEqual(d.map(x => x.key), ['season', 'move', 'calm', 'world:outer']);
  assert.equal(d[1].n, 5); assert.equal(d[1].games.length, 4, 'four covers for its picture');
  assert.deepEqual(doorItems(secs, { canMake: true }).map(x => x.key), ['season', 'move', 'calm', 'made', 'world:outer']);
  assert.ok(doorItems(secs, { canMake: true }).find(x => x.key === 'made').make);
  assert.equal(doorItems(secs, { max: 3 }).length, 3);
});

test('doors: one picture each, a lead game no door before it leads with (the owner, 2026-12-16, "go with one picture")', async () => {
  const { doorItems } = await import('../src/ui/all-games-model.js');
  const g = (id) => ({ kind: 'game', g: { id, name: id } });
  const secs = [{ id: 'move', title: 'Get moving', items: [g('pop'), g('a')] }, { id: 'versus', title: 'Head to head', items: [g('pop'), g('b'), g('c')] },
    { id: 'calm', title: 'Wind down', items: [g('pop')] }];
  const d = doorItems(secs);
  assert.deepEqual(d.map(x => x.games[0].id), ['pop', 'b', 'pop'], 'Head to head leads with its next game; a door with only a shared game keeps it');
  assert.deepEqual(d[1].games.map(x => x.id), ['b', 'pop', 'c'], 'the rest stay, in order');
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

test('new games: nothing is new the first time; a game that shows up later is new for a week, until it is played', async () => {
  const { newMarks, NEW_DAYS } = await import('../src/ui/home-model.js');
  const day = 864e5, t0 = 1e12;
  const a = newMarks({ ids: ['a', 'b'], seen: null, now: t0 });
  assert.deepEqual(a.seen, { a: 0, b: 0 }); assert.equal(a.fresh.size, 0);
  const b = newMarks({ ids: ['a', 'b', 'c'], seen: a.seen, now: t0 + day });
  assert.deepEqual([...b.fresh], ['c']); assert.equal(b.seen.c, t0 + day);
  assert.equal(newMarks({ ids: ['c'], seen: b.seen, played: { c: t0 }, now: t0 + 2 * day }).fresh.size, 0, 'played: not new');
  assert.equal(newMarks({ ids: ['c'], seen: b.seen, now: t0 + (NEW_DAYS + 1) * day }).fresh.size, 0, 'a week on: not new');
});

test('the bento Home ends with a Grown-ups row holding one Settings tile', async () => {
  const { homeRows } = await import('../src/ui/home-model.js');
  const rows = homeRows({ bento: [{ kind: 'game', g: { id: 'a' }, slot: 'big' }], settings: true });
  assert.deepEqual(rows.at(-1), { id: 'grownups', title: 'Grown-ups', items: [{ kind: 'settings' }] });
  assert.ok(!homeRows({ bento: [{ kind: 'game', g: { id: 'a' }, slot: 'big' }] }).some(r => r.id === 'grownups'));
  assert.deepEqual(homeRows({ bento: [{ kind: 'game', g: { id: 'a' }, slot: 'big' }], moods: { move: [{ kind: 'game', g: { id: 'b' } }] }, settings: true }).map(r => r.id), ['bento', 'grownups'], 'no mood rows below the doors box');
});

test('the bento Home\'s mood rows: each game in one row only, every mood row kept; family-made games only in Made by us (2026-12-15)', async () => {
  const { moodItems } = await import('../src/ui/home-model.js');
  const { MOODS } = await import('../src/services/moods.js');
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

test('the owner\'s big pick leads the featured games in every season (0287), and Home gives the first of them the big spot', async () => {
  const { BIG_PICK, SEASON_FEATURED, featuredGames } = await import('../src/ui/season-games.js'), { GAMES } = await import('../src/games/index.js');
  assert.equal(GAMES.find(g => g.id === BIG_PICK).name, 'Cubo Kart');
  for (const season of Object.keys(SEASON_FEATURED)) assert.equal(featuredGames(season, GAMES)[0].id, BIG_PICK, season);
  assert.match(readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8'), /const big = featuredGames\(season, pool\)\[0\]/);
});

test('the section rows (the owner, 2026-12-16): homeRows puts each group under the box as a titled row of its games; back from All games lands on a group row', async () => {
  const { homeRows, startFocus } = await import('../src/ui/home-model.js');
  const g = (id) => ({ kind: 'game', g: { id, name: id } });
  const bento = [{ kind: 'game', g: { id: 'a' }, slot: 'big' }];
  const rows = homeRows({ bento, groups: [{ key: 'season', title: 'Winter games', items: [g('a'), g('b')] }, { key: 'move', title: 'Get moving', items: [g('c')] }, { key: 'calm', title: 'Wind down', items: [] }], gifts: [] });
  assert.deepEqual(rows.map(r => r.id), ['bento', 'grp:season', 'grp:move'], 'one row per group with games, right under the box; an empty group has no row');
  assert.equal(rows[1].title, 'Winter games');
  assert.equal(rows[2].group, 'move');
  assert.deepEqual(startFocus(rows, { all: true }), { row: 2, col: 0 }, 'back up from All games below Home: the last group row');
  assert.deepEqual(startFocus(rows, { all: 'season' }), { row: 1, col: 0 }, 'back from a group\'s own page: its row');
});

test('Favorites (the owner, 2026-12-16): the most played games, most first; each game in one group row, Favorites in Made by us\'s place', async () => {
  const { favouriteGames, homeGroups } = await import('../src/ui/home-model.js');
  const g = (id, moods) => ({ id, name: id, moods });
  const pool = [g('a', ['move']), g('b', ['move', 'team']), g('c', ['team']), g('d', ['calm']), g('e', ['move'])];
  assert.deepEqual(favouriteGames({ pool, plays: { c: 5, a: 2 }, played: { a: 10, d: 20 } }).map(x => x.id), ['c', 'a', 'd'], 'by plays; a game only in the older played list counts once');
  assert.deepEqual(favouriteGames({ pool, plays: {}, played: {} }), [], 'nothing played: no favorites');
  const fav = favouriteGames({ pool, plays: { c: 5 } });
  const groups = homeGroups({ season: { title: 'Winter games', games: [pool[0]] }, worlds: [], pool, fav });
  const keys = groups.map(x => x.key);
  assert.equal(keys[0], 'season');
  assert.ok(!keys.includes('made'), 'no Made by us row');
  assert.ok(keys.indexOf('fav') > keys.indexOf('calm'), 'Favorites after the moods (Made by us\'s old place)');
  const ids = groups.filter(x => x.key !== 'fav').flatMap(x => x.items.map(i => i.g.id));
  assert.equal(new Set(ids).size, ids.length, 'each game in only one group row');
  assert.deepEqual([...new Set(ids)].sort(), pool.map(x => x.id).sort(), 'and every game in one');
});
