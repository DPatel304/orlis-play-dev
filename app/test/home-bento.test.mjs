/* The bento Home's box (0156; the doors box since 2026-12-15, the owner's "option 5"; home-model.js bentoItems, bentoMove): a fixed template of spots, filled in order; the remote
   moves one cell at a time, on the column or row it came in on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { bentoItems, bentoMove, bentoCells, playItems, BENTO_SLOTS } = await import('../src/ui/home-model.js');

const games = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i }));
const slots = (items) => items.map(i => i.slot);

test('the doors box (2026-12-15, "option 5"): Continue playing big (2026-12-16), the wide spot top right, the Featured games under it, then the doors', () => {
  const pool = games(52);
  const play = playItems({ pool, last: 'g7' });
  const doors = ['season', 'move', 'team', 'versus', 'calm', 'made'].map(key => ({ key, sec: key, title: key, n: 3, fresh: 0, games: [] }));
  const box = bentoItems({ play, featured: [pool[30], pool[7], pool[31]], doors });
  assert.deepEqual(slots(box), ['big', 'top', 'm1', 'f1', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6']);
  const cont = box[0]; assert.equal(cont.g.id, 'g7'); assert.ok(cont.cont, 'the big spot: the game last played, Continue playing (the owner, 2026-12-16)');
  assert.equal(box.find(i => i.slot === 'm1').g.id, 'g30', 'under the wide spot: the first Featured game');
  assert.equal(box[1].g.id, 'g31', 'top: the next Featured game (the last played is in Continue playing)');
  assert.equal(new Set(box.filter(i => i.g).map(i => i.g.id)).size, 4, 'no game twice');
  assert.deepEqual(box.filter(i => i.kind === 'door').map(i => i.cells), [[1, 10, 3, 3], [11, 20, 3, 3], [21, 30, 3, 3], [31, 40, 3, 3], [41, 50, 3, 3], [51, 60, 3, 3]], 'six doors share the bottom row');
  assert.deepEqual(bentoItems({ play, doors: doors.slice(0, 4) }).filter(i => i.kind === 'door').map(i => i.cells[1]), [15, 30, 45, 60], 'four doors, evenly');
  assert.deepEqual(bentoItems({ play: [] }), [], 'no games: no box');
});

test('the remote in the doors box: one cell over from the lit tile\'s edge, on the column it came in on; null at the edges', () => {
  const doors = ['season', 'move', 'team', 'versus', 'calm', 'made'].map(key => ({ key, sec: key, title: key, n: 3, fresh: 0, games: [] }));
  const box = bentoItems({ play: playItems({ pool: games(20) }), doors });
  const at = (slot) => box.findIndex(i => i.slot === slot), go = (from, dir, anchor) => { const r = bentoMove(box, at(from), dir, anchor); return r ? box[r.idx].slot : null; };
  assert.equal(go('big', 'right'), 'top');
  assert.equal(go('big', 'right', { r: 2 }), 'm1', 'on the row it came in on');
  assert.equal(go('top', 'down'), 'm1');
  assert.equal(go('m1', 'right'), 'f1');
  assert.equal(go('big', 'down'), 'd1');
  assert.equal(go('big', 'down', { c: 25 }), 'd3', 'on the column it came in on');
  assert.equal(go('f1', 'down'), 'd5');
  assert.equal(go('d6', 'up'), 'f1');
  assert.equal(go('d2', 'up'), 'big');
  assert.equal(go('d1', 'right'), 'd2');
  assert.equal(go('d1', 'down'), null, 'down from the doors: out of the box (to the rows)');
  assert.equal(go('big', 'up'), null);
  assert.equal(go('d1', 'left'), null, 'left from the first door: Cubo');
  assert.equal(BENTO_SLOTS.length, 11);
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

test('the top spot holds a given game (Cubo\'s Board Game, 2026-12-14); it is not in the box twice', () => {
  const pool = games(12), board = { id: 'cubo-board', name: "Cubo's Board Game" };
  const box = bentoItems({ play: playItems({ pool: [...pool, board] }), wide: board });
  const w = box.find(i => i.slot === 'top');
  assert.equal(w.kind, 'game'); assert.equal(w.g.id, 'cubo-board');
  assert.equal(box.filter(i => i.g && i.g.id === 'cubo-board').length, 1, 'once');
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

test('the Featured three fill the big spot, the top spot and the one under it, in order (nothing played yet; 2026-12-15)', async () => {
  const { featuredGames, SEASON_FEATURED } = await import('../src/ui/season-games.js');
  assert.deepEqual(SEASON_FEATURED.winter, ['pop-party', 'sky-painter', 'white-water']);
  const pool = [...games(6), { id: 'pop-party', name: 'Pop Party' }, { id: 'sky-painter', name: 'Sky Painter' }, { id: 'white-water', name: 'Rapid Riders' }];
  const box = bentoItems({ play: playItems({ pool }), featured: featuredGames('winter', pool) });
  assert.deepEqual(['big', 'top', 'm1'].map(sl => box.find(i => i.slot === sl).g.id), ['pop-party', 'sky-painter', 'white-water']);
});

test('the owner\'s big pick has the big spot in every season, also when it is the game last played, and the season\'s Featured games follow (0287)', async () => {
  const { BIG_PICK, SEASON_FEATURED, featuredGames } = await import('../src/ui/season-games.js'), { GAMES } = await import('../src/games/index.js');
  assert.equal(GAMES.find(g => g.id === BIG_PICK).name, 'Cubo Kart');
  for (const season of Object.keys(SEASON_FEATURED)) for (const last of [null, BIG_PICK, 'crumbs']){
    const play = playItems({ pool: GAMES, played: last ? { [last]: 10 } : {}, last }), box = bentoItems({ play, featured: featuredGames(season, GAMES), pin: BIG_PICK, challenge: { id: 'x' }, keepCont: false, surprise: true });
    assert.deepEqual(['big', 'm1'].map(sl => box.find(i => i.slot === sl).g.id), [BIG_PICK, SEASON_FEATURED[season][0]], `${season}, last ${last}`);
  }
  assert.match(readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8'), /bentoItems\(\{[^\n]*pin: BIG_PICK/);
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

test('Favorites (the owner, 2026-12-16): the most played games, most first; a tile in the box under the wide spot while there are any; each game in one group row, Favorites in Made by us\'s place', async () => {
  const { favouriteGames, homeGroups, bentoItems, playItems, heroOf } = await import('../src/ui/home-model.js');
  const g = (id, moods) => ({ id, name: id, moods });
  const pool = [g('a', ['move']), g('b', ['move', 'team']), g('c', ['team']), g('d', ['calm']), g('e', ['move'])];
  assert.deepEqual(favouriteGames({ pool, plays: { c: 5, a: 2 }, played: { a: 10, d: 20 } }).map(x => x.id), ['c', 'a', 'd'], 'by plays; a game only in the older played list counts once');
  assert.deepEqual(favouriteGames({ pool, plays: {}, played: {} }), [], 'nothing played: no favorites');
  const fav = favouriteGames({ pool, plays: { c: 5 } });
  const box = bentoItems({ play: playItems({ pool }), fav });
  const f1 = box.find(i => i.slot === 'f1'); assert.equal(f1.kind, 'fav', 'the Favorites tile under the wide spot');
  assert.equal(heroOf(f1).name, 'Favorites');
  assert.equal(bentoItems({ play: playItems({ pool }) }).find(i => i.slot === 'f1').kind, 'game', 'no favorites yet: a game there');
  const groups = homeGroups({ season: { title: 'Winter games', games: [pool[0]] }, worlds: [], pool, fav });
  const keys = groups.map(x => x.key);
  assert.equal(keys[0], 'season');
  assert.ok(!keys.includes('made'), 'no Made by us row');
  assert.ok(keys.indexOf('fav') > keys.indexOf('calm'), 'Favorites after the moods (Made by us\'s old place)');
  const ids = groups.filter(x => x.key !== 'fav').flatMap(x => x.items.map(i => i.g.id));
  assert.equal(new Set(ids).size, ids.length, 'each game in only one group row');
  assert.deepEqual([...new Set(ids)].sort(), pool.map(x => x.id).sort(), 'and every game in one');
});

test('Continue playing leads the row under the box (the owner, 2026-12-16): the last game, tagged, then the season\'s hand-picked games without it; the box keeps the Featured games, not the last game again', async () => {
  const { homeGroups, bentoItems, playItems } = await import('../src/ui/home-model.js');
  const g = (id, moods = ['move']) => ({ id, name: id, moods });
  const pool = [g('a'), g('b'), g('c'), g('d'), g('e')];
  const play = playItems({ pool, played: { c: 10 }, last: 'c' });
  assert.ok(play[0].again && play[0].g.id === 'c');
  const groups = homeGroups({ season: { title: 'Winter games', games: [pool[0], pool[2], pool[1]] }, worlds: [], pool, cont: play[0].g });
  assert.deepEqual(groups[0].items.map(i => i.g.id), ['c', 'a', 'b'], 'Continue first, then the list without it');
  assert.equal(groups[0].items[0].cont, true);
  const box = bentoItems({ play, featured: [pool[2], pool[3]], keepCont: false });
  assert.ok(!box.some(i => i.cont), 'no Continue tile in the box');
  assert.ok(!box.some(i => i.g && i.g.id === 'c'), 'the last game is not in the box too');
  assert.equal(box.find(i => i.slot === 'big').g.id, 'd', 'the first Featured game left is the big one');
  assert.equal(bentoItems({ play, featured: [pool[3]] }).find(i => i.slot === 'big').cont, true, 'by default (keepCont) the box still has it');
});

test('Jump back in (the owner, 2026-12-16, "one job each"): Continue playing, then recent, then favourites, then the fallback; each once, none from the box, at most max', async () => {
  const { jumpBackIn } = await import('../src/ui/home-model.js');
  const g = (id) => ({ id, name: id });
  const [a, b, c, d, e, f] = ['a', 'b', 'c', 'd', 'e', 'f'].map(g);
  const pool = [a, b, c, d, e, f];
  const row = jumpBackIn({ cont: a, pool, played: { a: 9, b: 5, c: 7 }, fav: [d, b], fallback: [e, f, a], skip: ['c'], max: 5 });
  assert.deepEqual(row.map(i => i.g.id), ['a', 'b', 'd', 'e', 'f'], 'a (continue), b (recent; c is in the box), d (favourite), then the fallback');
  assert.equal(row[0].cont, true);
  assert.deepEqual(jumpBackIn({ pool, fallback: [e, f], max: 3 }).map(i => i.g.id), ['e', 'f'], 'a new family: the fallback only, no Continue tile');
});

test('The box of two games (the owner, 2026-12-16, "two games"): the big spot and a wide one under the challenge, no fourth tile; the remote moves between them', async () => {
  const { bentoItems, bentoMove, playItems } = await import('../src/ui/home-model.js');
  const g = (id) => ({ id, name: id });
  const pool = ['a', 'b', 'c', 'd'].map(g);
  const box = bentoItems({ play: playItems({ pool }), featured: [pool[2], pool[1]], challenge: { id: 'x' }, keepCont: false, two: true });
  assert.deepEqual(box.map(i => i.slot), ['big', 'top', 'mw']);
  assert.deepEqual(box.filter(i => i.g).map(i => i.g.id), ['c', 'b'], 'the Featured two, in order');
  assert.equal(bentoMove(box, 2, 'up').idx, 1, 'up from the wide game: the challenge');
  assert.equal(bentoMove(box, 2, 'left').idx, 0, 'left: the big game');
  assert.equal(bentoMove(box, 0, 'right', { r: 2 }).idx, 2, 'right from the big game, low: the wide game');
  assert.equal(bentoMove(box, 2, 'down'), null, 'down: the row under the box');
});
