/* The small fixes the screen tour found (owner approved, 2026-12-04): made games in the mood rows, Home redrawn when the server's answer comes in while it is held for arrival, the owner's rows
   (waiting games, tracking and testing in Settings) only for the owner playing and never for a child on the owner's account, the quiet "Last round" line instead of the results line,
   the names on the results stands, and the Make an account explanations. (The pop-out and title, the clock backing, the packaged Pop Party and the build stamp have their tests beside their code.) */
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
const press = (key) => { let stopped = false; const e = { key, preventDefault(){}, stopPropagation(){}, stopImmediatePropagation(){ stopped = true; }, target: null }; for (const fn of [...keyHandlers]){ fn(e); if (stopped) break; } return stopped; };

const { menu, discoverPage, hooks } = await import('../src/ui/home.js');
const { account } = await import('../src/services/account.js');
const { creations } = await import('../src/create/creations.js');
const { week } = await import('../src/services/week.js');
const { openProfileSheet } = await import('../src/ui/profiles/settings.js');
const { seesWaiting } = await import('../src/services/submissions.js');
const { sectionsOf } = await import('../src/ui/all-games-model.js');
const { moodItems } = await import('../src/ui/home-model.js');
const { madeGame } = await import('../src/create/made-game.js');
const { rememberRound, lastRound } = await import('../src/services/smoothness.js');
const { makeCrew } = await import('../src/toolbox/crew.js');
hooks.world = (g) => `world:${g.id}`;
const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const txt = (el) => [el._text, ...el.children.map(txt)].join('');
const q = (root, sel) => root.querySelector(sel), qa = (root, sel) => root.querySelectorAll(sel);
const html = (el) => String(el._html != null ? el._html : el._text);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const FAMILY = [{ id: 'pM', accountId: 'a1', name: 'Mum' }, { id: 'pK', accountId: 'a1', name: 'Mia' }, { id: 'pD', accountId: 'a2', name: 'Dad' }];
/* the account state, as the app keeps it: the signed-in account is the owner's; `current` is who is playing */
const as = (current, fn) => {
  const was = account.state;
  account.state = { token: 't', server: { url: 'http://x' }, account: { id: 'a1', role: 'owner', email: 'mum@example.com' }, profiles: FAMILY, current };
  try { return fn(); } finally { account.state = was; }
};
const mkMade = (id, name, picks) => ({ id, name, makerId: 'pM', picks, pending: true });
const COLLECT = { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' };
const VERSUS = { things: [{ id: 'apple', job: 'keepup' }], where: 'meadow', mode: 'versus' };
const STACK = { things: [{ id: 'apple', job: 'stack' }], where: 'meadow' };      /* (a recipe's mode is Together unless it says Who wins?, so it is a team game) */

function build(extra = {}, discover = false){
  const ui = resetDom(); El.prototype.getContext = () => null;
  keyHandlers.length = 0;
  const calls = [];
  const nav = { home: () => calls.push('home'), store: () => calls.push('store'), all: () => calls.push('all'), create: () => calls.push('create') };
  const page = (discover ? discoverPage : menu)({ onPlay: (g) => calls.push('play:' + g.id), onRecalibrate(){}, onWho(){}, ...extra, nav });
  return { ui, page, calls, s: q(ui, '.home') };
}

test('a made game whose recipe maps to moods is in the mood rows on Home and the sections of All games as well as Made by us, in a stable order (0098, owner 2026-12-04)', () => {
  const was = creations.items;
  creations.replace([mkMade('c1', 'Apple Catch', COLLECT), mkMade('c2', 'Versus Apples', VERSUS), mkMade('c3', 'Plain Stack', STACK)]);
  try {
    as('pM', () => {
      const { page } = build();
      const rows = Object.fromEntries(page.rows.map(r => [r.id, r]));
      const ids = (id) => rows[id].items.filter(i => i.made).map(i => i.g.id);
      assert.deepEqual(ids('move'), ['made:c1'], 'Collect: Get moving');
      assert.deepEqual(ids('team'), ['made:c1', 'made:c3'], 'Together (the recipe\'s default): Play as a team, by name');
      assert.deepEqual(ids('versus'), ['made:c2'], 'Who wins?: Head to head');
      assert.deepEqual(ids('made'), ['made:c1', 'made:c2', 'made:c3'], 'all of them stay in Made by us, in the family\'s order');
      assert.ok(!rows.calm.items.some(i => i.made), 'and not in a mood it has not got');
      const tile = rows.move.items.find(i => i.made);
      assert.equal(tile.kind, 'game'); assert.ok(tile.g.made && tile.g.made.makerId === 'pM', 'a tile that plays, with its maker\'s face');
      /* stable: the same input gives the same order, the made game among the others by played time, then by name */
      const again = build().page.rows.find(r => r.id === 'move').items.map(i => i.g.id);
      assert.deepEqual(again, rows.move.items.map(i => i.g.id));
      page.leave();
    });
    /* the model, with a played time: a made game played most recently leads its row, like any other */
    const pool = [{ id: 'a', name: 'A', moods: ['move'] }, { id: 'b', name: 'B', moods: ['move'] }].concat([madeGame(creations.items[0])]);
    assert.deepEqual(moodItems({ pool, played: { 'made:c1': 5 } }).move.map(i => i.g.id), ['made:c1', 'a', 'b']);
    assert.deepEqual(moodItems({ pool }).move.map(i => i.g.id), ['a', 'made:c1', 'b'].sort((x, y) => pool.find(p => p.id === x).name.localeCompare(pool.find(p => p.id === y).name)));
    /* All games: the same sections, Made by us last with them all */
    const secs = sectionsOf({ pool: [{ id: 'a', name: 'A', moods: ['move'] }], made: creations.items.map(madeGame) });
    assert.deepEqual(secs.map(s => s.id), ['move', 'team', 'versus', 'made']);
    assert.deepEqual(secs[0].items.map(i => i.g.id), ['a', 'made:c1']); assert.ok(secs[0].items[1].made);
    assert.deepEqual(secs[2].items.map(i => i.g.id), ['made:c2']);
    assert.deepEqual(secs.at(-1).items.map(i => i.g.id), ['made:c1', 'made:c2', 'made:c3']);
  } finally { creations.replace(was); }
});

test('Home redraws when the server\'s answer comes in (the weekly challenge cards that used to hold it are gone, 0106): once, straight away, keeping focus where it is', async () => {
  const wasR = creations.refresh, wasW = week.refresh;
  const wasSearch = globalThis.location && globalThis.location.search;
  globalThis.location = { protocol: 'http:', href: 'http://localhost/', search: '' };
  let answer; creations.refresh = () => new Promise(r => { answer = r; }); week.refresh = () => Promise.resolve(false);
  try {
    await as('pM', async () => {
      hooks.forget();
      let fresh = 0;
      const { ui, page } = build({ arrive: true, onFresh: () => { fresh++; } });
      assert.ok(!q(ui, '.chsplash') && !q(ui, '.chpill'), 'no challenge cards and no star pill any more');
      const allCol = page.rows[0].items.findIndex(i => i.kind === 'all');
      page.focusAt({ row: 0, col: allCol }, { remote: true });          /* (the All games tile, which the player moved to meanwhile: not a game, so only the redraw's own memory can keep it) */
      answer(true); await sleep(20);
      assert.equal(fresh, 1, 'the answer came: Home is drawn again, once');
      page.leave();
      const again = build();                                              /* (the redraw main.js does for onFresh) */
      assert.deepEqual(again.page.pos, { row: 0, col: allCol }, 'the tile that was lit is lit on the new page');
      again.page.leave();
    });
  } finally { creations.refresh = wasR; week.refresh = wasW; if (wasSearch !== undefined) globalThis.location.search = wasSearch; }
});

test('the owner\'s rows are for the owner playing, not for a child on the owner\'s account: waiting games in Discover, Settings\' tracking and testing rows (owner-only today and for all other profiles)', () => {
  /* who is the owner: the owner-role account's own grown-up profile; a child on it, or another family member, is not */
  assert.equal(as('pM', () => account.isOwner), true, 'Mum, the owner');
  assert.equal(as('pK', () => account.isOwner), false, 'Mia, a child on the owner\'s account');
  assert.equal(as('pD', () => account.isOwner), false, 'Dad, a grown-up of another account');
  assert.equal(as(null, () => account.isOwner), true, 'nobody chosen yet: the account\'s role decides');
  const was = account.state;
  account.state = { token: 't', account: { id: 'a1', role: 'creator' }, profiles: FAMILY, current: 'pM' };
  try { assert.equal(account.isOwner, false, 'not the owner role'); } finally { account.state = was; }
  /* Discover's "Waiting for your OK" row */
  assert.equal(as('pM', seesWaiting), true); assert.equal(as('pK', seesWaiting), false); assert.equal(as('pD', seesWaiting), false);
  const wasWaiting = week.waiting; week.waiting = [{ id: 'w1', name: 'Sent Game', version: '1', submission: 's1', icon: { cols: ['#111111', '#222222'] }, by: 'Other family' }];
  try {
    const titles = (who) => as(who, () => { const { s, page } = build({}, true); const t = qa(s, '.hlab').map(txt); page.leave(); return t; });
    assert.ok(titles('pM').includes('Waiting for your OK'), 'the owner sees the row');
    assert.ok(!titles('pK').includes('Waiting for your OK'), 'a child does not');
    assert.ok(!titles('pD').includes('Waiting for your OK'), 'nor another grown-up');
  } finally { week.waiting = wasWaiting; }
});

test('Settings: Volume and Updates stay for everyone (no Display or Calmer motion rows, 2026-12-16); the camera and tracking rows (Tuning, Speed check, Two cameras, Record tracking, Show tracking details, the rest of Testing) are for the owner only', () => {
  const rowsOf = (who) => as(who, () => {
    const { ui } = build();
    const open = openProfileSheet({ onRecalibrate(){}, onWho(){}, onClosed(){} });
    const item = qa(open, '.sheetitem').find(b => /<span>Settings<\/span>/.test(html(b)));
    item.dispatchEvent(new CustomEvent('pick'));
    const names = qa(ui, '.setname').map(html);
    qa(ui, '.setscreen').forEach(e => e.remove());
    return names;
  });
  const OWNER_ONLY = ['Tuning', 'Speed check', 'Two cameras', 'Record tracking (points only)', 'Show tracking details', 'Last round', 'Hands on screen', 'Test games', 'Exact hands'];
  assert.ok(!rowsOf('pM').includes('Calm hands'), 'no Calm hands row: always on for everyone (2026-12-17)');
  const owner = rowsOf('pM'), kid = rowsOf('pK'), other = rowsOf('pD');
  for (const n of OWNER_ONLY) assert.ok(owner.includes(n), `the owner has ${n}`);
  for (const [who, rows] of [['Mia (a child)', kid], ['Dad (another grown-up)', other]]){
    for (const n of OWNER_ONLY) assert.ok(!rows.includes(n), `${who} does not see ${n}`);
    assert.ok(rows.includes('Volume') && !rows.includes('Calmer motion'), `${who} keeps Volume; no Calmer motion row (2026-12-16)`);
  }
  assert.ok(kid.includes('Volume') && !kid.includes('Display') && !owner.includes('Display'), 'no Display row for anyone (always full screen, 2026-12-16)');
  assert.deepEqual(kid.filter(n => owner.includes(n)).length, kid.length, 'a child sees only rows the owner sees too');
});

test('the owner\'s smoothness is not on the results screen any more: it is kept quietly for Settings > Last round, owner only', () => {
  const main = read('main.js'), screens = read('ui/results/results.js'), menu = read('ui/profiles/settings.js');
  assert.ok(!/ownerLine/.test(main) && !/ownerLine|rowner/.test(screens), 'no owner line on the results screen');
  assert.ok(!/Smoothness/.test(main + screens), 'and no smoothness words in the results code');
  assert.match(main, /if \(account\.isOwner && !game\.passive\) rememberRound\(/, 'kept for the owner after a round');
  assert.match(main, /lastReport = makeReport\(\);/, 'the report (R) still has its numbers');
  assert.match(menu, /row\('Last round', /, 'a quiet row in Settings');
  /* the number: average frames a second, with the slowest 5% kept in the line */
  rememberRound({ game: 'Pop Party', ms: Array(120).fill(1000 / 60), mode: 'stage, painted on the canvas' });
  assert.equal(lastRound.fps, 60); assert.equal(lastRound.game, 'Pop Party'); assert.match(lastRound.line, /^Smoothness: 60 frames a second on average/);
  rememberRound({ game: 'x', ms: [16, 16] });
  assert.deepEqual([lastRound.fps, lastRound.line, lastRound.game], [0, '', ''], 'too few frames: nothing to say');
  assert.ok(!/rowner/.test(read('toolbox/cards.css')), 'its style is gone too');
  /* what Settings says: the owner sees the line after a round, "No round yet" before */
  rememberRound({ game: 'Pop Party', ms: Array(120).fill(20) });
  const names = (who) => as(who, () => { const { ui } = build(); const open = openProfileSheet({}); qa(open, '.sheetitem').find(b => /<span>Settings<\/span>/.test(html(b))).dispatchEvent(new CustomEvent('pick')); const r = qa(ui, '.setrow').find(x => qa(x, '.setname').some(n => html(n) === 'Last round')); qa(ui, '.setscreen').forEach(e => e.remove()); return r && txt(r); });
  assert.match(names('pM'), /Ran at 50 frames a second/);
  assert.equal(names('pK'), undefined, 'a child has no such row');
});

test('the results stands show each child\'s profile name where the crew knows who is who, and "Player N" only for children it does not know', () => {
  const crew = makeCrew(4); crew.profiles = FAMILY.slice(0, 2);
  crew.set(0, 'pK'); crew.set(2, 'pM');
  assert.deepEqual([0, 1, 2, 3].map(i => crew.nameOf(i)), ['Mia', null, 'Mum', null]);
  const main = read('main.js');
  /* main.js's stands: crew name, else Player N (the same line for the stands, the summary and the stage) */
  assert.equal((main.match(/crew\.nameOf\(i\) \|\| `Player \$\{i \+ 1\}`/g) || []).length >= 3, true, 'every place a name is shown asks the crew first');
  assert.match(main, /one person on camera is the child who picked "Who's playing\?"/, 'with several profiles and no line-up, the one person on camera is the child playing');
  assert.match(main, /crew\.playerOf\(account\.current\.id\) == null/);
});

test('Make an account: a short line under "Invite code" and under "Username" says what each is for', async () => {
  const { INVITE_HELP, USERNAME_HELP } = await import('../src/ui/profiles/welcome.js');
  assert.match(INVITE_HELP, /owner/i); assert.ok(INVITE_HELP.length < 60 && USERNAME_HELP.length < 70, 'one short line each');
  const src = read('ui/profiles/welcome.js');
  assert.match(src, /\['invite', 'Invite code', 'text', null, \{ help: INVITE_HELP \}\]/);
  assert.equal((src.match(/\['name', 'Username', 'text', null, \{ help: USERNAME_HELP \}\]/g) || []).length, 2, 'on both account forms');
  assert.match(src, /if \(opts\.help\) l\.appendChild\(h\('small', 'fhelp', opts\.help\)\)/);
  assert.match(read('ui/profiles/welcome.css'), /\.acctform label\.field \.fhelp\{/, 'in the form\'s own style');
});

test('the beta note: shown before a new account is made, and docs/beta-terms.md holds the same words', async () => {
  const { BETA_NOTE } = await import('../src/ui/profiles/welcome.js');
  const doc = readFileSync(new URL('../../docs/beta-terms.md', import.meta.url), 'utf8');
  for (const [head, text] of BETA_NOTE) assert.ok(doc.includes(`- **${head}** ${text}\n`), head);
  assert.match(read('ui/profiles/welcome.js'), /r\.exists \? signIn\(sv, email\.trim\(\)\) : note\(sv, email\.trim\(\)\)/);
});
