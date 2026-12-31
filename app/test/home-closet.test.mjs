/* Cubo's closet (decision 0173): on the bento Home, Left from the box's left edge lights Cubo; OK opens his closet, where the bento box turns into a card with a list of
   groups down its side and the group's things in a grid. Phase 1: one group, Colour, the five player colours (0108); the lit colour is Cubo's colour live, OK keeps it
   on the child's profile, and Home's Cubo is then drawn in it. Only a signed-in child's Cubo is a button. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;
const keyHandlers = [];
globalThis.addEventListener = (type, fn) => { if (type === 'keydown') keyHandlers.push(fn); };
globalThis.removeEventListener = (type, fn) => { const i = keyHandlers.indexOf(fn); if (i >= 0) keyHandlers.splice(i, 1); };
/* (a key with the closet open: Home's keys stand aside for an open .dim layer, which this fake DOM's selectors can't see, so it goes to the closet's own) */
const pressIn = (key) => { const e = { key, preventDefault(){}, stopImmediatePropagation(){}, target: null }; keyHandlers[keyHandlers.length - 1](e); };
const press = (key) => { let stopped = false; const e = { key, preventDefault(){}, stopImmediatePropagation(){ stopped = true; }, target: null }; for (const fn of [...keyHandlers]){ fn(e); if (stopped) break; } };

const { setHomeLook } = await import('../src/toolbox/home-theme.js');
const { menu, hooks } = await import('../src/ui/menu/home.js');
const { doors } = await import('../src/services/doors.js'); doors.closet = (await import('../src/ui/closet/closet.js')).openCloset;      /* (as main.js does) */
const { account } = await import('../src/services/account.js');
const { remote } = await import('../src/toolbox/remote.js');
const { colourOf, wearOf } = await import('../src/services/gifts.js');
const { GROUPS, CLOSET_HATS } = await import('../src/ui/closet/closet.js');
const { PARTS } = await import('../src/toolbox/look.js');
const { color } = await import('../src/games/assets/palette.js');
hooks.world = (g) => `world:${g.id}`;
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);

const KID = { id: 'p2', accountId: 'a', name: 'Leo', role: 'kid' };
function build({ signedIn = true, all = () => {} } = {}){
  const ui = resetDom(); El.prototype.getContext = () => null; keyHandlers.length = 0;
  setHomeLook('winter');
  account.state = signedIn ? { server: { url: 'http://127.0.0.1:1', id: 's', name: 'Home' }, token: 't', account: { id: 'a', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles: [{ id: 'p1', accountId: 'a', name: 'Mum' }, KID], current: 'p2' } : null;
  const page = menu({ onPlay(){}, onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, all, create(){} } });
  return { ui, page, s: q(ui, '.home') };
}
const bentoAt = (page, slot) => page.items.find(t => page.rows[t.row].id === 'bento' && t.item.slot === slot);

test('Left from the box\'s left edge lights Cubo; Right goes back to the tile the light came from', () => {
  const { s, page } = build();
  try {
    const cubo = q(s, '.hcubo');
    assert.ok(cubo.classList.contains('btn'), 'Cubo is a button');
    const big = bentoAt(page, 'big');
    page.focusAt({ row: big.row, col: big.col }, { remote: true });
    press('ArrowLeft');
    assert.equal(remote.cur, cubo, 'Cubo is lit');
    assert.equal(qa(s, '.htile.on').length, 0, 'no tile is lit while Cubo is');
    press('ArrowLeft');
    assert.ok(q(s, '.hcats').classList.contains('open'), 'further left, at the screen\'s edge: the side menu (Settings at its bottom; 2026-12-15, the doors box)');
    press('ArrowRight');
    assert.equal(remote.cur, cubo, 'Right closes it, back on Cubo');
    press('ArrowRight');
    assert.deepEqual(page.pos, { row: big.row, col: big.col }, 'back on the tile');
    assert.equal(remote.cur, q(s, '.htile.on'));
    /* Up and Down from Cubo (the section rows, 2026-12-16: no doors in the box, the group rows are under it) */
    press('ArrowLeft');
    assert.equal(remote.cur, cubo);
    press('ArrowUp');
    assert.equal(remote.cur, cubo, 'Up stays on Cubo (no face top right on the bento Home since 2026-12-15)');
    assert.equal(account.current.id, 'p2', 'Up on Cubo does not change the player (switching players is in the closet)');
    press('ArrowDown');
    assert.deepEqual(page.pos, { row: 1, col: 0 }, 'Down from Cubo: the first group row, under the box');
    assert.ok(page.rows[1].group, 'which is a group of games');
  } finally { page.leave(); }
});

test('the category menu (2026-12-27): Home first, then a line per row below in its group\'s colour, Profile and Settings last; Home goes to the box, from Cubo too', () => {
  const { s, page } = build();
  try {
    const cats = [...qa(s, '.hcat')], below = page.rows.filter(r => r.id !== 'bento');
    assert.deepEqual(cats.map(b => q(b, '.lbl').textContent), ['Home', ...below.map(r => r.title), 'Profile', 'Settings']);
    assert.equal(cats[1 + below.findIndex(r => r.group === 'move')].style.getPropertyValue('--m'), color('touch.tangerine'), 'Get moving is orange, as its row');
    page.focusAt({ row: 3, col: 0 }, { remote: true });
    press('ArrowLeft'); cats[0].dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(page.pos, { row: 0, col: 0 });
    press('ArrowLeft'); press('ArrowLeft'); cats[0].dispatchEvent(new CustomEvent('pick'));
    assert.equal(remote.cur, q(s, '.htile.on'), 'opened from Cubo: the box\'s first tile is lit, not Cubo');
  } finally { page.leave(); }
});

test('OK on Cubo opens the closet over Home: one group (Colour) in the list, the five player colours as tiles, a tick on his colour, Home and Done', () => {
  const { ui, s, page } = build();
  try {
    page.toCubo();
    q(s, '.hcubo').dispatchEvent(new CustomEvent('pick'));
    const c = q(ui, '.closet');
    assert.ok(c && c.classList.contains('dim'), 'the closet layer (Home\'s keys stand aside while it is open)');
    assert.ok(s.classList.contains('closeting'), 'Home\'s tiles step back');
    assert.deepEqual(GROUPS.map(g => g.id), ['colour', 'hat', 'outfit'], 'Colour, then Hats (0175), then Outfits (0182)');
    assert.equal(qa(c, '.cltab').length, 3); assert.ok(q(c, '.cltab').innerHTML.includes('Color'));
    assert.ok(q(c, '.cltab').classList.contains('on'));
    const tiles = qa(c, '.cltile');
    assert.deepEqual(tiles.map(t => t.getAttribute('aria-label')), ['blue', 'green', 'yellow', 'pink', 'purple'], 'the five player colours (pink, as the wristbands: the owner, 2026-12-15)');
    assert.deepEqual(c.__closet.tiles.map(t => t.it.id), PARTS.colour);
    assert.ok(tiles[0].classList.contains('clworn') && tiles[0].classList.contains('cllit'), 'Cubo\'s blue: ticked and lit');
    assert.equal(remote.cur, tiles[0], 'the remote starts on his colour');
    assert.ok(q(c, '.btn.close.clback') && q(c, '.btn.cldone'), 'Home (Back presses it) and Done');
    assert.equal(q(c, '.clwhoname').textContent, 'Leo', 'the child\'s name under him (a button: two profiles)');
    assert.equal(q(s, '.hcuboname').textContent, 'Leo', 'and on Home');
    c.__closet.close();
  } finally { page.leave(); }
});

test('the lit colour is Cubo\'s colour live; OK keeps it on the child\'s profile; Done goes back and Home\'s Cubo is lit again', async () => {
  const { ui, s, page } = build();
  try {
    page.openCubo();
    const c = q(ui, '.closet'), k = c.__closet, tiles = qa(c, '.cltile');
    tiles[1].dispatchEvent(new CustomEvent('remotefocus'));
    assert.equal(k.shown, 'green', 'lit: Cubo shows green');
    assert.equal(colourOf('p2'), 'sky', 'nothing kept yet');
    tiles[3].dispatchEvent(new CustomEvent('pick'));
    assert.equal(k.colour, 'pink');
    assert.equal(colourOf('p2'), 'pink', 'kept on Leo\'s profile');
    assert.ok(tiles[3].classList.contains('clworn') && !tiles[0].classList.contains('clworn'), 'the tick moved');
    q(c, '.cldone').dispatchEvent(new CustomEvent('pick'));
    assert.ok(k.closed && c.classList.contains('leaving'));
    assert.ok(!s.classList.contains('closeting') && s.classList.contains('unclosing'), 'Home comes back');
    await new Promise(r => setTimeout(r, 700));
    assert.ok(!q(ui, '.closet'), 'gone');
    assert.ok(!s.classList.contains('unclosing'));
    assert.equal(remote.cur, q(s, '.hcubo'), 'the light is back on Cubo');
  } finally { page.leave(); }
});

test('in the closet, Left lights the name under Cubo; Up and Down there go through the family\'s profiles: the one playing, his name and colour change', () => {
  const { ui, page } = build();
  try {
    page.openCubo();
    const c = q(ui, '.closet'), k = c.__closet, who = q(c, '.clwho');
    assert.ok(who && qa(who, '.clarrow').length === 2, 'the name is a button with arrows over and under it');
    assert.ok(remote.cur && remote.cur.classList.contains('cltile'));
    pressIn('ArrowLeft');
    assert.ok(remote.cur && remote.cur.classList.contains('cltab') && remote.cur.classList.contains('on'), 'Left from the grid\'s first column: the group\'s own tab');
    pressIn('ArrowLeft');
    assert.equal(remote.cur, who, 'Left off the card: the name');
    pressIn('ArrowDown');
    assert.equal(account.current.id, 'p1', 'down: the next profile (round to the first)');
    assert.equal(q(who, '.clwhoname').textContent, 'Mum');
    assert.equal(k.profile.id, 'p1', 'the closet is Mum\'s now');
    assert.equal(remote.cur, who, 'the light stays on the name');
    pressIn('ArrowUp');
    assert.equal(account.current.id, 'p2');
    assert.equal(q(who, '.clwhoname').textContent, 'Leo');
    pressIn('ArrowUp');
    assert.equal(account.current.id, 'p1', 'up: the previous one');
    k.tiles[4].el.dispatchEvent(new CustomEvent('pick'));
    assert.equal(colourOf('p1'), 'purple', 'a colour picked now is Mum\'s');
    pressIn('ArrowRight');
    assert.ok(remote.cur && remote.cur.classList.contains('cltab'), 'Right: back on the card, where the light left it (the tab)');
    k.close();
  } finally { page.leave(); }
});

test('Hats: no hat and every hat; the lit one is on Cubo live; OK puts it on the child (every family has them: the server says so too)', async () => {
  const { ui, page } = build();
  try {
    page.openCubo();
    const c = q(ui, '.closet'), k = c.__closet;
    const [colourTab, hatsTab] = qa(c, '.cltab');
    remote.mark(colourTab);
    pressIn('ArrowDown');
    assert.equal(remote.cur, hatsTab, 'Down the list of groups');
    assert.equal(k.group.id, 'hat');
    pressIn('ArrowRight');
    assert.equal(remote.cur.getAttribute('aria-label'), 'no hat', 'Right: into the hats, on the one worn');
    const tiles = qa(c, '.cltile');
    assert.deepEqual(tiles.map(t => t.getAttribute('aria-label')).slice(0, 6), ['no hat', 'party hat', 'pirate hat', 'wizard hat', 'propeller cap', 'dino hood']);
    assert.equal(tiles.length, 16, 'no hat and all fourteen hats (the owner, 2026-12-15), and the outfit pack\'s space antennae (0182)');
    const { ACCESSORIES } = await import('../src/toolbox/accessories.js');
    assert.deepEqual([...CLOSET_HATS].sort(), ACCESSORIES.filter(a => a.slot === 'hat').map(a => a.id).sort(), 'every hat there is');
    assert.ok(tiles[0].classList.contains('clworn'), 'no hat yet: the first tile is ticked');
    /* Up and Down go along the grid's columns, never off to the list (the owner, 2026-12-16: hats past the first row could not be reached) */
    pressIn('ArrowDown');
    assert.equal(remote.cur, tiles[5], 'Down: the hat under it');
    assert.equal(k.shownHat, 'dino-hood', 'and Cubo tries it on');
    pressIn('ArrowDown'); pressIn('ArrowDown'); pressIn('ArrowDown');
    assert.equal(remote.cur, tiles[15], 'Down to the last row, and it stays there');
    pressIn('ArrowUp'); pressIn('ArrowUp');
    assert.equal(remote.cur, tiles[5]);
    pressIn('ArrowLeft');
    assert.equal(remote.cur, hatsTab, 'Left from the first column: the Hats tab');
    assert.equal(k.group.id, 'hat', 'still Hats');
    assert.equal(qa(c, '.cltile.cllit').length, 0, 'and no hat stays lit behind it');
    pressIn('ArrowRight'); pressIn('ArrowUp');
    assert.ok(remote.cur.classList.contains('cldone'), 'Up from the top row: Done (not the Colour tab)');
    assert.equal(k.group.id, 'hat');
    tiles[3].dispatchEvent(new CustomEvent('remotefocus'));
    assert.equal(k.shownHat, 'wizard-hat', 'lit: Cubo tries it on');
    assert.equal(k.hat, null, 'nothing kept yet');
    tiles[2].dispatchEvent(new CustomEvent('pick'));
    assert.equal(k.hat, 'pirate-hat');
    assert.equal(wearOf('p2').hat, 'pirate-hat', 'kept on Leo\'s profile');
    assert.ok(tiles[2].classList.contains('clworn') && !tiles[0].classList.contains('clworn'), 'the tick moved');
    tiles[0].dispatchEvent(new CustomEvent('pick'));
    assert.equal(wearOf('p2').hat, undefined, 'no hat takes it off');
    const server = readFileSync(new URL('../../server/src/gifts.js', import.meta.url), 'utf8');
    assert.ok(server.includes(`CLOSET_HATS = ${JSON.stringify(CLOSET_HATS).replace(/"/g, "'").replace(/,/g, ', ')}`), 'the server has the same hats');
    k.close();
  } finally { page.leave(); }
});

test('Outfits (0182): no outfit and the first pack; the lit one is on Cubo live; OK dresses the child in all of it at once; a hat after it unticks the outfit', async () => {
  const { ui, page } = build();
  try {
    page.openCubo();
    const c = q(ui, '.closet'), k = c.__closet;
    const [, hatsTab, outfitsTab] = qa(c, '.cltab');
    assert.ok(outfitsTab.innerHTML.includes('Outfits'));
    remote.mark(hatsTab); pressIn('ArrowDown');
    assert.equal(remote.cur, outfitsTab, 'Down the list: Outfits, under Hats');
    assert.equal(k.group.id, 'outfit');
    pressIn('ArrowRight');
    assert.equal(remote.cur.getAttribute('aria-label'), 'mix and match', 'Right: into the outfits, on the mirror (0183)');
    const { OUTFITS, outfitOf } = await import('../src/ui/closet/outfits.js');
    const tiles = qa(c, '.cltile');
    assert.deepEqual(tiles.map(t => t.getAttribute('aria-label')), ['mix and match', 'no outfit', ...OUTFITS.map(o => o.name)], 'the mirror first (0183), then no outfit and the outfits');
    assert.ok(tiles[0].classList.contains('clmirror'));
    tiles.shift();
    assert.ok(tiles.slice(1).every(t => t.classList.contains('cloutfit')), 'an outfit tile is a little dressed Cubo');
    tiles[1].dispatchEvent(new CustomEvent('remotefocus'));
    assert.deepEqual(k.shownWear, outfitOf('pirate').wear, 'lit: Cubo tries the whole outfit on');
    assert.deepEqual(k.worn, {}, 'nothing kept yet');
    /* he wears a scarf first: the outfit replaces everything, so he looks just as the tile showed */
    k.pick({ id: 'none', kind: 'outfit' });
    tiles[1].dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(wearOf('p2'), outfitOf('pirate').wear, 'kept on Leo\'s profile: every piece at once');
    assert.equal(k.hat, 'pirate-hat');
    assert.ok(tiles[1].classList.contains('clworn') && !tiles[0].classList.contains('clworn'), 'the tick is on the pirate');
    tiles[3].dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(wearOf('p2'), outfitOf('space').wear, 'another outfit takes the pirate\'s pieces off (the parrot and the bandana too)');
    /* a hat on its own after an outfit: the rest of the outfit stays, but it is no longer that outfit */
    k.showGroup(GROUPS[1]);
    k.pick({ id: 'beanie', kind: 'hat' });
    assert.deepEqual(wearOf('p2'), { ...outfitOf('space').wear, hat: 'beanie' });
    k.showGroup(GROUPS[2]);
    assert.equal(qa(c, '.cltile.clworn').length, 0, 'no outfit is ticked: he is wearing his own mix');
    qa(c, '.cltile')[1].dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(wearOf('p2'), {}, 'no outfit takes everything off');
    assert.ok(qa(c, '.cltile')[1].classList.contains('clworn'));
    assert.ok(!qa(c, '.cltile')[0].classList.contains('clworn'), 'the mirror is never ticked');
    k.close();
  } finally { page.leave(); }
});

test('the mix-and-match mirror (0183): from the Outfits group; a card a spot (Left and Right go through its things, he wears each at once), the outfits and a dice along the bottom; Closet comes back, Done goes home', async () => {
  const { ui, page } = build();
  try {
    page.openCubo();
    const c = q(ui, '.closet'), k = c.__closet;
    const { OUTFITS, PACKS, outfitOf, wearingOutfit } = await import('../src/ui/closet/outfits.js');
    const { spotOptions } = await import('../src/ui/closet/mirror.js');
    k.showGroup(GROUPS[2]);
    const mt = qa(c, '.cltile')[0];
    mt.dispatchEvent(new CustomEvent('pick'));
    const m = q(ui, '.mirror');
    assert.ok(m && m.classList.contains('dim'), 'the mirror is a layer of its own over the closet');
    assert.ok(c.classList.contains('mirroring'), 'the closet steps back');
    const M = m.__mirror;
    assert.deepEqual(M.cards.map(x => x.spot), ['hat', 'face', 'neck', 'back']);
    assert.equal(remote.cur, M.cards[0].el, 'the light starts on the hat');
    /* a pack at a time: the first pack's eight, the dice in their middle, the arrows to the other pack at the ends */
    const names = (p) => PACKS[p].outfits.map(id => outfitOf(id).name);
    assert.equal(PACKS.length, 2, 'two packs (the second, 2026-12-17)');
    assert.equal(M.pack, 0);
    assert.deepEqual(M.line().map(b => b.getAttribute('aria-label')), ['the pack before', ...names(0).slice(0, 4), 'surprise me', ...names(0).slice(4), 'the next pack'], 'the dice in the middle of the outfits');
    M.next.dispatchEvent(new CustomEvent('pick'));
    assert.equal(M.pack, 1);
    assert.deepEqual(M.tiles.map(t => t.el.getAttribute('aria-label')), names(1), 'the next pack\'s outfits');
    M.next.dispatchEvent(new CustomEvent('pick'));
    assert.equal(M.pack, 0, 'round and round');
    /* a spot's things: nothing, the closet's hats in its order, then the rest every family has (the outfits' pieces) */
    assert.deepEqual(spotOptions('hat', { hats: CLOSET_HATS }), ['none', ...CLOSET_HATS]);
    assert.deepEqual(spotOptions('neck', { hats: CLOSET_HATS }), ['none', 'bow-tie', 'scarf', 'tie', 'medal', 'flower-lei', 'neckerchief', 'apron'], 'every neck piece, all in an outfit now');
    assert.ok(!spotOptions('face', { hats: CLOSET_HATS }).includes('cat-eye-glasses'), 'a piece in no outfit and not a closet hat: not yet');
    assert.ok(spotOptions('face', { hats: CLOSET_HATS, have: ['cat-eye-glasses'] }).includes('cat-eye-glasses'), 'a gift the family opened is in the mirror too');
    /* Right on the hat: the first hat, on him at once; Left goes back to nothing */
    pressIn('ArrowRight');
    assert.equal(M.worn.hat, CLOSET_HATS[0]);
    assert.equal(remote.cur, M.cards[0].el, 'the light stays on the card');
    pressIn('ArrowLeft');
    assert.equal(M.worn.hat, undefined);
    pressIn('ArrowLeft');
    assert.equal(M.worn.hat, CLOSET_HATS[CLOSET_HATS.length - 1], 'round the end');
    /* down the left side to the outfits; Right along the row; Up to the card on that side */
    pressIn('ArrowDown');
    assert.equal(remote.cur, M.cards[1].el, 'eyes, under the hat');
    pressIn('ArrowRight');
    assert.equal(M.worn.face, spotOptions('face', { hats: CLOSET_HATS })[1]);
    pressIn('ArrowDown');
    assert.equal(remote.cur.getAttribute('aria-label'), OUTFITS[3].name, 'Down from the eyes: the outfit next to the dice');
    pressIn('ArrowRight');
    assert.equal(remote.cur, M.dice);
    assert.equal(remote.cur.getAttribute('aria-label'), 'surprise me');
    pressIn('ArrowRight'); pressIn('ArrowUp');
    assert.equal(remote.cur, M.cards[3].el, 'Up from the right half: the back');
    pressIn('ArrowUp'); pressIn('ArrowUp');
    assert.ok(remote.cur.classList.contains('mrdone'), 'Up from the right top: Done');
    /* an outfit: all of it, ticked */
    M.tiles[0].el.dispatchEvent(new CustomEvent('pick'));
    assert.deepEqual(M.worn, outfitOf('pirate').wear);
    assert.ok(M.tiles[0].el.classList.contains('mrworn'));
    M.turn('neck', 1);
    assert.ok(!M.tiles[0].el.classList.contains('mrworn'), 'a change on a spot: his own mix, no tick');
    /* the dice: an outfit or a mix, always something; a roll that picks an outfit never picks the one he wears */
    M.dress('chef');
    let r = [0.1, 0.0];
    M.surprise(() => r.shift());
    assert.notEqual(wearingOutfit(M.worn), outfitOf('chef'), 'another outfit');
    assert.ok(wearingOutfit(M.worn));
    r = [0.1, 0.99];
    M.surprise(() => r.shift());
    assert.equal(wearingOutfit(M.worn).pack, 'dress-up-2', 'an outfit of the second pack');
    assert.equal(M.pack, 1, 'the row turns to its pack');
    assert.ok(M.tiles.some(t => t.el.classList.contains('mrworn')), 'and ticks it');
    for (let i = 0; i < 30; i++){ M.surprise(); assert.ok(Object.keys(M.worn).length > 0); }
    /* Closet: back in the closet, on the mirror's tile, wearing it; kept on the profile */
    const now = M.worn;
    q(m, '.btn.close').dispatchEvent(new CustomEvent('pick'));
    assert.ok(M.closed && !c.classList.contains('mirroring'));
    assert.deepEqual(wearOf('p2'), now, 'kept on Leo\'s profile');
    assert.deepEqual(k.worn, now, 'the closet wears it too');
    assert.equal(remote.cur, qa(c, '.cltile')[0], 'back on the mirror\'s tile');
    /* Done in the mirror: home */
    k.mirror();
    const m2 = k.mirrorEl;
    m2.__mirror.turn('back', 1);
    m2.__mirror.done();
    assert.ok(k.closed, 'Done goes home');
    assert.equal(wearOf('p2').back, m2.__mirror.worn.back, 'what was on him is kept (the save is not lost on the way out)');
  } finally { page.leave(); }
});

test('every outfit is made of accessories, each in its own spot, all drawn in 2D and 3D; the server keeps the same outfits and lets a child wear them without the gifts', async () => {
  const { OUTFITS, PACKS, outfitItems, slotOf, wearingOutfit } = await import('../src/ui/closet/outfits.js');
  const { MODELS3D } = await import('../src/kit3d/accessories3d.js');
  const server = await import('../../server/src/gifts.js');
  assert.ok(OUTFITS.length >= 6, 'a pack worth having');
  assert.equal(new Set(OUTFITS.map(o => o.id)).size, OUTFITS.length);
  for (const o of OUTFITS){
    const pieces = Object.entries(o.wear);
    assert.ok(pieces.length >= 2, `${o.id}: an outfit is more than one piece`);
    for (const [spot, id] of pieces){ assert.equal(slotOf(id), spot, `${o.id}: ${id} is worn in its own spot`); assert.ok(MODELS3D[id], `${id} has its 3D model`); }
    assert.equal(wearingOutfit(o.wear), o, `${o.id} is told apart from the others`);
    assert.ok(PACKS.some(p => p.outfits.includes(o.id)), `${o.id} is in a pack`);
  }
  assert.deepEqual(Object.fromEntries(OUTFITS.map(o => [o.id, Object.values(o.wear)])), Object.fromEntries(Object.entries(server.OUTFITS).map(([k, v]) => [k, v])), 'server/src/gifts.js OUTFITS is ui/closet/outfits.js OUTFITS');
  for (const id of outfitItems()) assert.ok(server.CLOSET_FREE.includes(id), `the server lets a child wear ${id}`);
});

test('not signed in: Cubo is only a picture and Left at the edge stays put', () => {
  const { s, page } = build({ signedIn: false });
  try {
    if (!page.rows.length || page.rows[0].id !== 'bento') return;      /* (no box without games: nothing to try) */
    assert.ok(!q(s, '.hcubo').classList.contains('btn'));
    const big = bentoAt(page, 'big');
    page.focusAt({ row: big.row, col: big.col }, { remote: true });
    press('ArrowLeft');
    assert.deepEqual(page.pos, { row: big.row, col: big.col });
  } finally { page.leave(); }
});

test('the closet\'s CSS: the card, Cubo and the ways in and out; Home\'s Cubo has a lit look; reduced motion is a crossfade', () => {
  const css = readFileSync(new URL('../src/ui/closet/closet.css', import.meta.url), 'utf8');
  for (const sel of ['.closet .clcard', '.closet .clcubo', '.closet .clrail', '.closet .clgrid', '.closet.go.in .cltile', '.closet.still', '.home.closeting .hrows', '.btn.hcubo.kfocus::before'])
    assert.ok(css.includes(sel), sel);
  assert.ok(readFileSync(new URL('../src/clean.css', import.meta.url), 'utf8').includes("@import './ui/closet/closet.css'"));
});

test('Down from the box goes to the group rows; the rows are the whole library: Down past the last row stays on Home, no All games page (the owner, 2026-12-16, "get rid of all games")', () => {
  const opened = [];
  const { page } = build({ all: (key) => opened.push(key == null ? 'all' : key) });
  try {
    const big = bentoAt(page, 'big');
    page.focusAt({ row: big.row, col: big.col }, { remote: true });
    press('ArrowDown');
    assert.equal(page.pos.row, 1, 'the first group row');
    assert.ok(page.rows[1].group);
    const last = page.rows.length - 1;
    page.focusAt({ row: last, col: 0 }, { remote: true });
    press('ArrowDown');
    assert.deepEqual(opened, [], 'no All games page');
    assert.equal(page.pos.row, last, 'still on the last row');
  } finally { page.leave(); }
});

test('Home is the box alone (0289, 0296): right goes on through the trending games, sliding the row, and the games it has passed step out of the way; Down is all the games, Up comes back to the same tile', () => {
  const { s, page } = build(), pan = () => Number(s.style.getPropertyValue('--pan'));
  try {
    page.focusAt({ row: 0, col: 1 }, { remote: true });
    assert.equal(pan(), 0);
    press('ArrowRight'); press('ArrowRight');
    assert.deepEqual([page.pos.col, pan()], [3, 2]);
    assert.deepEqual(page.items.filter(t => t.el.classList.contains('past')).map(t => t.col), [0, 1], 'the game before the lit one stays in view');
    page.focusAt({ row: 0, col: 4 }, { pointer: true }); assert.equal(pan(), 2, 'the mouse opens a game without sliding the row');
    page.focusAt({ row: 0, col: 3 }, { remote: true });
    assert.ok(!s.classList.contains('deep'), 'still Home');
    press('ArrowDown');
    assert.equal(page.pos.row, 1);
    assert.ok(s.classList.contains('deep') && s.classList.contains('hgrid'), 'Down: all the games');
    press('ArrowUp');
    assert.deepEqual(page.pos, { row: 0, col: 3 });
  } finally { page.leave(); }
});
