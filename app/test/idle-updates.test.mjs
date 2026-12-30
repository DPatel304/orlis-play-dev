/* A UI update on a TV that is already on (0232): it goes in only once Home has been left alone, and the restart is a quiet one. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idleUpdates, quietStart, IDLE, LOOK } from '../src/services/idle-updates.js';

function setup({ fail = false, available = true } = {}){
  const t = { now: 1e9, free: true, checks: 0, installs: 0, kept: new Map() };
  const storage = { getItem: (k) => t.kept.get(k) ?? null, setItem: (k, v) => t.kept.set(k, v), removeItem: (k) => t.kept.delete(k) };
  const app = { checkUpdate: async () => { t.checks++; t.onCheck?.(); return { available, version: '0.1.900' }; }, installUpdate: async () => { t.installs++; if (fail) throw new Error('no'); } };
  return { t, storage, u: idleUpdates({ app, storage, free: () => t.free, now: () => t.now }) };
}

test('it goes in once Home is idle, and the start after it is quiet, once', async () => {
  const { t, storage, u } = setup();
  t.now += LOOK; u.used(); await u.step();
  assert.equal(t.checks, 0, 'someone is there');
  t.now += IDLE; t.free = false; await u.step();
  assert.equal(t.checks, 0, 'in a game, or not the window in use');
  t.free = true; await u.step();
  assert.equal(t.installs, 1);
  assert.equal(quietStart(t.now + 5000, storage), true);
  assert.equal(quietStart(t.now + 5000, storage), false, 'the next start has the intro again');
});

test('an update found late, as the app started, needs no second wait; someone picking up the remote stops it', async () => {
  const { t, u } = setup();
  u.late(); t.now += IDLE;
  t.onCheck = () => u.used();
  await u.step();
  assert.deepEqual([t.checks, t.installs], [1, 0]);
});

test('one that fails is not tried again until the next start, and leaves no quiet start behind', async () => {
  const { t, storage, u } = setup({ fail: true });
  for (let i = 0; i < 3; i++){ t.now += LOOK; await u.step(); }
  assert.deepEqual([t.checks, t.installs], [3, 1]);
  assert.equal(quietStart(t.now, storage), false);
});
