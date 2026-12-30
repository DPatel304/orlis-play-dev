/* Help in play for a child who is stuck or meets a new move (decision 0298; session/helper.js), and the games that teach by showing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Helper, STUCK } from '../src/session/helper.js';
import { GAMES, LABS, byId, loadGame } from '../src/games/index.js';
import { howOf, linesOf } from '../src/games/round-start.js';
import { POSES } from '../src/games/figure.js';
import { preview } from '../src/ui/loading/preview.js';

const DT = 1 / 30, body = (x) => ({ present: true, lm: Array.from({ length: 33 }, () => ({ x, y: 0.5, v: 1 })), centre: { x, y: 0.5 } });
const run = (h, secs, want, at = () => 0.5) => { for (let i = 0; i < secs / DT; i++) h.step(DT, [body(at(i * DT))], 1, () => want); return h.kids[0].move; };

test('the first move is helped only after standing still for a while, and help goes when they move', () => {
  const h = new Helper('jump'), sway = (t) => 0.5 + 0.1 * Math.sin(t * 6); assert.equal(run(h, STUCK + 2, 'jump', sway), null, 'moving: no help');
  assert.equal(run(h, STUCK - 0.5, 'jump'), null); assert.equal(run(h, 1, 'jump'), 'jump'); assert.equal(run(h, 1.5, 'jump', sway), null);
});
test('a move they have not met is shown at once, once, and until they move; none when nothing is wanted', () => {
  const h = new Helper('jump'), sway = (t) => 0.5 + 0.1 * Math.sin(t * 6); run(h, 1, 'jump', sway); assert.equal(run(h, 0.5, 'duck', sway), 'duck'); assert.equal(run(h, 1.5, 'duck', sway), null, 'they moved'); run(h, 0.2, null); assert.equal(run(h, 1, 'duck', sway), null, 'they know it');
  assert.equal(run(h, 0.5, 'roll'), 'roll'); assert.equal(run(h, 6, 'roll'), 'roll', 'it stays while they stand still'); assert.equal(run(h, 0.1, null), null);
});
test('every game teaches by showing (0298): it has no move card in play, and every line of its lesson is a move that is played', async () => {
  for (const { id } of [...GAMES, ...LABS]){
    const g = byId(id); await loadGame(g); const inst = g.create(4), hw = howOf(inst); assert.ok(!inst.card, `${id}: no move card`); if (id === 'last-known-position') continue;      /* (a story, with its own opening) */
    assert.ok(hw.quiet, `${id} teaches by showing`);
    for (const l of linesOf(hw)) assert.ok((POSES[l.move] || Array.isArray(l.move?.arms)) && l.quiet, `${id}: ${l.move}`);
    const p = preview(g, inst); if (inst.teach) linesOf(hw).forEach((l, n) => { for (let i = 0; i < (l.secs || 2.6) * 30; i++) assert.equal(p.step(DT, 1280, 720, l.move, n), true, `${id} plays line ${n}`); });
    assert.ok(!inst.over, id);
  }
});
