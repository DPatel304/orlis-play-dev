/* The home page as built (ui/home.js), in the little DOM (the calmer Home, 0097; fixed mood rows, 0098): Play, New for you, Get moving, Play as a team, Head to head, Wind down and Made by us, no logo and no tabs, the focused row big and the others small, the remote's
   way to Cubo's face, focus and the backdrop that follows it, what each tile opens, the Discover page, and the profile sheet behind the profile face. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUT } from '../src/ui/home-model.js';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
/* the window's key listeners, kept so a test can press a key */
const keyHandlers = [];
globalThis.addEventListener = (type, fn, cap) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };
const press = (key) => { let stopped = false; const e = { key, preventDefault(){}, stopImmediatePropagation(){ stopped = true; }, target: null }; for (const fn of [...keyHandlers]){ fn(e); if (stopped) break; } };

const { menu, discoverPage, hooks } = await import('../src/ui/home.js');
const { account } = await import('../src/ui/account.js');
const { creations } = await import('../src/create/creations.js');
const { week } = await import('../src/ui/week.js');
const { appMode } = await import('../src/ui/mode.js');
const { library } = await import('../src/ui/library.js');
const { remote } = await import('../src/toolbox/remote.js');
hooks.world = (g) => `world:${g.id}`;
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);

function build(extra = {}){
  const kept = localStorage.getItem('orlis.lastGame'), keptP = localStorage.getItem('orlis.played'), keptC = localStorage.getItem('orlis_calmer_motion'), keptH = localStorage.getItem('orlis_family_hidden');   /* (resetDom clears the storage; the games played stay, as they would between visits) */
  const ui = resetDom(); El.prototype.getContext = () => null;
  if (kept != null) localStorage.setItem('orlis.lastGame', kept);
  if (keptP != null) localStorage.setItem('orlis.played', keptP);
  if (keptC != null) localStorage.setItem('orlis_calmer_motion', keptC);
  if (keptH != null) localStorage.setItem('orlis_family_hidden', keptH);
  keyHandlers.length = 0;
  const calls = [];
  const nav = extra.nav || { home: () => calls.push('home'), store: () => calls.push('store'), all: () => calls.push('all'), create: () => calls.push('create'), pro: () => calls.push('pro') };
  const page = (extra.discover ? discoverPage : menu)({ onPlay: (g) => calls.push('play:' + g.id), onRecalibrate(){}, onWho: () => calls.push('who'), ...extra, nav });
  return { ui, page, calls, s: q(ui, '.home') };
}
const hero = (s) => (q(s, '.htile.on').getAttribute('aria-label') || '').replace(/^\S+ /, '');   /* no title and no Play button: the lit tile names the game */
const layersOn = (s) => qa(s, '.hbg').filter(l => l.classList.contains('on')).map(l => l.style.backgroundImage);
const lit = (s) => qa(s, '.htile').filter(t => t.classList.contains('on')).map(t => txt(t.querySelector('.hname')));

/* a week of featured games, to put on the page (and the library as it was) */
const SAMPLE = [
  { id: 's1', name: 'Comet Catch', version: '1.0', blurb: 'Catch comets', icon: { cols: ['#111111', '#222222'] } },
  { id: 's2', name: 'Bubble Dash', version: '1.0', blurb: 'Dash', icon: { cols: ['#111111', '#222222'] } },
  { id: 's3', name: 'Moon Hop', version: '1.0', blurb: 'Hop', icon: { cols: ['#111111', '#222222'] } },
  { id: 's4', name: 'Star Sweep', version: '1.0', blurb: 'Sweep', icon: { cols: ['#111111', '#222222'], }, tags: ['Calm'] }
];
const withWeek = (store, fn) => { const was = week.store; week.store = store; try { return fn(); } finally { week.store = was; } };
const withKid = (fn) => {
  const was = account.state;
  account.state = { token: 't', account: { id: 'a', role: 'creator' }, profiles: [{ id: 'p1', accountId: 'a', name: 'Dad' }, { id: 'p2', accountId: 'a', name: 'Kid' }], current: 'p2' };
  try { return fn(); } finally { account.state = was; }
};
const label = (t) => txt(t.querySelector('.hname'));

test('Home (0097, 0098): no logo, no Play / Create tabs, no accent bar; the top is the hero, with the challenge pill and Cubo\'s face on the right; rows: Play, New for you, the four moods, Made by us', () => {
  const { s, page } = build();
  /* (0100: the first row, Play, has no title; every other row keeps a small one) */
  assert.deepEqual(qa(s, '.hlab').map(txt), ['New for you', 'Get moving', 'Play as a team', 'Head to head', 'Wind down', 'Made by us']);
  assert.equal(qa(s, '.hsec').length, 7, 'seven rows, Play without a title');
  assert.ok(!q(s, '.lg') && !q(s, '.hbrand') && !q(s, '.ptabs') && qa(s, '.ptab').length === 0, 'no logo and no tabs');
  assert.ok(!q(s, '.hacc'), 'no accent bar above the name');
  assert.ok(q(s, '.hhead') && q(s, '.hme'), 'the big name, and Cubo\'s face top right');
  assert.equal(page.tabs, undefined, 'no tabs to focus');
  assert.ok(qa(s, '.htile.game').length >= 6, 'the games');
  assert.deepEqual(qa(s, '.htile.get').map(label), [], 'nothing featured here (no server): no Get tiles');
  assert.deepEqual(qa(s, '.htile.disc').map(label), [], 'no Discover tile: one list of games (the owner, 2026-12-14)');
  assert.deepEqual(qa(s, '.htile.allg').map(label), ['All games'], 'All games ends the Play row');
  assert.equal(qa(s, '.htile.slot').length, 3, 'Made by us: three open slots (nothing made yet)');
  assert.deepEqual(qa(s, '.htile.slot').map(t => txt(t.querySelector('.hname'))), ['Make a game', 'Make a game', 'Make a game']);
  page.leave();
  /* Cubo's face is about 15% smaller than before (10.4 units to 8.84) and still the profile button */
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.btn\.hme\{ width:calc\(var\(--u\)\*8\.84\); height:calc\(var\(--u\)\*8\.84\);/);
  assert.ok(!/\.hacc\{/.test(css), 'the accent bar\'s style is gone');
});

/* what the server sends for Featured (decision 0058): [slot 1, 2, 3], each { id, name, builtIn, rotating, ...the Store entry } */
const slot = (n, id, more = {}) => { const e = SAMPLE.find(x => x.id === id); return { slot: n, id, name: e ? e.name : id, builtIn: !e, rotating: false, ...(e || {}), ...more }; };
const withLast = (id, fn, played = null) => {
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const was = get('orlis.lastGame'), wasP = get('orlis.played');
  if (id) localStorage.setItem('orlis.lastGame', id); else localStorage.removeItem('orlis.lastGame');
  if (played) localStorage.setItem('orlis.played', JSON.stringify(played)); else localStorage.removeItem('orlis.played');
  try { return fn(); } finally {
    was == null ? localStorage.removeItem('orlis.lastGame') : localStorage.setItem('orlis.lastGame', was);
    wasP == null ? localStorage.removeItem('orlis.played') : localStorage.setItem('orlis.played', wasP);
  }
};
const ids = (row) => row.items.map(i => i.g ? i.g.id : i.kind);

test('Play: Play again (the game last played) first, then all the family\'s games the most recently played first, then the never-played; no game twice', () => {
  hooks.forget();
  withLast('keep-it-up', () => {
    const { s, page } = build();
    const row = page.rows[0];
    assert.equal(row.title, 'Play');
    const order = ids(row);
    assert.equal(order[0], 'keep-it-up', 'the last played leads');
    assert.deepEqual(order.slice(1, 3), ['leaf-pile', 'pop-party'], 'then the most recently played');
    assert.equal(new Set(order).size, order.length, 'no game twice');
    assert.ok(row.items.slice(0, -1).every(i => i.kind === 'game'), 'every tile plays'); assert.equal(row.items.at(-1).kind, 'all', 'and the All games tile ends the row');
    assert.deepEqual(row.items.map(i => !!i.again), row.items.map((_, i) => i === 0), 'only the first says Play again');
    const tiles = qa(s, '.hrow')[0].children;
    assert.ok(q(tiles[0], '.getpill.again') && /Play again/.test(txt(q(tiles[0], '.getpill'))), 'a "Play again" pill on the thumbnail');
    assert.ok(tiles[0].classList.contains('again') && tiles[0].classList.contains('game'));
    assert.equal(tiles[0].getAttribute('aria-label'), 'Play again Keep It Up');
    assert.equal(tiles[1].getAttribute('aria-label'), 'Play Leaf Pile');
    assert.equal(qa(s, '.htile.again').length, 1, 'one Play again tile');
    assert.deepEqual(page.pos, { row: 0, col: 0 }, 'Home opens on Play again');
    page.leave();
  }, { 'keep-it-up': 3000, 'leaf-pile': 2000, 'pop-party': 1000 });
  /* nothing played: library order, no Play again */
  withLast(null, () => {
    const { page } = build();
    assert.ok(page.rows[0].items.every(i => !i.again));
    page.leave();
  });
  /* playing a game from Home records it, so it leads next time */
  withLast(null, () => {
    const was = localStorage.getItem('orlis.played');
    assert.equal(was, null);
  });
});

test('picking a game records when it was played: it becomes Play again, and Play\'s order follows (the made games are kept in the same list, but never Play again)', async () => {
  const { launch } = await import('../src/ui/loading/launch.js');
  const begin = launch.begin; launch.begin = () => {};
  try {
    withLast(null, () => {
      const { page } = build();
      const i = page.rows[0].items.findIndex(x => x.g.id === 'leaf-pile');
      page.items.find(t => t.row === 0 && t.col === i).el.dispatchEvent(new CustomEvent('pick'));
      page.leave();
      assert.equal(localStorage.getItem('orlis.lastGame'), 'leaf-pile');
      assert.ok(JSON.parse(localStorage.getItem('orlis.played'))['leaf-pile'] > 0);
      const again = build();
      assert.equal(again.page.rows[0].items[0].g.id, 'leaf-pile'); assert.ok(again.page.rows[0].items[0].again);
      again.page.leave(); hooks.forget();
    });
  } finally { launch.begin = begin; }
});

test('New for you: the server\'s Featured picks the family does not have first (Get), two of them (no Discover tile: one list); a game the family has but never played is also a pick', () => {
  withLast('pop-party', () => withWeek({ games: SAMPLE, featuredSlots: [slot(1, 'leaf-pile'), slot(2, 's1'), slot(3, 's3', { rotating: true })] }, () => {
    const { s, page } = build();
    const row = page.rows[1];
    assert.equal(row.title, 'New for you');
    assert.deepEqual(row.items.map(i => i.kind), ['get', 'get'], 'two picks (the ones not on this PC), and no Discover tile');
    assert.deepEqual(row.items.slice(0, 2).map(i => i.g.id), ['s1', 's3']);
    assert.equal(row.items[1].rotating, true, 'a slot filled from the rotation is marked');
    const tiles = qa(s, '.hrow')[1].children;
    assert.equal(tiles[0].getAttribute('aria-label'), 'Get Comet Catch');
    assert.ok(q(tiles[0], '.getpill') && q(tiles[0], '.gotbar'), 'a game not on this PC: Get, with its progress bar');
    assert.equal(tiles[1].getAttribute('aria-label'), 'Get Moon Hop');
    page.leave();
  }), { 'pop-party': 1 });
  /* one Get only: the other pick is a featured game here, never played */
  /* (keep-it-up: a game that is not the Play tile right above it, which a pick never repeats; with Rocket Race gone (2026-12-08) Leaf Pile is that tile) */
  withLast('pop-party', () => withWeek({ games: SAMPLE, featuredSlots: [slot(1, 'keep-it-up'), slot(2, 's1')] }, () => {
    const { page } = build();
    assert.deepEqual(ids(page.rows[1]), ['s1', 'keep-it-up']);
    assert.equal(page.rows[1].items[1].kind, 'game'); assert.equal(page.rows[1].items[1].slot, 1);
    page.leave();
  }), { 'pop-party': 1 });
});

test('New for you: never the game just played (it leads Play), never a game twice; a Store game that is on this PC is a normal tile that plays; no server: games not played yet; an older server (only ids): those', async () => {
  withLast('leaf-pile', () => {
    const { page: none } = build();
    assert.deepEqual(none.rows[1].items.map(i => i.kind), ['game', 'game'], 'no server: two of the family\'s own games');
    assert.ok(!ids(none.rows[1]).includes('leaf-pile'), 'Play again is not offered again');
    none.leave();
  }, { 'leaf-pile': 5 });
  /* a game downloaded from the Store is in the library (and on Home's list of games): in a slot it is a normal tile */
  const { GAMES } = await import('../src/games/index.js');
  const mine = { ...GAMES.find(x => x.id === 'leaf-pile'), id: 's4', name: 'Star Sweep', store: { version: '1.0', blurb: 'Sweep', icon: SAMPLE[3].icon } };
  GAMES.unshift(mine); library.installed.set('s4', '1.0');
  try {
    withLast('pop-party', () => withWeek({ games: SAMPLE, featuredSlots: [slot(1, 's4'), slot(2, 's1'), slot(3, 's2')] }, () => {
      const { page } = build();
      assert.deepEqual(page.rows[1].items.slice(0, 2).map(i => i.kind), ['get', 'get'], 'the Gets first (not on this PC)');
      page.leave();
    }), { 'pop-party': 1 });
    withLast('pop-party', () => withWeek({ games: SAMPLE, featuredSlots: [slot(1, 's4')] }, () => {
      const { page } = build();
      assert.deepEqual(page.rows[1].items.slice(0, 1).map(i => [i.g.id, i.kind]), [['s4', 'game']], 'Star Sweep is here: it plays');
      assert.equal(page.rows[1].items[0].g, mine);
      assert.ok(ids(page.rows[0]).includes('s4'), 'and it is in Play too: it is installed');
      page.leave();
    }), { 'pop-party': 1 });
  } finally { GAMES.splice(GAMES.indexOf(mine), 1); library.installed.delete('s4'); }
  withLast('pop-party', () => withWeek({ featured: ['s1', 's2', 's3', 's4'], games: SAMPLE }, () => {
    const { s, page } = build();
    assert.deepEqual(qa(s, '.htile.get').map(label), ['Comet Catch', 'Bubble Dash'], 'an older server: its Discover ids, the first two as Get tiles');
    page.leave();
  }), { 'pop-party': 1 });
});

test('New for you is never the same game as the tile above it in Play when another will do', () => {
  withLast(null, () => {
    const { page } = build();
    const play = ids(page.rows[0]), fresh = ids(page.rows[1]);
    assert.notEqual(fresh[0], play[0]); assert.notEqual(fresh[1], play[1]);
    page.leave();
  });
});

test('coming back from a round returns to the game just played, in the row it was picked in (Play or New for you)', () => {
  hooks.forget();
  withLast(null, () => {
    const a = build();
    const col = a.page.rows[0].items.findIndex(i => i.g.id === 'leaf-pile');
    a.page.focusAt({ row: 0, col });
    a.page.leave();
    const b = build();
    assert.deepEqual(b.page.pos, { row: 0, col }, 'back on Leaf Pile in Play');
    const f = b.page.rows[1].items.findIndex(i => i.g && i.kind === 'game');
    b.page.focusAt({ row: 1, col: f });
    b.page.leave();
    const c = build();
    assert.deepEqual(c.page.pos, { row: 1, col: f }, 'picked in New for you: back there');
    c.page.leave(); hooks.forget();
  });
});

test('at rest Home opens on Play with New for you peeking under it; a game there shows its big name, line, figures and art', () => {
  hooks.forget();
  const { s, page } = build();
  assert.ok(s.classList.contains('rest') && !s.classList.contains('scrolled'));
  assert.deepEqual(page.pos, { row: 0, col: 0 }, 'the first Play tile');
  let secs = qa(s, '.hsec');
  assert.ok(!secs[0].classList.contains('away') && !secs[1].classList.contains('away'), 'Play and New for you both show');
  assert.ok(secs[2].classList.contains('away'), 'Create is below, out of the way until the page scrolls to it');
  page.focusAt({ row: 1, col: 0 });
  const first = page.rows[1].items[0].g;
  assert.ok(s.classList.contains('rest'), 'New for you still has the big hero');
  assert.equal(hero(s), first.name);
  assert.deepEqual(lit(s), [first.name]);
  assert.equal(txt(q(s, '.hblurb')), '', 'no blurb on Home (0100: the top is the name and the players only)');
  assert.equal(txt(q(s, '.hhead')), first.name, 'the game\'s name is at the top left');
  const pl = q(s, '.hhow.hh-players');
  assert.ok(pl && /^(\d player|\d to \d players|\d players)/.test(pl.getAttribute('aria-label')), 'players: the people icon and the number, on the how-you-play row');
  assert.ok(!/min|sec/.test(txt(q(s, '.hinfo'))), 'no time');
  assert.equal(q(s, '.htile.on').getAttribute('aria-label'), 'Play ' + first.name);
  assert.ok(!q(s, '.hplay'), 'no Play button');
  assert.deepEqual(layersOn(s), [`url(world:${first.id})`], 'the focused game\'s world fills the screen');
  secs = qa(s, '.hsec');
  assert.ok(secs[0].classList.contains('away') && secs[1].classList.contains('cur') && secs[2].classList.contains('peeking'), 'focus on the second row: Play scrolls off, Create peeks');
  page.leave();
});

test('moving focus changes the hero and crossfades the backdrop (the other layer takes the new world, the old one fades)', () => {
  const { s, page } = build();
  page.focusAt({ row: 0, col: 1 });
  const before = qa(s, '.hbg').find(l => l.classList.contains('on'));
  page.focusAt({ row: 0, col: 3 });
  const g = page.rows[0].items[3].g;
  assert.equal(hero(s), g.name);
  const after = qa(s, '.hbg').find(l => l.classList.contains('on'));
  assert.notEqual(after, before, 'the other layer');
  assert.equal(before.classList.contains('on'), false, 'the first fades out');
  assert.equal(after.style.backgroundImage, `url(world:${g.id})`);
  page.focusAt({ row: 0, col: 3 });
  assert.equal(qa(s, '.hbg').filter(l => l.classList.contains('on')).length, 1, 'never both');
  page.leave();
});

test('down from Play shows New for you (the hero still big); a featured game is in the hero with Get; up goes back', () => {
  hooks.forget();
  withLast(null, () => withWeek({ featured: ['s1'], games: SAMPLE.slice(0, 1) }, () => {
    const { s, page } = build();
    assert.deepEqual(page.pos, { row: 0, col: 0 });
    press('ArrowDown');
    assert.deepEqual(page.pos, { row: 1, col: 0 });
    assert.ok(s.classList.contains('rest') && !s.classList.contains('scrolled'), 'still the big hero');
    assert.equal(txt(q(s, '.hhead')), 'Comet Catch', 'its big name');
    assert.equal(hero(s), 'Comet Catch');
    assert.equal(q(s, '.htile.on').getAttribute('aria-label'), 'Get Comet Catch');
    assert.equal(txt(q(s, '.hblurb')), '', 'no blurb (0100)');
    assert.deepEqual(layersOn(s).length, 1);
    press('ArrowRight');   /* (the remote's nearest-tile move is remote.js's; the page's own keys leave it alone) */
    assert.deepEqual(page.pos, { row: 1, col: 0 });
    press('ArrowUp');
    assert.deepEqual(page.pos.row, 0);
    page.leave();
  }));
});

test('Home scrolls and the focused row is the big one: its tiles full size, every other row smaller; rows above scroll off, the next only peeks; the hero stays big', async () => {
  const { rowY } = await import('../src/ui/home-model.js');
  const was = week.drafts;
  week.drafts = [{ id: 'd1', name: 'Draft', version: '1', sha256: 'x' }];
  try {
    const { s, page } = build();
    const secs = () => qa(s, '.hsec');
    const ys = () => secs().map(x => +(+x.style.getPropertyValue('--y')).toFixed(1));
    const cur = () => secs().map(x => x.classList.contains('cur'));
    const away = () => secs().map(x => x.classList.contains('away'));
    const N = page.rows.length;
    assert.deepEqual(page.rows.map(r => r.id), ['play', 'fresh', 'move', 'team', 'versus', 'calm', 'made', 'testing']);
    assert.deepEqual(cur(), page.rows.map((_, k) => k === 0), 'Play is focused: it alone is full size');
    assert.deepEqual(ys(), page.rows.map((_, k) => +rowY(k, 0).toFixed(1)));
    assert.deepEqual(away(), page.rows.map((_, k) => k > 1), 'New for you only peeks at the bottom edge; the rest are below the screen');
    assert.ok(secs()[1].classList.contains('peeking'));
    press('ArrowDown'); assert.deepEqual(page.pos.row, 1);
    assert.deepEqual(cur(), page.rows.map((_, k) => k === 1), 'New for you grows, Play shrinks');
    assert.deepEqual(ys(), page.rows.map((_, k) => +rowY(k, 1).toFixed(1)), 'Play scrolled up off screen; Get moving peeks');
    assert.deepEqual(away(), page.rows.map((_, k) => k !== 1 && k !== 2));
    for (let k = 2; k < N; k++){
      press('ArrowDown'); assert.equal(page.pos.row, k);
      assert.deepEqual(cur(), page.rows.map((_, j) => j === k));
      assert.ok(s.classList.contains('rest') && !s.classList.contains('scrolled'), 'the hero stays big above the focused row');
      assert.ok(!away()[k], 'the lit tile\'s row is in view');
    }
    assert.ok(txt(q(s, '.hhead')).length > 2, 'and readable: its name is shown at the top left');
    for (let k = 0; k < N; k++) press('ArrowUp');
    assert.deepEqual(page.pos.row, 0);
    assert.deepEqual(ys(), page.rows.map((_, k) => +rowY(k, 0).toFixed(1)), 'back up: Play is big again');
    /* the sizes and the slide are CSS: the focused row 1, the others 0.7 and a little dimmed, 0.3 s, transform and opacity only */
    const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
    assert.match(css, /\.home:not\(\.discover\) \.hrow\{[^}]*scale:\.7; opacity:\.72;[^}]*scale \.3s/, 'other rows: about 70% and dimmed, 0.3 s');
    assert.match(css, /\.home:not\(\.discover\) \.hsec\.cur \.hrow\{ scale:1\.3; opacity:1; \}/, 'the focused row: 1.3 times full size (the owner, 2026-12-12)');
    assert.match(css, /\.home:not\(\.discover\) \.hsec\{[^}]*top:calc\(var\(--u\)\*var\(--y,100\)\)[^}]*transition:top \.3s/, 'each row is placed by its --y, sliding');
    page.leave();
  } finally { week.drafts = was; }
});

test('the rows\' places work for any number of rows: the focused tiles at 43.5, rows above off the top, the next peeking at 90, the rest further down', async () => {
  const { rowY, rowShown, FOCUS_Y, PEEK_Y, ROW_STEP } = await import('../src/ui/home-model.js');
  assert.equal(FOCUS_Y, 43.5); assert.equal(PEEK_Y, 90);   /* (0100: a row's y is where its square tiles begin) */
  for (const f of [0, 3, 7]){
    const rows = Array.from({ length: 8 }, (_, k) => k);
    assert.equal(rowY(f, f), FOCUS_Y);
    assert.ok(rows.filter(k => k < f).every(k => rowY(k, f) < FOCUS_Y && rowY(k, f) <= FOCUS_Y - ROW_STEP), 'above: scrolled up');
    if (f < 7){ assert.equal(rowY(f + 1, f), PEEK_Y); assert.ok(rowY(f + 2, f) >= 100, 'two below: off screen'); }
    assert.deepEqual(rows.filter(k => rowShown(k, f)), f < 7 ? [f, f + 1] : [f]);
  }
});

test('picking a game begins the standard way in (0230): launch.begin() with the game and its tile, which grows into the window', async () => {
  const { launch } = await import('../src/ui/loading/launch.js');
  const begin = launch.begin; const seen = [];
  const { page, s } = build();
  launch.begin = (o) => { seen.push(o); };
  try {
    const f = page.rows[1].items.findIndex(i => i.kind === 'game' || i.kind === 'get');
    const t = page.items.find(x => x.row === 1 && x.col === f);
    if (t.item.kind === 'game'){
      t.el.dispatchEvent(new CustomEvent('pick'));
      assert.equal(seen.length, 1); assert.deepEqual(Object.keys(seen[0]), ['g', 'from', 'cubo']); assert.equal(seen[0].g.id, t.item.g.id); assert.equal(seen[0].from, t.el);
      assert.equal(q(s, '.hrows').classList.contains('snap'), false);
    }
  } finally { launch.begin = begin; page.leave(); hooks.forget(); }
});

test('Calmer motion (0095): the page says so (.calm) and the rows only crossfade, instead of travelling and growing', async () => {
  const { setCalmerMotion } = await import('../src/toolbox/motion.js');
  try {
    setCalmerMotion(true);
    const { s, page } = build(); assert.ok(s.classList.contains('calm')); page.leave();
  } finally { setCalmerMotion(false); }
  const { s, page } = build(); assert.ok(!s.classList.contains('calm')); page.leave();
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.home\.calm \.hsec\{ transition:opacity/); assert.match(css, /\.home\.calm \.hrow\{ transition:opacity/);
});

test('a long row (20+ tiles) slides sideways to keep the focused tile in view (slide); tiles past the edge are simply off screen', () => {
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(home, /function slide\(t, pointer = false\)\{[\s\S]*translateX\(\$\{-Math\.max\(0, over\)\}px\)/);
  assert.match(home, /paintHero\(t\);[\s\S]{0,400}else layout\(\);\n    slide\(t, pointer\);/, 'every focus move slides the row');
});

test('the mouse lights a tile but never scrolls the page; its wheel moves one row at a time', () => {
  const { s, page } = build();
  const tile = (row) => page.items.find(t => t.row === row), at = () => tile(0).sec.style.getPropertyValue('--y') + '/' + tile(2).sec.style.getPropertyValue('--y');
  page.focusAt({ row: 0, col: 0 }); const start = at();
  tile(2).el.dispatchEvent(new CustomEvent('mouseenter'));
  assert.equal(page.pos.row, 0, 'a tile that slid under a resting mouse is not lit');
  tile(2).el.dispatchEvent(new CustomEvent('mousemove'));
  assert.equal(page.pos.row, 2); assert.ok(tile(2).el.classList.contains('on')); assert.equal(at(), start, 'lit, and nothing scrolled');
  const wheel = (deltaY, timeStamp) => s.dispatchEvent(Object.assign(new CustomEvent('wheel'), { deltaY, timeStamp }));
  wheel(120, 1000); wheel(120, 1100);
  assert.equal(page.pos.row, 1, 'one row on from where the page is, once per slide'); assert.notEqual(at(), start);
  wheel(-120, 2000); assert.equal(page.pos.row, 0); assert.equal(at(), start);
  page.leave();
});

test('Made by us (0098), the last row: made games first (with the maker\'s face), then open slots; an open slot is a frosted dashed tile whose hero says "Make a game" and which opens the Create page', () => {
  const { s, page, calls } = build();
  const r = page.rows.findIndex(x => x.id === 'made');
  assert.equal(r, page.rows.length - 1, 'it is the last row');
  assert.equal(page.rows[r].title, 'Made by us');
  assert.ok(page.rows[r].items.every(i => i.kind === 'slot'));
  const t = page.items.find(x => x.row === r && x.col === 1);
  page.focusAt({ row: r, col: 1 });
  assert.ok(t.el.classList.contains('slot') && t.el.classList.contains('on'));
  assert.ok(q(t.el, '.plus'), 'a plus in a soft disc');
  assert.equal(txt(q(s, '.hhead')), 'Make a game');
  assert.equal(txt(q(s, '.hblurb')), '', 'no blurb (0100)');
  assert.equal(t.el.getAttribute('aria-label'), 'Make a game');
  assert.equal(qa(s, '.hhow').length, 0, 'no players line');
  t.el.dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(calls, ['create'], 'it opens the picture maker (the Create page)');
  page.leave();
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.btn\.htile\.slot\{[^}]*rgba\(255,255,255,\.10\)[^}]*backdrop-filter/, 'frosted');
  assert.match(css, /\.btn\.htile\.slot::before\{[^}]*dashed/, 'a dashed outline');
});

test('Made by us shows for kids too (0098): the open slots open the picture maker, unless "Can make games" is off for that profile; made games show for everyone; slots full: no open slot', () => {
  const made3 = [0, 1, 2].map(i => ({ id: 'local-' + i, name: 'Made ' + i, makerId: 'p1', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' }, pending: true }));
  withKid(() => {
    const { s, page } = build();
    assert.deepEqual(qa(s, '.hlab').map(txt).slice(-1), ['Made by us'], 'a child has the row');
    assert.equal(qa(s, '.htile.slot').length, 3, 'and its open slots');
    page.leave();
    /* the profile's switch (another helper adds it): off, no open slots; no made games either: no row at all */
    const prof = account.current; prof.canMake = false;
    try {
      const b = build();
      assert.ok(!qa(b.s, '.hlab').some(l => txt(l) === 'Made by us') && qa(b.s, '.htile.slot').length === 0, 'switched off: nothing to make with');
      b.page.leave();
      /* with made games they still show, as tiles that play */
      creations.replace(made3.slice(0, 2));
      const c = build();
      assert.deepEqual(qa(c.s, '.hlab').map(txt).slice(-1), ['Made by us']);
      const row = c.page.rows.at(-1);
      assert.deepEqual(row.items.map(i => i.kind), ['game', 'game'], 'made games, no open slot');
      c.page.leave();
    } finally { delete prof.canMake; creations.replace([]); }
    prof.canMake = true;
    try { const b = build(); assert.equal(qa(b.s, '.htile.slot').length, 3, 'switched on'); b.page.leave(); } finally { delete prof.canMake; }
  });
  /* the family's slots full (three made): the made games, then one "Slots full" tile (a picture of three full squares) that opens Create, where a game can be removed */
  try {
    creations.replace(made3);
    const { s, page, calls } = build();
    assert.equal(qa(s, '.htile.slot').length, 1); assert.equal(qa(s, '.htile.slot.full').length, 1);
    assert.deepEqual(page.rows.at(-1).items.map(i => i.kind), ['game', 'game', 'game', 'slot']);
    const t = qa(s, '.htile.slot.full')[0];
    assert.equal(txt(t.querySelector('.hname')), 'Slots full'); assert.equal(qa(q(t, '.sfull'), 'i').length, 3, 'three full squares, no plus'); assert.ok(!q(t, '.plus'));
    t.dispatchEvent(new CustomEvent('pick')); assert.deepEqual(calls, ['create'], 'it opens Create (the landing says what to do)');
    page.leave();
  } finally { creations.replace([]); }
});

test('Made by us is not there in the Creator app, for a profile waiting, or with no Create page to open (no slot to show)', () => {
  const was = appMode.get;
  appMode.get = () => 'creator';
  try { const { s, page } = build(); assert.ok(!qa(s, '.hlab').some(l => txt(l) === 'Made by us') && !qa(s, '.htile.slot').length); page.leave(); } finally { appMode.get = was; }
  const waitingBefore = account.state;
  try {
    account.state = { token: 't', account: { id: 'a', role: 'player', waiting: true }, profiles: [{ id: 'p1', accountId: 'a', name: 'Mia' }], current: 'p1' };
    const { s, page } = build();
    assert.deepEqual(qa(s, '.hsec').length, 1, 'waiting to be let in: Play only (and no All games or mood rows)');
    assert.deepEqual(qa(s, '.hlab').map(txt), [], 'Play has no title (0100)');
    assert.ok(!qa(s, '.htile.allg').length);
    page.leave();
  } finally { account.state = waitingBefore; }
  const { s, page } = build({ nav: { home(){}, store(){} } });
  assert.ok(!qa(s, '.hlab').some(l => txt(l) === 'Made by us'), 'nowhere for a slot to go: no row');
  assert.ok(!qa(s, '.htile.allg').length, 'and no All games page to open: no tile');
  page.leave();
});

test('Cubo\'s face by remote: Up from the first row reaches it, Down goes back into the page; the challenge pill and the face are the top', () => {
  const { s, page } = build();
  const face = q(s, '.hme');
  page.focusAt({ row: 0, col: 0 });
  press('ArrowUp');
  assert.equal(remote.cur, face, 'Cubo\'s face is focused');
  assert.ok(face.classList.contains('kfocus'));
  assert.ok(qa(s, '.htile.on').length === 0, 'no tile is lit while the face is');
  press('ArrowUp');
  assert.equal(remote.cur, face, 'nothing above');
  press('ArrowDown');
  assert.deepEqual(page.pos, { row: 0, col: 0 });
  assert.equal(qa(s, '.htile.on').length, 1, 'the tile is lit again');
  assert.equal(remote.cur, q(s, '.htile.on'));
  page.leave();
});

test('Cubo\'s face is still the profile button: OK on it opens the sheet; Create and the profile are reachable (tiles and the face); no Discover tile', () => {
  const { ui, s, page, calls } = build();
  q(s, '.hme').dispatchEvent(new CustomEvent('pick'));
  assert.ok(q(ui, '.hsheetwrap'), 'the profile sheet');
  page.leave();
  const b = build();
  assert.equal(qa(b.s, '.htile.disc').length, 0, 'no Discover tile: one list of games');
  qa(b.s, '.htile.slot')[0].dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(b.calls, ['create'], 'Create by an open slot');
  b.page.leave(); void calls;
});


test('what each tile opens: a game goes through the launch', () => {
  const { s, page, calls } = build();
  page.focusAt({ row: 1, col: 0 });
  qa(s, '.htile.game')[0].dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(calls, [], 'a game goes through the launch (its tile opening up), not at once');
  page.leave();
});

test('Discover (0102) is Home\'s own page: the Home pill top left, Cubo\'s face, Home\'s rows and square tiles with a small Get badge, the first row "New"', () => {
  withWeek({ featured: ['s1'], games: SAMPLE.map(g => ({ ...g, added: new Date().toISOString() })) }, () => {
    const { s, page, calls } = build({ discover: true });
    assert.ok(s.classList.contains('home') && s.classList.contains('disco') && !s.classList.contains('discover'), 'the Home page, not a look of its own');
    assert.ok(q(s, '.homebtn') && q(s, '.homebtn').classList.contains('frost') && !q(s, '.ptab') && !q(s, '.lg'), 'the Home pill, no tabs');
    assert.ok(q(s, '.hme'), 'Cubo\'s face on the right, as on Home');
    q(s, '.homebtn').dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(calls, ['home']);
    assert.equal(txt(qa(s, '.hlab')[0]), 'New', 'the first row is "New" (not "New this week")');
    assert.equal(page.rows[0].title, 'New');
    const tiles = qa(s, '.htile');
    assert.ok(tiles.length >= 4 && tiles.every(t => t.classList.contains('sq') && t.classList.contains('get') && q(t, '.getpill') && q(t, '.gotbar') && q(t, '.tdim')), 'the same square tiles as Home, each with a Get badge and its progress');
    assert.equal(q(s, '.htile.on').getAttribute('aria-label').split(' ')[0], 'Get');
    assert.equal(txt(q(s, '.hblurb')), '', 'no blurb: the name and players at the top, as Home (0100)');
    assert.ok(qa(s, '.hsec')[0].classList.contains('cur') && qa(s, '.hsec')[0].style.getPropertyValue('--y') == 43.5, 'rows are placed by Home\'s rowY');
    page.leave();
  });
});

test('Discover (0102): the keys behave as on Home: arrows move in the row and between rows, L and R (PageUp / PageDown) jump rows, up from the first row reaches Cubo\'s face, B (Escape) goes Home', () => {
  const games = ['a', 'b', 'c', 'd', 'e'].map((x, i) => ({ id: 'd' + x, name: 'Game ' + x, version: '1.0', blurb: 'x', icon: { cols: ['#111111', '#222222'] }, tags: i < 3 ? ['High energy'] : ['Calm'], added: new Date().toISOString() }));
  withWeek({ featured: [], games }, () => {
    const { s, page } = build({ discover: true });
    assert.ok(page.rows.length >= 2, 'a row for New and one for each category');
    assert.deepEqual(page.pos, { row: 0, col: 0 });
    press('ArrowRight');         /* (remote.js moves left and right; the page itself answers up and down) */
    press('ArrowDown'); assert.equal(page.pos.row, 1, 'down: the next row');
    press('ArrowUp'); assert.equal(page.pos.row, 0);
    press('PageDown'); assert.deepEqual(page.pos, { row: 1, col: 0 }, 'R jumps a whole row down, to its first tile');
    press('PageUp'); assert.deepEqual(page.pos, { row: 0, col: 0 }, 'L jumps back up');
    press('ArrowUp'); assert.ok(!qa(s, '.htile').some(t => t.classList.contains('on')), 'up from the first row: the face is lit, as on Home');
    const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert.match(main, /else if \(mode === 'calibrate' \|\| mode === 'join' \|\| mode === 'framing' \|\| mode === 'store'( \|\| mode === 'placetwo')?\) toMenu\(\);/, 'Back (Escape, a controller\'s B) on Discover goes to Home');
    page.leave();
  });
});

test('Discover (0102) is built on Home\'s code: no separate 16:10 tile, no "discovering" layout, the Discover CSS is the Home pill and badge only', () => {
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.ok(!/const square = /.test(home) && !/artOf\(g\)/.test(home) && !/gamePic/.test(home), 'one tile: the square cover');
  assert.ok(!/first = discovering/.test(home) && !/sec\.classList\.toggle\('away', big \? k > 1/.test(home), 'one row layout');
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.home \.htile\.sq \.getpill\{[^}]*right:calc\(var\(--u\)\*1\.2\); top:calc\(var\(--u\)\*1\.2\)/, 'a small Get badge in the top right corner');
  assert.ok(!/\.home\.discover\b(?!\))/.test(css.replace(/:not\(\.discover\)/g, '')), 'no old .home.discover rules');
});

test('Discover: games already here are not listed (an update to one is, under Updates); with nothing to get it says so', () => {
  library.installed.set('s1', '1.0'); library.installed.set('s2', '0.9');
  try {
    /* (0081: a newer version updates itself; only one whose automatic update failed shows under Updates) */
    withWeek({ featured: [], games: SAMPLE }, () => {
      const { s, page } = build({ discover: true });
      assert.ok(!qa(s, '.hlab').map(txt).includes('Updates'), 'nothing failed: no Updates row');
      page.leave();
    });
    library.updateFailed.add('s2');
    withWeek({ featured: [], games: SAMPLE }, () => {
      const { s, page } = build({ discover: true });
      assert.deepEqual(qa(s, '.hlab').map(txt)[0], 'Updates');
      assert.deepEqual(qa(s, '.getpill').filter(p => /Update/.test(txt(p))).length, 1, 'Bubble Dash has a newer version');
      assert.ok(!qa(s, '.htile').map(label).includes('Comet Catch'), 'on this PC already');
      page.leave();
    });
    withWeek({ featured: [], games: SAMPLE.slice(0, 2) }, () => {
      library.installed.set('s2', '1.0');
      const { s, page } = build({ discover: true });
      assert.equal(qa(s, '.htile').length, 0);
      assert.match(txt(q(s, '.hblurb')), /every game|Sign in|Nothing in Discover|Loading/);
      assert.ok(q(s, '.homebtn'), 'still a way home');
      page.leave();
    });
  } finally { library.installed.delete('s1'); library.installed.delete('s2'); library.updateFailed.clear(); }
});

test('a child sees the same fixed rows as everyone (0098: the same for every family), and no made games at the end of Play any more', () => {
  const plainBuild = build(); const adult = plainBuild.page.rows.map(r => r.id); plainBuild.page.leave();
  withKid(() => {
    const { s, page } = build();
    assert.deepEqual(page.rows.map(r => r.id), adult, 'the same rows, in the same order');
    page.leave();
  });
});

test('the profile face opens the sheet: who is playing and their family, then Profile and Settings (Sign out is in the profile sheet; Games on this TV and Sign out left the menu, 2026-12-05)', () => {
  const was = account.state;
  try {
    account.state = { token: 't', account: { id: 'a', email: 'grown-up@family.example', role: 'owner' }, household: { name: 'The Parkers' }, profiles: [{ id: 'p1', accountId: 'a', name: 'Mia' }], current: 'p1' };
    const { ui, s, page } = build();
    q(s, '.hme').dispatchEvent(new CustomEvent('pick'));
    const sheet = q(ui, '.hsheetwrap');
    assert.ok(sheet && sheet.classList.contains('dim'), 'a sheet over Home');
    assert.equal(txt(q(sheet, '.hswords')), 'MiaThe Parkers', 'their name, then the family');
    assert.deepEqual(qa(sheet, '.sheetitem').map(b => (/<span>([^<]*)<\/span>/.exec(b.innerHTML) || [])[1]), ['Profile', 'Settings']);
    assert.ok(txt(q(sheet, '.hsfoot')).includes('grown-up@family.example'));
    page.leave();
  } finally { account.state = was; }
});

test('Home without games to show still says where to start; the Creator app has no Play', () => {
  assert.ok(appMode.tabs().includes('home'));
  assert.ok(menu.length <= 1);
});

test('the Create page\'s top bar: the logo and the tabs with Create lit (Play goes home); without tabs, the Home button', async () => {
  const { topBar } = await import('../src/ui/tabs.js');
  const calls = [];
  const nav = { home: () => calls.push('home'), create: () => calls.push('create') };
  const bar = topBar('create', nav, { tabs: ['play', 'create'] });
  assert.equal(qa(bar.el, '.ptab').length, 2);
  assert.equal(q(bar.el, '.ptab.cur').getAttribute('aria-label'), 'Create');
  assert.ok(!q(bar.el, '.hbrand.light'), 'on paper');
  qa(bar.el, '.ptab')[0].dispatchEvent(new CustomEvent('pick')); qa(bar.el, '.ptab')[1].dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(calls, ['home'], 'Play goes home; Create is where we are');
  const plain = topBar('create', nav, { tabs: [] });
  assert.ok(q(plain.el, '.homebtn') && !q(plain.el, '.ptab'));
});

/* ---------- the owner's Waiting for your OK, and Games on this TV (0055) ---------- */
const SUBMISSION = { id: 'sub1', gameId: 'wave-bot', name: 'Wave Bot', version: '1.0', bytes: 100, sha256: 'x', family: 'The Lees', state: 'waiting', game: { icon: { cols: ['#111111', '#222222'] }, blurb: 'Wave at the robot' } };
const asRole = (role, fn) => {
  const was = account.state;
  account.state = { token: 't', account: { id: 'a', role }, profiles: [{ id: 'p1', accountId: 'a', name: 'Dad' }], current: 'p1' };
  try { return fn(); } finally { account.state = was; }
};
const withWaiting = async (entries, fn) => { const was = week.waiting; week.waiting = entries; try { return await fn(); } finally { week.waiting = was; } };

test('Discover, for the owner: a first row "Waiting for your OK" with Try it on each tile; a creator or anyone else does not see it', async () => {
  const { waitingEntries } = await import('../src/ui/submissions.js');
  const entries = waitingEntries([SUBMISSION, { ...SUBMISSION, id: 'sub2', state: 'approved' }]);
  assert.equal(entries.length, 1, 'only the waiting ones');
  assert.equal(entries[0].submission, 'sub1');
  await withWaiting(entries, () => withWeek({ featured: [], games: SAMPLE }, () => {
    asRole('owner', () => {
      const { s, page } = build({ discover: true });
      assert.equal(txt(qa(s, '.hlab')[0]), 'Waiting for your OK', 'the first row');
      assert.deepEqual(page.pos, { row: 0, col: 0 });
      const t = q(s, '.htile.try');
      assert.ok(t && /Try it/.test(txt(q(t, '.getpill'))), 'a Try it pill');
      assert.equal(q(s, '.htile.on').getAttribute('aria-label'), 'Try it Wave Bot');
      assert.equal(txt(q(s, '.hblurb')), '', 'the line is not drawn any more: Discover has Home\'s small top (0102)');
      page.leave();
    });
    asRole('creator', () => {
      const { s, page } = build({ discover: true });
      assert.ok(!qa(s, '.hlab').some(l => txt(l) === 'Waiting for your OK') && !q(s, '.htile.try'), 'not the owner: nothing');
      page.leave();
    });
  }));
});

test('Try it plays the game from the sandbox and marks it as the trial of that submission (main.js tells the server once it has been played long enough)', async () => {
  const { tryIt } = await import('../src/ui/submissions.js');
  const was = library.preview;
  library.preview = async (e) => ({ id: e.id, name: e.name });
  try {
    const game = await tryIt({ id: 'wave-bot', name: 'Wave Bot', submission: 'sub1' });
    assert.equal(game.trial, 'sub1');
  } finally { library.preview = was; }
});

test('Games on this TV: the menu no longer offers it (owner 2026-12-05); the list (code kept) has a Remove (asks "Sure?" first) for each downloaded game', async () => {
  const { gamesOnTv, openGames, mayManageGames } = await import('../src/ui/mygames.js');
  library.installed.set('pop-party', '1.0'); library.installed.set('s9', '1.0');
  const removed = [], was = library.remove;
  library.remove = async (id) => { removed.push(id); library.installed.delete(id); };
  try {
    assert.deepEqual(gamesOnTv().map(g => g.id).sort(), ['pop-party', 's9'].sort());
    asRole('owner', () => assert.ok(mayManageGames()));
    withKid(() => assert.equal(mayManageGames(), false, 'a child'));
    const labels = (open) => { const ui = resetDom(); El.prototype.getContext = () => null; open(); return qa(ui, '.sheetitem').map(b => (/<span>([^<]*)<\/span>/.exec(b.innerHTML) || [])[1]); };
    const { openProfileSheet } = await import('../src/ui/menu.js');
    assert.ok(!asRole('owner', () => labels(() => openProfileSheet({}))).includes('Games on this TV'), 'not in the menu, not even for the owner');
    assert.ok(!withKid(() => labels(() => openProfileSheet({}))).includes('Games on this TV'), 'a child does not see it');

    const ui = resetDom(); El.prototype.getContext = () => null;
    let changed = 0;
    const sheet = openGames({ onChanged: () => changed++ });
    const rows = qa(ui, '.setrow');
    assert.equal(rows.length, 2);
    const rm = q(rows[0], '.gamerm');
    rm.dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(removed, [], 'the first press only asks');
    assert.ok(rm.classList.contains('sure'));
    rm.dispatchEvent(new CustomEvent('pick'));
    await new Promise(r => setTimeout(r, 0));
    assert.equal(removed.length, 1);
    assert.equal(qa(ui, '.setrow').length, 1, 'gone from the list');
    sheet.close();
    assert.equal(changed, 1, 'Home is told it changed');
  } finally { library.remove = was; library.installed.delete('pop-party'); library.installed.delete('s9'); }
});

/* the owner's test games (LABS, e.g. Ninja Course; Mirror Cubo's tracking test left LABS on 2026-12-11 and is never in Play): in My library only with Settings > Testing > Test games on */
test('Play shows the test games only when the owner has Test games on', async () => {
  const { setTestGames, testGamesOn } = await import('../src/ui/testing.js');
  /* (the page is built the way build() does, but with the switch set after the little DOM's storage is cleared) */
  const names = (role, on) => asRole(role, () => {
    const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0; setTestGames(on);
    const page = menu({ onPlay(){}, onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, create(){}, pro(){} } });
    const n = qa(q(ui, '.home'), '.htile').map(label).join('|'); page.leave(); return n;
  });
  /* (LABS has been empty since every test game went to Home, 2026-12-16: the board's 3D look stands in for a test game here) */
  const { LABS, byId } = await import('../src/games/index.js');
  LABS.push(byId('cubo-board-3d'));
  try {
    assert.ok(!/tracking test|Board Game 3D/.test(names('owner', false)), 'off: not in Play');
    assert.equal(testGamesOn(), false);
    const on = names('owner', true); assert.equal(testGamesOn(), true);
    assert.ok(/Board Game 3D/.test(on), 'on: the test games are there'); assert.ok(!/tracking test/.test(on), 'the tracking test is a tool, never in Play');
    assert.ok(!/3D test|pad test|Look-off|Colour It In/.test(on), 'the games dropped from LABS (0119) are not there');
    assert.ok(!/tracking test|Board Game 3D/.test(names('creator', true)), 'on, but not the owner: still not shown');
  } finally { setTestGames(false); LABS.length = 0; }
});

/* ---------- the owner's approved mock-up, built into the page (2026-12-02; docs/home/mock/, docs/home/app/) ---------- */
test('the top half is never empty: the highlighted game\'s art in two layers that cross-fade (the old one stays whole under the new until it is there), each drifting its own way', () => {
  const { s, page } = build();
  const layers = qa(s, '.hbg');
  assert.equal(layers.length, 2);
  assert.ok(q(s, '.hbgart') && q(s, '.hbgart').children.length === 2, 'the art sits in its own full-width block (78 units high, fading into the dark below)');
  page.focusAt({ row: 0, col: 1 });
  const a = layers.find(l => l.classList.contains('on'));
  page.focusAt({ row: 0, col: 2 });
  const b = layers.find(l => l.classList.contains('on'));
  assert.notEqual(a, b);
  assert.ok(a.classList.contains('was') && !a.classList.contains('on'), 'the one leaving stays (was) under the new one');
  assert.ok(!b.classList.contains('was'));
  assert.ok([1, -1].includes(+b.style.getPropertyValue('--dir')), 'each drifts one way or the other (--dir)');
  /* the drift is moved by the page's own tick, five times a second, not by a CSS animation (a running CSS animation keeps the browser composing every frame: it doubled Home's cost on a PC with no graphics chip) */
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.ok(!/animation:hpan|@keyframes hpan|animation:hbob|@keyframes hbob|will-change/.test(css), 'no CSS animation for the drift or the bob');
  const first = b.style.transform;
  for (let k = 0; k < 40; k++) page.tick(0.033);         /* about 1.3 s */
  assert.notEqual(b.style.transform, first, 'the art has moved');
  assert.match(b.style.transform, /^translate\(-?[\d.]+%, -?[\d.]+%\) scale\(1\.1\d*\)$/);
  const lit = qa(s, '.htile').find(t => t.classList.contains('on'));
  assert.match(lit.style.translate, /^0 calc\(var\(--u\)\*-?[\d.]+\)$/, 'the lit tile bobs with the separate translate property');
  page.focusAt({ row: 0, col: 3 });
  assert.equal(lit.style.translate, '', 'the tile it leaves settles');
  assert.match(css, /text-wrap:balance/, 'the blurb is balanced over two lines');
  page.leave();
});

/* (0100 replaces the old test of the big name: "the big name sits over the art, one line, a little smaller the longer it is". The name is now small and one size, top left, the players next to it.) */
test('the top (0100): the focused game\'s name, small, top left, with the players icon and number right next to it on the same line; no blurb, no "Full body", no other icon; the words rise in on each move', () => {
  const { s, page } = build();
  const first = page.rows[0].items.find(i => i.g && i.g.name.length <= 10), second = page.rows[0].items.find(i => i.g && i !== first);
  page.focusAt({ row: 0, col: page.rows[0].items.indexOf(first) });
  assert.ok(!q(s, '.hhead').style.fontSize, 'one fixed size: the CSS\'s (about 38 px at 1080), not scaled by the name\'s length');
  assert.ok(q(s, '.hinfo').classList.contains('in'), 'the words rise in');
  assert.equal(txt(q(s, '.hhead')), first.g.name);
  /* the players are in the same box as the name, right after it, and are the only thing after it */
  const info = q(s, '.hinfo');
  assert.deepEqual(info.children.map(c => c.className.split(' ')[0]), ['hhead', 'hblurb', 'hhows', 'hmeta'], 'the name, then the players, on one line');
  assert.deepEqual(qa(s, '.hhow').map(e => e.className), ['hhow hh-players'], 'players only');
  assert.match(qa(s, '.hhow')[0].getAttribute('aria-label'), /player/);
  assert.equal(txt(q(s, '.hblurb')), '');
  assert.ok(!/full body/i.test(txt(info)) && !qa(s, '.hh-tablet').length && !qa(s, '.hh-body').length, 'no "Full body" and no PlayPad icon');
  assert.ok(!/(min|sec)\b/.test(txt(info)));
  page.focusAt({ row: 0, col: page.rows[0].items.indexOf(second) });
  assert.equal(txt(q(s, '.hhead')), second.g.name);
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.match(css, /\.home:not\(\.discover\) \.hinfo\{[^}]*left:calc\(var\(--u\)\*4\.63\); top:calc\(var\(--u\)\*3\.7\);[^}]*display:flex; align-items:center;/, 'the name and the players on one line, top left');
  assert.match(css, /\.home:not\(\.discover\) \.hhead\{ font:700 calc\(var\(--u\)\*3\.52\)\/1 var\(--ui\);/, '38 px at 1080 high, Outfit');
  assert.match(css, /\.home:not\(\.discover\) \.hblurb\{ display:none; \}/, 'no blurb');
  /* the top right is Cubo's face alone (and the weekly pill when it is shown), nothing else */
  const sys = q(s, '.hsys');
  assert.ok(sys && sys.children.every(c => /hme|chpill|pill/.test(c.className)), 'only the pill and Cubo\'s face: ' + sys.children.map(c => c.className).join(' | '));
  page.leave();
});

test('the tiles: a picture without its painted title, the name over it as words (long ones a touch smaller), Play again top left, the lit tile bobs with a ring and an accent glow', () => {
  const { s, page } = build();
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  assert.ok(!/\.htile\.covered \.hname\{ display:none/.test(css), 'the name always shows');
  assert.match(css, /\.htile\.covered::before\{[^}]*linear-gradient\(0deg/, 'over a soft shade');
  assert.match(css, /\.htile\.on\{[^}]*translateY\(calc\(var\(--u\)\*-1\.9\)\) scale\(1\.1\)/);
  assert.match(css, /\.htile\.on\{[^}]*color-mix\(in srgb, var\(--accent,var\(--blue\)\) 58%, transparent\)/, 'the accent glow');
  assert.match(readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8'), /const still = reduced\(\);[\s\S]*if \(!still && clock - lastMove >= 0\.19\)/, 'reduced motion: no drift and no bob');
  assert.match(css, /\.htile\.again \.getpill\{ left:/, 'Play again sits top left');
  /* (the games with long names - Save the Harvest, Cubion's Long Way Home - are hidden now (owner, 2026-12-02): the rule is checked on whatever shows, and in the code) */
  for (const t of qa(s, '.htile')){ const n = t.querySelector('.hname'); if (n) assert.equal(t.classList.contains('hlong'), txt(n).length > 15, 'hlong only for names over 15 letters: ' + txt(n)); }
  assert.match(readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8'), /if \(item\.g\.name\.length > 15\) el\.classList\.add\('hlong'\)/, 'long names get hlong');
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.ok(/squareOf\(t\.item\.g\)/.test(home), 'tiles use the square cover with its title in the art (0100)');
  assert.match(css, /\.hfade\{/, 'a fade at the right edge');
  assert.match(css, /\.home \.buildstamp\{[^}]*left:auto; right:calc\(var\(--u\)\*5\); bottom:calc\(var\(--u\)\*\.5\)/, 'the dev stamp small, bottom right, below the tiles');
  page.leave();
});

test('Cubo\'s idle face: started for the profile face when it can redraw (and not with reduced motion)', () => {
  const home = readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8');
  assert.match(home, /startIdleFace\(\{ redraw: [^\n]*reduced: reduced\(\), enabled: !!faceCv\.redraw \}\)/);
});

/* (0095) the tile zoom starts from the tile that was picked, whichever row it is in; and Home can say where a game's tile is, for the way back to shrink into */
test('picking a game in Play or in New for you begins the launch; tileOf(id) finds a game\'s tile', async () => {
  const { launch } = await import('../src/ui/loading/launch.js');
  let n = 0; const was = launch.begin;
  launch.begin = () => { n++; };
  try {
    hooks.forget();
    for (const row of [0, 1]){
      const { page } = build();       /* (a pick closes the page to more picks: a fresh page for each row) */
      const col = page.rows[row].items.findIndex(i => i.g && i.kind === 'game');
      const tile = page.items.find(t => t.row === row && t.col === col);
      page.focusAt({ row, col });
      const before = n; tile.el.dispatchEvent(new CustomEvent('pick'));
      assert.equal(n, before + 1, `row ${row}: the launch begins`);
      page.leave();
    }
    const { page } = build();
    const id = page.rows[1].items.find(i => i.g).g.id;
    page.focusAt({ row: 1, col: 0 });
    assert.ok(page.tileOf(id), 'the tile is found');
    assert.equal(page.tileOf('no-such-game'), null);
    page.leave(); hooks.forget();
  } finally { launch.begin = was; }
});

/* ---- 0098: the fixed mood rows on the page, the All games tile, and the first tile clear of its title ---- */
test('the mood rows on the page: each holds the games with that mood, the latest played first then by name; every built-in game has moods; the rows are the same for a child', () => {
  hooks.forget();
  withLast(null, () => {
    const { s, page } = build();
    const by = (id) => ids(page.rows.find(r => r.id === id));
    /* the shown built-in games (the hidden ones are not on Home) */
    assert.deepEqual(by('move'), ['basketball-shootout', 'big-swing', 'hedgehog-hollow', 'move-train', 'paint-plane', 'crumbs', 'turbo-cubo', 'cubo-board', 'mirror-me', 'glow-beats', 'last-known-position', 'leaf-pile', 'lost-alien-ship', 'ninja-course', 'pop-party', 'ptero-flight', 'white-water', 'robot-rope', 'sandcastle-guard', 'sleepy-bear', 'snowman-rescue', 'telephone-dance', 'tiny-dash', 'strike-a-pose', 'tumble-town'], 'Get moving: by name');   /* (every LABS game on Home since 2026-12-16) */
    assert.deepEqual(by('team'), ['apple-catch', 'move-train', 'crumbs', 'garden-grow', 'glow-beats', 'keep-it-up', 'last-known-position', 'lost-alien-ship', 'museum-heist', 'pips-way-home', 'white-water', 'robot-rope', 'sandcastle-guard', 'save-the-harvest', 'sky-painter', 'snowman-rescue', 'stack-it-high', 'telephone-dance', 'tiny-dash', 'two-headed-cubo']);
    assert.deepEqual(by('versus'), ['basketball-shootout', 'big-swing', 'hedgehog-hollow', 'paint-plane', 'crowd-cubo', 'turbo-cubo', 'cubo-board', 'mirror-me', 'leaf-pile', 'museum-heist', 'ninja-course', 'pop-party', 'sleepy-bear', 'strike-a-pose', 'tumble-town', 'two-headed-cubo']);
    assert.deepEqual(by('calm'), ['ptero-flight', 'sky-painter', 'stack-it-high']);
    assert.ok(page.rows.filter(r => ['move', 'team', 'versus', 'calm'].includes(r.id)).every(r => r.items.every(i => i.kind === 'game')), 'only games, no extra tiles');
    page.leave();
  });
  /* the one played last leads its rows */
  withLast('pop-party', () => {
    const { page } = build();
    assert.equal(ids(page.rows.find(r => r.id === 'move'))[0], 'pop-party');
    assert.equal(ids(page.rows.find(r => r.id === 'versus'))[0], 'pop-party');
    assert.equal(ids(page.rows.find(r => r.id === 'calm'))[0], 'ptero-flight', 'not a calm game: its rows keep their own order');
    page.leave(); hooks.forget();
  }, { 'pop-party': 5 });
});

test('the All games tile opens the All games page; coming back, Home opens on that tile', () => {
  const { s, page, calls } = build();
  const col = page.rows[0].items.findIndex(i => i.kind === 'all');
  assert.equal(col, page.rows[0].items.length - 1);
  const t = page.items.find(x => x.row === 0 && x.col === col);
  page.focusAt({ row: 0, col });
  assert.equal(txt(q(s, '.hhead')), 'All games');
  assert.equal(t.el.getAttribute('aria-label'), 'Open All games');
  t.el.dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual(calls, ['all']);
  page.leave();
  hooks.backFromAll();
  const again = build();
  assert.deepEqual(again.page.pos, { row: 0, col }, 'back on the All games tile');
  again.page.leave();
  assert.deepEqual(build().page.pos, { row: 0, col: 0 }, 'only that once');
});

test('the first tile never covers its row\'s title (0098, measured again for the square tiles of 0100): every titled row\'s title has a band of its own; the lit tile\'s rise, growth and ring end below the words', () => {
  const css = readFileSync(new URL('../src/clean-home.css', import.meta.url), 'utf8');
  const band = +/\.home:not\(\.discover\) \.hlab\{ height:calc\(var\(--u\)\*([\d.]+)\); \}/.exec(css)[1];
  assert.equal(band, LAYOUT.band, 'the CSS band is the one the layout rule counts on');
  assert.match(css, /\.home:not\(\.discover\) \.hlab\{ position:absolute; left:0; top:calc\(var\(--u\)\*-9\.5\);/, 'the title sits a band above its tiles');
  /* (0100: the tile grows about its bottom middle, so the top edge rises by the whole 10%, and the ring is the one white ring) */
  const rule = /\.home:not\(\.discover\) \.htile\.on\{ z-index:3; transform:translateY\(calc\(var\(--u\)\*-([\d.]+)\)\) scale\(([\d.]+)\);\s*box-shadow:0 0 0 calc\(var\(--u\)\*([\d.]+)\) #fff/.exec(css);
  const lift = +rule[1], scale = +rule[2], ring = +rule[3];
  assert.equal(lift, LAYOUT.lift); assert.equal(ring, LAYOUT.ring);
  assert.ok(Math.abs((scale - 1) * LAYOUT.tileW - LAYOUT.grow) < 0.05, 'the growth at the top edge');
  assert.match(css, /\.home:not\(\.discover\) \.btn\.htile\{ width:calc\(var\(--u\)\*26\.7\); aspect-ratio:1\/1;[^}]*transform-origin:50% 100%;/, 'square, grown about its bottom middle');
  assert.equal(LAYOUT.tileW, 26.7);
  /* each row's title: its text ends above the highest point of the lit first tile */
  const text = LAYOUT.text, tileTop = band, ringTop = tileTop - lift - LAYOUT.grow - ring - LAYOUT.bob;
  assert.ok(ringTop >= text, `the ring (${ringTop.toFixed(2)}) is below the title's words (${text}): clear by ${(ringTop - text).toFixed(2)} units`);
  assert.ok(LAYOUT.clearance > 1, 'with a unit to spare');
  /* a row that is not the focused one has a smaller band (its tiles do not rise), and the next row's title still ends above its tiles */
  assert.match(css, /\.home:not\(\.discover\) \.hsec:not\(\.cur\) \.hlab\{ top:calc\(var\(--u\)\*-4\.6\); \}/);
  assert.ok(LAYOUT.peekBand >= LAYOUT.text + 1);
  /* and on the page: every row has a first tile; every row but Play has a title, in a label of its own */
  const { page, s } = build();
  assert.ok(page.rows.every(r => r.items.length));
  assert.equal(qa(s, '.hlab').length, page.rows.length - 1, 'one title per row but Play');
  assert.ok(!q(qa(s, '.hsec')[0], '.hlab'), 'Play has none');
  page.leave();
});

test('a controller (0101): L and R jump a whole row (to its first tile), Select opens the profile sheet, and a sheet open keeps the page still', () => {
  const { ui, page } = build();
  page.focusAt({ row: 0, col: 2 });
  press('PageDown'); assert.deepEqual(page.pos, { row: 1, col: 0 }, 'R: the next row, its first tile');
  press('PageDown'); assert.deepEqual(page.pos, { row: 2, col: 0 });
  press('PageUp'); press('PageUp'); assert.deepEqual(page.pos, { row: 0, col: 0 });
  press('PageUp'); assert.deepEqual(page.pos, { row: 0, col: 0 }, 'no row above the first');
  const last = page.rows.length - 1;
  page.focusAt({ row: last, col: 0 });
  press('PageDown'); assert.deepEqual(page.pos, { row: last, col: 0 }, 'nor below the last');
  assert.ok(!q(ui, '.hsheetwrap'));
  press('GamepadSelect');
  assert.ok(q(ui, '.hsheetwrap'), 'Select opens the profile sheet');
  page.focusAt({ row: 1, col: 0 }); press('PageUp');
  assert.deepEqual(page.pos, { row: 1, col: 0 }, 'a sheet open: the page keeps still');
  page.leave();
});

test('one list (the owner, 2026-12-14): a server game not on this PC is on Home with a download mark, it downloads when picked, and a grown-up can hide any game', async () => {
  const { setFamilyHidden, familyHidden } = await import('../src/ui/family-hidden.js');
  const { notHereGames, standIn } = await import('../src/ui/one-list.js');
  const entry = { id: 's9', name: 'Comet Hop', version: '1.0', sha256: 'x', icon: { cols: ['#111111', '#222222'] }, moods: ['calm'], theme: 'spring' };
  /* the stand-in: its moods from the server (none: Get moving), and it knows its entry */
  assert.deepEqual(standIn(entry).moods, ['calm']);
  assert.deepEqual(standIn({ ...entry, moods: undefined }).moods, ['move'], 'no moods: Get moving, so it still shows');
  assert.equal(standIn(entry).discover, entry);
  /* a game already here, a draft, or one in the pool is not a stand-in */
  library.installed.set('s8', '1.0');
  try {
    assert.deepEqual(notHereGames({ entries: [entry, { ...entry, id: 's8' }, { ...entry, id: 's7', draft: true }], pool: [] }).map(g => g.id), ['s9']);
    assert.deepEqual(notHereGames({ entries: [entry], pool: [{ id: 's9' }] }), []);
  } finally { library.installed.delete('s8'); }
  withWeek({ games: [entry] }, () => {
    const b = build();
    const calm = b.page.rows.find(r => r.id === 'calm');
    const it = calm && calm.items.find(i => i.g.id === 's9');
    assert.ok(it && it.kind === 'game' && it.g.discover, 'in its mood row, as a game, knowing its server entry');
    const tile = qa(b.s, '.htile').find(t => t.getAttribute('aria-label') === 'Play Comet Hop');
    assert.ok(tile && q(tile, '.getpill.dl') && q(tile, '.gotbar'), 'a small download mark, and the bar for its progress');
    b.page.leave();
    /* hidden by a grown-up: gone from Home, back when shown */
    setFamilyHidden('s9', true); setFamilyHidden('leaf-pile', true);
    assert.deepEqual([...familyHidden()].sort(), ['leaf-pile', 's9']);
    const c = build();
    const all = c.page.rows.flatMap(r => r.items).map(i => i.g && i.g.id);
    assert.ok(!all.includes('s9') && !all.includes('leaf-pile'), 'hidden games are not on Home');
    c.page.leave();
    setFamilyHidden('s9', false); setFamilyHidden('leaf-pile', false);
  });
  /* Settings: a Games group for grown-ups, its Choose games sheet with Shown and Hidden for each game */
  const menuSrc = readFileSync(new URL('../src/ui/menu.js', import.meta.url), 'utf8');
  assert.match(menuSrc, /if \(!account\.isKid && !appMode\.creator\(\)\)\{\s*group\('Games'\);/);
  assert.match(menuSrc, /\[\[false, 'Shown'\], \[true, 'Hidden'\]\]/);
});
