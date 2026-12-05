/* The pop-out Home (decision 0100; the approved mock-up is docs/home/pop-mock/): square covers with the title lettering in the art (ui/squares.js), pop-outs for the six live games (the cover recipe's
   `popout`, covers.js; the layer, ui/popout.js), only on the lit tile and not at all under Calmer motion, the minimal top, no title on Play, the first tile clear of its title, All games on the same
   square covers, and the tile zoom starting from a square tile. (The lit-tile and row geometry tests are in home-page.test.mjs; the top's own test is there too.) */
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
const { popoutOf, makeCover, hasArt, pterry } = await import('../src/ui/covers.js');
const { squareOf, makeSquare, squareSize, forgetSquares, TILE_U } = await import('../src/ui/squares.js');
const { popLayer } = await import('../src/ui/popout.js');
const { LAYOUT, FOCUS_Y } = await import('../src/ui/home-model.js');
const { launch, zoomGeometry, ZOOM } = await import('../src/ui/launch.js');
const { setCalmerMotion } = await import('../src/ui/motion.js');
const { GAMES } = await import('../src/games/index.js');
const { songPlayer } = await import('../src/audio/songs.js');
hooks.world = (g) => `world:${g.id}`;
const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const LIVE = ['pop-party', 'rocket-race', 'keep-it-up', 'leaf-pile', 'sky-painter', 'ptero-flight'];

/* canvases that remember what is drawn on them (enough for makeCover's art and titles), a data: URL each, for the time of `fn` */
function withCanvases(fn){
  const made = [], was = document.createElement, wasCtx = El.prototype.getContext, wasUrl = El.prototype.toDataURL;
  document.createElement = (tag) => {
    const e = was.call(document, tag);
    if (tag === 'canvas'){
      const log = []; e.log = log; made.push(e);
      e.getContext = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : (...a) => { log.push(k); }, set: (t, k, v) => { t[k] = v; return true; } });
      e.toDataURL = () => `data:image/jpeg;base64,${e.width}x${e.height}n${log.length}`;
    }
    return e;
  };
  El.prototype.getContext = function(){ return new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } }); };
  El.prototype.toDataURL = function(){ return `data:image/jpeg;base64,${this.width}x${this.height}`; };
  try { return fn(made); } finally { document.createElement = was; El.prototype.getContext = wasCtx; if (wasUrl) El.prototype.toDataURL = wasUrl; else delete El.prototype.toDataURL; }
}
const game = (id) => GAMES.find(x => x.id === id) || { id, name: id, accent: '#336699' };

test('the six live games have a pop-out in their cover recipe, the others none (absent-safe); every piece has its tucked and stepped-out pose, none leaves the tile more than 0.7 above', () => {
  const counts = { 'pop-party': 4, 'rocket-race': 1, 'keep-it-up': 1, 'leaf-pile': 13, 'sky-painter': 1, 'ptero-flight': 1 };
  for (const id of LIVE){
    const rec = popoutOf(id);
    assert.ok(rec && rec.pieces.length === counts[id], `${id}: ${rec && rec.pieces.length} pieces`);
    for (const p of rec.pieces){
      assert.ok(p.w > 0 && p.h > 0 && typeof p.draw === 'function', id + ': a picture to draw');
      assert.ok(p.ax >= 0 && p.ax <= 1 && p.ay >= 0 && p.ay <= 1, 'its anchor is inside the picture');
      for (const pose of [p.tucked, p.out]) assert.ok(['x', 'y', 'scale', 'rot'].every(k => Number.isFinite(pose[k])), id + ': a pose is four numbers');
      assert.ok(p.tucked.x >= 0 && p.tucked.x <= 1 && p.tucked.y >= 0 && p.tucked.y <= 1, 'tucked: inside the tile');
      assert.ok(p.out.y >= -0.7 || p.out.y > -1, 'stepped out: above the tile by a fraction');
      const top = p.out.y - p.ay * p.h * p.out.scale;
      assert.ok(top >= -0.7, `${id}: the piece's top (${top.toFixed(2)} of a tile) is no more than 0.7 above the tile`);
      assert.ok((p.delay || 0) >= 0 && (p.delay || 0) <= 1);
    }
  }
  for (const id of ['tiny-dash', 'sleepy-bear', 'stack-it-high', 'animal-gym', 'last-known-position', 'a-store-game', '']) assert.equal(popoutOf(id), null, id + ' has no pop-out: it just grows');
  /* the recipes that are also in the cover say so, and have a vacant cover */
  for (const id of ['rocket-race', 'keep-it-up', 'sky-painter', 'ptero-flight']){ assert.equal(popoutOf(id).vacate, true, id); assert.ok(popoutOf(id).pieces.every(p => p.vacate === true)); }
  for (const id of ['pop-party', 'leaf-pile']){ assert.ok(!popoutOf(id).vacate); assert.ok(popoutOf(id).pieces.every(p => !p.vacate)); }
  /* the top of the screen's name (3.7 to 7.3 units) is never reached: the highest piece of the first row, lit, is lower than that by more than a unit */
  for (const id of LIVE){ const hi = Math.min(...popoutOf(id).pieces.map(p => (p.out.y - p.ay * p.h * p.out.scale))); assert.ok(FOCUS_Y + (hi - 0.1) * TILE_U > 3.7 + 3.52 + 1, id); }
});

test('every piece draws (a canvas of its own size, from the game\'s own kit parts), and Pterry is the cover\'s own bird, exported', () => {
  withCanvases(() => {
    for (const id of LIVE){
      const layer = popLayer(id);
      assert.ok(layer && layer.el.className === 'popl' && layer.pieces.length === popoutOf(id).pieces.length, id);
      for (const pc of layer.pieces){
        assert.equal(pc.el.className.split(' ')[0], 'pp'); assert.ok(pc.el.width >= 8 && pc.el.height >= 8);
        assert.ok(pc.el.log.length >= 3, `${id}: something was drawn on a piece (${pc.el.log.length} calls)`);
      }
    }
  });
  assert.equal(typeof pterry, 'function');
  const src = read('ui/covers.js');
  assert.match(src, /import \{ Scene \} from '\.\.\/games\/pop-party-scene\.js'/, 'the scene is Pop Party\'s own, not a copy');
  assert.match(src, /import \{ drawLook, objectColours \} from '\.\.\/games\/balloon-look\.js'/, 'the balloon is the game\'s own look (0111: object colours with patterns), not a copy');
  assert.match(read('games/pop-party.js'), /import \{[^}]*drawLook[^}]*\} from '\.\/balloon-look\.js'/, 'and the game draws its balloons with the same function');
  assert.match(src, /import \{ rocket[^}]*\} from '\.\.\/kit2d\/rocket\.js'/); assert.match(src, /bakedBall/); assert.match(src, /hotAir/);
});

test('the pop-out layer: pieces placed by their stepped-out pose, the tucked pose as a transform away from it, a delay each; none for a game without a recipe', () => {
  withCanvases(() => {
    const layer = popLayer('rocket-race');
    assert.equal(layer.vacate, true);
    const pp = layer.pieces[0].el;
    assert.ok(pp.className.split(' ').includes('vac'));
    assert.match(pp.style['--t1'], /^translate\(0px, 0px\) scale\(1\) rotate\(0rad\)$/, 'stepped out: its own place, full size, upright');
    assert.match(pp.style['--t0'], /^translate\(calc\(var\(--u\)\*-?[\d.]+\), calc\(var\(--u\)\*-?[\d.]+\)\) scale\(0\.7246\) rotate\(0\.05rad\)$/, 'tucked: back where the cover\'s rocket is, a size smaller');
    assert.match(pp.style['--d'], /^0s$/);
    assert.match(pp.style.width, /calc\(var\(--u\)\*[\d.]+\)/, 'sized in the page\'s units: it needs no measuring');
    const leaves = popLayer('leaf-pile').pieces.map(p => p.el.style['--d']);
    assert.ok(new Set(leaves).size > 5, 'the leaves leave one after another');
    assert.equal(popLayer('sleepy-bear'), null); assert.equal(popLayer('nope'), null);
  });
});

test('square covers: every live game draws its art square (width = height = the size asked) with its own title lettering in it, a vacant twin where the pop-out is also in the cover; other games get a square fallback', () => {
  withCanvases((made) => {
    forgetSquares();
    const size = squareSize();
    assert.equal(size, 576, 'twice the tile (288 px) at 1920 x 1080');
    const have = GAMES.filter(x => hasArt(x.id));
    for (const id of LIVE) assert.ok(have.some(x => x.id === id), id + ' is in the app and has art');
    for (const x of have){
      made.length = 0;
      const e = makeSquare(x);
      assert.ok(e && /^data:image\/jpeg/.test(e.cover), `${x.id}: a square cover`);
      /* (the art and the cover are two canvases of the size asked; the drawing code may keep small ones of its own, for caches) */
      const covers = made.filter(c => c.width === size);
      assert.ok(covers.length >= 2 && covers.every(c => c.height === size), `${x.id}: the art and the cover are ${size} square`);
      assert.ok(covers.some(c => c.log.includes('fillText') || c.log.includes('strokeText')), `${x.id}: the title lettering is in the picture`);
      const rec = popoutOf(x.id);
      assert.equal(!!e.vacant, !!(rec && rec.vacate), `${x.id}: a vacant cover exactly when the recipe vacates`);
      assert.equal(squareOf(x).cover, e.cover, 'kept: asking again draws nothing');
    }
    /* a game with no art of its own (a Store game, say): a generated square in its look's colours, with the title */
    made.length = 0;
    const store = { id: 'comet-catch', name: 'Comet Catch', accent: '#336699', store: { icon: { cols: ['#112233', '#445566'] }, version: '1' } };
    const f = makeSquare(store);
    assert.ok(f && f.generated === true && !f.vacant, 'the fallback');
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
  /* covers.js asks for a vacant cover with one option, and a vacant cover is drawn with fewer calls (the piece is left out) */
  withCanvases(() => {
    for (const id of ['rocket-race', 'keep-it-up', 'sky-painter', 'ptero-flight']){
      const full = makeCover({ id, name: id }, { w: 300, h: 300 }), vac = makeCover({ id, name: id }, { w: 300, h: 300, vacant: true });
      assert.ok(vac.art.log.length < full.art.log.length, `${id}: the vacant art has less drawn (${vac.art.log.length} against ${full.art.log.length})`);
    }
    const a = makeCover({ id: 'pop-party', name: 'Pop Party' }, { w: 300, h: 300 }), b = makeCover({ id: 'pop-party', name: 'Pop Party' }, { w: 300, h: 300, vacant: true });
    assert.equal(a.art.log.length, b.art.log.length, 'a game whose pieces are not in the cover has no different vacant one');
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

test('pop-outs only on the lit tile: it gets a layer (and the vacant cover for a piece that is also in the art), no other tile has one, it goes a moment after the light moves; a game without a recipe just grows', () => {
  forgetSquares(); warm(); hooks.forget();
  const { s, page } = home();
  try {
    const layers = () => qa(s, '.popl');
    const first = page.items.find(t => t.row === 0 && t.col === 0);
    assert.ok(first.el.classList.contains('on') && first.item.g.id, 'the first tile is lit');
    assert.ok(first.el.classList.contains('covered') && first.el.style.backgroundImage.includes('data:image/jpeg'), 'its square cover is its picture');
    assert.equal(layers().length, popoutOf(first.item.g.id) ? 1 : 0, 'one layer at most: the lit tile\'s');
    const rocket = tileOf(page, 'rocket-race');
    page.focusAt({ row: 0, col: rocket.col });
    assert.equal(layers().length, 2 - (popoutOf(first.item.g.id) ? 0 : 1), 'the lit tile has its layer; the one just left keeps its pieces while they ease back');
    assert.ok(rocket.el.children.some(c => c.className === 'popl go'), 'built, then let go (the step out is a transition)');
    assert.ok(rocket.el.children.some(c => c.className === 'tvac'), 'with the vacant cover under the rocket piece');
    assert.equal(qa(rocket.el, '.pp').length, 1);
    page.tick(0.1); assert.ok(layers().includes(first.el.children.find(c => c.className === 'popl go')) || !popoutOf(first.item.g.id), 'not yet gone');
    page.tick(1);
    assert.equal(layers().length, 1, 'a moment later only the lit tile\'s layer is left');
    /* a game with no recipe: lit, it just grows */
    const bear = page.items.find(t => t.item.g && !popoutOf(t.item.g.id) && t.row === 0);
    if (bear){ page.focusAt({ row: 0, col: bear.col }); page.tick(1); assert.equal(layers().length, 0, bear.item.g.id + ': no layer'); assert.ok(bear.el.classList.contains('on')); }
    /* the lit tile of the open slot, All games and Discover tiles: never a layer */
    const slot = page.items.find(t => t.item.kind === 'slot'); page.focusAt({ row: slot.row, col: slot.col }); page.tick(1); assert.equal(layers().length, 0);
    /* back on a live game: the layer comes back; the face (up from the first row) takes the light, and the layer goes */
    page.focusAt({ row: 0, col: rocket.col }); assert.equal(layers().length, 1);
    page.toFace(); page.tick(1); assert.equal(layers().length, 0, 'no tile lit: no pop-out');
    /* the layer is a child of the tile (so it grows with it) and drawn after the cover, not clipped by the tile or its row */
    const css = read('clean-home.css');
    assert.match(css, /\.home:not\(\.discover\) \.btn\.htile\{[^}]*overflow:visible;/, 'the tile does not clip its children');
    for (const sel of ['\\.hsec', '\\.hrow', '\\.hrows', '\\.hbox']) assert.ok(!new RegExp(sel + '\\{[^}]*overflow:\\s*hidden').test(css), sel + ' does not clip');
    assert.match(css, /\.home:not\(\.discover\) \.htile\.on \.popl\.go \.pp\{ opacity:1; transform:var\(--t1\); \}/, 'only the lit tile\'s pieces step out');
    assert.match(css, /\.home:not\(\.discover\) \.popl \.pp\{[^}]*transform \.25s cubic-bezier[^}]*opacity \.1s/, 'about 0.25 s');
    assert.match(css, /\.home:not\(\.discover\) \.hlab\{[^}]*z-index:6;/, 'a row\'s title is above the pieces: none covers it');
    assert.match(css, /\.home\.calm \.popl, \.home\.calm \.tvac\{ display:none; \}/);
  } finally { page.leave(); }
});

test('Calmer motion: no pop-out motion and no layer at all, only the focused ring; the tile does not grow; Orlis\'s own setting, not the OS\'s (the pop-out ignores prefers-reduced-motion, like the zoom)', () => {
  forgetSquares(); warm(); hooks.forget();
  try {
    setCalmerMotion(true);
    const { s, page } = home();
    try {
      assert.ok(s.classList.contains('calm'));
      for (const id of LIVE){ const t = tileOf(page, id); if (!t) continue; page.focusAt({ row: 0, col: t.col }); assert.ok(t.el.classList.contains('on'), 'the ring is on'); assert.equal(qa(s, '.popl').length, 0, id + ': no layer'); assert.equal(qa(s, '.tvac').length, 0); }
    } finally { page.leave(); }
  } finally { setCalmerMotion(false); }
  const css = read('clean-home.css');
  assert.match(css, /\.home\.calm:not\(\.discover\) \.htile\.on\{ transform:none; \}/, 'the tile only wears the ring');
  assert.ok(!/@media \(prefers-reduced-motion[^{]*\{[^}]*\.popl/.test(css), 'the OS setting does not turn the pop-out off (0095)');
  assert.ok(!/reduced\(\)[^\n]*popOn|popOn[^\n]*reduced\(\)/.test(read('ui/home.js')));
});

test('no square tile carries a label: the name is in the art (kept for screen readers, not drawn); no big title behind the tiles; the rows\' small titles are small', () => {
  forgetSquares(); warm(); hooks.forget();
  const { s, page } = home();
  try {
    const css = read('clean-home.css');
    assert.match(css, /\.home:not\(\.discover\) \.htile\.covered \.hname\{[^}]*clip-path:inset\(50%\)/, 'the name is not drawn on a covered tile');
    assert.match(css, /\.home:not\(\.discover\) \.htile\.covered::before\{ display:none; \}/, 'and its old shade is gone');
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
    assert.match(css, /\.allgames \.btn\.htile\.covered \.hname\{[^}]*clip-path:inset\(50%\)/, 'no label on a painted tile');
  } finally { page.leave(); }
});

test('the tile zoom starts from a square tile: the full-size element sits exactly on it (box and corner radius), the tile\'s own square picture is the first face and gives way to the full cover; the cover itself stays 16:9', () => {
  const W = 1920, H = 1080, tile = { left: 100, top: 470, width: 317, height: 317, right: 417, bottom: 787 }, r = 24;
  const g = zoomGeometry(tile, W, H, r);
  const vis = { left: g.tx + g.insX * g.s0, top: g.ty + g.insY * g.s0, right: g.tx + (W - g.insX) * g.s0, bottom: g.ty + (H - g.insY) * g.s0 };
  for (const [k, v] of Object.entries({ left: tile.left, top: tile.top, right: tile.right, bottom: tile.bottom })) assert.ok(Math.abs(vis[k] - v) < 0.01, `${k}: ${vis[k]} is the tile's ${v}`);
  assert.ok(Math.abs(g.r * g.s0 - r) < 1e-9, 'the corner radius on screen is the tile\'s');
  assert.ok(g.insX > 0 && g.insY === 0, 'a square tile on a 16:9 screen: the sides are clipped (a lot), the top and bottom not, nothing is stretched');
  assert.ok(Math.abs(g.s0 - 317 / 1080) < 1e-9, 'scaled to the tile\'s height');
  /* the whole thing at the corners: the clip's inset on each side and the radius, in the element's own units, are what the tile's square needs */
  assert.ok(Math.abs((W - 2 * g.insX) * g.s0 - tile.width) < 0.01, 'the open part of the clip is square on screen');
  /* with the page's animations: transform, clip-path and opacity only, from the tile; its face is the tile's picture */
  const animated = [], gcs = globalThis.getComputedStyle, wasInner = [globalThis.innerWidth, globalThis.innerHeight];
  globalThis.getComputedStyle = () => ({ borderTopLeftRadius: '24px', fontSize: '40px', getPropertyValue: () => '10.8' });
  const was = El.prototype.animate;
  El.prototype.animate = function (kf, opts){ animated.push({ el: this, kf, opts }); return { cancel(){}, pause(){}, set currentTime(v){} }; };
  const real = { shot: songPlayer.shot, prep: songPlayer.prepareShot }; songPlayer.shot = () => true; songPlayer.prepareShot = () => {};
  const wasRaf = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = () => 0;
  try {
    const mk = (withVacant) => {
      const tl = document.createElement('div'); tl.className = 'htile game sq covered on'; tl.rect = tile; Object.defineProperty(tl, 'offsetWidth', { value: 288 });
      tl.style.backgroundImage = 'url(data:image/jpeg;base64,SQUARE)';
      const nm = document.createElement('span'); nm.className = 'hname'; nm.textContent = 'Rocket Race'; nm.rect = { left: 0, top: 0, width: 1, height: 1 }; tl.appendChild(nm);
      if (withVacant){ const v = document.createElement('i'); v.className = 'tvac'; v.style.backgroundImage = 'url(data:image/jpeg;base64,VACANT)'; tl.appendChild(v); }
      return tl;
    };
    launch.begin({ url: 'data:x', name: 'Rocket Race', from: mk(false) });
    let face = launch.el.querySelector('.zc-face');
    assert.ok(face && face.className.includes('zc-sq') && /SQUARE/.test(face.style.cssText), 'the first look is the tile\'s own square cover');
    assert.ok(!face.querySelector('b'), 'with no separate name on it');
    const inn = animated.find(a => a.el.className === 'zc-in');
    assert.equal(inn.opts.duration, 750); assert.match(inn.kf[0].clipPath, /^inset\(/); assert.equal(inn.kf[1].clipPath, 'inset(0px 0px round 0px)', 'it ends square, edge to edge');
    assert.ok(animated.some(a => a.el === face && a.kf[1].opacity === 0), 'the face gives way');
    for (const p of new Set(animated.flatMap(a => a.kf.flatMap(f => Object.keys(f))))) assert.ok(['transform', 'clipPath', 'opacity'].includes(p), 'compositor properties only: ' + p);
    launch.release(true); animated.length = 0;
    /* a tile whose pop-out is standing: the zoom starts from the vacant cover, so the rocket is not in the tile twice */
    launch.begin({ url: 'data:x', name: 'Rocket Race', from: mk(true) });
    face = launch.el.querySelector('.zc-face'); assert.ok(/VACANT/.test(face.style.cssText) && !/SQUARE/.test(face.style.cssText));
    launch.release(true);
  } finally { El.prototype.animate = was; if (was === undefined) delete El.prototype.animate; globalThis.getComputedStyle = gcs; if (gcs === undefined) delete globalThis.getComputedStyle; songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; globalThis.requestAnimationFrame = wasRaf; launch.release(true); void wasInner; }
  /* the full cover stays full-bleed 16:9 (cover-full.js is untouched by the square tiles) */
  assert.match(read('ui/launch.js'), /const size = coverSize\(W, H\)/);
  assert.ok(ZOOM.secs === 0.75);
});

test('a pop-out never covers a row title (owner, 2026-12-04): for every title and every live game first in a row, the title slides clear of every stepped-out piece, and stays at the left when nothing is in its way', async () => {
  const { titleShift, pieceBoxes, TITLE } = await import('../src/ui/popout.js');
  const { TITLES } = await import('../src/ui/home-model.js');
  let moved = 0;
  for (const id of LIVE) for (const [rowId, title] of Object.entries(TITLES).filter(([k]) => !['play', 'waiting', 'updates'].includes(k))){
    const width = title.length * 1.7, dx = titleShift(id, { width });
    assert.ok(dx >= 0 && dx < 60, `${id} / ${rowId}: a sane shift (${dx})`);
    if (dx > 0) moved++;
    const y0 = TITLE.top, y1 = TITLE.top + TITLE.text;
    for (const b of pieceBoxes(popoutOf(id))){
      const meets = b.t < y1 && b.b > y0 && b.l < dx + width && b.r > dx;
      assert.ok(!meets, `${id} / ${rowId}: no piece box (${b.l.toFixed(1)}..${b.r.toFixed(1)}, ${b.t.toFixed(1)}..${b.b.toFixed(1)}) meets the title at ${dx} (${y0}..${y1})`);
    }
  }
  assert.ok(moved > 0, 'some pop-outs do reach the title (so the check means something)');
  assert.equal(titleShift('sleepy-bear'), 0, 'a game with no pop-out leaves the title alone');
  /* on the page: lit first in a titled row, the title carries the shift (--tx); lit anywhere else, none; the Play row has no title */
  forgetSquares(); warm(); hooks.forget();
  const { s, page } = home();
  try {
    page.rows.forEach((r, k) => {
      if (r.id === 'play') return;
      const lab = () => qa(s, '.hlab').find(l => l._text === r.title);
      page.focusAt({ row: k, col: 0 });
      const g = r.items[0].g, want = g && r.items[0].kind === 'game' ? titleShift(g.id, { width: r.title.length * 1.7 }) : 0;
      assert.equal(Number(lab().getAttribute('data-tx')), want, `${r.id}: first tile lit, the title is where the shift says`);
      if (r.items.length > 1){ page.focusAt({ row: k, col: 1 }); assert.equal(Number(lab().getAttribute('data-tx')), 0, `${r.id}: a middle tile lit, the title stays left`); }
    });
  } finally { page.leave(); }
  assert.match(read('clean-home.css'), /\.hlab\{[^}]*translate:calc\(var\(--u\)\*var\(--tx,0\)\) 0;/);
});
