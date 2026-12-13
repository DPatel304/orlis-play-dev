/* The bento Home's box (0156; home-model.js bentoItems, bentoMove): a fixed template of spots, filled in order; with fewer games the empty spots become one Get more games tile; the remote
   moves one cell at a time, on the column or row it came in on. */
import test from 'node:test';
import assert from 'node:assert/strict';
const { bentoItems, bentoMove, bentoCells, playItems, BENTO_SLOTS } = await import('../src/ui/home-model.js');

const games = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Game ' + i }));
const slots = (items) => items.map(i => i.slot);

test('52 games: Play again big, four featured (the season\'s first), Surprise me, three more, Make a game wide', () => {
  const pool = games(52);
  const play = playItems({ pool, last: 'g7' });
  const box = bentoItems({ play, featured: [pool[30], pool[7], pool[31]], discover: true, make: true });
  assert.deepEqual(slots(box), ['big', 'f1', 'f2', 'f3', 'f4', 'tall', 'm1', 'm2', 'm3', 'wide']);
  assert.equal(box[0].g.id, 'g7'); assert.ok(box[0].again, 'the big spot is Play again');
  assert.deepEqual(box.slice(1, 5).map(i => i.g.id), ['g30', 'g31', 'g0', 'g1'], 'the season\'s games first (not the last played again), then the Play row\'s order');
  assert.equal(box[5].kind, 'surprise');
  assert.deepEqual(box.slice(6, 9).map(i => i.g.id), ['g2', 'g3', 'g4']);
  assert.equal(box[9].kind, 'slot');
  assert.equal(new Set(box.filter(i => i.g).map(i => i.g.id)).size, 8, 'no game twice');
});

test('4 games: the same shapes; the spots with no game become one Get more games tile across them; no Make a game: Get more games is the wide spot', () => {
  const box = bentoItems({ play: playItems({ pool: games(4) }), discover: true, make: true });
  assert.deepEqual(slots(box), ['big', 'f1', 'f2', 'f3', 'tall', 'm1', 'wide']);
  const more = box.find(i => i.slot === 'm1');
  assert.equal(more.kind, 'discover'); assert.equal(more.span, 3);
  assert.deepEqual(bentoCells(more), [1, 3, 3, 3]);
  const noMake = bentoItems({ play: playItems({ pool: games(9) }), discover: true, make: false });
  assert.equal(noMake.find(i => i.slot === 'wide').kind, 'discover');
  assert.ok(!noMake.some(i => i.slot.startsWith('m') && i.kind === 'discover'), 'enough games: no second Get more games');
  assert.deepEqual(bentoItems({ play: [] }), [], 'no games: no box');
  assert.ok(BENTO_SLOTS.length === 10);
});

test('the remote in the box: one cell over from the lit tile\'s edge, on the column it came in on; null at the edges', () => {
  const box = bentoItems({ play: playItems({ pool: games(20) }), discover: true, make: true });
  const at = (slot) => box.findIndex(i => i.slot === slot), go = (from, dir, anchor) => { const r = bentoMove(box, at(from), dir, anchor); return r ? box[r.idx].slot : null; };
  assert.equal(go('big', 'right'), 'f1');
  assert.equal(go('f2', 'right'), 'tall');
  assert.equal(go('tall', 'down'), 'wide', 'down from the tall Surprise me is the wide spot under it');
  assert.equal(go('wide', 'down'), null, 'down from the bottom row: out of the box (to the rows)');
  assert.equal(go('big', 'up'), null, 'up from the top: out of the box (to Cubo\'s face)');
  assert.equal(go('big', 'down'), 'm1');
  assert.equal(go('big', 'down', { c: 2 }), 'm2', 'on the column it came in on');
  assert.equal(go('m3', 'up'), 'f3');
  assert.equal(go('wide', 'up', { c: 5 }), 'tall');
  assert.equal(go('m1', 'left'), null);
});
