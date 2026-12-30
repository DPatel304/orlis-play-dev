/* The weekly gifts are hidden (decision 0109, FLAGS.GIFTS = false): no gifts row on Home, no present in a round, no unwrap, no gift calls to the server, and the wardrobe (Customise Cubo) shows only the
   colour row. The code stays; test/gifts-family.test.mjs turns the flag on and tests the gifts themselves. Here the flag stays off, whatever the server and the family's wardrobe hold. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
El.prototype.click = function(){ this.dispatchEvent({ type: 'click' }); };
globalThis.requestAnimationFrame = () => 0;
globalThis.innerHeight = 1080; globalThis.innerWidth = 1920;
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };

const { FLAGS } = await import('../src/flags.js');
const { account } = await import('../src/services/account.js');
const gifts = await import('../src/services/gifts.js');
const { week } = await import('../src/services/week.js');
const { crew } = await import('../src/toolbox/crew.js');
const { menu, hooks } = await import('../src/ui/menu/home.js');
const { openWardrobe } = await import('../src/ui/profiles/wardrobe.js');
const { openProfileSheet } = await import('../src/ui/profiles/settings.js');
hooks.world = (g) => `world:${g.id}`;
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);

const FAMILY = [{ id: 'pM', accountId: 'a1', name: 'Mum', wear: {} }, { id: 'pK', accountId: 'a1', name: 'Mia', wear: {} }];
const G = [
  { n: 1, item: 'party-hat', slot: 'hat', game: 'pop-party', opened: false },
  { n: 2, item: 'star-glasses', slot: 'face', game: 'beat-bounce', opened: false },
  { n: 3, item: 'scarf', slot: 'neck', game: null, opened: false }
];
const fresh = (extra = {}) => {
  account.state = { token: 't', server: { url: 'http://x' }, account: { id: 'a1', role: 'owner', email: 'mum@example.com' }, household: { id: 'h', name: 'The Patels', wardrobe: ['party-hat', 'cape'] }, profiles: FAMILY.map(p => ({ ...p })), current: 'pK', ...extra };
  gifts.gifts.week = { week: '2026-11-30', gifts: G.map(g => ({ ...g })), wardrobe: [] };
  week.gifts = gifts.gifts.week;
  crew.profiles = account.state.profiles;
};
const calls = [];
account.call = async (method, path, body) => { calls.push([method, path, body]); return { ok: true }; };
const giftCalls = () => calls.filter(([, path]) => /gift|wardrobe/.test(path));
function build(){
  const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
  const page = menu({ onPlay(){}, onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, all(){}, create(){} } });
  return { ui, page, s: q(ui, '.home') };
}

test('the flag is off by default', () => {
  assert.equal(FLAGS.GIFTS, false);
});

test('Home has no gifts row and no present, even with the week\'s gifts unopened', () => {
  fresh(); week.store = { games: [], featured: [], featuredSlots: [] };
  const { page, s } = build();
  assert.ok(!page.rows.some(r => r.id === 'gifts'), 'no gifts row');
  assert.equal(qa(s, '.htile.gift').length, 0); assert.equal(qa(s, '.gpres').length, 0);
  page.leave(); week.store = null;
});

test('no present in any round, no unwrap: presentFor, unlock and the wardrobe are empty-handed', async () => {
  fresh();
  for (const id of ['pop-party', 'beat-bounce', 'rocket-race']) assert.equal(gifts.presentFor(id), null, id);
  calls.length = 0;
  assert.equal(await gifts.unlock('party-hat'), false, 'an item is never unlocked');
  assert.deepEqual(gifts.wardrobe(), [], 'the wardrobe holds nothing while hidden');
  assert.deepEqual(giftCalls(), [], 'no gift call to the server');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('const gift = FLAGS.GIFTS && !game.passive'), 'the shell makes no present for a round');
});

test('no gift calls to the server: the weekly refresh does not ask for them, and waiting unlocks are not sent', async () => {
  fresh({ pending: { unlocks: ['party-hat'], wear: { pK: { hat: 'party-hat' } } } });
  calls.length = 0; week.at = 0;
  const w = globalThis.window || globalThis, had = w.__TAURI__; w.__TAURI__ = { core: {} };      /* (in the app, so the week really asks the server) */
  let r; try { r = await week.refresh({ force: true }); } finally { if (had === undefined) delete w.__TAURI__; else w.__TAURI__ = had; }
  assert.ok(calls.some(([, p]) => p === '/api/store'), 'the refresh did reach the server (for the Store)');
  assert.ok(!calls.some(([, p]) => p === '/api/gifts'), 'GET /api/gifts is not called');
  assert.deepEqual(giftCalls(), [], 'nothing about gifts or the wardrobe goes up');
  assert.deepEqual(account.state.pending.unlocks, ['party-hat'], 'what waits is kept for when the gifts come back');
});

test('the wardrobe shows only the colour row: five swatches, no accessory tiles, no wrapped boxes', () => {
  fresh();
  resetDom(); El.prototype.getContext = () => null;
  const layer = openWardrobe({ profile: account.state.profiles[1] });
  assert.equal(qa(layer, '.wdsw').length, 5, 'the five colours');
  assert.equal(qa(layer, '.wdtile').length, 0, 'no accessory tiles'); assert.equal(qa(layer, '.wdbox').length, 0, 'no boxes');
  assert.equal(layer.__wardrobe.tiles.length, 0);
  assert.equal(layer.__wardrobe.litColour, layer.__wardrobe.colour, 'the light starts on Cubo\'s colour');
  layer.__wardrobe.close();
});

test('Cubo\'s face still opens Customise Cubo for the colour', () => {
  fresh(); account.state.account.role = 'player';
  const ui = resetDom(); El.prototype.getContext = () => null;
  const sheet = openProfileSheet({ onRecalibrate(){}, onWho(){}, onClosed(){} });
  const face = q(sheet, '.hsface-btn'); assert.ok(face, 'the face is a button');
  face.dispatchEvent({ type: 'pick' });
  const w = q(ui, '.wardrobe'); assert.ok(w, 'the wardrobe is open'); assert.equal(qa(w, '.wdsw').length, 5);
  w.__wardrobe.close();
});
