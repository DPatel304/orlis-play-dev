/* The theme focus (the owner, 2026-12-14: "hide all games that aren't in the spring or summer theme"): on by default, Home and All games show only Spring and Summer
   games (ui/menu.js onShow); Settings > Testing > Theme focus turns it off and every game is back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { GAMES, LABS } = await import('../src/games/index.js');
const { onShow, inFocus, themeOf, HIDDEN, FOCUS_THEMES } = await import('../src/ui/menu.js');
const { themeFocusOn, setThemeFocus } = await import('../src/ui/testing.js');

test('every game has a theme', () => {
  for (const g of GAMES.concat(LABS)) assert.ok(themeOf(g), `${g.id} has no theme`);
});

test('on by default: only Spring and Summer games show, and the rest come back when it is off', () => {
  localStorage.removeItem('orlis_theme_focus');
  assert.equal(themeFocusOn(), true, 'on unless turned off');
  const shown = GAMES.concat(LABS).filter(onShow);
  assert.ok(shown.length, 'some games show');
  for (const g of shown) assert.ok(FOCUS_THEMES.includes(themeOf(g)), `${g.id} shows`);
  for (const id of ['leaf-pile', 'ptero-flight', 'last-known-position', 'glow-beats', 'snowman-rescue', 'pips-way-home', 'tumble-town', 'tiny-dash', 'paint-plane', 'lost-alien-ship'])
    assert.ok(!onShow(GAMES.concat(LABS).find(g => g.id === id)), `${id} hidden`);
  for (const id of ['pop-party', 'sky-painter', 'keep-it-up', 'white-water', 'apple-catch', 'big-swing', 'strike-a-pose'])
    assert.ok(onShow(GAMES.concat(LABS).find(g => g.id === id)), `${id} shown`);
  setThemeFocus(false);
  assert.equal(themeFocusOn(), false);
  for (const g of GAMES.concat(LABS)) { assert.ok(inFocus(g)); assert.equal(onShow(g), !HIDDEN.has(g.id)); }
  setThemeFocus(true);
});
