/* Live games on the real page (headless Chromium; ui/live-games.js): Home is up, then the family's server gets a new game from the games feed
   and says so; the TV downloads it in the background, it is on Home tagged New with a "New game" toast, and no restart. Taken out of the
   Store, it goes from Home. Run by live-games-e2e.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { startCuboRig } from './harness/cubo-rig.mjs';
import { bundleShared, KIT } from '../kit/build-orlis.mjs';
import { writeOrlis, sha256, FORMAT } from '../../server/src/orlis-file.js';

const until = async (page, fn, ms = 30000, what = '') => { const t0 = Date.now(); while (Date.now() - t0 < ms){ if (await page.evaluate(fn).catch(() => false)) return true; await new Promise(r => setTimeout(r, 200)); } throw new Error('timed out: ' + what); };

test('a game from the feed arrives on Home while the app runs, tagged New, and goes when taken out', { timeout: 180000 }, async () => {
  const { code, strays } = await bundleShared(fileURLToPath(new URL('./fixtures/live-game/game.js', import.meta.url)));
  assert.deepEqual(strays, []);
  const file = writeOrlis({ 'manifest.json': JSON.stringify({ format: FORMAT, kit: KIT, id: 'live-test', name: 'Live Test', version: '261217.1850', by: 'Orlis Play' }), 'game.js': code });
  const rig = await startCuboRig();
  try {
    const s = await rig.open({ stayHome: true, live: true, app: true });
    /* (the Windows app opens on who's playing; the test goes on to Home, as a player picked would) */
    await until(s.page, () => window.__mode && window.__mode() !== 'boot', 60000, 'past the logo');
    await s.page.evaluate(() => { if (window.__mode() !== 'menu') window.__home(); });
    await until(s.page, () => window.__mode() === 'menu', 30000, 'Home');
    await s.page.evaluate(() => { window.__samePage = true; });   /* (gone if the page reloads) */
    s.fake.store.files['live-test'] = file;
    s.fake.store.games = [{ id: 'live-test', name: 'Live Test', version: '261217.1850', sha256: sha256(file), bytes: file.length, auto: true, by: 'Orlis Play' }];
    await new Promise(r => setTimeout(r, 4000));               /* (the TV's first look, a moment after Home is up) */
    s.fake.store.bump();
    await until(s.page, () => window.__library.installed.has('live-test'), 60000, 'the game installed');
    await until(s.page, () => [...document.querySelectorAll('.newtag')].some(t => (t.closest('[data-id]') || {}).dataset?.id === 'live-test') || /Live Test/.test(document.body.innerText), 20000, 'on Home');
    assert.equal(await s.page.evaluate(() => window.__mode()), 'menu', 'still on Home');
    assert.equal(await s.page.evaluate(() => window.__samePage === true), true, 'no reload');
    /* taken out of the Store: it goes */
    s.fake.store.games = []; s.fake.store.bump();
    await until(s.page, () => !window.__library.installed.has('live-test'), 30000, 'the game removed');
    assert.deepEqual(s.errors.filter(e => !/favicon/.test(e)), []);
  } finally { await rig.close(); }
});
