/* The wall of one group of games (ui/menu/game-wall.js), the groups and rows Home makes of a library of any size (home-model.js), and the moods and kind of every game. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };
const press = (key, repeat = false) => { for (const fn of [...keyHandlers]) fn({ key, repeat, preventDefault(){}, stopImmediatePropagation(){} }); };

const { gameWall, stride, PER_LINE } = await import('../src/ui/menu/game-wall.js');
const { hooks } = await import('../src/ui/menu/home.js');
const { doors } = await import('../src/services/doors.js');
const { allGroups, groupRows, startFocus, ROW_MAX } = await import('../src/ui/menu/home-model.js');
const { MOODS, MOOD_TITLES, KINDS, kindOf, madeMoods, cleanMoods, validMoods, moodsOf } = await import('../src/services/moods.js');
const { GAMES, LABS, about } = await import('../src/games/index.js');

const kinds = Object.keys(KINDS);
const many = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: String.fromCharCode(65 + i % 26) + ' game ' + i, moods: [MOODS[i % 4]], kind: kinds[i % kinds.length], icon: { cols: ['#336699', '#224466'], glyph: 'star' } }));
function wall(groups, key){
  const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
  const calls = [], page = gameWall({ groups, key, onPlay: (g) => calls.push('play:' + g.id), onBack: () => calls.push('back') });
  return { ui, page, calls };
}

test('every game, built in or a lab (hidden ones too), has moods, from the fixed set, and pop party and its friends are where the owner said', () => {
  assert.deepEqual(MOODS, ['move', 'team', 'versus', 'calm']);
  assert.deepEqual(MOOD_TITLES, { move: 'Get moving', team: 'Play as a team', versus: 'Head to head', calm: 'Wind down' });
  for (const x of [...GAMES, ...LABS]){
    assert.ok(Array.isArray(x.moods) && x.moods.length > 0, `${x.id} has moods`);
    assert.ok(validMoods(x.moods), `${x.id}: moods from the fixed set, none twice: ${x.moods}`);
  }
  const m = (id) => [...GAMES, ...LABS].find(x => x.id === id).moods;
  assert.deepEqual(m('pop-party'), ['move', 'versus']);
  assert.deepEqual(m('leaf-pile'), ['move', 'versus']);
  assert.deepEqual(m('sky-painter'), ['team', 'calm']);
  assert.deepEqual(m('keep-it-up'), ['team']);
  assert.ok(m('ptero-flight').includes('calm'));
});

test('moods are cleaned and validated: only the fixed ones, in the fixed order, once each', () => {
  assert.deepEqual(cleanMoods(['calm', 'move', 'nap', 'move']), ['move', 'calm']);
  assert.deepEqual(cleanMoods('move'), []); assert.deepEqual(cleanMoods(undefined), []);
  assert.equal(validMoods(['move', 'team']), true); assert.equal(validMoods([]), true);
  assert.equal(validMoods(['move', 'move']), false); assert.equal(validMoods(['fast']), false); assert.equal(validMoods('move'), false);
  assert.deepEqual(moodsOf({ store: { moods: ['calm'] } }), ['calm'], 'a Store game keeps them in its store details');
  assert.deepEqual(moodsOf({ moods: ['team'], store: { moods: ['calm'] } }), ['team']);
});

test('a game made from pictures gets moods from its recipe where it maps: Together is a team game, Who wins? head to head, Collect and Dodge move; else none', () => {
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'apple', job: 'collect' }], mode: 'together' } }), ['move', 'team']);
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'apple', job: 'dodge' }], mode: 'versus' } }), ['move', 'versus']);
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'cake', job: 'stack' }], mode: 'together' } }), ['team']);
  assert.deepEqual(madeMoods({ picks: { things: [{ id: 'ball', job: 'keepup' }] } }), []);
  assert.deepEqual(madeMoods({}), []);
});

test('every game has a kind, from the fixed set; a downloaded game keeps its own in its store details', () => {
  for (const x of [...GAMES, ...LABS]) assert.ok(kindOf(about(x)), `${x.id}: ${about(x).kind}`);
  assert.equal(kindOf({ store: { kind: 'race' } }), 'race'); assert.equal(kindOf({}), null); assert.equal(kindOf({ kind: 'nap' }), null);
});

test('the rows of a big library: at most ROW_MAX games each, games not shown above first, and a last tile that opens the whole group', () => {
  const pool = many(500), rows = groupRows(allGroups({ pool, fav: pool.slice(0, 3) }));
  assert.deepEqual(rows.map(r => r.key), ['fav', ...MOODS, ...kinds, 'az']);
  assert.equal(rows[0].items.length, 3, 'a short group has no See all');
  for (const r of rows.slice(1)){
    assert.equal(r.items.length, ROW_MAX + 1);
    assert.equal(r.items.at(-1).kind, 'more'); assert.equal(r.items.at(-1).key, r.key);
  }
  assert.equal(rows.at(-1).items.at(-1).n, 500, 'A to Z holds every game');
  const ids = rows.slice(0, -1).flatMap(r => r.items.filter(i => i.g).map(i => i.g.id));
  assert.equal(new Set(ids).size, ids.length, 'no game twice while there are others to show');
  assert.deepEqual(startFocus(rows.map(r => ({ id: 'grp:' + r.key, group: r.key, items: r.items })), { all: 'race' }), { row: rows.findIndex(r => r.key === 'race'), col: ROW_MAX }, 'back from a wall: on the tile that opened it');
});

test('the rows of a small library: a kind whose games are all in the rows above has no row; a world and a mood keep theirs', () => {
  const pool = many(12), rows = groupRows(allGroups({ pool, worlds: [{ id: 'outer', title: 'Outer World', games: pool.slice(0, 2) }] }));
  assert.deepEqual(rows.map(r => r.key), [...MOODS, 'world:outer', 'az']);
});

test('the games played here lead their group, the latest first; A to Z is by name', () => {
  const groups = allGroups({ pool: many(30), played: { g4: 1, g8: 2 } });
  assert.deepEqual(groups.find(x => x.key === MOODS[0]).games.slice(0, 3).map(g => g.id), ['g8', 'g4', 'g0']);
  const az = groups.at(-1).games.map(g => g.name); assert.deepEqual(az, [...az].sort((a, b) => a.localeCompare(b)));
});

test('the wall: only the lines near the lit one are on the page, wherever it is in 500 games', () => {
  const { ui, page } = wall(allGroups({ pool: many(500) }), 'az');
  assert.equal(ui.querySelector('.wtitle').textContent, 'A to Z');
  for (const i of [0, 250, 499]){ page.focus(i); assert.ok(page.tiles().has(i)); assert.ok(page.tiles().size <= 7 * PER_LINE, `${page.tiles().size} tiles at ${i}`); }
  assert.equal(ui.querySelectorAll('.htile').length, page.tiles().size);
  page.leave(); assert.equal(keyHandlers.length, 0);
});

test('the wall by remote: left and right, lines up and down in the same column, a controller\'s L and R four lines; it stops at the ends; Up from the first line and Back go Home', () => {
  const { page, calls } = wall(allGroups({ pool: many(50) }), 'az');      /* (8 lines and 2 games) */
  press('ArrowLeft'); assert.equal(page.pos, 0);
  press('ArrowRight'); press('ArrowRight'); press('ArrowRight'); press('ArrowDown'); assert.equal(page.pos, 9);
  press('PageDown'); assert.equal(page.pos, 33); press('PageDown'); assert.equal(page.pos, 49, 'the short last line: its last game');
  press('ArrowRight'); press('ArrowDown'); assert.equal(page.pos, 49);
  press('PageUp'); press('PageUp'); press('PageUp'); assert.equal(page.pos, 1);
  assert.deepEqual(calls, []);
  press('ArrowUp', true); assert.deepEqual(calls, [], 'a held Up stops at the top');
  press('ArrowUp'); press('Escape'); press('Backspace'); assert.deepEqual(calls, ['back', 'back', 'back']);
  page.leave();
});

test('holding Down goes faster, and A to Z shows the letter it is passing; another group shows none', () => {
  assert.deepEqual([0, 4, 5, 11, 12, 60].map(stride), [1, 1, 2, 2, 4, 4]);
  for (const [key, shows] of [['az', true], [MOODS[0], false]]){
    const { ui, page } = wall(allGroups({ pool: many(500) }), key);
    press('ArrowDown'); for (let i = 0; i < 6; i++) press('ArrowDown', true);
    const letter = ui.querySelector('.wletter'); assert.equal(letter.classList.contains('on'), shows);
    if (shows) assert.equal(letter.textContent, page.group.games[page.pos].name[0]);
    page.leave();
  }
});

test('choosing a game on the wall starts it the standard way in, from its tile, and Home will find it again', () => {
  const seen = [], was = doors.into; doors.into = (o) => seen.push(o);
  try {
    hooks.forget();
    const { page, calls } = wall(allGroups({ pool: GAMES }), 'az'), g = page.group.games[2], el = page.tileOf(g.id);
    el.dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(seen, [{ g, from: el }]); assert.equal(localStorage.getItem('orlis.lastGame'), g.id);
    page.tick(0.1); assert.deepEqual(calls, []); page.tick(0.2); assert.deepEqual(calls, ['play:' + g.id]);
    page.leave();
  } finally { doors.into = was; hooks.forget(); }
});
