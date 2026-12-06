/* The clean menus (decision 0045): the two squares logo and the wordmark, the big Home button, the launch sequence, pause, results, and the
   U6 fixes (no emoji picture picker, painted icons). Pictures of every screen are in docs/u5/. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
const ui = resetDom();
/* the little DOM has no canvas and no animation frames: a canvas draws nothing, and Cubo's loop never runs */
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const { twoSquares, logo, icon, ICON_NAMES, homeButton, launchScene, GAME_PROP } = await import('../src/ui/brand.js');
const { results, pauseOverlay, stillOverlay } = await import('../src/ui/screens.js');
const { resultWords, countText } = await import('../src/ui/units.js');
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

const text = (el) => [el._text, ...el.children.map(text)].join('');
const all = (el, cls) => el.querySelectorAll('.' + cls);

test('the mark is two squares, a blue one and a violet one, with no face; the wordmark has "Play" in the gradient', () => {
  const svg = twoSquares();
  assert.equal((svg.match(/<rect/g) || []).length, 2, 'two squares');
  assert.ok(svg.includes('sq-b') && svg.includes('sq-v'), 'blue and violet');
  assert.ok(!/circle|ellipse|eye|mouth/i.test(svg), 'no face');
  const l = logo();
  assert.equal(l.className, 'lg');
  assert.ok(l.innerHTML.includes('<b>Orlis <i>Play</i></b>'), 'Orlis, then Play in its own gradient element');
  assert.ok(logo({ light: true }).classList.contains('light'), 'a light one for dark art');
});

test('the look has no cube, no blobs and no emoji left in the menus', () => {
  const css = read('clean.css') + read('clean-home.css') + read('clean-screens.css') + read('clean-account.css') + read('clean-settings.css') + read('clean-create.css');
  assert.ok(!/launchhead|cubotwirl/.test(read('ui/launch.js')), 'no twirling head on the launch cover');
  assert.ok(!/frontScene[\s\S]*cube\(/.test(read('ui/front.js')), 'the sign-in picture has no cube');
  assert.ok(!/glow\(/.test(read('ui/front.js')) && !/glow\(/.test(read('ui/boot.js')), 'no gradient blobs in the intro or behind sign-in');
  assert.ok(css.includes('--ink') || read('style.css').includes('--ink:#1d1b2e'), 'the near-black ink is a token');
  for (const f of ['ui/home.js', 'ui/menu.js', 'ui/tabs.js', 'ui/brand.js', 'ui/screens.js', 'ui/kid-editor.js', 'ui/create-home.js', 'ui/cubo-create.js']) assert.ok(!/\\u\{1F|[\u{1F300}-\u{1FAFF}]/u.test(read(f).replace(/AVATARS[\s\S]*?\};/, '')), f + ' has no emoji');
  for (const w of ['--ink:#1d1b2e', '--paper:#f4f5f9', '--grad:linear-gradient(120deg,#3da9ff,#8b5cf6)', '--tv-title', 'font-face']) assert.ok(read('style.css').includes(w.replace('font-face', '"Outfit"')) || w === 'font-face' && read('style.css').includes('"Outfit"'), w);
});

test('every icon is a drawing in currentColor, and the set has what the screens need', () => {
  for (const n of ['house', 'play', 'again', 'gear', 'person', 'out', 'get', 'back', 'link', 'key', 'hammer', 'tv', 'slot', 'clock', 'plus', 'pencil']) assert.ok(ICON_NAMES.includes(n), n);
  for (const n of ICON_NAMES) { const s = icon(n); assert.ok(s.startsWith('<svg class="i"') && s.includes('currentColor'), n); }
});

test('every screen but Home has a big Home button in the logo\'s place', () => {
  let went = 0;
  const b = homeButton(() => went++);
  assert.ok(b.classList.contains('btn') && b.classList.contains('homebtn'));
  assert.ok(text(b).includes('Home') || b.innerHTML.includes('Home'));
  b.dispatchEvent(new CustomEvent('pick'));
  assert.equal(went, 1, 'a wave picks it');
  const bar = read('ui/tabs.js');
  assert.ok(bar.includes('homeButton') && !bar.includes("'Discover'"), 'the top of the other pages is the Home button, with no tabs');
  for (const f of ['ui/menu.js', 'ui/account.js']) assert.ok(read(f).includes('homeButton'), f);
  assert.ok(read('clean.css').includes('.btn.homebtn'), 'styled where the logo sits');
});

/* (the owner replaced the old loading screen, the two squares hopping on paper, with the launch sequence on 2026-12-02: the tests of it are rewritten for the new one) */
test('the launch scene is the logo with its two cubes (blue, violet) to hop in, a glow, a ring, ten sparks and a place for the game\'s card', () => {
  const sc = launchScene();
  assert.ok(sc.el.classList.contains('lscene'));
  assert.ok(sc.glow && sc.ring && sc.logoWrap && sc.card, 'glow, ring, logo and card place');
  assert.equal(sc.sparks.length, 10, 'ten sparks');
  assert.ok(text(sc.logoWrap).includes('Orlis') || sc.logoWrap.innerHTML.includes('Orlis'), 'the Orlis logo');
  assert.ok(read('ui/brand.js').match(/export function launchScene[\s\S]*?\n}\n/)[0].includes("color(n)"), 'the sparks take their colours from the palette by name');
});

const GAME = { id: 'pop-party', name: 'Pop Party', accent: '#ff5d8f', unit: 'points' };
const kids = [{ i: 0, name: 'Mia', look: {}, color: '#3da9ff', value: 12 }, { i: 1, name: 'Leo', look: {}, color: '#ff8a3d', value: 9 }, { i: 2, name: 'Ava', look: {}, color: '#22c55e', value: 17 }];

test('results: a long count steps down a size (and wraps its words if need be) so "balloons popped" never runs to the card\'s edge', () => {
  const digits = (n) => { const ui2 = resetDom(); El.prototype.getContext = () => null; results(GAME, () => {}, () => {}, 'Home', { line: '' }, { total: n, kids }); return ui2.querySelector('.gbig').getAttribute('data-digits'); };
  assert.deepEqual([digits(9), digits(38), digits(757), digits(4210), digits(123456)], ['1', '2', '3', '4', '4']);
  const css = read('clean-screens.css');
  assert.match(css, /\.gbig\[data-digits="3"\] b\{ font-size:calc\(var\(--u\)\*16\)/);
  assert.match(css, /\.gbig\{ flex-wrap:wrap/);
});

test('results: the count big with the game\'s icon, "New best!", each child\'s face and count, then Play again and Home', () => {
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  let again = 0, home = 0;
  results(GAME, () => again++, () => home++, 'Home', { line: 'You got 38 points', best: true }, { total: 38, kids });
  const s = ui2.querySelector('.end');
  assert.ok(s && s.classList.contains('gamecard'));
  assert.equal(text(s.querySelector('.gbig').querySelector('b')), '38', 'the family total, big');
  assert.ok(text(s.querySelector('.gbig')).includes('balloonspopped') || text(s.querySelector('.gbig').querySelector('span')).includes('balloons'), 'in the game\'s words');
  assert.ok(s.querySelector('.gico'), 'its painted icon');
  assert.ok(s.querySelector('.newbest'), 'New best');
  const pills = all(s, 'gkid');
  assert.equal(pills.length, 3, 'a pill each, in seat order');
  assert.deepEqual(pills.map(p => text(p.querySelector('.gkname'))), ['Mia', 'Leo', 'Ava']);
  assert.deepEqual(pills.map(p => text(p.querySelector('b'))), ['12', '9', '17']);
  assert.equal(pills[1]._listeners && 0, 0);
  const [b1, b2] = all(s, 'cbtn');
  assert.ok(b1.innerHTML.includes('Play again') && b2.innerHTML.includes('Home'));
  assert.ok(b1.classList.contains('ringed') && b2.classList.contains('ringed'), 'both have the hand ring');
  b1.dispatchEvent(new CustomEvent('pick')); b2.dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual([again, home], [1, 1]);
});

test('results: no count when nobody scored; no New best without a best; a story says Read again', () => {
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  results(GAME, () => {}, () => {}, 'Back to Create', null, { total: 0, kids: [] });
  assert.ok(!ui2.querySelector('.gbig') && !ui2.querySelector('.newbest') && !ui2.querySelector('.gkids'));
  assert.ok(all(ui2, 'cbtn')[1].innerHTML.includes('Back to Create'), 'a game being tried goes back to Create');
  const ui3 = resetDom(); El.prototype.getContext = () => null;
  results({ ...GAME, passive: true }, () => {}, () => {}, 'Home', { line: 'The end of the story' }, { total: 0, kids: [] });
  assert.ok(all(ui3, 'cbtn')[0].innerHTML.includes('Read again'));
});

test('the words under the count: the game\'s own, singular for one, its unit otherwise', () => {
  assert.deepEqual(resultWords({ id: 'pop-party' }, 38), ['balloons', 'popped']);
  assert.deepEqual(resultWords({ id: 'pop-party' }, 1), ['balloon', 'popped']);
  assert.deepEqual(resultWords({ id: 'leaf-pile' }, 1), ['leaf', 'swept']);
  assert.deepEqual(resultWords({ id: 'x', unit: 'moves' }, 5), ['moves']);
  assert.deepEqual(resultWords({ id: 'x' }, 1), ['point']);
  assert.equal(countText(1, 'balloons'), '1 balloon');
  assert.ok(GAME_PROP['pop-party'][0] === 'balloon', 'Pop Party\'s painted balloon');
});

test('pause: a card on the left with the name, the time left, a Who\'s who slot and the big Keep playing and Home buttons', () => {
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  let kept = 0, left = 0;
  const s = pauseOverlay(GAME, 103, () => kept++, () => left++, 'Home');
  assert.ok(s.classList.contains('pause') && s.classList.contains('gamecard') && s.classList.contains('dim'));
  assert.equal(text(s.querySelector('h3')), 'Pop Party');
  assert.equal(text(s.querySelector('.gleft')), '1:43 left');
  assert.ok(s.querySelector('.pwho'), 'where who\'s who goes (main.js)');
  const [keep, home] = all(s, 'cbtn');
  assert.ok(keep.innerHTML.includes('Keep playing') && home.innerHTML.includes('Home'));
  keep.dispatchEvent(new CustomEvent('pick')); home.dispatchEvent(new CustomEvent('pick'));
  assert.deepEqual([kept, left], [1, 1]);
  const endless = pauseOverlay(GAME, null, () => {}, () => {});
  assert.ok(!endless.querySelector('.gleft'), 'no clock for an endless game');
  assert.ok(read('main.js').includes(".querySelector('.pwho').appendChild(whoRow("), 'who\'s who goes in the card');
});

test('pause and "Still there?" (0102): Orlis\'s own word in the shared white-and-ink lettering (not the games\' yellow), the game\'s name and line, Keep playing and Home on the cream bar; the game is blurred behind and its HUD is not drawn', () => {
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  const p = pauseOverlay(GAME, 64, () => {}, () => {}, 'Home');
  assert.equal(all(p, 'orlis-word').length, 1, 'the word is the shared .orlis-word');
  assert.equal(all(p, 'orlis-word')[0].getAttribute('data-t'), 'Paused'); assert.equal(text(p.querySelector('.orlis-word')), 'Paused');
  assert.ok(p.querySelector('.rbar') && p.querySelector('.rbar').querySelector('.btnrow'), 'the buttons on the results stage\'s cream bar');
  assert.ok(p.querySelector('.gbcubo'), 'Cubo above');
  const st = stillOverlay(GAME, () => {}, () => {}, 'Home');
  assert.equal(st.querySelector('.orlis-word').getAttribute('data-t'), 'Still there?');
  assert.equal(text(st.querySelector('h3')), 'Pop Party'); assert.match(text(st.querySelector('.gleft')), /Wave or step back in to carry on/);
  const css = read('clean-screens.css').split('/* ---------- 0102: Orlis')[1];
  assert.match(css, /\.orlis-word span\{[^}]*color:var\(--surface\)/, 'white');
  assert.match(css, /\.orlis-word::after\{[^}]*color:var\(--ink\); text-shadow:/, 'a rounded ink outline (a ring of shadows)');
  assert.ok(!/sunflower|gradient|--grad|--blue|--violet/.test(css.split('/* ---------- 0102: the pause card')[0]), 'no gradient, glow or yellow in the word');
  const scr = read('ui/screens.js');
  assert.ok(!/sunflower|lettering\(/.test(scr.slice(scr.indexOf('function pauseCard'), scr.indexOf('/* ---------- lost player'))), 'not the yellow round-start lettering');
  const main = read('main.js');
  assert.match(main, /function drawHUD\(dt = 0\)\{\s*if \(mode !== 'play' \|\| !inst\) return;\s*if \(paused \|\| stillUp\) return;/, 'no corner faces or clock under the card');
  assert.match(main, /else if \(mode === 'play' && inst && pauseVeil > 0\.002\)\{[\s\S]*?startBackdrop\(W, H[\s\S]*?drawStartWorld\(c, W, H, \{ t: 0, veil: pauseVeil/, 'the game blurred behind (eased in and out with the card)');
});

test('U6: Edit child has no emoji picture picker (the avatar maker is the picture); a new child goes on to the maker', () => {
  const src = read('ui/kid-editor.js');
  assert.ok(!src.includes('pictures(') && !src.includes('AVATARS') && !src.includes("'avatars'"), 'no picker');
  assert.ok(src.includes('Change avatar') && src.includes('openMaker(made'), 'the avatar maker');
  assert.ok(!/avatar: pick/.test(src), 'the picture is not sent');
});

test('U6: Create Pro\'s cards use painted icons', () => {
  const src = read('ui/create.js');
  assert.ok(!/\\u\{1F(517|511|6E0|4FA|6A7)\}/.test(src), 'no emoji');
  for (const n of ["icon('link')", "icon('key')", "icon('hammer')", "icon('tv')"]) assert.ok(src.includes(n), n);
});

test('U6: Pending approval says what happens next; the back button is a Home button that is not covered', () => {
  const src = read('ui/create.js');
  assert.ok(src.includes("notice('clock', 'Pending approval'") && src.includes('As soon as they say yes'), 'a line on what happens next, with a picture');
  assert.ok(!read('style.css').includes('.btn.burger.cubebtn{ width:12.6vh') || !read('ui/tabs.js').includes('burger'), 'no cube button over the page');
  assert.ok(read('clean-create.css').includes('.ctop{ position:absolute; left:0; top:0; z-index:8; }'));
});

test('error messages keep their wording', () => {
  const acc = read('ui/account.js');
  for (const w of ['Type your email first.', 'That email needs an @ and a dot.', 'Type your password first.', "Orlis is asleep right now. Try again in a little while.", 'The Orlis server needs an update.']) assert.ok(acc.includes(w), w);
  assert.ok(read('ui/kid-editor.js').includes('That didn’t work.'));
});

test('sign-in, Who\'s playing? and Settings are in the clean look at TV size', () => {
  const css = read('clean-account.css') + read('clean-settings.css');
  assert.ok(css.includes('.whoscreen') && css.includes('calc(var(--u)*27)'), 'big faces across the screen');
  assert.ok(css.includes('.setsheet') && css.includes('.setsheet .setrow'), 'Settings as a full-screen sheet');
  assert.ok(read('ui/menu.js').includes("'setscreen', 'setsheet'") && read('ui/menu.js').includes('homeButton(close)'), 'with the Home button');
  assert.ok(!/body\.bigpicture \.screen\.account \.acctcard/.test(read('style.css')), 'no old desktop-size overrides left');
  assert.ok(read('ui/account.js').includes("card.classList.add('whoscreen')"));
});

/* (0095 changed this test: the launch is the tile zoom into the game's own full-screen cover, not the logo's sequence with a name card) */
test('going into a game shows the zoom at once: the tile\'s cover grows to the screen (a picture on a veil), no logo, no name card, nothing first', async () => {
  const { launch } = await import('../src/ui/launch.js');
  launch.begin({ url: 'data:x', name: 'Pop Party', blurb: 'Reach up' });
  assert.ok(launch.el.classList.contains('zoomveil') && launch.el.querySelector('.zc-in'), 'the zoom is up straight away');
  assert.ok(!launch.el.querySelector('.lscene') && !launch.el.querySelector('.loadcard') && !launch.el.querySelector('.llogo'), 'no logo and no card: the cover is the whole screen');
  assert.ok(!launch.el.classList.contains('hascard'));
  launch.release(true);
  assert.equal(launch.el, null);
  assert.ok(!/launchname|launchdots/.test(read('ui/launch.js').replace(/\/\*[\s\S]*?\*\//g, '')), 'no old tile-opening code left');
  assert.ok(/from: t\.el/.test(read('ui/home.js').match(/launch\.begin\(\{[^\n]*\}\);/)[0]), 'Home passes the tile that was picked: the zoom starts from its place');
});

test('a game\'s picture is never empty: the loading card falls back to its cover art when no shot is saved', async () => {
  const shots = await import('../src/ui/shots.js');
  assert.equal(typeof shots.coverOf, 'function');
  assert.ok(/coverOf\(g\)/.test(read('ui/home.js').match(/launch\.begin\(\{[^\n]*\}\);/)[0]), 'the launch uses coverOf, not the saved shot alone');
  const src = read('ui/shots.js').match(/export function coverOf[\s\S]*?\n}\n/)[0];
  assert.ok(src.includes('shotOf(g)') && src.includes('makeCover(g)') && src.includes('generatedArt'), 'saved shot, else its own art, else a generated one');
});

test('the last screens in the new look (0102): headings are the shared .orlis-word (tag kept, text set as text), the tokens are named once, no old white cards or raw red', async () => {
  const { orlisWord, setWord } = await import('../src/ui/screens.js');
  const w = orlisWord('Sign in', 'h2');
  assert.equal(w.tagName.toLowerCase(), 'h2'); assert.ok(w.classList.contains('orlis-word')); assert.equal(w.getAttribute('data-t'), 'Sign in'); assert.equal(text(w), 'Sign in');
  setWord(w, 'Make an account'); assert.equal(w.getAttribute('data-t'), 'Make an account'); assert.equal(text(w), 'Make an account');
  assert.equal(orlisWord('Paused').tagName.toLowerCase(), 'div', 'the default is still a div');
  assert.match(read('ui/menu.js'), /orlisWord\('Settings', 'h2'\)/, 'Settings heading');
  assert.ok(!/h\('h2'/.test(read('ui/account.js')), 'every account heading is the shared lettering');
  assert.match(read('ui/account.js'), /orlisWord\(fam \|\| /, 'the family name on Who\'s playing?');
  assert.match(read('ui/menu.js'), /classList\.add\('close', 'frost'\)/, 'Settings has the frosted Home pill');
  const scr = read('clean-screens.css');
  for (const t of ['--glass-lo', '--glass', '--glass-hi', '--dusk', '--shade', '--veil', '--cream', '--lift', '--ring-lit']) assert.ok(scr.includes(t + ':'), t + ' is named once in clean-screens.css');
  for (const f of ['clean-settings.css', 'clean-account.css']){
    const css = read(f);
    assert.ok(!/(acctcard|setcard|\.fpop|\.hsheet)\{[^}]*background:var\(--surface\)/.test(css), f + ': no heavy white card');
    assert.ok(!/#be123c|#fff1f2|#fecdd3|#f43f5e/.test(css), f + ': a problem is --bad, not a raw red');
  }
  assert.match(scr, /\.toast\.bad\{[^}]*var\(--bad\)/, 'the problem pop-up keeps its red');
  assert.match(scr, /\.toast\.bad::before\{ content:'!'/, 'with a red ! disc');
  assert.match(read('clean-account.css'), /acctform label\.field:focus-within\{[^}]*var\(--violet\)/, 'a lit sign-in box has a clear ring');
});
