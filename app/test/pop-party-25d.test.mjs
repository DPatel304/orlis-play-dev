/* Pop Party 25D from its own folder (0140): the real game starts a round and plays a few seconds of it, with one child and with four,
   on its own copy of Pop Party's game. (Pop Party's rules are tested in pop-party.test.mjs.) */
import test from 'node:test';
import assert from 'node:assert/strict';
import game from '../src/games/pop-party-25d/game.js';

test('Pop Party 25D plays from its own folder', () => {
  assert.equal(game.id, 'pop-party-25d');
  for (const n of [1, 4]){
    const g = game.create(n);
    for (let i = 0; i < 20 * 30; i++) g.step(1 / 30, 1920, 1080);
    assert.ok(g.t > 19, n + ' player(s): the round runs: ' + g.t);
  }
});
