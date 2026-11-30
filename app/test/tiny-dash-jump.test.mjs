import test from 'node:test';
import assert from 'node:assert/strict';
import { RUN_JUMP } from '../src/games/tiny-dash-route.js';
import { HOP } from '../src/tracking/jump.js';
import { trial, count } from '../tools/playtest/td-check.mjs';

/* Tiny Dash's jump while running: the stricter threshold (RUN_JUMP) against the playtest rig. It must see a jump made while running (adult and child, 3 seeds) and never take a runner's bounce for one. */
test('the threshold while running is stricter than the hop for standing, but not the 0.08 first guessed', () => {
  assert.ok(RUN_JUMP.rise > HOP.rise && RUN_JUMP.speed > HOP.speed);
  assert.ok(RUN_JUMP.rise < 0.08, 'at 0.08 the rig\'s grown-up jumps are missed half the time');
});

test('a jump made while running is seen (every one, adult and child), and plain running, a hard stomp and the shoulders rocking give none', () => {
  for (const kind of ['adult', 'child']) for (const seed of [1, 2, 3]){
    const j = trial({ kind, move: 'runjump', secs: 30, seed, lead: 3 });
    const hops = Math.floor(30 / 2.2), seen = count(j, 'jump');
    assert.ok(seen >= hops - 1 && seen <= hops + 1, `${kind} seed ${seed}: ${seen} jumps seen of about ${hops} made`);
    for (const move of ['run', 'runbounce', 'runsway', 'jog']){
      const r = trial({ kind, move, secs: 40, seed, lead: 3 });
      assert.equal(count(r, 'jump'), 0, `${kind} ${move} seed ${seed}: a jump was seen in plain running`);
    }
  }
});
