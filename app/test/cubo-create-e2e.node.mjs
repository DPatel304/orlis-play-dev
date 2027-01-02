/* Cubo's Create, end to end (decisions 0060, 0242): the real page in headless Chromium (Vite dev server), driven the three ways a family drives it, from the
   Create tab to a saved, playing game and back:

     remote only   arrows, OK (Enter), Back (Escape)
     mouse only    clicks on the big targets (the camera is not there: the tracker falls back to the mouse)
     body only     a scripted person (a grown-up, and a child) fed through the tracker (pose._assign), holding a hand on targets
                   (the page's camera is switched on by the page itself or nobody is seen: harness/cubo-rig.mjs)

   Plus: the slots full, cancelling half-way and coming back, the camera check, a second person (only the first builds), the server out of reach and refusing.
   Every test fails on any page error or console error.

   Steady under load: every wait ends the moment its thing happens, and its deadline scales with how busy the machine is (harness/slowness.mjs T(), used by
   until() and the rig); waits for "a moment of the page" use the page's own clock (s.pageWait), which runs as slowly as the page does, so nothing is a fixed sleep.
   Run by cubo-create-e2e-<n>.test.mjs, a part each, in a plain Node process (see pad-page.test.mjs); set CUBO_E2E_SHOTS=<folder> to also keep pictures (docs/calm/cubo2-*.png). */
import nodeTest, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCuboRig, until, SHOTS, PROFILES } from './harness/cubo-rig.mjs';
import * as F from '../src/create/cubo-flow.js';
import { T } from './harness/slowness.mjs';

/* (E2E_PART=2/6: every sixth test, from the second; cubo-create-e2e-<n>.test.mjs run them all side by side) */
const [PART, OF] = (process.env.E2E_PART || '1/1').split('/').map(Number);
let nth = 0, rig;
const test = (name, fn) => { if (nth++ % OF === PART - 1) nodeTest(name, fn); };
before(async () => { rig = await startCuboRig(); });
after(async () => { await rig?.close(); });

const ONE = [PROFILES[0]];                       /* a family of one: no Who's who before the first game */
const SIZES = SHOTS ? [[1920, 1080], [1280, 720]] : [[1280, 720]];
const LINES = { start: "Let's make a game! Touch me and hold.", make: 'Your game is already playing! Hold a card to change it.', play: 'Here we go!' };

/* ---------- helpers ---------- */
const said = async (s) => (await s.hearLog()).map(x => x.line);
const count = (list, line) => list.filter(l => l === line).length;
const st = (s) => s.state();
const things = async (s) => (await st(s)).picks.things.map(t => t.id);
const mark = async (s) => (await s.hearLog()).length;
const saidSince = async (s, n) => (await s.hearLog()).slice(n).map(x => x.line);
const at = (id) => `.cc [data-t="${id}"]`;
/* the running game: its place, and what its things are */
const live = (s) => s.page.evaluate(() => { const r = document.querySelector('.cc').live; return { t: r.t, scene: r.spec.scene, names: [...new Set(r.things.map(x => x.d.name))] }; });
/* the big things of a view are on the screen and clear of each other, and of the question at the bottom */
async function noOverlaps(s, label){
  const bad = await s.page.evaluate(() => {
    const W = innerWidth, H = innerHeight, vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && !e.closest('.hide'); };
    const all = [...document.querySelectorAll('.cc .btn, .cc .cchead .orlis-word, .cc .cchint')].filter(vis).map(e => ({ n: e.dataset.t || e.className, r: e.getBoundingClientRect() })), out = [];
    all.forEach((a, i) => {
      if (a.r.left < -1 || a.r.top < -1 || a.r.right > W + 1 || a.r.bottom > H + 1) out.push(`${a.n} off the screen`);
      for (const b of all.slice(i + 1)){ const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (w > 3 && h > 6) out.push(`${a.n} overlaps ${b.n} by ${Math.round(w)}x${Math.round(h)}`); }
    });
    return out;
  });
  assert.deepEqual(bad, [], `${label}: things overlap or leave the screen at ${s.w}x${s.h}`);
}
/* the remote's focus is always on screen: exactly one lit thing, the flow's, wearing the ring */
async function focusIs(s, id, shot = null){
  const look = () => s.page.evaluate(() => { const els = [...document.querySelectorAll('.cc .btn.sel')].filter(e => e.getBoundingClientRect().width > 2 && !e.closest('.hide')); return { remote: document.body.classList.contains('remote'), lit: els.map(e => e.dataset.t), ring: els.every(e => /rgb/.test(getComputedStyle(e).boxShadow)) }; });
  await until(async () => (await look()).lit.join() === id, 4000, `${id} to be lit`).catch(() => {});
  assert.deepEqual(await look(), { remote: true, lit: [id], ring: true });
  if (shot) await s.focusShot(shot);
}
/* the remote's arrows to a thing of the view, the shortest way */
async function walkTo(s, id){
  const state = await st(s); state.opens.each ??= Infinity;      /* (no Infinity in what the page hands over) */
  const items = F.itemsOf(state), ways = [[state.ix, []]], seen = new Set([state.ix]);
  for (const [i, keys] of ways){
    if (items[i].id === id) return void (keys.length && await s.keys(...keys));
    for (const k of ['Left', 'Right', 'Up', 'Down']){ const j = F.nextIx(items, i, k.toLowerCase()); if (!seen.has(j)){ seen.add(j); ways.push([j, [...keys, 'Arrow' + k]]); } }
  }
  assert.fail(`no way to ${id}`);
}
const noErrors = (s) => assert.deepEqual(s.errors, [], 'no page or console errors');
const posts = (s) => s.fake.store.calls.filter(c => c === 'POST /api/creations').length;
const toastText = (s) => s.page.evaluate(() => [...document.querySelectorAll('.toast, .toasts > *')].map(e => e.textContent).join(' | '));
/* wait for the view's lock (a hand resting where the last pick was is waited out) and its first frame */
const ready = (s) => s.settled(4000);

/* a person reaches with the nearer hand: the reach of the nearer shoulder to a target */
async function nearerHand(s, sel, nth = 0){
  const r = await s.reachInfo(sel, nth, 0, 'r'), l = await s.reachInfo(sel, nth, 0, 'l');
  if (!r || !l) return r || l;
  return l.d < r.d ? { ...l, side: 'l' } : { ...r, side: 'r' };
}
/* the targets of a view are an arm's reach from where the first player stands, and never below the hips (Back is in the corner, out of the way) */
async function assertInReach(s, label){
  const bad = [];
  for (const t of (await s.targets()).filter(t => t.name !== 'back')){
    const info = await nearerHand(s, at(t.name)); if (!info) continue;
    if (info.bottom > info.hips + 0.003) bad.push(`${t.name} goes below the hips (${info.bottom.toFixed(3)} vs ${info.hips.toFixed(3)})`);
    if (info.d > info.arm * 1.15) bad.push(`${t.name} is ${info.d.toFixed(3)} from the shoulder: more than an arm (${(info.arm * 1.15).toFixed(3)})`);
  }
  assert.deepEqual(bad, [], `${label}: targets out of comfort`);
}

/* after the name: the Who's who (a family of two), the game, its scores, Change it (back into the flow with the picks kept) and Home */
async function playThenChange(s, how, saved){
  if (await s.mode() === 'lineup'){
    if (how === 'remote') await s.keys('ArrowRight', 'Enter'); else await s.click('.screen.lineup .btn.go');
  }
  await s.modeIs('play', 20000);
  const g = await s.page.evaluate(() => ({ made: window.__game().made && window.__game().made.id, name: window.__game().name }));
  assert.equal(g.made, saved.id, 'the game that plays is the one just saved');
  await until(() => s.page.evaluate(() => !!window.__round() && window.__round().t > 0.5), 15000, 'the round to run');
  await s.page.evaluate(() => window.__finish());
  await s.modeIs('results', 20000);
  await skipStage(s);
  /* (0202, 0320) Home, Change it and the heart small at the top left, Play again alone at the bottom */
  await until(() => s.page.evaluate(() => [...document.querySelectorAll('.screen .btn')].map(b => b.textContent.trim()).join('|') === 'Home|Change it|Love it|Play again'), 8000, 'the scores card');
}
/* The results are the results stage now (0088): Play again, Change it and Home come about 10 s after the clock and cannot be chosen before. A grown-up skips
   with the remote's OK (what these runs do, so they need not wait for the count-up); the buttons are then enabled at once. */
async function skipStage(s){
  await until(() => s.page.evaluate(() => !!document.querySelector('.screen.rstage')), 8000, 'the results stage');
  assert.equal(await s.page.evaluate(() => [...document.querySelectorAll('.screen .btn')].every(b => b.disabled)), true, 'the buttons are not there to choose before the reveal');
  await s.keys('Enter');
  await until(() => s.page.evaluate(() => [...document.querySelectorAll('.screen .btn')].every(b => !b.disabled)), 8000, 'the buttons after the skip');
  /* (a remote in use highlights the first button a frame or two later: wait for that, as it did when the card simply appeared) */
  for (let i = 0; i < 20 && await s.page.evaluate(() => document.body.classList.contains('remote') && !document.querySelector('.screen .btn.kfocus')); i++) await new Promise(r => setTimeout(r, 50));
}

/* ======================================================================================================================================== */
/* REMOTE ONLY                                                                                                                              */
/* ======================================================================================================================================== */
for (const [w, h] of SIZES){
  test(`remote only (${w}x${h}): the Create tab to a saved, playing game, Change it, Home - every pick changes the running game, Back goes one step`, async () => {
    const s = await rig.open({ w, h });
    await s.stepIs('start');
    assert.equal(await s.page.evaluate(() => window.__cam.wanted), true, 'Create switches the camera on (the body is what makes a game here)');
    assert.deepEqual(await said(s), [LINES.start]);
    await s.keys('Enter'); await s.stepIs('make');
    assert.equal(await s.mode(), 'create', 'Enter on the start screen begins Cubo\'s Create (it did not open the menu or Settings)');
    assert.equal(await s.page.evaluate(() => !!document.querySelector('.dim')), false, 'no menu opened');
    assert.equal(count(await said(s), LINES.make), 1);
    await ready(s); await noOverlaps(s, 'make'); await focusIs(s, 'place', 'make');
    const t0 = (await live(s)).t; await s.pageWait(0.5); assert.ok((await live(s)).t > t0, 'the game is playing');
    await s.keys('Escape'); await s.stepIs('start'); assert.equal(await s.visible('.chero'), true, 'the start screen is back');
    await s.keys('Enter'); await s.stepIs('make');
    /* Place */
    await s.keys('Enter'); await ready(s); await noOverlaps(s, 'place'); await focusIs(s, 'meadow', 'place');
    await s.keys('ArrowRight', 'Enter'); const where = (await st(s)).picks.where; assert.notEqual(where, 'meadow'); assert.equal((await live(s)).scene, where); await focusIs(s, 'place');
    /* Things: a group, two of its things, More, Done */
    await s.keys('ArrowDown', 'Enter'); await ready(s); await noOverlaps(s, 'things'); await focusIs(s, 'food', 'things');
    await s.keys('ArrowDown', 'Enter'); assert.equal((await st(s)).group, 'animals');
    await s.keys('Escape'); assert.equal((await st(s)).group, null, 'Back leaves the group first'); await focusIs(s, 'animals');
    await s.keys('Enter'); await ready(s); await noOverlaps(s, 'animals'); await focusIs(s, 'bee', 'animals');
    await s.keys('Enter', 'ArrowDown', 'Enter'); const picked = await things(s); assert.equal(picked.length, 2); assert.equal(picked[0], 'bee');
    assert.ok((await live(s)).names.every(n => picked.some(p => n.includes(p))), 'and they are what falls');
    await s.keys('ArrowUp', 'ArrowRight'); await focusIs(s, 'more'); await s.keys('Enter'); await focusIs(s, 'more'); assert.equal((await st(s)).page, 1); await noOverlaps(s, 'animals, the next page');
    await s.keys('ArrowRight'); await focusIs(s, 'done'); await s.keys('Enter'); await focusIs(s, 'things');
    /* Game, Speed */
    await s.keys('ArrowRight', 'ArrowUp'); await focusIs(s, 'game'); await s.keys('Enter'); await ready(s); await noOverlaps(s, 'game'); await focusIs(s, 'collect', 'game');
    await s.keys('ArrowRight', 'ArrowRight', 'Enter'); assert.ok((await live(s)).names.every(n => n.startsWith('stack')), 'now they are stacked');
    await s.keys('ArrowDown', 'Enter'); await ready(s); await noOverlaps(s, 'speed'); await focusIs(s, 'speed1', 'speed');
    await s.keys('Enter', 'Enter'); assert.equal((await st(s)).picks.speed, 5); await s.keys('ArrowDown', 'Enter'); assert.equal((await st(s)).picks.speed, 4);
    await s.keys('Escape'); await focusIs(s, 'speed');
    /* Play, the three names */
    await s.keys('ArrowUp', 'ArrowLeft'); await focusIs(s, 'play'); await s.keys('Enter'); await s.stepIs('name');
    await ready(s); await noOverlaps(s, 'name'); await focusIs(s, 'title-0', 'name');
    await s.keys('Escape'); await s.stepIs('make'); await focusIs(s, 'play'); await s.keys('Enter'); await s.stepIs('name');
    await s.keys('ArrowRight'); await focusIs(s, 'title-1'); const chosen = (await st(s)).names[1], before = await mark(s);
    await s.keys('Enter', 'Enter', 'Enter');                         /* (pressing again while it counts down does nothing: not the tab bar, not Settings) */
    await until(async () => (await s.mode()) !== 'create', 25000, 'the game to start');
    assert.equal(posts(s), 1, 'saved once');
    const saved = s.fake.store.creations[0];
    assert.equal(saved.name, chosen); assert.equal(saved.makerId, PROFILES[PROFILES.length - 1].id); assert.equal(saved.picks.where, where); assert.equal(saved.picks.speed, 4);
    assert.deepEqual(saved.picks.things, picked.map(id => ({ id, job: 'stack' })));
    assert.equal(count(await saidSince(s, before), LINES.play), 1, 'Cubo says "Here we go!" once');
    await playThenChange(s, 'remote', saved);
    await s.keys('ArrowRight', 'Enter');                             /* Change it */
    await s.modeIs('create'); await s.stepIs('make');
    assert.equal((await st(s)).editing, saved.id); assert.deepEqual(await things(s), picked, 'the picks are kept'); assert.equal((await live(s)).scene, where, 'and it is that game that plays');
    await s.keys('ArrowRight', 'Enter'); await s.stepIs('name'); assert.equal((await st(s)).names[0], chosen); await s.keys('Enter');
    await until(async () => (await s.mode()) === 'play', 25000, 'the changed game to play');
    assert.equal(posts(s), 2); assert.equal(s.fake.store.creations.length, 1, 'saved back into the same slot, not a second one');
    assert.equal(s.fake.store.creations[0].id, saved.id);
    await s.page.evaluate(() => window.__finish()); await s.modeIs('results', 20000);
    await skipStage(s);
    await s.page.evaluate(() => [...document.querySelectorAll('.screen .btn')].find(b => b.textContent.trim() === 'Home').click());  /* Home (top left, 0202) */
    await s.modeIs('menu', 15000);
    noErrors(s);
    await s.ctx.close();
  });
}

/* ======================================================================================================================================== */
/* MOUSE ONLY                                                                                                                               */
/* ======================================================================================================================================== */
test('mouse only: clicks on the big targets, start to a saved, playing game, Change it, Home', async () => {
  const s = await rig.open({ w: 1280, h: 720, mouse: true, profiles: PROFILES }), tap = async (...ids) => { for (const id of ids) await s.click(at(id)); };
  await s.stepIs('start'); await s.click('.chero'); await s.stepIs('make');
  await ready(s); await noOverlaps(s, 'make (mouse)');
  await s.click('.ccback'); await s.stepIs('start'); await s.click('.chero'); await s.stepIs('make');
  await tap('place', 'snow'); assert.equal((await live(s)).scene, 'snow');
  await tap('game', 'keepup', 'things', 'toys'); await s.click('.ccback'); assert.equal((await st(s)).group, null);
  await tap('food', 'apple', 'pear', 'pear', 'banana', 'done'); assert.deepEqual(await things(s), ['apple', 'banana'], 'a second click takes one out');
  await tap('speed', 'many-1', 'many-1', 'done'); assert.equal((await st(s)).picks.many, 1);
  await tap('play'); await s.stepIs('name'); await ready(s);
  const chosen = (await st(s)).names[1]; await tap('title-1');
  await until(async () => (await s.mode()) !== 'create', 25000, 'the game to start');
  assert.equal(posts(s), 1);
  const saved = s.fake.store.creations[0];
  assert.equal(saved.name, chosen); assert.ok(saved.picks.things.every(t => t.job === 'keepup'));
  await playThenChange(s, 'mouse', saved);
  await s.page.locator('.screen .btn', { hasText: 'Change it' }).click();
  await s.modeIs('create'); await s.stepIs('make');
  assert.equal((await st(s)).editing, saved.id); assert.equal((await st(s)).picks.many, 1);
  await s.click('.ccback');                                           /* Back, while changing a game: out, to the start */
  await s.stepIs('start');
  assert.equal(await s.visible('.chero'), true);
  assert.equal(await s.page.locator('.cslot.full').count(), 1, 'the game is in its slot');
  await s.page.locator('.cstage .btn.homebtn').click();                /* (the small Home pill: the landing has no tabs now, 0102) */
  await s.modeIs('menu');
  noErrors(s);
  await s.ctx.close();
});

/* ======================================================================================================================================== */
/* BODY ONLY: a grown-up and a child                                                                                                        */
/* ======================================================================================================================================== */
/* a hand held on a target until `pred` is true */
async function holdOn(s, sel, pred, { shot = null } = {}){
  const near = await nearerHand(s, sel);
  await s.body.reachNear(sel, 0, { side: near ? near.side : 'r' });
  try {
    if (shot){ await until(async () => { const hd = await s.holding(); return hd && hd.k > 0.35; }, 8000, `the ring to fill round the hand on ${sel}`); await s.shot(shot); }
    await until(pred, 12000, `holding ${sel}`);
  } finally { await s.body.release(0); }
}
async function bodyFlow(s){
  const b = s.body, is = (k, v) => async () => (await st(s))[k] === v;
  /* a view that has just opened: everything in reach, nothing over anything */
  const look = async (name) => { await ready(s); await s.pageWait(0.5); await assertInReach(s, name); await noOverlaps(s, name); await s.shot(name); };
  await s.stepIs('start');
  assert.equal(await s.page.evaluate(() => window.__cam.wanted), true, 'Create switches the camera on');
  await s.pageWait(1.5, 'of standing there'); assert.equal(await s.step(), 'start', 'standing still starts nothing');
  await s.shot('start');
  await holdOn(s, '.chcubo', async () => (await s.step()) === 'make');
  await look('make'); assert.equal((await s.zone()).body, true, 'the places follow the body'); assert.equal(count(await said(s), LINES.make), 1);
  await s.pageWait(1); assert.equal((await st(s)).open, null, 'hands at rest touch nothing');
  /* they walk with the player */
  const x0 = (await s.zone()).x; await b.walk(0, 0.62); await until(async () => (await s.zone()).x > x0 + 0.08, 8000, 'the cards to follow'); await assertInReach(s, 'after walking'); await b.walk(0, 0.5);
  await until(async () => Math.abs((await s.zone()).x - x0) < 0.03, 8000, 'the cards to come back');
  /* a card: it grows as the hand nears, says its name once, the ring fills, the tone climbs, the marker is drawn to it, a pop */
  const n0 = await mark(s), rises0 = (await s.sfx()).rise.length, pops0 = (await s.sfx()).pop;
  const near = await nearerHand(s, at('game')); await b.reachNear(at('game'), 0, { side: near.side });
  /* (sampled in the page the moment the ring is a third full: a picture taken first would outlast the hold) */
  let pulled = null;
  await until(async () => (pulled = await s.page.evaluate(async () => {
    const { magnet } = await import('/src/toolbox/magnet.js'), h = document.querySelector('.cc').holding;
    if (!h || h.k <= 0.3 || !magnet.targets.length) return null;
    const p = magnet.pull(h.x, h.y), t = magnet.targets.reduce((a, c) => (Math.hypot(c.x - h.x, c.y - h.y) < Math.hypot(a.x - h.x, a.y - h.y) ? c : a));
    return { before: Math.hypot(t.x - h.x, t.y - h.y), after: Math.hypot(t.x - p.x, t.y - p.y), grown: parseFloat(document.querySelector('.cc [data-t=game]').style.getPropertyValue('--near')) };
  })), 8000, 'the ring round the hand');
  assert.ok(pulled.after <= pulled.before + 1e-9 && pulled.grown > 0.5);
  await until(is('open', 'game'), 12000, 'a hand held on Game'); await b.release(0);
  const sf = await s.sfx(); assert.ok(sf.rise.length > rises0 + 1 && sf.rise.at(-1) > sf.rise[rises0], 'the tone rose'); assert.ok(sf.pop > pops0, 'a pop on the pick');
  assert.equal(count(await saidSince(s, n0), 'Game'), 1, 'its name is said once');
  await look('game'); await holdOn(s, at('keepup'), is('open', null), { shot: 'game-hold' });
  assert.ok((await live(s)).names.some(n => n.startsWith('keepup')), 'the game is Keep up now');
  await ready(s); await holdOn(s, at('place'), is('open', 'place')); await look('place');
  await holdOn(s, at('beach'), async () => (await live(s)).scene === 'beach');
  await ready(s); await holdOn(s, at('things'), is('open', 'things')); await look('things');
  await holdOn(s, at('sky'), is('group', 'sky')); await look('sky');
  const [one, two] = (await s.targets()).filter(t => !['back', 'more', 'done'].includes(t.name)).map(t => t.name);
  await holdOn(s, at(one), async () => (await things(s)).join() === one); await s.pageWait(0.4);
  await holdOn(s, at(two), async () => (await things(s)).join() === [one, two].join()); await s.pageWait(0.4);
  await holdOn(s, at('more'), is('page', 1)); await ready(s); await holdOn(s, at('done'), is('open', null));
  /* Speed: held on, it goes on: faster and faster */
  await ready(s); await holdOn(s, at('speed'), is('open', 'speed')); await look('speed');
  await holdOn(s, at('speed1'), async () => (await st(s)).picks.speed === 6); await s.pageWait(0.4);
  await holdOn(s, at('done'), is('open', null));
  await ready(s); await holdOn(s, at('play'), async () => (await s.step()) === 'name', { shot: 'play-hold' });
  await look('name');
  const chosen = (await st(s)).names[2];
  await holdOn(s, at('title-2'), async () => (await s.step()) === 'play', { shot: 'name-hold' });
  await until(() => s.page.evaluate(() => !!document.querySelector('.ccgo') && /^[123]$/.test(document.querySelector('.ccgo').textContent)), 8000, 'the 3-2-1');
  await s.shot('countdown');
  await until(async () => (await s.mode()) === 'play', 25000, 'the countdown then the game');
  const saved = s.fake.store.creations[0];
  assert.equal(posts(s), 1); assert.equal(saved.name, chosen); assert.equal(saved.picks.speed, 6); assert.equal(saved.picks.where, 'beach');
  assert.deepEqual(saved.picks.things, [one, two].map(id => ({ id, job: 'keepup' })));
  await until(() => s.page.evaluate(() => !!window.__round() && window.__round().t > 0.5), 15000, 'the round to run');
  await s.page.evaluate(() => window.__finish());
  await s.modeIs('results', 20000);
  noErrors(s);
}
for (const [w, h] of SIZES) for (const kid of [false, true]){
  test(`body only (${w}x${h}), ${kid ? 'a child' : 'a grown-up'}: every target within reach, never below the hips, held one by one - to a saved, playing game`, async () => {
    const s = await rig.open({ w, h, profiles: ONE, kid });
    await bodyFlow(s);
    await s.ctx.close();
  });
}

/* ======================================================================================================================================== */
/* AND ALSO                                                                                                                                 */
/* ======================================================================================================================================== */
for (const kid of [false, true]) test(`the family's first game, guided, ${kid ? 'held by a child' : 'with the remote'}: a place, a thing, Play, a name - then a present with what is new, and more of Create`, async () => {
  const s = await rig.open({ profiles: ONE, first: true, kid, person: kid ? null : false }), on = async () => (await s.targets()).map(t => t.name).filter(n => n !== 'back').join();
  const pick = async (id, right, pred) => { if (kid) await holdOn(s, at(id), pred); else { await s.keys(...Array(right).fill('ArrowRight')); await focusIs(s, id); await s.keys('Enter'); } await until(pred, 8000, id); };
  const look = async (name, want) => { await ready(s); assert.equal(await on(), want); await noOverlaps(s, name); if (kid) await assertInReach(s, name); await s.shot(name); };
  await s.stepIs('start'); if (kid) await holdOn(s, '.chcubo', async () => (await s.step()) === 'make'); else await s.keys('Enter'); await s.stepIs('make');
  await look('first-place', 'meadow,beach'); await pick('beach', 1, async () => (await st(s)).open === 'things');
  await look('first-things', 'apple,star,beachball'); await pick('star', 1, async () => !(await st(s)).open);
  assert.deepEqual(await live(s).then(l => l.scene), 'beach'); assert.ok((await live(s)).names.every(n => /star/.test(n)));
  await look('first-play', 'play'); await pick('play', 0, async () => (await s.step()) === 'name');
  await look('first-name', 'title-0,title-1,title-2'); await pick('title-1', 1, async () => (await s.step()) !== 'name');
  await until(async () => (await s.mode()) === 'play', 25000, 'the game to play'); assert.equal(posts(s), 1);
  /* the round over: the present of level 2 (0243) */
  const unwrap = () => s.page.evaluate(() => document.querySelectorAll('.unwcard').length);
  await until(() => s.page.evaluate(() => window.__round()?.t > 1), 25000, 'the round to begin');
  await s.page.evaluate(() => window.__finish()); await until(async () => (await unwrap()) === 3, 25000, 'the present'); await s.page.waitForTimeout(2600); await s.shot('level-2');
  assert.equal((s.fake.store.playSecs || 0) >= 1, kid, 'only somebody moving in the round counts as play');
  await until(async () => !(await unwrap()), 12000, 'the present to go');
  await s.page.evaluate(() => window.__go.toCreate()); await s.stepIs('start'); await s.keys('Enter'); await s.stepIs('make'); await ready(s);
  assert.equal(await on(), 'place,things,game,speed,play');
  await s.keys('Enter'); await until(async () => (await st(s)).open === 'place'); await ready(s); assert.equal(await on(), 'meadow,beach', 'level 2'); await s.keys('Escape');
  noErrors(s); await s.ctx.close();
});

/* somebody in Create who picks one thing after another, held by a child or with the remote */
async function builder(kid){
  const s = await rig.open({ profiles: ONE, kid, person: kid ? null : false }), on = async () => (await s.targets()).map(t => t.name).filter(n => n !== 'back').join();
  const is = (k, v) => async () => (await st(s))[k] === v, pick = async (id, pred) => { await ready(s); if (kid) await holdOn(s, at(id), pred); else { await walkTo(s, id); await focusIs(s, id); await s.keys('Enter'); } await until(pred, 8000, id); };
  const look = async (name, want) => { await ready(s); assert.equal(await on(), want); await noOverlaps(s, name); if (kid) await assertInReach(s, name); await s.shot(name + (kid ? '-kid' : '')); };
  const jobs = async () => (await st(s)).picks.things.map(t => `${t.job}-${t.id}`).join();
  await s.stepIs('start'); if (kid) await holdOn(s, '.chcubo', async () => (await s.step()) === 'make'); else await s.keys('Enter'); await s.stepIs('make');
  return { s, is, pick, look, jobs };
}
for (const kid of [false, true]) test(`mix two (0253), ${kid ? 'held by a child' : 'with the remote'}: a ball joins the falling things, its own things are picked, and the mixed game plays`, async () => {
  const { s, is, pick, look, jobs } = await builder(kid);
  await pick('game', is('open', 'game')); await look('mix-game', 'collect,keepup,stack,mix,rules,extras');
  await pick('mix', is('open', 'mix')); await look('mix-pick', 'keepup,stack,done');
  await pick('keepup', is('open', null)); assert.equal(await jobs(), 'collect-apple,keepup-beachball');
  await until(async () => { const n = (await live(s)).names.join(); return /collect/.test(n) && /keepup/.test(n); }, 8000, 'both kinds in the running game'); await look('mix-make', 'place,things,game,speed,play');
  await pick('things', is('open', 'things')); await look('mix-kinds', 'collect,keepup,done');
  await pick('keepup', is('kind', 'keepup')); await pick('toys', is('group', 'toys'));
  await pick('balloon', async () => (await jobs()) === 'collect-apple,keepup-balloon'); await s.pageWait(0.4);
  await pick('done', is('open', null));
  await pick('play', async () => (await s.step()) === 'name'); await pick('title-0', async () => (await s.step()) !== 'name');
  await until(() => s.page.evaluate(() => window.__round()?.t > 1), 25000, 'the round to begin');
  assert.deepEqual(s.fake.store.creations[0].picks.things, [{ id: 'apple', job: 'collect' }, { id: 'balloon', job: 'keepup' }]);
  await until(() => s.page.evaluate(() => window.__round()?.t > 17), 60000, 'both kinds in play'); await s.shot('mix-play' + (kid ? '-kid' : ''));
  noErrors(s); await s.ctx.close();
});

for (const kid of [false, true]) test(`a rule card (0257), ${kid ? 'held by a child' : 'with the remote'}: when I touch the apple, it turns into a bunny - in the running game, and in the one that is saved`, async () => {
  const { s, is, pick, look } = await builder(kid);
  await pick('game', is('open', 'game')); await look('rule-game', 'collect,keepup,stack,mix,rules,extras');
  await pick('rules', is('open', 'rules')); await look('rule-card', 'turn,grow,split,done');
  await pick('turn', is('turning', true)); await look('rule-turn', 'food,animals,sky,toys,nature,done');
  await pick('animals', is('group', 'animals')); await pick('more', is('page', 1)); await pick('bunny', is('turning', false)); await look('rule-made', 'turn,grow,split,done');
  assert.deepEqual((await st(s)).picks.things, [{ id: 'apple', job: 'collect', touch: 'bunny' }]); assert.ok((await said(s)).includes('When I touch the apple, it turns into a bunny!'));
  await until(async () => (await live(s)).names.includes('collect-apple-next'), 20000, 'Cubo to turn one into a bunny'); await s.shot('rule-bunny' + (kid ? '-kid' : ''));
  await pick('done', is('open', null)); await pick('play', async () => (await s.step()) === 'name'); await pick('title-0', async () => (await s.step()) !== 'name');
  await until(() => s.page.evaluate(() => window.__round()?.t > 1), 25000, 'the round to begin'); assert.equal(s.fake.store.creations[0].picks.things[0].touch, 'bunny');
  noErrors(s); await s.ctx.close();
});

for (const kid of [false, true]) test(`a boss (0258), ${kid ? 'held by a child' : 'with the remote'}: a giant duck at the end, there at once in the running game, and in the one that is saved`, async () => {
  const { s, is, pick, look } = await builder(kid);
  await pick('game', is('open', 'game')); await pick('extras', is('open', 'extras')); await look('boss-extras', 'bomb,versus,size1,size-1,boss,done');
  await pick('boss', is('open', 'boss')); await look('boss-who', 'food,animals,sky,toys,nature,done');
  await pick('animals', is('group', 'animals')); await pick('more', is('page', 1)); await pick('duck', is('open', 'extras'));
  assert.equal((await st(s)).picks.boss, 'duck'); assert.equal(await s.page.evaluate(() => document.querySelector('.cc').live.spec.boss), 'duck'); await look('boss-made', 'bomb,versus,size1,size-1,boss,done');
  await pick('done', is('open', null)); await pick('play', async () => (await s.step()) === 'name'); await pick('title-0', async () => (await s.step()) !== 'name');
  await until(() => s.page.evaluate(() => window.__round()?.t > 1), 25000, 'the round to begin'); await s.shot('boss-level-1' + (kid ? '-kid' : ''));
  await s.page.evaluate(() => window.__round().toBoss()); await until(() => s.page.evaluate(() => window.__round()?.t > 64), 25000, 'the boss'); await s.shot('boss-play' + (kid ? '-kid' : ''));
  await s.page.evaluate(() => { const r = window.__round(); r.good += r.need; }); await until(() => s.page.evaluate(() => window.__round()?.boss?.down), 8000, 'the boss to be tiny'); await until(() => s.page.evaluate(() => window.__round()?.boss.size < 0.16), 8000, 'it to shrink'); await s.shot('boss-down' + (kid ? '-kid' : ''));
  await s.modeIs('results', 25000); await s.page.waitForTimeout(2500); await s.shot('boss-results' + (kid ? '-kid' : ''));
  noErrors(s); await s.ctx.close();
});

test('slots full: Make a game says so and starts nothing; remove one and it starts', async () => {
  const items = [1, 2, 3].map(i => ({ id: 'srv-' + i, name: 'Game ' + i, makerId: 'p1', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' }, desc: 'x', createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' }));
  for (const [w, h] of SIZES){
    const s = await rig.open({ w, h, items, profiles: ONE });
    await s.stepIs('start');
    await until(async () => /slots are full/i.test(await s.text('.chero')), 8000, 'the family\'s games to arrive and the slots to be full');
    await s.shot('slots-full');
    const before = await mark(s);
    await s.keys('Enter'); await s.pageWait(0.6);
    assert.equal(await s.step(), 'start', 'nothing started');
    await s.body.reachNear('.chcubo');
    await until(async () => (await saidSince(s, before)).filter(l => l === 'Your slots are full - remove one to make another').length >= 1, 8000, 'Cubo to say it for a held hand too');
    await s.body.release(0); await s.pageWait(0.5);
    assert.equal(await s.step(), 'start', 'a held hand starts nothing either');
    assert.equal(await s.page.locator('.cslot.full').count(), 3);
    await s.page.locator('.cslot.full').nth(1).click();
    await s.page.locator('.cgamepop .btn.danger').waitFor();
    await s.page.locator('.cgamepop .btn.danger').click(); await s.page.locator('.cgamepop .btn.danger', { hasText: 'Sure' }).click();
    await until(async () => (await s.page.locator('.cslot.full').count()) === 2, 5000, 'the game to go');
    assert.equal(s.fake.store.creations.length, 2);
    await s.page.locator('.cgamepop').waitFor({ state: 'detached', timeout: T(4000) }).catch(() => {});
    assert.doesNotMatch(await s.text('.chero'), /slots are full/i);
    await s.keys('Enter'); await s.stepIs('make');
    noErrors(s);
    await s.ctx.close();
  }
});

test('cancel half-way and come back: Back to the start, out to Home and in again - nothing is left over, nothing fires twice', async () => {
  const s = await rig.open({ w: 1280, h: 720, profiles: ONE });
  await s.stepIs('start');
  await s.keys('Enter'); await s.stepIs('make'); await s.keys('ArrowDown', 'Enter', 'ArrowDown', 'Enter', 'Enter');
  assert.deepEqual(await things(s), ['bee']);
  await s.keys('Escape', 'Escape', 'Escape'); await s.stepIs('start');
  assert.equal(await s.mode(), 'create');
  await s.keys('Escape'); await s.modeIs('menu');                   /* Back on the start screen leaves Create for Home */
  await s.page.evaluate(() => window.__go.toCreate()); await s.stepIs('start');
  assert.deepEqual(await things(s), ['apple'], 'a fresh start');
  const before = await mark(s);
  await s.keys('Enter'); await s.stepIs('make');
  await s.pageWait(0.5);
  assert.equal((await st(s)).open, null, 'one press is one step (the old page is not listening)');
  assert.equal(count(await saidSince(s, before), LINES.make), 1);
  await s.keys('Escape'); await s.keys('Escape'); await s.modeIs('menu');
  await s.page.evaluate(() => window.__go.toCreate()); await s.stepIs('start');
  assert.equal(posts(s), 0, 'nothing was saved');
  noErrors(s);
  await s.ctx.close();
});

test('the camera check: someone cut off sees it, steps back, and it passes by itself; Back leaves it', async () => {
  for (const [w, h] of SIZES){
    const s = await rig.open({ w, h, profiles: ONE });
    const b = s.body;
    await s.stepIs('start'); await s.pageWait(0.5);
    await b.legs(0, false);                                          /* legs out of the picture */
    await s.pageWait(1);
    await b.reachNear('.chcubo');
    await until(() => s.page.evaluate(() => !!document.querySelector('.screen.framing')), 12000, 'the camera check');
    await b.release(0);
    await new Promise(r => setTimeout(r, 700));                      /* (the page's own clock is not running under the check) */
    assert.equal(await s.step(), 'start', 'the flow waits while the check is up');
    await s.shot('camera-check');
    assert.match(await s.page.evaluate(() => document.querySelector('.screen.framing').innerText), /camera|step back|fit/i);
    await b.legs(0, true);                                           /* stepped back: in view */
    await until(async () => (await s.step()) === 'make', 20000, 'the check to pass and the flow to go on');
    assert.equal(await s.page.evaluate(() => !!document.querySelector('.screen.framing')), false);
    await s.keys('Escape'); await s.stepIs('start');
    await b.legs(0, false); await s.pageWait(0.8);
    await s.keys('Enter');
    await until(() => s.page.evaluate(() => !!document.querySelector('.screen.framing')), 12000, 'the check again');
    await s.keys('Escape');
    await s.pageWait(0.4);
    assert.equal(await s.mode(), 'create', 'Back out of the check stays on Create');
    assert.equal(await s.page.evaluate(() => !!document.querySelector('.screen.framing')), false);
    assert.equal(await s.step(), 'start');
    noErrors(s);
    await s.ctx.close();
  }
});

test('a second person in view: only the first builds', async () => {
  const s = await rig.open({ w: 1280, h: 720, profiles: ONE, person: { x: 0.62 } });
  const b = s.body;
  await s.stepIs('start'); await s.pageWait(0.6);
  await b.add(1, { x: 0.12 });
  await until(() => s.page.evaluate(() => window.__pose.players.filter(p => p.present).length === 2), 10000, 'two people to be seen');
  await b.reachNear('.chcubo', 0, { i: 1 }); await s.pageWait(2); await b.release(1); await s.pageWait(0.4);
  assert.equal(await s.step(), 'start', 'the second person cannot start it');
  await s.shot('second-person');
  await holdOn(s, '.chcubo', async () => (await s.step()) === 'make'); await ready(s);
  /* the second person walks about: the cards stay with the first; reaching into one does nothing; the first does, and it counts */
  const x0 = (await s.zone()).x;
  await b.walk(1, 0.3); await b.walk(1, 0.1); await s.pageWait(0.6); assert.ok(Math.abs((await s.zone()).x - x0) < 0.03);
  await b.reachEl(at('place'), 0, { i: 1, side: 'r' }); await s.pageWait(2);
  assert.equal((await st(s)).open, null, 'a second person touching a card does nothing'); await b.release(1);
  await holdOn(s, at('place'), async () => (await st(s)).open === 'place');
  noErrors(s);
  await s.ctx.close();
});

test('the server out of reach: the game is kept on this TV and plays; and when the server refuses, the names come back with its words', async () => {
  const quickly = async (s) => { await s.keys('Enter'); await s.stepIs('make'); await s.keys('ArrowRight', 'Enter'); await s.stepIs('name'); };
  let s = await rig.open({ w: 1280, h: 720, profiles: ONE, down: true });
  await s.stepIs('start'); await quickly(s); await s.keys('Enter');
  await s.modeIs('play', 30000);
  assert.equal(await s.page.evaluate(() => JSON.parse(localStorage.getItem('orlis.creations:here') || '[]').length), 1, 'kept on this TV');
  assert.equal(await s.page.evaluate(() => JSON.parse(localStorage.getItem('orlis.creations:here'))[0].pending), true, 'waiting to go up');
  noErrors(s);
  await s.ctx.close();
  s = await rig.open({ w: 1280, h: 720, profiles: ONE });
  await s.stepIs('start');
  s.fake.store.creations.push(...[1, 2, 3].map(i => ({ id: 'srv-x' + i, name: 'X' + i, picks: { things: [{ id: 'apple', job: 'collect' }] } })));
  await quickly(s);
  await s.keys('Enter');
  await until(async () => /slots are full/i.test(await toastText(s)), 10000, 'the server\'s words');
  await s.stepIs('name');
  assert.equal(await s.mode(), 'create');
  await s.shot('save-refused');
  await s.keys('Escape'); await s.stepIs('make');
  s.errors = s.errors.filter(e => !/status of 409/.test(e));         /* (the browser's own note of the refusal this test asked for) */
  noErrors(s);
  await s.ctx.close();
});
