/* Cubo's Create on a TV (0242; the review in docs/create-review): big targets, one look, and the views fading rather than cutting (0113).
   The flow's words are create/cubo-flow.js; the sizes are ui/create/cubo-create.js layout(). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
globalThis.innerWidth = 1920; globalThis.innerHeight = 1080;

const { choices } = await import('../src/create/recipe.js');
const { cuboCreate } = await import('../src/ui/create/cubo-create.js');
const css = readFileSync(new URL('../src/ui/create/cubo.css', import.meta.url), 'utf8');
const src = readFileSync(new URL('../src/ui/create/cubo-create.js', import.meta.url), 'utf8');
const qa = (root, sel) => root.querySelectorAll(sel);
const px = (el, k) => parseFloat(el.style[k]);
const tickFor = (cc, secs, dt = 1 / 30) => { for (let t = 0; t < secs - 1e-9; t += dt) cc.tick(dt); };

test('everything is big on a TV, at 1920 x 1080: cards, the round buttons, the titles; and a hold area is the drawn box plus a tenth', () => {
  const cc = cuboCreate({}); cc.start(); cc.event({ t: 'ok' }); document.body.appendChild(cc);
  const big = (sel, n, w, h) => { tickFor(cc, 0.5); const all = qa(cc, sel); assert.equal(all.length, n, sel); for (const e of all) assert.ok(px(e, 'width') >= w && px(e, 'height') >= h, `${e.getAttribute('data-t')}: ${px(e, 'width')} x ${px(e, 'height')}`); };
  big('.cccard', 4, 280, 250); big('.ccplay', 1, 230, 230);
  cc.event({ t: 'open', id: 'place' }); big('.cccard', choices.where.length, 230, 250); cc.event({ t: 'back' });
  cc.event({ t: 'open', id: 'things' }); big('.cccard', 5, 230, 250); cc.event({ t: 'group', id: 'food' }); big('.cccard', 4, 280, 250); big('.ccround', 2, 190, 190); cc.event({ t: 'done' });
  cc.event({ t: 'go' }); big('.cctitlecard', 3, 320, 360);
  assert.ok(qa(cc, '.cctitlecard').every(t => px(t, 'top') + px(t, 'height') <= 1080 * 0.625 + 1), 'above Cubo’s head');
  assert.match(src, /const small = Math\.min\(r\.width, r\.height\), pad = small \* 0\.1;/); assert.match(src, /best <= pad && lock <= 0/);
  cc.dispose();
});

test('the lit one is Home\'s white ring and a little bigger; the question is the big white word with the ink outline (0102)', () => {
  assert.match(css, /body\.remote \.cc \.btn\.sel\{[^}]*0 0 0 calc\(var\(--u\)\*\.7\) #fff[^}]*scale:1\.08/);
  assert.match(css, /\.cchead \.orlis-word\{/);
  assert.ok(!/arms ?up/i.test(css + src), 'nothing of the old Arms up bubble (0242)');
});

test('steps fade, never cut (0113): the last step\'s things fade out in a ghost while the next fade in over 0.2 s', async () => {
  assert.match(css, /\.cclayer\{[^}]*animation:ccfade var\(--t-overlay, \.2s\)/, 'a step\'s things fade in with the overlay duration');
  assert.match(css, /\.cclayer\.out\{[^}]*ccfadeout var\(--t-overlay, \.2s\)/, 'and out');
  const cc = cuboCreate({}); cc.start(); cc.event({ t: 'ok' });
  const stage = document.createElement('div'); document.body.appendChild(stage); stage.appendChild(cc);
  cc.event({ t: 'open', id: 'place' });
  const ghosts = stage.querySelectorAll('.ccghost');
  assert.equal(ghosts.length, 1, 'the four cards are still there, fading out');
  assert.ok(!qa(cc, '.cccard').some(e => e.getAttribute('data-t') === 'speed'), 'but not in the screen itself: nothing of them to touch or find');
  await new Promise(r => setTimeout(r, 280));
  assert.equal(stage.querySelectorAll('.ccghost').length, 0, 'gone once faded');
  cc.dispose();
});
