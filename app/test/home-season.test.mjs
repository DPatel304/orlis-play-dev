/* Home on the season's land (ui/home-theme.js, ui/home-season.js; 0149, the owner, 2026-12-12): the real season by default, one held, or off; today's Home
   sitting on the season's painted land, on Home only, never on Discover; Settings > Screen > Home season. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};

const { homeSeason, homeLook, setHomeLook, homeTheme, LOOKS, SEASONS } = await import('../src/ui/home-theme.js');
const { seasonReady, seasonPicture } = await import('../src/ui/home-season.js');
const { menu, discoverPage, hooks } = await import('../src/ui/home.js');
hooks.world = (g) => `world:${g.id}`;
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);

function build(look, discover = false){
  const ui = resetDom(); El.prototype.getContext = () => null;
  if (look) setHomeLook(look);
  const page = (discover ? discoverPage : menu)({ onPlay(){}, onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, all(){}, create(){} } });
  return { s: q(ui, '.home'), page };
}

test('the season follows the calendar (the northern one): spring from March, summer from June, autumn from September, winter from December', () => {
  const at = (m) => homeSeason(new Date(2026, m, 15));
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(at),
    ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter']);
});

test('the setting: the real season unless one is held; off is the plain Home; it is kept, and anything else reads as the real season', () => {
  resetDom();
  assert.equal(homeLook(), 'auto');
  assert.equal(homeTheme(new Date(2026, 11, 12)), 'winter');
  setHomeLook('spring'); assert.equal(homeLook(), 'spring'); assert.equal(homeTheme(new Date(2026, 11, 12)), 'spring');
  setHomeLook('off'); assert.equal(homeTheme(), null);
  setHomeLook('nonsense'); assert.equal(homeLook(), 'auto');
  assert.deepEqual(LOOKS.map(l => l[0]), ['auto', ...SEASONS, 'off'], 'Settings offers the real season, each season, and off');
});

test('the season\'s land is the picture from the shared theme art; no pictures in Node, so it is not ready and draws nothing', () => {
  for (const s of SEASONS){
    assert.equal(seasonReady(s), false, s);
    assert.equal(seasonPicture(s, 160, 90), null, s);
  }
});

test('Home sits on the season\'s land: the classes, and otherwise today\'s Home (no header bar, no big Cubo, no tile pieces)', () => {
  const { s, page } = build('winter');
  try {
    assert.ok(s.classList.contains('seasonal') && s.classList.contains('season-winter'));
    assert.ok(!q(s, '.hseabg') && !q(s, '.hseabar') && !q(s, '.avbody') && !q(s, '.tsea'), 'nothing extra on the page');
    assert.ok(q(q(s, '.hme'), '.hface'), 'the plain face in the corner');
    assert.ok(qa(s, '.htile.game').length, 'the game rows as today');
  } finally { page.leave(); }
});

test('off is today\'s plain Home; Discover is never on the land', () => {
  let { s, page } = build('off');
  try { assert.ok(!s.classList.contains('seasonal')); } finally { page.leave(); }
  ({ s, page } = build('spring', true));
  try { assert.ok(!s.classList.contains('seasonal'), 'Discover keeps its own look'); } finally { page.leave(); }
});

test('the CSS lightens the scrim on Home only once the land is in, and Settings > Screen has Home season', () => {
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.home\.seasonal\.landed:not\(\.discover\) \.hscrim\{/);
  assert.doesNotMatch(css, /\.home\.seasoned/, 'the busy dressing is gone');
  const menuJs = readFileSync(new URL('../src/ui/menu.js', import.meta.url), 'utf8');
  assert.match(menuJs, /row\('Home season', seg\)/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /addEventListener\('orlisseason'/, 'changing it draws Home again');
});
