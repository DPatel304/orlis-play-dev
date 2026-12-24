/* Under "Finished!" (0087) nothing scores and nothing ends twice, but the game stays alive: no frozen Cubos (Dharmesh, 2026-12-23, of Choo Choo Crew). Each game's holdStep is asked for two seconds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games/index.js';
import { pose } from '../src/tracking/pose.js';

test('the hold runs in every game that has one, after its round, and takes no score', () => {
  pose.players.forEach((p, i) => { p.present = i < 2; });
  for (const id of ['mirror-me', 'strike-a-pose', 'garden-grow', 'hedgehog-hollow', 'white-water', 'big-swing', 'apple-catch', 'leaf-pile', 'keep-it-up', 'save-the-harvest', 'sleepy-bear', 'sky-painter', 'ptero-flight']){
    const g = GAMES.find(x => x.id === id), inst = g.create(2); for (let i = 0; i < 30; i++) inst.step(1 / 30, 1280, 720);
    const before = JSON.stringify(inst.score);
    for (let i = 0; i < 60; i++) inst.holdStep(1 / 30, 1280, 720);
    assert.equal(JSON.stringify(inst.score), before, id);
  }
  pose.players.forEach(p => { p.present = false; });
});
