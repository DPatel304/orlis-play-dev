/* Home's square covers (decision 0100): a game's cover art drawn square (ui/squares.js), the minimal top, no title on Play, All games on the same square covers, no pop-outs (0181),
   and the tile zoom starting from a square tile. (The lit-tile and row geometry tests are in home-page.test.mjs; the top's own test is there too.) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom, document } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
globalThis.innerHeight = 1080; globalThis.innerWidth = 1920;      /* (the page's units are a hundredth of the screen's height: 10.8 px) */
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };

const { menu, hooks } = await import('../src/ui/home.js');
const { allGamesPage } = await import('../src/ui/all-games.js');
const { hasArt, liveArt } = await import('../src/toolbox/covers.js');
const { squareOf, makeSquare, squareSize, forgetSquares, TILE_U } = await import('../src/ui/squares.js');
const { LAYOUT, FOCUS_Y } = await import('../src/ui/home-model.js');
const { setCalmerMotion } = await import('../src/toolbox/motion.js');
const { GAMES, about } = await import('../src/games/index.js');
await Promise.all(GAMES.map(g => liveArt(g.id)));     /* (in Node there are no cover pictures: a built-in game's cover is drawn by its own code, as with the Art picker's other versions) */
const { songPlayer } = await import('../src/audio/songs.js');
hooks.world = (g) => `world:${g.id}`;
const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const LIVE = ['pop-party', 'keep-it-up', 'leaf-pile', 'sky-painter', 'ptero-flight', 'white-water', 'sleepy-bear', 'stack-it-high', 'save-the-harvest', 'last-known-position'];

/* canvases that remember what is drawn on them (enough for makeCover's art and titles), a data: URL each, for the time of `fn` */
function withCanvases(fn){
  const made = [], was = document.createElement, wasCtx = El.prototype.getContext, wasUrl = El.prototype.toDataURL;
  document.createElement = (tag) => {
    const e = was.call(document, tag);
    if (tag === 'canvas'){
      const log = []; e.log = log; made.push(e);
      e.getContext = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 100 }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : (...a) => { log.push(k); }, set: (t, k, v) => { t[k] = v; return true; } });
      e.toDataURL = () => `data:image/jpeg;base64,${e.width}x${e.height}n${log.length}`;
    }
    return e;
  };
  El.prototype.getContext = function(){ return new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } }); };
  El.prototype.toDataURL = function(){ return `data:image/jpeg;base64,${this.width}x${this.height}`; };
  try { return fn(made); } finally { document.createElement = was; El.prototype.getContext = wasCtx; if (wasUrl) El.prototype.toDataURL = wasUrl; else delete El.prototype.toDataURL; }
}
test('square covers: every live game draws its art square (width = height = the size asked) with its own title lettering in it; other games get a square fallback', () => {
  withCanvases((made) => {
    forgetSquares();
    const size = squareSize();
    assert.equal(size, 576, 'twice the tile (288 px) at 1920 x 1080');
    const have = GAMES.filter(x => hasArt(x.id) && x.id !== 'tiny-dash');   /* (Tiny Dash's cover is its own scene, drawn with Path2D, which these test canvases lack) */
    for (const id of LIVE.filter(i => i !== 'save-the-harvest')) assert.ok(have.some(x => x.id === id), id + ' is in the app and has art');   /* (Save the Harvest's cover is its own picture) */
    for (const x of have){
      made.length = 0;
      const e = makeSquare(x);
      assert.ok(e && /^data:image\/jpeg/.test(e.cover), `${x.id}: a square cover`);
      /* (the art and the cover are two canvases of the size asked; the drawing code may keep small ones of its own, for caches) */
      const covers = made.filter(c => c.width === size);
      assert.ok(covers.length >= 2 && covers.every(c => c.height === size), `${x.id}: the art and the cover are ${size} square`);
      assert.ok(covers.some(c => c.log.includes('fillText') || c.log.includes('strokeText')), `${x.id}: the title lettering is in the picture`);
      assert.equal(squareOf(x).cover, e.cover, 'kept: asking again draws nothing');
    }
    /* a game with no art of its own (a Store game, say): a generated square in its look's colours, with the title */
    made.length = 0;
    const store = { id: 'comet-catch', name: 'Comet Catch', accent: '#336699', store: { icon: { cols: ['#112233', '#445566'] }, version: '1' } };
    const f = makeSquare(store);
    assert.ok(f && f.generated === true, 'the fallback');
    assert.ok(made.every(c => c.width === c.height), 'square');
    assert.ok(made.some(c => c.log.includes('fillText') || c.log.includes('strokeText')), 'with its title');
    /* the cover is drawn bigger as the screen grows (4K stays crisp), and no bigger than 1536 */
    const was = globalThis.innerHeight;
    try {
      globalThis.innerHeight = 2160; assert.equal(squareSize(), 1152);
      globalThis.innerHeight = 4320; assert.equal(squareSize(), 1536);
      globalThis.innerHeight = 540; assert.equal(squareSize(), 384);
    } finally { if (was === undefined) delete globalThis.innerHeight; else globalThis.innerHeight = was; }
    forgetSquares();
  });
});

/* ---------- Home with covers ---------- */
function home(extra = {}){
  const kept = localStorage.getItem('orlis_calmer_motion');
  const ui = resetDom(); El.prototype.getContext = () => null;
  if (kept != null) localStorage.setItem('orlis_calmer_motion', kept);
  keyHandlers.length = 0;
  const calls = [];
  const page = menu({ onPlay: (g) => calls.push('play:' + g.id), onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, all(){}, create(){} }, ...extra });
  return { ui, page, calls, s: q(ui, '.home') };
}
const warm = () => withCanvases(() => { for (const x of GAMES) if (hasArt(x.id)) makeSquare(x); });
const tileOf = (page, id, row = 0) => page.items.find(t => t.row === row && t.item.g && t.item.g.id === id);

test('no pop-outs (the owner, 2026-12-16: "get rid of the animation where things \'pop\' out of the game tile"; 0181, replacing 0100\'s pop-out): a lit tile gets no layer, wherever the light goes', () => {
  forgetSquares(); warm(); hooks.forget();
  const { s, page } = home();
  try {
    const first = page.items.find(t => t.row === 0 && t.col === 0);
    assert.ok(first.el.classList.contains('on') && first.item.g.id, 'the first tile is lit');
    assert.ok(first.el.classList.contains('covered') && first.el.style.backgroundImage.includes('data:image/jpeg'), 'its square cover is its picture');
    for (const id of LIVE){ const t = tileOf(page, id); if (!t) continue; page.focusAt({ row: t.row, col: t.col }); page.tick(0.3);
      assert.ok(t.el.classList.contains('on'), id + ': lit'); assert.equal(qa(s, '.popl').length, 0, id + ': no pop-out layer'); }
  } finally { page.leave(); }
});

test('Calmer motion: no pop-out motion and no layer at all, only the focused ring; the tile does not grow; Orlis\'s own setting, not the OS\'s (the pop-out ignores prefers-reduced-motion, like the zoom)', () => {
  forgetSquares(); warm(); hooks.forget();
  try {
    setCalmerMotion(true);
    const { s, page } = home();
    try {
      assert.ok(s.classList.contains('calm'));
      for (const id of LIVE){ const t = tileOf(page, id); if (!t) continue; page.focusAt({ row: 0, col: t.col }); assert.ok(t.el.classList.contains('on'), 'the ring is on'); assert.equal(qa(s, '.popl').length, 0, id + ': no layer'); }
    } finally { page.leave(); }
  } finally { setCalmerMotion(false); }
  const css = read('clean-home.css');
  assert.match(css, /\.home\.calm:not\(\.discover\) \.htile\.on\{ transform:none; \}/, 'the tile only wears the ring');
});

test('every square game tile shows its name the same way: no painted title in the art, the name in the app\'s font, bottom left (the owner, 2026-12-14, mock-up D); no big title behind the tiles; the rows\' small titles are small', () => {
  forgetSquares(); warm(); hooks.forget();
  const { s, page } = home();
  try {
    const css = read('clean-home.css');
    assert.doesNotMatch(css, /\.htile\.covered \.hname\{[^}]*clip-path:inset\(50%\)/, 'the name is drawn on a covered tile, not hidden');
    assert.match(css, /\.home:not\(\.discover\) \.htile\.covered \.hname, \.allgames \.btn\.htile\.covered \.hname\{[^}]*bottom:[^}]*text-align:left/, 'one look for every name: bottom left');
    assert.match(css, /\.home:not\(\.discover\) \.htile\.covered::before, \.allgames \.btn\.htile\.covered::before\{ display:block; height:45%/, 'a soft shade under the name, a little lower than the old one');
    const games = qa(s, '.htile.game').filter(t => t.classList.contains('covered'));
    assert.ok(games.length >= 6, 'covered game tiles');
    for (const t of games) assert.ok(t.querySelector('.hname').textContent.length > 1, 'the name is there for screen readers');
    assert.ok(!qa(s, '.hbig').length && !/\.hbig|\.big\{/.test(css), 'no big title element or style behind the tiles');
    const lab = /\.home:not\(\.discover\) \.hlab\{[^}]*font-size:calc\(var\(--u\)\*([\d.]+)\)/.exec(css);
    assert.ok(lab && +lab[1] <= 3.2, 'a row title is small (about 30 px at 1080): ' + (lab && lab[1]));
    /* the rows' own order is as before, with Play untitled */
    assert.deepEqual(page.rows.map(r => r.id).slice(0, 2), ['play', 'fresh']);
    assert.ok(!q(qa(s, '.hsec')[0], '.hlab'), 'Play: no title');
    assert.equal(txt(q(qa(s, '.hsec')[1], '.hlab')), 'New for you');
    /* square: the tile's own width and the grid: six across at 1080 high */
    assert.equal(LAYOUT.tileW, TILE_U);
    assert.ok(6 * LAYOUT.tileW + 5 * 1.5 + 5 <= 177.78, 'six tiles, their gaps and the margin fit the screen\'s width');
    assert.match(css, /aspect-ratio:1\/1/);
  } finally { page.leave(); }
});
const txt = (el) => [el._text, ...el.children.map(txt)].join('');

test('the background is the focused game\'s art, dimmed more than before and crossfading as focus moves; Home\'s hero is the whole screen', () => {
  forgetSquares(); warm(); hooks.forget();
  const { s, page } = home();
  try {
    const css = read('clean-home.css');
    assert.match(css, /\.home:not\(\.discover\) \.hbgart\{ height:100%; \}/, 'the art fills the whole screen');
    assert.match(css, /\.home:not\(\.discover\) \.hscrim\{\s*background:[\s\S]*?rgba\(18,12,42,\.2\),rgba\(18,12,42,\.2\)/, 'a soft tint over it: 20%, the mock-up\'s 16% and a little more');
    assert.match(read('ui/home.js'), /const WORLD = \{ w: 1600, h: 900 \};/);
    const on = () => qa(s, '.hbg').filter(l => l.classList.contains('on'));
    const a = on()[0]; page.focusAt({ row: 0, col: 2 }); const b = on()[0];
    assert.notEqual(a, b, 'the other layer fades in over the old one');
    assert.equal(on().length, 1);
    assert.match(css, /\.hbg\.was\{ opacity:1; transition:none; \}/, 'the old one stays whole under the new (a crossfade, never a dip)');
  } finally { page.leave(); }
});

test('All games: the same square covers, seven across, the sections, mood buttons and caption bar kept', () => {
  forgetSquares(); warm();
  const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
  const page = allGamesPage({ onPlay(){}, onRecalibrate(){}, onWho(){}, onBack(){} });
  try {
    const s = q(ui, '.allgames');
    const tiles = qa(s, '.htile');
    assert.ok(tiles.length >= 6 && tiles.every(t => t.classList.contains('sq')), 'square tiles');
    const painted = tiles.filter(t => t.classList.contains('covered'));
    assert.ok(painted.length >= 6, 'painted from the same covers');
    assert.ok(painted.every(t => t.style.backgroundImage.includes(`data:image/jpeg;base64,${squareSize()}x${squareSize()}`)), 'the square cover of Home\'s size');
    assert.ok(qa(s, '.agchip').length >= 4 && qa(s, '.agsec').length >= 4 && q(s, '.agcap'), 'sections, mood buttons, caption bar');
    const css = read('clean-home.css');
    assert.match(css, /\.allgames \.aggrid\{ display:grid; grid-template-columns:repeat\(7,1fr\);/, 'seven across');
    assert.match(css, /\.allgames \.btn\.htile\{ aspect-ratio:1\/1; \}/);
    assert.match(css, /\.allgames \.btn\.htile\.covered \.hname\{[^}]*bottom:/, 'All games names its tiles the same way as Home');
  } finally { page.leave(); }
});

/* 0174: the square tiles show each cover cut close on its hero */
test('a game\'s close-up is a square inside its square cover', () => {
  for (const id of ['pop-party', 'sleepy-bear', 'white-water', 'keep-it-up', 'ptero-flight', 'sky-painter']) assert.ok(about({ id }).coverClose, id + ' has a close-up');
  for (const g of GAMES){ const [x, y, k] = about(g).coverClose || [0, 0, 1]; assert.ok(k > 0.3 && k <= 1 && x >= 0 && y >= 0 && x + k <= 1.0001 && y + k <= 1.0001, g.id + ': inside the cover'); }
});
