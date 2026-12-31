/* The Create screens (decisions 0057, 0059, 0242): the family's three slots, the banner, Cubo's Create and what each pick does to the running game (0242),
   saving into a slot and playing, kids with the Create tab, the "Made by us" row on Play, and the old request flow gone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const El = document.createElement('div').constructor;
El.prototype.getContext = () => null;
globalThis.requestAnimationFrame = () => 0;

const { MAX_SLOTS, FULL_LINE, slotsOf, usedOf, isFull, canMake, makeCard, slotsLine } = await import('../src/create/slots.js');
const { defaultPicks, build, sentence, choices, clean, addThing, setJob } = await import('../src/create/recipe.js');
const { validate } = await import('../src/games/play/validate.js');
const { playEnv } = await import('../src/games/play/env.js');
const { creations } = await import('../src/create/creations.js');
const { madeGame, isMade, resultsOf, summaryOf } = await import('../src/create/made-game.js');
const { headless } = await import('../src/create/preview.js');
const { createHome } = await import('../src/ui/create/create-home.js');
const { createMakePage } = await import('../src/ui/create/create-page.js');
const { tabsFor } = await import('../src/ui/create/tabs.js'); const { homeRows, madeItems, TITLES } = await import('../src/ui/menu/home-model.js');
const { account } = await import('../src/services/account.js');
const { menu, hooks } = await import('../src/ui/menu/home.js');
const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const env = playEnv();
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const pickEl = (el) => el.dispatchEvent(new CustomEvent('pick'));
const one = (id, job = 'collect') => ({ things: [{ id, job }] });
const game = (id, name = id, makerId = 'p1', over = {}) => { const picks = { ...defaultPicks(), ...over, name }; return { id, name, makerId, picks, desc: build(picks), createdAt: '2026-11-24T10:00:00Z', updatedAt: '2026-11-24T10:00:00Z' }; };

/* a family signed in (or not), and what the server answers */
const forget = () => { try { localStorage.removeItem('orlis.creations:h1'); localStorage.removeItem('orlis.creations:here'); } catch {} };
const signedIn = (profiles = [{ id: 'p1', accountId: 'a', name: 'Mia' }, { id: 'p2', accountId: 'a', name: 'Leo' }], current = 'p2') => { account.state = { token: 't', account: { id: 'a', role: 'player' }, household: { id: 'h1', name: 'The Lees' }, profiles, current }; forget(); creations.reset(); };
const signedOut = () => { account.state = null; forget(); creations.reset(); };

test('slots: three per family, the full message, and removing frees one', () => {
  assert.equal(MAX_SLOTS, 3);
  assert.deepEqual(slotsOf([]).map(s => s.kind), ['empty', 'empty', 'empty']);
  const two = [game('a'), game('b')];
  assert.deepEqual(slotsOf(two).map(s => s.kind), ['full', 'full', 'empty']);
  assert.equal(usedOf(two), 2); assert.equal(slotsLine(two), '2 of 3 slots used');
  assert.ok(canMake(two) && !isFull(two));
  assert.equal(makeCard(two).starts, true);
  const three = [...two, game('c')];
  assert.ok(isFull(three) && !canMake(three));
  assert.equal(FULL_LINE, 'Your slots are full - remove one to make another');
  assert.equal(makeCard(three).line, FULL_LINE); assert.equal(makeCard(three).starts, false);
  assert.deepEqual(slotsOf(three).map(s => s.kind), ['full', 'full', 'full']);
  assert.ok(canMake(three.slice(1)), 'remove one: a slot is free again');
  assert.equal(slotsOf([...three, game('d')]).length, 3, 'never more than three shown');
});

test('kids get the Play and Create tabs; Create Pro stays out of it', () => {
  assert.deepEqual(tabsFor({ kid: true }), ['play', 'create'], 'a child sees both tabs');
  assert.deepEqual(tabsFor({}), ['play', 'create']);
  assert.deepEqual(tabsFor({ waiting: true }), [], 'still waiting to be let in: none');
  assert.deepEqual(tabsFor({ creatorApp: true }), [], 'the Creator app has its own pages');
  /* the page itself, for a child: tabs on top, Create lit, and no Pro anywhere */
  signedIn([{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }], 'p2');
  assert.equal(account.isKid, true);
  const ui = resetDom(); El.prototype.getContext = () => null;
  createMakePage({ nav: { home(){}, create(){} }, onPlay(){} });
  const tabs = qa(ui, '.ptab');
  assert.deepEqual(tabs.map(t => t.getAttribute('aria-label')), ['Play', 'Create']);
  assert.ok(tabs[1].classList.contains('cur'), 'Create is the one lit');
  assert.equal(qa(ui, '.chero').length, 1, 'the big Make a game card is there for a child');
  assert.ok(!/Create Pro|Claude Code|grown-ups/i.test(txt(ui)), 'no Pro, no "for grown-ups"');
  signedOut();
});

test('the made game plays on the real engine, and tells the shell what it needs', () => {
  const g = madeGame(game('c9', 'Bee Dodge', 'p1', one('bee', 'dodge')));
  assert.equal(g.id, 'made:c9'); assert.equal(g.name, 'Bee Dodge'); assert.ok(isMade(g)); assert.ok(!isMade({ id: 'pop-party' }));
  assert.equal(g.secs, 90, 'every made game is 90 s (0115)'); assert.ok(g.accent && g.store.blurb.startsWith('Dodge the bees'));
  const round = g.create(2);
  for (const k of ['step', 'draw', 'hud', 'value', 'card', 'tally', 'winner', 'summary']) assert.equal(typeof round[k], 'function', k);
  for (let t = 0; t < 3; t += 1 / 30) round.step(1 / 30, 1920, 1080);
  assert.ok(Array.isArray(round.tally()));
  assert.equal(round.card(), 'lean', 'Dodge is played by leaning away');
  /* each job, run by the scripted hand: things do get caught, dodged, batted and stacked */
  for (const job of ['collect', 'dodge', 'keepup', 'stack']){
    const r = headless({ ...defaultPicks(), ...one('apple', job) }, job === 'dodge' ? 60 : 25);
    /* (Dodge has no score, decisions 0063 and 0064: things come less often than points games' (one chunk is a tenth of a bar), so the hand is hit within a minute, with an ouch, and nothing is earned by standing there) */
    if (job === 'dodge') assert.ok(r.score === 0 && r.sounds.includes('ouch'), 'dodge has no score and the hand gets an ouch now and then');
    else assert.ok(r.score > 0 && r.sounds.length > 0, job + ' scores by itself');
  }
  const again = headless({ ...defaultPicks(), ...one('apple', 'dodge') }, 25);
  assert.equal(again.score, headless({ ...defaultPicks(), ...one('apple', 'dodge') }, 25).score, 'the scripted round is seeded: the same every run');
  /* (and Dodge's results say the same thing for a player who is out: their bar's end, or "Out" and when, never a number) */
  round.seen[0] = round.seen[1] = true; round.hp[0] = 0; round.out[0] = true; round.outAt[0] = 72; round.hp[1] = 0.6;
  const rows = round.tally();
  assert.ok(rows[0].value === 0 && rows[0].health.out && rows[0].health.at === 72, 'a Dodge row carries "out" and when');
  assert.ok(!rows[1].health.out && rows[1].health.fill === 0.6 && rows[1].value === 0, 'or the bar as it ended');
  assert.equal(round.summary(2, (i) => ['Mia', 'Leo'][i]), 'Leo lasted longest!');
  /* a mix of all four jobs */
  let mix = { ...defaultPicks(), bomb: true };
  for (const [id, j] of [['bee', 'dodge'], ['banana', 'stack'], ['beachball', 'keepup']]) mix = setJob(addThing(mix, id), id, j);
  const r = headless(mix, 40);
  assert.ok(r.score > 0, 'a mix scores'); assert.ok(Object.keys(r.round.counts).length >= 3, 'several things scored: ' + Object.keys(r.round.counts));
});

test('results of a mix: the main thing, points, and a short line of what was done', () => {
  assert.deepEqual(resultsOf(one('apple')), { unit: 'apples', prop: ['apple'], done: ['apples', 'caught'] });
  assert.deepEqual(resultsOf(one('bee', 'dodge')).done, ['bees', 'dodged']); assert.deepEqual(resultsOf(one('beachball', 'keepup')).done, ['bounces', '']);
  assert.deepEqual(resultsOf(one('banana', 'stack')).done, ['bananas', 'stacked']);
  assert.deepEqual(resultsOf({ things: [{ id: 'apple', job: 'collect' }, { id: 'pear', job: 'collect' }] }).done, ['things', 'caught'], 'a few things, one job');
  const mix = { things: [{ id: 'bee', job: 'dodge' }, { id: 'apple', job: 'collect' }, { id: 'banana', job: 'stack' }] };
  assert.deepEqual(resultsOf(mix), { unit: 'points', prop: ['bee'], done: ['points', ''], mix: true }, 'the first thing is the icon');
  assert.equal(summaryOf(mix, { 'collect-apple': 12, 'stack-banana': 3, 'dodge-bee': 0 }), '12 caught, 3 stacked');
  assert.equal(summaryOf(mix, { 'collect-apple': 4, golden: 2, 'dodge-bee': 7, 'stack-banana': 1 }), '6 caught, 7 dodged, 1 stacked');
  assert.equal(summaryOf({ things: [...mix.things, { id: 'beachball', job: 'keepup' }] }, { 'collect-apple': 5, 'dodge-bee': 4, 'keepup-beachball': 9, 'stack-banana': 1 }), '5 caught, 4 dodged, 9 bounces', 'the three biggest');
  assert.equal(summaryOf(mix, {}), null); assert.equal(summaryOf(one('apple'), { 'collect-apple': 5 }), null, 'one job: the count says it');
  const g = madeGame({ id: 'm', name: 'Mix', picks: mix }), round = g.create(1);
  assert.equal(round.summary(), null, 'nothing yet'); round.counts['collect-apple'] = 12; round.counts['stack-banana'] = 3; assert.equal(round.summary(), '12 caught, 3 stacked');
});

test('a game made before 0059 still loads and plays as it was saved', () => {
  const picks = { how: 'keepup', what: 'beachball', where: 'sunset', move: 'reach', speed: 2, many: 2, size: 2, minutes: 1, mode: 'together', golden: true, bomb: false, name: 'Ball Bounce' };
  const oldDesc = { title: 'Ball Bounce', secs: 60, scene: 'sunset', hint: 'Keep it up!', hintIcon: 'beachball', hintFor: 6, card: 'reach', cardFor: 8, team: true,
    things: [{ name: 'ball', piece: 'beachball', size: 0.095, at: { x: 0.5, y: 0.35 }, moves: 'bounce', spins: true, rules: [{ when: 'touched', then: ['kickUp', 'score', { sound: 'pop' }] }, { when: 'lands', then: [{ score: -1 }, { sound: 'plop' }] }] }] };
  assert.deepEqual(validate(oldDesc, env), [], 'the old description is still in the vocabulary');
  const g = madeGame({ id: 'old', name: 'Ball Bounce', makerId: 'p1', picks, desc: oldDesc });
  assert.equal(g.done[0], 'bounces'); assert.deepEqual(g.prop, ['beachball']); assert.match(g.store.blurb, /^Keep the beach ball up/);
  const round = g.create(1); for (let t = 0; t < 3; t += 1 / 30) round.step(1 / 30, 1920, 1080);
  assert.equal(round.things.length, 1, 'its own ball, as saved'); assert.equal(round.summary(), null);
  /* and from picks alone (no description kept) */
  assert.equal(madeGame({ id: 'o2', name: 'X', picks }).create(1).spec.things[0].moves, 'bounce');
});

/* ---------- the store: the family's server, and a copy here ---------- */
function fakeServer(){
  const rows = [], calls = []; let up = true;
  const call = async (method, path, body) => {
    calls.push(method + ' ' + path);
    if (!up) throw Object.assign(new Error('Couldn’t reach the Orlis server.'), { status: 0 });
    if (method === 'GET') return { creations: rows.map(r => ({ ...r })), max: 3 };
    if (method === 'DELETE'){ const i = rows.findIndex(r => path.endsWith('/' + r.id)); if (i < 0) throw Object.assign(new Error('gone'), { status: 404 }); rows.splice(i, 1); return { ok: true }; }
    if (body.id){ const r = rows.find(x => x.id === body.id); if (!r) throw Object.assign(new Error('no'), { status: 404 }); Object.assign(r, body); return { ...r }; }
    if (rows.length >= 3) throw Object.assign(new Error('Your slots are full'), { status: 409 });
    const r = { ...body, id: 'srv' + (rows.length + 1) + Math.random().toString(36).slice(2, 5), createdAt: 'x', updatedAt: 'x' }; rows.push(r); return { ...r };
  };
  return { rows, calls, call, down(){ up = false; }, up(){ up = true; } };
}

test('creations: saved to the family\'s server, kept here too, and a full family is told so', async () => {
  signedIn(); const srv = fakeServer(); creations.call = srv.call;
  const mk = (name, over = {}) => ({ name, picks: { ...defaultPicks(), ...over }, makerId: 'p1' });
  const a = await creations.save(mk('Apple Catch'));
  assert.ok(a.id.startsWith('srv'), 'the server\'s own id'); assert.equal(srv.rows.length, 1); assert.equal(a.desc.scene, 'meadow', 'the description goes with it');
  assert.equal(JSON.parse(localStorage.getItem('orlis.creations:h1')).length, 1, 'a copy is kept on this TV');
  await creations.save(mk('Bee Pop', one('bee'))); await creations.save(mk('Fish Dash', one('fish', 'dodge')));
  assert.equal(creations.items.length, 3); assert.ok(creations.full);
  await assert.rejects(() => creations.save(mk('A fourth')), (e) => e.message === FULL_LINE && e.status === 409, 'no fourth, and no call to the server');
  assert.equal(srv.rows.length, 3);
  /* changed into its own slot */
  const c = await creations.save({ ...mk('Apple Rocket', { speed: 4 }), id: a.id });
  assert.equal(c.id, a.id); assert.equal(creations.items.length, 3); assert.equal(creations.byId(a.id).name, 'Apple Rocket'); assert.equal(srv.rows[0].picks.speed, 4);
  /* removed: its slot is free */
  assert.equal(await creations.remove(a.id), true); assert.equal(creations.items.length, 2); assert.equal(srv.rows.length, 2); assert.ok(!creations.full);
  /* another TV in the house: asks the server, and has the same */
  creations.replace([]);
  assert.equal(await creations.refresh(), true); assert.deepEqual(creations.items.map(x => x.name), ['Bee Pop', 'Fish Dash']);
  assert.equal(await creations.refresh(), false, 'nothing changed');
  signedOut();
});

test('creations: with the server out of reach they still play, and go up when it is back', async () => {
  signedIn(); const srv = fakeServer(); creations.call = srv.call;
  await creations.save({ name: 'Apple Catch', picks: defaultPicks(), makerId: 'p1' });
  srv.down();
  const b = await creations.save({ name: 'Offline Bees', picks: { ...defaultPicks(), ...one('bee') }, makerId: 'p1' });
  assert.ok(b.pending && b.id.startsWith('local-'), 'kept here, waiting'); assert.equal(creations.items.length, 2);
  assert.equal(madeGame(b).create(1).card(), 'reach', 'and it plays');
  assert.equal(await creations.refresh(), false, 'out of reach: nothing changes');
  assert.equal(creations.items.length, 2);
  srv.up(); assert.equal(await creations.refresh(), true);
  assert.equal(srv.rows.length, 2, 'sent when it could be'); assert.ok(creations.items.every(x => !x.pending && x.id.startsWith('srv')));
  /* no account at all (the browser): all of it stays here */
  signedOut(); creations.call = () => { throw new Error('no server'); };
  const c = await creations.save({ name: 'Here Only', picks: defaultPicks(), makerId: null });
  assert.ok(c.pending); assert.equal(creations.items.length, 1);
  await creations.remove(c.id); assert.equal(creations.items.length, 0);
});

test('the guided first game is for a family that has never made one, once; the owner can have it again', async () => {
  signedOut(); try { localStorage.removeItem('orlis.firstGame:here'); } catch {} creations.call = () => { throw new Error('no server'); };
  assert.equal(creations.first, true);
  const c = await creations.save({ name: 'One', picks: defaultPicks(), makerId: null }); assert.equal(creations.first, false);
  await creations.remove(c.id); assert.equal(creations.first, false, 'removed again: still not their first');
  creations.setFirst(true); assert.equal(creations.first, true);
  localStorage.removeItem('orlis.firstGame:here'); signedOut();
});

/* ---------- the home ---------- */
test('the Create home: three slots, Make a game starts the builder, and a full family cannot', () => {
  signedIn();
  const calls = [], said = [];
  const home = createHome({ items: [game('a', 'Apple Catch'), game('b', 'Bee Pop', 'p2')], onMake: () => calls.push('make'), onPlay: (c) => calls.push('play:' + c.id), onChange: (c) => calls.push('change:' + c.id), onRemove: async (c) => { calls.push('remove:' + c.id); }, say: (t) => said.push(t) });
  assert.equal(qa(home, '.cslot').length, 3);
  assert.equal(qa(home, '.cslot.full').length, 2); assert.equal(qa(home, '.cslot.empty').length, 1);
  assert.equal(qa(home, '.cslot.full').map(s => s.getAttribute('aria-label')).join('|'), 'Apple Catch: play, change or remove|Bee Pop: play, change or remove');
  assert.equal(qa(qa(home, '.cslot.full')[1], '.cby').length, 1, 'the maker\'s face on the tile');
  assert.match(txt(q(home, '.crowlab')), /Our games.*2 of 3$/, '"Our games  2 of 3" (0102)');
  assert.match(txt(q(home, '.chero')), /Make a game/); assert.match(txt(q(home, '.chero')), /Touch and hold Cubo to start/);   /* (0102: the landing's own words) */
  assert.equal(qa(home, '.cministep').length, 0, 'no Pick, Play, Change a step tiles'); assert.equal(qa(home, '.chow').length, 0, 'no How it works card');
  pickEl(q(home, '.chero')); assert.deepEqual(calls, ['make']);
  pickEl(q(home, '.cslot.empty')); assert.deepEqual(calls, ['make', 'make'], 'an empty slot makes one too');
  /* a game opens: Play, Change, Remove (which asks first) */
  pickEl(qa(home, '.cslot.full')[0]);
  assert.equal(home.open, true);
  const pop = q(document.body, '.cgamepop'), btns = qa(pop, '.btn');
  assert.equal(btns.length, 3, 'Play, Change, Remove');
  assert.match(txt(q(pop, 'h2')), /Apple Catch/);
  const remove = btns[2]; pickEl(remove);
  assert.ok(remove.classList.contains('sure'), 'Remove asks "Sure?" first'); assert.ok(!calls.includes('remove:a'));
  /* full */
  const full = createHome({ items: [game('a'), game('b'), game('c')], onMake: () => calls.push('MAKE'), say: (t) => said.push(t) });
  assert.equal(qa(full, '.cslot.empty').length, 0); assert.equal(qa(full, '.cslot.full').length, 3);
  assert.match(txt(q(full, '.chero')), /Your slots are full - remove one to make another/);
  assert.ok(q(full, '.chero').classList.contains('full'));
  pickEl(q(full, '.chero'));
  assert.ok(!calls.includes('MAKE'), 'the builder does not start'); assert.deepEqual(said, [], 'the landing’s own line says it once: no toast repeats it');
  /* removing one frees a slot: the card offers to make again */
  full.update([game('a'), game('b')]);
  assert.equal(qa(full, '.cslot.empty').length, 1); assert.ok(!q(full, '.chero').classList.contains('full'));
  pickEl(q(full, '.chero')); assert.ok(calls.includes('MAKE'));
  signedOut();
});

test('a slot opens to Play, Change and Remove, and Remove only on the second press', async () => {
  signedIn();
  const calls = [];
  resetDom(); El.prototype.getContext = () => null;
  const home = createHome({ items: [game('a', 'Apple Catch')], onPlay: (c) => calls.push('play:' + c.id), onChange: (c) => calls.push('change:' + c.id), onRemove: async (c) => { calls.push('remove:' + c.id); } });
  pickEl(q(home, '.cslot.full'));
  let [play, change, remove] = qa(q(document.body, '.cgamepop'), '.btn');
  pickEl(remove); assert.deepEqual(calls, [], 'the first press only asks');
  pickEl(remove); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(calls, ['remove:a']); assert.equal(home.open, false, 'and it closes');
  pickEl(q(home, '.cslot.full')); [play, change, remove] = qa(q(document.body, '.cgamepop'), '.btn');
  pickEl(change); assert.deepEqual(calls, ['remove:a', 'change:a']);
  pickEl(q(home, '.cslot.full')); [play] = qa(q(document.body, '.cgamepop'), '.btn');
  pickEl(play); assert.deepEqual(calls, ['remove:a', 'change:a', 'play:a']);
  signedOut();
});

/* ---------- Cubo's Create (the screen; the steps and gestures are cubo-flow.test.mjs and cubo-gestures.test.mjs) ---------- */
const { cuboCreate } = await import('../src/ui/create/cubo-create.js');
const tickFor = (cc, secs, dt = 1 / 30) => { for (let t = 0; t < secs - 1e-9; t += dt) cc.tick(dt); };

const { livePreview } = await import('../src/create/preview.js');
const shown = (cc) => qa(cc, '.btn').filter(e => !e.classList.contains('ccback')).map(e => e.getAttribute('data-t'));
const hold = (cc, id) => pickEl(qa(cc, '.btn').find(e => e.getAttribute('data-t') === id));

test('Cubo’s Create on the screen: the game is playing at once, a card opens its fan, a pick changes the running game, and a name saves it into a slot', async () => {
  signedIn(); resetDom(); El.prototype.getContext = () => null;
  const srv = fakeServer(); creations.call = srv.call;
  const steps = [], played = [];
  const cc = cuboCreate({ onStep: (s) => steps.push(s), onPlay: (g) => played.push(g) }); cc.start();
  assert.equal(cc.step, 'start'); assert.ok(cc.classList.contains('hide'), 'the start screen is the page’s');
  cc.event({ t: 'ok' }); assert.equal(cc.step, 'make'); assert.deepEqual(shown(cc), ['place', 'things', 'game', 'speed', 'play']);
  assert.equal(txt(q(cc, '.cctitle')), 'Make it yours!'); assert.equal(txt(q(cc, '.cchint')), 'Hold a card to change it, or hold Play');
  assert.ok(cc.live.things.length, 'things are already coming down');
  const t0 = cc.live.t; tickFor(cc, 1); assert.ok(cc.live.t > t0, 'and it goes on by itself');
  hold(cc, 'place'); assert.deepEqual(shown(cc), choices.where.map(w => w.id)); const round = cc.live;
  hold(cc, 'beach'); assert.equal(cc.live.spec.scene, 'beach'); assert.equal(cc.live, round, 'the same round goes on, somewhere else'); assert.deepEqual(shown(cc).length, 5);
  hold(cc, 'things'); hold(cc, 'animals'); hold(cc, 'bee'); hold(cc, 'bird');
  assert.ok(qa(cc, '.btn.on').length === 2, 'the picked ones are marked'); assert.ok(cc.live.things.length && cc.live.things.every(t => /bee|bird/.test(t.d.piece || t.d.name)), 'and they are what falls now');
  hold(cc, 'done'); hold(cc, 'game'); hold(cc, 'keepup'); assert.ok(cc.live.things.some(t => /^keepup/.test(t.d.name)));
  hold(cc, 'speed'); hold(cc, 'speed1'); assert.equal(cc.state.picks.speed, 4); hold(cc, 'done');
  hold(cc, 'play'); assert.equal(cc.step, 'name');
  assert.deepEqual(qa(cc, '.cctitlecard').map(b => b.getAttribute('aria-label')), cc.state.names); const keep = cc.state.names[1];
  hold(cc, 'title-1'); await new Promise(r => setTimeout(r, 30));
  assert.equal(cc.step, 'play'); tickFor(cc, 1); assert.equal(played.length, 0, 'a 3-2-1 with Cubo first'); tickFor(cc, 1.6);
  assert.equal(played.length, 1); assert.equal(played[0].name, keep); assert.equal(played[0].makerId, 'p2'); assert.equal(creations.items.length, 1);
  assert.deepEqual(played[0].picks.things, [{ id: 'bee', job: 'keepup' }, { id: 'bird', job: 'keepup' }]); assert.equal(played[0].picks.where, 'beach');
  assert.equal(validate(played[0].desc, env).length, 0, 'it plays on the real engine');
  assert.deepEqual(steps, ['start', 'make', 'name', 'play']);
  cc.dispose(); signedOut();
});

test('the game behind the cards: Cubo plays every kind by himself, on his spot, and a round that ends starts again', () => {
  for (const job of ['collect', 'keepup', 'stack']){
    const live = livePreview(); live.set({ ...defaultPicks(), ...one('apple', job) });
    let most = 0; for (let t = 0; t < 100; t += 1 / 30){ live.step(1 / 30, 1920, 1080); most = Math.max(most, live.round.total); assert.ok(Math.abs(live.x - 0.5) < 0.05, 'he stays between the cards'); }
    assert.ok(most > 0, `${job}: he scores`); assert.ok(!live.round.over);
  }
});

test('Cubo’s Create: the camera check can hold the start back; slots full say so', () => {
  signedIn(); resetDom(); El.prototype.getContext = () => null;
  const asked = [], held = cuboCreate({ onStart: () => asked.push('asked') }); held.start();
  held.event({ t: 'ok' }); assert.equal(held.step, 'start'); assert.deepEqual(asked, ['asked']);
  held.event({ t: 'ok', force: true }); assert.equal(held.step, 'make'); held.dispose();
  const calls = [], full = cuboCreate({ full: true, onFull: () => calls.push('full') }); full.start();
  full.event({ t: 'ok' }); assert.equal(full.step, 'start'); assert.deepEqual(calls, ['full']);
  full.dispose(); signedOut();
});

test('Cubo’s Create: Change it opens on the game itself and saves back into its slot; a full family is told so', async () => {
  signedIn(); resetDom(); El.prototype.getContext = () => null;
  const srv = fakeServer(); creations.call = srv.call;
  const mine = await creations.save({ name: 'Super Bee Dodge Party', picks: { things: [{ id: 'bee', job: 'dodge' }], where: 'beach', speed: 4, many: 2 }, makerId: 'p1' });
  const played = [], cc = cuboCreate({ creation: mine, onPlay: (g) => played.push(g) }); cc.start();
  assert.equal(cc.step, 'make'); assert.equal(cc.live.spec.scene, 'beach');
  hold(cc, 'game'); hold(cc, 'collect'); hold(cc, 'play'); assert.equal(cc.state.names[0], 'Super Bee Dodge Party');
  hold(cc, 'title-0'); await new Promise(r => setTimeout(r, 30)); tickFor(cc, 3.2);
  assert.equal(played[0].id, mine.id); assert.equal(creations.items.length, 1, 'the same slot');
  await creations.save({ name: 'B', picks: defaultPicks(), makerId: 'p1' }); await creations.save({ name: 'C', picks: defaultPicks(), makerId: 'p1' });
  const said = [], third = cuboCreate({ onPlay: (g) => played.push(g), say: (t, bad) => said.push([t, bad]) }); third.start();
  third.event({ t: 'ok' }); hold(third, 'play'); hold(third, 'title-0');
  await new Promise(r => setTimeout(r, 30)); tickFor(third, 3.2);
  assert.equal(played.length, 1); assert.deepEqual(said, [[FULL_LINE, true]]); assert.equal(third.step, 'name', 'a play that did not save goes back to the names');
  cc.dispose(); third.dispose(); signedOut();
});

test('the results of a made game have Change it, Play again and Home', async () => {
  const { results } = await import('../src/ui/results/results.js');
  const ui = resetDom(); El.prototype.getContext = () => null;
  const calls = [];
  const g = madeGame(game('c1', 'Apple Catch'));
  results(g, () => calls.push('again'), () => calls.push('home'), 'Home', null, { total: 3, kids: [], change: () => calls.push('change') });
  const labels = qa(ui, '.cbtn').map(b => txt(b).replace(/<[^>]*>/g, ''));
  assert.equal(qa(ui, '.cbtn').length, 3);
  assert.match(qa(ui, '.cbtn')[0].innerHTML + txt(qa(ui, '.cbtn')[0]), /Play again/);
  assert.match(qa(ui, '.cbtn')[1].innerHTML + txt(qa(ui, '.cbtn')[1]), /Change it/);
  assert.match(qa(ui, '.cbtn')[2].innerHTML + txt(qa(ui, '.cbtn')[2]), /Home/);
  pickEl(qa(ui, '.cbtn')[1]); assert.deepEqual(calls, ['change']);
  void labels;
  /* any other game: no Change it */
  const ui2 = resetDom(); El.prototype.getContext = () => null;
  results({ id: 'pop-party', name: 'Pop Party', accent: '#fff' }, () => {}, () => {}, 'Home', null, { total: 3, kids: [] });
  assert.equal(qa(ui2, '.cbtn').length, 2);
});

/* ---------- Play: the Create row (0097; it was "Made by us", 0057) ---------- */
test('Home\'s Made by us row (0098; 0097\'s Create row, last) holds the family\'s made games first, with the maker\'s face, then open slots; kids too; no open slot once the slots are full', () => {
  assert.equal(TITLES.made, 'Made by us');
  const g = madeGame(game('c1', 'Apple Catch'));
  const rows = homeRows({ play: [{ kind: 'game', g: { id: 'x', name: 'X' } }], discover: true, made: madeItems({ made: [g] }) });
  assert.deepEqual(rows.map(r => r.id), ['play', 'fresh', 'made'], 'after Play and New for you');
  assert.equal(rows[2].title, 'Made by us'); assert.equal(rows[2].items[0].g, g);
  assert.deepEqual(rows[2].items.map(i => i.kind), ['game', 'slot', 'slot']);
  assert.deepEqual(homeRows({ play: [{ kind: 'game', g: { id: 'x', name: 'X' } }], discover: true }).map(r => r.id), ['play', 'fresh'], 'no Made by us row with nothing in it');
  /* the page: the row, its tile with the face, and it plays */
  hooks.world = (x) => 'world:' + x.id;
  const page = (list, who = 'p1') => {
    signedIn(undefined, who); creations.replace(list); creations.refresh = async () => false;
    const ui = resetDom(); El.prototype.getContext = () => null;
    const calls = [];
    const p = menu({ onPlay: (x) => calls.push('play:' + x.id), onRecalibrate(){}, onWho(){}, nav: { home(){}, store(){}, create: () => calls.push('create') } });
    return { ui, p, calls, s: q(ui, '.home') };
  };
  let { s, p, calls } = page([game('c1', 'Apple Catch', 'p1'), game('c2', 'Bee Pop', 'p2', one('bee'))]);
  const labels = qa(s, '.hlab').map(l => txt(l));
  assert.deepEqual(labels.slice(-1), ['Made by us']); assert.ok(labels.indexOf('Play') < labels.indexOf('Made by us'));
  /* (a made game with moods is in the mood rows too, since 2026-12-04: this row is the last one) */
  const tiles = p.items.filter(t => t.row === p.rows.length - 1).map(t => t.el).filter(t => qa(t, '.mkby').length);
  assert.equal(tiles.length, 2, 'each tile carries its maker\'s face');
  assert.ok(qa(s, '.htile').filter(t => qa(t, '.mkby').length).length > 2, 'and the same games are in their mood rows, with the face');
  assert.equal(tiles.map(t => t.getAttribute('aria-label')).join('|'), 'Play Apple Catch|Play Bee Pop');
  assert.equal(qa(s, '.htile.slot').length, 1, 'two made games and one open slot: three tiles');
  assert.ok(!labels.includes('Create'));
  const at = p.items.findIndex(t => t.item.g && t.item.g.id === 'made:c2'); assert.ok(at >= 0);
  p.focusAt({ row: p.items[at].row, col: p.items[at].col });
  assert.equal(p.items.filter(t => t.item.made && t.row === p.rows.length - 1).length, 2, 'two in Made by us (and in their mood rows too, 2026-12-04)');
  p.leave();
  signedOut();
  ({ s, p } = page([]));
  assert.equal(qa(s, '.htile.slot').length, 3, 'none made: three open slots');
  p.leave();
  /* three made: the slots are full, no open slot (it would only lead to "slots full") */
  signedOut();
  ({ s, p } = page([game('c1', 'Apple Catch', 'p1'), game('c2', 'Bee Pop', 'p2', one('bee')), game('c3', 'Cat Hop', 'p1')]));
  assert.equal(qa(s, '.htile.slot').length, 1, 'slots full: one "Slots full" tile instead of the open slots'); assert.ok(qa(s, '.htile.slot')[0].classList.contains('full')); assert.equal(p.rows.at(-1).items.length, 4);
  p.leave();
  /* a child has the row too (0098: kids make games with the picture maker), and the made games are in it, not at the end of Play */
  signedOut();
  ({ s, p } = page([game('c1', 'Apple Catch', 'p1')], 'p2'));
  assert.deepEqual(qa(s, '.hlab').map(l => txt(l)).slice(-1), ['Made by us']); assert.equal(qa(s, '.htile.slot').length, 2, 'one made, two open slots');
  assert.ok(!p.rows[0].items.some(i => i.g && i.g.made), 'not at the end of Play any more');
  assert.equal(p.rows.at(-1).items[0].g.id, 'made:c1');
  p.leave();
  signedOut(); hooks.world = null;
  void calls;
});

/* ---------- the old request flow is gone from the app ---------- */
test('the old request flow is out of the app: no builder, no "Your requests", no "Ask for a change", no "Under construction"', () => {
  assert.ok(!existsSync(new URL('../src/ui/request.js', import.meta.url)) && !existsSync(new URL('../src/ui/building.js', import.meta.url)), 'request.js and building.js are gone');
  const src = readdirSync(new URL('../src/ui/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => [f, read('ui/' + f)]);
  for (const [f, code] of src){
    assert.ok(!/Your requests|Ask for a change|Ask for a game|Under construction|gameBuilder|changePop|buildingRow|\/api\/requests/.test(code.replace(/\/\*[\s\S]*?\*\//g, '')), f + ' has no request UI');
    assert.ok(!/from '\.\/(request|building)\.js'/.test(code), f);
  }
  /* and the dead styles it left */
  const css = ['style.css', 'toolbox/look.css', 'ui/intro/intro.css', 'ui/loading/launch.css', 'ui/menu/home.css', 'toolbox/cards.css', 'ui/create/create.css', 'ui/profiles/welcome.css', 'ui/profiles/settings.css'].map(read).join('\n');
  for (const dead of ['.reqwrap', '.reqgrid', '.reqchips', '.reqfoot', '.reqpop', '.cask', '.csent', '.ygrid', '.createpage.flow', '.cbuild', '.buildingtile', '.cnotice.requests']) assert.ok(!css.includes(dead), dead + ' is gone');
  /* Create Pro is still there for grown-up creators */
  assert.match(read('ui/create/create.js'), /Create Pro/);
});
