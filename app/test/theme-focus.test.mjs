/* Every game shows all year round (the owner, 2026-12-16, 0177): the theme focus (Spring and Summer games only, 2026-12-14) is gone. Home and All games show every
   game on Home whatever the season; only HIDDEN and what a grown-up hid in Settings > Games are left out. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { GAMES, LABS } = await import('../src/games/index.js');
const { onShow, themeOf, HIDDEN } = await import('../src/services/shown-games.js');
const testing = await import('../src/services/testing.js');

test('every game has a theme', () => {
  for (const g of GAMES.concat(LABS)) assert.ok(themeOf(g), `${g.id} has no theme`);
});

test('every game shows, whatever its theme, even with the old theme focus setting left on this PC', () => {
  localStorage.setItem('orlis_theme_focus', '1');
  for (const g of GAMES) assert.equal(onShow(g), !HIDDEN.has(g.id), g.id);
  for (const id of ['leaf-pile', 'ptero-flight', 'glow-beats', 'snowman-rescue', 'pips-way-home', 'tumble-town', 'tiny-dash', 'paint-plane', 'lost-alien-ship'])
    assert.ok(onShow(GAMES.find(g => g.id === id)), `${id} shows`);
  localStorage.removeItem('orlis_theme_focus');
});

test('no Theme focus switch is left in Settings > Testing', () => {
  assert.equal(testing.themeFocusOn, undefined); assert.equal(testing.setThemeFocus, undefined);
  const menu = readFileSync(new URL('../src/ui/profiles/settings.js', import.meta.url), 'utf8');
  assert.ok(!/Theme focus/.test(menu.replace(/\/\*[\s\S]*?\*\//g, '')));
});
