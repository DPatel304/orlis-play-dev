/* The Esc menu on the real page (run by quit.test.mjs): Back on Home shows Home, Settings and Quit; Home is lit first, Back again or Home stays,
   Settings opens Settings (Back closes it), Quit closes the Windows app's window; in a browser there is no Quit; Back with the profile sheet open
   only closes the sheet; in a game Back pauses, and the pause card has Settings but no Quit: Quit is last in Home's side menu (0292).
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

const lit = (s) => s.page.evaluate(() => document.querySelector('.kfocus')?.textContent || '');
const setUp = (s) => s.page.evaluate(() => !!document.querySelector('.setscreen:not(.out)'));

test('Back on Home shows Home, Settings and Quit, Home first; Settings opens Settings; Quit closes the app', async () => {
  const s = await rig.open({ stayHome: true, mouse: true, w: 1920, h: 1080 });
  await s.page.evaluate(() => { window.__closed = 0; window.__TAURI__ = { window: { getCurrentWindow: () => ({ close: () => { window.__closed++; return Promise.resolve(); } }) } }; });
  await until(async () => (await s.page.evaluate(() => window.__mode())) === 'menu', T(30000), 'Home');
  await sleep(1500);

  await s.page.keyboard.press('Escape');
  await until(() => up(s), T(3000), 'the menu card');
  assert.equal(await s.text('.quitcard .orlis-word'), 'Menu');
  assert.deepEqual(await s.page.evaluate(() => [...document.querySelectorAll('.quitcard .btnrow .btn')].map(b => b.textContent.trim())), ['Home', 'Settings', 'Quit']);
  /* Home is the lit one */
  assert.match(await s.page.evaluate(() => document.querySelector('.quitcard .kfocus')?.textContent || ''), /Home/);
  await sleep(500);
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'quit-orlis.png') });
  /* OK on it stays */
  await s.page.keyboard.press('Enter');
  await gone(s);
  assert.equal(await s.page.evaluate(() => window.__mode()), 'menu');

  /* Back again (Escape, then Backspace) closes the card */
  await s.page.keyboard.press('Escape'); await until(() => up(s), T(3000), 'the card again');
  await s.page.keyboard.press('Backspace'); await gone(s);

  /* Right, then OK: Settings; Back closes it, and Home is there again */
  await s.page.keyboard.press('Escape'); await until(() => up(s), T(3000), 'the card a third time');
  await s.page.keyboard.press('ArrowRight');
  assert.match(await lit(s), /Settings/);
  await s.page.keyboard.press('Enter');
  await until(() => setUp(s), T(3000), 'Settings');
  await gone(s);
  assert.equal(await s.text('.setscreen .sethead .orlis-word'), 'Settings');
  await sleep(400);
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'esc-settings.png') });
  await s.page.keyboard.press('Escape');
  await until(async () => !(await s.page.evaluate(() => !!document.querySelector('.setscreen'))), T(3000), 'Settings closed');
  assert.equal(await s.page.evaluate(() => window.__mode()), 'menu');

  /* Right twice, then OK: Quit closes the window */
  await s.page.keyboard.press('Escape'); await until(() => up(s), T(3000), 'the card a fourth time');
  await s.page.keyboard.press('ArrowRight'); await s.page.keyboard.press('ArrowRight');
  assert.match(await s.page.evaluate(() => document.querySelector('.quitcard .kfocus')?.textContent || ''), /Quit/);
  await s.page.keyboard.press('Enter');
  await until(() => s.page.evaluate(() => window.__closed === 1), T(3000), 'the window closed');
  assert.deepEqual(s.errors, []);
});

test('in a browser (no app window) the menu has no Quit; Back with the profile sheet open closes only the sheet', async () => {
  const s = await rig.open({ stayHome: true, mouse: true });
  await until(async () => (await s.page.evaluate(() => window.__mode())) === 'menu', T(30000), 'Home');
  await sleep(1500);
  /* no app window: Home and Settings, no Quit */
  await s.page.keyboard.press('Escape'); await until(() => up(s), T(3000), 'the menu card');
  assert.deepEqual(await s.page.evaluate(() => [...document.querySelectorAll('.quitcard .btnrow .btn')].map(b => b.textContent.trim())), ['Home', 'Settings']);
  await s.page.keyboard.press('Escape'); await gone(s);
  /* the app window, and the profile sheet open: Back closes the sheet, and does not ask */
  await s.page.evaluate(() => { window.__TAURI__ = { window: { getCurrentWindow: () => ({ close: () => Promise.resolve() }) } }; });
  /* (a controller's Select opens it: Home's bento has no face button to click) */
  await s.page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'GamepadSelect' })));
  await until(() => s.page.evaluate(() => !!document.querySelector('.hsheetwrap')), T(3000), 'the sheet');
  await s.page.keyboard.press('Escape'); await sleep(400);
  assert.equal(await up(s), false, 'Back closed the sheet and asked nothing');
  await until(() => s.page.evaluate(() => !document.querySelector('.hsheetwrap')), T(3000), 'the sheet gone');
  /* Home's side menu (Left from Cubo, at the screen's edge, since the doors box of 2026-12-15; Down from the doors is All games now): Back closes the menu, and does not ask */
  await s.page.evaluate(() => { const h = document.querySelector('.home'); return h && h.classList.contains('bentohome'); }).then(async (bento) => {
    if (!bento) return;
    for (let i = 0; i < 6 && !(await s.page.evaluate(() => !!document.querySelector('.home.catsopen'))); i++){ await s.page.keyboard.press('ArrowLeft'); await sleep(250); }
    assert.ok(await s.page.evaluate(() => !!document.querySelector('.home.catsopen')), 'the category menu opened');
    await s.page.keyboard.press('Escape'); await sleep(400);
    assert.equal(await up(s), false, 'Back closed the category menu and asked nothing');
    assert.equal(await s.page.evaluate(() => !!document.querySelector('.home.catsopen')), false);
  });
  /* then Back asks */
  await s.page.keyboard.press('Escape');
  await until(() => up(s), T(3000), 'the menu card');
  assert.deepEqual(s.errors, []);
});

test('in a game, Back pauses; the pause card has Settings and no Quit, and Back from Settings is the pause card again; Quit is last in Home\'s side menu', async () => {
  const s = await rig.open({ stayHome: true });
  await until(async () => (await s.page.evaluate(() => window.__mode())) === 'menu', T(30000), 'Home');
  await s.page.evaluate(() => { window.__closed = 0; window.__TAURI__ = { window: { getCurrentWindow: () => ({ close: () => { window.__closed++; return Promise.resolve(); } }) } }; });
  await s.page.evaluate(async () => { const m = await import('/src/games/index.js'); window.__go.toGame(m.byId('leaf-pile')); });
  await until(async () => s.page.evaluate(() => window.__mode() === 'play' && !!window.__round() && !window.__start()), T(60000), 'Leaf Pile playing');
  const paused = () => s.page.evaluate(() => !!document.querySelector('.screen.pause:not(.quitcard):not(.out)'));
  await s.page.keyboard.press('Escape');
  await until(paused, T(3000), 'the pause card');
  assert.deepEqual(await s.page.evaluate(() => [...document.querySelectorAll('.screen.pause .btnrow .btn')].map(b => b.textContent.trim())), ['Keep playing', 'Home', 'Settings']);
  await sleep(400);
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'pause-menu.png') });
  await s.page.evaluate(() => [...document.querySelectorAll('.screen.pause .btnrow .btn')].find(b => /Settings/.test(b.textContent)).click());
  await until(() => setUp(s), T(3000), 'Settings over the game');
  if (SHOTS){ await sleep(400); await s.page.screenshot({ path: path.join(SHOTS, 'pause-settings.png') }); }
  await s.page.keyboard.press('Escape');
  await until(async () => !(await s.page.evaluate(() => !!document.querySelector('.setscreen'))), T(3000), 'Settings closed');
  assert.ok(await paused(), 'still paused');
  assert.equal(await s.page.evaluate(() => window.__mode()), 'play');
  /* Home, then its side menu: Quit is at the bottom, and closes the app */
  await s.page.evaluate(() => [...document.querySelectorAll('.screen.pause .btnrow .btn')].find(b => /Home/.test(b.textContent)).click());
  await until(async () => (await s.page.evaluate(() => window.__mode())) === 'menu', T(30000), 'Home again');
  await sleep(1500);
  const open = () => s.page.evaluate(() => !!document.querySelector('.home.catsopen'));
  for (let i = 0; i < 8 && !(await open()); i++){ await s.page.keyboard.press('ArrowLeft'); await sleep(250); }
  assert.ok(await open(), 'the side menu opened');
  assert.deepEqual(await s.page.evaluate(() => [...document.querySelectorAll('.hcat .lbl')].slice(-2).map(b => b.textContent)), ['Settings', 'Quit']);
  for (let i = 0; i < 20 && !/Quit/.test(await lit(s)); i++) await s.page.keyboard.press('ArrowDown');
  assert.match(await lit(s), /Quit/);
  await sleep(400);
  if (SHOTS) await s.page.screenshot({ path: path.join(SHOTS, 'side-menu-quit.png') });
  await s.page.keyboard.press('Enter');
  await until(() => s.page.evaluate(() => window.__closed === 1), T(3000), 'the window closed');
  assert.deepEqual(s.errors, []);
});
