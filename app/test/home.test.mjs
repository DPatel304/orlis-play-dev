/* Home's rows (decisions 0055, 0097 - the calmer Home, after 0058): Play (Play again, then the family's games, the latest played first), New for you (two picks, then
   Discover) and Create (made games, then open slots); who may create; where focus starts and how it moves; what the hero says; the Discover page's rows. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeRows, discoverRows, playItems, newForYou, createItems, mayCreate, CREATE_MIN, FRESH_PICKS, tabsFor, startFocus, step, heroOf, bigHero, PLAY_BIG } from '../src/ui/home-model.js';

const g = (id, name, more = {}) => ({ id, name, ...more });
const POOL = [g('pop-party', 'Pop Party', { secs: 120 }), g('sky-painter', 'Sky Painter', { secs: 120 }), g('leaf-pile', 'Leaf Pile', { secs: 120 }), g('sleepy-bear', 'Sleepy Bear', { secs: 180 })];
const GET = [g('comet', 'Comet Catch', { discover: { id: 'comet' } }), g('bubble', 'Bubble Dash', { discover: { id: 'bubble' } })];
const gids = (items) => items.map(i => i.g ? i.g.id : i.kind);
const plain = (ids) => ids.map(id => POOL.find(x => x.id === id));

/* ---- the rows (0097) ---- */
test('Home\'s rows, top to bottom: Play, New for you (picks, then the Discover tile), Create; no Featured, My library or Made by us any more', () => {
  const play = playItems({ pool: POOL });
  const rows = homeRows({ play, fresh: [{ kind: 'get', g: GET[0] }, { kind: 'get', g: GET[1] }], discover: true, create: createItems({}) });
  assert.deepEqual(rows.map(r => r.title), ['Play', 'New for you', 'Create']);
  assert.deepEqual(rows.map(r => r.id), ['play', 'fresh', 'create']);
  assert.deepEqual(rows[1].items.map(i => i.kind), ['get', 'get', 'discover'], 'the two picks, then the way to Discover');
  assert.ok(!rows.some(r => ['featured', 'games', 'made'].includes(r.id)));
});

test('a row with nothing in it is not shown; no picks: New for you is just the Discover tile; no Create row for one who does not create; Testing only while a creator has a game on this TV', () => {
  assert.deepEqual(homeRows({ play: playItems({ pool: POOL }) }).map(r => r.id), ['play']);
  assert.deepEqual(homeRows({ play: playItems({ pool: POOL }), discover: true }).map(r => r.id), ['play', 'fresh']);
  assert.deepEqual(homeRows({ play: playItems({ pool: POOL }), discover: true })[1].items.map(i => i.kind), ['discover']);
  assert.deepEqual(homeRows({ play: playItems({ pool: POOL }), create: null }).map(r => r.id), ['play']);
  assert.deepEqual(homeRows({ play: playItems({ pool: POOL }), testing: [{ id: 'x', name: 'X' }] }).map(r => r.id), ['play', 'testing']);
  assert.deepEqual(homeRows({}).map(r => r.id), []);
});

test('the Play row: Play again first, then the family\'s games the most recently played first, then the never-played in library order; no game twice', () => {
  const played = { 'sky-painter': 100, 'sleepy-bear': 300, 'pop-party': 200 };
  let items = playItems({ pool: POOL, played, last: 'sleepy-bear' });
  assert.deepEqual(gids(items), ['sleepy-bear', 'pop-party', 'sky-painter', 'leaf-pile']);
  assert.deepEqual(items.map(i => !!i.again), [true, false, false, false], 'only the last played says Play again');
  /* the last game played leads even when no time was kept for it (an older save) */
  items = playItems({ pool: POOL, played: { 'pop-party': 50 }, last: 'leaf-pile' });
  assert.deepEqual(gids(items), ['leaf-pile', 'pop-party', 'sky-painter', 'sleepy-bear']);
  assert.ok(items[0].again);
  /* nothing played: library order, no Play again; a last game that is not on this PC (any more) is ignored */
  items = playItems({ pool: POOL });
  assert.deepEqual(gids(items), POOL.map(x => x.id)); assert.ok(items.every(i => !i.again));
  assert.ok(playItems({ pool: POOL, last: 'gone' }).every(i => !i.again));
  /* a game listed twice is in once; every item is a game that plays */
  items = playItems({ pool: [...POOL, POOL[0]], played });
  assert.equal(new Set(gids(items)).size, items.length); assert.ok(items.every(i => i.kind === 'game'));
  assert.deepEqual(playItems({}), []);
});

const HERE = new Map([...POOL, g('bought', 'Bought Game')].map(x => [x.id, x]));
const have = (id) => HERE.get(id) || null;
const stand = (s) => s.builtIn || !s.version ? null : g(s.id, s.name, { discover: s });
const sl = (n, id, more = {}) => ({ slot: n, id, name: id, builtIn: false, rotating: false, version: '1.0', ...more });

test('New for you: two picks from Featured - a game the family does not have (a Get), or has not played, before the rest', () => {
  assert.equal(FRESH_PICKS, 2);
  const slots = [sl(1, 'sleepy-bear', { builtIn: true }), sl(2, 'comet'), sl(3, 'bubble', { rotating: true })];
  /* nothing played: the Gets first (the family does not have them), then the one on this PC not played yet */
  let picks = newForYou({ slots, have, stand, pool: POOL });
  assert.deepEqual(gids(picks), ['comet', 'bubble']);
  assert.deepEqual(picks.map(i => i.kind), ['get', 'get']);
  assert.equal(picks[1].rotating, true, 'a slot filled from the rotation is marked');
  /* only one Get: the other pick is the featured game here that has not been played */
  picks = newForYou({ slots: [sl(1, 'sleepy-bear', { builtIn: true }), sl(2, 'comet')], have, stand, pool: POOL });
  assert.deepEqual(gids(picks), ['comet', 'sleepy-bear']); assert.equal(picks[1].slot, 1);
  /* a featured game already played waits behind the unplayed */
  picks = newForYou({ slots: [sl(1, 'sleepy-bear', { builtIn: true }), sl(2, 'pop-party', { builtIn: true }), sl(3, 'leaf-pile', { builtIn: true })], have, stand, pool: POOL, played: { 'sleepy-bear': 5, 'pop-party': 9 } });
  assert.deepEqual(gids(picks), ['leaf-pile', 'sky-painter'], 'the unplayed featured first, then an unplayed game of the library');
  assert.ok(picks.every(i => i.kind === 'game'));
});

test('New for you: never the game last played, never one twice; a built-in game this PC does not list has nothing to get; at most three slots are read', () => {
  const slots = [sl(1, 'pop-party', { builtIn: true }), sl(2, 'hidden-builtin', { builtIn: true }), sl(3, 'comet'), sl(4, 'bubble')];
  const picks = newForYou({ slots, have, stand, pool: POOL, last: 'pop-party', played: { 'pop-party': 9 } });
  assert.deepEqual(gids(picks), ['comet', 'sky-painter'], 'Play again leads Play, so it is not offered here; the fourth slot is ignored');
  assert.equal(new Set(gids(picks)).size, picks.length);
});

test('New for you falls back sensibly: no Featured (no server) or the family has them all: games not yet played, then the ones not played for longest; with no games at all: nothing (just Discover)', () => {
  /* no server: the never-played games */
  assert.deepEqual(gids(newForYou({ slots: [], have, stand, pool: POOL, played: { 'pop-party': 9 }, last: 'pop-party' })), ['sky-painter', 'leaf-pile']);
  /* all played, no Featured: the two played longest ago */
  const played = { 'pop-party': 40, 'sky-painter': 10, 'leaf-pile': 30, 'sleepy-bear': 20 };
  assert.deepEqual(gids(newForYou({ slots: [], have, stand, pool: POOL, played, last: 'pop-party' })), ['sky-painter', 'sleepy-bear']);
  /* a featured game already played still comes before a long-unplayed one */
  assert.deepEqual(gids(newForYou({ slots: [sl(1, 'leaf-pile', { builtIn: true })], have, stand, pool: POOL, played, last: 'pop-party' })), ['leaf-pile', 'sky-painter']);
  /* one game in all: no picks; the row is the Discover tile */
  assert.deepEqual(newForYou({ slots: [], have, stand, pool: POOL.slice(0, 1), last: 'pop-party' }), []);
  assert.deepEqual(newForYou({}), []);
});

test('New for you: a pick is not the same game as the tile right above it in Play, when another will do', () => {
  const play = playItems({ pool: POOL });       /* nothing played: pop-party, sky-painter, ... */
  const picks = newForYou({ slots: [], have, stand, pool: POOL, play });
  assert.deepEqual(gids(picks), ['sky-painter', 'pop-party'], 'column 0 is not Pop Party, column 1 is not Sky Painter');
  /* when nothing else is there, the same game may show */
  assert.deepEqual(gids(newForYou({ slots: [], have, stand, pool: POOL.slice(0, 1), play: playItems({ pool: POOL.slice(0, 1) }) })), ['pop-party']);
});

const made = (n) => Array.from({ length: n }, (_, i) => g('m' + i, 'Made ' + i, { made: { creation: { id: 'm' + i } } }));
test('the Create row: the family\'s made games first, then open slots to make three tiles; with three made or more, all of them and one open slot at the end', () => {
  assert.equal(CREATE_MIN, 3);
  const kinds = (n) => createItems({ made: made(n) }).map(i => i.kind === 'slot' ? 'slot' : i.g.id);
  assert.deepEqual(kinds(0), ['slot', 'slot', 'slot']);
  assert.deepEqual(kinds(1), ['m0', 'slot', 'slot']);
  assert.deepEqual(kinds(2), ['m0', 'm1', 'slot']);
  assert.deepEqual(kinds(3), ['m0', 'm1', 'm2', 'slot'], 'three made: one open slot more');
  assert.deepEqual(kinds(5), ['m0', 'm1', 'm2', 'm3', 'm4', 'slot']);
  assert.ok(createItems({ made: made(2) }).slice(0, 2).every(i => i.kind === 'game' && i.made), 'a made game keeps its made marker (the maker\'s face on its tile)');
});

test('an open slot\'s hero says "Make a game" with a one-line blurb, and opening it means making a game', () => {
  const h = heroOf({ kind: 'slot' });
  assert.equal(h.name, 'Make a game'); assert.ok(h.line.length > 10 && !/\n/.test(h.line)); assert.equal(h.players, null); assert.equal(h.cta.label, 'Make a game');
});

test('only a grown-up in the Player app who is let in may make games from Home; a child, a profile waiting, the Creator app and a mode without Create do not (0097)', () => {
  assert.equal(mayCreate({}), true);
  assert.equal(mayCreate({ kid: true }), false, 'a child plays');
  assert.equal(mayCreate({ waiting: true }), false);
  assert.equal(mayCreate({ creatorApp: true, modeTabs: ['create', 'pro'] }), false);
  assert.equal(mayCreate({ modeTabs: ['home', 'store'] }), false);
});

test('the Create page\'s own tabs (0055, 0057): Play and Create in the Player app; none for a profile waiting to be let in, or the Creator app (Home has none, 0097)', () => {
  assert.deepEqual(tabsFor({}), ['play', 'create']);
  assert.deepEqual(tabsFor({ kid: true }), ['play', 'create']);
  assert.deepEqual(tabsFor({ waiting: true }), []);
  assert.deepEqual(tabsFor({ creatorApp: true, modeTabs: ['create', 'pro'] }), []);
  assert.deepEqual(tabsFor({ modeTabs: ['create', 'pro'] }), []);
});

test('focus starts back on the pick made this session, else on the first tile of Play (Play again)', () => {
  const rows = homeRows({ play: playItems({ pool: POOL }), fresh: [{ kind: 'get', g: GET[0] }], discover: true, create: createItems({}) });
  assert.deepEqual(startFocus(rows, { session: 'leaf-pile', last: 'pop-party' }), { row: 0, col: 2 });
  assert.deepEqual(startFocus(rows, { last: 'sleepy-bear' }), { row: 0, col: 0 }, 'the game played last no longer moves the start');
  assert.deepEqual(startFocus(rows, { session: 'gone', last: 'also-gone' }), { row: 0, col: 0 });
  assert.deepEqual(startFocus(rows), { row: 0, col: 0 });
  assert.deepEqual(startFocus(homeRows({ play: [] , discover: true })), { row: 0, col: 0 });
  /* a game in two rows (Play and New for you): back in the row it was picked in */
  const two = homeRows({ play: playItems({ pool: POOL }), fresh: newForYou({ slots: [sl(1, 'sleepy-bear', { builtIn: true })], have, stand, pool: POOL }) });
  assert.deepEqual(startFocus(two, { session: 'sleepy-bear', sessionRow: 'fresh' }), { row: 1, col: 0 });
  assert.deepEqual(startFocus(two, { session: 'sleepy-bear', sessionRow: 'play' }), { row: 0, col: 3 });
  assert.deepEqual(startFocus(two, { session: 'sleepy-bear' }), { row: 0, col: 3 }, 'no row said: the first');
});

test('focus: left and right stay in the row; up and down change row and keep the column last used there', () => {
  const rows = homeRows({ play: playItems({ pool: POOL }), fresh: [{ kind: 'get', g: GET[0] }, { kind: 'get', g: GET[1] }], discover: true, create: createItems({}) });
  const mem = {};
  assert.equal(step(rows, { row: 0, col: 0 }, 'left', mem), null);
  assert.deepEqual(step(rows, { row: 0, col: 2 }, 'right', mem), { row: 0, col: 3 });
  assert.equal(step(rows, { row: 0, col: 3 }, 'right', mem), null, 'the end of a row');
  assert.deepEqual(step(rows, { row: 0, col: 3 }, 'down', mem), { row: 1, col: 2 }, 'New for you has three tiles: the column is clamped');
  mem[0] = 3;
  assert.deepEqual(step(rows, { row: 1, col: 0 }, 'up', mem), { row: 0, col: 3 }, 'back to where it was in that row');
  assert.deepEqual(step(rows, { row: 1, col: 1 }, 'down', mem), { row: 2, col: 1 }, 'into the open slots');
  assert.equal(step(rows, { row: 2, col: 0 }, 'down', mem), null, 'nothing below the last row');
});

test('up from the first row goes nowhere in the rows (home.js takes it to Cubo\'s face)', () => {
  const rows = homeRows({ play: playItems({ pool: POOL }) });
  assert.equal(step(rows, { row: 0, col: 1 }, 'up', {}), null);
});

test('the hero (0046): no title, one line, players as lo and hi (no time), a label for the tile; a game to get says Get (an update, Update); Discover says what it opens', () => {
  const pop = heroOf({ kind: 'game', g: { ...POOL[0], minPlayers: 1, maxPlayers: 4 } }, { blurb: 'Reach up and pop the balloons', cap: 4 });
  assert.deepEqual(pop, { name: 'Pop Party', line: 'Reach up and pop the balloons', players: { lo: 1, hi: 4 }, cta: { label: 'Play', icon: 'play' } });
  assert.ok(!('title' in pop) && !('chips' in pop), 'no title, no chips');
  assert.deepEqual(heroOf({ kind: 'game', g: { ...POOL[0], minPlayers: 1, maxPlayers: 4 } }, { cap: 2 }).players, { lo: 1, hi: 2 }, 'as many as this PC can seat');
  assert.deepEqual(heroOf({ kind: 'game', g: { name: 'Solo', minPlayers: 1, maxPlayers: 1, secs: 45 } }).players, { lo: 1, hi: 1 });
  assert.equal(heroOf({ kind: 'get', g: GET[0] }).cta.label, 'Get');
  assert.equal(heroOf({ kind: 'get', g: GET[0], update: true }).cta.label, 'Update');
  const story = heroOf({ kind: 'game', g: { name: 'Story', passive: true } });
  assert.equal(story.players, null); assert.match(story.line, /story/i);
  assert.equal(heroOf({ kind: 'discover' }).name, 'Discover');
  assert.match(heroOf({ kind: 'discover' }).line, /game/);
});


test('the hero is big on every row of Home (the page scrolls under it, 0097); on Discover only the first row keeps it big', () => {
  const rows = homeRows({ play: playItems({ pool: POOL }), discover: true, create: createItems({}), testing: [{ id: 'x', name: 'X' }] });
  assert.equal(PLAY_BIG, Infinity);
  for (let r = 0; r < rows.length; r++) assert.equal(bigHero({ row: r, col: 0 }, rows, PLAY_BIG), true, 'row ' + r);
  assert.equal(bigHero({ row: 1, col: 0 }, rows), false, 'the default is the first row only (Discover)');
});

test('the Discover page\'s rows: updates first, then a row per category, each tile a get', () => {
  const rows = discoverRows({ updates: [GET[0]], rows: [{ name: 'New', list: GET }, { name: 'Calm', list: [] }, { name: 'Solo', list: [GET[1]] }] });
  assert.deepEqual(rows.map(r => r.title), ['Updates', 'New', 'Solo'], 'an empty category is left out');
  assert.ok(rows.every(r => r.items.every(i => i.kind === 'get')));
  assert.equal(rows[0].items[0].update, true);
  assert.deepEqual(discoverRows({}), []);
});

import { howYouPlay, needsTablet } from '../src/ui/home-model.js';
test('how you play (0052, trimmed): players, then PlayPad / PlayPad optional; nothing else; a story shows no row', () => {
  const ids = (x, o) => howYouPlay(x, o).map(i => i.id);
  assert.deepEqual(ids({ id: 'a', minPlayers: 1, maxPlayers: 2 }), ['players'], 'a camera game: players only (no Move)');
  assert.equal(howYouPlay({ id: 'a', minPlayers: 1, maxPlayers: 2 })[0].text, '1–2', 'the en dash');
  assert.equal(howYouPlay({ id: 'a', minPlayers: 2, maxPlayers: 2 })[0].text, '2');
  assert.equal(howYouPlay({ id: 'a' })[0].text, '1–4', 'no counts declared: 1 to 4');
  assert.equal(howYouPlay({ id: 'a', maxPlayers: 6 }, { cap: 4 })[0].text, '1–4', 'capped to what the PC seats');
  assert.deepEqual(howYouPlay({ id: 's', passive: true }), [], 'a story: no row at all');
  const peek = { id: 'p', seats: { tracked: [1, 2], pads: [1, 1] }, requiredPads: 1 };
  assert.deepEqual(ids(peek), ['players', 'tablet']);
  assert.equal(howYouPlay(peek)[1].text, 'PlayPad');
  assert.ok(needsTablet(peek));
  const opt = { id: 'o', seats: { tracked: [1, 2], pads: [0, 1] } };
  assert.equal(howYouPlay(opt)[1].text, 'PlayPad optional'); assert.ok(!needsTablet(opt), 'optional: no mark on the tile');
  assert.deepEqual(ids({ id: 'f', seats: { tracked: [0, 0], pads: [1, 4] } }), ['players'], 'phones are not shown');
  assert.ok(!needsTablet({ id: 'n' }) && !needsTablet(null) && !needsTablet({ passive: true, seats: { pads: [1, 1] } }));
  assert.deepEqual(howYouPlay(null), []);
});

