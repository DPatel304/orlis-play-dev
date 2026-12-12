/* Home dressed for the season (ui/home-theme.js, ui/home-season.js; the owner, 2026-12-12): the real season by default, one held, or off; the page's dressing
   (the classes, the header bar, Cubo big in his outfit, the tiles' seasonal piece) on Home only, never on Discover; Settings > Screen > Home season. */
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
const { DRESS, paintBackdrop } = await import('../src/ui/home-season.js');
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

test('every season has its dressing: frame colours, an outfit, a greeting, and painted pieces from the shared art slots', () => {
  for (const s of SEASONS){
    const d = DRESS[s];
    assert.ok(d && d.frame && d.ring && d.top && d.low, s + ': colours');
    assert.ok(d.outfit && d.outfit.top, s + ': Cubo\'s outfit');
    assert.match(d.hi('Leo'), /Leo!$/, s + ': the greeting names the player');
    assert.ok(d.pieces.length >= 3, s + ': painted pieces at the edges');
  }
  /* (no pictures in Node: the backdrop says so, and the page keeps its plain colours) */
  const c = { fillRect(){}, createLinearGradient: () => ({ addColorStop(){} }) };
  assert.equal(paintBackdrop(c, 160, 90, 'winter'), false);
});

test('Home wears the season: its classes and colours, the header bar and the flair, Cubo big in his outfit with a greeting, a seasonal piece on each game tile', () => {
  const { s, page } = build('winter');
  try {
    assert.ok(s.classList.contains('seasoned') && s.classList.contains('season-winter'));
    assert.ok(s.style.getPropertyValue('--sframe') && s.style.getPropertyValue('--stop'), 'the season\'s colours');
    assert.ok(q(s, '.hseabg') && q(s, '.hseabar') && q(s, '.hseaedge') && q(s, '.hseaflair'), 'the land, the header bar with its edge, the flair');
    const me = q(s, '.hme');
    assert.ok(me.classList.contains('hstand') && q(me, '.avbody') && q(me, '.hface'), 'Cubo standing big (his face kept for the plain look)');
    assert.ok(q(me, '.hhello'), 'and a greeting');
    const tiles = qa(s, '.htile.game');
    assert.ok(tiles.length && tiles.every(t => q(t, '.tsea')), 'each game tile wears the season');
  } finally { page.leave(); }
});

test('off is today\'s plain Home; Discover is never dressed', () => {
  let { s, page } = build('off');
  try { assert.ok(!s.classList.contains('seasoned') && !q(s, '.hseabg') && !q(s, '.tsea') && !q(s, '.avbody')); } finally { page.leave(); }
  ({ s, page } = build('spring', true));
  try { assert.ok(!s.classList.contains('seasoned') && !q(s, '.hseabg') && !q(s, '.avbody'), 'Discover keeps its own look'); } finally { page.leave(); }
});

test('the CSS dresses Home only, and Settings > Screen has Home season', () => {
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.home\.seasoned:not\(\.discover\) \.hbgwrap\{[^}]*border:calc\(var\(--u\)\*\.9\) solid var\(--sframe\)/, 'the featured game\'s window, framed in the season\'s colour');
  for (const s of SEASONS) assert.match(css, new RegExp(`\\.home\\.season-${s} \\.tsea\\{`), s + ': its tile piece');
  const menuJs = readFileSync(new URL('../src/ui/menu.js', import.meta.url), 'utf8');
  assert.match(menuJs, /row\('Home season', seg\)/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /addEventListener\('orlisseason'/, 'changing it draws Home again');
});
