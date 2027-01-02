/* Home on the season's land (toolbox/home-theme.js, toolbox/home-season.js; 0149, the owner, 2026-12-12): the real season by default, one held, or off; today's Home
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

const { homeSeason, homeLook, setHomeLook, homeTheme, LOOKS, SEASONS } = await import('../src/toolbox/home-theme.js');
const { seasonReady, seasonPicture } = await import('../src/toolbox/home-season.js');
const { menu, discoverPage, hooks } = await import('../src/ui/menu/home.js');
const { remote } = await import('../src/toolbox/remote.js'), { hearted } = await import('../src/toolbox/hearts.js');
const { doors } = await import('../src/services/doors.js'); doors.settings = (await import('../src/ui/profiles/settings.js')).openSettings;      /* (as main.js does) */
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
  resetDom(); localStorage.removeItem('orlis.homeSeason');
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
    assert.ok(!q(s, '.hme'), 'no face in the corner (2026-12-15)');
    assert.ok(!q(s, '.htile.settings'), 'no Settings tile: Settings is at the bottom of the category menu (2026-12-15)');
    const set = [...qa(s, '.hcat')].at(-1);
    assert.ok(set.classList.contains('set'), 'Settings, last in the menu');
    set.dispatchEvent(new CustomEvent('pick'));
    assert.ok(q(document.body, '.setscreen') && !q(document.body, '.hsheetwrap'), 'OK on it opens Settings at once, not the profile sheet');
    assert.ok(![...qa(s, '.hsec')].some(x => x.getAttribute('data-row') === 'fresh'), 'no New for you row');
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
  const css = readFileSync(new URL('../src/ui/menu/home.css', import.meta.url), 'utf8');
  assert.match(css, /\.home\.seasonal\.landed:not\(\.discover\) \.hscrim\{/);
  assert.doesNotMatch(css, /\.home\.seasoned/, 'the busy dressing is gone');
  const menuJs = readFileSync(new URL('../src/ui/profiles/settings.js', import.meta.url), 'utf8');
  assert.match(menuJs, /row\('Home season', seg\)/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /addEventListener\('orlisseason'/, 'changing it draws Home again');
});

/* ---------- the bento row (0150) ---------- */
const { waysItems, homeRows, heroOf } = await import('../src/ui/menu/home-model.js');
const { seasonGames, SEASON_GAMES, SEASON_TITLES } = await import('../src/ui/menu/season-games.js');

test('the bento row: the season\'s games, All games, the gifts while any is left, Make a game; none with no season', () => {
  const g = (id) => ({ id, name: id });
  const games = [g('pop-party')];
  assert.deepEqual(waysItems({ season: null, games, gifts: 2, all: true, make: true }), []);
  assert.deepEqual(waysItems({ season: 'winter', games, gifts: 2, all: true, make: true }).map(i => i.kind), ['season', 'all', 'giftbox', 'slot']);
  assert.deepEqual(waysItems({ season: 'winter', games: [], gifts: 0, all: true, make: false }).map(i => i.kind), ['all'], 'no season games: no season tile; no gifts, no gifts tile');
  assert.equal(heroOf({ kind: 'season', season: 'winter', n: 1 }).name, 'Winter games');
  assert.equal(heroOf({ kind: 'giftbox', n: 3 }).name, '3 gifts to open');
  /* the row sits under Play, and All games moves to it from the end of Play */
  const play = [{ kind: 'game', g: g('a') }];
  const rows = homeRows({ play, all: true, ways: waysItems({ season: 'winter', games, all: true }) });
  assert.deepEqual(rows.map(r => r.id), ['play', 'ways']);
  assert.ok(!rows[0].items.some(i => i.kind === 'all'), 'Play does not end with All games too');
  assert.ok(homeRows({ play, all: true }).find(r => r.id === 'play').items.some(i => i.kind === 'all'), 'with no season, Play ends with All games as before');
});

test('the season\'s games: a hand-picked list per season, only the family\'s games, in the list\'s order', () => {
  for (const s of SEASONS){ assert.ok(SEASON_GAMES[s].length >= 3, s); assert.ok(SEASON_TITLES[s], s); }
  const pool = ['leaf-pile', 'pop-party', 'nope'].map(id => ({ id, name: id }));
  assert.deepEqual(seasonGames('autumn', pool).map(x => x.id), ['leaf-pile', 'pop-party']);
  assert.deepEqual(seasonGames(null, pool), []);
});

test('Home with a season is the bento box (0156, in place of 0150\'s bento row): the box first, Cubo (no bubble), the groups of games as titled rows under it (2026-12-16); off, and Discover, are today\'s Home', () => {
  let { s, page } = build('winter');
  try {
    assert.ok(s.classList.contains('bentohome'));
    const secs = qa(s, '.hsec');
    assert.equal(secs[0].getAttribute('data-row'), 'bento', 'the first row is the box');
    const box = qa(secs[0], '.htile');
    assert.ok(box.length >= 3 && box.every(t => t.getAttribute('data-slot')), 'every tile in the box has its fixed spot');
    assert.equal(box[0].getAttribute('data-slot'), 'big', 'the first game is the big spot');
    assert.ok(box.length > 5 && box.every(t => t.classList.contains('game')), 'only games in it: the trending ones after the big one, more than one block (the owner, 2026-12-29, 0289)');
    assert.equal(q(secs[0], '.hlab').textContent, 'Games to try', 'a title over them (0290, 0320: with nothing played yet)');
    const all = q(s, '.hall'), arrow = q(s, '.hmore'); assert.equal(all.textContent, 'All games', 'the way down says where it leads'); assert.ok(!all.classList.contains('title') && !arrow.classList.contains('on'), 'a button, not yet the title');
    page.focusAt({ row: 1, col: 0 }, { remote: true }); assert.ok(all.classList.contains('title') && !arrow.classList.contains('on'), 'below the box the same words, with their arrow, are the page\'s title');
    page.focusAt({ row: 2, col: 0 }, { remote: true }); assert.ok(arrow.classList.contains('on'), 'further down, the small arrow says there is more');
    page.focusAt({ row: 0, col: 0 }, { remote: true });
    assert.ok(!page.rows.some(r => r.group === 'jump'), 'no row of games on Home under the box');
    assert.ok(!box.some(t => t.classList.contains('allg')), 'no All games tile: the doors open each group (the owner, 2026-12-15, "option 5")');
    assert.ok(!box.some(t => t.classList.contains('door')), 'no group tiles in the box: a group must not look like a game (the owner, 2026-12-16, "section rows")');
    const groups = page.rows.filter(r => r.group);
    assert.ok(groups.length >= 2 && page.rows[1].group, 'the groups are the rows below the box');
    assert.ok(groups.every(r => r.title && r.items.length && r.items.every(it => it.kind === 'game' || it.kind === 'more')), 'each a title over its games');
    assert.ok(s.classList.contains('grows'));
    assert.ok(q(s, '.hblur'), 'below the box, the same land blurred (the owner, 2026-12-16)');
    assert.ok(q(s, '.hcubo') && !q(s, '.hbubble'), 'Cubo, and no bubble');
    assert.ok(box.every(t => !q(t, '.pbadge')), 'no players badge on any tile (the owner, 2026-12-15: it felt busy; the players are in the bottom bar and on the loading screen)');
    assert.ok(page.rows.some(r => r.id === 'grp:move' && r.title === 'Get moving'), 'Get moving is a row of its games');
    assert.ok(!page.rows.some(r => r.id === 'play' || r.id === 'ways'), 'no Play row or 0150 bento row');
  } finally { page.leave(); }
  ({ s, page } = build('off'));
  try { assert.ok(!s.classList.contains('bentohome') && !q(s, '.hcubo') && page.rows[0].id !== 'bento'); } finally { page.leave(); }
  ({ s, page } = build('spring', true));
  try { assert.ok(!s.classList.contains('bentohome') && !q(s, '.hcubo')); } finally { page.leave(); }
});

test('Favorites (the owner, 2026-12-16): no tile on Home; a Favorites row first under the box, while a game is hearted (0303, 0320); the box is the family\'s favorites once it has three', () => {
  const ui = resetDom(); El.prototype.getContext = () => null;
  localStorage.setItem('orlis.plays', JSON.stringify({ 'pop-party': 5, 'sky-painter': 2 })); localStorage.setItem('orlis.hearts', '{"leaf-pile":1}');
  setHomeLook('winter');
  let drawn = 0;
  const page = menu({ onPlay(){}, onRecalibrate(){}, onWho(){}, onFresh(){ drawn++; }, nav: { home(){}, store(){}, all(){}, create(){} } });
  const s = q(ui, '.home'), secs = qa(s, '.hsec');
  try {
  assert.equal(page.rows[0].title, 'Your family\'s favorites');
  assert.deepEqual(page.rows[0].items.slice(1, 4).map(i => i.g.id), ['leaf-pile', 'pop-party', 'sky-painter']);
  assert.deepEqual(page.rows[1].items.map(i => i.g.id), ['leaf-pile'], 'only what was hearted');
  /* the remote's Menu key hearts the lit game; the next row down then comes with the Favorites row as it is now */
  page.focusAt({ row: 0, col: 2 }, { remote: true });
  El.prototype.click = function(){ this.dispatchEvent({ type: 'click', preventDefault(){}, stopPropagation(){}, stopImmediatePropagation(){} }); }; remote.key({ key: 'ContextMenu' });
  assert.ok(hearted('pop-party') && page.items[2].el.classList.contains('loved'));
  page.focusAt({ row: 0, col: 3 }, { remote: true }); assert.equal(drawn, 0);
  page.focusAt({ row: 1, col: 0 }, { remote: true }); assert.equal(drawn, 1);
  assert.equal(secs[1].getAttribute('data-row'), 'grp:fav', 'the Favorites row is first');
  } finally { page.leave(); localStorage.removeItem('orlis.plays'); localStorage.removeItem('orlis.hearts'); hooks.forget(); }
});
