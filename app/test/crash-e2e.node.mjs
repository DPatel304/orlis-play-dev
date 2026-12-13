/* The crash catcher on the real page (run by crash.test.mjs): a game whose step throws, mid-round, goes back to Home; the loop keeps running;
   the problem is in window.__crashes with the game's id; the note says so. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCuboRig, until } from './harness/cubo-rig.mjs';
import { T } from './harness/slowness.mjs';

let rig;
before(async () => { rig = await startCuboRig(); });
after(async () => { await rig?.close(); });

test('a game that throws goes back to Home, and the problem is written down', async () => {
  const s = await rig.open({ stayHome: true });
  const mode = () => s.page.evaluate(() => window.__mode());
  await until(async () => (await mode()) === 'menu', T(30000), 'Home');
  await s.page.evaluate(async () => { const m = await import('/src/games/index.js'); window.__crashes.clear(); window.__go.toGame(m.byId('leaf-pile')); });
  await until(async () => s.page.evaluate(() => window.__mode() === 'play' && !!window.__round() && !window.__start()), T(60000), 'Leaf Pile playing');
  await s.page.evaluate(() => { window.__round().step = () => { throw new Error('test: a broken step'); }; });
  await until(async () => (await mode()) === 'menu', T(15000), 'back Home after the problem');
  const log = await s.page.evaluate(() => window.__crashes.list());
  assert.equal(log.length, 1); assert.equal(log[0].game, 'leaf-pile'); assert.equal(log[0].mode, 'play'); assert.match(log[0].message, /a broken step/);
  await until(() => s.visible('.toast.bad'), T(3000), 'the note');
  assert.match(await s.text('.toast.bad'), /Leaf Pile had a problem/);
  /* the loop still runs: Home draws on (its frames keep coming) */
  const f0 = await s.page.evaluate(() => new Promise(r => requestAnimationFrame(t0 => setTimeout(() => requestAnimationFrame(t1 => r(t1 - t0)), 200))));
  assert.ok(f0 > 0);
  /* the only console error is the catcher's own line, once */
  assert.deepEqual(s.errors.filter(e => !/\[orlis\] Leaf Pile had a problem|a broken step/.test(e)), []);
});
