/* The weekly gifts' rules (decisions 0106, 0107): which present may drop in a round, the gifts row, one item for each spot, what waits to go up when the server is out of reach. No page, no network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { presentFor, giftRow, giftsLeft, toggled, normWear, applyPending, pendingEmpty, slotOf, SPOTS } from '../src/services/gift-rules.js';
import { ACCESSORIES } from '../src/toolbox/accessories.js';
import { giftItems, homeRows, ROW_ORDER, titled } from '../src/ui/menu/home-model.js';

const G = [
  { n: 1, item: 'party-hat', slot: 'hat', game: 'pop-party', opened: false },
  { n: 2, item: 'star-glasses', slot: 'face', game: 'beat-bounce', opened: false },
  { n: 3, item: 'scarf', slot: 'neck', game: null, opened: false }
];

test('a featured game\'s own present comes first; the "any game" present never appears in a round of a game that still has its own unopened present', () => {
  assert.equal(presentFor(G, 'pop-party').item, 'party-hat', 'Pop Party\'s own present, not the any-game one');
  assert.equal(presentFor(G, 'beat-bounce').item, 'star-glasses');
  assert.equal(presentFor(G, 'rocket-race').item, 'scarf', 'a game with none of its own gets the any-game present');
  /* Pop Party's present is opened: its rounds may now carry the any-game one */
  const opened = G.map(g => (g.game === 'pop-party' ? { ...g, opened: true } : g));
  assert.equal(presentFor(opened, 'pop-party').item, 'scarf', 'its own is opened, so the any-game one may come');
  assert.equal(presentFor(opened, 'beat-bounce').item, 'star-glasses', 'but a game that still has its own present never gets the any-game one');
  /* two featured games plus the any-game present work: a third featured game is not required (the third gift IS the any-game one) */
  assert.equal(G.filter(g => g.game).length, 2);
  /* everything opened: no present at all */
  assert.equal(presentFor(G.map(g => ({ ...g, opened: true })), 'pop-party'), null);
  assert.equal(presentFor([], 'pop-party'), null); assert.equal(presentFor(null, 'pop-party'), null);
  /* an item the family already has (from the wardrobe, even before the week's list says so) is not a present any more */
  assert.equal(presentFor(G, 'pop-party', ['party-hat']).item, 'scarf');
  assert.equal(presentFor(G, 'beat-bounce', ['star-glasses', 'scarf']), null);
});

test('at most one present for a round: presentFor answers one gift, never a list', () => {
  for (const id of ['pop-party', 'beat-bounce', 'rocket-race', 'anything']) assert.ok(!Array.isArray(presentFor(G, id)));
  /* two any-game gifts (fewer than two featured games) still give one in a round */
  const two = [{ n: 1, item: 'cape', slot: 'back', game: null, opened: false }, { n: 2, item: 'beanie', slot: 'hat', game: null, opened: false }];
  assert.equal(presentFor(two, 'pop-party').item, 'cape');
});

test('the gifts row: one tile for each present still unopened, in the server\'s order; gone once all three are opened', () => {
  assert.deepEqual(giftRow(G).map(g => [g.item, g.game, g.any]), [['party-hat', 'pop-party', false], ['star-glasses', 'beat-bounce', false], ['scarf', null, true]]);
  assert.deepEqual(giftRow(G, ['party-hat']).map(g => g.item), ['star-glasses', 'scarf']);
  assert.deepEqual(giftRow(G, ['party-hat', 'star-glasses', 'scarf']), []);
  assert.deepEqual(giftsLeft(G.map(g => ({ ...g, opened: true }))), []);
  /* the row on Home: first of all the rows, with no title, a Get tile for a game not installed, the any-game tile */
  const have = (id) => (id === 'pop-party' ? { id, name: 'Pop Party' } : null), stand = (id) => (id === 'beat-bounce' ? { id, name: 'Beat Bounce' } : null);
  const tiles = giftItems({ gifts: G, have, stand });
  assert.deepEqual(tiles.map(t => [t.kind, !!t.get, !!t.any, t.g && t.g.id]), [['gift', false, false, 'pop-party'], ['gift', true, false, 'beat-bounce'], ['gift', false, true, undefined]]);
  const rows = homeRows({ gifts: tiles, play: [{ kind: 'game', g: { id: 'x' } }] });
  assert.deepEqual(rows.map(r => r.id), ['gifts', 'play']);
  assert.equal(ROW_ORDER[0], 'gifts'); assert.equal(titled(rows[0]), false, 'no title');
  assert.deepEqual(homeRows({ gifts: giftItems({ gifts: G, owned: ['party-hat', 'star-glasses', 'scarf'], have, stand }), play: [{ kind: 'game', g: { id: 'x' } }] }).map(r => r.id), ['play'], 'all opened: the row is gone');
  /* a present on a game that is nowhere (not installed, not in Discover) has no tile, but the any-game one stays */
  assert.deepEqual(giftItems({ gifts: G, have: () => null, stand: () => null }).map(t => !!t.any), [true]);
});

test('one item for each of the four spots: a new hat takes the old hat off; the same item again takes it off; other spots are left alone', () => {
  assert.deepEqual(SPOTS, ['hat', 'face', 'neck', 'back']);
  let w = {};
  w = toggled(w, 'party-hat'); assert.deepEqual(w, { hat: 'party-hat' });
  w = toggled(w, 'star-glasses'); w = toggled(w, 'bow-tie'); w = toggled(w, 'cape');
  assert.deepEqual(w, { hat: 'party-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' }, 'four at once, one for each spot');
  w = toggled(w, 'sun-hat'); assert.deepEqual(w, { hat: 'sun-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' }, 'the new hat replaces the old: one hat');
  w = toggled(w, 'sun-hat'); assert.deepEqual(w, { face: 'star-glasses', neck: 'bow-tie', back: 'cape' }, 'OK on the worn one takes it off');
  assert.deepEqual(toggled({}, 'unicorn-horn'), {}, 'not an item');
  assert.deepEqual(normWear({ hat: 'bow-tie', face: 'star-glasses', nope: 'x', neck: 3 }), { face: 'star-glasses' }, 'only known items in their own spot');
  assert.deepEqual(normWear(null), {});
  /* every item of the library has a spot among the four, and every spot has an item */
  for (const a of ACCESSORIES) assert.ok(SPOTS.includes(slotOf(a.id)), a.id);
  for (const sp of SPOTS) assert.ok(ACCESSORIES.some(a => a.slot === sp), sp);
});

test('what was done while the server was out of reach is laid over what it says, so nothing a child did vanishes', () => {
  const me = { household: { id: 'h', wardrobe: ['party-hat'] }, profiles: [{ id: 'a', name: 'Mia', wear: {} }, { id: 'b', name: 'Leo', wear: { hat: 'party-hat' } }] };
  assert.deepEqual(applyPending(me, null), me);
  const mine = applyPending(me, { unlocks: ['scarf', 'party-hat', 'unicorn-horn'], wear: { a: { neck: 'scarf' } } });
  assert.deepEqual(mine.household.wardrobe, ['party-hat', 'scarf'], 'the item is in the wardrobe; no duplicate; not-an-item dropped');
  assert.deepEqual(mine.profiles[0].wear, { neck: 'scarf' }); assert.deepEqual(mine.profiles[1].wear, { hat: 'party-hat' }, 'another child is untouched');
  assert.ok(pendingEmpty(null) && pendingEmpty({ unlocks: [], wear: {} }) && !pendingEmpty({ unlocks: ['x'] }));
});
