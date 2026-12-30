/* Cubo showing a move (0292): the turned one has the 3D Cubo's proportions, every drawing is made and leaves the canvas as it was, and each game shows what its players really do. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKS, SHOWN, cardFit, showMove } from '../src/toolbox/teach-cubo.js';
import { PROPORTIONS } from '../src/kit3d/character.js';
import { POSES, drawCard } from '../src/games/figure.js';
import { howOf } from '../src/games/round-start.js';
import { byId, loadGame } from '../src/games/index.js';

test('the turned Cubo is the 3D one', () => {
  const { head, body, leg, arm } = PROPORTIONS, near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.001, `${v} is ${b[i]}`));
  near(BLOCKS.head, [head.w, head.h, head.d]); near(BLOCKS.body, [body.w, body.h, body.d]); near(BLOCKS.leg, [leg.w, leg.len, leg.d, leg.gap]); near(BLOCKS.arm, [arm.w, arm.len, arm.d]);
});

test('every move shown has a card, four drawings with only real numbers, and leaves the canvas as it was', () => {
  for (const move of SHOWN){
    assert.ok(POSES[move] && cardFit(move), move);
    const seen = new Set();
    for (let i = 0; i < 4; i++){
      let depth = 0, calls = '';
      const c = new Proxy({}, { set: () => true, get: (_, k) => k === 'createLinearGradient' ? () => ({ addColorStop(){} }) : k === 'getTransform' ? undefined : (...a) => { depth += (k === 'save') - (k === 'restore'); calls += k + a; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${move}: ${k}(${a})`); } });
      showMove(c, 0, 0, 400, move, i / 4 + 0.01, { colour: 'green', wear: { hat: 'party-hat' } }); drawCard(c, move, 200, 0, 0, i / 4 + 0.01);
      assert.equal(depth, 0, move); seen.add(calls);
    }
    assert.ok(seen.size >= 3, `${move} moves`);
  }
});

test('each game shows what its players really do', async () => {
  for (const [id, moves] of Object.entries({ 'two-headed-cubo': ['hold', 'jump'], 'crowd-cubo': ['lean', 'jump', 'duck', 'tag'], 'telephone-dance': ['back', 'watch', 'dance'], 'sandcastle-guard': ['squat', 'roll', 'wiggle'], 'turbo-cubo': ['run', 'armsout', 'steer', 'armsout', 'armsup'], crumbs: ['broom'], 'basketball-shootout': ['shoot'], 'big-swing': ['swing'], 'move-train': ['roll', 'duck', 'armsup'], 'tumble-town': ['roll', 'run', 'armsup', 'lean'] })){
    const g = byId(id); await loadGame(g); const h = howOf(g.create(2)); assert.deepEqual((h.steps || [h]).map(s => s.move), moves, id);
  }
});
