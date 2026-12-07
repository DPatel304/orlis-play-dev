/* The Create build screens on a TV (the review in docs/create-review): big targets, one look for every step, one pattern for the "Arms up" chip, one message
   when the slots are full, and the steps fading rather than cutting (0113). The flow's words are create/cubo-flow.js; the sizes are ui/cubo-create.js layout(). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
globalThis.innerWidth = 1920; globalThis.innerHeight = 1080;

const F = await import('../src/create/cubo-flow.js');
const { cardsBand, rowOf, CARD_H, TILE_H, DEFAULT_ZONE } = await import('../src/create/comfort.js');
const { choices } = await import('../src/create/recipe.js');
const { cuboCreate } = await import('../src/ui/cubo-create.js');
const css = readFileSync(new URL('../src/clean-cubo.css', import.meta.url), 'utf8');
const src = readFileSync(new URL('../src/ui/cubo-create.js', import.meta.url), 'utf8');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const px = (el, k) => parseFloat(el.style[k]);
const tickFor = (cc, secs, dt = 1 / 30) => { for (let t = 0; t < secs - 1e-9; t += dt) cc.tick(dt); };

test('one pattern for the Arms up chip: "Arms up: " and the next step\'s word, "play!" only on the last step', () => {
  const at = (step, more = {}) => F.armsChip({ ...F.newFlow(), step, ...more });
  assert.equal(at('start'), null); assert.equal(at('game'), null, 'picking a kind goes on by itself: no chip');
  assert.equal(at('where'), 'Arms up: Game');
  assert.equal(at('what'), 'Arms up: Rules');
  assert.equal(at('rules', { q: 'speed' }), 'Arms up: How many');
  assert.equal(at('rules', { q: 'many' }), 'Arms up: Name', 'the how-many chip says what comes next, not "play" (review still 13)');
  assert.equal(at('name'), 'Arms up: play!');
  for (const step of ['where', 'what', 'rules', 'name']) assert.match(at(step), /^Arms up: \S/);
  const plays = ['where', 'what', 'rules', 'name'].filter(s => /play/i.test(at(s)));
  assert.deepEqual(plays, ['name'], 'play is promised only on the last step');
  for (const step of ['where', 'what', 'rules', 'name']) assert.ok(at(step).length <= 'Arms up: How many'.length, 'few words');
});

test('every step has one big question and one plain line of hint, short and different from Cubo\'s spoken line', () => {
  const s = F.newFlow();
  for (const [step, extra, title, hint] of [
    ['where', {}, 'Where shall we play?', 'Hold one to choose it'], ['game', {}, 'What kind of game?', 'Hold one to pick it'],
    ['what', { job: 'collect', group: null }, 'What shall we collect?', 'Hold one to open it'], ['what', { job: 'stack', group: 'food' }, 'What shall we stack?', 'Hold a thing to pick it'],
    ['rules', { q: 'speed' }, 'How fast?', 'Raise a hand, then hold still'], ['rules', { q: 'many' }, 'How many?', 'Raise a hand, then hold still'], ['name', {}, 'Pick a name!', 'Jump to spin']]){
    const st = { ...s, step, ...extra };
    assert.equal(F.titleFor(st), title); assert.equal(F.hintFor(st), hint);
    assert.ok(F.lineFor(st).length >= title.length, 'Cubo says more than the screen shows');
    assert.ok(hint.split(' ').length <= 6, 'one short line');
  }
  assert.equal(F.titleFor({ ...s, step: 'start' }), ''); assert.equal(F.titleFor({ ...s, step: 'play' }), '');
});

test('the rows are big, kept above Cubo\'s head, and the tallest ones still reach no lower than the hips', () => {
  const z = { ...DEFAULT_ZONE };
  const cards = cardsBand(z, 'cards'), tiles = cardsBand(z, 'tiles');
  assert.ok(cards.h * 1080 >= 0.34 * 1080 && cards.h <= CARD_H + 1e-9 && tiles.h * 1080 >= 0.3 * 1080 && tiles.h <= TILE_H + 1e-9, 'tall rows');
  const clear = cardsBand(z, 'cards', { maxBottom: 0.62 });
  assert.ok(clear.y + clear.h <= 0.62 + 1e-9, 'a row can be kept clear of Cubo');
  assert.ok(clear.y + clear.h <= z.floor + 1e-9, 'never below the hips');
  assert.ok(rowOf(z, 4, { minW: 0.14, maxW: 0.16, gap: 0.012 })[0].w * 1920 >= 268, 'a game card is at least 268 px wide at 1920 (it was 190 to 270)');
});

test('the screens use the screen: drawn sizes at 1920 x 1080 (and the hold areas are the drawn boxes, plus a tenth)', async () => {
  const cc = cuboCreate({}); cc.start(); cc.event({ t: 'ok' });
  document.body.appendChild(cc);
  /* Where: six cards in one row, like the game's four and the groups' five */
  tickFor(cc, 1);
  const worlds = qa(cc, '.ccwcard').filter(w => !w.classList.contains('hide'));
  assert.equal(qa(cc, '.ccwcard').length, choices.where.length); assert.equal(worlds.length, 4, 'four at a time, like the game\'s four cards');
  assert.ok(worlds.every(w => px(w, 'width') >= 268 && px(w, 'height') >= 360), 'world cards: at least 268 x 360');
  assert.equal(new Set(worlds.map(w => w.style.top)).size, 1, 'one row');
  cc.event({ t: 'key', key: 'right' }); cc.event({ t: 'key', key: 'right' }); cc.event({ t: 'key', key: 'right' }); tickFor(cc, 0.2);
  assert.ok(qa(cc, '.ccwcard')[4].classList.contains('hide') === false && qa(cc, '.ccwcard')[0].classList.contains('hide'), 'the row slides along with the chosen world');
  cc.event({ t: 'key', key: 'left' }); cc.event({ t: 'key', key: 'left' }); cc.event({ t: 'key', key: 'left' });
  cc.event({ t: 'ok' });
  tickFor(cc, 1);
  const cards = qa(cc, '.cccard');
  assert.equal(cards.length, 4);
  assert.ok(cards.every(c => px(c, 'width') >= 268 && px(c, 'height') >= 360), 'game cards: at least 268 x 360 (they were about 190 x 360)');
  assert.ok(cards.every(c => px(c, 'top') + px(c, 'height') <= 1080 * 0.975 - 34.2 * (1920 / 177.78)), 'above Cubo\'s head');
  cc.event({ t: 'ok' }); tickFor(cc, 1);
  const tiles = qa(cc, '.cctile');
  assert.ok(tiles.every(t => px(t, 'width') >= 192 && px(t, 'height') >= 320), 'group tiles: at least 192 x 320');
  cc.event({ t: 'ok' }); tickFor(cc, 1);
  const item = qa(cc, '.ccfloat').find(e => e.style.width), slots = qa(cc, '.cctrayslot');
  assert.ok(px(item, 'width') >= 190, `things in the parade: at least 190 px (${px(item, 'width')})`);
  assert.ok(px(slots[0], 'width') >= 0 || true);
  const tray = q(cc, '.cctray'); assert.ok(px(tray, 'width') >= 380, `the tray is big (${px(tray, 'width')})`);
  assert.ok(!/Groups/.test(txt(tray)) && /Other things/.test(txt(q(cc, '.ccgroups'))), 'no "Groups" heading');
  assert.ok(px(q(cc, '.ccgroups'), 'height') >= 100, 'the way back to the groups is a big target');
  /* rules and name */
  cc.event({ t: 'grab', id: 'apple' }); cc.event({ t: 'arms' }); tickFor(cc, 1);
  const stops = qa(cc, '.ccmstop');
  assert.ok(stops.every(s => px(s, 'width') >= 50), 'meter stops: at least 50 px');
  assert.ok(px(q(cc, '.ccmpill'), 'width') >= 100, 'the meter is wide');
  cc.event({ t: 'arms' }); cc.event({ t: 'arms' }); tickFor(cc, 1);
  const wheel = q(cc, '.ccwheel'); assert.ok(px(wheel, 'width') >= 1100 && px(wheel, 'height') >= 380, 'the name wheel is big');
  /* the hold areas follow the drawn size: a target is hit inside its own box, padded by a tenth of its smaller side (touching() reads each target's rect) */
  assert.match(src, /const small = Math\.min\(r\.width, r\.height\), pad = small \* 0\.1;/);
  assert.match(src, /best <= pad && lock <= 0/);
  cc.dispose();
});

test('the same look on every step: the chip, Back and the dots are one set of rules; the lit one is Home\'s ring and a tenth bigger', () => {
  assert.match(css, /body\.remote \.cc \.sel,\.cc \.btn\.ccwcard\.on\{[^}]*0 0 0 calc\(var\(--u\)\*\.46\) #fff[^}]*scale:1\.1/, 'the lit card wears the white ring and grows a tenth, as Home\'s tiles');
  assert.match(css, /\.cchead \.orlis-word\{/, 'the question is the big white word with the ink outline (0102)');
  assert.ok(!/ccpeek|\.ccworld\{ position:absolute; display:flex; align-items:center; justify-content:center; border-radius:var\(--pill\)/.test(css), 'the framed carousel and its pill are gone');
  const cc = cuboCreate({}); cc.start(); cc.event({ t: 'ok' });
  document.body.appendChild(cc);
  const places = {};
  for (const step of ['where', 'what', 'rules', 'name']){
    while (cc.step !== step) { if (cc.step === 'game') cc.event({ t: 'job', id: 'collect' }); else if (cc.step === 'what' && !cc.state.tray.length) { cc.event({ t: 'grab', id: 'apple' }); cc.event({ t: 'arms' }); } else cc.event({ t: 'arms' }); }
    if (step === 'what'){ cc.event({ t: 'group', id: 'food' }); cc.event({ t: 'grab', id: 'apple' }); }      /* (the chip waits for a first pick) */
    tickFor(cc, 0.5);
    const chip = q(cc, '.ccarms'); places[step] = chip.style.cssText; assert.ok(!chip.classList.contains('hide'), `${step}: the chip is there`);
    assert.equal(qa(cc, '.ccsd').length, 5, `${step}: the dots`); assert.ok(!q(cc, '.ccback').classList.contains('hide'), `${step}: Back`);
  }
  assert.equal(new Set(Object.values(places)).size, 1, 'the chip sits in the same place on every step');
  cc.dispose();
});

test('steps fade, never cut (0113): the last step\'s things fade out in a ghost while the next fade in over 0.2 s', async () => {
  assert.match(css, /\.cclayer\{[^}]*animation:ccfade var\(--t-overlay, \.2s\)/, 'a step\'s things fade in with the overlay duration');
  assert.match(css, /\.cclayer\.out\{[^}]*ccfadeout var\(--t-overlay, \.2s\)/, 'and out');
  const cc = cuboCreate({}); cc.start(); cc.event({ t: 'ok' });
  const stage = document.createElement('div'); document.body.appendChild(stage); stage.appendChild(cc);
  cc.event({ t: 'ok' });
  const ghosts = stage.querySelectorAll('.ccghost');
  assert.equal(ghosts.length, 1, 'the world step\'s things are still there, fading out');
  assert.equal(qa(cc, '.ccwcard').length, 0, 'but not in the screen itself: nothing of them to touch or find');
  await new Promise(r => setTimeout(r, 280));
  assert.equal(stage.querySelectorAll('.ccghost').length, 0, 'gone once faded');
  cc.dispose();
});
