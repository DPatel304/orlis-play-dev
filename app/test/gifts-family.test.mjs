/* The weekly gifts as the family lives them (decisions 0106, 0107): the shared wardrobe and what each child wears are kept with the family and brought up to date with the server, and work offline from the
   last sync; Home's gifts row; the wardrobe (Customise Cubo) by remote, keyboard and controller; the unwrap; and the weekly challenges are gone from the screens. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
const press = (key) => { let stopped = false; const e = { key, preventDefault(){}, stopPropagation(){}, stopImmediatePropagation(){ stopped = true; }, target: null }; for (const fn of [...keyHandlers]){ fn(e); if (stopped) break; } };

const { FLAGS } = await import('../src/flags.js');
FLAGS.GIFTS = true;             /* (0109: the gifts are hidden in the app; these tests are about the gifts themselves, so they turn it on for their own process) */
const { account } = await import('../src/services/account.js');
const gifts = await import('../src/services/gifts.js');
const { week } = await import('../src/services/week.js');
const { crew } = await import('../src/toolbox/crew.js');
const { remote } = await import('../src/toolbox/remote.js');
const { menu, hooks } = await import('../src/ui/menu/home.js');
const { openWardrobe, tilesOf, comingCount } = await import('../src/ui/profiles/wardrobe.js');
const { openProfileSheet } = await import('../src/ui/profiles/settings.js');
const { showUnwrap, UNWRAP } = await import('../src/ui/results/unwrap.js');
const { results, resultsStage } = await import('../src/ui/results/results.js');
const { ACCESSORIES } = await import('../src/toolbox/accessories.js');
hooks.world = (g) => `world:${g.id}`;
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const FAMILY = [{ id: 'pM', accountId: 'a1', name: 'Mum', wear: {} }, { id: 'pK', accountId: 'a1', name: 'Mia', wear: {} }];
const G = [
  { n: 1, item: 'party-hat', slot: 'hat', game: 'pop-party', opened: false },
  { n: 2, item: 'star-glasses', slot: 'face', game: 'beat-bounce', opened: false },
  { n: 3, item: 'scarf', slot: 'neck', game: null, opened: false }
];
const fresh = (extra = {}) => {
  account.state = { token: 't', server: { url: 'http://x' }, account: { id: 'a1', role: 'owner', email: 'mum@example.com' }, household: { id: 'h', name: 'The Patels', wardrobe: [] }, profiles: FAMILY.map(p => ({ ...p })), current: 'pK', ...extra };
  gifts.gifts.week = { week: '2026-11-30', gifts: G.map(g => ({ ...g })), wardrobe: [] };
  week.gifts = gifts.gifts.week;
  crew.profiles = account.state.profiles;
};
const calls = [];
let online = true;
account.call = async (method, path, body) => { calls.push([method, path, body]); if (!online){ const e = new Error('asleep'); e.status = 0; throw e; } return { ok: true }; };

test('opening a present puts the item in the family\'s wardrobe at once (shared by every child), tells the server, and the same present cannot be opened twice', async () => {
  fresh(); calls.length = 0;
  assert.deepEqual(gifts.wardrobe(), [], 'each family starts with nothing');
  assert.equal(await gifts.unlock('party-hat', 'pop-party'), true);
  assert.deepEqual(gifts.wardrobe(), ['party-hat'], 'in the wardrobe here at once');
  assert.deepEqual(account.state.household.wardrobe, ['party-hat'], 'kept with the family (account.state)');
  assert.deepEqual(calls.at(-1).slice(0, 2), ['POST', '/api/wardrobe/unlock']); assert.equal(calls.at(-1)[2].item, 'party-hat');
  assert.deepEqual(gifts.left().map(g => g.item), ['star-glasses', 'scarf'], 'the gifts still to open');
  assert.equal(await gifts.unlock('party-hat'), false, 'already opened');
  assert.equal(await gifts.unlock('unicorn-horn'), false, 'not an item');
  /* any child of the family can wear it: it is on the household, not on one profile */
  await gifts.wear('pM', { hat: 'party-hat' }); await gifts.wear('pK', { hat: 'party-hat' });
  assert.deepEqual(gifts.wearOf('pM'), { hat: 'party-hat' }); assert.deepEqual(gifts.wearOf('pK'), { hat: 'party-hat' });
});

test('the present that drops in a round follows the rules: its own game first, any-game only when the game has none of its own; none once all are opened; none when signed out', async () => {
  fresh();
  assert.equal(gifts.presentFor('pop-party').item, 'party-hat'); assert.equal(gifts.presentFor('rocket-race').item, 'scarf');
  await gifts.unlock('party-hat');
  assert.equal(gifts.presentFor('pop-party').item, 'scarf', 'its own is opened: the any-game one may come');
  await gifts.unlock('star-glasses'); await gifts.unlock('scarf');
  assert.equal(gifts.presentFor('pop-party'), null);
  fresh(); account.state.token = null;
  assert.equal(gifts.presentFor('pop-party'), null, 'signed out: no presents');
});

test('what a child wears is kept on their profile, one item for each spot, and the round\'s crew draws it at once', async () => {
  fresh(); calls.length = 0;
  crew.seat[0] = 'pK';
  await gifts.unlock('party-hat'); await gifts.unlock('star-glasses');
  await gifts.wear('pK', { hat: 'party-hat', face: 'star-glasses', neck: 'scarf', hat2: 'x' });
  assert.deepEqual(account.state.profiles.find(p => p.id === 'pK').wear, { hat: 'party-hat', face: 'star-glasses', neck: 'scarf' }, 'stored on that child\'s profile (only real spots)');
  assert.deepEqual(account.state.profiles.find(p => p.id === 'pM').wear, {}, 'not on anyone else');
  const patch = calls.filter(c => c[0] === 'PATCH').at(-1);
  assert.equal(patch[1], '/api/profiles/pK'); assert.deepEqual(patch[2], { wear: { hat: 'party-hat', face: 'star-glasses', neck: 'scarf' } });
  assert.deepEqual(crew.lookOf(0).wear, { hat: 'party-hat', face: 'star-glasses', neck: 'scarf' }, 'the character the games draw wears it');
  assert.equal(crew.lookOf(1).wear, undefined, 'a child the crew cannot tell (a guest) wears nothing');
  assert.equal(crew.lookOf(0).colour, crew.colourNames()[0], 'their band colour is untouched');
  crew.seat.fill(null);
});

test('offline, everything still works from the last sync; what was done waits and goes up when the server is back; the server\'s answer never undoes it meanwhile', async () => {
  fresh(); account.state.household.wardrobe = ['sun-hat']; calls.length = 0; online = false;
  try {
    assert.deepEqual(gifts.wardrobe(), ['sun-hat'], 'the last sync is there with no server');
    await gifts.unlock('party-hat', 'pop-party');
    await gifts.wear('pK', { hat: 'party-hat' });
    assert.deepEqual(gifts.wardrobe(), ['sun-hat', 'party-hat']); assert.deepEqual(gifts.wearOf('pK'), { hat: 'party-hat' });
    assert.deepEqual(account.state.pending, { unlocks: ['party-hat'], wear: { pK: { hat: 'party-hat' } } }, 'kept to send later');
    /* the server answers with what it knows (nothing of this yet): what is waiting is laid over it */
    const me = { account: account.state.account, household: { id: 'h', name: 'The Patels', wardrobe: ['sun-hat'] }, profiles: FAMILY.map(p => ({ ...p })) };
    const wasFetch = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, json: async () => me });
    const was = account.beforeRefresh; account.beforeRefresh = async () => {};      /* (still out of reach: nothing goes up) */
    try { await account.refresh(); } finally { globalThis.fetch = wasFetch; account.beforeRefresh = was; }
    assert.deepEqual(gifts.wardrobe(), ['sun-hat', 'party-hat'], 'what the server has plus what is waiting');
    assert.deepEqual(gifts.wearOf('pK'), { hat: 'party-hat' });
    /* back online: it goes up, in order (the item before it is worn), and nothing waits any more */
    online = true; calls.length = 0;
    await gifts.flushPending();
    assert.deepEqual(calls.map(c => [c[0], c[1]]), [['POST', '/api/wardrobe/unlock'], ['PATCH', '/api/profiles/pK']]);
    assert.equal(account.state.pending, null);
  } finally { online = true; }
});

test('a server that is out of reach leaves the family as it was: refresh changes nothing', async () => {
  fresh(); account.state.household.wardrobe = ['cape']; account.state.profiles[1].wear = { back: 'cape' };
  const wasFetch = globalThis.fetch; globalThis.fetch = async () => { throw new Error('offline'); };
  try { await account.refresh(); } finally { globalThis.fetch = wasFetch; }
  assert.deepEqual(gifts.wardrobe(), ['cape']); assert.deepEqual(gifts.wearOf('pK'), { back: 'cape' });
});

/* ---------- Home ---------- */
function build(extra = {}){
  const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
  const log = [];
  const page = menu({ onPlay: (g) => log.push('play:' + g.id), onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, all: () => log.push('all'), create(){} }, ...extra });
  return { ui, page, log, s: q(ui, '.home') };
}
test('Home: the gifts row is the very top row, with the presents on their games\' covers, and the any-game tile; no title; gone once all three are opened', async () => {
  fresh(); week.store = { games: [{ id: 'beat-bounce', name: 'Beat Bounce', version: '1.0', icon: { cols: ['#f472b6', '#818cf8'] } }], featured: ['beat-bounce'], featuredSlots: [] };
  const { page, s } = build();
  assert.equal(page.rows[0].id, 'gifts'); assert.equal(page.rows[1].id, 'play', 'Play is the next row');
  assert.deepEqual(page.rows[0].items.map(i => [!!i.get, !!i.any, i.g && i.g.id]), [[false, false, 'pop-party'], [true, false, 'beat-bounce'], [false, true, undefined]], 'Pop Party (have it), Beat Bounce (Get), any game');
  assert.equal(qa(s, '.htile.gift').length, 3);
  assert.equal(qa(s, '.gpres').length, 3, 'a present on each');
  assert.ok(qa(s, '.getpill').some(e => /Get/.test(txt(e))), 'a Get on the game not installed');
  assert.equal(qa(s, '.hlab').filter(e => /\S/.test(txt(e))).some(e => /gift|present/i.test(txt(e))), false, 'no title and no words for it');
  page.leave();
  await gifts.unlock('party-hat'); await gifts.unlock('star-glasses'); await gifts.unlock('scarf');
  const b = build();
  assert.equal(b.page.rows[0].id, 'play', 'all opened: the row is gone');
  b.page.leave(); week.store = null;
});

test('Home: the gifts row is driven like every row, by remote, keyboard and controller: OK on the present on an installed game starts that game; OK on the any-game one opens All games; Down goes on to Play', () => {
  fresh(); week.store = null; hooks.forget(); remote.mark(null);
  /* OK on the present on Pop Party's cover starts Pop Party */
  let b = build();
  assert.deepEqual(b.page.pos, { row: 0, col: 0 }, 'the row is where Home starts (the first time; coming back from a game Home returns to that game\'s tile)');
  assert.equal(b.page.rows[0].items[0].g.id, 'pop-party');
  b.page.items[0].el.dispatchEvent({ type: 'pick' }); b.page.tick(0.5);
  assert.deepEqual(b.log, ['play:pop-party']); b.page.leave();
  /* OK on the any-game present opens All games, where any game will do */
  hooks.forget(); b = build();
  const any = b.page.items.find(t => t.item.any); assert.ok(any, 'the any-game tile');
  any.el.dispatchEvent({ type: 'pick' }); assert.deepEqual(b.log, ['all']); b.page.leave();
  /* the arrows: along the row, Down to the Play row and back Up */
  hooks.forget(); remote.mark(null); b = build();
  b.page.focusAt({ row: 0, col: b.page.rows[0].items.length - 1 }, { remote: true });
  assert.equal(b.page.rows[0].items.at(-1).any, true);
  press('ArrowDown'); assert.equal(b.page.pos.row, 1, 'Down goes on to the Play row');
  press('ArrowUp'); assert.equal(b.page.pos.row, 0, 'and Up comes back');
  press('PageDown'); assert.equal(b.page.pos.row, 1, 'a controller\'s R jumps a row');
  b.page.leave();
});

/* ---------- the wardrobe ---------- */
test('the wardrobe: the family\'s unlocked items as square tiles by spot, then wrapped boxes for what is still to come; picture only, the child\'s name the one word', () => {
  fresh(); account.state.household.wardrobe = ['cape', 'party-hat', 'star-glasses', 'bow-tie', 'sun-hat'];
  const owned = gifts.wardrobe();
  assert.deepEqual(tilesOf(owned), ['party-hat', 'sun-hat', 'star-glasses', 'bow-tie', 'cape'], 'by spot: hats, eyes, neck, back');
  assert.equal(comingCount(owned), 3, 'wrapped boxes for what is to come (at most three)');
  assert.equal(comingCount(ACCESSORIES.map(a => a.id)), 0); assert.equal(comingCount(['party-hat']), 3);
  const ui = resetDom(); El.prototype.getContext = () => null;
  const layer = openWardrobe({ profile: account.state.profiles[1] });
  assert.equal(qa(layer, '.wdtile').filter(e => e.tagName === 'BUTTON').length, 5, 'a real button for each item (remote, keyboard, controller, mouse)');
  assert.equal(qa(layer, '.wdbox').length, 3); assert.ok(qa(layer, '.wdbox').every(e => e.tagName !== 'BUTTON'), 'the boxes are not buttons: nothing to press');
  assert.equal(txt(layer).replace(/<[^>]*>/g, '').trim(), 'Mia', 'the child\'s name is the only word (the ticks and the Back cross are pictures)');
  assert.ok(q(layer, '.btn.close'), 'Back: the remote presses the .close button');
  layer.__wardrobe.close();
});

test('the wardrobe: the lit tile is previewed on Cubo; OK wears it, OK again takes it off; one for each spot; saved on the profile; Back and Escape close it', async () => {
  fresh(); account.state.household.wardrobe = ['party-hat', 'sun-hat', 'star-glasses', 'bow-tie']; calls.length = 0;
  resetDom(); El.prototype.getContext = () => null;
  let closed = 0;
  const layer = openWardrobe({ profile: account.state.profiles[1], onClosed: () => closed++ });
  const w = layer.__wardrobe, el = (id) => w.tiles.find(t => t.id === id).el;
  assert.equal(w.lit, 'party-hat', 'the first tile is lit to begin with');
  assert.deepEqual(w.preview(), { hat: 'party-hat' }, 'previewed on Cubo before anything is pressed');
  assert.deepEqual(w.worn, {}, 'but not worn');
  w.setLit('star-glasses'); assert.deepEqual(w.preview(), { face: 'star-glasses' }, 'the lit one is tried on, live');
  /* OK on the lit tile */
  el('star-glasses').dispatchEvent({ type: 'pick' }); await sleep(10);
  assert.deepEqual(w.worn, { face: 'star-glasses' }); assert.deepEqual(gifts.wearOf('pK'), { face: 'star-glasses' }, 'saved on the profile');
  w.setLit('party-hat'); el('party-hat').dispatchEvent({ type: 'pick' }); await sleep(10);
  w.setLit('sun-hat'); el('sun-hat').dispatchEvent({ type: 'pick' }); await sleep(10);
  assert.deepEqual(w.worn, { hat: 'sun-hat', face: 'star-glasses' }, 'one hat at a time: the new one takes the old one off; the glasses stay');
  el('sun-hat').dispatchEvent({ type: 'pick' }); await sleep(10);
  assert.deepEqual(w.worn, { face: 'star-glasses' }, 'OK on what is worn takes it off');
  assert.deepEqual(w.preview(), { face: 'star-glasses' }, 'and Cubo shows it off (it is not tried on again until the light moves)');
  /* the remote's Back presses the .close button; Escape closes it too */
  q(layer, '.btn.close').dispatchEvent({ type: 'pick' });
  assert.equal(closed, 1); assert.ok(layer.classList.contains('out'), 'it fades out (0.2 s), not cut'); await new Promise(r => setTimeout(r, 260)); assert.ok(!layer.isConnected);
  const again = openWardrobe({ profile: account.state.profiles[1], onClosed: () => closed++ });
  assert.equal(again.__wardrobe.lit, 'star-glasses', 'it opens on something worn');
  press('Escape'); assert.equal(closed, 2);
});

test('the wardrobe by remote, keyboard and controller (0101): Right and Left move the light along the tiles, OK wears or takes off, Back closes (the same keys as every page)', async () => {
  fresh(); account.state.household.wardrobe = ['party-hat', 'sun-hat', 'star-glasses', 'bow-tie']; calls.length = 0;
  resetDom(); El.prototype.getContext = () => null;
  let closed = 0;
  const layer = openWardrobe({ profile: account.state.profiles[1], onClosed: () => closed++ });
  const w = layer.__wardrobe;
  w.tiles.forEach((t, i) => { t.el.rect = { left: 100 + i * 200, top: 800, width: 180, height: 180 }; });
  q(layer, '.btn.close').rect = { left: 1700, top: 40, width: 70, height: 70 };
  const key = (k) => remote.key({ key: k, preventDefault(){}, target: null });
  remote.mark(w.tiles[0].el);
  assert.equal(w.lit, 'party-hat');
  key('ArrowRight'); assert.equal(w.lit, 'sun-hat', 'Right: the next tile is lit (and is on Cubo)');
  key('ArrowRight'); key('ArrowRight'); assert.equal(w.lit, 'bow-tie');
  key('ArrowLeft'); assert.equal(w.lit, 'star-glasses', 'and Left goes back');
  key('Enter'); await sleep(10);
  assert.deepEqual(w.worn, { face: 'star-glasses' }, 'OK puts it on');
  key('Enter'); await sleep(10);
  assert.deepEqual(w.worn, {}, 'OK again takes it off');
  /* the controller's A and B are the keys the remote has (gamepad.js): OK is Enter, Back is Escape */
  key('Escape'); assert.equal(closed, 1, 'Back closes it');
  w.close();
});

test('an empty wardrobe is still a picture: Cubo and wrapped boxes, nothing to press but Back', () => {
  fresh(); resetDom(); El.prototype.getContext = () => null;
  const layer = openWardrobe({ profile: account.state.profiles[1] });
  assert.equal(qa(layer, '.wdtile').filter(e => e.tagName === 'BUTTON').length, 0); assert.equal(qa(layer, '.wdbox').length, 3);
  layer.__wardrobe.close();
});

test('Cubo\'s face in the profile sheet opens the wardrobe, for every child (no grown-up gate, no words)', async () => {
  fresh(); account.state.current = 'pK'; account.state.account.role = 'player';
  const ui = resetDom(); El.prototype.getContext = () => null;
  const sheet = openProfileSheet({ onRecalibrate(){}, onWho(){}, onClosed(){} });
  const face = q(sheet, '.hsface-btn');
  assert.ok(face && face.tagName === 'BUTTON', 'the face is a button');
  face.dispatchEvent({ type: 'pick' });
  assert.ok(q(ui, '.wardrobe'), 'the wardrobe is open'); assert.ok(!q(ui, '.hsheetwrap') || q(ui, '.hsheetwrap').classList.contains('out'), 'the sheet made way (it fades out as the wardrobe fades in)');
  q(ui, '.wardrobe').__wardrobe.close();
});

/* ---------- the wardrobe's colour row (0108) ---------- */
test('the wardrobe\'s colour row: five picture-only swatches (blue, green, yellow, pink, purple) as real buttons; the lit swatch is Cubo\'s colour live; OK picks it and it is saved on the profile', async () => {
  fresh(); account.state.household.wardrobe = ['party-hat', 'sun-hat']; calls.length = 0;
  resetDom(); El.prototype.getContext = () => null;
  const layer = openWardrobe({ profile: account.state.profiles[1] });
  const w = layer.__wardrobe;
  assert.deepEqual(w.swatches.map(x => x.name), ['sky', 'green', 'yellow', 'pink', 'purple']);
  assert.equal(qa(layer, '.wdsw').length, 5); assert.ok(qa(layer, '.wdsw').every(e => e.tagName === 'BUTTON'), 'a real button each (remote, keyboard, controller, mouse)');
  assert.deepEqual(w.swatches.map(x => x.el.getAttribute('aria-label')), ['blue', 'green', 'yellow', 'pink', 'purple']);
  assert.equal(txt(layer).replace(/<[^>]*>/g, '').trim(), 'Mia', 'still no word but the child\'s name: the swatches are pictures');
  assert.equal(w.colour, 'sky', 'Cubo is blue until the child picks');
  assert.ok(w.swatches.find(x => x.name === 'sky').el.classList.contains('wdworn'), 'a tick on the colour Cubo has');
  /* the light moves onto a swatch: Cubo shows it live, but nothing is saved and no item is tried on */
  w.setLitColour('purple');
  assert.equal(w.shown, 'purple'); assert.equal(w.colour, 'sky', 'only previewed'); assert.equal(w.lit, null, 'no item is tried on while the light is on a colour');
  assert.deepEqual(w.preview(), {}); assert.equal(calls.length, 0, 'nothing sent yet'); assert.equal(gifts.colourOf('pK'), 'sky');
  /* OK picks it */
  w.swatches.find(x => x.name === 'purple').el.dispatchEvent({ type: 'pick' }); await sleep(10);
  assert.equal(w.colour, 'purple'); assert.equal(gifts.colourOf('pK'), 'purple', 'kept on the child\'s profile');
  assert.equal(account.state.profiles[1].look.colour, 'purple');
  const sent = calls.at(-1); assert.deepEqual(sent.slice(0, 2), ['PATCH', '/api/profiles/pK']); assert.equal(sent[2].look.colour, 'purple');
  assert.ok(!('wear' in sent[2]), 'the look alone: what Cubo wears is not touched');
  assert.equal(sent[2].look.face.eyes, 'dot', 'a complete look, as the server stores it');
  assert.ok(w.swatches.find(x => x.name === 'purple').el.classList.contains('wdworn') && !w.swatches.find(x => x.name === 'sky').el.classList.contains('wdworn'), 'the tick moved');
  /* back to the items: Cubo is purple, and the item is tried on over it */
  w.setLit('party-hat'); assert.equal(w.litColour, null); assert.equal(w.shown, 'purple', 'Cubo keeps his new colour'); assert.deepEqual(w.preview(), { hat: 'party-hat' });
  /* the crew and the next round read it */
  assert.equal(crew.profiles.find(p => p.id === 'pK').look.colour, 'purple', 'the round\'s crew sees the pick at once');
  w.close();
});

test('the colour row by remote, keyboard and controller (0101): Up from the items to the swatches, Left and Right along them, OK picks, Down back to the items; with no items the light starts on Cubo\'s colour', async () => {
  fresh(); account.state.household.wardrobe = ['party-hat', 'sun-hat']; calls.length = 0;
  resetDom(); El.prototype.getContext = () => null;
  const layer = openWardrobe({ profile: account.state.profiles[1] });
  const w = layer.__wardrobe;
  w.swatches.forEach((x, i) => { x.el.rect = { left: 800 + i * 70, top: 700, width: 60, height: 60 }; });
  w.tiles.forEach((t, i) => { t.el.rect = { left: 100 + i * 200, top: 800, width: 180, height: 180 }; });
  q(layer, '.btn.close').rect = { left: 1700, top: 40, width: 70, height: 70 };
  const key = (k) => remote.key({ key: k, preventDefault(){}, target: null });
  remote.mark(w.tiles[1].el); w.setLit('sun-hat');
  key('ArrowUp'); assert.ok(w.litColour, 'Up lights a swatch'); assert.equal(w.lit, null);
  const at = w.swatches.findIndex(x => x.name === w.litColour);
  key('ArrowRight'); assert.equal(w.litColour, w.swatches[Math.min(4, at + 1)].name, 'Right: the next swatch, and Cubo shows it');
  key('ArrowLeft'); key('ArrowLeft'); key('ArrowLeft'); key('ArrowLeft'); key('ArrowLeft'); assert.equal(w.litColour, 'sky', 'Left to the first');
  key('ArrowRight'); key('Enter'); await sleep(10);
  assert.equal(w.colour, 'green', 'OK picks the lit swatch'); assert.equal(calls.at(-1)[2].look.colour, 'green');
  key('ArrowDown'); assert.ok(w.lit, 'Down comes back to the items'); assert.equal(w.litColour, null); assert.equal(w.shown, 'green');
  w.close();
  /* no items yet: the colour row is the whole screen, and the light starts on Cubo's own colour */
  fresh(); resetDom(); El.prototype.getContext = () => null;
  const bare = openWardrobe({ profile: account.state.profiles[1] }).__wardrobe;
  assert.equal(bare.litColour, 'sky', 'the light starts on Cubo\'s colour'); assert.equal(bare.lit, null);
  bare.close();
});

test('the colour row offline: the pick is kept here at once, waits with what else is waiting, is laid over the server\'s answer, and goes up when the server is back', async () => {
  fresh(); calls.length = 0; online = false;
  try {
    await gifts.setColour('pK', 'pink');
    assert.equal(gifts.colourOf('pK'), 'pink', 'here at once');
    assert.deepEqual(account.state.pending, { unlocks: [], wear: {}, colour: { pK: 'pink' } }, 'kept to send later');
    const me = { account: account.state.account, household: { id: 'h', name: 'The Patels', wardrobe: [] }, profiles: FAMILY.map(p => ({ ...p })) };
    const wasFetch = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, json: async () => me });
    const was = account.beforeRefresh; account.beforeRefresh = async () => {};
    try { await account.refresh(); } finally { globalThis.fetch = wasFetch; account.beforeRefresh = was; }
    assert.equal(gifts.colourOf('pK'), 'pink', 'the server\'s answer never undoes it meanwhile');
    online = true; calls.length = 0;
    await gifts.flushPending();
    assert.deepEqual(calls.map(c => [c[0], c[1]]), [['PATCH', '/api/profiles/pK']]); assert.equal(calls[0][2].look.colour, 'pink');
    assert.equal(account.state.pending, null, 'nothing waits any more');
    /* a colour that is not one of the five is not taken (and not sent) */
    calls.length = 0; await gifts.setColour('pK', 'red'); await gifts.setColour('pK', 'teal');
    assert.equal(gifts.colourOf('pK'), 'pink'); assert.equal(calls.length, 0);
  } finally { online = true; }
});

/* ---------- the unwrap ---------- */
test('the unwrap: a burst, then Cubo in the item; no words; a skip after a moment; it ends by itself and then hands the screen back', () => {
  resetDom(); El.prototype.getContext = () => null;
  let done = 0;
  const u = showUnwrap({ item: 'party-hat', look: { colour: 'pink', face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none', wear: { hat: 'party-hat' } }, onDone: () => done++ });
  assert.ok(q(document.getElementById('ui'), '.unwrap')); assert.equal(txt(u.layer).trim(), '', 'no words at all');
  assert.equal(u.skip(), false, 'a key in the first moment does nothing: the burst is seen');
  u.step(UNWRAP.skipAfter + 0.1); assert.equal(u.skip(), true, 'after a moment, a key skips to the end');
  for (let i = 0; i < 40 && !u.done; i++) u.step(0.05);
  assert.equal(u.done, true); assert.equal(done, 1, 'the results\' buttons come back (onDone) once');
  assert.ok(!q(document.getElementById('ui'), '.unwrap'));
  /* left alone it ends by itself */
  const v = showUnwrap({ item: 'scarf', look: { colour: 'sky', wear: { neck: 'scarf' } }, onDone: () => done++ });
  for (let i = 0; i < 400 && !v.done; i++) v.step(0.05);
  assert.equal(v.done, true); assert.equal(done, 2);
  /* with calmer motion: the end picture, shortly */
  const w = showUnwrap({ item: 'cape', look: { colour: 'green', wear: { back: 'cape' } }, still: true, onDone: () => done++ });
  assert.ok(w.t > UNWRAP.settle, 'straight to the pose'); for (let i = 0; i < 100 && !w.done; i++) w.step(0.05);
  assert.equal(done, 3);
});

/* ---------- the weekly challenges are gone ---------- */
test('the weekly challenges are gone from the app: no screen, no splash, no star pill, no trophies, no line on the results (0106)', () => {
  for (const f of ['src/ui/challenges.js', 'src/ui/chkit.js', 'src/ui/chnews.js', 'test/challenges.test.mjs']) assert.equal(existsSync(new URL('../' + f, import.meta.url)), false, f + ' is gone');
  fresh(); week.store = null;
  const { s } = build();
  assert.equal(qa(s, '.chpill').length + qa(s, '.chsplash').length + qa(s, '.starico').length, 0, 'Home has no star pill and no challenge cards');
  assert.equal(week.challenges, undefined, 'the week keeps no challenges');
  const r = results({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, () => {}, () => {}, 'Home', null, { total: 3, kids: [] });
  assert.equal(typeof r.news, 'undefined', 'no challenge line on the results');
  assert.equal(qa(document.getElementById('ui'), '.chnews').length, 0);
  for (const f of ['src/main.js', 'src/ui/menu/home.js', 'src/ui/results/results.js', 'src/services/week.js', 'src/style.css', 'src/toolbox/cards.css', 'src/ui/menu/home.css']){
    const src = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(!/chpill|chsplash|chnews|chkit|challengePill|showChallenges|deliverRoundNews|\/api\/challenges|trophies/.test(src), f + ' has no challenge code or style');
  }
});
