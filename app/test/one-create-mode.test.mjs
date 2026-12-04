/* One way to make a game (decision 0099): the picture maker, for everyone - children too - with Create Pro and "Request a game" hidden behind flags
   (flags.js), and a grown-up's switch "Can make games" on each child's profile. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
El.prototype.focus = El.prototype.select = () => {};

const { FLAGS } = await import('../src/flags.js');
const { appMode, MODES } = await import('../src/ui/mode.js');
const { account } = await import('../src/ui/account.js');
const { creations } = await import('../src/create/creations.js');
const { createPage } = await import('../src/ui/create.js');
const { editProfile } = await import('../src/ui/kid-editor.js');
const { nameWheel } = await import('../src/create/cubo-flow.js');
const { defaultPicks, isGoodName } = await import('../src/create/recipe.js');
const { badWords } = await import('../kit/creator/words.js');
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const pickEl = (el) => el.dispatchEvent(new CustomEvent('pick'));

const MUM = { id: 'p1', accountId: 'a', name: 'Mum' }, LEO = { id: 'p2', accountId: 'a', name: 'Leo' };
const signedIn = (profiles, current, role = 'player') => { account.state = { token: 't', account: { id: 'a', role }, household: { id: 'h1', name: 'The Lees' }, profiles, current }; creations.reset(); };
const signedOut = () => { account.state = null; creations.reset(); };
const flag = (over, fn) => { const was = { ...FLAGS }; Object.assign(FLAGS, over); try { return fn(); } finally { Object.assign(FLAGS, was); } };
const page = (opts = {}) => { const ui = resetDom(); El.prototype.getContext = () => null; const scene = createPage({ nav: { home(){}, create(){} }, onPlay(){}, ...opts }); return { ui, scene }; };

test('the flags: Create Pro and Request a game are off, in one place', () => {
  assert.deepEqual({ ...FLAGS }, { CREATE_PRO: false, REQUEST_A_GAME: false, GIFTS: false });
});

test('Create Pro off: the Creator app mode, its switch and its page are out of reach', () => {
  window.ORLIS_MODE = 'creator';
  try {
    assert.equal(appMode.get(), 'player', 'a build told "creator" is still the Player app');
    assert.equal(appMode.creator(), false);
    assert.deepEqual(appMode.tabs(), MODES.player);
    assert.equal(appMode.canSwitch(), false, 'no Mode switch in Settings');
    appMode.set('creator');
    assert.equal(appMode.get(), 'player', 'a switch that is somehow asked for does nothing');
  } finally { delete window.ORLIS_MODE; }
  signedIn([MUM, LEO], 'p1');
  const { ui } = page({ pro: true });
  assert.ok(!/Create Pro|Claude Code|Dev Kit/i.test(txt(ui)), 'createPage({ pro: true }) is the picture maker, not Create Pro');
  assert.equal(qa(ui, '.chero').length, 1, 'the picture maker\'s start');
  signedOut();
});

test('Create Pro on: everything still works (the flag only hides it)', () => {
  flag({ CREATE_PRO: true }, () => {
    assert.equal(appMode.canSwitch(), true, 'a testing build can switch again');
    window.ORLIS_MODE = 'creator';
    try { assert.equal(appMode.get(), 'creator'); assert.deepEqual(appMode.tabs(), ['create', 'pro']); } finally { delete window.ORLIS_MODE; }
    account.state = { token: 't', account: { id: 'a', role: 'creator', devkit: true }, household: { id: 'h1', name: 'The Lees' }, profiles: [MUM], current: 'p1' };
    const { ui } = page({ pro: true });
    assert.ok(/Create Pro/.test(txt(ui)), 'the Create Pro page is back');
    signedOut();
  });
});

test('no screen in the app leads to Create Pro, Claude Code or the Mode switch while the flag is off', () => {
  const main = read('main.js'), menu = read('ui/menu.js'), acct = read('ui/account.js');
  assert.ok(/function toPro\(\)\{[^\n]*\n[^\n]*\n\s*if \(!FLAGS\.CREATE_PRO\) return toCreate\(\);/.test(main), 'toPro hands anything that asks for it to Create');
  assert.ok(main.includes('...(FLAGS.CREATE_PRO ? { pro: toPro } : {})'), 'the nav has no Pro');
  assert.ok(main.includes('if (FLAGS.CREATE_PRO) watchTests('), 'the TV does not listen for "Test on the TV"');
  assert.ok(main.includes("FLAGS.CREATE_PRO && account.signedIn && !account.isKid && ['creator', 'owner']"), 'the Creator app\'s start page');
  assert.ok(acct.includes('FLAGS.CREATE_PRO && joined && r.account && r.account.devkit'), 'the Connect Claude Code walkthrough on joining');
  assert.ok(menu.includes('appMode.canSwitch()'), 'the Mode row is behind canSwitch, which the flag turns off');
  assert.ok(read('ui/create.js').includes('if (!pro || !FLAGS.CREATE_PRO) return createMakePage'));
  /* only ui/create.js (and the walkthrough on joining) reach the Create Pro pieces */
  const pro = ['create.js', 'connect-claude.js', 'setup.js', 'making.js', 'tv.js', 'creator-kit.js', 'creator-kit.gen.js', 'account.js', 'tvwatch.js'];
  for (const f of readdirSync(new URL('../src/ui/', import.meta.url)).filter(x => x.endsWith('.js') && !pro.includes(x))){
    assert.ok(!/from '\.\/(connect-claude|making|tv|creator-kit)\.js'/.test(read('ui/' + f)), `${f} does not reach the Create Pro pieces`);
  }
  /* "Request a game": nothing in the app calls the requests endpoints (0056 took it out of Create; the flag keeps it out) */
  for (const f of ['main.js', ...readdirSync(new URL('../src/ui/', import.meta.url)).filter(x => x.endsWith('.js')).map(x => 'ui/' + x)]){
    assert.ok(!/\/api\/requests/.test(read(f)), `${f} does not call /api/requests`);
  }
});

test('a child can open the picture maker; so can a grown-up; "Can make games" off closes it for the child only', () => {
  signedIn([MUM, LEO], 'p2');
  assert.equal(account.isKid, true);
  assert.equal(account.canMake, true, 'on by default');
  let { ui } = page();
  assert.equal(qa(ui, '.chero').length, 1, 'a child gets the start: "Make a game"');
  /* off for Leo */
  signedIn([MUM, { ...LEO, canMake: false }], 'p2');
  assert.equal(account.canMake, false);
  ({ ui } = page());
  assert.equal(qa(ui, '.chero').length, 0, 'nothing to start');
  assert.ok(/Making games is off/.test(txt(ui)) && /grown-up/.test(txt(ui)));
  /* the grown-up on the same family is unaffected, even if their own row said off */
  signedIn([{ ...MUM, canMake: false }, { ...LEO, canMake: false }], 'p1');
  assert.equal(account.isKid, false);
  assert.equal(account.canMake, true, 'a grown-up always can');
  ({ ui } = page());
  assert.equal(qa(ui, '.chero').length, 1);
  /* nothing signed in (the browser, the tests): open */
  signedOut();
  assert.equal(account.canMake, true);
  /* a child's turned-off switch also takes "Change it" off their results, and closes the way into Create */
  assert.ok(read('main.js').includes('change: game.made && account.canMake ?'));
  assert.ok(read('main.js').includes("if (!account.canMake) return mode === 'menu' ? undefined : toMenu(false);"));
});

test('nothing a child makes is typed: the picture maker has no text box, and every name is one of Orlis\'s own, through the word filter', () => {
  const src = ['ui/cubo-create.js', 'ui/create-home.js', 'ui/create-page.js'].map(read).join('\n');
  assert.ok(!/<input|<textarea|createElement\('(input|textarea)'\)|contenteditable|prompt\(/i.test(src), 'no way to type into the picture maker');
  const names = nameWheel(defaultPicks());
  assert.ok(names.length >= 6, 'a wheel of names to spin');
  for (const n of names){ assert.ok(isGoodName(n), n); assert.deepEqual(badWords(n), [], n); }
});

test('Profile card: "Can make games" for a child, none for the grown-up\'s own; it is saved with the profile', async () => {
  signedIn([MUM, LEO], 'p1');
  const calls = [];
  const was = account.call;
  account.call = async (method, path, body) => { calls.push([method, path, body]); return {}; };
  try {
    let ui = resetDom(); El.prototype.getContext = () => null;
    editProfile(LEO, { self: false });
    assert.ok(qa(ui, '.canmake').length === 1 && /Can make games/.test(txt(q(ui, '.canmake'))), 'a child: the switch, On to begin with');
    const seg = q(q(ui, '.canmake'), '.seg');
    assert.deepEqual(qa(seg, '.btn').map(b => b.classList.contains('chosen')), [true, false]);
    pickEl(qa(seg, '.btn')[1]);                                           /* Off */
    pickEl(qa(ui, '.btn').find(b => /Save/.test(txt(b))));
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(calls.at(-1), ['PATCH', '/api/profiles/p2', { name: 'Leo', canMake: false }]);
    /* the grown-up's own profile: no switch, and nothing about it is sent */
    ui = resetDom(); El.prototype.getContext = () => null;
    editProfile(MUM, { self: true });
    assert.equal(qa(ui, '.canmake').length, 0);
    pickEl(qa(ui, '.btn').find(b => /Save/.test(txt(b))));
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(calls.at(-1), ['PATCH', '/api/profiles/p1', { name: 'Mum' }]);
    /* a child already switched off shows Off */
    ui = resetDom(); El.prototype.getContext = () => null;
    editProfile({ ...LEO, canMake: false }, { self: false });
    assert.deepEqual(qa(q(q(ui, '.canmake'), '.seg'), '.btn').map(b => b.classList.contains('chosen')), [false, true]);
  } finally { account.call = was; signedOut(); }
});
