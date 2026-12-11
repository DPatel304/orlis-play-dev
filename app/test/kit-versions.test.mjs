import test from 'node:test';
import assert from 'node:assert/strict';
import { KIT, MIN_KIT, runsKit } from '../src/kit.js';
import { KIT as SERVER_KIT, MIN_KIT as SERVER_MIN_KIT } from '../../server/src/submissions.js';

/* 0140: a kit update never breaks a published game - the app runs its own kit and older ones back to MIN_KIT. */
test('the app runs its own kit and older ones back to MIN_KIT, never a newer one', () => {
  assert.ok(MIN_KIT >= 2 && MIN_KIT <= KIT, 'MIN_KIT is a sandbox kit (2 or later) and not past KIT');
  for (let k = MIN_KIT; k <= KIT; k++) assert.ok(runsKit(k), `kit ${k} runs`);
  assert.ok(!runsKit(MIN_KIT - 1), 'a kit older than MIN_KIT does not run');
  assert.ok(!runsKit(KIT + 1), 'a kit newer than the app does not run');
  for (const bad of [undefined, null, '2', 2.5, NaN]) assert.ok(!runsKit(bad), `${String(bad)} is not a kit`);
});

test("the app and the server take the same kits", () => {
  assert.equal(SERVER_KIT, KIT);
  assert.equal(SERVER_MIN_KIT, MIN_KIT);
});
