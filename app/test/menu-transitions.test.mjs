/* The owner's menu and transition fixes (2026-12-05): the hamburger (profile) menu has no "Games on this TV" and no "Sign out" (Sign out is in the profile sheet of account.js),
   Settings has Trusted phones under Testing, the profile sheet fades out as it fades in, and Home / Discover / All games cross-fade with no white frame between them.
   The white flash itself is measured in the real app by tools/menu-transition-shots.mjs (headless Chromium video, dpr 1 and 2); these tests keep its causes from coming back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
globalThis.innerHeight = 1080; globalThis.innerWidth = 1920;
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };
const press = (key) => { let stopped = false; const e = { key, preventDefault(){}, stopPropagation(){}, stopImmediatePropagation(){ stopped = true; }, target: null }; for (const fn of [...keyHandlers]){ fn(e); if (stopped) break; } };

const { account } = await import('../src/ui/account.js');
const { openProfileSheet } = await import('../src/ui/menu.js');
const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const html = (el) => String(el._html != null ? el._html : el._text);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const labelOf = (b) => (/<span>([^<]*)<\/span>/.exec(html(b)) || [])[1];

const as = (role, fn) => {
  const was = account.state;
  account.state = { token: 't', server: { url: 'http://x' }, account: { id: 'a1', role, email: 'mum@example.com' }, profiles: [{ id: 'pM', accountId: 'a1', name: 'Mum' }], current: 'pM' };
  try { return fn(); } finally { account.state = was; }
};

test('the profile sheet: Profile and Settings only (no Games on this TV, no Sign out), for the owner too', () => {
  for (const role of ['owner', 'member']){
    as(role, () => {
      const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
      openProfileSheet({});
      const labels = qa(ui, '.sheetitem').map(labelOf);
      assert.ok(labels.includes('Settings'));
      assert.ok(!labels.includes('Games on this TV') && !labels.includes('Sign out'), `${role}: ${labels}`);
    });
  }
  /* Sign out is still where the profile sheet of account.js keeps it */
  assert.ok(read('ui/account.js').includes("'Sign out'"), 'Sign out stays in Profile (account.js)');
});

test('Settings: Trusted phones is a row under Testing (no Phones group any more) and still opens its list', () => {
  as('owner', () => {
    const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
    const sheet = openProfileSheet({});
    qa(sheet, '.sheetitem').find(b => labelOf(b) === 'Settings').dispatchEvent(new CustomEvent('pick'));
    const card = q(ui, '.setcard');
    const flow = card.children.filter(c => /setgroup|setrow/.test(c.className)).map(c => (/setgroup/.test(c.className) ? '#' + txt(c) : txt(q(c, '.setname'))));
    assert.ok(!flow.includes('#Phones'), 'no Phones group');
    const at = flow.indexOf('#Testing');
    assert.ok(at >= 0, 'a Testing group: ' + flow);
    assert.equal(flow[at + 1], 'Trusted phones', 'its first row: ' + flow);
    const row = card.children.find(c => /setrow/.test(c.className) && /Trusted phones/.test(txt(c)));
    assert.ok(/See the list/.test(txt(row)), 'with its button (it opens trusted-phones.js; menu.js wires openTrustedPhones to it)');
    assert.ok(/openTrustedPhones\(\{ under: s \}\)/.test(read("ui/menu.js")));
  });
});

test('the profile sheet fades out on Escape, on a click outside and when a row is picked (it faded in: 0.2 s every way)', async () => {
  await as('owner', async () => {
    const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
    let closed = 0;
    const sheet = openProfileSheet({ onClosed: () => closed++ });
    press('Escape');
    assert.ok(sheet.classList.contains('out'), 'fading out, still there under the veil');
    assert.equal(closed, 1, 'Home is told at once');
    press('Escape'); assert.equal(closed, 1, 'a second press does nothing');
    await sleep(260);
    assert.ok(!sheet.isConnected, 'gone when the fade is over');

    const sheet2 = openProfileSheet({ onClosed: () => closed++ });
    sheet2.dispatchEvent(Object.assign(new CustomEvent('pointerdown'), { target: sheet2 }));
    assert.ok(sheet2.classList.contains('out'), 'a click outside fades it too');
    await sleep(260);
    const sheet3 = openProfileSheet({ onClosed: () => closed++ });
    qa(sheet3, '.sheetitem').find(b => labelOf(b) === 'Settings').dispatchEvent(new CustomEvent('pick'));
    assert.ok(sheet3.classList.contains('out'), 'picking a row fades the sheet as the next screen fades in (no cut)');
    await sleep(260);
    assert.ok(!sheet3.isConnected, 'and it is gone when the fade is over');
    qa(ui, '.setscreen').forEach(e => e.remove());
  });
});

test('the page change CSS: the ghost and the new page keep their animations (no restart from nothing = no white flash)', () => {
  const css = read('style.css'), main = read('main.js'), home = read('clean-home.css');
  /* `#ui > .screen{ animation:screenin }` has an id: a rule meant to beat it needs one too */
  assert.ok(/#ui > \.screen\.ghost\{[^}]*animation:pageout/.test(css), 'the ghost fades OUT (its rule must out-rank #ui > .screen)');
  assert.ok(/#ui > \.screen\.ghost\.hold\{[^}]*animation:none[^}]*opacity:1/.test(css), 'a held dark page stays whole under the next one');
  assert.ok(!/animation:\s*pagein/.test(css), 'the new page keeps screenin while paging (a new animation name starts it again from nothing when .paging comes off)');
  assert.ok(/#ui\.paging > \.screen:not\(\.ghost\)\{\s*animation-duration:/.test(css), 'paging only changes its length');
  assert.ok(!/(^|\n)\.screen\.ghost\{/.test(css), 'no bare .screen.ghost animation rule: #ui > .screen would beat it');
  /* every full page holds the old page until the new one is whole (Home, Discover, All games, Create, Profile out of ...) */
  assert.ok(/PAGES = new Set\(\['menu', 'store', 'all', 'create', 'pro', 'who', 'calibrate'\]\)/.test(main) && /held \? \['hold'\]/.test(main), 'go() holds the pages');
  /* the sheet's own card fade-out, and the reduced-motion setting keeps the fade (it takes away the rise only) */
  assert.ok(/#ui > \.screen\.dim\.hsheetwrap\.out \.hsheet\{[^}]*animation:hscardout/.test(home));
  assert.ok(/prefers-reduced-motion: reduce\)\{[^}]*hsheetwrap[^}]*animation-name:screenin/.test(home));
});

test('Settings: the Testing group (Trusted phones and the rest) is shown to the owner only (owner, 2026-12-06)', () => {
  for (const role of ['member']){
    as(role, () => {
      const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
      const sheet = openProfileSheet({});
      const settings = qa(sheet, '.sheetitem').find(b => labelOf(b) === 'Settings');
      if (!settings) return;                       /* (a profile with no Settings sees no Testing either) */
      settings.dispatchEvent(new CustomEvent('pick'));
      const card = q(ui, '.setcard');
      const flow = card.children.filter(c => /setgroup|setrow/.test(c.className)).map(c => (/setgroup/.test(c.className) ? '#' + txt(c) : txt(q(c, '.setname'))));
      assert.ok(!flow.includes('#Testing') && !flow.includes('Trusted phones'), `${role}: ${flow}`);
    });
  }
});
