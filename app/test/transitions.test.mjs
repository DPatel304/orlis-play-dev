/* One standard for every screen and menu change (owner, 2026-12-06; toolbox/transition.js, docs/transition-audit):
   pages crossfade 0.3 s, overlays fade in AND out 0.2 s, the lengths live in one place, Escape closes the top overlay and returns to the one it came from,
   and the operating system's reduced-motion setting keeps the fades. The look itself is measured in the real app by tools/transition-audit-shots.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
El.prototype.replaceChildren ??= function(...n){ while (this.children.length) this.children[0].remove(); this.append(...n); };
El.prototype.click ??= function(){ this.dispatchEvent(new CustomEvent('pick')); };
globalThis.requestAnimationFrame = () => 0;
globalThis.innerHeight = 1080; globalThis.innerWidth = 1920;
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };

const { PAGE_S, OVERLAY_S, PAGE_MS, OVERLAY_MS, fadeOutLayer, placeOver } = await import('../src/toolbox/transition.js');
const { screen } = await import('../src/toolbox/page.js');
const { remote } = await import('../src/toolbox/remote.js');
const { openTrustedPhones } = await import('../src/ui/profiles/trusted-phones.js');
const { openSpeedCheck } = await import('../src/ui/profiles/speedcheck-screen.js');
const { openTuning } = await import('../src/ui/profiles/tuning-screen.js');
const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const back = () => remote.key({ key: 'Escape', preventDefault(){}, target: null });

test('the two lengths live in one place: transition.js and the CSS custom properties say the same, and nothing else names a length', () => {
  const css = read('style.css');
  const page = /--t-page:\s*([\d.]+)s/.exec(css), over = /--t-overlay:\s*([\d.]+)s/.exec(css);
  assert.ok(page && over, 'style.css declares --t-page and --t-overlay');
  assert.equal(+page[1], PAGE_S); assert.equal(+over[1], OVERLAY_S);
  assert.equal(PAGE_MS, 300); assert.equal(OVERLAY_MS, 200);
  /* the page crossfade, the held page, the overlay in and out, the pop-ups and the toast all use them */
  assert.ok(/#ui > \.screen\.ghost\{[^}]*animation:pageout var\(--t-page\)/.test(css), 'the old page fades out over --t-page');
  assert.ok(/#ui\.paging > \.screen:not\(\.ghost\)\{[^}]*animation-duration:var\(--t-page\)/.test(css), 'the new page fades in over --t-page');
  assert.ok(/#ui > \.screen\{ animation:screenin var\(--t-overlay\)/.test(css), 'an overlay fades in over --t-overlay');
  assert.ok(/#ui > \.screen\.out\{[^}]*animation:screenout var\(--t-overlay\)/.test(css), 'and out over --t-overlay');
  assert.ok(/\.toast\.out\{ animation:toastout var\(--t-overlay\)/.test(css) && /animation:toastin var\(--t-overlay\)/.test(css), 'toasts');
  const main = read('main.js');
  assert.ok(/PAGE_MS/.test(main) && /OVERLAY_S/.test(main), 'main.js takes the lengths from transition.js');
  assert.ok(!/ghosts\.forEach\(g => g\.remove\(\)[^;]*\}, (3|4)\d\d\)/.test(main), 'no hard-coded page length in go()');
  /* the profile sheet's old 0.18 s is gone */
  assert.ok(!/\.18s/.test(read('ui/menu/home.css')), 'no 0.18 s sheet fade any more');
});

test('closing an overlay is animated: it stays, fading out, for the overlay length, then goes; a second close does nothing', async () => {
  const ui = resetDom();
  const layer = screen('dim');
  let done = 0;
  assert.equal(fadeOutLayer(layer, () => done++), true);
  assert.ok(layer.isConnected && layer.classList.contains('out'), 'still there, fading (not removed at once)');
  assert.equal(fadeOutLayer(layer, () => done++), false, 'a second close does nothing');
  await sleep(OVERLAY_MS / 2); assert.ok(layer.isConnected, 'still fading half way');
  await sleep(OVERLAY_MS / 2 + 60);
  assert.ok(!layer.isConnected && done === 1, 'gone when the fade is over');
  assert.equal(ui.children.length, 0);
});

test('a sub-page replaces the page under it, and closing it brings that one back', async () => {
  resetDom();
  const under = screen('dim setscreen'), top = screen('dim');
  placeOver(top, under);
  assert.ok(under.classList.contains('under'), 'the page it replaces fades out under it');
  fadeOutLayer(top);
  assert.ok(!under.classList.contains('under'), 'and fades back as the top one closes');
  await sleep(OVERLAY_MS + 60);
  assert.ok(under.isConnected && !top.isConnected);
});

test('Escape closes Trusted phones, Tuning and Speed check, each back to Settings (never to Home, never a cut)', async () => {
  for (const [name, open] of [['Trusted phones', (u) => openTrustedPhones({ under: u, trust: { list: () => [], remove(){} } })], ['Tuning', (u) => openTuning({ under: u })], ['Speed check', (u) => openSpeedCheck({ under: u })]]){
    keyHandlers.length = 0; resetDom(); El.prototype.getContext = () => null;
    const settings = screen('dim setscreen setsheet');
    const sub = open(settings);
    assert.ok(sub && sub.isConnected, name + ' opens');
    assert.ok(settings.classList.contains('under'), name + ' replaces Settings');
    assert.equal(remote.layer(), sub, name + ' is what Back acts on');
    assert.ok(back(), name + ': Escape is handled');
    assert.ok(sub.classList.contains('out') && sub.isConnected, name + ' fades out');
    assert.ok(!settings.classList.contains('under'), name + ': Settings comes back');
    assert.equal(remote.layer(), settings, name + ': Back now acts on Settings');
    await sleep(OVERLAY_MS + 60);
    assert.ok(!sub.isConnected && settings.isConnected, name + ' is gone, Settings stays');
  }
});

test('the operating system\'s reduced-motion setting keeps the crossfades: it never turns a fade into a cut or removes the held page', () => {
  const css = readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.css')).map(read).join('\n');
  const blocks = []; const re = /@media \(prefers-reduced-motion:\s*reduce\)\s*\{/g; let m;
  while ((m = re.exec(css))){ let d = 1, i = re.lastIndex; while (d && i < css.length){ if (css[i] === '{') d++; else if (css[i] === '}') d--; i++; } blocks.push(css.slice(re.lastIndex, i)); }
  assert.ok(blocks.length > 3);
  const all = blocks.join('\n');
  assert.ok(!/\.ghost\s*\{[^}]*display:none/.test(all), 'the old page is not removed (it was: the paper flash)');
  assert.ok(!/\.ghost[^{]*\{[^}]*animation:none/.test(all) && !/\.paging[^{]*\{[^}]*animation:none/.test(all), 'the page fade is not switched off');
  assert.ok(!/\.hsheetwrap[^{]*\{[^}]*animation:none/.test(all), 'the sheet still fades');
  assert.ok(/@keyframes popin\{ from\{ opacity:0 \} to\{ opacity:1 \} \}/.test(all), 'pop-ups keep their fade and lose their scale');
  assert.ok(/@keyframes toastin\{ from\{ opacity:0; transform:translate\(-50%, 0\)/.test(all), 'the toast keeps its fade and loses its slide');
  /* nothing in the page change or the overlays asks the operating system (only Calmer motion and the launch have their own say, 0095) */
  const main = read('main.js'), go = main.slice(main.indexOf('function go(next, build)'), main.indexOf('/* The results stage (0088) hides'));
  assert.ok(!/reduced\(|matchMedia|calmerMotion/.test(go), 'go() has one behaviour');
  assert.ok(!/reduced\(\)/.test(read('toolbox/transition.js') + read('ui/profiles/settings.js')), 'the overlays do not branch on it');
});
