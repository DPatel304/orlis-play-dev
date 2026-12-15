/* "Quit Orlis?" on the real page (run by quit.test.mjs): Back on Home asks, Keep playing is lit first, Back again or Keep playing stays,
   Quit closes the Windows app's window; Back with the profile sheet open only closes the sheet; in a game Back still pauses.
   (The Windows app's window is stood in for by a fake window.__TAURI__ that counts close().) */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCuboRig, until, sleep, SHOTS } from './harness/cubo-rig.mjs';
import { T } from './harness/slowness.mjs';
import path from 'node:path';

let rig;
before(async () => { rig = await startCuboRig(); });
after(async () => { await rig?.close(); });

const up = (s) => s.page.evaluate(() => !!document.querySelector('.screen.quitcard:not(.out)'));
const gone = (s) => until(async () => !(await s.page.evaluate(() => !!document.querySelector('.screen.quitcard'))), T(3000), 'the card gone');

test('Back on Home asks "Quit Orlis?", Keep playing first; Quit closes the app', async () => {
  const s = await rig.open({ stayHome: true, mouse: true, w: 1920, h: 1080 });
  await s.page.evaluate(() => { window.__closed = 0; window.__TAURI__ = { window: { getCurrentWindow: () => ({ close: () => { window.__closed++; return Promise.resolve(); } }) } }; });
  await until(async () => (await s.page.evaluate(() => window.__mode())) === 'menu', T(30000), 'Home');
  await sleep(1500);

  await s.page.keyboard.press('Escape');
  await until(() => up(s), T(3000), 'the quit card');
  assert.equal(await s.text('.quitcard .orlis-word'), 'Quit Orlis?');
  /* Keep playing is the lit one */
  assert.match(await s.page.evaluate(() => document.querySelector('.quitcard .kfocus')?.textContent || ''), /Keep playing/);
  await sleep(500);
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'quit-orlis.png') });
  /* OK on it stays */
  await s.page.keyboard.press('Enter');
  await gone(s);
  assert.equal(await s.page.evaluate(() => window.__mode()), 'menu');

  /* Back again (Escape, then Backspace) closes the card */
  await s.page.keyboard.press('Escape'); await until(() => up(s), T(3000), 'the card again');
  await s.page.keyboard.press('Backspace'); await gone(s);

  /* Right, then OK: Quit closes the window */
  await s.page.keyboard.press('Escape'); await until(() => up(s), T(3000), 'the card a third time');
  await s.page.keyboard.press('ArrowRight');
  assert.match(await s.page.evaluate(() => document.querySelector('.quitcard .kfocus')?.textContent || ''), /Quit/);
  await s.page.keyboard.press('Enter');
  await until(() => s.page.evaluate(() => window.__closed === 1), T(3000), 'the window closed');
  assert.deepEqual(s.errors, []);
});

test('Back with the profile sheet open closes only the sheet; in a browser (no app window) Back on Home does nothing', async () => {
  const s = await rig.open({ stayHome: true, mouse: true });
  await until(async () => (await s.page.evaluate(() => window.__mode())) === 'menu', T(30000), 'Home');
  await sleep(1500);
  /* no app window: nothing asks */
  await s.page.keyboard.press('Escape'); await sleep(400);
  assert.equal(await up(s), false);
  /* the app window, and the profile sheet open: Back closes the sheet, and does not ask */
  await s.page.evaluate(() => { window.__TAURI__ = { window: { getCurrentWindow: () => ({ close: () => Promise.resolve() }) } }; });
  /* (a controller's Select opens it: Home's bento has no face button to click) */
  await s.page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'GamepadSelect' })));
  await until(() => s.page.evaluate(() => !!document.querySelector('.hsheetwrap')), T(3000), 'the sheet');
  await s.page.keyboard.press('Escape'); await sleep(400);
  assert.equal(await up(s), false, 'Back closed the sheet and asked nothing');
  await until(() => s.page.evaluate(() => !document.querySelector('.hsheetwrap')), T(3000), 'the sheet gone');
  /* Home's category menu (Left from a row's first tile): Back closes the menu, and does not ask */
  await s.page.evaluate(() => { const h = document.querySelector('.home'); return h && h.classList.contains('bentohome'); }).then(async (bento) => {
    if (!bento) return;
    for (let i = 0; i < 4; i++){ await s.page.keyboard.press('ArrowDown'); await sleep(300); }
    for (let i = 0; i < 6 && !(await s.page.evaluate(() => !!document.querySelector('.home.catsopen'))); i++){ await s.page.keyboard.press('ArrowLeft'); await sleep(250); }
    assert.ok(await s.page.evaluate(() => !!document.querySelector('.home.catsopen')), 'the category menu opened');
    await s.page.keyboard.press('Escape'); await sleep(400);
    assert.equal(await up(s), false, 'Back closed the category menu and asked nothing');
    assert.equal(await s.page.evaluate(() => !!document.querySelector('.home.catsopen')), false);
  });
  /* then Back asks */
  await s.page.keyboard.press('Escape');
  await until(() => up(s), T(3000), 'the quit card');
  assert.deepEqual(s.errors, []);
});
